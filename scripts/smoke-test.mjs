import {islandContains,projectToIsland} from '../js/systems/island.js';
import {W,N,AMMO_TYPES,AMMO_IDS,GUNS,ammoTypeOf,VAULT_CHALLENGES,vaultRequirements,chestOpenSeconds} from '../js/config.js';
import assert from 'node:assert/strict';
import {MAP_BUDGET} from '../js/systems/match.js';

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
assert.equal(game.ents.length, N, 'expected 60 contestants');

window.__lc.start();
assert.equal(game.state, 'play');
assert.equal(game.ents.length, N);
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
for(const e of game.ents.slice(1)){Object.assign(e,projectToIsland(chest.x<W/2?W-200:200,chest.y<W/2?W-200:200,W,60));e.think=99;e.goal=null;e.target=null;}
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
  assert.ok(Math.hypot(game.P.x-d.x*W,game.P.y-d.y*W)<=490.01, 'deployment in '+d.name);
  assert.equal(game.ents.length,N);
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
const seaTap={clientX:pin.x+pin.w*.02,clientY:pin.y+pin.h*.02,pointerType:'touch',pointerId:10,preventDefault:noop};
canvasEvents.get('pointerdown')(seaTap);assert.equal(window.__lc.s.waypoint,null,'sea cannot be marked as a destination');
const mapTap={clientX:pin.x+pin.w*.75,clientY:pin.y+pin.h*.25,pointerType:'touch',pointerId:9,preventDefault:noop};
canvasEvents.get('pointerdown')(mapTap);
assert.ok(Math.abs(window.__lc.s.waypoint.x-W*.75)<.01);
assert.ok(Math.abs(window.__lc.s.waypoint.y-W*.25)<.01);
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
// Approach the shoreline at many angles; movement must never cross into water.
for(let i=0;i<12;i++){
 const a=i*Math.PI/6,p=projectToIsland(W/2+W*Math.cos(a),W/2+W*Math.sin(a),W,22);
 const e={...p,r:16};
 for(let j=0;j<25;j++)game.move(e,12*Math.cos(a),12*Math.sin(a));
 assert.ok(islandContains(e.x,e.y,W,e.r),'movement crossed coastline');
}
console.log('Shoreline collision passed at 12 approach angles.');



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
assert.equal(game.loot.filter(ammoTypeOf).length,MAP_BUDGET.ammoPerFamily*AMMO_IDS.length);
const supplies=game.loot.filter(l=>['med','bandage','shield_small','shield_large','adrenaline','repair'].includes(l.type));
assert.ok(supplies.length===MAP_BUDGET.supplies,'consumables should be uncommon floor loot');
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
    Object.assign(e,projectToIsland(opened.x<W/2?W-200:200,opened.y<W/2?W-200:200,W,60));
    e.think=99;e.goal=null;e.target=null;
  }
  const beforeAmmo={...game.P.ammoReserve}, beforeSupplies=inventorySupplies();
  window.__lc.openChest(opened);
  for(let i=0;i<50;i++)window.__lc.step(1/60);
  assert.ok(opened.opened);
  const ammoDrops=game.loot.filter(l=>ammoTypeOf(l)&&l.fromChest);
  const guns=game.loot.filter(l=>l.type==='gun'&&l.fromChest);
  assert.ok(guns.length>0,'weapons must not be picked up automatically by default');
  assert.ok(guns.every(l=>!GUNS[l.gun.k].exotic),'standard and rare chests never award exotics');
  const types=new Set(guns.map(l=>GUNS[l.gun.k].ammoType));
  const awarded={};
  for(const id of AMMO_IDS){
    const n=game.P.ammoReserve[id]-beforeAmmo[id]+ammoDrops.filter(l=>ammoTypeOf(l)===id).reduce((n,l)=>n+l.amount,0);
    awarded[id]=n;
    if(types.has(id))assert.ok(n>=Math.round(AMMO_TYPES[id].min*(rare?1.5:1))&&n<=Math.round(AMMO_TYPES[id].max*(rare?1.5:1)),'chest must award compatible ammo');
    else assert.equal(n,0,'chest must not award unrelated ammo');
  }
  const awardedSupplies=inventorySupplies()-beforeSupplies+game.loot.filter(l=>l.fromChest&&supplyTypes.includes(l.type)).reduce((n,l)=>n+(l.count??1),0);
  assert.ok(awardedSupplies>=(rare?2:1)&&awardedSupplies<=2,'chest must award its guaranteed consumables');
  // Drops may be just outside the automatic pickup radius; confirm that
  // collecting the remaining reward credits the player exactly once.
  for(const drop of ammoDrops)assert.ok(window.__lc.inventory.takeItem(game.P,drop,true),'chest ammo must be collectible');
  for(const id of AMMO_IDS)assert.equal(game.P.ammoReserve[id],beforeAmmo[id]+awarded[id],'chest ammo must reach matching reserve');
}
console.log('Chest supply and reserve integration passed.');

