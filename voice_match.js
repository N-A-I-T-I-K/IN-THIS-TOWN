// voice_match.js
// Compares the voice from the "In This Town" videos (reference) with our Edge TTS voices.
// It speaks the SAME words with each voice, measures both (pitch, speed, pauses, brightness),
// tunes pitch/speed/treble until ours is as close as possible, and tells you what still differs.
//
// Needs in this folder:  reference.wav (voice only, 8-15s, no music)
// Optional: reference.txt (exact words). WITHOUT it the speed is measured in syllables/second and the
// phrase-by-phrase table is skipped - everything else works the same.
// Run:  node voice_match.js            (or: node voice_match.js myclip.wav mywords.txt)

const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REF_AUDIO = process.argv[2] || 'reference.wav';
const REF_TEXT = process.argv[3] || 'reference.txt';
const OUT_DIR = 'match_tests';
const DEFAULT_TEXT = "In this town, every lie makes your head grow! My friend said he wasn't scared of the haunted house. Five seconds later, he was stuck in the door!";
const VOICES = [
  'en-US-AndrewNeural', 'en-US-GuyNeural', 'en-US-ChristopherNeural', 'en-US-EricNeural',
  'en-US-BrianNeural', 'en-US-SteffanNeural', 'en-US-RogerNeural', 'en-US-DavisNeural',
  'en-US-TonyNeural', 'en-US-AriaNeural'
];

// ---------------- audio decode + analysis ----------------
const SR = 16000, FR = 640, HOP = 320;            // 40 ms frames, 20 ms hop
const log2 = (x) => Math.log(x) / Math.LN2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function decode(file, maxSec) {
  const limit = maxSec ? ['-t', String(maxSec)] : [];
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file].concat(limit, ['-ac', '1', '-ar', String(SR), '-f', 's16le', '-']), { maxBuffer: 1 << 29 });
  const n = Math.floor(buf.length / 2);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = buf.readInt16LE(i * 2) / 32768;
  return x;
}

function fft(re, im) {                              // in-place radix-2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

const HANN = new Float32Array(FR);
for (let i = 0; i < FR; i++) HANN[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FR - 1));

function pitchOf(x, start) {                        // autocorrelation F0, 70-500 Hz
  const w = new Float32Array(FR);
  for (let i = 0; i < FR; i++) w[i] = x[start + i] * HANN[i];
  let r0 = 0;
  for (let i = 0; i < FR; i++) r0 += w[i] * w[i];
  if (r0 < 1e-9) return 0;
  const lo = Math.floor(SR / 500), hi = Math.floor(SR / 70);
  const r = new Float32Array(hi + 2);
  let best = 0;
  for (let lag = lo - 1; lag <= hi + 1; lag++) {
    let s = 0;
    for (let i = 0; i + lag < FR; i++) s += w[i] * w[i + lag];
    r[lag] = (s / r0) / ((FR - lag) / FR);
    if (lag >= lo && lag <= hi && r[lag] > best) best = r[lag];
  }
  if (best < 0.4) return 0;                         // not voiced
  for (let lag = lo; lag <= hi; lag++) {            // first strong peak = avoids octave-down errors
    if (r[lag] >= 0.85 * best && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) return SR / lag;
  }
  return 0;
}

function centroidOf(x, start) {
  const re = new Float64Array(1024), im = new Float64Array(1024);
  for (let i = 0; i < FR; i++) re[i] = x[start + i] * HANN[i];
  fft(re, im);
  let num = 0, den = 0;
  for (let k = 7; k < 384; k++) {                   // ~110 Hz .. 6 kHz
    const m = Math.hypot(re[k], im[k]);
    num += k * (SR / 1024) * m; den += m;
  }
  return den > 0 ? num / den : 0;
}

const pct = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };

