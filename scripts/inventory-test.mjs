import assert from 'node:assert/strict';
import {GUNS,AMMO_TYPES} from '../js/config.js';
import {createInventorySystem,makeLoadout,selectSlot,rearrange,useSlot,dropSlot,dropAmmo,addAmmo,activeGun,finishHeal} from '../js/systems/inventory.js';
import {createCombatSystem} from '../js/systems/combat.js';
import {createSimulationSystem} from '../js/systems/simulation.js';
const noop=()=>{},p={x:0,y:0,r:16,hp:35,armor:0,cd:0,rel:0,heal:0,a:0,seen:0,...makeLoadout({k:'pistol',ammo:1},true)};
const loot=[];
const inventory=createInventorySystem({loot,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)});
function pick(item,manual=false){loot.push({x:0,y:0,...item});return inventory.takeItem(p,loot.at(-1),manual);}
assert.equal(p.slots.length,5);
assert.ok(pick({type:'bandage',count:2}));assert.ok(pick({type:'shield_small'}));assert.ok(pick({type:'gun',gun:{k:'frostbite',ammo:3}}));
assert.equal(p.slots.filter(Boolean).length,5);
assert.equal(pick({type:'shield_large'}),false,'five occupied slots must prevent automatic pickup');
assert.ok(pick({type:'bandage',count:1}),'same-type stacks can be combined');
assert.equal(p.slots[2].count,3);
assert.ok(selectSlot(p,4));const selected=activeGun(p);
assert.ok(rearrange(p,4,0));assert.equal(p.cur,0);assert.strictEqual(activeGun(p),selected);
assert.equal(pick({type:'ammo_box',amount:20}),true);assert.equal(p.ammoReserve.light,56);assert.equal(p.slots.filter(Boolean).length,5);
assert.ok(useSlot(p,3));assert.equal(p.armor,25);assert.equal(p.slots[3],null);
assert.ok(useSlot(p,1));assert.equal(p.hp,35,'medkit has delayed completion');assert.ok(rearrange(p,1,3));assert.ok(finishHeal(p));assert.equal(p.hp,90);
const item=p.slots[2];assert.ok(dropSlot(p,2,loot));assert.equal(p.slots[2],null);assert.equal(loot.at(-1).count,item.count);
assert.equal(inventory.takeItem(p,loot.at(-1)),false,'a dropped item cannot be immediately auto-picked by its owner');
assert.ok(inventory.takeItem(p,loot.at(-1),true),'manual pickup can reclaim a dropped item');
const returning={x:0,y:0,...makeLoadout({k:'pistol',ammo:4},true)};
const returnLoot=[],returnInventory=createInventorySystem({loot:returnLoot,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)});
assert.ok(dropSlot(returning,1,returnLoot));
const dropped=returnLoot.at(-1);
returning.pickupClock=dropped.ignoreUntil+.1;
assert.equal(returnInventory.autoTake(returning),false,'waiting without leaving must not undo a drop');
returning.x=80;returnInventory.autoTake(returning);
returning.x=0;assert.ok(returnInventory.autoTake(returning),'returning after leaving should allow automatic pickup');
assert.ok(!returnLoot.includes(dropped));

