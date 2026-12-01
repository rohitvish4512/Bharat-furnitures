/**
 * Vercel Serverless Function: /api/sync-order
 * Proxies order data to Google Apps Script server-side so browser ad-blockers
 * (ERR_BLOCKED_BY_CLIENT) and CORS redirects never block order syncing.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const webhookUrl =
    process.env.GOOGLE_SHEETS_WEBHOOK_URL || process.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL;

  if (!webhookUrl) {
    return res.status(500).json({ error: 'Webhook URL is not configured on server' });
  }

  try {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });

    const text = await response.text();
    return res.status(200).json({ ok: response.ok, upstream: text });
  } catch (err) {
    console.error('Vercel sync-order error:', err);
    return res.status(502).json({ error: 'Failed to forward order to Google Sheets' });
  }
}

