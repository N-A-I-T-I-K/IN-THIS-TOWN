# Style rules (short form of the faceless-shorts "Tall Tale 3D" rules, adapted to In This Town)

## Story shape (40-60 s)
1. Open on the most surprising fact or the rule of the town (the hook), in the first 2 s.
2. Show the rule on a person: a lie, a visible consequence (the head grows). One picture per clause.
3. Escalate 2-3 times (each lie bigger than the last), short reaction beats between.
4. High-stakes moment, then a twist that flips the start (the hero lies too).
5. Last line = a one-line moral that echoes the opening ("never lie in this town").
True/real facts only when a video claims to be true; check sources.

## Script
- Write it the way a person talks to a friend, with connecting words ("So", "but", "which means"), not caption-style fragments. 90-130 words for 40-55 s.
- A line is a CUT: 1-3 lines per sentence, the picture changes every 1.5-3.5 s while the voice flows.
- Numbers written as spoken ("seven"). Read it aloud; if it sounds like captions, rewrite it.
- Land every visual beat (pop, bonk, ghost) on its WORD with `on: 'word'`, not a fixed offset.

## Shots
- Camera moves in every shot (push-in, pan, orbit, track); a punch-in or shake on the reveal word.
- Vary size: wide establishing -> mid -> close-up on faces. New shot every 1.5-3 s.
- Faces do the acting: change the mood on the beat (idle / talk / scared), talking only on the speaker's own lines.
- Keep the subject centred in the 9:16 frame; keep the caption zone (lower third) clear of faces.
- One consistent look: same lighting, same palette in every shot.

## Captions
- 1-2 words at a time, white heavy sans, thick black outline, pops in on the spoken word, exactly one yellow keyword per line, spelled right, readable on a phone.

## Sound
- Voice clear over music (music about -18 dB under it). Effects soft and short; whoosh on camera cuts; pop/boing on head growth, bonk/slam on impacts.
- Same background track every episode (bgm.mp3), loops and fades out at the end.

## QA: never ship a frame you haven't looked at
Run `node extras/sheet.js check` then `sheet 1 9` and read the whole sheet. For every frame ask:
- Does it make sense? (nothing appears before its cause; props follow whoever holds them)
- Does it match the narration at that moment?
- Is anything colliding or clipping (heads through roofs, characters through pillars, the caption over a face)?
- Captions: 1-2 words, one yellow word, on the word being said.
- Sound: voice clear, effects soft, no clipping.
Fix, re-render the sheet, re-check.
