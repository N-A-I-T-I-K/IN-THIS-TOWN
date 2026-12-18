// extras/sfx_extra.js - extra soft sound effects as ffmpeg sources (ported from the skill's mix.py, rewritten as aevalsrc).
// Merge into update_audio.js after its own SFX table:   Object.assign(SFX, require('./extras/sfx_extra.js'));
// Then use the names in the script: fx: new Array({ type: 'boing', on: 'bug', who: 'friend' })
// Each entry is a source filter that makes a short mono clip; update_audio.js adds ",adelay=...:all=1[label]" after it.
module.exports = {
  // springy boing (rising pitch)
  boing: "aevalsrc='0.5*sin(2*PI*(200*t+140*t*t))*exp(-9*t)':d=0.45",
  // soft water-drop plop (falling pitch)
  plop: "aevalsrc='0.55*sin(2*PI*(700*t-1857*t*t))*exp(-30*t)':d=0.16",
  // bright bell ding
  ding: "aevalsrc='0.45*(sin(2*PI*1318*t)+0.35*sin(2*PI*2637*t)+0.12*sin(2*PI*3951*t))*exp(-2.9*t)':d=1.2",
  // rubber stamp thump
  stamp: "aevalsrc='0.8*sin(2*PI*95*t)*exp(-22*t)':d=0.2",
  // low thud (a body hitting something)
  thud: "aevalsrc='0.8*sin(2*PI*(70+40*exp(-30*t))*t)*exp(-14*t)':d=0.35",
  // big slam (heavier than bonk)
  slam: "aevalsrc='0.9*tanh(1.6*sin(2*PI*(60+60*exp(-25*t))*t)*exp(-12*t))':d=0.5",
  // magic sparkle: 6 rising notes
  sparkle: "aevalsrc='0.2*(between(t,0.00,0.40)*sin(2*PI*784*t)*exp(-6*t)+between(t,0.15,0.55)*sin(2*PI*880*(t-0.15))*exp(-6*(t-0.15))+between(t,0.30,0.70)*sin(2*PI*1047*(t-0.30))*exp(-6*(t-0.30))+between(t,0.45,0.85)*sin(2*PI*1175*(t-0.45))*exp(-6*(t-0.45))+between(t,0.60,1.00)*sin(2*PI*1319*(t-0.60))*exp(-6*(t-0.60))+between(t,0.75,1.15)*sin(2*PI*1568*(t-0.75))*exp(-6*(t-0.75)))':d=1.2",
  // quick tock tick
  tock: "aevalsrc='0.4*(sin(2*PI*420*t)+0.3*sin(2*PI*840*t))*exp(-45*t)':d=0.09"
};
