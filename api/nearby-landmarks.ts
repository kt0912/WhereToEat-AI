import { handleNearbyLandmarksRequest } from '../src/server/diningApi';

export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'GPS 座標格式不正確。' }, { status: 400 });
  }
  const result = await handleNearbyLandmarksRequest(body);
  return Response.json(result.body, { status: result.status });
}
