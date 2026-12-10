import { handleVisitorApiRequest } from '../server/resendHandler.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const result = await handleVisitorApiRequest(body, process.env, {
      headers: req.headers,
    });
    res.status(result.status).json(result.payload);
  } catch (err) {
    res
      .status(400)
      .json({ ok: false, error: err?.message || 'Invalid JSON payload' });
  }
}
