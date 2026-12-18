/* Tipps im Scratch-Arbeitsblatt: erst auf Klick, in zwei Stufen. Braucht python -m http.server 8765 im Repo-Ordner.
   Aufruf: node entwicklung/tests/test_tipps.js [Ordner für Bilder] */
const { chromium } = require('playwright');
let fehler = 0; const ok = (b, t) => { console.log((b ? '  ✔ ' : '  ✘ ') + t); if (!b) fehler++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1500, height: 900 }, locale: 'de-DE' }); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.goto('http://127.0.0.1:8765/'); await p.evaluate(() => { S.team = 'Test'; S.ohneKlasse = true; S.free = true; save(); openWB('B4'); });
  await p.waitForSelector('#wbab .tpst[data-t="B4-9"]', { timeout: 30000 });
  const st = p.locator('#wbab .tpst[data-t="B4-9"]'), sicht = () => p.evaluate(() => document.getElementById('wbab').innerText);
  const tip = await p.evaluate(() => TEIL['B4-9'][2]);
  ok((await st.innerText()).trim() === '💡 Tipp', 'am Anfang steht nur der Knopf „💡 Tipp“');
  const alle = await p.evaluate(() => { const t = document.getElementById('wbab').innerText; return Object.keys(TEIL).filter(k => k.startsWith('B4-') && t.includes(TEIL[k][0] === 'C' ? CHECKS.B4[TEIL[k][2]][2] : TEIL[k][2])); });
  ok(alle.length === 0, 'kein genauer Tipp im Blatt sichtbar ' + alle);
  if (process.argv[2]) { await st.scrollIntoViewIfNeeded(); await p.screenshot({ path: process.argv[2] + '/tipp0.png' }); }
  await st.locator('button').click(); ok(/Schau bei\s*Variablen/.test(await st.innerText()) && !(await st.innerText()).includes(tip), 'Stufe 1: nur die Gruppe');
  await p.evaluate(() => edCheck('B4')); await p.evaluate(() => document.querySelector('#wbsc iframe').contentWindow.vm.runtime.emitProjectChanged()); await p.waitForTimeout(2500);
  ok(/Schau bei/.test(await st.innerText()), 'offener Tipp bleibt nach der nächsten Prüfung offen');
  await st.locator('button').click(); ok((await st.innerText()).includes(tip), 'Stufe 2: genauer Hinweis');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/tipp2.png' });
  await p.click('#wbsc .edgr button[data-m="max"]'); ok((await p.innerText('#edauf')).includes(tip), 'Aufgabenleiste zeigt denselben Stand');
  await p.locator('#edauf button', { hasText: 'ausblenden' }).click(); ok(!(await p.innerText('#edauf')).includes(tip), 'Tipps lassen sich ausblenden');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/tippvoll.png' });
  await p.evaluate(() => document.querySelector('#wbsc iframe').contentWindow.vm.runtime.getTargetForStage().createVariable('z', 'Zahlenliste', 'list')); await p.evaluate(() => document.querySelector('#wbsc iframe').contentWindow.vm.runtime.emitProjectChanged());
  await p.waitForFunction(() => /erfüllt/.test(document.querySelector('#wbab .tpst[data-t="B4-9"]').textContent), null, { timeout: 15000 }); ok(true, 'erfüllt: Haken statt Tipp');
  // „Wissen“: jeder Block nur einmal und mit Erklärung
  const fehlt = await p.evaluate(() => [...new Set(Object.values(TEILBLK).flat().filter(x => !x.startsWith('txt:') && !BLKERK[blkSig(x)]).map(blkSig))]); ok(!fehlt.length, 'alle Blöcke haben eine Erklärung ' + fehlt);
  await p.evaluate(() => { if (!document.getElementById('edwis')) edWissen(); });
  const doppelt = []; let n = 0;
  for (const s of ['B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10']) { await p.evaluate(s => { WB.cur = s; wbDraw(); }, s); await p.waitForTimeout(50);
    const e = await p.evaluate(s => { const o = []; let n = 0; const au = document.getElementById('edauf'); [...document.querySelectorAll('#wbab input[type=checkbox][data-k]:not([data-neben])')].forEach((c, i) => { if (!TEILBLK[c.dataset.k]) return; n++; au.dataset.i = i; const w = document.getElementById('edwis'); if (w) edWissen(); edWissen(); const x = document.getElementById('edwis'), bl = [...x.querySelectorAll('.sbil')].map(q => q.textContent.trim()); if (new Set(bl).size !== bl.length || x.querySelectorAll('table').length > 1) o.push(c.dataset.k); }); return { o, n }; }, s); doppelt.push(...e.o); n += e.n; }
  ok(n === await p.evaluate(() => Object.keys(TEILBLK).length) && !doppelt.length, `kein Block doppelt in „Wissen“ (${n} Teilschritte) ` + doppelt);
  if (process.argv[2]) { await p.evaluate(() => { WB.cur = 'B5'; wbDraw(); }); await p.waitForFunction(() => /gespeichert/.test(document.getElementById('edst').textContent)); await p.evaluate(() => { const L = [...document.querySelectorAll('#wbab input[type=checkbox][data-k]:not([data-neben])')]; document.getElementById('edauf').dataset.i = L.findIndex(c => c.dataset.k === 'B5-28'); if (document.getElementById('edwis')) edWissen(); edWissen(); }); await p.screenshot({ path: process.argv[2] + '/wissen.png' }); }
  const ohne = await p.evaluate(() => Object.keys(TEIL).filter(k => !tippGruppen(k))); console.log('  nur eine Stufe:', ohne.join(', ') || '–');
  ok(js.length === 0, 'keine JavaScript-Fehler ' + js.join(' | ')); await b.close(); console.log(fehler ? fehler + ' Fehler' : 'Alles grün.'); process.exit(fehler ? 1 : 0);
})().catch(e => { console.log('ABBRUCH', e.message); process.exit(1); });
