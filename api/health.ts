import {
  getHealthPayload,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../src/server/diningApi.js';

export default function handler(req: ServerlessRequest, res: ServerlessResponse) {
  try {
    if (req.method && req.method !== 'GET') {
      res.setHeader?.('Allow', 'GET');
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
    return res.status(200).json(getHealthPayload());
  } catch {
    return res.status(500).json({ status: 'error', aiConfigured: false });
  }
}
