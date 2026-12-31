import puppeteer from 'puppeteer-core'; import { pathToFileURL } from 'url';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }), g = await b.newPage();
await g.setViewport({ width: 1600, height: 900 }); await g.goto(pathToFileURL(import.meta.dirname + '/index.html').href); await g.waitForSelector('html.ready');
await g.addStyleTag({ content: '#stage>*:not(#scene),#stage::after{display:none!important}#scene{transition:none!important}' });
for (const [n, p] of Object.entries({ '1-sunset': 0, '2-tomatoes': .135, '3-beetroot': .29, '4-broth': .44, '5-stars': .54, '6-scallop': .64, '7-milk': .79, '8-egg': .925, '9-sunrise': 1 })) { await g.evaluate(q => window.__jump(q), p); await new Promise(r => setTimeout(r, 300)); await g.screenshot({ path: `photo/ref/${n}.jpg`, type: 'jpeg', quality: 90 }); }
await b.close();
