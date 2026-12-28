// Zero-dependency proxy server: hides the WeatherAPI key and serves the dashboard.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const KEY = process.env.WEATHERAPI_KEY;
const PORT = process.env.PORT || 3000;
const CACHE_MS = 60_000; // WeatherAPI data changes ~every 15 min; protects your quota
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const cache = new Map();

async function upstream(endpoint, params) {
  const url = new URL(`https://api.weatherapi.com/v1/${endpoint}.json`);
  url.search = new URLSearchParams({ key: KEY, ...params });
  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.v;
  const res = await fetch(url);
  const body = await res.json();
  const v = { status: res.status, body };
  if (res.ok) cache.set(cacheKey, { t: Date.now(), v });
  return v;
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      if (!KEY) return send(res, 500, { error: { message: 'WEATHERAPI_KEY가 설정되지 않았습니다 (.env 확인)' } });
      const q = (url.searchParams.get('q') || '').trim();
      if (!q || q.length > 100) return send(res, 400, { error: { message: 'q 파라미터가 필요합니다' } });
      if (url.pathname === '/api/weather') {
        const r = await upstream('forecast', { q, days: 3, aqi: 'yes', alerts: 'no', lang: 'ko' });
        return send(res, r.status, r.body);
      }
      if (url.pathname === '/api/search') {
        const r = await upstream('search', { q });
        return send(res, r.status, r.body);
      }
      return send(res, 404, { error: { message: 'not found' } });
    }
    // static files
    const file = path.normalize(path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  } catch (e) {
    send(res, 502, { error: { message: '날씨 서버 호출 실패: ' + e.message } });
  }
}).listen(PORT, () => console.log(`Dashboard: http://localhost:${PORT}${KEY ? '' : '  (⚠ WEATHERAPI_KEY 없음)'}`));
