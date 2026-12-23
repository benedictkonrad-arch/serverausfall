/* Test der Live-Übersicht mit lokalem Server und erfundenen Test-Decknamen (nie echte Schülerdaten).
   Vorbereitung (siehe server/README.md):
     1. server/.dev.vars mit LEHRER_SCHLUESSEL=<Testschlüssel> und ERLAUBT=http://localhost:8716,http://127.0.0.1:8716
     2. im Ordner server: wrangler d1 execute serverausfall --local --persist-to <kurzer Pfad> --file schema.sql
        und wrangler dev --local --port 8787 --ip 127.0.0.1 --persist-to <kurzer Pfad>
     3. python entwicklung/build.py --live http://127.0.0.1:8787 <ordner>/index.html
        und in <ordner>: python -m http.server 8716 --bind 127.0.0.1
   Aufruf: node entwicklung/tests/test_live.js [Ordner für Bildschirmfotos]
   Browser: Edge (channel msedge); andere über Umgebungsvariable CHROME (Pfad). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SPIEL = 'http://127.0.0.1:8716/', API = 'http://127.0.0.1:8787';
const SCHL = (fs.readFileSync(path.join(__dirname, '..', '..', 'server', '.dev.vars'), 'utf8').match(/LEHRER_SCHLUESSEL=(.+)/) || [])[1].trim();
const BILDER = process.argv[2] || '';
let fehler = 0;
const ok = (b, t) => { console.log((b ? '  ✔ ' : '  ✘ ') + t); if (!b) fehler++; };
const lehrer = (m, p, body) => fetch(API + p, { method: m, headers: { Authorization: 'Bearer ' + SCHL, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
const warte = ms => new Promise(r => setTimeout(r, ms));
const eintrag = async (code, name) => (await lehrer('GET', '/api/lehrer/stand/' + code)).stand.find(e => e.name === name);

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' });
  const neu = async (vorher) => {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
    const p = await ctx.newPage(); p.js = []; p.sends = []; p.fremd = new Set(); p.preflight = 0;
    p.on('pageerror', e => p.js.push(e.message));
    p.on('request', r => { const u = new URL(r.url());
      if (u.port === '8787') { if (r.method() === 'OPTIONS') p.preflight++; if (u.pathname === '/api/stand') p.sends.push({ body: JSON.parse(r.postData()), typ: r.headers()['content-type'] }); }
      else if (u.host !== '127.0.0.1:8716') p.fremd.add(u.host); });
    if (vorher) await ctx.addInitScript(s => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('serverausfall_kampagne_v1', s); } }, JSON.stringify(vorher));
    await p.goto(SPIEL); return p;
  };
  const foto = async (p, n) => { if (BILDER) await p.screenshot({ path: path.join(BILDER, n + '.png'), fullPage: false }); };

  console.log('0. Kapitelliste der Lehrerseite passt zum Spiel');
  {
    const p = await neu();
    const echt = await p.evaluate(() => CH.map(c => ({ t: c.title, s: c.steps.map(s => [s.t, s.kann ? 1 : 0]) })));
    const html = await (await fetch(SPIEL + 'lehrer.html')).text();
    const KAP = JSON.parse(html.match(/const KAP=(\[.*?\]);\r?\n/)[1]);
    ok(JSON.stringify(KAP.map(k => ({ t: k.t, s: k.s }))) === JSON.stringify(echt), `KAP aus build.py = CH im Spiel (${KAP.length} Systeme, ${KAP.reduce((a, k) => a + k.s.length, 0)} Schritte)`);
    await p.context().close();
  }

  console.log('1. Lehrkraft legt eine Testklasse an');
  const kl = await lehrer('POST', '/api/lehrer/klassen', { name: 'Testklasse 8z' });
  ok(/^[0-9A-Z]{6}$/.test(kl.code), 'Klassencode ' + kl.code);
  const kode = kl.code.slice(0, 3) + '-' + kl.code.slice(3);

  console.log('2. Neue Schülerin startet mit Klassencode (Falke 27)');
  const a = await neu();
  ok(await a.locator('text=Wie heißt du in der Kampagne?').count() === 1, 'Startseite fragt nach Decknamen');
  await a.click('button:has-text("Würfeln")'); ok(/^\S+ \d\d$/.test(await a.inputValue('#team')), '🎲 würfelt einen Decknamen: ' + await a.inputValue('#team'));
  await a.fill('#team', 'Falke 27'); await a.click('text=Mission starten');
  ok(await a.locator('#klCode').isVisible(), 'Klassendialog geht auf');
  await a.fill('#klCode', 'ABC-DEF'); await a.click('button:has-text("Los geht’s")');
  await a.waitForSelector('#klMsg.bad'); ok((await a.textContent('#klMsg')).includes('gibt es nicht'), 'falscher Klassencode wird abgelehnt');
  await a.fill('#klCode', kode.toLowerCase()); await a.fill('#klName', 'Max Mustermann <b>'); await a.click('button:has-text("Los geht’s")');
  ok((await a.textContent('#klMsg')).includes('2 bis 20 Zeichen'), 'Deckname mit Sonderzeichen wird abgelehnt');
  await a.fill('#klName', 'Falke 27'); await a.click('button:has-text("Los geht’s")');
  await a.waitForFunction(() => S.klasse && S.team === 'Falke 27'); await foto(a, '1_karte_mit_klasse');
  await warte(2500);
  let e = await eintrag(kl.code, 'Falke 27'); ok(e && e.kapitel === -1, 'Eintrag in der Übersicht (auf der Karte)');
  ok((await a.textContent('#klInfo')).includes('Testklasse 8z'), 'Kopfzeile zeigt die Klasse: ' + await a.textContent('#klInfo'));
  // Fortschritt: System 1, die ersten drei Schritte erledigt und die Kann-Aufgabe (Schritt 7; Schritt 6 ist das Logbuch)
  await a.evaluate(() => { openCh(0); ['0-0', '0-1', '0-2', '0-6'].forEach(k => S.done[k] = true); S.step[0] = 3; S.log = { 0: ['GEHEIMER LOGBUCHTEXT'] }; save(); render(); });
  await warte(2500);
  e = await eintrag(kl.code, 'Falke 27');
  ok(e && e.kapitel === 0 && e.schritt === 3 && e.erledigt === '0-0,0-1,0-2' && e.zusatz === '0-6' && e.aufgabe === 'Üben', 'Fortschritt kommt an: ' + JSON.stringify(e && { k: e.kapitel, s: e.schritt, er: e.erledigt, z: e.zusatz, a: e.aufgabe }));
  const s0 = a.sends[a.sends.length - 1];
  ok(s0 && Object.keys(s0.body).sort().join() === 'a,ch,d,f,i,k,n,s,z' && /^[1-3]{8}$/.test(s0.body.s), 'gesendet wird nur k, n, ch, i, a, d, z, s (Sterne), f');
  ok(!a.sends.some(s => JSON.stringify(s.body).includes('GEHEIM')), 'Logbuch wird nie gesendet');
  ok(a.sends.every(s => /^text\/plain/.test(s.typ)) && a.preflight === 0, 'Content-Type text/plain, keine Vorabprüfung (Preflight)');
  const n1 = a.sends.length; await warte(4000); ok(a.sends.length === n1, 'ohne Änderung wird nichts erneut gesendet');
  const code1 = await a.evaluate(() => shortCode());

  console.log('3. Nachrüsten: Spieler mitten im Spiel ohne Klasse (Dachs 41)');
  const alt = { team: 'Dachs 41', ch: 1, step: { 0: 0, 1: 2 }, done: { '0-0': true, '0-1': true, '0-2': true, '0-3': true, '0-4': true, '1-0': true, '1-1': true }, unlocked: [0, 1], hints: {}, log: {}, finished: null, started: Date.now() - 864e5 };
  const c = await neu(alt);
  ok(await c.locator('#klCode').isVisible() && await c.inputValue('#klName') === 'Dachs 41', 'Dialog erscheint einmal, Deckname vorausgefüllt');
  await foto(c, '2_nachruesten_dialog');
  await c.fill('#klCode', kode); await c.click('button:has-text("Los geht’s")'); await c.waitForFunction(() => S.klasse);
  ok(await c.evaluate(() => Object.keys(S.done).length === 7 && S.ch === 1), 'Fortschritt bleibt erhalten');
  await warte(2500); e = await eintrag(kl.code, 'Dachs 41');
  ok(e && e.kapitel === 1 && e.schritt === 2 && e.erledigt.split(',').length === 7, 'Stand in der Übersicht: System 2, Schritt 3, 7 erledigt');
  await c.reload(); await warte(800); ok(!(await c.locator('#klCode').isVisible()), 'beim nächsten Start kein Dialog mehr');

  console.log('4. Ohne Klasse spielen (Igel 12)');
  const d = await neu();
  await d.fill('#team', 'Igel 12'); await d.click('text=Mission starten'); await d.click('text=Ohne Klasse spielen');
  await d.evaluate(() => { openCh(0); S.done['0-0'] = true; save(); });
  await warte(2500); ok(d.sends.length === 0 && !(await eintrag(kl.code, 'Igel 12')), 'nichts gesendet');
  ok((await d.textContent('#klInfo')).includes('ohne Klasse'), 'Kopfzeile: ohne Klasse');
  await d.reload(); await warte(800); ok(!(await d.locator('#klCode').isVisible()), 'kein erneutes Fragen');

  console.log('5. Neues Gerät (Falke 27 zu Hause): darf den Stand nicht überschreiben');
  const h = await neu();
  await h.fill('#team', 'Falke 27'); await h.click('text=Mission starten'); await h.fill('#klCode', kode); await h.click('button:has-text("Los geht’s")');
  await h.waitForSelector('#klMsg.bad'); ok((await h.textContent('#klMsg')).includes('gibt es in der Klasse'), 'Hinweis: Deckname schon vergeben');
  await h.click('button:has-text("Los geht’s")');
  await h.waitForSelector('text=Willkommen zurück'); await foto(h, '3_neues_geraet');
  ok(await h.evaluate(() => S.liveWarte === 3), 'Senden pausiert (3 Schritte in der Übersicht, 0 hier)');
  await warte(3000); e = await eintrag(kl.code, 'Falke 27');
  ok(h.sends.length === 0 && e.erledigt === '0-0,0-1,0-2' && e.kapitel === 0, 'Stand in der Übersicht bleibt unverändert');
  await h.reload(); await warte(800);
  ok(await h.locator('text=Willkommen zurück').isVisible(), 'nach Neuladen: Pause bleibt, Hinweis wieder da');
  await h.fill('#syncin', code1); await h.click('#ovcard button:has-text("Übernehmen")');
  await h.click('#syncfb button:has-text("Übernehmen")'); await warte(2500);
  ok(await h.evaluate(() => !S.liveWarte && S.klasse && S.team === 'Falke 27' && S.done['0-2']), 'Code geladen, Klasse bleibt, Pause aufgehoben');
  await h.evaluate(() => { S.done['0-3'] = true; S.step[0] = 4; save(); }); await warte(2500);
  e = await eintrag(kl.code, 'Falke 27'); ok(e.erledigt === '0-0,0-1,0-2,0-3', 'zu Hause weitergespielt: kommt in der Übersicht an');
  ok((await h.textContent('#klInfo')).includes('✔'), 'Kopfzeile: Übertragung ✔');

  console.log('5b. System fertig mit Tipps (Luchs 55): Sterne kommen an');
  const lu = await neu({ team: 'Luchs 55', ch: 1, step: { 1: 1 }, done: {}, unlocked: [0, 1], hints: {}, log: {}, finished: null, started: Date.now() });
  await lu.fill('#klCode', kode); await lu.click('button:has-text("Los geht’s")'); await lu.waitForFunction(() => S.klasse);
  await lu.evaluate(() => { CH[0].steps.forEach((st, s) => { if (!st.kann) S.done['0-' + s] = true; }); S.done['1-0'] = true; S.hints = { '0-0': 3 }; S.done['0-6'] = true; save(); });
  await warte(2500); e = await eintrag(kl.code, 'Luchs 55');
  ok(e && e.sterne === '23333333', 'Sterne je System gespeichert: ' + (e && e.sterne));
  const codeLu = await lu.evaluate(() => shortCode()), codeH = await h.evaluate(() => shortCode()), codeC = await c.evaluate(() => shortCode());

  console.log('6. Lehrerseite');
  const l = await neu(); await l.goto(SPIEL + 'lehrer.html');
  await l.fill('#schl', 'falsch-falsch-falsch'); await l.click('#anmelden'); await warte(600);
  ok((await l.textContent('#lmsg')).includes('stimmt nicht'), 'falscher Lehrerschlüssel wird abgelehnt');
  await l.fill('#schl', SCHL); await l.click('#anmelden'); await l.waitForSelector('#app:not([hidden])');
  await l.selectOption('#kl', kl.code); await l.waitForFunction(() => document.getElementById('sAlle').textContent === '3', null, { timeout: 15000 }).catch(() => {});
  ok(await l.textContent('#kCode') === kode, 'Klassencode wird angezeigt');
  ok(await l.textContent('#sAlle') === '3', 'Statuskachel: 3 Decknamen');
  ok(await l.locator('.ras tbody tr').count() === 3, 'System-Raster: 3 Zeilen');
  await foto(l, '4_lehrer_raster');
  await l.click('.ras th.kh[data-k="0"]'); await warte(300);
  ok(await l.locator('#detail .det tbody tr').count() === 3 && (await l.textContent('#detail')).includes('System 1'), 'Detail System 1 mit Häkchen je Schritt');
  const zelle = await l.evaluate(() => [...document.querySelectorAll('#detail tbody tr')].map(r => r.textContent));
  ok(zelle.some(t => t.includes('Falke 27') && t.includes('⭐')), 'Kann-Aufgabe ⭐ wird angezeigt');
  await foto(l, '5_lehrer_detail');
  await l.click('.seg button[data-v="liste"]'); await warte(300);
  ok(await l.locator('#tb tr').count() === 3 && (await l.textContent('#tb')).includes('System 2 · Schritt 3'), 'Listenansicht');
  await foto(l, '6_lehrer_liste');
  const lehrerCode = async n => { await l.click(`#tb button[data-code="${n}"]`); await l.waitForSelector('#codeOv.on'); const t = await l.textContent('#cCode'); await l.click('#cZu'); return t; };
  const cl = await lehrerCode('luchs55'), cf = await lehrerCode('falke27'), cd = await lehrerCode('dachs41');
  ok(cl === codeLu, `🔑 Code Luchs 55 wie in der Kampagne (${cl} / ${codeLu})`);
  ok(cf === codeH, `🔑 Code Falke 27 wie in der Kampagne (${cf} / ${codeH})`);
  ok(cd === codeC, `🔑 Code Dachs 41 wie in der Kampagne (${cd} / ${codeC})`);
  await l.click('#tb button[data-code="luchs55"]'); await foto(l, '7_lehrer_code'); await l.keyboard.press('Escape');
  ok(!(await l.locator('#codeOv.on').count()), 'Code-Fenster schließt mit Esc');
  await l.click('.seg button[data-v="raster"]'); await l.click('.ras button[data-code="luchs55"]');
  ok(await l.textContent('#cCode') === codeLu, '🔑 auch im System-Raster'); await l.click('#cZu');
  // Wiederherstellen auf einem neuen Gerät mit dem Code von der Lehrerseite
  const w = await neu();
  await w.fill('#team', 'Luchs 55'); await w.click('text=Mission starten'); await w.fill('#klCode', kode); await w.click('button:has-text("Los geht’s")');
  await w.waitForSelector('#klMsg.bad'); await w.click('button:has-text("Los geht’s")'); await w.waitForSelector('text=Willkommen zurück');
  await w.fill('#syncin', cl); await w.click('#ovcard button:has-text("Übernehmen")'); await w.click('#syncfb button:has-text("Übernehmen")'); await warte(800);
  ok(await w.evaluate(c => shortCode() === c && !S.liveWarte && S.done['0-6'] && S.done['1-0'], cl), 'Code von der Lehrerseite stellt den Stand wieder her');
  await l.click('#grossBtn'); ok(await l.locator('#gross.on').isVisible(), 'Code groß zeigen'); await l.click('#gross');
  ok([a, c, d, h, l, lu, w].every(p => p.js.length === 0), 'keine JavaScript-Fehler');
  ok([a, c, d, h, l, lu, w].every(p => p.fremd.size === 0), 'keine Anfragen an fremde Server');

  console.log('6b. Abschlussprojekt: Texte, Bausteine, Bewertung');
  {
    const alle = await lu.evaluate(() => { S.unlocked = CH.map((x, i) => i); CH.forEach((c, i) => c.steps.forEach((s, j) => { if (!s.kann) S.done[i + '-' + j] = true; })); save(); openWB('B10'); return WB.cur; });
    ok(alle === 'B10', 'Abschlussprojekt ist nach allen Systemen offen');
    ok((await lu.textContent('#pjinfo')).includes('Deine Lehrkraft liest'), 'Hinweis steht über den Feldern');
    ok(await lu.locator('tr[data-tag]:visible').count() === 3, '3 Tagebuchzeilen'); await lu.click('#pjplus'); ok(await lu.locator('tr[data-tag]:visible').count() === 4, '„neue Zeile“ ergänzt eine');
    await lu.fill('[data-k="B10-t-name"]', 'Testspiel <img src=x onerror=window.boese=1>'); await lu.fill('[data-k="B10-t-d1b"]', 'Punkte zählen\nzweite Zeile'); await lu.check('[data-k="B10-p1"]');
    await lu.evaluate(() => { PJK.forEach((k, i) => S.ab[k] = [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1][i] === 1); S.ab['B4-t0'] = 'GEHEIME NOTIZ'; save(); });
    let pj; for (let i = 0; i < 80; i++) { pj = await lehrer('GET', '/api/lehrer/projekt/' + kl.code + '/luchs55'); if (pj.bausteine === '11010111011' && pj.texte && pj.texte.p1) break; await warte(1000); }
    ok(pj.bausteine === '11010111011' && pj.texte['t-d1b'] === 'Punkte zählen\nzweite Zeile' && pj.texte.p1 === '1', 'Texte, Häkchen und Bausteine kommen an');
    ok(!JSON.stringify(pj).includes('GEHEIM'), 'andere Notizen werden nicht gesendet');
    const pjA = []; lu.on('request', r => { if (r.url().endsWith('/api/projekt')) pjA.push(r.postData()); });
    await lu.evaluate(() => { pjZeit = Date.now(); }); for (const t of ['a', 'ab', 'abc']) { await lu.fill('[data-k="B10-t-d2b"]', t); await warte(4000); }
    ok(pjA.length === 0, 'beim Schreiben höchstens alle 60 s eine Anfrage');
    await lu.evaluate(() => { pjZeit = Date.now() - 61000; }); await lu.fill('[data-k="B10-t-d2b"]', 'nach einer Minute');
    for (let i = 0; i < 15 && !pjA.length; i++) await warte(1000); ok(pjA.length === 1 && pjA[0].includes('nach einer Minute'), 'nach 60 s geht genau eine Anfrage hinaus');
    await lu.fill('[data-k="B10-t-d2b"]', 'kurz vor dem Schließen'); const schluss = await lu.context().newPage(); await lu.goto('about:blank');
    for (let i = 0; i < 10; i++) { pj = await lehrer('GET', '/api/lehrer/projekt/' + kl.code + '/luchs55'); if (pj.texte['t-d2b'] === 'kurz vor dem Schließen') break; await warte(500); }
    ok(pj.texte['t-d2b'] === 'kurz vor dem Schließen' && pjA.length <= 2, 'beim Verlassen wird sofort gesendet, nur einmal'); await schluss.close();
    await lu.goto(SPIEL); await lu.waitForFunction(() => typeof pjPunkte === 'function');
    const roh = (b, t) => fetch(API + '/api/projekt', { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: 'http://127.0.0.1:8716' }, body: JSON.stringify({ k: kl.code, n: b.n || 'Luchs 55', b: b.b, t }) }).then(r => r.status);
    ok(await roh({}, { 't-ziel': 'neu' }) === 200, 'zweites Gerät schickt nur ein Feld');
    pj = await lehrer('GET', '/api/lehrer/projekt/' + kl.code + '/luchs55'); ok(pj.texte['t-ziel'] === 'neu' && pj.texte['t-name'] && pj.bausteine === '11010111011', 'vorhandene Texte und Bausteine bleiben');
    ok(await roh({}, { note: '1' }) === 400 && await roh({ n: 'Niemand 99' }, {}) === 409, 'fremde Felder und unbekannte Decknamen abgelehnt');
    ok((await fetch(API + '/api/lehrer/projekt/' + kl.code)).status === 401, 'ohne Lehrerschlüssel kein Zugriff');
    const anfragen = []; l.on('request', r => { if (r.postData()) anfragen.push(r.postData()); });
    await l.reload(); await l.waitForSelector('#app:not([hidden])'); await l.click('.seg button[data-v="projekt"]'); await l.waitForSelector('#projekt [data-pj="luchs55"]');
    await l.click('#projekt [data-pj="luchs55"]'); await l.waitForSelector('#pjOv.on');
    ok((await l.textContent('#pjKarte')).includes('Testspiel <img') && !(await l.evaluate(() => window.boese)), 'Texte lesbar, HTML darin wird nicht ausgeführt');
    const pS = await lu.evaluate(() => JSON.stringify(pjPunkte('11010111011'))), pL = await l.evaluate(() => JSON.stringify(pjPunkte('11010111011'))); ok(pS === pL, 'Programmpunkte im Spiel und auf der Lehrerseite gleich: ' + pL);
    ok((await l.textContent('#pjSum')).includes('noch 6'), 'Note erst, wenn alles ausgefüllt ist');
    for (const [f, v] of [['r7', 4], ['r8', 2.5], ['r9', 3], ['r11', 4], ['r12', 5], ['r13', 5]]) await l.fill(`#pjKarte [data-f="${f}"]`, String(v));
    ok(/41,5 von 50/.test(await l.textContent('#pjSum')) && /Note 2/.test(await l.textContent('#pjSum')), '18 + 23,5 = 41,5 Punkte, Note 2');
    await l.fill('#pjKarte [data-f="r7"]', '9'); ok((await l.textContent('#pjSum')).includes('noch 1'), 'zu viele Punkte werden nicht übernommen'); await l.fill('#pjKarte [data-f="r7"]', '4');
    await foto(l, '8_lehrer_projekt');
    await l.reload(); await l.waitForSelector('#projekt [data-pj="luchs55"]'); ok((await l.textContent('#projekt')).includes('41,5 / 50'), 'Punkte bleiben im Browser gespeichert');
    ok(anfragen.length === 0, 'Punkte und Note werden nie gesendet');
    await l.evaluate(() => { navigator.clipboard.writeText = async t => { window.kopie = t; }; }); await l.click('#kopieren'); await l.waitForFunction(() => window.kopie); const tsv = await l.evaluate(() => window.kopie); ok(/Luchs 55\t.*41,5\t2\t/.test(tsv), 'Tabelle kopieren enthält Punkte und Note');
  }

  console.log('7. Aufräumen');
  await lehrer('DELETE', '/api/lehrer/klassen/' + kl.code);
  ok(!(await lehrer('GET', '/api/lehrer/klassen')).klassen.some(k => k.code === kl.code), 'Testklasse gelöscht');
  ok((await fetch(API + '/api/lehrer/projekt/' + kl.code, { headers: { Authorization: 'Bearer ' + SCHL } })).status === 404, 'Abschlussprojekte der Klasse mitgelöscht');
  await b.close();
  console.log(fehler ? `\n${fehler} FEHLER` : '\nAlles grün.');
  process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
