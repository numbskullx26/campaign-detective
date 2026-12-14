"""Exercise the upload boundary and dataset isolation through public API routes."""
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.main import app
from backend.retrieval.store import index_notes

TEMPLATES = Path(__file__).resolve().parents[2] / "frontend/public/templates"
CSV = (TEMPLATES / "campaign.csv").read_text().replace("coastal-launch", "meadow-launch")
NOTE = (TEMPLATES / "release.md").read_text().replace("coastal-launch", "meadow-launch")


class DatasetTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {"CAMPAIGN_CHROMA_PATH": directory}))
        self.enterContext(patch("backend.retrieval.store.embed", side_effect=lambda texts: [[1., 0.] for _ in texts]))

    def send(self, csv=CSV, notes=()):
        return self.client.post("/api/datasets", data={"name": "Coastal"},
                                files=[("metrics", ("daily.csv", csv, "text/csv")),
                                       *(("notes", (name, body, "text/plain")) for name, body in notes)])

    def test_same_source_campaign_in_two_uploads(self):
        index_notes()
        for title in ("First event", "Second event"):
            response = self.send(notes=[("event.md", NOTE.replace("Coastal checkout release", title))])
            self.assertEqual(response.status_code, 201, response.text)
        index_notes()  # Reindexing the demo must leave both upload collections intact.
        datasets = self.client.get("/api/datasets").json()["datasets"]
        self.assertEqual(len(datasets), 3)
        for dataset, title in zip(datasets[1:], ("Second event", "First event")):
            campaign = dataset["campaigns"][0]
            self.assertEqual(campaign["source_campaign_id"], "meadow-launch")
            period = {"start_date": "2026-12-01", "end_date": "2026-12-04"}
            filters = {"campaign_id": campaign["id"], **period}
            result = self.client.get("/api/metrics", params=filters).json()
            self.assertEqual(result["totals"]["purchases"], 60)
            self.assertEqual([n["title"] for n in result["notes"]], [title])
            hits = self.client.post("/api/evidence/search", json={"campaign_id": campaign["id"],
                                    "period": period, "query": "checkout"}).json()["results"]
            self.assertEqual([h["note"]["title"] for h in hits], [title])

    def test_invalid_rows_and_notes_publish_nothing(self):
        csv = CSV.replace("10000", "NaN", 1)
        response = self.send(csv, [("late.txt", NOTE.replace("2026-12-03", "2026-12-05")),
                                   ("foreign.md", NOTE.replace("meadow-launch", "atlas-evergreen"))])
        self.assertEqual(response.status_code, 422)
        issues = response.json()["detail"]
        self.assertEqual([i["file"] for i in issues], ["daily.csv", "late.txt", "foreign.md"])
        self.assertEqual(issues[0]["row"], 2)
        self.assertEqual(len(self.client.get("/api/datasets").json()["datasets"]), 1)

    def test_optional_notes_and_multiple_campaigns(self):
        csv = CSV + CSV.splitlines()[1].replace("meadow-launch", "second") + "\n"
        result = self.send(csv)
        self.assertEqual(result.status_code, 201, result.text)
        first, second = result.json()["campaigns"]
        self.assertNotEqual(first["id"], second["id"])
        investigation = {"campaign_id": first["id"],
                         "baseline": {"start_date": "2026-12-01", "end_date": "2026-12-02"},
                         "comparison": {"start_date": "2026-12-03", "end_date": "2026-12-04"}}
        response = self.client.post("/api/investigate", json=investigation)
        self.assertEqual(response.json()["status"], "no_evidence")

    def test_unrelated_question_skips_generation(self):
        campaign = self.send(notes=[("event.txt", NOTE)]).json()["campaigns"][0]
        with patch("backend.retrieval.store.embed", return_value=[[0., 1.]]), patch("backend.services.ollama_investigation.ask_ollama") as ollama:
            result = self.client.post("/api/investigate", json={"campaign_id": campaign["id"],
                "baseline": {"start_date": "2026-12-01", "end_date": "2026-12-02"},
                "comparison": {"start_date": "2026-12-03", "end_date": "2026-12-04"},
                "question": "Was a postal strike delaying deliveries?"}).json()
        self.assertEqual(result["status"], "insufficient_evidence")
        self.assertTrue(result["evidence"])
        self.assertEqual(result["plausible_contributors"], [])
        ollama.assert_not_called()
