/**
 * Vercel Serverless Function: /api/razorpay-order
 * Creates a Razorpay Order with `payment_capture: 1` so payments are
 * automatically captured and never auto-refunded after 5 days.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(500).json({
      error: 'RAZORPAY_KEY_SECRET is not configured on the server',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const amountInRupees = Number(body.amount);

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
      return res.status(400).json({ error: 'Invalid payment amount' });
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amountInRupees * 100), // Amount in paise
        currency: 'INR',
        receipt: String(body.receipt || `bf_${Date.now()}`).slice(0, 40),
        payment_capture: 1,
        notes: body.notes || {},
      }),
    });

    const data = await rzpResponse.json();

    if (!rzpResponse.ok || !data?.id) {
      console.error('Razorpay order creation failed:', data);
      return res.status(rzpResponse.status || 502).json({
        error: data?.error?.description || 'Failed to create Razorpay order',
      });
    }

    return res.status(200).json({
      id: data.id,
      amount: data.amount,
      currency: data.currency,
    });
  } catch (err) {
    console.error('Razorpay order API error:', err);
    return res.status(500).json({ error: 'Internal server error creating Razorpay order' });
  }
}

