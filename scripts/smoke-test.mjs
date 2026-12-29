import assert from 'node:assert/strict';

const noop = () => {};
const globalEvents = new Map();
const canvasEvents = new Map();
const drawnSprites=[];
const patterns=[];
globalThis.Image=class{complete=true;naturalWidth=192;src='';};
const canvasContext = new Proxy({drawImage:img=>drawnSprites.push(img.src),createPattern:img=>{patterns.push(img.src);return {}; }}, { get: (obj, key) => obj[key] ?? noop, set: (obj, key, value) => (obj[key] = value, true) });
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

const game = await import('../js/game.js');
assert.equal(game.state, 'menu');
assert.equal(game.ents.length, 30, 'expected player plus 29 bots');

window.__lc.start();
assert.equal(game.state, 'play');
assert.equal(game.ents.length, 30);
assert.doesNotThrow(() => window.__lc.draw(), 'first gameplay frame must render after match start');
assert.equal(game.P.col,'#ff5a36','default cosmetic is the original character color');
assert.ok(drawnSprites.some(src=>src?.includes('pistol.png')),'equipped classic item sprite must actually render');
assert.ok(!drawnSprites.some(src=>src?.includes('explorer.png')),'generated character art is removed');
assert.ok(game.bushes.every(b=>!b.kind),'original bushes are restored');
for (let i = 0; i < 180; i++) {
  window.__lc.step(1 / 60);
  if (i % 30 === 0) assert.doesNotThrow(() => window.__lc.draw(), `gameplay frame ${i} must render`);
}
assert.ok(game.ents.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)));

// The initial live simulation above covers bot combat. Start a fresh isolated
// interaction scenario so bots cannot eliminate the test player mid-assertion.
window.__lc.start();
const chest = game.loot.find(item => item.type === 'chest' && !item.rare);
assert.ok(chest, 'standard chest should spawn');
game.P.x = chest.x; game.P.y = chest.y;
for(const e of game.ents.slice(1)){e.x=chest.x<2800?5400:200;e.y=chest.y<2800?5400:200;e.think=99;e.goal=null;e.target=null;}
globalEvents.get('keydown')({ code: 'KeyF', ctrlKey: false, metaKey: false, preventDefault: noop });
assert.equal(chest.opened, false, 'chest should require a short opening interaction');
for (let i = 0; i < 50; i++) window.__lc.step(1 / 60);
assert.ok(chest.opened, 'chest should open after the interaction completes');
assert.ok(game.loot.some(item => item.type === 'gun' && item.fromChest)||game.P.slots.filter(item=>item?.k).length>1, 'opening a chest should create weapon loot');

game.P.rel = 0; game.P.cd = 0;
globalEvents.get('keydown')({ code: 'Space', ctrlKey: false, metaKey: false, preventDefault: noop });
window.__lc.step(1 / 60);
assert.ok(game.P.cd > 0, 'Space should trigger the player firing cooldown');

for (let i = 0; i < 60; i++) window.__lc.step(1 / 60);
assert.equal(game.state, 'play');
console.log('Smoke test passed: boot, match start, bot simulation, chest interaction, and player firing.');


// Verify that a runtime rendering failure is surfaced and does not silently
// kill the animation-frame pump.
const { bootGame } = await import('../js/systems/lifecycle.js');
let scheduledFrame;
const oldRaf = globalThis.requestAnimationFrame;
globalThis.requestAnimationFrame = fn => { scheduledFrame = fn; };
const diagnostic = { title: { textContent: '' }, msg: { textContent: '' }, card: { style: { display: 'none' } }, go: { addEventListener: (name, fn) => { diagnostic.click = fn; } }, state: 'play', newGame: noop, update: noop, draw: () => { throw new Error('intentional-render-test'); } };
bootGame(diagnostic);
const failedFrame = scheduledFrame;
failedFrame(16);
assert.equal(diagnostic.title.textContent, 'Game runtime error');
assert.match(diagnostic.msg.textContent, /intentional-render-test/);
assert.equal(diagnostic.card.style.display, 'flex');
assert.equal(diagnostic.state, 'error');
assert.equal(typeof scheduledFrame, 'function', 'animation loop must continue scheduling after a render error');
globalThis.requestAnimationFrame = oldRaf;

// Restart must discard pending chest interactions from the previous match.
window.__lc.start();
const pending = game.loot.find(item => item.type === 'chest' && !item.rare);
assert.ok(pending);
game.P.x = pending.x; game.P.y = pending.y;
globalEvents.get('keydown')({ code: 'KeyF', ctrlKey: false, metaKey: false, preventDefault: noop });
window.__lc.start();
game.P.x = pending.x; game.P.y = pending.y;
for (let i = 0; i < 50; i++) window.__lc.step(1 / 60);
assert.equal(pending.opened, false, 'restart must discard previous chest interaction');
console.log('Match reset regression passed.');

