// Prüft die Erklärvideos: Knöpfe an der richtigen Stelle, Abspielen, Schließen, Hinweis bei fehlender Datei.
// Nutzt Edge (KANAL), weil das Chromium von Playwright kein H.264 abspielt. Braucht keinen Server.
const { chromium } = require('playwright');
const path = require('path'), url = require('url'), fs = require('fs'), os = require('os');
const wurzel = path.resolve(__dirname, '../..');
(async () => {
  const b = await chromium.launch({ channel: process.env.KANAL || 'msedge' }); let fehler = 0;
  const ok = (name, x) => { console.log(x ? 'ok    ' : 'FEHLER', name); if (!x) fehler++; };
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url.pathToFileURL(path.join(wurzel, 'index.html')).href);
    const spielt = async () => { await p.waitForFunction(() => { const v = document.querySelector('#ovcard video'); return v && v.readyState >= 2 && v.currentTime > .3; }, null, { timeout: 10000 }); return p.evaluate(() => document.querySelector('#ovcard video').duration); };
    ok('kein Video vor dem Klick geladen', await p.locator('video').count() === 0);
    await p.click('button:has-text("📺")'); ok('Intro spielt (ca. 68 s)', Math.abs(await spielt() - 67.6) < 2);
    if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'video_intro.png') });
    await p.keyboard.press('Escape'); ok('Esc schließt und stoppt das Video', await p.locator('video').count() === 0 && !(await p.isVisible('#overlay')));
    if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'prolog.png') });
    await p.fill('#team', 'Test'); await p.click('text=Mission starten');
    const knopf = async (c, s) => { await p.evaluate(([c, s]) => { openCh(c); goStep(s); }, [c, s]); return p.locator('#main button:has-text("📺")').count(); };
    const n = []; for (let s = 0; s < await p.evaluate(() => CH[4].steps.length); s++) n.push(await knopf(4, s));
    ok('System 5: Knopf erst ab Schritt 3, danach immer', n[0] === 0 && n[1] === 0 && n.slice(2).every(x => x === 1));
    ok('anderes System ohne Knopf', await knopf(1, 2) === 0);
    const m = []; for (let s = 0; s < await p.evaluate(() => CH[0].steps.length); s++) m.push(await knopf(0, s));
    ok('System 1: zwei Knöpfe erst ab Schritt 3, danach immer', m[0] === 0 && m[1] === 0 && m.slice(2).every(x => x === 2));
    await knopf(0, 2); if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'system1.png') });
    for (const n of ['Lineare Suche', 'Binäre Suche']) {
      await p.click(`#main button:has-text("📺 ${n}")`); ok(n + ' spielt (30 s)', Math.abs(await spielt() - 30) < .5 && (await p.textContent('#ovcard h2')).includes(n));
      await p.keyboard.press('Escape');
    }
    await knopf(4, 2); if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'system5.png') });
    await p.click('#main button:has-text("📺")'); ok('Bubble Sort spielt (ca. 125 s)', Math.abs(await spielt() - 124.9) < 2);
    await p.click('#ovcard button:has-text("Schließen")'); ok('Knopf schließt das Video', await p.locator('video').count() === 0);
    ok('keine JavaScript-Fehler', errs.length === 0); if (errs.length) console.log(errs);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kampagne-')); fs.copyFileSync(path.join(wurzel, 'index.html'), path.join(tmp, 'index.html'));
    const q = await b.newPage(); await q.goto(url.pathToFileURL(path.join(tmp, 'index.html')).href); await q.click('button:has-text("📺")');
    await q.waitForSelector('#vidfb', { state: 'visible', timeout: 5000 }).catch(() => {}); ok('einzelne Datei ohne Videos: verständlicher Hinweis', await q.isVisible('#vidfb'));
    fs.rmSync(tmp, { recursive: true, force: true });
  } finally { await b.close(); }
  process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
