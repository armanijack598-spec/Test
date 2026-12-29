import assert from 'node:assert/strict';
import {GUNS} from '../js/config.js';
import {createInventorySystem,makeLoadout,selectSlot,rearrange,useSlot,dropSlot,addAmmo,AMMO_LIMIT,activeGun,finishHeal} from '../js/systems/inventory.js';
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
assert.equal(pick({type:'ammo_box',amount:20}),true);assert.equal(p.ammoReserve,56);assert.equal(p.slots.filter(Boolean).length,5);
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
p.ammoReserve=4;selected.ammo=1;ctx.reload(p);
while(p.rel>0)sim.update(.05);
assert.equal(selected.ammo,5,'reload only transfers available reserve');assert.equal(p.ammoReserve,0);
selected.ammo=0;ctx.reload(p);ctx.fire(p);assert.equal(p.rel,0);assert.equal(ctx.shots.length,0,'empty reserve and magazine cannot fire');
p.ammoReserve=2;ctx.reload(p);assert(p.rel>0);assert.ok(selectSlot(p,4));assert.equal(p.rel,0);assert.equal(p.ammoReserve,2,'switching cancels reload without losing reserve');
p.ammoReserve=AMMO_LIMIT-2;assert.equal(addAmmo(p,20),2);assert.equal(p.ammoReserve,AMMO_LIMIT);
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
panel.show(0);assert.equal(dom['inventory-slots'].children.length,5);assert.equal(dom['inventory-ammo'].textContent,'36 / 360');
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
