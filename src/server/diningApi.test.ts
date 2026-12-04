import test from 'node:test';
import assert from 'node:assert/strict';
import healthHandler from '../../api/health.js';
import recommendHandler from '../../api/recommend.js';
import landmarksHandler from '../../api/nearby-landmarks.js';
import type { ServerlessResponse } from './diningApi.js';

function createMockRes() {
  let statusCode = 200;
  let jsonBody: unknown = undefined;
  const headers: Record<string, string> = {};

  const res: ServerlessResponse = {
    setHeader(name, value) {
      headers[name] = value;
    },
    status(code) {
      statusCode = code;
      return res;
    },
    json(body) {
      jsonBody = body;
    },
  };

  return {
    res,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
    getHeaders: () => headers,
  };
}

test('GET /api/health returns ok status and aiConfigured boolean', () => {
  const mock = createMockRes();
  healthHandler({ method: 'GET' }, mock.res);
  assert.equal(mock.getStatus(), 200);
  const data = mock.getBody() as { status: string; aiConfigured: boolean };
  assert.equal(data.status, 'ok');
  assert.equal(typeof data.aiConfigured, 'boolean');

  const wrongMethod = createMockRes();
  healthHandler({ method: 'POST' }, wrongMethod.res);
  assert.equal(wrongMethod.getStatus(), 405);
});

test('POST /api/recommend rejects invalid JSON and invalid input with 400', async () => {
  const badJson = createMockRes();
  await recommendHandler({ method: 'POST', body: '{bad' }, badJson.res);
  assert.equal(badJson.getStatus(), 400);

  const emptyLoc = createMockRes();
  await recommendHandler({ method: 'POST', body: { location: '', count: 3 } }, emptyLoc.res);
  assert.equal(emptyLoc.getStatus(), 400);
});

test('POST /api/nearby-landmarks validates coordinates and handles missing key', async () => {
  const badCoords = createMockRes();
  await landmarksHandler(
    { method: 'POST', body: { latitude: 999, longitude: 121 } },
    badCoords.res
  );
  assert.equal(badCoords.getStatus(), 400);

  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    const missingKey = createMockRes();
    await landmarksHandler(
      { method: 'POST', body: { latitude: 25.0173, longitude: 121.5397 } },
      missingKey.res
    );
    assert.equal(missingKey.getStatus(), 503);
    const body = missingKey.getBody() as { code?: string };
    assert.equal(body.code, 'MISSING_API_KEY');
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }
});
