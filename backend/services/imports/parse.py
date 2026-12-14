"""Validate UTF-8 campaign tables and explicitly attributed event notes."""
import csv
import hashlib
import io
import math
import re
from datetime import date
from pathlib import Path

import yaml
from pydantic import ValidationError

from backend.domain.models import CampaignNote
from backend.services.metrics import FIELDS

HEADERS = {"campaign_id", "date", *FIELDS}
INTEGER_FIELDS = {"impressions", "clicks", "purchases"}


def iso_date(value):
    text = str(value)
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text):
        raise ValueError("Use a date in YYYY-MM-DD format.")
    return date.fromisoformat(text).isoformat()


def number(field, value):
    if field in INTEGER_FIELDS:
        if not re.fullmatch(r"[0-9]+", value) or len(value) > 18:
            raise ValueError(f"{field} must be a non-negative whole number of at most 18 digits.")
        return int(value)
    try:
        parsed = float(value)
    except ValueError:
        parsed = math.nan
    if not math.isfinite(parsed) or parsed < 0 or parsed > 1e18:
        raise ValueError(f"{field} must be a finite, non-negative USD amount up to 1e18.")
    return parsed


def campaign_csv(text, filename, issues):
    rows, ranges, seen = [], {}, set()
    reader = csv.reader(io.StringIO(text, newline=""), strict=True)
    try:
        headers = [field.strip() for field in next(reader, [])]
        if set(headers) != HEADERS or len(headers) != len(HEADERS):
            issues.append({"file": filename, "row": 1, "message": "Expected each column once: " + ", ".join(["date", "campaign_id", *FIELDS])})
            return rows, ranges
        for values in reader:
            if not values:
                continue
            try:
                if len(values) != len(headers):
                    raise ValueError("Column count differs from the header.")
                raw = dict(zip(headers, (v.strip() for v in values)))
                campaign = raw["campaign_id"]
                if not campaign or len(campaign) > 128 or not campaign.isprintable():
                    raise ValueError("campaign_id must contain 1–128 printable characters.")
                day = iso_date(raw["date"])
                if (campaign, day) in seen:
                    raise ValueError(f"Duplicate daily row for {campaign} on {day}.")
                row = {field: number(field, raw[field]) for field in FIELDS}
                rows.append(dict(row, campaign_id=campaign, date=day))
                seen.add((campaign, day))
                start, end = ranges.get(campaign, (day, day))
                ranges[campaign] = min(start, day), max(end, day)
            except ValueError as exc:
                issues.append({"file": filename, "row": reader.line_num, "message": str(exc)})
    except csv.Error as exc:
        issues.append({"file": filename, "row": reader.line_num, "message": str(exc)})
    if not rows and not issues:
        issues.append({"file": filename, "message": "Include at least one daily metrics row."})
    return rows, ranges


def passages(body, title):
    section, lines = "Event details", []
    for line in [*body.splitlines(), "## "]:
        if line.startswith("## "):
            text = "\n".join(lines).strip()
            words = list(re.finditer(r"\S+", text))
            for i in range(0, len(words), 90):
                group = words[i:i + 90]
                yield section, text[group[0].start():group[-1].end()]
            section = re.sub(r"\s*\{#[\w-]+\}$", "", line[3:]).strip() or "Event details"
            lines = []
        elif line.strip() != f"# {title}":
            lines.append(line)


def dated_note(text, filename, ranges, dataset_id):
    if Path(filename).suffix.lower() not in {".md", ".txt"}:
        raise ValueError("Choose a Markdown (.md) or text (.txt) note.")
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---" or "---" not in lines[1:]:
        raise ValueError("Start the file with YAML metadata between two --- lines.")
    boundary = lines.index("---", 1)
    metadata = yaml.safe_load("\n".join(lines[1:boundary]))
    if not isinstance(metadata, dict):
        raise ValueError("Expected campaign_id, event_date and title in the metadata.")
    allowed = {"campaign_id", "event_date", "title", "category", "note_id", "live_change", "source_reference"}
    if set(metadata) - allowed:
        raise ValueError("Unknown metadata fields: " + ", ".join(map(str, set(metadata) - allowed)))
    source = metadata.get("campaign_id")
    if not isinstance(source, str) or source not in ranges:
        raise ValueError("campaign_id must match a campaign in this CSV.")
    day = iso_date(metadata.get("event_date", ""))
    start, end = ranges[source]
    if not start <= day <= end:
        raise ValueError(f"event_date {day} is outside {source}'s CSV range ({start} through {end}).")
    digest = hashlib.sha256(f"{dataset_id}/{source}/{filename}".encode()).hexdigest()[:12]
    values = {"note_id": f"note-{digest}", "category": "general", "source_reference": filename, **metadata,
              "campaign_id": f"upload:{dataset_id}:{source}", "event_date": day}
    chunks = []
    for i, (section, excerpt) in enumerate(passages("\n".join(lines[boundary + 1:]), values.get("title")), 1):
        try:
            chunks.append(CampaignNote(**values, document_title=values.get("title"), section=section,
                                       description=excerpt, source_path=filename,
                                       chunk_id=f"{digest}--passage-{i}"))
        except ValidationError as exc:
            raise ValueError("; ".join(f"{e['loc'][0]}: {e['msg']}" for e in exc.errors())) from exc
    if not chunks:
        raise ValueError("Include note text after the metadata.")
    return chunks
