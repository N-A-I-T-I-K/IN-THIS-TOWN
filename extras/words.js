// extras/words.js - word-level timing + word-synced caption chunks for timeline.json
// (ported from the faceless-shorts skill: estimate.py + captions.js, rewritten for Node, no Python/Whisper needed)
//
// Each line already has exact start/end from the TTS clip. This spreads the words inside it by length
// (letters + 2.5), with small pauses at commas / full stops, so a pop or SFX can land on a chosen WORD
// (about +-100 ms) instead of a fixed offset from the line start.
//
// Use as a module:  const W = require('./extras/words.js');
//   W.estimateWords(text, start, end) -> [{ w, s, e }]
//   W.wordStart(words, 'broccoli')    -> start time of the first word that begins with it (throws if missing)
//   W.addWordsAndCaps(timeline)       -> adds timeline.lines[i].words and timeline.caps (word-synced caption chunks)
// Or run it on its own:  node extras/words.js   (reads timeline.json, writes it back with words + caps)

const fs = require('fs');

const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9']+/g, '');
const sum = (a) => a.reduce((x, y) => x + y, 0);
const SHORT = /^(a|an|the|to|of|in|on|at|by|and|but|or|so|is|it|he|she|we|i|his|her|my|no|up|for|was|oh)$/i;

function estimateWords(text, start, end) {
  const toks = String(text).split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const weights = toks.map((w) => (w.replace(/[^A-Za-z0-9]/g, '').length || 1) + 2.5);
  const pauses = toks.map((w, i) => {
    if (i === toks.length - 1) return 0;
    if (/(\.\.\.|\u2026)$/.test(w)) return 0.3;
    if (/[,;:]$/.test(w)) return 0.14;
    if (/[.?!]$/.test(w)) return 0.28;
    return 0;
  });
  const total = Math.max(0.2, end - start);
  const pauseSum = Math.min(sum(pauses), total * 0.4);
  const k = sum(pauses) > 0 ? pauseSum / sum(pauses) : 0;
  const unit = (total - pauseSum) / sum(weights);
  let t = start;
  return toks.map((w, i) => {
    const d = weights[i] * unit;
    const out = { w, s: +t.toFixed(3), e: +(t + d * 0.92).toFixed(3) };
    t += d + pauses[i] * k;
    return out;
  });
}

function wordStart(words, prefix, which) {
  const n = norm(prefix);
  const hit = words.find((x) => norm(x.w).startsWith(n));
  if (!hit) throw new Error('word "' + prefix + '" not found in: ' + words.map((x) => x.w).join(' '));
  return hit[which || 's'];
}

// words that the caption html highlights (the yellow spans)
function highlightSet(html) {
  const set = new Set();
  const re = /<span[^>]*>(.*?)<\/span>/g;
  let m;
  while ((m = re.exec(html || ''))) m[1].split(/\s+/).forEach((w) => { if (norm(w)) set.add(norm(w)); });
  return set;
}

// 1-2 word chunks: a short word rides along with the next one ("a single", "the whole")
function chunkWords(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i], n = words[i + 1];
    const bare = w.w.replace(/[^A-Za-z']/g, '');
    if (n && SHORT.test(bare) && !/[,.!?;:]$/.test(w.w) && (w.w + n.w).length <= 11) { out.push([w, n]); i++; }
    else out.push([w]);
  }
  return out;
}

function addWordsAndCaps(tl) {
  const caps = [];
  tl.lines.forEach((ln, i) => {
    ln.words = estimateWords(ln.text, ln.start, ln.end);
    const hl = highlightSet(ln.html);
    chunkWords(ln.words).forEach((chunk) => {
      caps.push({ line: i, s: +(chunk[0].s - 0.03).toFixed(3), e: 0,
        words: chunk.map((x) => ({ w: x.w, hl: hl.has(norm(x.w)) })) });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = tl.lines[c.line].end;
    c.e = +(next ? (next.s - lineEnd > 0.6 && next.line !== c.line ? lineEnd + 0.25 : next.s) : tl.total).toFixed(3);
  });
  tl.caps = caps;
  return tl;
}

module.exports = { estimateWords, wordStart, highlightSet, chunkWords, addWordsAndCaps, norm };

if (require.main === module) {
  const file = process.argv[2] || 'timeline.json';
  const tl = JSON.parse(fs.readFileSync(file, 'utf8'));
  addWordsAndCaps(tl);
  fs.writeFileSync(file, JSON.stringify(tl, null, 2));
  console.log('words + ' + tl.caps.length + ' caption chunks written to ' + file);
}
