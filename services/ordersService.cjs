const fs = require('fs');
const path = require('path');

const ORDERS_FILE = path.join(__dirname, '..', 'src', 'data', 'orders.json');
const VALID_ORDER_STATUSES = ['Pending', 'Packing', 'Ready', 'Out for Delivery', 'Completed', 'Cancelled'];

function readOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[Orders] Error reading orders file:', err.message);
    return [];
  }
}

function writeOrders(orders) {
  try {
    const dir = path.dirname(ORDERS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[Orders] Error writing orders file:', err.message);
    return false;
  }
}

function listOrders() {
  return readOrders().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function createOrder(payload) {
  const {
    orderRef,
    customerName,
    customerPhone,
    fulfillment,
    address,
    unit,
    postalCode,
    deliveryArea,
    googleMapsLink,
    notes,
    items
  } = payload || {};

  const orders = readOrders();
  const newOrder = {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderRef: orderRef || `#MKS-${String(Date.now()).slice(-4)}`,
    customerName: String(customerName).trim(),
    customerPhone: String(customerPhone).trim(),
    fulfillment: fulfillment === 'delivery' ? 'delivery' : 'pickup',
    address: address ? String(address).trim() : '',
    unit: unit ? String(unit).trim() : '',
    postalCode: postalCode ? String(postalCode).trim().toUpperCase() : '',
    deliveryArea: deliveryArea ? String(deliveryArea).trim() : '',
    googleMapsLink: googleMapsLink ? String(googleMapsLink).trim() : '',
    notes: notes ? String(notes).trim() : '',
    expectedDeliveryDate: '',
    items: items.map(item => ({
      id: item.id,
      name: item.name,
      brand: item.brand || '',
      quantity: Number(item.quantity) || 1,
      inStock: item.inStock !== false
    })),
    status: 'Pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  orders.unshift(newOrder);
  return writeOrders(orders) ? newOrder : null;
}

function updateOrderField(id, patch) {
  const orders = readOrders();
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) return null;

  orders[idx] = {
    ...orders[idx],
    ...patch,
    updatedAt: new Date().toISOString()
  };
  return writeOrders(orders) ? orders[idx] : false;
}

function deleteOrderById(id) {
  const orders = readOrders();
  const filtered = orders.filter(o => o.id !== id);
  if (filtered.length === orders.length) return null;
  return writeOrders(filtered);
}

function findPublicOrderByRef(rawRef) {
  const normalized = String(rawRef || '').trim().toUpperCase().replace(/^#/, '');
  if (!normalized) return null;

  const orders = readOrders();
  const match = orders.find(o => {
    const refClean = String(o.orderRef || '').toUpperCase().replace(/^#/, '');
    const numericPart = refClean.replace(/^MKS-/, '');
    return refClean === normalized || numericPart === normalized || refClean === `MKS-${normalized}`;
  });

  if (!match) return null;

  return {
    orderRef: match.orderRef,
    customerName: match.customerName,
    fulfillment: match.fulfillment,
    deliveryArea: match.deliveryArea || '',
    postalCode: match.postalCode || '',
    status: match.status,
    expectedDeliveryDate: match.expectedDeliveryDate || '',
    items: (match.items || []).map(i => ({ name: i.name, brand: i.brand, quantity: i.quantity })),
    createdAt: match.createdAt,
    updatedAt: match.updatedAt
  };
}

module.exports = {
  VALID_ORDER_STATUSES,
  listOrders,
  createOrder,
  updateOrderField,
  deleteOrderById,
  findPublicOrderByRef
};
