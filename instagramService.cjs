const fs = require('fs');
const path = require('path');

const INSTAGRAM_USERNAME = 'mykiranastore_ca';
const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_USERNAME}/`;
const CALGARY_TIMEZONE = 'America/Edmonton';
const DATA_FILE = path.join(__dirname, 'src', 'data', 'instagramFeed.json');
const IMG_DIR = path.join(__dirname, 'public', 'instagram');

// Baseline fallback in case network is down or initial run
const DEFAULT_INSTAGRAM_FEED = {
  username: INSTAGRAM_USERNAME,
  name: "mykiranastore",
  bio: "Indian grocery store in Calgary • Weekly in-store deals & fresh arrivals",
  profileUrl: INSTAGRAM_URL,
  followers: "859+",
  following: "4",
  lastSynced: new Date().toISOString(),
  posts: [
    {
      id: "insta-1",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdMaIwkkoiY/",
      imageUrl: "/instagram/post-1.jpg",
      originalImageUrl: null,
      caption: "THIS WEEK DEALS (11th Sep - 17th Sep): Sona Masoori Rice, Matta Rice, Daawat Basmati Rice & weekly pantry staples on special discount!",
      likes: "In-Store Specials",
      date: "September 12, 2026"
    },
    {
      id: "insta-2",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdMZ6awkiUf/",
      imageUrl: "/instagram/post-2.jpg",
      originalImageUrl: null,
      caption: "Fresh shipment of authentic Indian spices, pickles, and traditional juices in stock. Visit us in Calgary!",
      likes: "Fresh Arrivals",
      date: "September 12, 2026"
    },
    {
      id: "insta-3",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdMUWx0Ej3a/",
      imageUrl: "/instagram/post-3.jpg",
      originalImageUrl: null,
      caption: "Special offers on authentic flours (atta), lentils, and traditional snacks. Open 7 days a week.",
      likes: "Weekly Offers",
      date: "September 11, 2026"
    },
    {
      id: "insta-4",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdMH8bfkh13/",
      imageUrl: "/instagram/post-4.jpg",
      originalImageUrl: null,
      caption: "Fresh vegetables and South Indian spices arrived. Best prices on all daily kitchen essentials.",
      likes: "New Stock",
      date: "September 10, 2026"
    },
    {
      id: "insta-5",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdBw-rDF1m-/",
      imageUrl: "/instagram/post-5.jpg",
      originalImageUrl: null,
      caption: "Pooja items, sweets, and festival treats now available for your celebrations in Calgary!",
      likes: "Festival Special",
      date: "September 8, 2026"
    },
    {
      id: "insta-6",
      postUrl: "https://www.instagram.com/mykiranastore_ca/p/DdBwvqOoAoQ/",
      imageUrl: "/instagram/post-6.jpg",
      originalImageUrl: null,
      caption: "Quality Indian groceries delivered to your home or available in-store at 6520 36 St NE, Calgary.",
      likes: "Store Update",
      date: "September 7, 2026"
    }
  ]
};

let midnightTimer = null;

function ensureDirs() {
  const dataDir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(IMG_DIR)) {
    fs.mkdirSync(IMG_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_INSTAGRAM_FEED, null, 2), 'utf8');
  }
}

function getStoredInstagramFeed() {
  try {
    ensureDirs();
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (data && Array.isArray(data.posts)) {
      data.posts = data.posts.map(p => ({
        ...p,
        caption: sanitizeCaption(p.caption)
      }));
    }
    return data;
  } catch (err) {
    console.error('[InstagramService] Error reading stored feed:', err.message);
    return DEFAULT_INSTAGRAM_FEED;
  }
}

function saveInstagramFeed(data) {
  try {
    ensureDirs();
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[InstagramService] Error saving feed:', err.message);
    return false;
  }
}

async function downloadImage(remoteUrl, localPath) {
  try {
    const res = await fetch(remoteUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Referer': 'https://www.instagram.com/'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 512) throw new Error('Image response too small');
    fs.writeFileSync(localPath, buffer);
    return true;
  } catch (err) {
    console.warn(`[InstagramService] Failed to download image from ${String(remoteUrl).slice(0, 50)}...`, err.message);
    return false;
  }
}

function formatPostDate(rawDate) {
  if (!rawDate) return 'Recently';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return parsed.toLocaleDateString('en-US', {
    timeZone: CALGARY_TIMEZONE,
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

function sanitizeCaption(raw) {
  if (!raw || typeof raw !== 'string') {
    return 'Weekly in-store Indian grocery deals & fresh arrivals';
  }
  let str = raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  // 1. Look for text in quotes (Instagram OCR provides: text that says "...")
  const quoteMatch = str.match(/text that says ["“]([\s\S]*?)["”]/i);
  if (quoteMatch && quoteMatch[1]) {
    let inner = quoteMatch[1].trim();
    inner = inner.replace(/(403[-.\s]?497[-.\s]?2777|Unit\s*1125.*|6520\s*36\s*St.*|Calgary,\s*AB.*)/gi, '').trim();
    const headlineMatch = inner.match(/(THIS WEEK DEALS|Tent Sale|VINAYAKA CHAVITHI|Divine Ganesha|POOJA ITEMS)[\s\S]*/i);
    if (headlineMatch) {
      inner = headlineMatch[0];
    }
    inner = inner.replace(/^([KTVM\/\s\-_]+My\s*Kiranastore|Grocery\s*General\s*Store|Grocery&GeneralStore|Grocen\s*rocery&General\d*|NA\s*C[ИI]THI)[\s:\-_]*/gi, '').trim();
    inner = inner.replace(/^([KTVM\/\s\-_]+My\s*Kirana\s*store)[\s:\-_]*/gi, '').trim();
    inner = inner.replace(/\s+/g, ' ').trim();

    if (inner.length > 95) {
      inner = inner.slice(0, 92) + '...';
    }
    if (inner.length >= 8) {
      return inner;
    }
  }

  // 2. Strip standard Instagram OCR noise prefixes
  str = str.replace(/^(pet food|food|card|calendar|poster|globe amaranth|herb|vegetable|wafer|juice|spice|text|banner)(,\s*(pet food|food|card|calendar|poster|globe amaranth|herb|vegetable|wafer|juice|spice|text|banner))*\s*(and\s*text\.?)?/gi, '').trim();
  str = str.replace(/^[,\s.:\-–—]+/, '').trim();

  if (!str || str.length < 5) {
    return 'Weekly in-store Indian grocery deals & fresh arrivals';
  }
  if (str.length > 95) {
    str = str.slice(0, 92) + '...';
  }
  return str;
}

// Tier 1: Official Instagram Graph API (requires INSTAGRAM_ACCESS_TOKEN)
async function fetchViaGraphApi() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return null;

  const mediaUrl = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,timestamp,thumbnail_url&limit=8&access_token=${encodeURIComponent(token)}`;
  const mediaRes = await fetch(mediaUrl);
  if (!mediaRes.ok) {
    throw new Error(`Instagram Graph API HTTP ${mediaRes.status}`);
  }
  const mediaJson = await mediaRes.json();
  const items = Array.isArray(mediaJson.data) ? mediaJson.data : [];
  if (items.length === 0) return null;

  let followers = null;
  try {
    const profileRes = await fetch(`https://graph.instagram.com/me?fields=followers_count&access_token=${encodeURIComponent(token)}`);
    if (profileRes.ok) {
      const profileJson = await profileRes.json();
      if (profileJson.followers_count) {
        followers = `${Number(profileJson.followers_count).toLocaleString('en-US')}+`;
      }
    }
  } catch (_) {}

  const posts = items.slice(0, 8).map((item, idx) => ({
    idx: idx + 1,
    postUrl: item.permalink || INSTAGRAM_URL,
    imageUrl: item.media_type === 'VIDEO' ? (item.thumbnail_url || item.media_url) : item.media_url,
    caption: sanitizeCaption(item.caption),
    date: formatPostDate(item.timestamp)
  }));

  return { followers, posts, source: 'instagram_graph_api' };
}

