// Lässt den 3D-Avatar eine Tondatei sprechen (Mund folgt der Lautstärke, dazu Blinzeln und leichte Kopfbewegung).
// node sprechen.js <ton.mp3|wav> <ausgabe.mp4> [Bildgröße, gerade Zahl] [Figur k|f|c]     NODE_PATH wie in rendern.js, ffmpeg im PATH
const { chromium } = require('playwright');
const { spawn, spawnSync } = require('child_process');
const { once } = require('events');
const path = require('path'), url = require('url');
const [ton, aus, groesse, figur = 'k'] = process.argv.slice(2), n = +groesse || 600, FPS = 30, SR = 24000;

function mundkurve() {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', ton, '-ar', SR, '-ac', 1, '-f', 's16le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw Error('Ton nicht lesbar: ' + r.stderr);
  const a = new Int16Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~1)));
  const w = SR / FPS, roh = [];
  for (let i = 0; i < a.length; i += w) { let s = 0, k = 0; for (let j = i; j < Math.min(a.length, i + w); j++, k++) s += a[j] * a[j]; roh.push(Math.sqrt(s / k)); }
  const laut = [...roh].sort((x, y) => x - y)[Math.floor(roh.length * .95)] || 1;
  let m = 0;
  return roh.map(v => { const z = Math.min(1, Math.max(0, (v / laut - .06) * 1.05)); m += (z - m) * (z > m ? .65 : .45); return m; });
}
const BLINZELN = [1.4, 4.3, 7.1, 7.5, 10.8, 13.9];      // Sekunden, wiederholt sich alle 16 s
const lidschluss = t => Math.max(0, ...BLINZELN.map(b => 1 - Math.abs((t % 16) - b) / .10));

(async () => {
  const mund = mundkurve();
  const browser = await chromium.launch({ channel: process.env.KANAL || 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  try {
    const page = await browser.newPage();
    await page.goto(url.pathToFileURL(path.join(__dirname, 'figur.html')).href);
    const schrift = 'Inter-Medium.otf';
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-r', FPS, '-i', '-', '-i', path.resolve(ton),
      '-filter_complex', `color=0x15101e:s=${n}x${n + 50}:r=${FPS}[b];[b][0:v]overlay=0:0:shortest=1,drawtext=fontfile=${schrift}:text='Stimme KI-generiert':fontcolor=0xa096b9:fontsize=20:x=(w-tw)/2:y=h-34,format=yuv420p[v]`,
      '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.resolve(aus)],
      { cwd: path.join(__dirname, '..', 'fonts'), stdio: ['pipe', 'inherit', 'inherit'] });
    const ende = once(ff, 'close');
    for (let i = 0; i < mund.length; i++) {
      const t = i / FPS;
      const o = { figur, n, auf: mund[i], lid: lidschluss(t), gier: .10 * Math.sin(t * .8) + .05 * Math.sin(t * 1.9 + 1), nick: .025 * Math.sin(t * 1.3) + .02 * mund[i] };
      const d = await page.evaluate(x => zeichne(x), o);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await once(ff.stdin, 'drain');
      if (i % 100 === 0) console.log(`${i}/${mund.length}`);
    }
    ff.stdin.end();
    const [code] = await ende; if (code) throw Error('ffmpeg: ' + code);
    console.log(aus);
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
