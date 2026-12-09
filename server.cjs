const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { requireAdmin, authenticateAdmin } = require('./services/adminAuth.cjs');
const { searchAddresses, reverseGeocode } = require('./services/addressSearchService.cjs');
const {
  VALID_ORDER_STATUSES,
  listOrders,
  createOrder,
  updateOrderField,
  deleteOrderById,
  findPublicOrderByRef
} = require('./services/ordersService.cjs');
const { syncOrderToGoogleSheet } = require('./services/googleSheetsService.cjs');
const { getStoredReviews, syncReviews, initReviewsService } = require('./googleReviewsService.cjs');
const { getStoredInstagramFeed, syncInstagram, initInstagramService } = require('./instagramService.cjs');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and body parser
app.use(cors());
app.use(express.json());

// Paths
const DATA_FILE = path.join(__dirname, 'src', 'data', 'products.json');
const IMAGES_DIR = path.join(__dirname, 'public', 'images');
const INSTAGRAM_DIR = path.join(__dirname, 'public', 'instagram');

// Enforce image directory exists
if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}
if (!fs.existsSync(INSTAGRAM_DIR)) {
  fs.mkdirSync(INSTAGRAM_DIR, { recursive: true });
}

// Serve images folder statically
app.use('/images', express.static(IMAGES_DIR));
app.use('/instagram', express.static(INSTAGRAM_DIR));

