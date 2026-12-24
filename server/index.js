import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const VIDEO_UPLOAD_DIR = path.join(__dirname, 'uploads', 'videos');
const PORT = Number(process.env.PORT) || 3001;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '42mb' }));

// Strict SSRF-safe allowlist for upstream MP3 sound paths
const SAFE_SOUND_PATH = /^\/media\/sounds\/[a-zA-Z0-9._-]+\.(mp3|wav|ogg)$/;
const UPSTREAM_BASE = 'https://www.myinstants.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

const cache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 5;

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSoundsFromHtml(html, langLabel) {
  const results = [];
  const seen = new Set();

  // Split by each sound card container
  const blocks = html.split(/<div class="instant">/);
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const audioMatch = /play\('(\/media\/sounds\/[^']+)'/.exec(block);
    if (!audioMatch) continue;
    const soundPath = audioMatch[1];
    if (!SAFE_SOUND_PATH.test(soundPath) || seen.has(soundPath)) continue;

    // Extract title from the anchor link
    const titleMatch = /class="instant-link[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(block);
    const rawTitle = titleMatch
      ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ''))
      : path.basename(soundPath, path.extname(soundPath)).replace(/[-_]+/g, ' ');

    if (!rawTitle) continue;
    seen.add(soundPath);

    const id = crypto.createHash('sha1').update(soundPath).digest('hex').slice(0, 12);
    results.push({
      id,
      title: rawTitle,
      path: soundPath,
      streamUrl: `/api/audio?path=${encodeURIComponent(soundPath)}`,
      downloadUrl: `/api/audio?path=${encodeURIComponent(soundPath)}&download=1&name=${encodeURIComponent(rawTitle)}`,
      format: path.extname(soundPath).replace('.', '').toUpperCase() || 'MP3',
      lang: langLabel
    });
  }

  // Fallback regex if markup changes slightly
  if (results.length === 0) {
    const re = /play\('(\/media\/sounds\/[^']+)'/g;
    for (const m of html.matchAll(re)) {
      const soundPath = m[1];
      if (!SAFE_SOUND_PATH.test(soundPath) || seen.has(soundPath)) continue;
      seen.add(soundPath);
      const rawTitle = path
        .basename(soundPath, path.extname(soundPath))
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const id = crypto.createHash('sha1').update(soundPath).digest('hex').slice(0, 12);
      results.push({
        id,
        title: rawTitle,
        path: soundPath,
        streamUrl: `/api/audio?path=${encodeURIComponent(soundPath)}`,
        downloadUrl: `/api/audio?path=${encodeURIComponent(soundPath)}&download=1&name=${encodeURIComponent(rawTitle)}`,
        format: path.extname(soundPath).replace('.', '').toUpperCase() || 'MP3',
        lang: langLabel
      });
    }
  }

  return results;
}

async function fetchHtml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const r = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html' }
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

// Live search across 150,000+ real MP3 meme & SFX sounds
app.get('/api/sounds', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
  const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';

  const effectiveQuery = q || (category && category !== 'all' ? category : '');
  const cacheKey = `sounds:${effectiveQuery}:${page}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    let url;
    let langLabel = 'Global';
    if (effectiveQuery) {
      url = `${UPSTREAM_BASE}/en/search/?name=${encodeURIComponent(effectiveQuery)}&page=${page}`;
      langLabel = /hindi|desi|bollywood|hera|pheri|cid|mirzapur|indian|bhabhi|mod|babu|bhai|gaali|gali|moye/i.test(
        effectiveQuery
      )
        ? 'Hindi'
        : 'SFX / Meme';
    } else {
      url = `${UPSTREAM_BASE}/en/index/in/?page=${page}`;
      langLabel = 'Hindi / IN';
    }

    const html = await fetchHtml(url);
    const items = parseSoundsFromHtml(html, langLabel);
    const payload = { query: effectiveQuery, page, count: items.length, items };
    cache.set(cacheKey, { ts: Date.now(), data: payload });
    return res.json(payload);
  } catch (err) {
    console.error('[SoundVault search]', err?.message);
    return res.status(502).json({
      error: 'Could not reach live sound library right now. Try again in a moment.',
      items: []
    });
  }
});

// Trending Hindi / India or English / US sounds
app.get('/api/trending', async (req, res) => {
  const region = req.query.region === 'us' ? 'us' : 'in';
  const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
  const cacheKey = `trending:${region}:${page}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const url = `${UPSTREAM_BASE}/en/index/${region}/?page=${page}`;
    const html = await fetchHtml(url);
    const items = parseSoundsFromHtml(html, region === 'in' ? 'Hindi / IN' : 'English / US');
    const payload = { region, page, count: items.length, items };
    cache.set(cacheKey, { ts: Date.now(), data: payload });
    return res.json(payload);
  } catch (err) {
    console.error('[SoundVault trending]', err?.message);
    return res.status(502).json({ error: 'Failed to load trending sounds.', items: [] });
  }
});

