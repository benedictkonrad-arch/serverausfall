-- Datenbank für die Live-Übersicht von Serverausfall (Cloudflare D1, SQLite).
-- Decknamen und Spielfortschritt, dazu im Abschlussprojekt Storyboard, Tagebuch und Testprotokoll.
-- Keine IP-Adressen, keine Logbuchtexte, keine sonstigen Notizen, keine Programme, keine Noten.

CREATE TABLE IF NOT EXISTS klassen (
  code     TEXT PRIMARY KEY,          -- Klassencode ohne Bindestrich, z. B. K7Q2MX
  name     TEXT NOT NULL,             -- Bezeichnung der Lehrkraft, z. B. "8a IMP"
  angelegt INTEGER NOT NULL           -- Zeitpunkt in ms
);

CREATE TABLE IF NOT EXISTS stand (
  klasse      TEXT NOT NULL,          -- Klassencode
  nkey        TEXT NOT NULL,          -- Deckname klein und ohne Sonderzeichen (Schlüssel)
  name        TEXT NOT NULL,          -- Deckname wie eingegeben (= Teamname im Spiel)
  kapitel     INTEGER NOT NULL,       -- -1 = Übersicht, 0–7 = System 1–8, 8 = Finale
  schritt     INTEGER NOT NULL,       -- aktueller Schritt im System (ab 0)
  aufgabe     TEXT NOT NULL,          -- Name des Schritts, z. B. "Mission 2"
  erledigt    TEXT NOT NULL,          -- erledigte Pflichtschritte "System-Schritt", z. B. "0-0,0-1"
  zusatz      TEXT NOT NULL DEFAULT '', -- erledigte Kann-Aufgaben, gleiche Schreibweise
  sterne      TEXT NOT NULL DEFAULT '', -- Sterne je System (1–3), z. B. "33213333", nur für den Spielstand-Code
  fertig      INTEGER NOT NULL DEFAULT 0, -- 1 = Finale geschafft
  erste       INTEGER NOT NULL,       -- erste Meldung (ms)
  fortschritt INTEGER NOT NULL,       -- letzte Änderung am Fortschritt (ms)
  aktiv       INTEGER NOT NULL,       -- letztes Lebenszeichen (ms)
  PRIMARY KEY (klasse, nkey)
);

CREATE INDEX IF NOT EXISTS stand_aktiv ON stand (aktiv);

-- Abschlussprojekt
CREATE TABLE IF NOT EXISTS projekt (
  klasse    TEXT NOT NULL,            -- Klassencode
  nkey      TEXT NOT NULL,            -- Deckname wie in stand
  bausteine TEXT NOT NULL DEFAULT '', -- erfüllte Bausteine im Programm (7 Pflicht, 4 Kür), z. B. "11010010000"
  texte     TEXT NOT NULL DEFAULT '{}', -- Storyboard, Projekttagebuch, Testprotokoll als JSON {Feld: Text}
  geaendert INTEGER NOT NULL,         -- letzte Änderung (ms)
  PRIMARY KEY (klasse, nkey)
);
