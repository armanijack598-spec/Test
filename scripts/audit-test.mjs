import assert from 'node:assert/strict';
import {islandContains,projectToIsland} from '../js/systems/island.js';
import {W,GUNS,AMMO_TYPES,AMMO_IDS,ammoTypeOf,ammoDrop} from '../js/config.js';
import {createInventorySystem,makeLoadout,selectSlot,rearrange,dropSlot,dropAmmo,addAmmo,spendAmmo,SUPPLY_INFO} from '../js/systems/inventory.js';
import {createCombatSystem} from '../js/systems/combat.js';
import {createSimulationSystem} from '../js/systems/simulation.js';
import {createWorld} from '../js/systems/world.js';
import {createZoneSystem,ZONE_RADII} from '../js/systems/zone.js';

const noop=()=>{},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const entity=(x=100,y=100)=>({x,y,r:16,hp:100,armor:0,cd:0,rel:0,heal:0,a:0,kills:0,name:'Fixture',...makeLoadout({k:'pistol',ammo:5},true)});
const world=createWorld(1000);
world.addWall({x:120,y:50,w:4,h:100});
const p=entity(),rival=entity(140,100),loot=[];
const inv=createInventorySystem({loot,dist,lineClear:world.lineClear,autoPickupWeapons:()=>true});
const pack={x:140,y:100,...ammoDrop('light',20)};
loot.push(pack);
assert.equal(inv.nearItem(p),null);
assert.equal(inv.takeItem(p,pack,true),false);
assert.equal(inv.autoTake(p),false);
assert.equal(world.lineClear(p,rival),false);
assert.equal(world.lineClear({x:100,y:40},{x:140,y:40}),true);
p.slots[2]={k:'sniper',ammo:1};p.cd=1.25;
assert.ok(selectSlot(p,2));assert.equal(p.cd,1.25);
assert.ok(selectSlot(p,0));assert.equal(p.cd,1.25);
for(const amount of [-1,1.5,Infinity,NaN]){
 assert.equal(addAmmo(p,amount,'light'),0);
 assert.equal(spendAmmo(p,p.slots[0],amount),0);
}
for(const item of [{type:'ammo_light',amount:Infinity},{type:'bandage',count:-3},{type:'gun',gun:{k:'pistol',ammo:Infinity}}]){
 const l={x:p.x,y:p.y,...item};loot.push(l);assert.equal(inv.takeItem(p,l,true),false);
}
let result=null;
const ctx={P:p,GUNS,ents:[p,rival],time:0,state:'play',shots:[],fx:[],loot:[],feed:[],zone:{x:0,y:0,r:9999,phase:0},rnd:(a,b)=>(a+b)/2,dist,updateZone:noop,autoTake:noop,nearbyChest:noop,updatePlayer:noop,updateBot:noop,hitsWall:world.hitsWall,traceWall:world.traceWall,lineClear:world.lineClear,end:(...args)=>{result=args;ctx.state='over';}};
Object.assign(ctx,createCombatSystem(ctx));
const sim=createSimulationSystem(ctx);
ctx.explode({x:100,y:100,boom:100,dmg:60,own:p});
assert.equal(rival.hp,100,'solid cover blocks splash');
ctx.hurt(rival,-10,p);ctx.hurt(rival,NaN,p);assert.equal(rival.hp,100);
ctx.shots.push({x:100,y:100,vx:9000,vy:0,life:1,dmg:200,own:p});sim.update(1/30);
assert.equal(rival.hp,100,'fast shot cannot tunnel through thin wall');
world.reset();
p.hp=5;rival.hp=5;p.x=100;rival.x=160;
ctx.shots.push({x:p.x,y:p.y,vx:9000,vy:0,life:1,dmg:20,own:p},{x:rival.x,y:rival.y,vx:-9000,vy:0,life:1,dmg:20,own:rival});
sim.update(1/30);
assert.deepEqual(result,[false,1,true],'simultaneous eliminations are a draw');
assert.equal(p.hp,0);assert.equal(rival.hp,0);
const zone={x:500,y:500,r:W*.75,phase:0,t:60};
const storm=createZoneSystem({W,rnd:(a,b)=>(a+b)/2,zone,clearCenter:q=>q.x>=200&&q.y>=200});
storm.updateZone(1/60);assert.ok(zone.to&&dist(zone,zone.to)+zone.to.r<=zone.r);
for(const steady of [false,true])for(const blitz of [false,true]){
 const z={x:W/2,y:W/2,r:W*.75,phase:0,t:90,steady,blitz,shrinking:false};
 const sys=createZoneSystem({W,rnd:(a,b)=>(a+b)/2,zone:z});
 for(let t=0;t<1000&&z.phase<ZONE_RADII.length;t++){
   const prior=z.r;sys.updateZone(1);assert.ok(z.r<=prior+1e-6,'storm cannot expand');
   if(z.to)assert.ok(dist(z,z.to)+z.to.r<=z.r+1e-6,'next circle must remain nested');
 }
 assert.equal(z.phase,ZONE_RADII.length,'expanded storm must finish all phases');
 assert.equal(z.r,80);
}


