#!/usr/bin/env python3
"""voice_clone.py - re-voice clips into the reference voice (OpenVoice V2 tone-colour converter, ONNX, CPU only).

  python voice_clone.py voice_ref.mp3 clip_0.mp3 clip_1.mp3 ...

Each clip is converted IN PLACE: same words, same timing, but spoken in the voice of voice_ref.mp3.
Needs: pip install numpy onnxruntime soundfile soxr   +  ffmpeg on PATH
Model files (int8 build, ~35 MB) go in ./vc_model/ : pipeline.py, converter.onnx, ref_encoder.onnx
(download commands are in NEXT_STEPS.md). Override the folder with VC_MODEL=path.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

MODEL_DIR = os.environ.get('VC_MODEL', 'vc_model')
sys.path.insert(0, MODEL_DIR)
import pipeline as P  # noqa: E402  (from the model folder)

SEED = int(os.environ.get('VC_SEED', '0'))
REF_CHUNK_S = 10          # the reference is embedded in 10 s pieces and averaged (like the official VAD split)
REF_MAX_CHUNKS = 12       # at most ~2 minutes of reference, keeps it fast


def run(cmd):
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode:
        raise RuntimeError('command failed: ' + ' '.join(cmd) + '\n' + r.stderr.decode(errors='ignore')[-600:])


def to_wav(src, dst):
    run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(P.SR), dst])


def read_mono(path):
    x, _ = sf.read(path, dtype='float32', always_2d=True)
    return x.mean(1).astype(np.float32)


def rms(x):
    return float(np.sqrt(np.mean(np.square(x)) + 1e-12))


def reference_embedding(vc, ref_path):
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'ref.wav')
        to_wav(ref_path, wav)
        x = read_mono(wav)
    n = REF_CHUNK_S * P.SR
    chunks = [x[i:i + n] for i in range(0, len(x), n)]
    good = [c for c in chunks if len(c) >= 3 * P.SR and rms(c) > 0.01]
    if not good:
        good = [x]                                   # very short or very quiet reference: use all of it
    good = good[:REF_MAX_CHUNKS]
    embs = [vc.embed(c) for c in good]
    print('reference voice: %d piece(s) averaged' % len(embs))
    return np.mean(np.stack(embs, axis=0), axis=0).astype(np.float32)


def convert_clip(vc, tgt_se, clip):
    with tempfile.TemporaryDirectory() as tmp:
        src_wav, out_wav = os.path.join(tmp, 'src.wav'), os.path.join(tmp, 'out.wav')
        to_wav(clip, src_wav)
        x = read_mono(src_wav)
        if len(x) < P.SR // 2:                       # under 0.5 s: leave as is
            return False
        spec = P.spectrogram(x)
        noise = np.random.default_rng(SEED).standard_normal((1, 192, spec.shape[2])).astype(np.float32)
        y = vc.s['converter'].run(None, {'spec': spec, 'noise': noise, 'src_se': vc.embed(x), 'tgt_se': tgt_se})[0]
        y = y[0, 0].astype(np.float32)
        y *= min(3.0, max(0.3, rms(x) / rms(y)))     # keep the original loudness
        peak = float(np.abs(y).max())
        if peak > 0.97:
            y *= 0.97 / peak
        sf.write(out_wav, y, P.SR)
        run(['ffmpeg', '-y', '-v', 'error', '-i', out_wav, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-q:a', '2', clip])
    return True


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    ref, clips = sys.argv[1], sys.argv[2:]
    if not os.path.exists(ref):
        sys.exit('reference voice not found: ' + ref)
    vc = P.OpenVoiceV2(MODEL_DIR, 'cpu', threads=os.cpu_count() or 4)
    tgt = reference_embedding(vc, ref)
    for i, c in enumerate(clips):
        ok = convert_clip(vc, tgt, c)
        print('cloned %d/%d %s%s' % (i + 1, len(clips), os.path.basename(c), '' if ok else ' (too short, skipped)'))
    print('voice clone done')


if __name__ == '__main__':
    main()