const ctx={P:p,GUNS,ents:[p],time:0,state:'play',shots:[],fx:[],loot:[],feed:[],zone:{x:0,y:0,r:99999},updateZone:noop,autoTake:noop,nearbyChest:noop,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd:(a,b)=>(a+b)/2,updatePlayer:noop,updateBot:noop,hitsWall:()=>false,end:noop};
Object.assign(ctx,createCombatSystem(ctx));
const sim=createSimulationSystem(ctx);
p.ammoReserve.energy=4;selected.ammo=1;ctx.reload(p);
while(p.rel>0)sim.update(.05);
assert.equal(selected.ammo,5,'reload only transfers available reserve');assert.equal(p.ammoReserve.energy,0);
selected.ammo=0;ctx.reload(p);ctx.fire(p);assert.equal(p.rel,0);assert.equal(ctx.shots.length,0,'empty reserve and magazine cannot fire');
p.ammoReserve.energy=2;ctx.reload(p);assert(p.rel>0);assert.ok(selectSlot(p,4));assert.equal(p.rel,0);assert.equal(p.ammoReserve.energy,2,'switching cancels reload without losing reserve');
p.ammoReserve.light=AMMO_TYPES.light.cap-2;assert.equal(addAmmo(p,20,'light'),2);assert.equal(p.ammoReserve.light,AMMO_TYPES.light.cap);
assert.equal(p.ammoReserve.energy,2,'other families remain unchanged');
const packLoot=[];assert.ok(dropAmmo(p,'light',packLoot));assert.equal(packLoot[0].type,'ammo_light');assert.equal(packLoot[0].amount,40);assert.equal(p.ammoReserve.light,AMMO_TYPES.light.cap-40);assert.equal(p.ammoReserve.energy,2);
const testPlayer={x:0,y:0,...makeLoadout({k:'pistol',ammo:1})},testLoot=[{x:0,y:0,type:'gun',gun:{k:'sniper_rare',ammo:5}}];
let enabled=false;const pickup=createInventorySystem({loot:testLoot,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),autoPickupWeapons:()=>enabled});
assert.equal(pickup.autoTake(testPlayer),false,'automatic weapon pickup is opt-in');
enabled=true;assert.ok(pickup.autoTake(testPlayer));
assert.equal(testPlayer.slots[1].k,'sniper_rare');
const vaultBot={bot:true,x:0,y:0,...makeLoadout({k:'pistol',ammo:12})};
vaultBot.slots[1]={k:'rifle',ammo:24};
const rareLoot=[{x:0,y:0,type:'gun',gun:{k:'frostbite',ammo:12}}];
assert.ok(createInventorySystem({loot:rareLoot,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)}).autoTake(vaultBot),'bots can collect a vault reward even with two ordinary weapons');
assert.ok(vaultBot.slots.some(s=>s?.k==='frostbite'));

testPlayer.ammoReserve.precision=0;testPlayer.ammoReserve.light=100;selectSlot(testPlayer,1);
ctx.reload(testPlayer);assert.equal(testPlayer.rel||0,0,'light ammo cannot reload a precision item');
// The AI cannot issue a direct shot at a human player before it is visible.
const {createBotSystem}=await import('../js/systems/bots.js');
const human={x:0,y:0,hp:100,r:16,armor:0,...makeLoadout({k:'pistol',ammo:5})};
const rival={x:400,y:0,hp:100,r:16,armor:0,bot:true,think:99,target:human,a:Math.PI,skill:1,cd:0,rel:0,kills:0,strafe:1,...makeLoadout({k:'rifle',ammo:5})};
let visible=false,fired=0;
const ai=createBotSystem({GUNS,P:human,time:0,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),visibleToPlayer:()=>visible,fire:()=>fired++,move:()=>false,reload:noop,startHeal:noop});
ai.updateBot(rival,1/60);assert.equal(fired,0,'off-screen AI must not fire at the player');
visible=true;ai.updateBot(rival,1/60);assert.equal(fired,1,'visible AI may fire');
// Even stray shots created off screen cannot damage the human player.
const projectileCtx={P:human,GUNS,ents:[human,rival],time:0,state:'play',shots:[],fx:[],loot:[],feed:[],zone:{x:0,y:0,r:99999},updateZone:noop,autoTake:noop,nearbyChest:noop,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd:(a,b)=>(a+b)/2,updatePlayer:noop,updateBot:noop,hitsWall:()=>false,end:noop,visibleToPlayer:()=>false};
Object.assign(projectileCtx,createCombatSystem(projectileCtx));const projectileSim=createSimulationSystem(projectileCtx);
rival.x=30;rival.a=Math.PI;projectileCtx.fire(rival);
for(let i=0;i<4;i++)projectileSim.update(1/60);
assert.equal(human.hp,100,'projectile launched off-screen must not damage human player');
rival.cd=0;projectileCtx.visibleToPlayer=()=>true;projectileCtx.fire(rival);
for(let i=0;i<4;i++)projectileSim.update(1/60);
assert.ok(human.hp<100,'visible projectile can affect player');
console.log('AI screen visibility passed: direct fire and off-screen projectile guard.');
console.log('Inventory regression passed: capacity, stacks, selection, reorder, drop, consumption, finite reloads, zero ammo, reserve cap.');

