// update_audio.js  (STEP 1)
// Makes one TTS clip per line, measures each clip with ffprobe, lays them on a
// timeline with pauses, writes timeline.json (exact timings) and final_audio.mp3.
// scene.js reads timeline.json, so captions + motion always match the voice.

const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { execSync, execFileSync } = require('child_process');
const fs = require('fs');

// ---------- SETTINGS ----------
const TARGET = Number(process.env.TARGET ?? 60);              // wanted video length in seconds
const LEAD = 0.4;               // silence before first line
const TAIL = 1.2;               // silence after last line
const MIN_GAP = Number(process.env.MIN_GAP ?? 0.25);           // smallest pause between lines
const MAX_GAP = Number(process.env.MAX_GAP ?? 1.6);            // biggest pause between lines
const HOLD_SCALE = Number(process.env.HOLD_SCALE ?? 1);        // multiplies every line's hold
const KEEP_PUNCT = process.env.KEEP_PUNCT ?? '0';              // '1' = speak , ; : . ... as written
const TRIM = process.env.TRIM ?? '1';                          // '1' = trim leading/trailing silence
const SPEED = Number(process.env.SPEED ?? 1.0);              // overall voice speed (raise to talk faster)
const HERO_VOICE = process.env.HERO_VOICE ?? 'en-US-AndrewNeural';
const FRIEND_VOICE = process.env.FRIEND_VOICE ?? 'en-US-GuyNeural';
const HERO_SEMIS = Number(process.env.HERO_SEMIS ?? 3.8);         // pitch shift in semitones
const FRIEND_SEMIS = Number(process.env.FRIEND_SEMIS ?? 5.5);
const TREBLE = Number(process.env.TREBLE ?? 0);
const BGM_VOL = Number(process.env.BGM_VOL ?? 0.22);

// ---------- SCRIPT ----------
// who: hero | friend   cut: camera cut (whoosh)   hold: extra pause after line
// fx: sound/visual events, "at" = seconds after the line starts
const Y = (w) => '<span style="color:#FFE600">' + w + '</span>';

