"""Persistent upload catalog and campaign rows. The built-in demo stays read-only."""
from contextlib import closing
import sqlite3

from backend.core.config import DEMO_NOTES_DIR, storage_path
from backend.data.campaigns import CAMPAIGNS, DAILY_DATA
from backend.domain.models import CampaignNote

DEMO_RANGE = {"start": "2026-11-01", "end": "2026-11-30"}


def upload_id(campaign_id: str) -> str | None:
    parts = campaign_id.split(":", 2)
    return parts[1] if len(parts) == 3 and parts[0] == "upload" else None


def database():
    return storage_path() / "uploads.sqlite3"


def read(sql, args=()):
    if not database().exists():
        return []
    with closing(sqlite3.connect(database())) as db:
        db.row_factory = sqlite3.Row
        if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='datasets'").fetchone():
            return []
        return [dict(row) for row in db.execute(sql, args)]


def campaigns():
    demo = [dict(c, dataset_id="demo", dataset_name="Seeded demo", data_range=DEMO_RANGE,
                 source_campaign_id=c["id"]) for c in CAMPAIGNS]
    uploaded = read("""SELECT c.*, d.name AS dataset_name FROM campaigns c
                       JOIN datasets d ON d.id=c.dataset_id ORDER BY d.rowid, c.source_campaign_id""")
    for c in uploaded:
        c.update(name=c["source_campaign_id"], currency="USD",
                 data_range={"start": c.pop("start_date"), "end": c.pop("end_date")})
    return demo + uploaded


def catalog():
    datasets = [{"id": "demo", "name": "Seeded demo", "row_count": len(DAILY_DATA),
                 "note_count": sum(1 for _ in DEMO_NOTES_DIR.glob("*.md"))}, *read("SELECT * FROM datasets ORDER BY rowid DESC")]
    by_id = {d["id"]: d for d in datasets}
    for dataset in datasets:
        dataset["campaigns"] = []
    for campaign in campaigns():
        # A concurrent import may commit between the two reads.
        if campaign["dataset_id"] in by_id:
            by_id[campaign["dataset_id"]]["campaigns"].append(campaign)
    return datasets


def save_dataset(dataset_id, name, rows, ranges, notes, note_count):
    database().parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database(), timeout=30)) as db, db:
        # Publish schema atomically too, including during the first import.
        db.executescript("""
            BEGIN IMMEDIATE;
            CREATE TABLE IF NOT EXISTS datasets(id TEXT PRIMARY KEY, name TEXT, row_count INTEGER, note_count INTEGER);
            CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY, dataset_id TEXT, source_campaign_id TEXT,
                                                  start_date TEXT, end_date TEXT);
            CREATE TABLE IF NOT EXISTS daily(campaign_id TEXT, date TEXT, impressions INTEGER, clicks INTEGER,
                        spend REAL, purchases INTEGER, attributed_revenue REAL, PRIMARY KEY(campaign_id, date));
            CREATE TABLE IF NOT EXISTS notes(campaign_id TEXT, event_date TEXT, document TEXT);
            CREATE INDEX IF NOT EXISTS notes_period ON notes(campaign_id, event_date);
        """)
        db.execute("INSERT INTO datasets VALUES(?,?,?,?)", (dataset_id, name, len(rows), note_count))
        for source, (start, end) in ranges.items():
            db.execute("INSERT INTO campaigns VALUES(?,?,?,?,?)",
                       (f"upload:{dataset_id}:{source}", dataset_id, source, start, end))
        db.executemany("""INSERT INTO daily VALUES(:campaign_id,:date,:impressions,:clicks,
                          :spend,:purchases,:attributed_revenue)""", rows)
        db.executemany("INSERT INTO notes VALUES(?,?,?)",
                       [(n.campaign_id, n.event_date.isoformat(), n.model_dump_json()) for n in notes])


def uploaded_rows(campaign_id, start, end):
    return read("SELECT * FROM daily WHERE campaign_id=? AND date BETWEEN ? AND ? ORDER BY date",
                (campaign_id, start, end))


def uploaded_notes(campaign_id, start, end):
    rows = read("SELECT document FROM notes WHERE campaign_id=? AND event_date BETWEEN ? AND ? ORDER BY event_date,rowid",
                (campaign_id, start, end))
    return [CampaignNote.model_validate_json(row["document"]) for row in rows]
