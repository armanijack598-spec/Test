import assert from 'node:assert/strict';

const noop = () => {};
const globalEvents = new Map();
const canvasEvents = new Map();
const canvasContext = new Proxy({}, { get: (obj, key) => obj[key] ?? noop, set: (obj, key, value) => (obj[key] = value, true) });
const canvas = {
  clientWidth: 900, clientHeight: 700, width: 0, height: 0,
  getContext: () => canvasContext,
  addEventListener: (name, fn) => canvasEvents.set(name, fn),
  getBoundingClientRect: () => ({ left: 0, top: 0 }),
  setPointerCapture: noop
};
const elements = {
  c: canvas,
  card: { style: { display: '' } },
  title: { textContent: '' },
  msg: { textContent: '' },
  go: { textContent: '', addEventListener: (name, fn) => { elements.go[name] = fn; } }
};
globalThis.document = { getElementById: id => elements[id] };
globalThis.window = {};
globalThis.devicePixelRatio = 1;
globalThis.addEventListener = (name, fn) => globalEvents.set(name, fn);
globalThis.matchMedia = () => ({ matches: false });
globalThis.requestAnimationFrame = noop;
globalThis.performance = { now: () => 0 };
globalThis.setTimeout = noop;
let seed=1;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const game=await import('../js/game.js');
for(let i=1;i<=12;i++){
  seed=i;
  window.__lc.start();
  game.P.bot=true;
  let first=null;
  for(let t=0;t<3600&&game.state==='play';t++){
    window.__lc.step(1/30);
    if(first===null&&game.ents.some(e=>!e.hp))first=t/30;
  }
  const kills=game.ents.reduce((n,e)=>n+e.kills,0);
  const dead=game.ents.filter(e=>!e.hp).length;
  console.log(i,game.time.toFixed(1),first?.toFixed(1),dead,kills,dead-kills,game.ents.filter(e=>e.slots[e.cur]?.k==='pistol').length);
}
