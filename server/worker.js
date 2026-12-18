/* Serverausfall · Server für die Live-Übersicht (Cloudflare Worker + D1)

   Öffentlich (für die Kampagne, nur mit gültigem Klassencode):
     POST /api/klasse   {k, n?}                  Klassencode prüfen, optional: ist der Deckname schon vergeben?
     POST /api/stand    {k, n, ch, i, a, d, z, s, f} Fortschritt melden (s = Sterne je System, z. B. "33213333")
     POST /api/projekt  {k, n, b, t}             Abschlussprojekt: erfüllte Bausteine (b, z. B. "11010010000") und Texte (t = {Feld: Text})
     POST /api/da       {k, n}                   Lebenszeichen ("spielt gerade")
   Das Spiel sendet als text/plain (keine CORS-Vorabprüfung), der Inhalt ist trotzdem JSON.

   Nur mit Lehrerschlüssel (Header "Authorization: Bearer …"):
     GET    /api/lehrer/klassen            alle Klassen
     POST   /api/lehrer/klassen   {name}   neue Klasse anlegen
     DELETE /api/lehrer/klassen/CODE       Klasse samt allen Einträgen löschen
     GET    /api/lehrer/stand/CODE         Fortschritt einer Klasse
     DELETE /api/lehrer/stand/CODE/NKEY    einen Eintrag löschen (samt Abschlussprojekt)
     GET    /api/lehrer/projekt/CODE       Abschlussprojekte einer Klasse (nur Bausteine und Zeitpunkt)
     GET    /api/lehrer/projekt/CODE/NKEY  ein Abschlussprojekt mit Texten

   Datenschutz: Gespeichert werden nur Deckname und Fortschritt. Keine IP-Adressen, keine Logbuchtexte,
   keine Notizen, keine Programme. Ausnahme Abschlussprojekt: Storyboard, Tagebuch und Testprotokoll (Tabelle projekt).
   Punkte und Noten kommen nie hierher, sie bleiben im Browser der Lehrkraft. Einträge ohne Lebenszeichen werden nach AUFBEWAHRUNG_TAGE gelöscht (täglicher Cron). */

const B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .'’-]{1,19}$/u;
const nameKey = v => String(v || '').normalize('NFC').toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]/gu, '');
const kKey = v => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/I/g, '1');
const SCHRITT = /^\d{1,2}-\d{1,2}$/;   // "System-Schritt", ab 0 gezählt, z. B. "3-5"
const FELD = /^(t[a-z0-9-]{1,12}|[zp]\d)$/;   // Felder im Abschlussprojekt, z. B. t-d3b = Tagebuch Zeile 3, Spalte b
const MAX_PRO_KLASSE = 60;
const MAX_KLASSEN = 40;
const enc = new TextEncoder();

