/* ===================== EINSTELLUNGEN ===================== */
/* Adresse des Servers für die Live-Übersicht (Cloudflare Worker, siehe server/README.md).
   Leer = Live-Übersicht aus: Die Kampagne fragt nicht nach einer Klasse und sendet nichts.
   Wird von build.py in index.html UND lehrer.html eingebaut. Nie eine localhost-Adresse eintragen
   (zum Testen: python build.py --live http://127.0.0.1:8787 <zieldatei>). */
const LIVE_URL='https://serverausfall.informatik9.workers.dev';