// Tier 2: External JSON / RSS / Atom Feed URL (requires INSTAGRAM_FEED_URL, e.g. Behold.so or RSS.app)
async function fetchViaFeedUrl() {
  const feedUrl = process.env.INSTAGRAM_FEED_URL;
  if (!feedUrl) return null;

  const res = await fetch(feedUrl, {
    headers: { 'User-Agent': 'MyKiranaStoreBot/1.0' }
  });
  if (!res.ok) {
    throw new Error(`INSTAGRAM_FEED_URL HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') || '';
  const body = await res.text();

  if (contentType.includes('json') || body.trim().startsWith('{') || body.trim().startsWith('[')) {
    const parsed = JSON.parse(body);
    const list = Array.isArray(parsed)
      ? parsed
      : (parsed.posts || parsed.items || parsed.data || []);

    const posts = list.slice(0, 8).map((item, idx) => ({
      idx: idx + 1,
      postUrl: item.permalink || item.url || item.link || INSTAGRAM_URL,
      imageUrl: item.mediaUrl || item.media_url || item.image || item.imageUrl || item.thumbnailUrl || item.sizes?.medium?.mediaUrl,
      caption: sanitizeCaption(item.caption || item.title || item.description || item.content_text),
      date: formatPostDate(item.timestamp || item.date_published || item.pubDate)
    })).filter(p => p.imageUrl);

    if (posts.length > 0) {
      return { followers: null, posts, source: 'instagram_feed_json' };
    }
    return null;
  }

  // Parse RSS / Atom XML
  const itemMatches = body.match(/<(item|entry)[\s\S]*?<\/\1>/gi) || [];
  const posts = [];
  for (let i = 0; i < Math.min(itemMatches.length, 8); i++) {
    const block = itemMatches[i];
    const linkMatch = block.match(/<link[^>]*href="([^"]+)"/i) || block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const mediaMatch = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]*url="([^"]+)"/i) ||
                       block.match(/<img[^>]*src="([^"]+)"/i);
    const titleMatch = block.match(/<(?:title|description|summary|content)[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/(?:title|description|summary|content)>/i);
    const dateMatch = block.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i);

    const imageUrl = mediaMatch ? mediaMatch[1].replace(/&amp;/g, '&') : null;
    if (!imageUrl) continue;

    posts.push({
      idx: posts.length + 1,
      postUrl: linkMatch ? linkMatch[1].trim() : INSTAGRAM_URL,
      imageUrl,
      caption: sanitizeCaption(titleMatch ? titleMatch[1] : ''),
      date: formatPostDate(dateMatch ? dateMatch[1].trim() : null)
    });
  }

  return posts.length > 0 ? { followers: null, posts, source: 'instagram_feed_rss' } : null;
}

// Tier 3: Instagram web_profile_info HTTP API (no Chrome needed; works best with INSTAGRAM_SESSION_ID)
async function fetchViaWebProfileApi() {
  const headers = {
    'x-ig-app-id': '936619743392459',
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': INSTAGRAM_URL
  };
  if (process.env.INSTAGRAM_SESSION_ID) {
    headers['Cookie'] = `sessionid=${process.env.INSTAGRAM_SESSION_ID}`;
  }

  const res = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${INSTAGRAM_USERNAME}`, { headers });
  if (!res.ok) {
    throw new Error(`web_profile_info HTTP ${res.status}`);
  }
  const json = await res.json();
  const user = json?.data?.user;
  if (!user) return null;

  const edges = user?.edge_owner_to_timeline_media?.edges || [];
  if (edges.length === 0) return null;

  const followersCount = user?.edge_followed_by?.count;
  const followers = followersCount ? `${Number(followersCount).toLocaleString('en-US')}+` : null;

  const posts = edges.slice(0, 8).map((edge, idx) => {
    const node = edge.node || {};
    const rawCaption = node?.edge_media_to_caption?.edges?.[0]?.node?.text || node.accessibility_caption || '';
    return {
      idx: idx + 1,
      postUrl: node.shortcode ? `https://www.instagram.com/p/${node.shortcode}/` : INSTAGRAM_URL,
      imageUrl: node.display_url || node.thumbnail_src,
      caption: sanitizeCaption(rawCaption),
      date: node.taken_at_timestamp ? formatPostDate(node.taken_at_timestamp * 1000) : 'Recently'
    };
  }).filter(p => p.imageUrl);

  return posts.length > 0 ? { followers, posts, source: 'instagram_web_api' } : null;
}

// Tier 4: Local Chrome/Puppeteer fallback (only used if Chrome is installed locally)
async function scrapeInstagramWithChrome() {
  const chromePaths = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];

  const executablePath = chromePaths.find(cp => fs.existsSync(cp));
  if (!executablePath) {
    return null;
  }

  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto(INSTAGRAM_URL, { waitUntil: 'networkidle2', timeout: 25000 });

    const rawData = await page.evaluate(() => {
      let followers = null;
      const m = document.body.innerText.match(/([0-9,KMkm.]+)\s*followers/i);
      if (m) followers = m[1];

      const anchors = Array.from(document.querySelectorAll('a[href*="/p/"]'));
      const postsList = [];
      const seen = new Set();

      anchors.forEach((a, idx) => {
        const postUrl = a.href;
        if (seen.has(postUrl)) return;
        seen.add(postUrl);

        const img = a.querySelector('img');
        const imageUrl = img ? img.src : null;
        let caption = img ? (img.alt || '') : '';
        caption = caption.replace(/^Photo by [^.]+on[^.]+\./i, '').trim();
        if (caption.startsWith('May be an image of')) {
          caption = caption.replace(/^May be an image of\s*/i, '');
        }

        if (imageUrl) {
          postsList.push({
            idx: idx + 1,
            postUrl,
            imageUrl,
            caption: caption || 'Weekly in-store Indian grocery deals & fresh arrivals'
          });
        }
      });

      return { followers, posts: postsList.slice(0, 8) };
    });

    if (!rawData.posts || rawData.posts.length === 0) return null;
    return {
      followers: rawData.followers,
      posts: rawData.posts.map(p => ({ ...p, caption: sanitizeCaption(p.caption), date: 'Recently' })),
      source: 'puppeteer_fallback'
    };
  } finally {
    await browser.close();
  }
}