// Real audio file metadata (size in bytes, format, status) for quality check
app.get('/api/audio-info', async (req, res) => {
  const soundPath = typeof req.query.path === 'string' ? req.query.path : '';
  if (!SAFE_SOUND_PATH.test(soundPath)) {
    return res.status(400).json({ error: 'Invalid sound path' });
  }
  const cacheKey = `info:${soundPath}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const upstream = await fetch(`${UPSTREAM_BASE}${soundPath}`, {
      method: 'HEAD',
      headers: { 'User-Agent': UA }
    });
    if (!upstream.ok) return res.status(404).json({ error: 'Audio not found' });
    const bytes = Number(upstream.headers.get('content-length')) || 0;
    const type = upstream.headers.get('content-type') || 'audio/mpeg';
    const data = {
      ok: true,
      bytes,
      sizeLabel: bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : bytes > 0 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : 'Unknown',
      contentType: type,
      format: path.extname(soundPath).replace('.', '').toUpperCase() || 'MP3'
    };
    cache.set(cacheKey, { ts: Date.now(), data });
    return res.json(data);
  } catch {
    return res.status(502).json({ error: 'Could not inspect audio info' });
  }
});

// Direct audio stream & download proxy (NEVER redirects user to external site!)
app.get('/api/audio', async (req, res) => {
  const soundPath = typeof req.query.path === 'string' ? req.query.path : '';
  if (!SAFE_SOUND_PATH.test(soundPath)) {
    return res.status(400).json({ error: 'Invalid sound path' });
  }

  const isDownload = req.query.download === '1';
  const rawName = typeof req.query.name === 'string' ? req.query.name : path.basename(soundPath);
  const ext = path.extname(soundPath) || '.mp3';
  const safeBase =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'cutcrate-audio';

  try {
    const upstream = await fetch(`${UPSTREAM_BASE}${soundPath}`, {
      headers: { 'User-Agent': UA }
    });
    if (!upstream.ok) {
      return res.status(404).json({ error: 'Audio file unavailable' });
    }
    const arrayBuf = await upstream.arrayBuffer();
    const buf = Buffer.from(arrayBuf);

    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (isDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${safeBase}${ext}"`);
    }
    return res.end(buf);
  } catch {
    return res.status(502).json({ error: 'Failed to stream audio' });
  }
});

// Custom uploaded audio library
const ALLOWED_EXT = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
const SAFE_FILE = /^[a-zA-Z0-9_-]{4,60}\.(mp3|wav|ogg|m4a)$/;

app.get('/api/custom-sfx', (req, res) => {
  try {
    const files = fs
      .readdirSync(UPLOAD_DIR)
      .filter((f) => SAFE_FILE.test(f))
      .map((f) => {
        const stat = fs.statSync(path.join(UPLOAD_DIR, f));
        const metaPath = path.join(UPLOAD_DIR, `${f}.json`);
        let meta = { title: f.replace(/\.(mp3|wav|ogg|m4a)$/, ''), lang: 'Hindi' };
        if (fs.existsSync(metaPath)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          } catch {
            // ignore
          }
        }
        return {
          id: `custom-${f}`,
          file: f,
          title: String(meta.title || f),
          lang: meta.lang === 'English' ? 'English' : 'Hindi',
          format: path.extname(f).replace('.', '').toUpperCase(),
          sizeBytes: stat.size,
          streamUrl: `/api/custom-sfx/${encodeURIComponent(f)}`,
          downloadUrl: `/api/custom-sfx/${encodeURIComponent(f)}?download=1`
        };
      });
    res.json({ items: files });
  } catch {
    res.json({ items: [] });
  }
});

