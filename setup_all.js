const fs = require('fs');

// 1. Write scene.html
fs.writeFileSync('scene.html', `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; overflow: hidden; background: #2B8CBE; font-family: 'Arial Black', Impact, sans-serif; }
    #vignette { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle, rgba(0,0,0,0) 58%, rgba(0,0,0,0.4) 100%); }
    #subtitle-box { position: absolute; bottom: 240px; width: 100%; text-align: center; padding: 0 36px; box-sizing: border-box; }
    #subtitle { display: inline-block; font-size: 46px; line-height: 1.15; font-weight: 900; color: #FFFFFF; text-transform: uppercase; text-shadow: -4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000, 4px 4px 0 #000, 0 8px 16px rgba(0,0,0,0.85); }
  </style>
</head>
<body>
  <div id="vignette"></div>
  <div id="subtitle-box"><div id="subtitle"></div></div>
  <script type="importmap">{ "imports": { "three": "./node_modules/three/build/three.module.js" } }</script>
  <script type="module" src="./scene.js"></script>
</body>
</html>`);

// 2. Write audio.js
fs.writeFileSync('audio.js', `const { execSync } = require('child_process');
const filter = [
  "aevalsrc='0.04*sin(2*PI*110*t)+0.03*sin(2*PI*164.8*t)+0.025*sin(2*PI*196*t)*(0.6+0.4*sin(2*PI*0.5*t))':d=9[bgm]",
  "anoisesrc=d=0.25:c=pink:a=0.22,afade=t=in:ss=0:d=0.06,afade=t=out:st=0.12:d=0.13,adelay=1500|1500[w1]",
  "anoisesrc=d=0.25:c=pink:a=0.22,afade=t=in:ss=0:d=0.06,afade=t=out:st=0.12:d=0.13,adelay=3200|3200[w2]",
  "anoisesrc=d=0.25:c=pink:a=0.22,afade=t=in:ss=0:d=0.06,afade=t=out:st=0.12:d=0.13,adelay=5000|5000[w3]",
  "aevalsrc='0.32*sin(2*PI*(240+520*t)*t)*exp(-4*t)':d=0.55,adelay=3500|3500[pop]",
  "aevalsrc='0.5*sin(2*PI*(130-75*t)*t)*exp(-7*t)':d=0.45,adelay=6800|6800[bonk]",
  "[0:a]volume=1.35[vox]",
  "[vox][bgm][w1][w2][w3][pop][bonk]amix=inputs=7:duration=first:normalize=0[out]"
].join(';');
execSync('ffmpeg -y -i voiceover.mp3 -filter_complex "' + filter + '" -map "[out]" -c:a libmp3lame -q:a 3 final_audio.mp3', { stdio: 'inherit' });
console.log('Audio mixed!');`);

// 3. Write render.js
fs.writeFileSync('render.js', `const { chromium } = require('playwright');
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
})();`);
console.log('Core files written!');