function countSyllables(rms, on) {                  // counts energy peaks = syllable nuclei
  const n = rms.length, sm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0, c = 0;
    for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < n) { sum += rms[j]; c++; } }
    sm[i] = sum / c;
  }
  const level = pct(Array.from(sm).filter((_, i) => on[i]), 0.9);
  const th = level * 0.35;
  let count = 0, last = -10;
  for (let i = 1; i < n - 1; i++) {
    if (on[i] && sm[i] > th && sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && i - last >= 4) { count++; last = i; }
  }
  return count;
}

function analyze(x, words) {
  const nF = Math.floor((x.length - FR) / HOP) + 1;
  const rms = new Float32Array(nF);
  for (let f = 0; f < nF; f++) {
    let s = 0;
    for (let i = 0; i < FR; i++) { const v = x[f * HOP + i]; s += v * v; }
    rms[f] = Math.sqrt(s / FR);
  }
  const thr = Math.max(0.004, pct(Array.from(rms), 0.9) * 0.15);
  const on = Array.from(rms, (v) => v > thr);

  let segs = [], st = -1;
  for (let f = 0; f <= nF; f++) {
    const a = f < nF && on[f];
    if (a && st < 0) st = f;
    if (!a && st >= 0) { segs.push([st, f - 1]); st = -1; }
  }
  const merged = [];
  for (const s of segs) {
    if (merged.length && s[0] - merged[merged.length - 1][1] - 1 < 6) merged[merged.length - 1][1] = s[1];
    else merged.push(s.slice());
  }
  segs = merged.filter((s) => s[1] - s[0] + 1 >= 4).map((s) => ({ s: (s[0] * HOP) / SR, e: (s[1] * HOP + FR) / SR }));
  if (!segs.length) throw new Error('no speech found in the audio');

  const t0 = segs[0].s, t1 = segs[segs.length - 1].e, spoken = t1 - t0;
  const talk = segs.reduce((a, g) => a + (g.e - g.s), 0);

  const sps = countSyllables(rms, on) / Math.max(0.5, talk);
  const f0s = [], cents = [], db = [];
  for (let f = 0; f < nF; f++) {
    if (!on[f]) continue;
    db.push(20 * Math.log10(rms[f] + 1e-9));
    const p = pitchOf(x, f * HOP);
    if (p > 0) { f0s.push(p); cents.push(centroidOf(x, f * HOP)); }
  }
  const f0med = pct(f0s, 0.5), p10 = pct(f0s, 0.1), p90 = pct(f0s, 0.9);
  return {
    words, spoken, sps, rate: words > 0 ? words / spoken : sps, rateUnit: words > 0 ? 'w/s' : 'syl/s', pauseRatio: (spoken - talk) / spoken,
    f0med, p10, p90, rangeSemis: p10 > 0 ? 12 * log2(p90 / p10) : 0,
    centroid: pct(cents, 0.5), loud: db.length ? db.reduce((a, b) => a + b, 0) / db.length : 0,
    segs: segs.map((g) => ({ s: g.s - t0, e: g.e - t0 })), voicedFrames: f0s.length
  };
}

// ---------------- TTS + tuning ----------------
async function synth(tts, voice, text, out) {
  const limitMs = Number(process.env.SYNTH_TIMEOUT || 25) * 1000;   // a voice that never answers is skipped
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text);
  const ws = fs.createWriteStream(out);
  audioStream.pipe(ws);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), limitMs);
    const fail = (e) => { clearTimeout(timer); reject(e); };
    ws.on('finish', () => { clearTimeout(timer); resolve(); });
    ws.on('error', fail);
    audioStream.on('error', fail);
  });
  if (!fs.existsSync(out) || fs.statSync(out).size < 1000) throw new Error('empty audio');
}

function render(raw, out, semis, speed, treble) {
  const p = Math.pow(2, semis / 12);
  const tempo = clamp(speed / p, 0.55, 1.9);
  let af = 'asetrate=24000*' + p.toFixed(4) + ',aresample=24000,atempo=' + tempo.toFixed(4);
  if (Math.abs(treble) > 0.05) af += ',treble=g=' + treble.toFixed(2) + ':f=3000';
  execFileSync('ffmpeg', ['-y', '-i', raw, '-af', af, out], { stdio: 'pipe' });
}

