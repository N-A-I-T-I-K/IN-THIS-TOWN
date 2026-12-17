const { chromium } = require('playwright');
const { execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

function probeDuration(file) {
  return parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${file}"`, { encoding: 'utf8' }).trim());
}

(async () => {
  const isDraft = process.env.DRAFT === '1';
  const fps = isDraft ? 12 : 24;
  const width = isDraft ? 360 : 720;
  const height = isDraft ? 640 : 1280;

  // video length comes from timeline.json (written by update_audio.js)
  let duration = 60;
  try { duration = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8')).total; }
  catch (e) { console.error('timeline.json not found - run: node update_audio.js'); process.exit(1); }
  const totalFrames = Math.ceil(duration * fps);

  // parallel browsers: GitHub runners have 4 cores. Override with WORKERS=2 on a weak laptop.
  const workers = Math.max(1, Math.min(parseInt(process.env.WORKERS || '0', 10) || os.cpus().length, 4));
  console.log(`Starting ${isDraft ? 'FAST DRAFT' : 'FULL HD'} render: ${width}x${height} @ ${fps} FPS, ${duration.toFixed(1)}s (${totalFrames} frames) on ${workers} worker(s)...`);

  const framesDir = path.join(__dirname, 'frames');
  if (fs.existsSync(framesDir)) fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir);

  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const cleanUrl = req.url === '/' ? '/scene.html' : req.url.split('?').shift();
    const filePath = path.join(__dirname, cleanUrl);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } else { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/scene.html';

  let done = 0;
  const started = Date.now();

  async function worker(id) {
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (err) => console.error('SCENE ERROR:', err.message));
    await page.goto(url);
    await page.waitForFunction(() => window.sceneReady === true, { timeout: 60000 });

    if (isDraft) {
      await page.evaluate((size) => {
        window.setRenderSize(size.w, size.h);
        const subBox = document.getElementById('subtitle-box');
        if (subBox) subBox.style.bottom = '120px';
        const sub = document.getElementById('subtitle');
        if (sub) sub.style.fontSize = '23px';
      }, { w: width, h: height });
    }

    for (let i = id; i < totalFrames; i += workers) {
      await page.evaluate((t) => window.renderAtTime(t), i / fps);
      await page.screenshot({
        path: path.join(framesDir, 'frame_' + String(i).padStart(5, '0') + '.jpg'),
        type: 'jpeg',
        quality: 92
      });
      done++;
      if (done % (fps * 2) === 0) {
        const secs = ((Date.now() - started) / 1000).toFixed(0);
        console.log(`Rendered ${done}/${totalFrames} frames (${secs}s elapsed)`);
      }
    }
    await browser.close();
  }

  await Promise.all(Array.from({ length: workers }, (_, id) => worker(id)));
  server.close();

  // fail loudly if any frame is missing (ffmpeg would silently stop at the first gap)
  const missing = [];
  for (let i = 0; i < totalFrames; i++) {
    if (!fs.existsSync(path.join(framesDir, 'frame_' + String(i).padStart(5, '0') + '.jpg'))) missing.push(i);
  }
  if (missing.length) {
    console.error(`ERROR: ${missing.length}/${totalFrames} frames missing (first: frame_${String(missing[0]).padStart(5, '0')}.jpg). Aborting before ffmpeg.`);
    process.exit(1);
  }

  // the audio must be the mix built from the same timeline.json (never silently fall back to voiceover.mp3)
  const audioFile = 'final_audio.mp3';
  if (!fs.existsSync(audioFile)) {
    console.error('ERROR: final_audio.mp3 missing. Run: node update_audio.js');
    process.exit(1);
  }
  const audioDur = probeDuration(audioFile);
  if (Math.abs(audioDur - duration) > Math.max(0.1, 2 / fps)) {
    console.error(`ERROR: final_audio.mp3 is ${audioDur.toFixed(3)}s but timeline.json total is ${duration.toFixed(3)}s. Stale audio - run: node update_audio.js`);
    process.exit(1);
  }

  const prefix = isDraft ? 'draft_60s_' : 'polished_60s_';
  const outName = prefix + Date.now() + '.mp4';
  execSync(`ffmpeg -y -framerate ${fps} -i "${path.join(framesDir, 'frame_%05d.jpg')}" -i ${audioFile} -c:v libx264 -preset veryfast -pix_fmt yuv420p -crf 20 -c:a aac -shortest ${outName}`, { stdio: 'inherit' });
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('DONE! Open -> ' + outName);
})();