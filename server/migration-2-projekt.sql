-- Einmalig für die bestehende Datenbank (Abschlussprojekt: Bausteine und Texte):
--   wrangler d1 execute serverausfall --remote --file migration-2-projekt.sql
-- Legt nur eine neue Tabelle an, vorhandene Einträge bleiben unverändert.
CREATE TABLE IF NOT EXISTS projekt (
  klasse    TEXT NOT NULL,            -- Klassencode
  nkey      TEXT NOT NULL,            -- Deckname wie in stand
  bausteine TEXT NOT NULL DEFAULT '', -- erfüllte Bausteine im Programm (7 Pflicht, 4 Kür), z. B. "11010010000"
  texte     TEXT NOT NULL DEFAULT '{}', -- Storyboard, Projekttagebuch, Testprotokoll als JSON {Feld: Text}
  geaendert INTEGER NOT NULL,         -- letzte Änderung (ms)
  PRIMARY KEY (klasse, nkey)
);
