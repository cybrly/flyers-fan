// Opens every page of the built site in a real browser and fails on crashes or
// broken values. Run after `npm run build`: node scripts/check-pages.mjs
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..');
const PORT = 4199;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const ROUTES = new Set(['nhl', 'records', 'milestones', 'shifts', 'analytics', 'search', 'verdict']);
const cache = new Map();
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/_vercel/')) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(); }
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5);
    if (!ROUTES.has(name)) { res.writeHead(404); return res.end('{}'); }
    try {
      if (!cache.has(req.url)) cache.set(req.url, (async () => {
        const mod = await import(`../api/${name}.js`);
        const r = await mod.default(new Request(url));
        return [r.status, Buffer.from(await r.arrayBuffer())];
      })());
      const [status, body] = await cache.get(req.url);
      res.writeHead(status, { 'content-type': 'application/json' });
      return res.end(body);
    } catch { cache.delete(req.url); res.writeHead(502); return res.end('{}'); }
  }
  let file = resolve(root, 'dist', `.${url.pathname}`);
  if (!file.startsWith(resolve(root, 'dist')) || !existsSync(file) || statSync(file).isDirectory()) file = resolve(root, 'dist/index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1');

// text each page must contain once its data has loaded
const PAGES = {
  dashboard: /points behind|point cushion|season/i, schedule: /record/i, standings: /points behind #1/i,
  game: /game tape/i, playoffs: /playoffs/i, roster: /forwards/i, compare: /player a/i, trends: /season trajectory/i,
  coaches: /coaches directory/i, draft: /draft/i, records: /stanley cups/i, goalies: /crease watch/i,
  verdicts: /finishing/i, forecast: /playoff probability|forecast/i, analytics: /5v5 xg share/i, definitions: /definitions/i,
};
const BAD = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object|Invalid Date|went wrong|not loaded|Couldn't load/i;
const failures = [];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function check([name, expect], attempt = 1) {
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 }, timezoneId: 'America/New_York', serviceWorkers: 'block' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`crash: ${e.message.slice(0, 160)}`));
  await page.goto(`http://localhost:${PORT}/${name}`);
  await page.waitForTimeout(3000);
  for (let i = 0; i < 14; i++) {
    const btn = await page.$('main button[aria-expanded="false"]');
    if (!btn) break;
    await btn.click().catch(() => {});
  }
  await page.waitForTimeout(6000);
  const text = await page.innerText('main').catch(() => '');
  if (!expect.test(text)) errors.push('expected content is missing');
  const bad = text.match(BAD);
  if (bad) errors.push(`broken value "${bad[0]}" near "${text.slice(Math.max(0, bad.index - 50), bad.index + 40).replace(/\s+/g, ' ')}"`);
  await page.context().close();
  if (errors.length && attempt < 2) return check([name, expect], attempt + 1); // one retry for network blips
  errors.forEach((e) => failures.push(`/${name}: ${e}`));
  console.log(`${errors.length ? 'FAIL' : 'ok  '} /${name}`);
}
const queue = Object.entries(PAGES);
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await check(queue.shift()); }));
await browser.close();
server.close();
if (failures.length) { console.log(failures.map((f) => `- ${f}`).join('\n')); process.exitCode = 1; }
