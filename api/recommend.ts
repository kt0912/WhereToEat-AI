import {
  handleRecommendRequest,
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
      return res.status(400).json({ error: '請求參數格式不正確。' });
    }

    const result = await handleRecommendRequest(parsed.data);
    return res.status(result.status).json(result.body);
  } catch {
    return res.status(500).json({
      error: '生成推薦餐點時發生暫時性錯誤，請稍後再試。',
      code: 'INTERNAL_ERROR',
    });
  }
}
