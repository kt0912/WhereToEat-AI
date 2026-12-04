import test from 'node:test';
import assert from 'node:assert/strict';
import { GET as healthGet } from '../../api/health';
import { POST as recommendPost } from '../../api/recommend';
import { POST as landmarksPost } from '../../api/nearby-landmarks';

test('GET /api/health returns ok status and aiConfigured boolean', async () => {
  const res = healthGet();
  assert.equal(res.status, 200);
  const data = (await res.json()) as { status: string; aiConfigured: boolean };
  assert.equal(data.status, 'ok');
  assert.equal(typeof data.aiConfigured, 'boolean');
});

test('POST /api/recommend rejects invalid JSON and invalid input with 400', async () => {
  const badJsonReq = new Request('http://localhost/api/recommend', {
    method: 'POST',
    body: '{bad',
  });
  const badJsonRes = await recommendPost(badJsonReq);
  assert.equal(badJsonRes.status, 400);

  const emptyLocReq = new Request('http://localhost/api/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ location: '', count: 3 }),
  });
  const emptyLocRes = await recommendPost(emptyLocReq);
  assert.equal(emptyLocRes.status, 400);
});

test('POST /api/nearby-landmarks validates coordinates and handles missing key', async () => {
  const badCoordsReq = new Request('http://localhost/api/nearby-landmarks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ latitude: 999, longitude: 121 }),
  });
  const badCoordsRes = await landmarksPost(badCoordsReq);
  assert.equal(badCoordsRes.status, 400);

  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    const req = new Request('http://localhost/api/nearby-landmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude: 25.0173, longitude: 121.5397 }),
    });
    const res = await landmarksPost(req);
    assert.equal(res.status, 503);
    const body = (await res.json()) as { code?: string };
    assert.equal(body.code, 'MISSING_API_KEY');
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }
});