// Every exotic has its own single-use terminal with contestant-specific requirements.
window.__lc.start('works');
const vaults=game.loot.filter(l=>l.vault);
assert.equal(vaults.length,VAULT_CHALLENGES.length);assert.equal(new Set(vaults.map(l=>l.challenge.weapon)).size,VAULT_CHALLENGES.length);
assert.deepEqual(vaults.map(l=>l.challenge.weapon).sort(),VAULT_CHALLENGES.map(l=>l.weapon).sort());
assert.ok(vaults.every(l=>GUNS[l.challenge.weapon].exotic));
const frost=vaults.find(l=>l.poi==='works');
for(const e of game.ents.slice(1)){Object.assign(e,projectToIsland(W-200,W-200,W,60));e.think=999;e.goal=null;e.target=null;}
game.P.x=frost.x;game.P.y=frost.y;
window.__lc.openChest(frost);for(let i=0;i<50;i++)window.__lc.step(1/60);
assert.equal(frost.opened,false,'locked vault rejects interaction');
const localChests=game.loot.filter(l=>l.type==='chest'&&l.poi==='works'&&!l.rare).slice(0,frost.challenge.chests);
for(const local of localChests){
  game.P.x=local.x;game.P.y=local.y;window.__lc.openChest(local);
  for(let i=0;i<50;i++)window.__lc.step(1/60);
  assert.ok(local.opened);
}
const remoteChest=game.loot.find(l=>l.type==='chest'&&l.poi!=='works'&&l.poi&&!l.rare);
game.P.x=remoteChest.x;game.P.y=remoteChest.y;window.__lc.openChest(remoteChest);
for(let i=0;i<50;i++)window.__lc.step(1/60);
assert.ok(remoteChest.opened);
game.P.x=frost.x;game.P.y=frost.y;game.P.armor=100;
game.zone.t=999; // isolate the long objective from a randomly selected storm
window.__lc.openChest(frost);for(let i=0;i<50;i++)window.__lc.step(1/60);
assert.equal(frost.opened,false,'chests and shield alone do not satisfy the time requirement');
while(game.time<frost.challenge.time+.2)window.__lc.step(1/30);
assert.ok(game.P.poiTime.works>=frost.challenge.dwell);
game.P.armor=frost.challenge.shield-1;
window.__lc.openChest(frost);for(let i=0;i<50;i++)window.__lc.step(1/60);
assert.equal(frost.opened,false,'shield remains a live requirement');
game.P.armor=100;window.__lc.openChest(frost);
for(let i=0;i<50;i++)window.__lc.step(1/60);
assert.equal(frost.opened,false,'vault cannot use ordinary .72s chest channel');
assert.equal(game.P.vaultChannel,true);
// A hit interrupts the channel even if the armor requirement remains met.
game.shots.push({x:game.P.x,y:game.P.y,vx:0,vy:0,life:1,dmg:1,own:game.ents[1]});
window.__lc.step(1/60);window.__lc.step(1/60);
assert.equal(game.P.vaultChannel,false);assert.equal(frost.opened,false);
game.P.armor=100;window.__lc.openChest(frost);
for(let i=0;i<Math.ceil(chestOpenSeconds(frost)*60)+2;i++)window.__lc.step(1/60);
assert.ok(frost.opened);
assert.equal(game.P.vaultChannel,false);
const exotic=game.loot.find(l=>l.type==='gun'&&l.gun.k==='frostbite');
assert.ok(exotic&&window.__lc.inventory.takeItem(game.P,exotic,true),'vault unlock grants its unique manual pickup');
assert.ok(!game.loot.includes(frost),'vault consumed once');
// Credit actual damage rather than displayed overkill; both contestants must
// be in the same location for a local-combat objective.
const localOpponent=game.ents[1];localOpponent.x=frost.x;localOpponent.y=frost.y;localOpponent.hp=10;localOpponent.armor=0;
const prevLocalDamage=game.P.poiDamage?.works||0,prevLocalKills=game.P.poiKills?.works||0;
game.shots.push({x:frost.x,y:frost.y,vx:0,vy:0,life:1,dmg:200,own:game.P});
window.__lc.step(1/60);
assert.equal(game.P.poiDamage.works,prevLocalDamage+10,'local damage credit caps at actual damage');
assert.equal(game.P.poiKills.works,prevLocalKills+1,'local elimination credit');

