"""Real MiniLM + persistent Chroma + HTTP endpoint verification (no mocks)."""
import json
from fastapi.testclient import TestClient
from backend.main import app
from backend.retrieval.store import index_notes

QUERY = "Landing-page release purchase form experiment causing lower purchase conversion and ROAS with stable click-through rate."


def verify():
    first = index_notes()
    second = index_notes()
    assert second['upserted'] == 0 and not second['removed_chunk_ids'], second
    body = {'campaign_id': 'meadow-launch', 'period': {'start_date': '2026-11-16', 'end_date': '2026-11-30'}, 'query': QUERY, 'top_k': 3}
    with TestClient(app) as client:
        response = client.post('/api/evidence/search', json=body)
        assert response.status_code == 200, response.text
        hits = response.json()['results']
        ids = [hit['chunk_id'] for hit in hits]
        assert ids[0] == 'meadow-release-2026-11-16--release-details', ids
        assert all(hit['note']['campaign_id'] == 'meadow-launch' for hit in hits)
        other = client.post('/api/evidence/search', json={**body, 'campaign_id': 'atlas-evergreen'}).json()['results']
        assert 'atlas-release-2026-11-16--release-details' in [hit['chunk_id'] for hit in other]
        empty = client.post('/api/evidence/search', json={**body, 'period': {'start_date': '2027-01-01', 'end_date': '2027-01-31'}})
        assert empty.status_code == 200 and empty.json()['results'] == [], empty.text
        investigation = client.post('/api/investigations', json={'campaign_id': 'meadow-launch', 'baseline': {'start_date': '2026-11-01', 'end_date': '2026-11-15'}, 'comparison': body['period']})
        assert investigation.status_code == 200, investigation.text
        data = investigation.json()
        assert len(data['contributors']) == 1, data
        assert data['contributors'][0]['citations'][0]['chunk_id'] == ids[0], data['contributors']
    return {'model': response.json()['embedding_model'], 'indexed_chunks': first['indexed_chunks'],
            'rerun_upserted': second['upserted'], 'meadow_retrieved_chunk_ids': ids,
            'meadow_distances': [hit['distance'] for hit in hits],
            'atlas_retrieved_chunk_ids': [hit['chunk_id'] for hit in other],
            'empty_range_chunk_ids': [], 'investigation_chunk_ids': data['retrieved_chunk_ids'],
            'contributor_citations': data['contributors'][0]['citations']}


if __name__ == '__main__':
    print(json.dumps(verify(), indent=2))
