function formatOrderAddress(order) {
  if (order.fulfillment !== 'delivery') {
    return 'In-Store Pickup (6520 36 St NE, Unit 1125)';
  }
  const unitFormatted = order.unit
    ? (/^(unit|apt|suite|ste|#)/i.test(order.unit) ? order.unit : `Unit ${order.unit}`)
    : '';
  return [unitFormatted, order.address, order.postalCode].filter(Boolean).join(', ');
}

function formatItemsPerLine(items) {
  return (items || [])
    .map((item, idx) => `${idx + 1}. ${item.quantity}x ${item.name}${item.brand ? ` (${item.brand})` : ''}`)
    .join('\n');
}

function formatCalgaryTimestamp(isoStr) {
  const date = isoStr ? new Date(isoStr) : new Date();
  return date.toLocaleString('en-CA', {
    timeZone: 'America/Edmonton',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

async function syncOrderToGoogleSheet(order) {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhookUrl || !order) {
    return { skipped: true };
  }

  const payload = {
    secret: process.env.GOOGLE_SHEET_SECRET || '',
    action: 'upsert',
    orderId: order.orderRef,
    name: order.customerName,
    contact: order.customerPhone,
    address: formatOrderAddress(order),
    listOfItems: formatItemsPerLine(order.items),
    type: order.fulfillment === 'delivery' ? 'Local Delivery' : 'In-Store Pickup',
    status: order.status || 'Pending',
    expectedDeliveryDate: order.expectedDeliveryDate || '',
    createdAt: formatCalgaryTimestamp(order.createdAt)
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    if (!res.ok) {
      throw new Error(`Google Sheet webhook HTTP ${res.status}`);
    }
    return { ok: true };
  } catch (err) {
    console.error('[GoogleSheets] Sync failed:', err.message);
    return { ok: false, error: err.message };
  }
}

module.exports = {
  syncOrderToGoogleSheet
};
