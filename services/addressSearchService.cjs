const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const ADDRESSES_GEO_FILE = path.join(ROOT_DIR, 'src', 'data', 'calgaryAirdrieGeo.json');
const POSTAL_GEO_FILE = path.join(ROOT_DIR, 'src', 'data', 'postalGeo.json');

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
    if (!fs.existsSync(ADDRESSES_GEO_FILE)) {
      addressIndexCache = [];
      return addressIndexCache;
    }
    const rawList = JSON.parse(fs.readFileSync(ADDRESSES_GEO_FILE, 'utf8'));
    addressIndexCache = rawList.map(item => {
      const raw = Array.isArray(item) ? item[0] : item;
      const lat = Array.isArray(item) ? item[1] : null;
      const lon = Array.isArray(item) ? item[2] : null;
      const display = raw.split(',').map(part => toSmartTitleCase(part)).join(', ');
      const normTokens = normalizeForSearch(raw);
      return { raw: display, norm: normTokens.join(' '), compact: normTokens.join(''), lat, lon };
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
  let cleaned = String(rawQuery || '').replace(/\s+/g, ' ').trim();
  cleaned = cleaned
    .replace(/\b[A-Z]\d[A-Z]\s*\d[A-Z]\d\b/gi, ' ')
    .replace(/,?\s*\b(?:AB|Alberta)\b/gi, ' ')
    .replace(/,?\s*\bCanada\b/gi, ' ')
    .replace(/\s*,\s*,+/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const unitWithStreet = cleaned.match(/^((?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)\s*[a-z0-9-]+)(?:\s*[-,]\s*|\s+)(.+)$/i);
  if (unitWithStreet) {
    return {
      unitPrefix: toSmartTitleCase(unitWithStreet[1]),
      streetQuery: unitWithStreet[2].trim()
    };
  }
  const unitNumberOnly = cleaned.match(/^(?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)\s*([a-z0-9-]+)$/i);
  if (unitNumberOnly) {
    return { unitPrefix: null, streetQuery: unitNumberOnly[1].trim() };
  }
  if (/^(?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)$/i.test(cleaned)) {
    return { unitPrefix: toSmartTitleCase(cleaned), streetQuery: '' };
  }
  return { unitPrefix: null, streetQuery: cleaned };
}

function searchAddresses(rawQuery) {
  const { unitPrefix, streetQuery } = parseUnitAndStreetQuery(rawQuery);
  const tokens = normalizeForSearch(streetQuery);
  const compactQuery = tokens.join('');

  if (tokens.length === 0 || compactQuery.length < 2) {
    return { unitPrefix, results: [] };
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
  const results = unitPrefix ? combined.map(addr => `${unitPrefix}, ${addr}`) : combined;
  return { unitPrefix, results };
}

function reverseGeocode(lat, lon) {
  const index = getAddressIndex();
  let bestAddr = null;
  let bestAddrScore = Infinity;

  for (let i = 0; i < index.length; i++) {
    const entry = index[i];
    if (entry.lat == null || entry.lon == null) continue;
    const dLat = entry.lat - lat;
    const dLon = (entry.lon - lon) * 0.63;
    const score = dLat * dLat + dLon * dLon;
    if (score < bestAddrScore) {
      bestAddrScore = score;
      bestAddr = entry;
    }
  }

  if (!bestAddr) {
    return { found: false, message: 'Address geo data is unavailable.' };
  }

  const distanceKm = Number(haversineKm(lat, lon, bestAddr.lat, bestAddr.lon).toFixed(2));
  if (distanceKm > 5) {
    return {
      found: false,
      distanceKm,
      message: 'Your current location is outside our Calgary & Airdrie delivery area. Please enter your delivery address manually.'
    };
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

  return {
    found: true,
    address: bestAddr.raw,
    postalCode: bestPostal,
    distanceKm
  };
}

module.exports = {
  searchAddresses,
  reverseGeocode
};
