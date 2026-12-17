// check_sync.js - diagnose audio/video drift against timeline.json
// Usage: node check_sync.js [path-to-video.mp4]
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sh = (cmd) => execSync(cmd, { stdio: 'pipe', encoding: 'utf8' });

function ffprobeJson(file, args) {
  return JSON.parse(sh(`ffprobe -v error ${args} -of json "${file}"`));
}

function formatDuration(file) {
  const j = ffprobeJson(file, '-show_entries format=duration');
  return parseFloat(j.format.duration);
}

function findLatestVideo(dir) {
  const files = fs.readdirSync(dir)
    .filter((f) => /^(polished_60s_|polished_|draft_).*\.mp4$/.test(f))
    .map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  return files.length ? path.join(dir, files[0].f) : null;
}

function rateToFps(rate) {
  if (!rate || rate === '0/0') return 0;
  const [num, den] = rate.split('/').map(Number);
  return den ? num / den : 0;
}

// ---------- inputs ----------
const dir = __dirname;
const videoFile = process.argv[2] ? path.resolve(process.argv[2]) : findLatestVideo(dir);
if (!videoFile || !fs.existsSync(videoFile)) {
  console.error('No video file found');
  process.exit(1);
}

let tl;
try {
  tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
} catch (e) {
  console.error('timeline.json not found - run: node update_audio.js');
  process.exit(1);
}

// ---------- probe video ----------
const vStream = ffprobeJson(videoFile, '-select_streams v:0 -show_entries stream=duration,nb_frames,avg_frame_rate,r_frame_rate').streams[0];
const aStreams = ffprobeJson(videoFile, '-select_streams a:0 -show_entries stream=duration').streams;
const videoDuration = parseFloat(vStream.duration);
const videoFrames = parseInt(vStream.nb_frames, 10);
const avgFrameRate = vStream.avg_frame_rate;
const fps = rateToFps(avgFrameRate) || rateToFps(vStream.r_frame_rate);
const muxedAudioDuration = aStreams.length ? parseFloat(aStreams[0].duration) : NaN;
const timelineAudio = path.join(dir, 'final_audio.mp3');
const audioDuration = fs.existsSync(timelineAudio) ? formatDuration(timelineAudio) : muxedAudioDuration;

const expectedFrames = Math.ceil(tl.total * fps);
const problems = [];

console.log('=== VIDEO FILE:', path.relative(dir, videoFile) || videoFile, '===');
console.log('Timeline total   :', tl.total.toFixed(3), 's');
console.log('Video duration   :', videoDuration.toFixed(3), 's');
console.log('Audio duration   :', Number.isFinite(audioDuration) ? audioDuration.toFixed(3) + ' s' : 'n/a',
  fs.existsSync(timelineAudio) ? '(final_audio.mp3)' : '(muxed stream)');
console.log('Muxed audio      :', Number.isFinite(muxedAudioDuration) ? muxedAudioDuration.toFixed(3) + ' s' : 'n/a');
console.log('avg_frame_rate   :', avgFrameRate, '(' + fps + ' fps)');
console.log('Video frame count:', videoFrames);
console.log('Expected frames  :', expectedFrames, '(ceil(timeline.total * fps))');

if (videoFrames !== expectedFrames) {
  problems.push(`frame count ${videoFrames} != expected ${expectedFrames} (${(videoFrames / fps).toFixed(3)}s vs timeline ${tl.total.toFixed(3)}s)`);
}
if (Math.abs(videoDuration - tl.total) > 1 / fps) {
  problems.push(`video duration ${videoDuration.toFixed(3)}s != timeline ${tl.total.toFixed(3)}s`);
}
if (Number.isFinite(audioDuration) && Math.abs(audioDuration - tl.total) > 0.05) {
  problems.push(`audio duration ${audioDuration.toFixed(3)}s != timeline ${tl.total.toFixed(3)}s (stale/desynced audio)`);
}

// ---------- beat -> movement start table ----------
const lines = tl.lines || [];
const events = tl.events || [];
const beat = (n) => lines.find((l) => l.beat === n) || null;
const evT = (type, who) => {
  const e = events.filter((x) => x.type === type && (!who || x.who === who));
  return e.length ? e[0].t : null;
};

const bPorch = beat('porch'), bGhost = beat('ghost'), bRun = beat('run'), bCrash = beat('crash');
const booT = evT('boo') ?? (bGhost ? bGhost.start + 1.1 : null);
const bonkT = evT('bonk') ?? (bCrash ? bCrash.start + 1.9 : null);
// scene.js: const runStart = bRun.start
const runStart = bRun ? bRun.start : null;

// movement start per beat (mirrors scene.js renderAtTime)
const movement = [
  ['intro', 'camera only', (b) => null],
  ['lie1', 'hero head pop', (b) => evT('pop', 'hero')],
  ['brag', 'friend head pop', (b) => evT('pop', 'friend')],
  ['dare', 'hero turn', (b) => b.start],
  ['porch', 'friend walks to porch', (b) => b.start + 0.2],
  ['ghost', 'ghost appears', () => booT],
  ['lie3', 'friend head pop', (b) => evT('pop', 'friend')],
  ['run', 'hero run + friend sprint', () => runStart],
  ['crash', 'bonk (wedged in door)', () => bonkT],
  ['stuck', 'hero walks to stand', (b) => b.start],
  ['lie4', 'hero turns to camera', (b) => b.start],
  ['outro', 'hold / outro', (b) => b.end],
];

console.log('\nBeat timing vs movement:');
console.log('beat    start    movement_start  delta   movement');
for (const [name, label, fn] of movement) {
  const b = beat(name);
  if (!b) {
    console.log(`${name.padEnd(8)} MISSING FROM TIMELINE`);
    continue;
  }
  const m = fn(b);
  if (m === null || m === undefined) {
    console.log(`${name.padEnd(8)} ${b.start.toFixed(3).padStart(6)}   ${'-'.padStart(9)}       ${'-'.padStart(6)}   ${label}`);
  } else {
    const d = m - b.start;
    console.log(`${name.padEnd(8)} ${b.start.toFixed(3).padStart(6)}   ${m.toFixed(3).padStart(9)}       ${(d >= 0 ? '+' : '') + d.toFixed(2)}   ${label}`);
  }
}

console.log('\nEvents:');
events.forEach((e) => {
  console.log(`  ${e.type.padEnd(6)} t=${e.t.toFixed(3)} who=${e.who || '-'} scale=${e.scale || '-'}`);
});

// ---------- verdict ----------
console.log('');
if (problems.length) {
  console.log('SYNC CHECK: FAIL');
  problems.forEach((p) => console.log('  - ' + p));
  process.exit(1);
}
console.log('SYNC CHECK: PASS');
