// node shot.mjs outDir WxH p1 p2 ...   stills of the film for review
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [out, dim, ...ps] = process.argv.slice(2), [w, h] = dim.split('x').map(Number);
const type = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(import.meta.dirname, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 100000, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
const g = await b.newPage(); await g.setViewport({ width: w, height: h, isMobile: w < 600, hasTouch: w < 600 });
g.on('console', m => ['error', 'warn'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 900))); g.on('pageerror', e => console.log('PAGEERR', e.message));
await g.goto(`http://localhost:${srv.address().port}/`); await g.waitForSelector('html.loaded');
console.log(await g.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
fs.mkdirSync(out, { recursive: true });
for (const p of ps) { if (p[0] === '#') await g.evaluate(s => { document.querySelector(s).scrollIntoView(); }, p); else await g.evaluate(q => window.__jump(q), +p); if (process.env.N && p === '#reserve') await g.evaluate(n => { const r = document.querySelector('#night'); r.value = n; r.dispatchEvent(new Event('input')); }, process.env.N); await new Promise(r => setTimeout(r, 900)); await g.screenshot({ path: `${out}/${w}-${p.replace('#', '')}.jpg`, type: 'jpeg', quality: 85 }); }
if (process.env.FPS) { await g.reload(); await g.waitForSelector('html.loaded'); console.log('frames ms', await g.evaluate(async () => { const r = []; for (const q of [0, .135, .54, .79]) { scrollTo(0, q * (document.querySelector('#film').offsetHeight - innerHeight)); await new Promise(z => setTimeout(z, 3500)); let n = 0; const t = performance.now(); await new Promise(z => { const f = () => { n++; performance.now() - t > 2000 ? z() : requestAnimationFrame(f); }; f(); }); r.push([q, +((performance.now() - t) / n).toFixed(1), document.querySelector('#scene').width]); } return JSON.stringify(r); })); }
await b.close(); srv.close();
