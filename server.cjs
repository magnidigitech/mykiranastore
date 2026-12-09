const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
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

// Helper to sanitize filenames (keep spaces, alphanumeric, hyphens, and underscores)
function sanitizeFilename(name) {
  return name.replace(/[\\/*?:"<>|]/g, '').trim();
}

// Multer Storage config for product images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, IMAGES_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const productName = req.body.productName ? sanitizeFilename(req.body.productName) : 'product_image';
    const timestamp = Date.now();
    cb(null, `${productName}-${timestamp}${ext}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper: Read products JSON
function readProducts() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading products file:', error);
    return [];
  }
}

// Helper: Write products JSON
function writeProducts(products) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing products file:', error);
    return false;
  }
}

// --- API ROUTES ---

// 1. GET all products
app.get('/api/products', (req, res) => {
  const products = readProducts();
  res.json(products);
});

// 2. POST create product
app.post('/api/products', (req, res) => {
  const products = readProducts();
  const { name, brand, categories, inStock, image } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Product name is required.' });
  }

  // Find next numeric ID
  const maxId = products.reduce((max, p) => {
    const numericId = parseInt(p.id) || 0;
    return numericId > max ? numericId : max;
  }, 0);
  const nextId = String(maxId + 1);

  const newProduct = {
    id: nextId,
    name: name.trim(),
    price: 4.99, // default fallback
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

// 3. PUT update product
app.put('/api/products/:id', (req, res) => {
  const products = readProducts();
  const productId = req.params.id;
  const { name, brand, categories, inStock, image } = req.body;

  const index = products.findIndex(p => p.id === productId);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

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

// 4. DELETE product
app.delete('/api/products/:id', (req, res) => {
  const products = readProducts();
  const productId = req.params.id;

  const index = products.findIndex(p => p.id === productId);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = products[index];
  if (product.image && product.image.startsWith('/images/') && product.image !== '/images/placeholder.png') {
    const imagePath = path.join(__dirname, 'public', product.image);
    if (fs.existsSync(imagePath)) {
      try {
        fs.unlinkSync(imagePath);
      } catch (err) {
        console.error('Failed to delete image file:', err);
      }
    }
  }

  const filtered = products.filter(p => p.id !== productId);
  if (writeProducts(filtered)) {
    res.json({ success: true, message: 'Product deleted successfully.' });
  } else {
    res.status(500).json({ error: 'Failed to save product data.' });
  }
});

// 4.5. POST bulk delete products
app.post('/api/products/bulk-delete', (req, res) => {
  const products = readProducts();
  const { ids } = req.body;
  if (!Array.isArray(ids)) {
    return res.status(400).json({ error: 'List of product IDs is required.' });
  }
  
  // Delete associated images
  const toDelete = products.filter(p => ids.includes(p.id));
  toDelete.forEach(product => {
    if (product.image && product.image.startsWith('/images/') && product.image !== '/images/placeholder.png') {
      const imagePath = path.join(__dirname, 'public', product.image);
      if (fs.existsSync(imagePath)) {
        try { fs.unlinkSync(imagePath); } catch (err) {}
      }
    }
  });

  const filtered = products.filter(p => !ids.includes(p.id));
  if (writeProducts(filtered)) {
    res.json({ success: true, count: toDelete.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

// 4.6. POST bulk update categories
app.post('/api/products/bulk-update-categories', (req, res) => {
  const products = readProducts();
  const { ids, categories } = req.body;
  if (!Array.isArray(ids) || !Array.isArray(categories)) {
    return res.status(400).json({ error: 'List of IDs and categories array are required.' });
  }

  const updated = products.map(p => {
    if (ids.includes(p.id)) {
      return { ...p, categories: categories };
    }
    return p;
  });

  if (writeProducts(updated)) {
    res.json({ success: true, count: ids.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

// 4.7. POST bulk update stock status
app.post('/api/products/bulk-update-stock', (req, res) => {
  const products = readProducts();
  const { ids, inStock } = req.body;
  if (!Array.isArray(ids) || inStock === undefined) {
    return res.status(400).json({ error: 'List of IDs and inStock boolean value are required.' });
  }

  const updated = products.map(p => {
    if (ids.includes(p.id)) {
      return { ...p, inStock: !!inStock };
    }
    return p;
  });

  if (writeProducts(updated)) {
    res.json({ success: true, count: ids.length });
  } else {
    res.status(500).json({ error: 'Failed to write product data.' });
  }
});

// 5. POST image upload
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded.' });
  }
  const imageUrl = `/images/${req.file.filename}`;
  res.json({ imageUrl });
});

// 6. GET sitemap.xml for Google SEO ranking
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = 'https://mykiranastore.ca';

  const products = readProducts();
  const categories = new Set();
  products.forEach(p => {
    if (Array.isArray(p.categories)) {
      p.categories.forEach(c => categories.add(c));
    }
  });

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  // Static pages
  const staticPaths = ['', '/products', '/location', '/offers', '/contact', '/mylist'];
  staticPaths.forEach(path => {
    xml += '  <url>\n';
    xml += `    <loc>${baseUrl}${path}</loc>\n`;
    xml += '    <changefreq>daily</changefreq>\n';
    xml += '    <priority>1.0</priority>\n';
    xml += '  </url>\n';
  });

  // Dynamic Category Pages
  categories.forEach(cat => {
    const encodedCat = encodeURIComponent(cat);
    xml += '  <url>\n';
    xml += `    <loc>${baseUrl}/products?category=${encodedCat}</loc>\n`;
    xml += '    <changefreq>weekly</changefreq>\n';
    xml += '    <priority>0.8</priority>\n';
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  res.header('Content-Type', 'application/xml');
  res.status(200).send(xml);
});

// 7. GET robots.txt
app.get('/robots.txt', (req, res) => {
  const content = `# https://www.robotstxt.org/robotstxt.html
User-agent: *
Allow: /
Disallow: /admin

# Sitemap URL
Sitemap: https://mykiranastore.ca/sitemap.xml
`;
  res.header('Content-Type', 'text/plain');
  res.status(200).send(content);
});


// --- Google Reviews API ---
app.get('/api/reviews', (req, res) => {
  try {
    const reviews = getStoredReviews();
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve reviews' });
  }
});

app.post('/api/reviews/sync', async (req, res) => {
  try {
    const fresh = await syncReviews();
    res.json({ success: true, data: fresh });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync reviews', message: err.message });
  }
});

// --- Instagram Feed API ---
app.get('/api/instagram', (req, res) => {
  try {
    const feed = getStoredInstagramFeed();
    res.json(feed);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve Instagram feed' });
  }
});

app.post('/api/instagram/sync', async (req, res) => {
  try {
    const fresh = await syncInstagram();
    res.json({ success: true, data: fresh });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync Instagram', message: err.message });
  }
});

// --- Calgary & Airdrie Street Address Search & Reverse Geo API ---
const ADDRESSES_GEO_FILE = path.join(__dirname, 'src', 'data', 'calgaryAirdrieGeo.json');
const ADDRESSES_FILE = path.join(__dirname, 'src', 'data', 'calgaryAirdrieAddresses.json');
const POSTAL_GEO_FILE = path.join(__dirname, 'src', 'data', 'postalGeo.json');
let addressIndexCache = null;
let postalGeoCache = null;

const STREET_SYNONYMS = {
  STREET: 'ST',
  STR: 'ST',
  AVENUE: 'AV',
  AVE: 'AV',
  ROAD: 'RD',
  DRIVE: 'DR',
  DRV: 'DR',
  CRESCENT: 'CR',
  CRES: 'CR',
  COURT: 'CT',
  PLACE: 'PL',
  TRAIL: 'TR',
  TRL: 'TR',
  BOULEVARD: 'BLVD',
  LANE: 'LN',
  CIRCLE: 'CIR',
  TERRACE: 'TE',
  TERR: 'TE',
  PARKWAY: 'PKWY',
  COMMON: 'CM',
  SQUARE: 'SQ',
  POINT: 'PT',
  MOUNT: 'MT',
  GREEN: 'GR',
  GATE: 'GT',
  CLOSE: 'CL',
  HEIGHTS: 'HT',
  LANDING: 'LDG',
  RIDGE: 'RI',
  VIEW: 'VW'
};

const KEEP_UPPER_WORDS = new Set(['NE', 'NW', 'SE', 'SW', 'N', 'S', 'E', 'W']);

function toSmartTitleCase(str) {
  return String(str || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(word => {
      const clean = word.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (KEEP_UPPER_WORDS.has(clean)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function normalizeForSearch(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\b(\d+)(?:ST|ND|RD|TH)\b/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(tok => STREET_SYNONYMS[tok] || tok);
}

function getAddressIndex() {
  if (addressIndexCache) return addressIndexCache;
  try {
    const useGeo = fs.existsSync(ADDRESSES_GEO_FILE);
    const targetFile = useGeo ? ADDRESSES_GEO_FILE : ADDRESSES_FILE;
    if (!fs.existsSync(targetFile)) {
      addressIndexCache = [];
      return addressIndexCache;
    }
    const rawList = JSON.parse(fs.readFileSync(targetFile, 'utf8'));
    addressIndexCache = rawList.map(item => {
      const raw = Array.isArray(item) ? item[0] : item;
      const lat = Array.isArray(item) ? item[1] : null;
      const lon = Array.isArray(item) ? item[2] : null;
      const display = raw.split(',').map(part => toSmartTitleCase(part)).join(', ');
      const normTokens = normalizeForSearch(raw);
      const norm = normTokens.join(' ');
      const compact = normTokens.join('');
      return { raw: display, norm, compact, lat, lon };
    });
    console.log(`[AddressSearch] Loaded ${addressIndexCache.length} Calgary & Airdrie addresses.`);
    return addressIndexCache;
  } catch (err) {
    console.error('[AddressSearch] Failed to load address index:', err.message);
    addressIndexCache = [];
    return addressIndexCache;
  }
}

function getPostalGeoIndex() {
  if (postalGeoCache) return postalGeoCache;
  try {
    if (!fs.existsSync(POSTAL_GEO_FILE)) {
      postalGeoCache = [];
      return postalGeoCache;
    }
    postalGeoCache = JSON.parse(fs.readFileSync(POSTAL_GEO_FILE, 'utf8'));
    return postalGeoCache;
  } catch (err) {
    console.error('[AddressSearch] Failed to load postal geo index:', err.message);
    postalGeoCache = [];
    return postalGeoCache;
  }
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function parseUnitAndStreetQuery(rawQuery) {
  const cleaned = String(rawQuery || '').replace(/\s+/g, ' ').trim();
  const unitWithStreet = cleaned.match(/^((?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)\s*[a-z0-9-]+)(?:\s*[-,]\s*|\s+)(.+)$/i);
  if (unitWithStreet) {
    return {
      unitPrefix: toSmartTitleCase(unitWithStreet[1]),
      streetQuery: unitWithStreet[2].trim()
    };
  }
  const unitNumberOnly = cleaned.match(/^(?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)\s*([a-z0-9-]+)$/i);
  if (unitNumberOnly) {
    return {
      unitPrefix: null,
      streetQuery: unitNumberOnly[1].trim()
    };
  }
  if (/^(?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)$/i.test(cleaned)) {
    return { unitPrefix: toSmartTitleCase(cleaned), streetQuery: '' };
  }
  return { unitPrefix: null, streetQuery: cleaned };
}

app.get('/api/addresses/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  const { unitPrefix, streetQuery } = parseUnitAndStreetQuery(q);
  const tokens = normalizeForSearch(streetQuery);
  const compactQuery = tokens.join('');

  if (tokens.length === 0 || compactQuery.length < 2) {
    return res.json({ unitPrefix, results: [] });
  }

  const index = getAddressIndex();
  const normQuery = tokens.join(' ');
  const exactNormPrefix = [];
  const exactCompactPrefix = [];
  const tokenPrefix = [];
  const substringMatches = [];
  const firstToken = tokens[0];

  for (let i = 0; i < index.length; i++) {
    const entry = index[i];

    if (entry.norm.startsWith(normQuery)) {
      exactNormPrefix.push(entry.raw);
      if (exactNormPrefix.length >= 8) break;
      continue;
    }

    if (entry.compact.startsWith(compactQuery) && exactCompactPrefix.length < 8) {
      exactCompactPrefix.push(entry.raw);
      continue;
    }

    let allMatch = true;
    for (let t = 0; t < tokens.length; t++) {
      if (!entry.norm.includes(tokens[t])) {
        allMatch = false;
        break;
      }
    }

    if (allMatch) {
      if (entry.norm.startsWith(firstToken) && tokenPrefix.length < 8) {
        tokenPrefix.push(entry.raw);
      } else if (substringMatches.length < 8) {
        substringMatches.push(entry.raw);
      }
    } else if (compactQuery.length >= 4 && entry.compact.includes(compactQuery) && substringMatches.length < 8) {
      substringMatches.push(entry.raw);
    }
  }

  const combined = exactNormPrefix.concat(exactCompactPrefix, tokenPrefix, substringMatches).slice(0, 8);
  const formattedResults = unitPrefix
    ? combined.map(addr => `${unitPrefix}, ${addr}`)
    : combined;

  res.json({ unitPrefix, results: formattedResults });
});

app.get('/api/addresses/reverse', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
  }

  const index = getAddressIndex();
  let bestAddr = null;
  let bestAddrScore = Infinity;

  for (let i = 0; i < index.length; i++) {
    const entry = index[i];
    if (entry.lat == null || entry.lon == null) continue;
    const dLat = entry.lat - lat;
    const dLon = (entry.lon - lon) * 0.63; // cos(51 deg) longitude scale for Calgary
    const score = dLat * dLat + dLon * dLon;
    if (score < bestAddrScore) {
      bestAddrScore = score;
      bestAddr = entry;
    }
  }

  if (!bestAddr) {
    return res.json({ found: false, message: 'Address geo data is unavailable.' });
  }

  const distanceKm = Number(haversineKm(lat, lon, bestAddr.lat, bestAddr.lon).toFixed(2));
  if (distanceKm > 5) {
    return res.json({
      found: false,
      distanceKm,
      message: 'Your current location is outside our Calgary & Airdrie delivery area. Please enter your delivery address manually.'
    });
  }

  const postalList = getPostalGeoIndex();
  let bestPostal = null;
  let bestPostalScore = Infinity;
  for (let i = 0; i < postalList.length; i++) {
    const [code, pLat, pLon] = postalList[i];
    const dLat = pLat - lat;
    const dLon = (pLon - lon) * 0.63;
    const score = dLat * dLat + dLon * dLon;
    if (score < bestPostalScore) {
      bestPostalScore = score;
      bestPostal = code;
    }
  }

  res.json({
    found: true,
    address: bestAddr.raw,
    postalCode: bestPostal,
    distanceKm
  });
});

// Serve built frontend assets in production with anti-cache headers for sw.js and index.html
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