async function fetchLatestInstagramData() {
  const strategies = [
    { name: 'Graph API', fn: fetchViaGraphApi },
    { name: 'Feed URL', fn: fetchViaFeedUrl },
    { name: 'Web Profile API', fn: fetchViaWebProfileApi },
    { name: 'Local Chrome', fn: scrapeInstagramWithChrome }
  ];

  for (const strategy of strategies) {
    try {
      const result = await strategy.fn();
      if (result && Array.isArray(result.posts) && result.posts.length > 0) {
        console.log(`[InstagramService] Fetched ${result.posts.length} posts via ${strategy.name}.`);
        return result;
      }
    } catch (err) {
      console.warn(`[InstagramService] ${strategy.name} skipped/failed: ${err.message}`);
    }
  }

  return null;
}

async function syncInstagram() {
  console.log(`[InstagramService] Starting Instagram sync for @${INSTAGRAM_USERNAME}...`);
  try {
    ensureDirs();
    const fetched = await fetchLatestInstagramData();
    if (!fetched) {
      console.warn('[InstagramService] No live Instagram source succeeded; preserving stored feed.');
      return getStoredInstagramFeed();
    }

    const posts = [];
    for (const p of fetched.posts) {
      const filename = `post-${p.idx}.jpg`;
      const localFile = path.join(IMG_DIR, filename);
      const webPath = `/instagram/${filename}`;

      let hasImage = false;
      if (p.imageUrl) {
        hasImage = await downloadImage(p.imageUrl, localFile);
      }

      posts.push({
        id: `insta-${p.idx}`,
        postUrl: p.postUrl,
        imageUrl: hasImage ? webPath : (p.imageUrl || webPath),
        originalImageUrl: p.imageUrl,
        caption: sanitizeCaption(p.caption),
        likes: "In-Store Special",
        date: p.date || "Recently"
      });
    }

    const existing = getStoredInstagramFeed();
    const payload = {
      username: INSTAGRAM_USERNAME,
      name: "mykiranastore",
      bio: "Indian grocery store in Calgary • Weekly in-store deals & fresh arrivals",
      profileUrl: INSTAGRAM_URL,
      followers: fetched.followers ? `${fetched.followers} followers` : (existing.followers || "859+ followers"),
      following: "4",
      lastSynced: new Date().toISOString(),
      source: fetched.source || "live_instagram_sync",
      posts: posts.length > 0 ? posts : existing.posts
    };

    saveInstagramFeed(payload);
    console.log(`[InstagramService] Successfully synced ${payload.posts.length} posts for @${INSTAGRAM_USERNAME}!`);
    return payload;
  } catch (err) {
    console.warn('[InstagramService] Live sync encountered issue, preserving stored feed:', err.message);
    return getStoredInstagramFeed();
  }
}

function getCalgaryDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CALGARY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(date);

  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  return {
    dateKey: `${map.year}-${String(map.month).padStart(2, '0')}-${String(map.day).padStart(2, '0')}`,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second
  };
}

function getMsUntilNextCalgaryMidnight(now = new Date()) {
  const current = getCalgaryDateParts(now);
  const elapsedMsToday = ((current.hour * 3600) + (current.minute * 60) + current.second) * 1000 + now.getMilliseconds();
  let candidateMs = (24 * 3600 * 1000) - elapsedMsToday;
  if (candidateMs <= 0) candidateMs += 24 * 3600 * 1000;

  // Adjust for DST transition days (23h or 25h days in America/Edmonton)
  let target = new Date(now.getTime() + candidateMs);
  let targetParts = getCalgaryDateParts(target);
  if (targetParts.dateKey === current.dateKey) {
    // 25-hour fall-back day: add 1 hour
    candidateMs += 3600 * 1000;
  } else if (targetParts.hour === 1) {
    // 23-hour spring-forward day: subtract 1 hour
    candidateMs -= 3600 * 1000;
  }

  return Math.max(candidateMs, 1000);
}

function scheduleNextCalgaryMidnightSync() {
  if (midnightTimer) {
    clearTimeout(midnightTimer);
  }

  const delayMs = getMsUntilNextCalgaryMidnight();
  const nextRunIso = new Date(Date.now() + delayMs).toLocaleString('en-CA', {
    timeZone: CALGARY_TIMEZONE,
    dateStyle: 'medium',
    timeStyle: 'medium'
  });
  console.log(`[InstagramService] Next daily flyer refresh scheduled for ${nextRunIso} (${CALGARY_TIMEZONE}).`);

  midnightTimer = setTimeout(async () => {
    try {
      await syncInstagram();
    } catch (err) {
      console.error('[InstagramService] Scheduled midnight sync error:', err.message);
    } finally {
      scheduleNextCalgaryMidnightSync();
    }
  }, delayMs);

  if (typeof midnightTimer.unref === 'function') {
    midnightTimer.unref();
  }
}

function initInstagramService() {
  ensureDirs();

  // Catch up on startup only if the stored feed wasn't already synced today (Calgary time)
  const stored = getStoredInstagramFeed();
  const todayCalgary = getCalgaryDateParts(new Date()).dateKey;
  const lastSyncedCalgary = stored?.lastSynced ? getCalgaryDateParts(new Date(stored.lastSynced)).dateKey : null;

  if (lastSyncedCalgary !== todayCalgary) {
    setTimeout(() => {
      syncInstagram().catch(err => console.error('[InstagramService] Initial sync error:', err.message));
    }, 4000);
  }

  scheduleNextCalgaryMidnightSync();
}

module.exports = {
  getStoredInstagramFeed,
  syncInstagram,
  initInstagramService,
  DEFAULT_INSTAGRAM_FEED
};
