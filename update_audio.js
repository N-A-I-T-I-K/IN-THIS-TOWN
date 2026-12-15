const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { execSync } = require('child_process');
const fs = require('fs');

(async () => {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-AndrewNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const scriptText =
    "In this town, every lie makes your head grow! " +
    "My friend said he wasn't scared of the haunted house. " +
    "Five seconds later, he couldn't even fit through the door!";

  const { audioStream } = tts.toStream(scriptText);
  const ws = fs.createWriteStream('raw_voice.mp3');
  audioStream.pipe(ws);
  await new Promise((r) => ws.on('finish', r));

  const pitch = Math.pow(2, 4.2 / 12).toFixed(4);
  const tempo = (1.32 / pitch).toFixed(4);
  execSync(`ffmpeg -y -i raw_voice.mp3 -af "asetrate=24000*${pitch},aresample=24000,atempo=${tempo}" voiceover.mp3`, { stdio: 'inherit' });
  fs.unlinkSync('raw_voice.mp3');

  // Clean soft marimba/pluck beat (NO wooo-woooo sine hum) + crisp whooshes, pop & bonk
  const filter = [
    "aevalsrc='0.06*sin(2*PI*330*t)*exp(-8*mod(t,0.5))+0.04*sin(2*PI*495*t)*exp(-10*mod(t+0.25,0.5))':d=9[bgm]",
    "anoisesrc=d=0.22:c=pink:a=0.45,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.10:d=0.12,adelay=1500|1500[w1]",
    "anoisesrc=d=0.22:c=pink:a=0.45,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.10:d=0.12,adelay=3200|3200[w2]",
    "anoisesrc=d=0.22:c=pink:a=0.45,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.10:d=0.12,adelay=5000|5000[w3]",
    "aevalsrc='0.55*sin(2*PI*(240+620*t)*t)*exp(-4*t)':d=0.55,adelay=3500|3500[pop]",
    "aevalsrc='0.75*sin(2*PI*(115-65*t)*t)*exp(-6.5*t)':d=0.45,adelay=6800|6800[bonk]",
    "[0:a]volume=1.55[vox]",
    "[vox][bgm][w1][w2][w3][pop][bonk]amix=inputs=7:duration=first:normalize=0[out]"
  ].join(';');

  execSync(`ffmpeg -y -i voiceover.mp3 -filter_complex "${filter}" -map "[out]" -c:a libmp3lame -q:a 2 final_audio.mp3`, { stdio: 'inherit' });
  console.log('Clean audio ready -> final_audio.mp3!');
})();