function tuneVoice(raw, ref, words, tag) {
  const base = analyze(decode(raw), words);
  let semis = 12 * log2(ref.f0med / base.f0med);
  let speed = ref.rate / base.rate;
  let treble = 0;
  const out = path.join(OUT_DIR, tag + '_matched.mp3');
  let m = null;
  for (let pass = 0; pass < 3; pass++) {
    render(raw, out, semis, speed, treble);
    m = analyze(decode(out), words);
    semis += 12 * log2(ref.f0med / m.f0med);
    speed *= ref.rate / m.rate;
    treble = clamp(treble + 12 * log2(ref.centroid / m.centroid), -8, 8);
  }
  render(raw, out, semis, speed, treble);
  m = analyze(decode(out), words);
  const rangeDiff = Math.abs(ref.rangeSemis - m.rangeSemis);
  const brightDiff = Math.abs(log2(ref.centroid / m.centroid)) * 12;
  const pauseDiff = Math.abs(ref.pauseRatio - m.pauseRatio);
  const shiftPenalty = Math.max(0, Math.abs(semis) - 6) * 0.7;
  const score = rangeDiff + brightDiff + 10 * pauseDiff + shiftPenalty;
  return { semis, speed, treble, m, score, out };
}

// ---------------- report ----------------
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
function row(name, a, b, unit, note) {
  return name.padEnd(22) + String(a).padEnd(14) + String(b).padEnd(14) + unit.padEnd(6) + (note || '');
}

function segTable(ref, ours) {
  const lines = [];
  const n = Math.max(ref.segs.length, ours.segs.length);
  if (ref.segs.length !== ours.segs.length) lines.push('(different number of phrases: reference ' + ref.segs.length + ', ours ' + ours.segs.length + ' - compare roughly)');
  for (let i = 0; i < n; i++) {
    const a = ref.segs[i], b = ours.segs[i];
    if (!a || !b) { lines.push('phrase ' + (i + 1) + ': ' + (a ? 'only in reference' : 'only in ours')); continue; }
    const da = a.e - a.s, db = b.e - b.s, r = db / da;
    let note = 'ok';
    if (r > 1.15) note = 'ours SLOWER by ' + Math.round((r - 1) * 100) + '%';
    else if (r < 0.87) note = 'ours FASTER by ' + Math.round((1 / r - 1) * 100) + '%';
    const gapA = i > 0 ? a.s - ref.segs[i - 1].e : 0, gapB = i > 0 ? b.s - ours.segs[i - 1].e : 0;
    lines.push('phrase ' + (i + 1) + ': ref ' + f2(da) + 's  ours ' + f2(db) + 's  | pause before: ref ' + f2(gapA) + 's  ours ' + f2(gapB) + 's  -> ' + note);
  }
  return lines;
}

