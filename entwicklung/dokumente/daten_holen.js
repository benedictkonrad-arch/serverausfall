/* Holt die Eingangsdaten für loesungsbuch.js aus der gebauten Kampagne (index.html):
     dump.json  – Systeme, Schritte, Codes, Codebuchstaben, Tipps
     sol.json   – Logbuch-Lösungen (L) und Prüfregeln der Arbeitsblätter (chk)
     s_<System>_<Schritt>.jpg, finale.jpg, dims.json – Bildschirmfotos der Schritte
   Aufruf: node entwicklung/dokumente/daten_holen.js <Zielordner>
   Danach: LB_DATEN=<Zielordner> node entwicklung/dokumente/loesungsbuch.js <ausgabe.docx>
   Braucht Playwright (NODE_PATH) und Edge. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ZIEL = path.resolve(process.argv[2] || 'lb-daten');
const SPIEL = 'file:///' + path.resolve(__dirname, '..', '..', 'index.html').replace(/\\/g, '/');
fs.mkdirSync(ZIEL, { recursive: true });

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto(SPIEL);
  const daten = await p.evaluate(() => {
    const res = CH.map((c, ci) => ({ title: c.title, theme: c.theme, code: c.code, ab: c.ab || '',
      steps: c.steps.map((s, si) => ({ t: s.t, kann: !!s.kann, hints: s.hints || [], letters: stepLetters(ci, si) })) }));
    const L = CH.map((c, ci) => { const st = c.steps.find(s => s.t === 'Logbuch'); if (!st) return []; st.html();
      return (LOG[ci] || []).map(t => t.replace(/\[\[([^\]|]+)[^\]]*\]\]/g, '«$1»').replace(/<[^>]+>/g, '')); });
    const chk = {}; for (const k in CHECKS) chk[k] = CHECKS[k].map(x => ({ label: x[0], tip: x[2] }));
    return { dump: { res }, sol: { Q: {}, M: {}, L, chk } };
  });
  fs.writeFileSync(path.join(ZIEL, 'dump.json'), JSON.stringify(daten.dump, null, 1));
  fs.writeFileSync(path.join(ZIEL, 'sol.json'), JSON.stringify(daten.sol, null, 1));

  const dims = {};
  const foto = async (name, oben) => {
    const box = await p.evaluate(oben => { const card = document.querySelector('#main .card'); const r = card.getBoundingClientRect();
      let top = r.top; const st = card.querySelector('.steps'); if (oben && st) { const n = st.nextElementSibling; top = (n || st).getBoundingClientRect().bottom + 8; }
      return { x: r.left + scrollX, y: top + scrollY, width: r.width, height: Math.min(r.bottom - top, 1100) }; }, oben);
    await p.screenshot({ path: path.join(ZIEL, name), clip: box, type: 'jpeg', quality: 78, fullPage: true });
    dims[name] = [Math.round(box.width), Math.round(box.height)];
  };
  await p.evaluate(() => { S.team = 'Lösung'; S.ohneKlasse = true; S.unlocked = CH.map((c, i) => i); });
  for (let ci = 0; ci < daten.dump.res.length; ci++)
    for (let si = 0; si < daten.dump.res[ci].steps.length; si++) {
      await p.evaluate(([c, s]) => { openCh(c); S.step[c] = s; render(); scrollTo(0, 0); }, [ci, si]);
      await p.waitForTimeout(250);
      await foto(`s_${ci}_${si}.jpg`, true);
    }
  await p.evaluate(() => { S.free = true; finale(); scrollTo(0, 0); }); await p.waitForTimeout(400);
  await foto('finale.jpg', false);
  fs.writeFileSync(path.join(ZIEL, 'dims.json'), JSON.stringify(dims));
  console.log('Daten und', Object.keys(dims).length, 'Bilder in', ZIEL);
  await b.close();
})();