app.get('/api/custom-sfx/:file', (req, res) => {
  const file = path.basename(req.params.file || '');
  if (!SAFE_FILE.test(file)) return res.status(400).json({ error: 'Invalid filename' });
  const target = path.join(UPLOAD_DIR, file);
  if (!fs.existsSync(target)) return res.status(404).json({ error: 'Not found' });
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
  }
  return res.sendFile(target);
});

app.post('/api/custom-sfx', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 60) : '';
  const lang = req.body?.lang === 'English' ? 'English' : 'Hindi';
  const originalName = typeof req.body?.filename === 'string' ? req.body.filename : '';
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';

  if (!title) return res.status(400).json({ error: 'Title is required.' });
  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return res.status(400).json({ error: 'Only .mp3, .wav, .ogg, .m4a files are allowed.' });
  }
  const match = /^data:audio\/[a-zA-Z0-9.+-]+;base64,(.+)$/.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Invalid audio payload.' });

  const buf = Buffer.from(match[1], 'base64');
  if (buf.length === 0 || buf.length > 8 * 1024 * 1024) {
    return res.status(400).json({ error: 'Audio file must be under 8 MB.' });
  }

  const safeFile = `sfx_${crypto.randomBytes(6).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, safeFile), buf);
  fs.writeFileSync(
    path.join(UPLOAD_DIR, `${safeFile}.json`),
    JSON.stringify({ title, lang })
  );

  return res.status(201).json({
    item: {
      id: `custom-${safeFile}`,
      file: safeFile,
      title,
      lang,
      format: ext.replace('.', '').toUpperCase(),
      sizeBytes: buf.length,
      streamUrl: `/api/custom-sfx/${encodeURIComponent(safeFile)}`,
      downloadUrl: `/api/custom-sfx/${encodeURIComponent(safeFile)}?download=1`
    }
  });
});

app.delete('/api/custom-sfx/:file', (req, res) => {
  const file = path.basename(req.params.file || '');
  if (!SAFE_FILE.test(file)) return res.status(400).json({ error: 'Invalid filename' });
  const target = path.join(UPLOAD_DIR, file);
  if (fs.existsSync(target)) fs.unlinkSync(target);
  if (fs.existsSync(`${target}.json`)) fs.unlinkSync(`${target}.json`);
  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// MP4 Meme Videos Search, Quality Metadata & Direct Download Proxy
// mode=loops -> Tenor (Hindi & English loops, ZERO watermark, no audio track)
// mode=voice -> Vlipsy (MP4 clips WITH real voice/audio, clearly labeled WM)
// Strictly allowlisted URLs (SSRF-safe)
// ---------------------------------------------------------------------------
const SAFE_TENOR_URL = /^https:\/\/media\.tenor\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+\.mp4$/;
const SAFE_VLIPSY_URL = /^https:\/\/cdn\.vlipsy\.com\/clips\/[a-zA-Z0-9_-]+\/[0-9]+p-watermark\.mp4(\?token=[a-zA-Z0-9_.-]+)?$/;
const isSafeVideoUrl = (url) => SAFE_TENOR_URL.test(url) || SAFE_VLIPSY_URL.test(url);

function parseVlipsyClips(html, query) {
  const unescaped = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  const results = [];
  const seen = new Set();

  const re = /"title":"([^"]{2,100})"[\s\S]{0,600}?"480p":\{"width":(\d+),"height":(\d+),"url":"(https:\/\/cdn\.vlipsy\.com\/clips\/[^"]+\.mp4[^"]*)"/g;
  for (const m of unescaped.matchAll(re)) {
    const title = decodeHtmlEntities(m[1]);
    const width = Number(m[2]) || 854;
    const height = Number(m[3]) || 480;
    const vUrl = m[4];
    if (!SAFE_VLIPSY_URL.test(vUrl) || seen.has(vUrl)) continue;
    seen.add(vUrl);
    const id = `vlp_${crypto.createHash('sha1').update(vUrl.split('?')[0]).digest('hex').slice(0, 12)}`;
    results.push({
      id,
      title,
      videoUrl: vUrl,
      streamUrl: `/api/video?url=${encodeURIComponent(vUrl)}`,
      downloadUrl: `/api/video?url=${encodeURIComponent(vUrl)}&download=1&name=${encodeURIComponent(title)}`,
      format: 'MP4',
      quality: `${height}p`,
      hasAudio: true,
      hasWatermark: true,
      width,
      height,
      lang: /hindi|desi|indian/i.test(query) ? 'Hindi' : 'English / Global'
    });
    if (results.length >= 30) break;
  }

  if (results.length === 0) {
    const fallbackRe = /https:\/\/cdn\.vlipsy\.com\/clips\/[a-zA-Z0-9_-]+\/480p-watermark\.mp4(?:\?token=[a-zA-Z0-9_.-]+)?/g;
    for (const m of unescaped.matchAll(fallbackRe)) {
      const vUrl = m[0];
      if (!SAFE_VLIPSY_URL.test(vUrl) || seen.has(vUrl)) continue;
      seen.add(vUrl);
      const id = `vlp_${crypto.createHash('sha1').update(vUrl.split('?')[0]).digest('hex').slice(0, 12)}`;
      results.push({
        id,
        title: `${query} Clip ${results.length + 1}`,
        videoUrl: vUrl,
        streamUrl: `/api/video?url=${encodeURIComponent(vUrl)}`,
        downloadUrl: `/api/video?url=${encodeURIComponent(vUrl)}&download=1&name=${encodeURIComponent(query + '-' + (results.length + 1))}`,
        format: 'MP4',
        quality: '480p',
        hasAudio: true,
        hasWatermark: true,
        lang: /hindi|desi|indian/i.test(query) ? 'Hindi' : 'English / Global'
      });
      if (results.length >= 24) break;
    }
  }

  return results;
}

function titleFromVideoUrl(url) {
  try {
    const u = new URL(url);
    const base = path.basename(u.pathname, '.mp4');
    return base
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim()
      .slice(0, 72);
  } catch {
    return 'Meme Video Clip';
  }
}

app.get('/api/meme-videos', async (req, res) => {
  const mode = req.query.mode === 'voice' ? 'voice' : 'loops';
  const defaultQ = mode === 'voice' ? 'funny' : 'hindi meme';
  const q = typeof req.query.q === 'string' && req.query.q.trim()
    ? req.query.q.trim().slice(0, 70)
    : defaultQ;
  const cacheKey = `vids:${mode}:${q.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    if (mode === 'voice') {
      const url = `https://vlipsy.com/search/${encodeURIComponent(q)}`;
      const html = await fetchHtml(url);
      const items = parseVlipsyClips(html, q);
      const payload = { mode, query: q, count: items.length, items };
      cache.set(cacheKey, { ts: Date.now(), data: payload });
      return res.json(payload);
    }

    const slug = q
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    const url = `https://tenor.com/search/${encodeURIComponent(slug || 'hindi-meme')}-gifs`;
    const html = await fetchHtml(url);

    const rawMatches = [...html.matchAll(/https:\/\/media\.tenor\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+\.mp4/g)].map(
      (m) => m[0]
    );
    const bySlug = new Map();
    for (const vUrl of rawMatches) {
      if (!SAFE_TENOR_URL.test(vUrl)) continue;
      const slugKey = path.basename(vUrl, '.mp4').toLowerCase();
      const isHQ = /AAAPo\//i.test(vUrl);
      const existing = bySlug.get(slugKey);
      if (!existing || (isHQ && !existing.isHQ)) {
        bySlug.set(slugKey, { url: vUrl, isHQ });
      }
    }

    const isHindi = /hindi|desi|bollywood|hera|pheri|cid|mirzapur|indian|bhabhi|babu|bhai|kapoor|akshay|pankaj|rajpal|moye|taarak|jethalal|salman|shahrukh|hrithik|varun/i.test(
      q
    );
    const items = [...bySlug.values()].slice(0, 36).map(({ url: vUrl, isHQ }) => {
      const title = titleFromVideoUrl(vUrl);
      const id = `vid_${crypto.createHash('sha1').update(vUrl).digest('hex').slice(0, 12)}`;
      return {
        id,
        title,
        videoUrl: vUrl,
        streamUrl: `/api/video?url=${encodeURIComponent(vUrl)}`,
        downloadUrl: `/api/video?url=${encodeURIComponent(vUrl)}&download=1&name=${encodeURIComponent(title)}`,
        format: 'MP4',
        quality: isHQ ? 'HD' : 'STD',
        hasAudio: false,
        hasWatermark: false,
        lang: isHindi ? 'Hindi' : 'Global'
      };
    });

    const payload = { mode, query: q, count: items.length, items };
    cache.set(cacheKey, { ts: Date.now(), data: payload });
    return res.json(payload);
  } catch (err) {
    console.error('[SoundVault videos]', err?.message);
    return res.status(502).json({ error: 'Could not load meme videos right now.', items: [] });
  }
});

