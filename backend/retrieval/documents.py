"""Load validated, explicitly anchored Markdown sections as stable chunks."""
from pathlib import Path
import re
import yaml

from backend.data.campaigns import CAMPAIGNS
from backend.domain.models import CampaignNote

from backend.core.config import DEMO_NOTES_DIR
SECTION = re.compile(r"^## (.+?) \{#([a-z0-9]+(?:-[a-z0-9]+)*)\}\s*$", re.MULTILINE)


def load_chunks(directory: Path = DEMO_NOTES_DIR) -> list[CampaignNote]:
    if not directory.is_dir():
        raise ValueError(f"Notes directory does not exist: {directory}")
    chunks, document_ids, chunk_ids = [], set(), set()
    for path in sorted(directory.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        if not text.startswith("---\n"):
            raise ValueError(f"Missing YAML frontmatter: {path}")
        parts = text.split("---\n", 2)
        if len(parts) != 3:
            raise ValueError(f"Unclosed YAML frontmatter: {path}")
        metadata = yaml.safe_load(parts[1])
        note = CampaignNote.model_validate({**metadata, "description": "Content is supplied by each Markdown section."})
        if note.campaign_id not in {campaign['id'] for campaign in CAMPAIGNS}:
            raise ValueError(f"Unknown campaign in {path}")
        if note.note_id in document_ids:
            raise ValueError(f"Duplicate document note_id: {note.note_id}")
        document_ids.add(note.note_id)
        body = parts[2]
        headings = list(SECTION.finditer(body))
        if not headings:
            raise ValueError(f"No anchored sections: {path}")
        for i, heading in enumerate(headings):
            description = body[heading.end():headings[i + 1].start() if i + 1 < len(headings) else len(body)].strip()
            chunk_id = f"{note.note_id}--{heading[2]}"
            if chunk_id in chunk_ids or not description:
                raise ValueError(f"Duplicate/empty chunk: {chunk_id}")
            # Deliberately short authored sections avoid silent MiniLM truncation.
            if len(description.split()) > 140:
                raise ValueError(f"Split long section into smaller anchored sections: {chunk_id}")
            chunk_ids.add(chunk_id)
            chunks.append(CampaignNote(**{**note.model_dump(), "description": description,
                "chunk_id": chunk_id, "document_title": note.title, "section": heading[1],
                "source_path": f"data/notes/{path.name}"}))
    return sorted(chunks, key=lambda chunk: (chunk.event_date, chunk.chunk_id))
