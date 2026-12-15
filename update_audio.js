const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { execSync } = require('child_process');
const fs = require('fs');

(async () => {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-AndrewNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const scriptText =
    "In this town, every single lie you tell makes your head grow! " +
    "Don't believe me? Watch this. I totally ate all my broccoli today! " +
    "See? Even a tiny little white lie makes it pop right up! " +
    "Then my best friend showed up bragging that he is the bravest player in Roblox, and nothing in the world ever scares him. " +
    "So I dared him to walk across the street and knock on the haunted house door. " +
    "The second that rusty door creaked open, his knees started shaking, and he yelled, I'm not scared, that was just the wind! " +
    "Huge mistake! His head blew up like a giant balloon! " +
    "He panicked, sprinted straight back across the road to my house, and got wedged solid inside my doorway! " +
    "While I walked over to pull him out, he looked at me and asked, bro, does my head look big? " +
    "I wanted to be a good friend, so I lied and said, nah bro, your head looks totally normal!";

  const { audioStream } = tts.toStream(scriptText);
  const ws = fs.createWriteStream('raw_voice.mp3');
  audioStream.pipe(ws);
  await new Promise((r) => ws.on('finish', r));

  // Slower, punchy pacing (~1.04x) so narration spans ~56 seconds cleanly
  const pitch = Math.pow(2, 3.8 / 12).toFixed(4);
  const tempo = (1.04 / pitch).toFixed(4);
  execSync(`ffmpeg -y -i raw_voice.mp3 -af "asetrate=24000*${pitch},aresample=24000,atempo=${tempo}" voiceover.mp3`, { stdio: 'inherit' });
  fs.unlinkSync('raw_voice.mp3');

  const whooshTimes = new Array(4000, 11000, 18000, 24000, 31000, 38000, 44000, 50000);
  const popTimes = new Array(6800, 16500, 33800, 56800);
  const bonkTime = 42500;

  const filters = [
    "aevalsrc='0.055*sin(2*PI*330*t)*exp(-8*mod(t,0.5))+0.038*sin(2*PI*495*t)*exp(-10*mod(t+0.25,0.5))':d=60[bgm]"
  ];
  const labels = new Array('[vox]', '[bgm]');

  whooshTimes.forEach((ms, idx) => {
    const lbl = `w${idx}`;
    filters.push(`anoisesrc=d=0.22:c=pink:a=0.40,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.10:d=0.12,adelay=${ms}|${ms}[${lbl}]`);
    labels.push(`[${lbl}]`);
  });

  popTimes.forEach((ms, idx) => {
    const lbl = `p${idx}`;
    filters.push(`aevalsrc='0.55*sin(2*PI*(240+620*t)*t)*exp(-4*t)':d=0.55,adelay=${ms}|${ms}[${lbl}]`);
    labels.push(`[${lbl}]`);
  });

  filters.push(`aevalsrc='0.78*sin(2*PI*(115-65*t)*t)*exp(-6.5*t)':d=0.45,adelay=${bonkTime}|${bonkTime}[bonk]`);
  labels.push('[bonk]');

  filters.push('[0:a]volume=1.55,apad=whole_dur=60[vox]');
  filters.push(`${labels.join('')}amix=inputs=${labels.length}:duration=first:normalize=0[out]`);

  execSync(`ffmpeg -y -i voiceover.mp3 -filter_complex "${filters.join(';')}" -map "[out]" -t 60 -c:a libmp3lame -q:a 2 final_audio.mp3`, { stdio: 'inherit' });
  console.log('60s synced audio ready -> final_audio.mp3!');
})();