// District choices must start within the selected area and away from walls.
const { DISTRICTS } = await import('../js/systems/match.js');
for(const d of DISTRICTS){
  window.__lc.start(d.id);
  assert.ok(Math.hypot(game.P.x-d.x*5600,game.P.y-d.y*5600)<=490.01, 'deployment in '+d.name);
  assert.equal(game.ents.length,30);
  assert.doesNotThrow(()=>window.__lc.draw());
}
window.__lc.start('random');
const bot=game.ents[1], botChest=game.loot.find(l=>l.type==='chest'&&!l.rare);
bot.x=botChest.x;bot.y=botChest.y;bot.think=99;bot.target=null;bot.goal={x:botChest.x,y:botChest.y,chest:botChest};
for(let i=0;i<20;i++)window.__lc.step(1/60);
assert.equal(botChest.opened,false,'bot cannot instantly open a chest');
for(let i=0;i<30;i++)window.__lc.step(1/60);
assert.equal(botChest.opened,true,'bot should finish interacting with a chest');
console.log('District deployment and bot chest interaction passed.');
window.__lc.start('crossing');
window.__lc.draw();
const mapButton=window.__lc.buttons.find(b=>b.id==='map');assert.ok(mapButton,'minimap must be tappable');mapButton.act();
assert.equal(window.__lc.s.mapOpen,true);assert.doesNotThrow(()=>window.__lc.draw());
assert.deepEqual(window.__lc.buttons.map(b=>b.id),['mapClose','mapPin'],'only map controls usable while map is open');
const pin=window.__lc.buttons.find(b=>b.id==='mapPin');
const mapTap={clientX:pin.x+pin.w*.75,clientY:pin.y+pin.h*.25,pointerType:'touch',pointerId:9,preventDefault:noop};
canvasEvents.get('pointerdown')(mapTap);
assert.ok(Math.abs(window.__lc.s.waypoint.x-4200)<.01);
assert.ok(Math.abs(window.__lc.s.waypoint.y-1400)<.01);
canvasEvents.get('pointerdown')(mapTap);
assert.equal(window.__lc.s.waypoint,null,'tapping existing waypoint clears it');
canvasEvents.get('pointerdown')(mapTap);
const beforeMapX=game.P.x,beforeMapY=game.P.y;
globalEvents.get('keydown')({code:'KeyW',ctrlKey:false,metaKey:false,preventDefault:noop});
window.__lc.step(1/60);
assert.equal(game.P.x,beforeMapX);assert.equal(game.P.y,beforeMapY);
window.__lc.buttons[0].act();assert.equal(window.__lc.s.mapOpen,false);
globalEvents.get('keydown')({code:'KeyM',ctrlKey:false,metaKey:false,preventDefault:noop});assert.equal(window.__lc.s.mapOpen,true);
globalEvents.get('keydown')({code:'Escape',ctrlKey:false,metaKey:false,preventDefault:noop});assert.equal(window.__lc.s.mapOpen,false);
assert.ok(window.__lc.s.waypoint,'waypoint persists after closing the map');
window.__lc.start();assert.equal(window.__lc.s.waypoint,null,'waypoints reset each match');
console.log('Minimap, waypoint placement/clearing, input guard and keyboard close passed.');


// Spectating follows living contestants, continues the match, and returns to results.
window.__lc.start();
// Force an ordinary storm elimination with a small zone.
game.zone.r=1;game.zone.x=0;game.zone.y=0;
game.P.hp=.001;
window.__lc.step(1/30);
assert.equal(game.state,'over');
window.__lc.beginSpectate();
assert.equal(game.state,'spectate');
const before=window.__lc.spectator;
window.__lc.cycleSpectator(1);
assert.notEqual(window.__lc.spectator,before);
const t=game.time;
window.__lc.step(1/30);
assert.ok(game.time>t);
assert.doesNotThrow(()=>window.__lc.draw());
window.__lc.showResults();
assert.equal(game.state,'over');
window.__lc.start();
assert.equal(game.state,'play');
console.log('Spectator lifecycle passed.');