(async () => {
  if (!fs.existsSync(REF_AUDIO)) {
    console.log('Missing ' + REF_AUDIO + ' (voice only, 8-15 s, no music).');
    process.exit(1);
  }
  const hasText = fs.existsSync(REF_TEXT);
  const text = hasText ? fs.readFileSync(REF_TEXT, 'utf8').replace(/\s+/g, ' ').trim() : DEFAULT_TEXT;
  const words = hasText ? text.split(' ').length : 0;      // 0 = measure speed in syllables/second
  if (!hasText) console.log('No ' + REF_TEXT + ' found - comparing speed by syllables/second instead.');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log('Analyzing reference voice...');
  const REF_SECONDS = Number(process.env.REF_SECONDS || 90);   // long files: only the first 90 s are analyzed (keeps it fast)
  const ref = analyze(decode(REF_AUDIO, REF_SECONDS), words);
  if (ref.voicedFrames < 40) console.log('WARNING: very little voiced speech found - is there music/noise in the clip?');

  const tts = new MsEdgeTTS();
  const results = [];
  for (const voice of VOICES) {
    const tag = voice.replace('en-US-', '').replace('Neural', '');
    const raw = path.join(OUT_DIR, tag + '_raw.mp3');
    try { await synth(tts, voice, text, raw); }
    catch (e) { console.log('skipped (not available): ' + voice); continue; }
    try {
      const r = tuneVoice(raw, ref, words, tag);
      r.voice = voice; r.tag = tag;
      results.push(r);
      console.log(tag.padEnd(12) + 'semis ' + f1(r.semis).padStart(5) + '  speed ' + f2(r.speed) + '  treble ' + f1(r.treble).padStart(4) + 'dB  score ' + f2(r.score));
    } catch (e) { console.log('failed on ' + voice + ': ' + e.message); }
    try { fs.unlinkSync(raw); } catch (e) { /* ignore */ }
  }
  if (!results.length) { console.log('No voice worked.'); process.exit(1); }
  results.sort((a, b) => a.score - b.score);
  const best = results[0], second = results[1] || results[0];
  const m = best.m;

  const rep = [];
  rep.push('VOICE MATCH REPORT   (lower score = closer; best is first)');
  rep.push('');
  rep.push(row('', 'REFERENCE', 'OURS (' + best.tag + ')', '', 'difference'));
  rep.push(row('pitch (median)', f1(ref.f0med), f1(m.f0med), 'Hz', 'tuned by semis ' + f1(best.semis)));
  rep.push(row('pitch range', f1(ref.rangeSemis), f1(m.rangeSemis), 'semi', m.rangeSemis < ref.rangeSemis - 1.5 ? 'ours is MORE MONOTONE' : (m.rangeSemis > ref.rangeSemis + 1.5 ? 'ours varies MORE' : 'similar')));
  rep.push(row('speed', f2(ref.rate), f2(m.rate), ref.rateUnit, 'tuned by speed x' + f2(best.speed)));
  rep.push(row('pauses (share)', f2(ref.pauseRatio), f2(m.pauseRatio), '', m.pauseRatio < ref.pauseRatio - 0.05 ? 'ours has FEWER pauses' : (m.pauseRatio > ref.pauseRatio + 0.05 ? 'ours has MORE pauses' : 'similar')));
  rep.push(row('brightness', Math.round(ref.centroid), Math.round(m.centroid), 'Hz', 'treble ' + f1(best.treble) + ' dB applied'));
  rep.push(row('loudness', f1(ref.loud), f1(m.loud), 'dB', 'volume is fixed in the mix'));
  rep.push('');
  if (hasText) {
    rep.push('WHERE OURS DIFFERS (phrase by phrase, best voice):');
    segTable(ref, m).forEach((l) => rep.push('  ' + l));
  } else {
    rep.push('(no reference.txt, so no phrase-by-phrase table. Add the words to get it.)');
  }
  rep.push('');
  rep.push('RANKING: ' + results.map((r) => r.tag + ' ' + f2(r.score)).join(' | '));
  rep.push('');
  rep.push('USE THIS (PowerShell, then run node update_audio.js):');
  rep.push('  $env:HERO_VOICE="' + best.voice + '"; $env:HERO_SEMIS="' + f1(best.semis) + '"; $env:SPEED="' + f2(best.speed) + '"; $env:TREBLE="' + f1(best.treble) + '"');
  rep.push('  friend voice (2nd best): $env:FRIEND_VOICE="' + second.voice + '"; $env:FRIEND_SEMIS="' + f1(second.semis) + '"');
  rep.push('');
  rep.push('Listen and compare: ' + OUT_DIR + '\\' + best.tag + '_matched.mp3  vs your reference clip.');
  if (Math.abs(best.semis) > 8) rep.push('NOTE: a shift over 8 semitones sounds unnatural - try another voice or accept a less exact pitch.');
  rep.push('NOTE: this matches pitch, speed, pauses and brightness. It cannot copy the exact timbre of a different person.');

  const txt = rep.join('\n');
  console.log('\n' + txt);
  fs.writeFileSync('voice_match_report.txt', txt);
  console.log('\nSaved: voice_match_report.txt');
})();