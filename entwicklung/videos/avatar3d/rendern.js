// Rendert die 3D-Avatare (figur: k = Herr Konrad, f = Herr Förderer, c = CHAOS-BOT) aus figur.html als PNG (rund, durchsichtiger Rand). Offline, braucht Playwright.
// node rendern.js <ausgabe.png> ['{"figur":"k","n":800,"auf":0,"lid":0,"gier":0.15,"nick":0}'] [weitere Paare ...]
// Playwright ist global installiert, deshalb vorher: $env:NODE_PATH = "$env:USERPROFILE\Tools\node\node_modules"
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), url = require('url');
(async () => {
  const browser = await chromium.launch({ channel: process.env.KANAL || 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  try {
    const page = await browser.newPage();
    await page.goto(url.pathToFileURL(path.join(__dirname, 'figur.html')).href);
    console.log('Grafik:', await page.evaluate(() => grafik()));
    const a = process.argv.slice(2);
    if (a[0] === 'serie') {      // node rendern.js serie plan.json, plan = [{datei, opt}, ...]
      const serie = JSON.parse(fs.readFileSync(a[1], 'utf8')), t0 = Date.now();
      for (let i = 0; i < serie.length; i++) {
        const d = await page.evaluate(o => zeichne(o), serie[i].opt);
        fs.writeFileSync(serie[i].datei, Buffer.from(d.split(',')[1], 'base64'));
        if (i % 500 === 0) console.log(`${i}/${serie.length}  ${Math.round((Date.now() - t0) / 1000)} s`);
      }
      return;
    }
    for (let i = 0; i < a.length; i += 2) {
      const t = Date.now();
      const d = await page.evaluate(o => zeichne(o), JSON.parse(a[i + 1] || '{}'));
      fs.writeFileSync(a[i], Buffer.from(d.split(',')[1], 'base64'));
      console.log(path.basename(a[i]), Date.now() - t, 'ms');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
