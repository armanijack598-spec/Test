import assert from 'node:assert/strict';
import {EXOTIC_EVENTS,EXOTICS,GUNS} from '../js/config.js';
import {chooseEncounters,createEncounterSystem,roadPatrol} from '../js/systems/encounters.js';
assert.equal(EXOTICS.length,13);assert.equal(new Set(EXOTIC_EVENTS.map(e=>e.weapon)).size,13);
assert.ok(EXOTICS.every(k=>EXOTIC_EVENTS.some(e=>e.weapon===k)&&GUNS[k].ammoType));
assert.equal(chooseEncounters({random:()=>0}).length,6);
assert.notDeepEqual(chooseEncounters({random:()=>0}),chooseEncounters({random:()=>.99}));
assert.equal(chooseEncounters({practice:true}).length,13);
assert.equal(chooseEncounters({boss:true}).length,2);
const roads=Array.from({length:8},(_,id)=>({id,points:[{x:200,y:200+id*90},{x:1800,y:200+id*90}]}));
assert.ok(roadPatrol(roads,{cx:500,cy:300},()=>true,()=>true).points.length>26);
assert.equal(roadPatrol(roads,{cx:500,cy:300},()=>false,()=>true),null);
for(const mode of [{},{steady:true},{blitz:true}]){
 let now=0,zone={x:1000,y:1000,r:5000},rewards=[],shots=[];
 const p={x:1000,y:1000,hp:100},other={x:1000,y:1000,hp:100},ents=[p,other];
 const layout={sites:[...new Set(EXOTIC_EVENTS.map(e=>e.poi))].map((id,i)=>({id,cx:500+i*150,cy:1100})),roadRoutes:roads};
 const sys=createEncounterSystem({mode:()=>mode,time:()=>now,zone:()=>zone,hitsWall:()=>false,clearPath:()=>true,lineClear:()=>true,contestants:()=>ents,player:()=>p,visible:()=>true,shots:()=>shots,notify:()=>{},reward:(d,n)=>rewards.push(d.weapon)});
 sys.reset(EXOTIC_EVENTS,layout);
 assert.equal(sys.events().length,13);
 assert.equal(sys.targets().length,0);
 const pre=sys.events()[0].carrier;
 assert.equal(sys.damage(pre,9999,p),0);
 now=100;sys.tick(1/60);
 const convoy=sys.events().find(e=>e.def.kind==='convoy');
 const start={x:convoy.carrier.x,y:convoy.carrier.y};
 for(let i=0;i<120;i++){now+=1/60;sys.tick(1/60);}
 assert.ok(Math.hypot(convoy.carrier.x-start.x,convoy.carrier.y-start.y)>100);
 assert.equal(sys.damage(convoy.carrier,9999,p),0);
 assert.equal(sys.damage(convoy.members[1],9999,{}),0,'only contestants earn encounter rewards');
 sys.damage(convoy.members[1],9999,p);assert.ok(convoy.carrier.shielded);
 sys.damage(convoy.members[2],9999,other);assert.equal(convoy.carrier.shielded,false);
 assert.equal(sys.damage(convoy.carrier,9999,p),convoy.carrier.maxHp);
 assert.equal(sys.damage(convoy.carrier,9999,p),0);
 assert.equal(rewards.filter(k=>k===convoy.def.weapon).length,1);
 for(const event of sys.events().filter(e=>e!==convoy)){
  for(const n of event.members.slice(1))sys.damage(n,9999,p);
  sys.damage(event.carrier,9999,p);
 }
 assert.equal(rewards.length,13);assert.equal(new Set(rewards).size,13);
 assert.equal(sys.targets().length,0);
 sys.reset(EXOTIC_EVENTS,layout);zone={x:0,y:0,r:10};sys.tick(1/60);
 assert.ok(sys.events().every(e=>e.cancelled));assert.equal(rewards.length,13);
}
console.log('13 encounters: rotations, activation, road movement, shield, ownership, single rewards and storm cancellation passed.');

// Isolated boss attack timing: no projectile before visible telegraph completes.
{
 let now=100,visible=false,shots=[];
 const p={x:680,y:500,hp:100},def=EXOTIC_EVENTS[0];
 const sys=createEncounterSystem({mode:()=>({}),time:()=>now,zone:()=>({x:500,y:500,r:2000}),hitsWall:()=>false,clearPath:()=>true,lineClear:()=>true,contestants:()=>[p],player:()=>p,visible:()=>visible,shots:()=>shots,reward:()=>{}});
 sys.reset([def],{sites:[{id:def.poi,cx:500,cy:500}],roadRoutes:[]});
 const boss=sys.events()[0].carrier;
 for(let i=0;i<150;i++){now+=1/60;sys.tick(1/60);}
 assert.equal(shots.length,0,'NPC cannot target an off-screen human');
 visible=true;
 for(let i=0;i<10&&!boss.windup;i++){now+=1/60;sys.tick(1/60);}
 assert.ok(boss.windup>0);assert.equal(shots.length,0,'windup precedes any attack');
 for(let i=0;i<50;i++){now+=1/60;sys.tick(1/60);}
 assert.ok(shots.length>0&&shots.every(b=>b.playerVisibleAtFire));
}
console.log('Boss attack telegraphs and off-screen targeting passed.');
