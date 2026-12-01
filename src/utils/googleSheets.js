/**
 * Syncs a newly placed order to a Google Sheet via a Google Apps Script Web App webhook.
 * Non-blocking: failures are logged as warnings so checkout never fails if Sheets is unreachable.
 */
export const syncOrderToGoogleSheet = async (orderData, firestoreId = '') => {
  const webhookUrl = import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('Google Sheets webhook URL (VITE_GOOGLE_SHEETS_WEBHOOK_URL) is not configured.');
    return false;
  }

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

    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    return true;
  } catch (err) {
    console.warn('Google Sheets order sync failed:', err);
    return false;
  }
};

