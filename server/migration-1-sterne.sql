-- Einmalig für die bestehende Datenbank (Spalte für den Spielstand-Code auf der Lehrerseite):
--   wrangler d1 execute serverausfall --remote --file migration-1-sterne.sql
-- Neue Datenbanken bekommen die Spalte schon über schema.sql.
ALTER TABLE stand ADD COLUMN sterne TEXT NOT NULL DEFAULT '';