// ---------------------------------------------------------------------------
// Custom Local MP4 / WebM Meme Video Vault (Zero Watermark, FULL AUDIO)
// ---------------------------------------------------------------------------
const ALLOWED_VID_EXT = new Set(['.mp4', '.webm', '.mov']);
const SAFE_VID_FILE = /^[a-zA-Z0-9_-]{4,60}\.(mp4|webm|mov)$/;

app.get('/api/custom-videos', (req, res) => {
  try {
    const files = fs
      .readdirSync(VIDEO_UPLOAD_DIR)
      .filter((f) => SAFE_VID_FILE.test(f))
      .map((f) => {
        const stat = fs.statSync(path.join(VIDEO_UPLOAD_DIR, f));
        const metaPath = path.join(VIDEO_UPLOAD_DIR, `${f}.json`);
        let meta = { title: f.replace(/\.(mp4|webm|mov)$/, ''), lang: 'Hindi' };
        if (fs.existsSync(metaPath)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          } catch {
            // ignore
          }
        }
        return {
          id: `cvid-${f}`,
          file: f,
          title: String(meta.title || f),
          lang: meta.lang === 'English' ? 'English' : 'Hindi',
          format: path.extname(f).replace('.', '').toUpperCase(),
          quality: 'ORIGINAL',
          hasAudio: true,
          sizeBytes: stat.size,
          streamUrl: `/api/custom-videos/${encodeURIComponent(f)}`,
          downloadUrl: `/api/custom-videos/${encodeURIComponent(f)}?download=1`
        };
      });
    res.json({ items: files });
  } catch {
    res.json({ items: [] });
  }
});

