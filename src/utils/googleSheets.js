/**
 * Syncs a newly placed order to Google Sheets.
 * Prefers the same-origin `/api/sync-order` Vercel serverless proxy so browser
 * ad-blockers (ERR_BLOCKED_BY_CLIENT) and CORS redirects cannot block the sync.
 * Falls back to direct `VITE_GOOGLE_SHEETS_WEBHOOK_URL` during local `vite` dev.
 * Non-blocking: failures are logged as warnings so checkout never fails.
 */
export const syncOrderToGoogleSheet = async (orderData, firestoreId = '') => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const customer = orderData.customer || {};
    const addressParts = [
      customer.address,
      customer.landmark,
      customer.city,
      customer.state,
    ]
      .filter(Boolean)
      .join(', ');

    const fullAddress = customer.pincode ? `${addressParts} - ${customer.pincode}` : addressParts;

    const itemsSummary = (orderData.items || [])
      .map((item) => `${item.name || 'Item'} x${item.quantity || 1}`)
      .join(', ');

    const payload = {
      orderId: orderData.orderId || firestoreId || '',
      firestoreId,
      orderDate: orderData.createdAtFormatted || new Date().toLocaleString('en-IN'),
      customerName: customer.fullName || '',
      customerPhone: customer.phone || '',
      fullAddress,
      pincode: customer.pincode || '',
      items: itemsSummary,
      totalAmount: Number(orderData.totalAmount) || 0,
      paymentMethod: orderData.paymentMethod || '',
      paymentStatus: orderData.paymentStatus || 'Pending',
      amountCollected: orderData.paymentStatus === 'Paid' ? Number(orderData.totalAmount) || 0 : '',
      expectedDelivery: orderData.estimatedDeliveryDate || '',
    };

    // 1. Try same-origin Vercel API proxy first (immune to ad-blockers & CORS)
    try {
      const proxyRes = await fetch('/api/sync-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (proxyRes.ok) {
        return true;
      }
    } catch {
      // Fall through to direct webhook fallback
    }

    // 2. Fallback: direct Google Apps Script URL (useful in local `npm run dev`)
    const webhookUrl = import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn('Google Sheets webhook URL (VITE_GOOGLE_SHEETS_WEBHOOK_URL) is not configured.');
      return false;
    }

    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    return true;
  } catch (err) {
    console.warn('Google Sheets order sync failed:', err);
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
};
