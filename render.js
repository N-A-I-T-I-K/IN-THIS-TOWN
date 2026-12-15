const { chromium } = require('playwright');
const { execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

(async () => {
  const fps = 24, durationSeconds = 9, totalFrames = fps * durationSeconds;
  const framesDir = path.join(__dirname, 'frames');
  if (fs.existsSync(framesDir)) fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir);

  const mime = { '.html': 'text/html', '.js': 'application/javascript' };
  const server = http.createServer((req, res) => {
    const cleanUrl = req.url === '/' ? '/scene.html' : req.url.split('?')[0];
    const filePath = path.join(__dirname, cleanUrl);
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } else { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on('pageerror', (err) => console.error('SCENE ERROR:', err.message));

  await page.goto('http://127.0.0.1:' + server.address().port + '/scene.html');
  await page.waitForFunction(() => window.sceneReady === true, { timeout: 15000 });

  for (let i = 0; i < totalFrames; i++) {
    await page.evaluate((t) => window.renderAtTime(t), i / fps);
    await page.screenshot({ path: path.join(framesDir, 'frame_' + String(i).padStart(4, '0') + '.png') });
    if ((i + 1) % 24 === 0) console.log('Rendered ' + (i + 1) + '/' + totalFrames);
  }
  await browser.close();
  server.close();

  const audioFile = fs.existsSync('final_audio.mp3') ? 'final_audio.mp3' : 'voiceover.mp3';
  const outName = 'polished_' + Date.now() + '.mp4';
  execSync('ffmpeg -y -framerate ' + fps + ' -i "' + path.join(framesDir, 'frame_%04d.png') + '" -i ' + audioFile + ' -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -shortest ' + outName, { stdio: 'inherit' });
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('DONE! Open -> ' + outName);
})();