app.get('/api/custom-videos/:file', (req, res) => {
  const file = path.basename(req.params.file || '');
  if (!SAFE_VID_FILE.test(file)) return res.status(400).json({ error: 'Invalid filename' });
  const target = path.join(VIDEO_UPLOAD_DIR, file);
  if (!fs.existsSync(target)) return res.status(404).json({ error: 'Not found' });
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
  }
  return res.sendFile(target);
});

app.post('/api/custom-videos', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
  const lang = req.body?.lang === 'English' ? 'English' : 'Hindi';
  const originalName = typeof req.body?.filename === 'string' ? req.body.filename : '';
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';

  if (!title) return res.status(400).json({ error: 'Title is required.' });
  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_VID_EXT.has(ext)) {
    return res.status(400).json({ error: 'Only .mp4, .webm, .mov files are allowed.' });
  }
  const match = /^data:video\/[a-zA-Z0-9.+-]+;base64,(.+)$/.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Invalid video payload.' });

  const buf = Buffer.from(match[1], 'base64');
  if (buf.length === 0 || buf.length > 30 * 1024 * 1024) {
    return res.status(400).json({ error: 'Video file must be under 30 MB.' });
  }

  const safeFile = `vid_${crypto.randomBytes(6).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(VIDEO_UPLOAD_DIR, safeFile), buf);
  fs.writeFileSync(
    path.join(VIDEO_UPLOAD_DIR, `${safeFile}.json`),
    JSON.stringify({ title, lang })
  );

  return res.status(201).json({
    item: {
      id: `cvid-${safeFile}`,
      file: safeFile,
      title,
      lang,
      format: ext.replace('.', '').toUpperCase(),
      quality: 'ORIGINAL',
      hasAudio: true,
      sizeBytes: buf.length,
      streamUrl: `/api/custom-videos/${encodeURIComponent(safeFile)}`,
      downloadUrl: `/api/custom-videos/${encodeURIComponent(safeFile)}?download=1`
    }
  });
});

app.delete('/api/custom-videos/:file', (req, res) => {
  const file = path.basename(req.params.file || '');
  if (!SAFE_VID_FILE.test(file)) return res.status(400).json({ error: 'Invalid filename' });
  const target = path.join(VIDEO_UPLOAD_DIR, file);
  if (fs.existsSync(target)) fs.unlinkSync(target);
  if (fs.existsSync(`${target}.json`)) fs.unlinkSync(`${target}.json`);
  return res.json({ ok: true });
});

app.get('/api/video-info', async (req, res) => {
  const vUrl = typeof req.query.url === 'string' ? req.query.url : '';
  if (!isSafeVideoUrl(vUrl)) {
    return res.status(400).json({ error: 'Invalid video URL' });
  }
  const cacheKey = `vinfo:${vUrl}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const upstream = await fetch(vUrl, { method: 'HEAD', headers: { 'User-Agent': UA } });
    if (!upstream.ok) return res.status(404).json({ error: 'Video not found' });
    const bytes = Number(upstream.headers.get('content-length')) || 0;
    const data = {
      ok: true,
      bytes,
      sizeLabel:
        bytes > 1024 * 1024
          ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
          : bytes > 0
            ? `${Math.max(1, Math.round(bytes / 1024))} KB`
            : 'Unknown',
      format: 'MP4'
    };
    cache.set(cacheKey, { ts: Date.now(), data });
    return res.json(data);
  } catch {
    return res.status(502).json({ error: 'Could not inspect video' });
  }
});

