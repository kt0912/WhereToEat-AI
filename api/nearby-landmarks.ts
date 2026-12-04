import {
  handleNearbyLandmarksRequest,
  parseServerlessBody,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../src/server/diningApi.js';

export const maxDuration = 60;

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  try {
    if (req.method && req.method !== 'POST') {
      res.setHeader?.('Allow', 'POST');
      return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const parsed = parseServerlessBody(req);
    if (!parsed.ok) {
      return res.status(400).json({ error: 'GPS 座標格式不正確。' });
    }

    const result = await handleNearbyLandmarksRequest(parsed.data);
    return res.status(result.status).json(result.body);
  } catch {
    return res.status(500).json({
      areaLabel: '目前 GPS 定位位置',
      landmarks: [],
      error: '無法取得附近地標資訊。',
    });
  }
}
