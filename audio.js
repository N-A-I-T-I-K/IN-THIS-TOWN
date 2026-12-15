const { execSync } = require('child_process');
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
console.log('Audio mixed!');