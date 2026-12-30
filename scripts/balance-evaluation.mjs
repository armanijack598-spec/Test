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
const {GUNS}=await import('../js/config.js');
const {remainingTeams,MODES}=await import('../js/systems/modes.js');
const mode=process.env.GAME_MODE||'solo';assert.ok(MODES[mode],'unknown mode');
const results=[];
const matchCount=Math.max(1,Math.min(1000,Number(process.env.MATCH_COUNT)||100));
for(let i=1;i<=matchCount;i++){
 seed=i; window.__lc.startEvaluation(mode);
 const checkpoints=[];
 const sample=()=>{const alive=game.ents.filter(e=>e.hp>0);return {seconds:Math.round(game.time),alive:alive.length,upgraded:alive.filter(e=>e.slots.some(s=>s?.k&&s.k!=='pistol')).length,exoticHolders:alive.filter(e=>e.slots.some(s=>s?.k&&GUNS[s.k].exotic)).length,emptyAmmo:alive.filter(e=>e.slots.some(s=>s?.k)&&!e.slots.some(s=>s?.k&&(s.ammo>0||e.ammoReserve[GUNS[s.k].ammoType]>0))).length,averageArmor:alive.reduce((n,e)=>n+e.armor,0)/Math.max(1,alive.length)};};
 for(let t=0;t<30000&&remainingTeams(game.ents).size>1;t++){
  window.__lc.step(1/30);
  if(checkpoints.length<3&&game.time>=(checkpoints.length+1)*30)checkpoints.push(sample());
  assert.ok(game.ents.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)), 'invalid position');
 }
 const row={mode,seed:i,seconds:game.time,completed:remainingTeams(game.ents).size<=1,checkpoints,resupply:window.__lc.s.resupply,vaults:window.__lc.s.vaults};
 results.push(row); console.log(JSON.stringify(row));
}
console.log(JSON.stringify({matches:results.length,completed:results.filter(r=>r.completed).length,averageSeconds:results.reduce((s,r)=>s+r.seconds,0)/results.length,resupplySpawned:results.reduce((s,r)=>s+r.resupply.spawned,0),resupplyOpened:results.reduce((s,r)=>s+r.resupply.opened,0),vaultsOpened:results.reduce((s,r)=>s+r.vaults.opened,0)}));

assert.ok(results.every(r=>r.completed),"One or more seeded matches failed to finish");