// Coastal Juggernaut and island-wide storms must retain a land center and
// end with the entire final circle on land, even when a match starts at a cape.
for(let i=0;i<16;i++){
 const a=i*Math.PI/8,coastal=projectToIsland(W/2+W*Math.cos(a),W/2+W*Math.sin(a),W,35);
 let seed=i+1;
 const rnd=(lo,hi)=>{seed=seed*48271%2147483647;return lo+(hi-lo)*seed/2147483647;};
 const boss=i%2===0,z={...(boss?coastal:{x:W/2,y:W/2}),r:boss?3200:W*.75,radii:boss?[2100,1450,900,520,260,80]:null,phase:0,t:10,steady:true,shrinking:false};
 const sys=createZoneSystem({W,zone:z,rnd,clearCenter:p=>islandContains(p.x,p.y,W,Math.min(360,Math.max(100,p.r||100)))});
 for(let t=0;t<1000&&z.phase<ZONE_RADII.length;t++){
   sys.updateZone(1);
   if(z.to)assert.ok(islandContains(z.to.x,z.to.y,W,Math.min(360,Math.max(100,z.to.r))),'storm target offshore');
 }
 assert.equal(z.phase,ZONE_RADII.length);assert.ok(islandContains(z.x,z.y,W,z.r),'final circle wholly on land');
}
console.log('Island-wide and coastal storm routing passed for 16 seeded schedules.');

// Bounded seeded gameplay-state checks. Only isolated fixtures, no browser
// sessions, network requests, saved profiles, or generated executable code.
const seedArg=Number(process.env.AUDIT_SEED??1),runs=Number(process.env.AUDIT_RUNS??64);
assert.ok(Number.isSafeInteger(seedArg)&&Number.isSafeInteger(runs)&&runs>0&&runs<=10000);
function rng(seed){let s=seed>>>0;return n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(s/4294967296*n);};}
function totals(players,ground){
 const values={},guns=new Set();
 const add=(k,n)=>values[k]=(values[k]||0)+n;
 function item(it){
   if(it.k){assert.ok(!guns.has(it),'duplicate weapon reference');guns.add(it);add('guns',1);add('ammo:'+GUNS[it.k].ammoType,it.ammo);}
   else add('supply:'+it.type,it.count);
 }
 for(const e of players){
   assert.equal(e.slots.length,5);
   for(const id of AMMO_IDS){const n=e.ammoReserve[id];assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=AMMO_TYPES[id].cap,'reserve within cap');add('ammo:'+id,n);}
   for(const it of e.slots.filter(Boolean)){if(!it.k)assert.ok(Number.isSafeInteger(it.count)&&it.count>0&&it.count<=SUPPLY_INFO[it.type].stack);item(it);}
 }
 for(const l of ground){
   const ammo=ammoTypeOf(l);
   if(ammo){assert.ok(Number.isSafeInteger(l.amount)&&l.amount>0);add('ammo:'+ammo,l.amount);}
   else item(l.gun||l);
 }
 return Object.fromEntries(Object.entries(values).filter(([,v])=>v!==0).sort(([a],[b])=>a.localeCompare(b)));
}
for(let offset=0;offset<runs;offset++){
 const seed=seedArg+offset,rand=rng(seed),players=[entity(),entity()],ground=[];
 for(const id of AMMO_IDS)ground.push({x:100,y:100,...ammoDrop(id,AMMO_TYPES[id].cap+10)});
 for(const type of Object.keys(SUPPLY_INFO))ground.push({x:100,y:100,type,count:8});
 for(const k of ['rifle','shotgun','sniper','pistol'])ground.push({x:100,y:100,type:'gun',gun:{k,ammo:1}});
 const system=createInventorySystem({loot:ground,dist,autoPickupWeapons:()=>true}),before=totals(players,ground);
 try{
   for(let step=0;step<250;step++){
     const e=players[rand(2)],slot=rand(5);
     switch(rand(6)){
       case 0: if(ground.length){const l=ground[rand(ground.length)],taken=system.takeItem(e,l,true);if(taken&&!ground.includes(l))assert.equal(system.takeItem(players.find(o=>o!==e),l,true),false);}break;
       case 1:dropSlot(e,slot,ground);break;
       case 2:dropAmmo(e,AMMO_IDS[rand(AMMO_IDS.length)],ground);break;
       case 3:rearrange(e,slot,rand(5));break;
       case 4:selectSlot(e,slot);break;
       case 5:system.autoTake(e);break;
     }
     assert.deepEqual(totals(players,ground),before,'inventory conservation');
   }
 }catch(error){throw new Error('Audit failed at seed '+seed,{cause:error});}
}
console.log('Audit passed: cover, cooldown, input validation, projectile sweep, same-tick draw and '+runs*250+' seeded inventory operations (starting seed '+seedArg+').');

// Exotic effect fixtures: actual damage, one chain, blocked chain, friendly
// immunity, displacement that stops at cover, and capped shield conversion.
{
 const a=entity(100,100),b=entity(140,100),c=entity(180,100),friend=entity(145,100);
 a.team=friend.team=0;b.team=1;c.team=2;a.armor=0;
 const effects={P:a,ents:[a,b,c,friend],GUNS,shots:[],fx:[],loot:[],feed:[],rnd:(x,y)=>(x+y)/2,lineClear:()=>true,move:(e,x,y)=>{e.x+=x;e.y+=y;return false;}};
 const combat=createCombatSystem(effects);
 combat.impact(b,{own:a,dmg:20,chain:100});
 assert.equal(b.hp,80);assert.equal(c.hp,90.4);assert.equal(friend.hp,100);
 effects.lineClear=()=>false;combat.impact(b,{own:a,dmg:10,chain:100});assert.equal(c.hp,90.4);
 const x=b.x;combat.impact(b,{own:a,dmg:1,push:72,vx:1,vy:0});assert.equal(b.x,x+72);
 effects.move=()=>true;combat.impact(b,{own:a,dmg:1,push:72,vx:1,vy:0});assert.equal(b.x,x+72);
 combat.impact(b,{own:a,dmg:40,siphon:.35});assert.equal(a.armor,12);
 combat.impact(friend,{own:a,dmg:20,siphon:.35});assert.equal(friend.hp,100);assert.equal(a.armor,12);
}
console.log('Exotic chain, displacement, shield siphon and allied immunity passed.');