// Test the actual DOM controller with a small DOM stand-in: inspect, touch swap,
// drag reorder, equip/use/drop, and reserve display without a browser binary.
const {createInventoryUI}=await import('../js/systems/inventory-ui.js');
class Element {
  constructor(){this.children=[];this.listeners={};this.classList={toggle:noop,add:noop,remove:noop};this.style={setProperty:noop};this.hidden=false;}
  appendChild(el){el.index=this.children.length;this.children.push(el);return el;}
  getBoundingClientRect(){return {left:(this.index||0)*60,top:0,right:(this.index||0)*60+56,bottom:56};}
  setPointerCapture(){} releasePointerCapture(){}
  replaceChildren(){this.children=[];}
  addEventListener(name,fn){this.listeners[name]=fn;}
  setAttribute(name,value){this[name]=value;}
  click(){this.listeners.click?.();}
}
const ids=['inventory-panel','inventory-toggle','inventory-slots','inventory-details','inventory-ammo','inventory-move','inventory-equip','inventory-use','inventory-drop','inventory-close','inventory-hint'];
const dom=Object.fromEntries(ids.map(id=>[id,new Element()]));
globalThis.document={getElementById:id=>dom[id],createElement:()=>new Element()};
const player={hp:25,armor:0,...makeLoadout({k:'frostbite',ammo:4},true)};
let state='play',clears=0;
const panel=createInventoryUI({P:player,get state(){return state;},select:i=>selectSlot(player,i),swap:(i,j)=>rearrange(player,i,j),use:i=>useSlot(player,i),drop:i=>dropSlot(player,i,[]),clearInput:()=>clears++});
panel.show(0);assert.equal(dom['inventory-slots'].children.length,5);assert.equal(dom['inventory-ammo'].children.length,7);assert.ok(dom['inventory-ammo'].children.some(n=>n.textContent.includes('Energy 36 / 160')));
const allText=el=>[el.textContent||'',...el.children.map(allText)].join(' ');
assert.match(allText(dom['inventory-details']),/Frost effect/);
dom['inventory-move'].click();dom['inventory-slots'].children[3].click();
assert.equal(player.slots[3].k,'frostbite');assert.equal(player.cur,3);
dom['inventory-slots'].children[1].click();assert.match(allText(dom['inventory-details']),/Medkit/);
dom['inventory-use'].click();assert.ok(player.heal>0);
dom['inventory-drop'].click();assert.equal(player.slots[1],null);assert.equal(player.heal,0);
const cell=dom['inventory-slots'].children[3];
const touch=(x,id=7)=>({pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:20,preventDefault:noop});
cell.listeners.pointerdown(touch(190));cell.listeners.pointermove(touch(250));cell.listeners.pointerup(touch(250));
assert.equal(player.slots[4].k,'frostbite');assert.equal(player.cur,4);
const last=dom['inventory-slots'].children[4];last.listeners.pointerdown(touch(250,8));last.listeners.pointermove(touch(130,8));last.listeners.pointercancel(touch(130,8));assert.equal(player.slots[4].k,'frostbite','cancelled drag leaves inventory unchanged');
state='over';panel.update();assert.equal(panel.open,false);assert.ok(clears>0);
console.log('Inventory UI controller passed: inspection, touch swap, drag/drop, use, drop, reserve display and match-end closure.');