window.__lc.start();
assert.equal(game.P.slots.length,5);
assert.ok(game.loot.filter(l=>l.type==='ammo_box').length===20);
const supplies=game.loot.filter(l=>['med','bandage','shield_small','shield_large','adrenaline','repair'].includes(l.type));
assert.ok(supplies.length<40,'consumables should be uncommon floor loot');
// Isolate reward accounting from nearby bots, which can legitimately collect
// chest drops before the player does. Keep the live simulation running.
const supplyTypes=['med','bandage','shield_small','shield_large','adrenaline','repair'];
const inventorySupplies=()=>game.P.slots.reduce((n,item)=>n+(supplyTypes.includes(item?.type)?item.count:0),0);
for(const rare of [false,true]){
  if(rare)window.__lc.start();
  const opened=game.loot.find(l=>l.type==='chest'&&l.rare===rare);
  assert.ok(opened,rare?'rare chest must spawn':'standard chest must spawn');
  game.P.x=opened.x;game.P.y=opened.y;
  for(const e of game.ents.slice(1)){
    e.x=opened.x<2800?5400:200;e.y=opened.y<2800?5400:200;
    e.think=99;e.goal=null;e.target=null;
  }
  const beforeAmmo=game.P.ammoReserve, beforeSupplies=inventorySupplies();
  window.__lc.openChest(opened);
  for(let i=0;i<50;i++)window.__lc.step(1/60);
  assert.ok(opened.opened);
  const ammoDrops=game.loot.filter(l=>l.type==='ammo_box'&&l.fromChest);
  const awardedAmmo=game.P.ammoReserve-beforeAmmo+ammoDrops.reduce((n,l)=>n+l.amount,0);
  assert.ok(awardedAmmo>=(rare?60:30)&&awardedAmmo<=(rare?96:56),'chest must award ammo within its reward range');
  const awardedSupplies=inventorySupplies()-beforeSupplies+game.loot.filter(l=>l.fromChest&&supplyTypes.includes(l.type)).reduce((n,l)=>n+(l.count??1),0);
  assert.ok(awardedSupplies>=(rare?2:1)&&awardedSupplies<=2,'chest must award its guaranteed consumables');
  // Drops may be just outside the automatic pickup radius; confirm that
  // collecting the remaining reward credits the player exactly once.
  for(const drop of ammoDrops)assert.ok(window.__lc.inventory.takeItem(game.P,drop,true),'chest ammo must be collectible');
  assert.equal(game.P.ammoReserve,beforeAmmo+awardedAmmo,'chest ammo must reach player reserve');
}
console.log('Chest supply and reserve integration passed.');

// A long but isolated match verifies timed shared caches and their reset.
window.__lc.start();
for(const e of game.ents.slice(1)){e.think=999;e.goal=null;e.target=null;}
function cacheStep(){
 for(const e of game.ents.slice(1)){e.x=game.zone.x;e.y=game.zone.y;}
 window.__lc.step(1/30);
}
while(game.time<34.9)cacheStep();
assert.equal(game.loot.filter(l=>l.resupply).length,0,'cache must not arrive early');
while(game.time<36)cacheStep();
const cache=game.loot.find(l=>l.resupply);
assert.ok(cache,'first timed cache should arrive');
assert.ok(Math.hypot(cache.x-game.zone.to.x,cache.y-game.zone.to.y)<game.zone.to.r,'cache must be inside next circle');
window.__lc.openChest(cache);
for(let i=0;i<30;i++)cacheStep();
assert.equal(cache.opened,false,'remote chest interaction must be rejected');
game.P.x=cache.x;game.P.y=cache.y;
const cacheAmmo=game.P.ammoReserve;
window.__lc.openChest(cache);
for(let i=0;i<27;i++)cacheStep();
assert.ok(cache.opened,'cache can be opened using the same chest interaction');
const cacheRewards=game.loot.filter(l=>l.fromChest&&l.type==='ammo_box');
for(const item of cacheRewards)if(Math.hypot(item.x-cache.x,item.y-cache.y)<=64)window.__lc.inventory.takeItem(game.P,item,true);
assert.ok(game.P.ammoReserve-cacheAmmo>=64,'shared cache supplies must be collectible');
game.P.x=game.zone.x;game.P.y=game.zone.y;
while(game.time<108)cacheStep();
assert.equal(game.loot.filter(l=>l.resupply).length,1,'second cache should arrive once');
assert.equal(window.__lc.s.nextResupply,null,'two scheduled caches per match');
window.__lc.start();
assert.equal(window.__lc.s.nextResupply,35);assert.ok(!game.loot.some(l=>l.resupply));
console.log('Timed resupply cache placement, interaction and match reset passed.');

window.__lc.start();
game.P.hp=40;
game.P.slots[2]={type:'bandage',count:2};
window.__lc.draw();
const hotSlot=window.__lc.buttons.find(b=>b.id==='s2');
assert.ok(hotSlot);hotSlot.act();assert.equal(game.P.cur,2);
hotSlot.act();assert.equal(game.P.slots[2].count,2,'selection must not use the item');
assert.equal(game.P.hp,40);
window.__lc.draw();const use=window.__lc.buttons.find(b=>b.id==='useItem');
assert.ok(use,'selected consumable has its own use action');
use.act();assert.equal(game.P.hp,60);assert.equal(game.P.slots[2].count,1);
assert.ok(!window.__lc.inventoryUI.open,'hotbar selection does not open inventory');
console.log('Hotbar tap-to-select and explicit consumable use passed.');