function cors(req, env) {
  const o = req.headers.get('Origin');
  const ok = String(env.ERLAUBT || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Vary': 'Origin' };
  if (o && ok.includes(o)) {
    h['Access-Control-Allow-Origin'] = o;
    h['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
const json = (body, status, h) => new Response(JSON.stringify(body), {
  status: status || 200,
  headers: { ...h, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});
const fehler = (text, status, h) => json({ fehler: text }, status, h);

async function body(req, max = 4096) {
  const t = await req.text();
  if (t.length > max) throw new Error('zu groß');
  const o = JSON.parse(t);
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('kein Objekt');
  return o;
}
const int = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
const txt = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
const mehrzeilig = (v, max) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, max);
const liste = (v, max) => Array.isArray(v) && v.length <= max && v.every(x => SCHRITT.test(String(x)))
  ? [...new Set(v.map(String))].sort((a, b) => { const [p, q] = a.split('-').map(Number), [r, s] = b.split('-').map(Number); return p - r || q - s; }).join(',')
  : null;

async function lehrerOk(req, env) {
  const soll = String(env.LEHRER_SCHLUESSEL || '');
  if (soll.length < 12) return false;               // ohne gesetzten Schlüssel ist der Lehrerbereich zu
  const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
  if (!m) return false;
  const [a, b] = await Promise.all([m[1], soll].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  return crypto.subtle.timingSafeEqual(a, b);
}
async function klasse(env, k) {
  return env.DB.prepare('SELECT code, name FROM klassen WHERE code = ?').bind(k).first();
}
function neuerCode() {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return [...r].map(x => B32[x & 31]).join('');
}

async function spiel(req, env, pfad, h) {
  let o;
  try { o = await body(req, pfad === '/api/projekt' ? 60000 : 4096); } catch (e) { return fehler('Ungültige Anfrage', 400, h); }
  const k = kKey(o.k);
  if (k.length !== 6) return fehler('Diesen Klassencode gibt es nicht.', 404, h);
  const kl = await klasse(env, k);
  if (!kl) return fehler('Diesen Klassencode gibt es nicht.', 404, h);
  const jetzt = Date.now();

  if (pfad === '/api/klasse') {
    // vergeben + erledigt: Damit ein neues Gerät (z. B. zu Hause) den Stand aus der Schule nicht mit einem leeren Stand überschreibt.
    let vergeben = false, erledigt = 0;
    if (o.n != null) {
      const nk = nameKey(o.n);
      const r = nk ? await env.DB.prepare('SELECT erledigt FROM stand WHERE klasse = ? AND nkey = ?').bind(k, nk).first() : null;
      if (r) { vergeben = true; erledigt = r.erledigt ? r.erledigt.split(',').length : 0; }
    }
    return json({ ok: true, klasse: kl.name, code: k, vergeben, erledigt }, 200, h);
  }

  const n = String(o.n || '').trim().replace(/\s+/g, ' ');
  const nk = nameKey(n);
  if (!NAME.test(n) || nk.length < 2) return fehler('Ungültiger Deckname', 400, h);

  if (pfad === '/api/da') {
    await env.DB.prepare('UPDATE stand SET aktiv = ? WHERE klasse = ? AND nkey = ? AND aktiv < ?')
      .bind(jetzt, k, nk, jetzt - 30000).run();
    return json({ ok: true }, 200, h);
  }

  if (pfad === '/api/projekt') {
    const b = String(o.b || ''), neu = o.t == null ? {} : o.t;
    if (!/^[01]{0,20}$/.test(b) || typeof neu !== 'object' || Array.isArray(neu) || Object.keys(neu).length > 100 || !Object.keys(neu).every(f => FELD.test(f))) return fehler('Ungültiges Projekt', 400, h);
    // Nur zu einem vorhandenen Eintrag. So greifen auch die Obergrenze je Klasse und das Löschen.
    const da = await env.DB.prepare('SELECT 1 FROM stand WHERE klasse = ? AND nkey = ?').bind(k, nk).first();
    if (!da) return fehler('Unbekannter Deckname', 409, h);
    // Feld für Feld mischen: Ein neues Gerät kennt die alten Texte nicht und darf sie nicht löschen.
    const alt = await env.DB.prepare('SELECT bausteine, texte FROM projekt WHERE klasse = ? AND nkey = ?').bind(k, nk).first();
    let t = {}; try { t = alt ? JSON.parse(alt.texte) : {}; } catch (e) { t = {}; }
    for (const [f, v] of Object.entries(neu)) { const x = mehrzeilig(v, 600); if (x) t[f] = x; else delete t[f]; }
    if (Object.keys(t).length > 100) return fehler('Zu viele Felder', 400, h);
    await env.DB.prepare(`INSERT INTO projekt (klasse, nkey, bausteine, texte, geaendert) VALUES (?1, ?2, ?3, ?4, ?5)
        ON CONFLICT (klasse, nkey) DO UPDATE SET bausteine = excluded.bausteine, texte = excluded.texte, geaendert = excluded.geaendert`)
      .bind(k, nk, b || (alt ? alt.bausteine : ''), JSON.stringify(t), jetzt).run();
    return json({ ok: true }, 200, h);
  }

  // /api/stand  ch: -1 = Übersicht, 0–7 = System 1–8, 8 = Finale · i: Schritt im System (ab 0)
  const ch = int(o.ch, -1, 20), i = int(o.i, 0, 99), f = int(o.f == null ? 0 : o.f, 0, 1);
  const d = liste(o.d, 300), z = liste(o.z == null ? [] : o.z, 100);
  if (ch == null || i == null || f == null || d == null || z == null) return fehler('Ungültiger Spielstand', 400, h);
  const s = /^[1-3]{0,12}$/.test(String(o.s || '')) ? String(o.s || '') : '';   // Sterne je System, nur für den Spielstand-Code
  const da = await env.DB.prepare('SELECT 1 FROM stand WHERE klasse = ? AND nkey = ?').bind(k, nk).first();
  if (!da) {
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM stand WHERE klasse = ?').bind(k).first();
    if (c.n >= MAX_PRO_KLASSE) return fehler('Diese Klasse ist voll.', 429, h);
  }
  await env.DB.prepare(`INSERT INTO stand (klasse, nkey, name, kapitel, schritt, aufgabe, erledigt, zusatz, sterne, fertig, erste, fortschritt, aktiv)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?11, ?9, ?10, ?10, ?10)
      ON CONFLICT (klasse, nkey) DO UPDATE SET
        fortschritt = CASE WHEN kapitel IS NOT excluded.kapitel OR schritt IS NOT excluded.schritt
                            OR erledigt IS NOT excluded.erledigt OR zusatz IS NOT excluded.zusatz OR fertig IS NOT excluded.fertig
                           THEN excluded.fortschritt ELSE fortschritt END,
        name = excluded.name, kapitel = excluded.kapitel, schritt = excluded.schritt, aufgabe = excluded.aufgabe,
        erledigt = excluded.erledigt, zusatz = excluded.zusatz, sterne = excluded.sterne, fertig = excluded.fertig, aktiv = excluded.aktiv`)
    .bind(k, nk, n, ch, i, txt(o.a, 60), d, z, f, jetzt, s).run();
  return json({ ok: true }, 200, h);
}

async function lehrer(req, env, teile, h) {
  if (!await lehrerOk(req, env)) return fehler('Lehrerschlüssel fehlt oder ist falsch.', 401, h);
  const [bereich, code, nk] = teile;
  const jetzt = Date.now();

  if (bereich === 'klassen' && !code) {
    if (req.method === 'GET') {
      const r = await env.DB.prepare(`SELECT k.code, k.name, k.angelegt, COUNT(s.nkey) AS anzahl, MAX(s.aktiv) AS aktiv
          FROM klassen k LEFT JOIN stand s ON s.klasse = k.code GROUP BY k.code ORDER BY k.angelegt`).all();
      return json({ jetzt, klassen: r.results }, 200, h);
    }
    if (req.method === 'POST') {
      let o;
      try { o = await body(req); } catch (e) { return fehler('Ungültige Anfrage', 400, h); }
      const name = txt(o.name, 40).trim();
      if (!name) return fehler('Bitte einen Namen für die Klasse angeben.', 400, h);
      const z = await env.DB.prepare('SELECT COUNT(*) AS n FROM klassen').first();
      if (z.n >= MAX_KLASSEN) return fehler('Zu viele Klassen. Bitte zuerst alte Klassen löschen.', 429, h);
      for (let v = 0; v < 5; v++) {
        const c = neuerCode();
        const r = await env.DB.prepare('INSERT OR IGNORE INTO klassen (code, name, angelegt) VALUES (?, ?, ?)').bind(c, name, jetzt).run();
        if (r.meta.changes) return json({ ok: true, code: c, name }, 200, h);
      }
      return fehler('Bitte nochmal versuchen.', 500, h);
    }
  }
  if (bereich === 'klassen' && code && req.method === 'DELETE') {
    const k = kKey(code);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM projekt WHERE klasse = ?').bind(k),
      env.DB.prepare('DELETE FROM stand WHERE klasse = ?').bind(k),
      env.DB.prepare('DELETE FROM klassen WHERE code = ?').bind(k)
    ]);
    return json({ ok: true }, 200, h);
  }
  if (bereich === 'stand' && code) {
    const k = kKey(code);
    const kl = await klasse(env, k);
    if (!kl) return fehler('Diese Klasse gibt es nicht.', 404, h);
    if (req.method === 'GET' && !nk) {
      const r = await env.DB.prepare(`SELECT nkey, name, kapitel, schritt, aufgabe, erledigt, zusatz, sterne, fertig, erste, fortschritt, aktiv
          FROM stand WHERE klasse = ? ORDER BY name`).bind(k).all();
      return json({ jetzt, klasse: kl, stand: r.results }, 200, h);
    }
    if (req.method === 'DELETE' && nk) {
      const wer = nameKey(decodeURIComponent(nk));
      await env.DB.batch(['projekt', 'stand'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE klasse = ? AND nkey = ?`).bind(k, wer)));
      return json({ ok: true }, 200, h);
    }
  }
  if (bereich === 'projekt' && code && req.method === 'GET') {
    const k = kKey(code);
    if (!await klasse(env, k)) return fehler('Diese Klasse gibt es nicht.', 404, h);
    if (!nk) {
      const r = await env.DB.prepare('SELECT nkey, bausteine, geaendert FROM projekt WHERE klasse = ?').bind(k).all();
      return json({ jetzt, projekte: r.results }, 200, h);
    }
    const r = await env.DB.prepare('SELECT nkey, bausteine, texte, geaendert FROM projekt WHERE klasse = ? AND nkey = ?').bind(k, nameKey(decodeURIComponent(nk))).first();
    if (!r) return fehler('Noch kein Abschlussprojekt.', 404, h);
    let texte = {}; try { texte = JSON.parse(r.texte); } catch (e) { texte = {}; }
    return json({ ...r, texte }, 200, h);
  }
  return fehler('Nicht gefunden', 404, h);
}

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    const url = new URL(req.url);
    const pfad = url.pathname.replace(/\/+$/, '');
    if (req.method === 'OPTIONS') return new Response(null, { status: h['Access-Control-Allow-Origin'] ? 204 : 403, headers: h });
    // Nur Seiten aus der Liste ERLAUBT dürfen den Server benutzen (Browser schicken bei POST/DELETE und fetch mit Authorization immer einen Origin).
    const o = req.headers.get('Origin');
    if (o && !h['Access-Control-Allow-Origin']) return fehler('Nicht erlaubt', 403, h);
    try {
      if (req.method === 'POST' && ['/api/klasse', '/api/stand', '/api/projekt', '/api/da'].includes(pfad)) return await spiel(req, env, pfad, h);
      if (pfad.startsWith('/api/lehrer/')) return await lehrer(req, env, pfad.slice(12).split('/'), h);
      if (pfad === '' || pfad === '/') return new Response('Serverausfall · Server für die Live-Übersicht läuft.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      return fehler('Nicht gefunden', 404, h);
    } catch (e) {
      return fehler('Serverfehler', 500, h);
    }
  },
  // Täglich: Einträge ohne Lebenszeichen nach AUFBEWAHRUNG_TAGE löschen.
  async scheduled(ev, env) {
    const tage = Number(env.AUFBEWAHRUNG_TAGE) || 120;
    await env.DB.prepare('DELETE FROM stand WHERE aktiv < ?').bind(Date.now() - tage * 86400000).run();
    await env.DB.prepare('DELETE FROM projekt WHERE NOT EXISTS (SELECT 1 FROM stand s WHERE s.klasse = projekt.klasse AND s.nkey = projekt.nkey)').run();
  }
};
