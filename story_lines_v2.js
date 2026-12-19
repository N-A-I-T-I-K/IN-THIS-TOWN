// ===== STORY v2: 21 lines (was 12). New lines are marked NEW. Paste this block in place of the old LINES block. =====
// who: hero | friend   cut: camera cut (whoosh)   hold: extra pause after the line (visual punch)
// fx "on" = the word the effect lands on (used when extras/words.js is hooked up); "at" = fallback seconds after the line starts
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