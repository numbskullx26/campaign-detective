"""Persistence/filter/synchronization checks with real Chroma and test vectors.

Run backend.cli.verify_retrieval separately to verify actual MiniLM ranking.
"""
from datetime import date
import os
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from backend.retrieval.documents import DEMO_NOTES_DIR, load_chunks
from backend.main import app
from backend.retrieval.store import COLLECTION_NAME, CORPUS, RetrievalUnavailable, client_for, index_notes, search_evidence


class RetrievalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.root = Path(cls.temp.name)
        cls.notes = cls.root / 'notes'
        shutil.copytree(DEMO_NOTES_DIR, cls.notes)
        cls.store = cls.root / 'chroma'

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def setUp(self):
        # Test vectors exercise Chroma behavior without downloading a model.
        self.embedding = patch('backend.retrieval.store.embed', side_effect=lambda texts: [[1.0] + [0.0] * 383 for _ in texts])
        self.embedding.start(); self.addCleanup(self.embedding.stop)
        environment = patch.dict(os.environ, {'CAMPAIGN_CHROMA_PATH': str(self.store)})
        environment.start(); self.addCleanup(environment.stop)
        index_notes(self.notes, self.store)

    def test_01_idempotent_upserts_and_metadata(self):
        rerun = index_notes(self.notes, self.store)
        self.assertEqual(rerun['indexed_chunks'], 10)
        self.assertEqual(rerun['upserted'], 0)
        self.assertEqual(rerun['removed_chunk_ids'], [])
        collection = client_for(str(self.store)).get_collection(COLLECTION_NAME)
        self.assertEqual(len(collection.get(where={'corpus': CORPUS})['ids']), 10)
        hits = search_evidence('meadow-launch', date(2026, 11, 16), date(2026, 11, 16), 'landing page')
        self.assertEqual([hit.chunk_id for hit in hits], ['meadow-release-2026-11-16--release-details'])
        self.assertEqual(hits[0].note.section, 'Release details')
        self.assertTrue(hits[0].note.source_path.endswith('.md'))

    def test_02_endpoint_isolation_empty_and_validation(self):
        request = {'campaign_id': 'meadow-launch', 'period': {'start_date': '2026-11-16', 'end_date': '2026-11-30'}, 'query': 'landing page purchase conversion ROAS', 'top_k': 20}
        with TestClient(app) as client:
            data = client.post('/api/evidence/search', json=request)
            self.assertEqual(data.status_code, 200, data.text)
            self.assertTrue(all(hit['note']['campaign_id'] == 'meadow-launch' for hit in data.json()['results']))
            self.assertEqual(len(data.json()['results']), 3)
            empty = client.post('/api/evidence/search', json={**request, 'period': {'start_date': '2027-01-01', 'end_date': '2027-01-31'}})
            self.assertEqual(empty.json()['results'], [])
            self.assertEqual(client.post('/api/evidence/search', json={**request, 'campaign_id': 'unknown'}).status_code, 404)
            self.assertEqual(client.post('/api/evidence/search', json={**request, 'query': ' '}).status_code, 422)
            self.assertEqual(client.post('/api/evidence/search', json={**request, 'top_k': 0}).status_code, 422)
            self.assertEqual(client.post('/api/evidence/search', json={**request, 'period': {'start_date': '2026-11-30', 'end_date': '2026-11-01'}}).status_code, 422)
        # Model query itself is metadata-filtered, not just post-filtered.
        collection = client_for(str(self.store)).get_collection(COLLECTION_NAME)
        with patch('chromadb.api.models.Collection.Collection.query', wraps=collection.query) as query:
            search_evidence('meadow-launch', date(2026, 11, 16), date(2026, 11, 16), 'release')
            self.assertIn({'campaign_id': {'$eq': 'meadow-launch'}}, query.call_args.kwargs['where']['$and'])

    def test_03_missing_index_is_actionable(self):
        with patch.dict(os.environ, {'CAMPAIGN_CHROMA_PATH': str(self.root / 'missing')}):
            with TestClient(app) as client:
                response = client.post('/api/evidence/search', json={'campaign_id': 'meadow-launch', 'period': {'start_date': '2026-11-16', 'end_date': '2026-11-30'}, 'query': 'release'})
                self.assertEqual(response.status_code, 503)
                self.assertIn('index_notes', response.json()['detail'])

    def test_04_renamed_removed_and_edited_chunks_sync_without_duplicates(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            notes = root / 'notes'; shutil.copytree(DEMO_NOTES_DIR, notes)
            path = root / 'chroma'
            index_notes(notes, path)
            collection = client_for(str(path)).get_collection(COLLECTION_NAME)
            # Unrelated records are never pruned by demo synchronization.
            collection.upsert(ids=['unrelated'], embeddings=[[1.] + [0.] * 383], documents=['keep'], metadatas=[{'corpus': 'other'}])
            release = next(notes.glob('*meadow-release-2026-11-16.md'))
            original = release.read_text()
            release.write_text(original.replace('additional required field', 'additional required postal-code field'))
            edited = index_notes(notes, path)
            self.assertEqual(edited['upserted'], 1)
            self.assertEqual(edited['removed_chunk_ids'], [])
            release.write_text(original.replace('{#release-details}', '{#purchase-form}'))
            renamed = index_notes(notes, path)
            self.assertIn('meadow-release-2026-11-16--release-details', renamed['removed_chunk_ids'])
            self.assertIn('meadow-release-2026-11-16--purchase-form', renamed['chunk_ids'])
            release.unlink()
            removed = index_notes(notes, path)
            self.assertIn('meadow-release-2026-11-16--purchase-form', removed['removed_chunk_ids'])
            self.assertEqual(collection.get(ids=['unrelated'])['ids'], ['unrelated'])
            for document in notes.glob('*.md'):
                document.unlink()
            emptied = index_notes(notes, path)
            self.assertEqual(emptied['indexed_chunks'], 0)
            self.assertEqual(len(emptied['removed_chunk_ids']), 9)
            self.assertEqual(collection.get(ids=['unrelated'])['ids'], ['unrelated'])

    def test_05_invalid_documents_fail_before_index_mutation(self):
        with tempfile.TemporaryDirectory() as directory:
            notes = Path(directory)
            (notes / 'bad.md').write_text('Missing frontmatter')
            with self.assertRaises(ValueError):
                index_notes(notes, self.store)
        self.assertEqual(len(client_for(str(self.store)).get_collection(COLLECTION_NAME).get(where={'corpus': CORPUS})['ids']), 10)


if __name__ == '__main__':
    unittest.main()
