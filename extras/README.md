# extras/  (add-ons for the In This Town project)

Separate folder. Nothing here changes your existing files until you apply the 2 edits in "Hook it up" below.
Ported from the faceless-shorts skill (word timing, one-word captions, contact-sheet QA, sound effects), rewritten for Node. No Python, no models, no downloads.

| file | what it does |
|---|---|
| `words.js` | word-level timing inside each voice line, so pops / SFX land on a chosen WORD; builds word-synced caption chunks |
| `captions.js` | browser module: shows 1-2 words at a time, popping in as they are spoken, keyword in yellow |
| `sheet.js` | QA: `check` (errors + beat table), `sheet` (time-stamped contact sheet of the whole video), `frames` (exact full-size frames) |
| `sfx_extra.js` | 8 extra soft sound effects: boing, plop, ding, stamp, thud, slam, sparkle, tock |
| `RULES.md` | the style rules (story shape, script, shots, captions, QA) in short form, for whoever writes the next episode |

## Hook it up (give OpenCode this)
```
Work only in D:\roblox-videos. Small edits to update_audio.js, scene.js, scene.html only. Don't commit or push.

update_audio.js:
1. After the SFX table is defined add:
   const W = require('./extras/words.js');
   Object.assign(SFX, require('./extras/sfx_extra.js'));
2. In buildTimeline(), right after L.start and L.end are set for a line, add:
   L.words = W.estimateWords(L.text, L.start, L.end);
   and for each fx item f that has an "on" property (a word), set f.at = W.wordStart(L.words, f.on) - L.start + 0.03 BEFORE the fx events are pushed (move that code so it runs after the line words exist).
3. In LINES, replace the fixed "at" times with words: lie1 pop on 'broccoli'; brag pop on 'Roblox'; ghost boo on 'that'; lie3 pop on 'bug'; crash bonk on 'door'; lie4 pop on 'normal'. Keep who/scale as they are.
4. Right before timeline.json is written, call W.addWordsAndCaps(out) so it gets "words" per line and a top-level "caps" list.

scene.js:
5. Add at the top with the other imports: import { makeCaptions } from './extras/captions.js';
6. After the timeline is loaded: const drawCaps = (timeline.caps && timeline.caps.length) ? makeCaptions(subEl, timeline.caps) : null;
7. In window.renderAtTime, replace the two lines that set subEl.innerHTML from the active line with: if (drawCaps) drawCaps(t); else { ...the old two lines... }

scene.html:
8. In the #subtitle CSS change font-size from 46px to 64px (captions are now 1-2 words).

Then run: node update_audio.js   and show me the last 8 lines. Change nothing else.
```
Also add `review/` to .gitignore.

## QA before every GitHub render (about 1 minute)
```
node update_audio.js
node extras/sheet.js check
node extras/sheet.js sheet 1 9
```
`check` must end with CHECK OK. Send `review\all.jpg` to Claude: "review this like a director". For one moment at full size: `node extras/sheet.js frames "12.4,30"`.

## Extra sound effects
In LINES use them like any other effect, e.g. `fx: new Array({ type: 'boing', on: 'bug', who: 'friend' })`. Names: boing plop ding stamp thud slam sparkle tock. (whoosh, pop, bonk, boo are already in update_audio.js.)
