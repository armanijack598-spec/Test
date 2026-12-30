import assert from 'node:assert/strict';
import {VAULT_CHALLENGES} from '../js/config.js';
import {chooseEncounters,createEncounterSystem} from '../js/systems/encounters.js';
const a=chooseEncounters({random:()=>0}),b=chooseEncounters({random:()=>.99});
assert.equal(a.length,6);assert.notDeepEqual(a,b);
assert.equal(chooseEncounters({practice:true}).length,9);
assert.ok(chooseEncounters({boss:true}).length<=3);
for(const mode of [{},{steady:true},{blitz:true}])for(const challenge of VAULT_CHALLENGES){
 let now=0,removed=0;
 const e={x:0,y:0,hp:100},other={x:0,y:0,hp:100};
 const core={x:0,y:0,vault:true,challenge,poi:challenge.poi,nodes:challenge.nodes.map((label,nodeId)=>({x:nodeId*100+100,y:0,label,nodeId,poi:challenge.poi,encounterNode:true}))};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const sys=createEncounterSystem({time:()=>now,mode:()=>mode,dist,inRange:(e,c)=>dist(e,c)<96,remove:()=>removed++});
 sys.reset([core]);
 if(challenge.activeAt)assert.equal(sys.next(e,core),null);
 now=challenge.activeAt||0;
 assert.equal(sys.available(core,e),false);
 const first=sys.next(e,core);
 assert.ok(first);
 assert.equal(sys.complete(e,first).ok,false,'remote interaction rejected');
 Object.assign(e,{x:first.x,y:first.y});
 assert.equal(sys.complete(e,first).ok,true);
 if(challenge.resetOnWrong){
   const wrong=core.nodes.find(n=>n!==sys.next(e,core));
   Object.assign(e,{x:wrong.x,y:wrong.y});
   assert.equal(sys.complete(e,wrong).reset,true);
 }
 now+=challenge.window+20;
 assert.equal(sys.next(e,core),first,'expired progress restarts');
 let count=0;
 while(!sys.done(e,core)){
   const target=sys.next(e,core);assert.ok(target&&count++<15);
   Object.assign(e,{x:target.x,y:target.y});
   assert.ok(sys.duration(e,target)>0);
   const outcome=sys.complete(e,target);
   assert.ok(outcome.ok&&!outcome.reward);
 }
 assert.equal(sys.available(core,other),false);
 Object.assign(e,{x:core.x,y:core.y});
 assert.ok(sys.complete(e,core).reward);
 assert.ok(sys.claim(core));assert.equal(sys.claim(core),false);
 assert.equal(removed,1);assert.equal(sys.next(other,core),null);
 core.opened=false;core.nodes.forEach(n=>n.opened=false);
 sys.tick({x:0,y:0,r:100});
 assert.equal(core.cancelled,true);assert.equal(sys.available(core,e),false);assert.equal(removed,2);
}
console.log('Nine encounter definitions, rotations, deadlines, per-player progress, sequence reset, range, claims and storm cancellation passed.');