window.__lc.start();assert.equal(game.loot.filter(l=>l.vault).length,VAULT_CHALLENGES.length);
assert.ok(!game.P.poiChests,'POI challenge progress resets');
const baselineScale=game.scale;game.P.slots[1]={k:'sniper_rare',ammo:5};
window.__lc.selectSlot(1);for(let i=0;i<70;i++)window.__lc.draw();
assert.ok(Math.abs(game.zoom-baselineScale*.72)<.015,'all sniper rarities zoom out on equip');
window.__lc.selectSlot(0);for(let i=0;i<70;i++)window.__lc.draw();
assert.ok(Math.abs(game.zoom-baselineScale)<.015,'switching restores normal zoom');
console.log('POI exotic conditions, one-time reward, reset and scoped zoom passed.');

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
const cacheAmmo={...game.P.ammoReserve};
window.__lc.openChest(cache);
for(let i=0;i<27;i++)cacheStep();
assert.ok(cache.opened,'cache can be opened using the same chest interaction');
const cacheRewards=game.loot.filter(l=>l.fromChest&&ammoTypeOf(l));
for(const item of cacheRewards)if(Math.hypot(item.x-cache.x,item.y-cache.y)<=64)window.__lc.inventory.takeItem(game.P,item,true);
assert.equal(AMMO_IDS.filter(id=>game.P.ammoReserve[id]>cacheAmmo[id]).length,3,'cache must award three distinct ammo types');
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

// Practice matches use the same simulation but never change career totals.
elements['practice-mode']={checked:true};
const matchesBefore=window.__lc.profile.data.matches,xpBefore=window.__lc.profile.data.xp;
window.__lc.start();
game.zone.r=1;game.zone.x=0;game.zone.y=0;game.P.hp=.001;
window.__lc.step(1/30);
assert.equal(game.state,'over');
assert.equal(window.__lc.profile.data.matches,matchesBefore);
assert.equal(window.__lc.profile.data.xp,xpBefore);
elements['practice-mode'].checked=false;
window.__lc.start();
game.zone.r=1;game.zone.x=0;game.zone.y=0;game.P.hp=.001;
window.__lc.step(1/30);
assert.equal(window.__lc.profile.data.matches,matchesBefore+1);
console.log('Practice mode progression isolation passed.');

// Landscape HUD: test rendered rectangles plus the pointer hit padding, not
// just the visible circles. Exercise the actual tap handlers after rotation.
window.__lc.start();
const layoutChest=game.loot.find(l=>l.type==='chest'&&!l.rare);
game.P.x=layoutChest.x;game.P.y=layoutChest.y;
const overlaps=(a,b)=>a.x-8<b.x+b.w+8&&a.x+a.w+8>b.x-8&&a.y-6<b.y+b.h+6&&a.y+a.h+6>b.y-6;
const tapButton=b=>canvasEvents.get('pointerdown')({clientX:b.x+b.w/2,clientY:b.y+b.h/2,pointerType:'touch',pointerId:10,preventDefault:noop});
for(const [width,height] of [[640,240],[568,280],[568,320],[640,360],[844,390],[915,412],[800,430],[960,480],[900,700],[390,844]]){
  canvas.clientWidth=width;canvas.clientHeight=height;
  globalEvents.get('resize')();
  window.__lc.draw();
  const buttons=window.__lc.buttons, map=buttons.find(b=>b.id==='map'),rel=buttons.find(b=>b.id==='rel');
  assert.ok(map&&rel,'map and reload must be visible at '+width+'x'+height);
  for(const b of buttons){
    if(b===map||b===rel)continue;
    assert.ok(!overlaps(rel,b),'reload touch region overlaps '+b.id+' at '+width+'x'+height);
    if(width>height)assert.ok(!overlaps(map,b),'map touch region overlaps '+b.id+' at '+width+'x'+height);
  }
  assert.ok(!overlaps(map,rel),'reload touch region overlaps minimap at '+width+'x'+height);
  game.P.slots[0].ammo=1;game.P.rel=0;game.P.heal=0;
  tapButton(rel);assert.ok(game.P.rel>0,'reload tap must reload at '+width+'x'+height);
  assert.equal(window.__lc.s.mapOpen,false,'reload tap cannot open map');
  tapButton(map);assert.equal(window.__lc.s.mapOpen,true,'map tap must open independently');
  window.__lc.draw();
  tapButton(window.__lc.buttons.find(b=>b.id==='mapClose'));
  assert.equal(window.__lc.s.mapOpen,false);
}
console.log('HUD rotation and independent map/reload touch targets passed at 10 screen sizes.');


