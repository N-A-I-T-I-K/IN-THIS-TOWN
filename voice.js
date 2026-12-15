const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-AndrewNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const scriptText =
    "In this town, every lie grows your head. " +
    "My friend said he wasn't scared of the haunted house. " +
    "Five seconds later, he was stuck in the door!";

  const rawPath = path.join(__dirname, 'raw_voice.mp3');
  const finalPath = path.join(__dirname, 'voiceover.mp3');

  const { audioStream } = tts.toStream(scriptText);
  const writeStream = fs.createWriteStream(rawPath);
  audioStream.pipe(writeStream);
  await new Promise((resolve) => writeStream.on('finish', resolve));

  // Crisp, natural-pitched energetic pacing (matches both reference videos)
  execSync(`ffmpeg -y -i "${rawPath}" -af "atempo=1.12" "${finalPath}"`, { stdio: 'inherit' });
  fs.unlinkSync(rawPath);
  console.log('Updated voiceover.mp3!');
})();
