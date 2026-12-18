/* Prüfungen im Abschlussprojekt (TEIL B10-…) mit kleinen, selbst gebauten Programmen: jeder Baustein einmal richtig und einmal falsch.
   Dazu: Wechsel des Arbeitsblatts im eingebauten Editor vermischt keine Projekte.
   Braucht python -m http.server 8765 im Repo-Ordner. Aufruf: node entwicklung/tests/test_projekt.js [Ordner für Bilder] */
const { chromium } = require('playwright');
let fehler = 0; const ok = (b, t) => { console.log((b ? '  ✔ ' : '  ✘ ') + t); if (!b) fehler++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1500, height: 900 }, locale: 'de-DE' }); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.goto('http://127.0.0.1:8765/');
  const r = await p.evaluate(() => {
    /* Bauhilfe: B(opcode, {Eingabe: Wert|Block|[Blöcke]}, {Feld: Wert}, proccode) */
    const B = (o, i = {}, f = {}, m) => ({ o, i, f, m });
    const bau = (skripte, mehr = {}) => { let n = 0; const bl = {};
      const kette = (l, top) => { let erst = null, vor = null; for (const x of l) { const id = 'b' + n++; if (!erst) erst = id; if (vor) bl[vor].next = id; vor = id;
        const e = bl[id] = { opcode: x.o, next: null, topLevel: !!top && erst === id, fields: {}, inputs: {} }; if (x.m) e.mutation = { proccode: x.m };
        for (const [k, v] of Object.entries(x.f)) e.fields[k] = [v, null];
        for (const [k, v] of Object.entries(x.i)) e.inputs[k] = Array.isArray(v) ? [2, kette(v)] : v && v.o ? [2, kette([v])] : v && v.va ? [3, [12, v.va, v.va], [10, '']] : [1, [10, String(v)]]; } return erst; };
      skripte.forEach(s => kette(s, true));
      return { targets: [{ isStage: true, name: 'Stage', variables: {}, lists: {}, blocks: {}, costumes: [{ name: 'Hintergrund1' }] }, { isStage: false, name: 'Figur1', variables: {}, lists: {}, blocks: bl, costumes: [{ name: mehr.kostuem || 'Kostüm1' }] }] }; };
    const F = B('event_whenflagclicked'), V = v => ({ va: v }), rep = (...x) => B('control_repeat', { TIMES: 3, SUBSTACK: x }), say = t => B('looks_say', { MESSAGE: t });
    const el = i => B('data_itemoflist', { INDEX: i }, { LIST: 'L' }), chg = v => B('data_changevariableby', { VALUE: 1 }, { VARIABLE: v }), wenn = (c, ...x) => B('control_if', { CONDITION: c, SUBSTACK: x });
    const def = (pc, ...x) => [B('procedures_definition', { custom_block: B('procedures_prototype', /%/.test(pc) ? { a: B('argument_reporter_string_number') } : {}, {}, pc) }), ...x], ruf = (pc, i) => B('procedures_call', i || {}, {}, pc);
    const add = B('data_addtolist', { ITEM: 1 }, { LIST: 'L' }), gleich = (a, c) => B('operator_equals', { OPERAND1: a, OPERAND2: c }), gr = (a, c) => B('operator_gt', { OPERAND1: a, OPERAND2: c }), ers = B('data_replaceitemoflist', { INDEX: V('i'), ITEM: 1 }, { LIST: 'L' });
    const T = {
      'B10-102': [[[F, add, rep(wenn(gleich(el(V('i')), 1), say('a')), chg('i'))]], [[F, add, rep(say(el(1)), chg('i'))]]],
      'B10-103': [[[F, rep(rep(say('a')))]], [[F, rep(say('a')), B('control_repeat', { TIMES: 3 })]]],
      'B10-104': [[[F, wenn(B('operator_and', { OPERAND1: gleich(1, 1) }), say('a'))]], [[F, wenn(gleich(1, 1), B('data_setvariableto', { VALUE: B('operator_and') }, { VARIABLE: 'x' }))]]],
      'B10-105': [[[F, B('motion_setx', { X: B('operator_random') })]], [[B('motion_setx', { X: B('operator_random') })]]],
      'B10-106': [[def('Runde', say('a')), [F, ruf('Runde'), ruf('Runde')]], [def('Runde', say('a')), [F, ruf('Runde')]]],
      'B10-107': [[[F, chg('Punkte'), say('Game over')]], [[F, chg('Punkte'), say('Hallo')]]],
      'B10-108': [[[F, say('Steuere mit den Pfeiltasten')]], [[F, say('Hallo')]]],
      'B10-109': [[[F, rep(wenn(gr(el(V('i')), el(V('j'))), ers, ers))]], [[F, rep(wenn(gr(el(V('i')), V('m')), say('a')))]]],
      'B10-110': [[[F, B('event_broadcast', { BROADCAST_INPUT: 'Los' })], [B('event_whenbroadcastreceived', {}, { BROADCAST_OPTION: 'Los' }), say('a')]], [[F, B('event_broadcast', { BROADCAST_INPUT: 'Los' })], [B('event_whenbroadcastreceived', {}, { BROADCAST_OPTION: 'Stop' }), say('a')]]],
      'B10-111': [[[F, chg('Level')]], [[F, B('data_setvariableto', { VALUE: 1 }, { VARIABLE: 'Level' })]]],
      'B10-112': [[def('Zeige %s', say(B('argument_reporter_string_number'))), [F, ruf('Zeige %s')]], [def('Zeige %s', say('a')), [F, ruf('Zeige %s')]]],
    };
    const pr = pj => teilPruefen('B10', sbModel(pj)), out = {};
    for (const k of PJK) out[k] = { label: TEIL[k][0], gut: T[k] && pr(bau(T[k][0]))[k].ok, schlecht: T[k] && pr(bau(T[k][1]))[k].ok };
    return { out, leer: Object.values(pr(bau([]))).filter(x => x.ok).length, blk: PJK.every(k => TEILBLK[k]) };
  });
  for (const [k, x] of Object.entries(r.out)) ok(x.gut === true && x.schlecht === false, `${k} ${x.label}` + (x.gut === true && x.schlecht === false ? '' : ' ' + JSON.stringify(x)));
  ok(r.leer === 0, 'leeres Projekt erfüllt nichts'); ok(r.blk, 'zu jedem Baustein gibt es Blöcke in „Wissen“');

  // Editor: Blattwechsel
  await p.evaluate(() => { S.team = 'Test'; S.ohneKlasse = true; S.free = true; save(); openWB('B5'); });
  const bereit = k => p.waitForFunction(() => /gespeichert/.test((document.getElementById('edst') || {}).textContent || ''), null, { timeout: 30000 });
  const vars = () => p.evaluate(() => Object.values(document.querySelector('#wbsc iframe').contentWindow.vm.runtime.getTargetForStage().variables).filter(v => v.type === '').map(v => v.name));
  const wechsel = async k => { await p.evaluate(k => { document.getElementById('edst').textContent = ''; WB.cur = k; wbDraw(); }, k); await bereit(); };
  await bereit(); await p.evaluate(() => { const vm = document.querySelector('#wbsc iframe').contentWindow.vm; vm.runtime.getTargetForStage().createVariable('v5', 'NurBlatt5', ''); });
  await wechsel('B10'); ok(!(await vars()).includes('NurBlatt5'), 'Abschlussprojekt beginnt leer, nicht mit dem Programm des vorigen Blatts');
  await p.evaluate(() => document.querySelector('#wbsc iframe').contentWindow.vm.runtime.getTargetForStage().createVariable('v10', 'NurBlatt10', ''));
  await wechsel('B5'); const v5 = await vars(); ok(v5.includes('NurBlatt5') && !v5.includes('NurBlatt10'), 'zurück: Projekt des ersten Blatts ist noch da, auch direkt nach einer Änderung');
  await wechsel('B10'); ok((await vars()).includes('NurBlatt10'), 'Abschlussprojekt ebenfalls');
  ok(/0 von 26/.test(await p.textContent('#pjpkt')), 'Punktestand im Arbeitsblatt');
  ok(/Pflicht-Baustein/.test(await p.evaluate(() => document.getElementById('edauf').textContent)), 'Aufgabenleiste zeigt den ersten offenen Baustein');
  if (process.argv[2]) { await p.screenshot({ path: process.argv[2] + '/pj1.png' }); await p.evaluate(() => document.getElementById('pjinfo').previousElementSibling.scrollIntoView()); await p.screenshot({ path: process.argv[2] + '/pj2.png' }); }
  ok(js.length === 0, 'keine JavaScript-Fehler ' + js.join(' | '));
  await b.close(); console.log(fehler ? fehler + ' Fehler' : 'Alles grün.'); process.exit(fehler ? 1 : 0);
})().catch(e => { console.log('ABBRUCH', e.message); process.exit(1); });
