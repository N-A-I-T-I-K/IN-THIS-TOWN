const { chromium } = require('playwright');
const { execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

(async () => {
  const isDraft = process.env.DRAFT === '1';
  const fps = isDraft ? 12 : 24;
  const width = isDraft ? 360 : 720;
  const height = isDraft ? 640 : 1280;
  const durationSeconds = 60;
  const totalFrames = fps * durationSeconds;

  console.log(`Starting ${isDraft ? 'FAST DRAFT' : 'FULL HD'} render: ${width}x${height} @ ${fps} FPS (${totalFrames} frames)...`);

  const framesDir = path.join(__dirname, 'frames');
  if (fs.existsSync(framesDir)) fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir);

  const mime = { '.html': 'text/html', '.js': 'application/javascript' };
  const server = http.createServer((req, res) => {
    const cleanUrl = req.url === '/' ? '/scene.html' : req.url.split('?').shift();
    const filePath = path.join(__dirname, cleanUrl);
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } else { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (err) => console.error('SCENE ERROR:', err.message));

  await page.goto('http://127.0.0.1:' + server.address().port + '/scene.html');
  await page.waitForFunction(() => window.sceneReady === true, { timeout: 20000 });

  if (isDraft) {
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) { canvas.style.width = '360px'; canvas.style.height = '640px'; }
      const subBox = document.getElementById('subtitle-box');
      if (subBox) subBox.style.bottom = '120px';
      const sub = document.getElementById('subtitle');
      if (sub) sub.style.fontSize = '23px';
    });
  }

  for (let i = 0; i < totalFrames; i++) {
    await page.evaluate((t) => window.renderAtTime(t), i / fps);
    await page.screenshot({ path: path.join(framesDir, 'frame_' + String(i).padStart(4, '0') + '.png') });
    if ((i + 1) % fps === 0) console.log(`Rendered ${(i + 1) / fps}s / ${durationSeconds}s (${i + 1}/${totalFrames} frames)`);
  }
  await browser.close();
  server.close();

  const audioFile = fs.existsSync('final_audio.mp3') ? 'final_audio.mp3' : 'voiceover.mp3';
  const prefix = isDraft ? 'draft_60s_' : 'polished_60s_';
  const outName = prefix + Date.now() + '.mp4';
  execSync(`ffmpeg -y -framerate ${fps} -i "${path.join(framesDir, 'frame_%04d.png')}" -i ${audioFile} -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -shortest ${outName}`, { stdio: 'inherit' });
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('DONE! Open -> ' + outName);
})();