const LINES = new Array();
LINES.push({
  beat: 'intro', who: 'hero',
  text: 'In this town, every lie makes your head grow.',
  html: 'IN THIS TOWN, EVERY ' + Y('LIE') + ' MAKES YOUR HEAD GROW'
});
LINES.push({                                                                   // NEW
  beat: 'rule', who: 'hero',
  text: 'And I mean that literally, just ask my friend Jake.',
  html: 'AND I MEAN THAT ' + Y('LITERALLY') + ', JUST ASK MY FRIEND JAKE'
});
LINES.push({
  beat: 'lie1', who: 'hero', hold: 1.2,
  text: 'I totally ate all my broccoli today!',
  html: '"I TOTALLY ATE ALL MY ' + Y('BROCCOLI') + ' TODAY!"',
  fx: new Array({ type: 'pop', on: 'broccoli', at: 2.0, who: 'hero', scale: 2.0 })
});
LINES.push({                                                                   // NEW
  beat: 'react', who: 'friend',
  text: 'Dude, your head just got huge!',
  html: '"DUDE, YOUR HEAD JUST GOT ' + Y('HUGE') + '!"'
});
LINES.push({
  beat: 'brag', who: 'friend', cut: true, hold: 1.0,
  text: "Well, I'm the bravest player in all of Roblox!",
  html: '"WELL, I\'M THE ' + Y('BRAVEST') + ' PLAYER IN ALL OF ROBLOX!"',
  fx: new Array({ type: 'pop', on: 'Roblox', at: 2.4, who: 'friend', scale: 2.2 })
});
LINES.push({
  beat: 'dare', who: 'hero',
  text: 'Oh yeah? Then go knock on the haunted house!',
  html: 'THEN GO KNOCK ON THE ' + Y('HAUNTED HOUSE') + '!'
});
LINES.push({                                                                   // NEW
  beat: 'accept', who: 'friend',
  text: 'Pfft, easy. Watch and learn.',
  html: '"PFFT, EASY. WATCH AND ' + Y('LEARN') + '."'
});
LINES.push({
  beat: 'porch', who: 'hero', cut: true,
  text: 'So he crept up to the creepy porch.',
  html: 'SO HE CREPT UP TO THE ' + Y('CREEPY') + ' PORCH'
});
LINES.push({                                                                   // NEW
  beat: 'porch2', who: 'hero',
  text: 'Every step made the floor creak louder.',
  html: 'EVERY STEP MADE THE FLOOR ' + Y('CREAK') + ' LOUDER'
});
LINES.push({
  beat: 'ghost', who: 'friend', hold: 1.0,
  text: 'Wait... what was that?!',
  html: '"WAIT... WHAT WAS ' + Y('THAT') + '?!"',
  fx: new Array({ type: 'boo', on: 'that', at: 1.1, who: 'ghost' })
});
LINES.push({                                                                   // NEW
  beat: 'ghost2', who: 'hero',
  text: 'A real ghost popped out of the door!',
  html: 'A REAL ' + Y('GHOST') + ' POPPED OUT OF THE DOOR!'
});
LINES.push({
  beat: 'lie3', who: 'friend', hold: 1.4,
  text: "I'm not scared! That was just a bug!",
  html: '"I\'M NOT ' + Y('SCARED') + '! THAT WAS JUST A BUG!"',
  fx: new Array({ type: 'pop', on: 'bug', at: 2.6, who: 'friend', scale: 3.2 })
});
LINES.push({                                                                   // NEW
  beat: 'bug', who: 'hero',
  text: "A bug? Dude, bugs don't have faces.",
  html: 'A BUG? DUDE, BUGS DON\'T HAVE ' + Y('FACES')
});
LINES.push({
  beat: 'run', who: 'hero', cut: true,
  text: 'He sprinted back across the street...',
  html: 'HE ' + Y('SPRINTED') + ' BACK ACROSS THE STREET...'
});
LINES.push({
  beat: 'crash', who: 'hero', hold: 1.2,
  text: '...and slammed right into my door!',
  html: '...AND ' + Y('SLAMMED') + ' RIGHT INTO MY DOOR!',
  fx: new Array({ type: 'bonk', on: 'door', at: 1.9, who: 'friend' })
});
LINES.push({                                                                   // NEW
  beat: 'crash2', who: 'hero',
  text: 'The whole house shook.',
  html: 'THE WHOLE HOUSE ' + Y('SHOOK')
});
LINES.push({
  beat: 'stuck', who: 'friend', cut: true,
  text: 'Bro... does my head look big?!',
  html: '"BRO... DOES MY HEAD LOOK ' + Y('BIG') + '?!"'
});
LINES.push({                                                                   // NEW
  beat: 'stuck2', who: 'hero',
  text: 'He was completely wedged in the doorway.',
  html: 'HE WAS COMPLETELY ' + Y('WEDGED') + ' IN THE DOORWAY'
});
LINES.push({
  beat: 'lie4', who: 'hero', hold: 1.4,
  text: 'Nah bro, totally normal!',
  html: '"NAH BRO, ' + Y('TOTALLY') + ' NORMAL!"',
  fx: new Array({ type: 'pop', on: 'normal', at: 1.6, who: 'hero', scale: 3.5 })
});
LINES.push({                                                                   // NEW
  beat: 'after', who: 'hero',
  text: 'Okay, that one backfired.',
  html: 'OKAY, THAT ONE ' + Y('BACKFIRED')
});
LINES.push({
  beat: 'outro', who: 'hero',
  text: 'Moral of the story: never lie in this town.',
  html: 'NEVER ' + Y('LIE') + ' IN THIS TOWN'
});

// ---------- HELPERS ----------
const sh = (cmd) => execSync(cmd, { stdio: 'pipe' });
const ms = (t) => Math.round(t * 1000);
const holdOf = (L) => (L.hold || 0) * HOLD_SCALE;
// TTS reads this version: punctuation that TTS turns into long pauses is removed,
// while ? ! and apostrophes stay. Captions keep the original text.
const spoken = (text) => {
  if (KEEP_PUNCT === '1') return text;
  return text.replace(/\.{3}|[,;:.]/g, ' ').replace(/\s+/g, ' ').trim();
};