function sanitizeFilename(name) {
  return name.replace(/[\\/*?:"<>|]/g, '').trim();
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, IMAGES_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const productName = req.body.productName ? sanitizeFilename(req.body.productName) : 'product_image';
    cb(null, `${productName}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

function readProducts() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (error) {
    console.error('Error reading products file:', error);
    return [];
  }
}

function writeProducts(products) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing products file:', error);
    return false;
  }
}

function removeLocalImage(imagePathRel) {
  if (!imagePathRel || !imagePathRel.startsWith('/images/') || imagePathRel === '/images/placeholder.png') {
    return;
  }
  const imagePath = path.join(__dirname, 'public', imagePathRel);
  if (fs.existsSync(imagePath)) {
    try {
      fs.unlinkSync(imagePath);
    } catch (err) {
      console.error('Failed to delete image file:', err);
    }
  }
}

// --- Admin Authentication ---
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = authenticateAdmin(username, password);
  if (!result.ok) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json({ token: result.token, username: result.username });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ valid: true, username: req.adminUser });
});

// --- Products API ---
app.get('/api/products', (req, res) => {
  res.json(readProducts());
});

app.post('/api/products', requireAdmin, (req, res) => {
  const products = readProducts();
  const { name, brand, categories, inStock, image } = req.body;
  if (!name) return res.status(400).json({ error: 'Product name is required.' });

  const maxId = products.reduce((max, p) => Math.max(max, parseInt(p.id, 10) || 0), 0);
  const newProduct = {
    id: String(maxId + 1),
    name: name.trim(),
    price: 4.99,
    original_image: image ? path.basename(image) : '',
    image: image || '/images/placeholder.png',
    categories: Array.isArray(categories) && categories.length > 0 ? categories : ['General'],
    brand: brand ? brand.trim() : 'Kiran Store',
    inStock: inStock !== undefined ? !!inStock : true
  };

  products.push(newProduct);
  if (writeProducts(products)) {
    res.status(201).json(newProduct);
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  const products = readProducts();
  const { name, brand, categories, inStock, image } = req.body;
  const index = products.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Product not found.' });

  const updatedProduct = {
    ...products[index],
    name: name !== undefined ? name.trim() : products[index].name,
    brand: brand !== undefined ? brand.trim() : products[index].brand,
    categories: Array.isArray(categories) ? categories : products[index].categories,
    inStock: inStock !== undefined ? !!inStock : products[index].inStock,
    image: image !== undefined ? image : products[index].image
  };

  products[index] = updatedProduct;
  if (writeProducts(products)) {
    res.json(updatedProduct);
  } else {
    res.status(500).json({ error: 'Failed to save product data.' });
  }
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const products = readProducts();
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  removeLocalImage(product.image);
  const filtered = products.filter(p => p.id !== req.params.id);
  if (writeProducts(filtered)) {
    res.json({ success: true, message: 'Product deleted successfully.' });
  } else {
    res.status(500).json({ error: 'Failed to save product data.' });
  }
});

app.post('/api/products/bulk-delete', requireAdmin, (req, res) => {
  const products = readProducts();
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'List of product IDs is required.' });

  const toDelete = products.filter(p => ids.includes(p.id));
  toDelete.forEach(p => removeLocalImage(p.image));

  if (writeProducts(products.filter(p => !ids.includes(p.id)))) {
    res.json({ success: true, count: toDelete.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

app.post('/api/products/bulk-update-categories', requireAdmin, (req, res) => {
  const { ids, categories } = req.body;
  if (!Array.isArray(ids) || !Array.isArray(categories)) {
    return res.status(400).json({ error: 'List of IDs and categories array are required.' });
  }
  const updated = readProducts().map(p => (ids.includes(p.id) ? { ...p, categories } : p));
  if (writeProducts(updated)) {
    res.json({ success: true, count: ids.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

app.post('/api/products/bulk-update-stock', requireAdmin, (req, res) => {
  const { ids, inStock } = req.body;
  if (!Array.isArray(ids) || inStock === undefined) {
    return res.status(400).json({ error: 'List of IDs and inStock boolean value are required.' });
  }
  const updated = readProducts().map(p => (ids.includes(p.id) ? { ...p, inStock: !!inStock } : p));
  if (writeProducts(updated)) {
    res.json({ success: true, count: ids.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

app.post('/api/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file uploaded.' });
  res.json({ imageUrl: `/images/${req.file.filename}` });
});

// --- SEO Routes ---
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = 'https://mykiranastore.ca';
  const categories = new Set();
  readProducts().forEach(p => {
    if (Array.isArray(p.categories)) p.categories.forEach(c => categories.add(c));
  });

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  ['', '/products', '/location', '/offers', '/contact', '/mylist', '/track'].forEach(routePath => {
    xml += `  <url>\n    <loc>${baseUrl}${routePath}</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;
  });
  categories.forEach(cat => {
    xml += `  <url>\n    <loc>${baseUrl}/products?category=${encodeURIComponent(cat)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
  });
  xml += '</urlset>';
  res.header('Content-Type', 'application/xml').status(200).send(xml);
});

app.get('/robots.txt', (req, res) => {
  res.header('Content-Type', 'text/plain').status(200).send(
    `# https://www.robotstxt.org/robotstxt.html\nUser-agent: *\nAllow: /\nDisallow: /admin\n\n# Sitemap URL\nSitemap: https://mykiranastore.ca/sitemap.xml\n`
  );
});

// --- Google Reviews & Instagram APIs ---
app.get('/api/reviews', (req, res) => {
  try {
    res.json(getStoredReviews());
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve reviews' });
  }
});

app.post('/api/reviews/sync', async (req, res) => {
  try {
    res.json({ success: true, data: await syncReviews() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync reviews', message: err.message });
  }
});

app.get('/api/instagram', (req, res) => {
  try {
    res.json(getStoredInstagramFeed());
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve Instagram feed' });
  }
});

app.post('/api/instagram/sync', async (req, res) => {
  try {
    res.json({ success: true, data: await syncInstagram() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync Instagram', message: err.message });
  }
});

// --- Address Search & Reverse Geo APIs ---
app.get('/api/addresses/search', (req, res) => {
  res.json(searchAddresses(req.query.q));
});

app.get('/api/addresses/reverse', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
  }
  res.json(reverseGeocode(lat, lon));
});

// --- Orders Tracking APIs ---
app.get('/api/orders', requireAdmin, (req, res) => {
  res.json(listOrders());
});

app.post('/api/orders', (req, res) => {
  const { customerName, customerPhone, items } = req.body || {};
  if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer name, phone, and at least one item are required.' });
  }
  const newOrder = createOrder(req.body);
  if (newOrder) {
    syncOrderToGoogleSheet(newOrder).catch(() => {});
    res.status(201).json(newOrder);
  } else {
    res.status(500).json({ error: 'Failed to save order.' });
  }
});

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!VALID_ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const updated = updateOrderField(req.params.id, { status });
  if (updated === null) return res.status(404).json({ error: 'Order not found.' });
  if (updated === false) return res.status(500).json({ error: 'Failed to update order status.' });
  syncOrderToGoogleSheet(updated).catch(() => {});
  res.json(updated);
});

app.patch('/api/orders/:id/delivery-date', requireAdmin, (req, res) => {
  const { expectedDeliveryDate } = req.body || {};
  const updated = updateOrderField(req.params.id, {
    expectedDeliveryDate: expectedDeliveryDate ? String(expectedDeliveryDate).trim() : ''
  });
  if (updated === null) return res.status(404).json({ error: 'Order not found.' });
  if (updated === false) return res.status(500).json({ error: 'Failed to update expected delivery date.' });
  syncOrderToGoogleSheet(updated).catch(() => {});
  res.json(updated);
});

app.delete('/api/orders/:id', requireAdmin, (req, res) => {
  const deleted = deleteOrderById(req.params.id);
  if (deleted === null) return res.status(404).json({ error: 'Order not found.' });
  if (deleted === false) return res.status(500).json({ error: 'Failed to delete order.' });
  res.json({ success: true });
});

app.get('/api/orders/track/:ref', (req, res) => {
  const rawRef = String(req.params.ref || '').trim();
  if (!rawRef) return res.status(400).json({ error: 'Tracking ID is required.' });
  const order = findPublicOrderByRef(rawRef);
  if (!order) {
    return res.status(404).json({
      error: 'No order found with that tracking ID. Please check your WhatsApp order reference (e.g. MKS-1234).'
    });
  }
  res.json(order);
});

// Serve built frontend assets in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist'), {
    setHeaders: (res, filepath) => {
      if (filepath.endsWith('index.html') || filepath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    }
  }));

  app.get(/.*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  initReviewsService();
  initInstagramService();
});