app.get('/api/video', async (req, res) => {
  const vUrl = typeof req.query.url === 'string' ? req.query.url : '';
  if (!isSafeVideoUrl(vUrl)) {
    return res.status(400).json({ error: 'Invalid video URL' });
  }
  const isDownload = req.query.download === '1';
  const rawName = typeof req.query.name === 'string' ? req.query.name : 'meme-video';
  const safeBase =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'cutcrate-meme';

  try {
    const upstream = await fetch(vUrl, { headers: { 'User-Agent': UA } });
    if (!upstream.ok) return res.status(404).json({ error: 'Video unavailable' });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (isDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${safeBase}.mp4"`);
    }
    return res.end(buf);
  } catch {
    return res.status(502).json({ error: 'Failed to stream video' });
  }
});

// ---------------------------------------------------------------------------
// Official YouTube Embed Sample (Playback ONLY — NO downloading/ripping)
// ---------------------------------------------------------------------------
app.get('/api/yt-memes', async (req, res) => {
  const q = typeof req.query.q === 'string' && req.query.q.trim()
    ? req.query.q.trim().slice(0, 80)
    : 'hindi meme template with sound';
  const cacheKey = `yt:${q.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const html = await fetchHtml(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
    );
    const re = /"videoId":"([a-zA-Z0-9_-]{11})","thumbnail":\{[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]{2,120})"/g;
    const seen = new Set();
    const items = [];
    for (const m of html.matchAll(re)) {
      const id = m[1];
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        title: decodeHtmlEntities(m[2]),
        thumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
      });
      if (items.length >= 18) break;
    }
    const payload = { query: q, count: items.length, items };
    cache.set(cacheKey, { ts: Date.now(), data: payload });
    return res.json(payload);
  } catch (err) {
    console.error('[SoundVault yt]', err?.message);
    return res.status(502).json({ error: 'Could not load YouTube embed samples.', items: [] });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'cutcrate' });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { dotfiles: 'ignore' }));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((err, req, res, _next) => {
  console.error('[CutCrate]', err?.message || err);
  res.status(500).json({ error: 'Internal server error' });
});

const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`CutCrate running at http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}`);
});