async function synth(tts, voice, text, outFile) {
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text);
  const ws = fs.createWriteStream(outFile);
  audioStream.pipe(ws);
  await new Promise((r) => ws.on('finish', r));
}

function tune(inFile, outFile, semis) {
  const pitch = Math.pow(2, semis / 12);
  const tempo = SPEED / pitch;
  let af = 'asetrate=24000*' + pitch.toFixed(4) + ',aresample=24000,atempo=' + tempo.toFixed(4);
  if (TREBLE !== 0) af += ',treble=g=' + TREBLE + ':f=3000';
  if (TRIM === '1') af += ',silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse';
  sh('ffmpeg -y -i "' + inFile + '" -af "' + af + '" "' + outFile + '"');
}

function duration(file) {
  const out = sh('ffprobe -v error -show_entries format=duration -of csv=p=0 "' + file + '"');
  return parseFloat(out.toString().trim());
}

// ---------- STEP A: one clip per line ----------
async function makeClips() {
  const tts = new MsEdgeTTS();
  for (let i = 0; i < LINES.length; i++) {
    const L = LINES[i];
    const raw = 'raw_' + i + '.mp3';
    const clip = 'clip_' + i + '.mp3';
    const voice = L.who === 'friend' ? FRIEND_VOICE : HERO_VOICE;
    const semis = L.who === 'friend' ? FRIEND_SEMIS : HERO_SEMIS;
    await synth(tts, voice, spoken(L.text), raw);
    tune(raw, clip, semis);
    fs.unlinkSync(raw);
    L.dur = duration(clip);
    console.log('line ' + (i + 1) + '/' + LINES.length + ' [' + L.beat + '] ' + L.dur.toFixed(2) + 's');
  }
}

// ---------- STEP B: timings ----------
function buildTimeline() {
  let fixed = LEAD + TAIL;
  LINES.forEach((L) => { fixed += L.dur + holdOf(L); });
  const gaps = LINES.length - 1;
  const raw = gaps > 0 ? (TARGET - fixed) / gaps : 0;
  const gap = Math.min(MAX_GAP, Math.max(MIN_GAP, raw));

  let cursor = LEAD;
  const events = new Array();
  LINES.forEach((L, i) => {
    L.start = cursor;
    L.end = cursor + L.dur;
    L.words = W.estimateWords(L.text, L.start, L.end);
    if (L.cut && i > 0) events.push({ type: 'whoosh', t: Math.max(0, L.start - 0.12) });
    (L.fx || new Array()).forEach((f) => {
      if (f.on) f.at = W.wordStart(L.words, f.on) - L.start + 0.03;
      events.push({ type: f.type, t: L.start + f.at, who: f.who, scale: f.scale });
    });
    cursor = L.end + holdOf(L) + gap;
  });
  const total = LINES[LINES.length - 1].end + holdOf(LINES[LINES.length - 1]) + TAIL;
  LINES.forEach((L, i) => {
    L.capEnd = i + 1 < LINES.length ? LINES[i + 1].start : total;
  });
  events.sort((a, b) => a.t - b.t);
  return { total: total, gap: gap, events: events };
}

// ---------- STEP C: sound effects ----------
const SFX = {
  whoosh: "anoisesrc=d=0.22:c=pink:a=0.45,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.10:d=0.12",
  pop: "aevalsrc='0.55*sin(2*PI*(240+620*t)*t)*exp(-4*t)':d=0.55",
  bonk: "aevalsrc='0.75*sin(2*PI*(115-65*t)*t)*exp(-6.5*t)':d=0.45",
  boo: "aevalsrc='0.5*sin(2*PI*(520-320*t)*t)*exp(-4.5*t)':d=0.5"
};
const W = require('./extras/words.js');
Object.assign(SFX, require('./extras/sfx_extra.js'));