// Each exotic has distinct, independently enforced requirements.
for(const r of VAULT_CHALLENGES){
  const participant={poiChests:{[r.poi]:r.chests,other:r.foreign},poiTime:{[r.poi]:r.dwell},armor:r.shield,kills:r.kills,poiKills:{[r.poi]:r.localKills},poiDamage:{[r.poi]:r.localDamage},ammoReserve:r.ammo?{[r.ammo.id]:r.ammo.amount}:{}};
  assert.ok(vaultRequirements(r,participant,r.time).every(c=>c.done),r.weapon+' should unlock at exact goal');
  assert.ok(vaultRequirements(r,participant,r.time-1).some(c=>!c.done),r.weapon+' cannot unlock before time gate');
  const missing={...participant,poiChests:{[r.poi]:r.chests-1,other:r.foreign}};
  assert.ok(vaultRequirements(r,missing,r.time).some(c=>!c.done),r.weapon+' requires local chests');
  for(const [field,goal] of [['armor',r.shield],['kills',r.kills],['poiKills',r.localKills],['poiDamage',r.localDamage],['ammoReserve',r.ammo?.amount]]){
    if(!goal)continue;
    const value=field==='ammoReserve'?{[r.ammo.id]:goal-1}:field.startsWith('poi')?{[r.poi]:goal-1}:goal-1;
    assert.ok(vaultRequirements(r,{...participant,[field]:value},r.time).some(c=>!c.done),r.weapon+' requires '+field);
  }
}
console.log('All nine exotic vault conditions passed at boundary values.');

// Mode integration: distinct team counts, AI teammates, victory after team
// elimination, altered storm cadence and boss loadout.
const {MODES,remainingTeams,allied}=await import('../js/systems/modes.js');
for(const [id,mode] of Object.entries(MODES)){
  window.__lc.start('crossing',id);
  assert.equal(game.ents.length,mode.count);
  assert.equal(remainingTeams(game.ents).size,mode.boss?2:mode.count/mode.size);
  assert.equal(game.ents.filter(e=>allied(e,game.P)).length,mode.boss?0:mode.size-1);
  assert.equal(game.P.hp,mode.boss?600:100);
  if(mode.boss)assert.ok(game.ents.slice(1).every(e=>Math.hypot(e.x-game.P.x,e.y-game.P.y)<=2300),'boss hunters deploy in local region');
  assert.equal(game.zone.t,mode.steady?10:mode.blitz?35:90);
  assert.doesNotThrow(()=>window.__lc.draw());
  for(let i=0;i<20;i++)window.__lc.step(1/60);
  assert.equal(game.state,'play');
}
window.__lc.start('random','duo');
const teammate=game.ents.find(e=>allied(e,game.P));
for(const e of game.ents){e.think=999;e.goal=null;e.target=null;}
teammate.x=game.P.x;teammate.y=game.P.y;
game.shots.push({x:teammate.x,y:teammate.y,vx:0,vy:0,life:1,dmg:200,own:game.P});
window.__lc.step(1/60);assert.equal(teammate.hp,100,'teammates are immune to allied shots');
game.P.hp=0;window.__lc.step(1/60);
assert.equal(game.state,'play','player must not lose while teammate lives');window.__lc.draw();
for(const e of game.ents)if(e.team!==teammate.team)e.hp=0;
window.__lc.step(1/60);assert.equal(game.state,'over');assert.equal(elements.title.textContent,'You won!');
window.__lc.start('random','solo');assert.equal(game.P.maxHp,undefined,'mode stats reset');
console.log('Seven mode starts, team immunity, team victory and reset passed.');

// Static map backing should allocate once, not regenerate for every HUD frame.
let mapTiles=0;
document.createElement=tag=>{assert.equal(tag,'canvas');mapTiles++;return {getContext:()=>canvasContext};};
window.__lc.draw();const tileCount=mapTiles;assert.ok(tileCount>0);
window.__lc.draw();assert.equal(mapTiles,tileCount,'minimap background cached between frames');
console.log('Expanded minimap background caching passed.');
