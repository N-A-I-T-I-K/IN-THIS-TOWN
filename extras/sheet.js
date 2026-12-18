// extras/sheet.js - QA tool: SEE the video before you render it (ported from the skill's capture.mjs: check / sheet / frames).
// Run from the project folder (D:\roblox-videos). Reads scene.html + timeline.json, changes nothing.
//
//   node extras/sheet.js check                     draws a frame every 0.25 s, lists errors, prints the beat table  -> CHECK OK / CHECK FAILED
//   node extras/sheet.js sheet [step=1] [cols=9]   contact sheet of the whole video, a time-stamped frame every `step` s -> review/all.jpg
//   node extras/sheet.js frames "1.2,8.4,30"       full-size JPEGs of those exact times -> review/frames/
// Send review/all.jpg (and any review/frames/*.jpg) to Claude and ask it to review the video like a director.

const { chromium } = require('playwright');   // found through the project's node_modules
const { spawnSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const [mode, a1, a2] = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(ROOT, u === '/' ? 'scene.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  if (!['check', 'sheet', 'frames'].includes(mode)) {
    console.log('modes: check | sheet [step] [cols] | frames "t1,t2,..."');
    process.exit(1);
  }
  if (!fs.existsSync(path.join(ROOT, 'timeline.json'))) { console.log('timeline.json not found - run node update_audio.js first'); process.exit(1); }
  const tl = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));

  const small = mode !== 'frames';                       // sheets/check use a small render (fast); frames are full size
  const W = small ? 360 : 720, H = small ? 640 : 1280;
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await page.goto('http://127.0.0.1:' + srv.address().port + '/scene.html');
    await page.waitForFunction(() => window.sceneReady === true, { timeout: 60000 });
    if (small) {
      await page.evaluate((s) => {
        window.setRenderSize(s.w, s.h);
        const b = document.getElementById('subtitle-box'); if (b) b.style.bottom = '120px';
        const t = document.getElementById('subtitle'); if (t) t.style.fontSize = '23px';
      }, { w: W, h: H });
    }
    const dur = await page.evaluate(() => window.videoDuration);

    if (mode === 'check') {
      console.log('duration ' + dur.toFixed(2) + ' s');
      console.log('beats (line start -> end):');
      tl.lines.forEach((l) => console.log('  ' + l.beat.padEnd(7) + l.start.toFixed(2).padStart(6) + ' -> ' + l.end.toFixed(2).padStart(6) + '  ' + l.text));
      if (tl.events) { console.log('events:'); tl.events.forEach((e) => console.log('  ' + e.t.toFixed(2).padStart(6) + '  ' + e.type + (e.who ? ' (' + e.who + ')' : ''))); }
      let bad = 0;
      for (let t = 0; t < dur; t += 0.25) {
        try { await page.evaluate((x) => window.renderAtTime(x), t); } catch (e) { bad++; console.log('ERROR at ' + t.toFixed(2) + ': ' + String(e.message).split('\n')[0]); }
      }
      if (errors.length) console.log(errors.slice(0, 10).join('\n'));
      console.log(bad || errors.length ? 'CHECK FAILED' : 'CHECK OK');
      process.exitCode = bad || errors.length ? 1 : 0;
    } else {
      const label = (t) => page.evaluate((x) => {
        window.renderAtTime(x);
        let l = document.getElementById('__t');
        if (!l) { l = document.createElement('div'); l.id = '__t'; l.style.cssText = 'position:absolute;left:0;top:0;z-index:99;background:#000;color:#fff;font:700 28px sans-serif;padding:2px 8px'; document.body.appendChild(l); }
        l.textContent = x.toFixed(2);
      }, t);
      if (mode === 'frames') {
        const dir = path.join(ROOT, 'review', 'frames'); fs.mkdirSync(dir, { recursive: true });
        for (const t of String(a1 || '0').split(',').map(Number)) {
          await page.evaluate((x) => window.renderAtTime(x), t);
          await page.screenshot({ path: path.join(dir, 't' + t.toFixed(2) + '.jpg'), type: 'jpeg', quality: 92 });
        }
        console.log('saved in ' + dir);
      } else {
        const step = Number(a1 || 1), cols = Number(a2 || 9);
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet-'));
        let n = 0;
        for (let t = step / 2; t < dur; t += step) {
          await label(t);
          await page.screenshot({ path: path.join(tmp, 'f' + String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 80 });
        }
        const out = path.join(ROOT, 'review', 'all.jpg'); fs.mkdirSync(path.dirname(out), { recursive: true });
        const rows = Math.ceil(n / cols);
        const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'),
          '-vf', 'scale=216:384,tile=' + cols + 'x' + rows + ':padding=4:color=black', '-frames:v', '1', '-q:v', '3', out]);
        fs.rmSync(tmp, { recursive: true, force: true });
        if (r.status) throw new Error('ffmpeg failed: ' + r.stderr);
        console.log(out + '  (' + n + ' frames, one every ' + step + ' s)');
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