function mixAudio(total, events) {
  const hasBgm = fs.existsSync('bgm.mp3');
  const bgmIdx = LINES.length;
  const parts = new Array();
  const labels = new Array();
  LINES.forEach((L, i) => {
    parts.push('[' + i + ':a]volume=1.55,adelay=' + ms(L.start) + ':all=1[v' + i + ']');
    labels.push('[v' + i + ']');
  });
  if (hasBgm) {
    parts.push('[' + bgmIdx + ':a]volume=' + BGM_VOL + ',atrim=0:' + total.toFixed(2) +
               ',afade=t=in:d=0.5,afade=t=out:st=' + (total - 1.5).toFixed(2) + ':d=1.5[bgm]');
  } else {
    parts.push("aevalsrc='0.06*sin(2*PI*330*t)*exp(-8*mod(t,0.5))+0.04*sin(2*PI*495*t)*exp(-10*mod(t+0.25,0.5))':d=" +
               total.toFixed(2) + '[bgm]');
  }
  labels.push('[bgm]');
  events.forEach((e, i) => {
    if (!SFX[e.type]) return;
    parts.push(SFX[e.type] + ',adelay=' + ms(e.t) + ':all=1[fx' + i + ']');
    labels.push('[fx' + i + ']');
  });
  parts.push(labels.join('') + 'amix=inputs=' + labels.length + ':duration=longest:normalize=0[out]');

  const args = ['-y'];
  LINES.forEach((L, i) => args.push('-i', 'clip_' + i + '.mp3'));
  if (hasBgm) args.push('-stream_loop', '-1', '-i', 'bgm.mp3');
  args.push('-filter_complex', parts.join(';'), '-map', '[out]', '-t', total.toFixed(2),
    '-c:a', 'libmp3lame', '-q:a', '2', 'final_audio.mp3');
  execFileSync('ffmpeg', args, { stdio: 'pipe' });
  const got = duration('final_audio.mp3');
  if (Math.abs(got - total) > 0.1) {
    throw new Error('final_audio.mp3 is ' + got.toFixed(2) + 's but timeline total is ' + total.toFixed(2) + 's');
  }
}

// ---------- RUN ----------
(async () => {
  console.log('Hero: ' + HERO_VOICE + ' semis=' + HERO_SEMIS + ' speed=' + SPEED + ' treble=' + TREBLE +
    ' | Friend: ' + FRIEND_VOICE + ' semis=' + FRIEND_SEMIS +
    ' | bgm: ' + (fs.existsSync('bgm.mp3') ? 'bgm.mp3' : 'marimba'));
  await makeClips();
  if (process.env.VOICE_CLONE === '1' && fs.existsSync('voice_ref.mp3')) {
    const clips = LINES.map((L, i) => 'clip_' + i + '.mp3');
    execFileSync(process.platform === 'win32' ? 'python' : 'python3',
      ['voice_clone.py', 'voice_ref.mp3', ...clips], { stdio: 'inherit' });
    LINES.forEach((L, i) => { L.dur = duration('clip_' + i + '.mp3'); });
    console.log('Voice clone applied');
  } else {
    console.log('Voice clone: off');
  }
  const tl = buildTimeline();
  const total = Number(tl.total.toFixed(3));
  mixAudio(total, tl.events);

  const out = {
    total: total,
    lines: LINES.map((L, i) => ({
      id: i, beat: L.beat, who: L.who, text: L.text, html: L.html,
      start: Number(L.start.toFixed(3)), end: Number(L.end.toFixed(3)),
      capEnd: Number(L.capEnd.toFixed(3))
    })),
    events: tl.events.map((e) => ({
      type: e.type, t: Number(e.t.toFixed(3)), who: e.who || null, scale: e.scale || null
    }))
  };
  W.addWordsAndCaps(out);
  fs.writeFileSync('timeline.json', JSON.stringify(out, null, 2));

  LINES.forEach((L, i) => {
    try { fs.unlinkSync('clip_' + i + '.mp3'); } catch (e) { /* ignore */ }
  });
  console.log('Done. total ' + out.total + 's, pause between lines ' + tl.gap.toFixed(2) + 's');
  console.log('Wrote final_audio.mp3 + timeline.json');
})();