import assert from 'node:assert/strict';
import {BASE_GUNS,EXOTICS,GUNS,SUPPLIES,ammoTypeOf} from '../js/config.js';
import {createCombatSystem} from '../js/systems/combat.js';
import {createSimulationSystem} from '../js/systems/simulation.js';
import {makeLoadout,useSlot,finishHeal,addAmmo} from '../js/systems/inventory.js';
const noop=()=>{};
function trial(k,distance,seed){
  const make=x=>({x,y:0,r:16,a:0,hp:100,armor:0,cur:0,cd:0,rel:0,seen:0,kills:0,...makeLoadout({k,ammo:GUNS[k].mag})});
  const P=make(0),target=make(distance);
  target.bot=true;
  const ctx={P,GUNS,ents:[P,target],time:0,state:'play',shots:[],fx:[],loot:[],feed:[],
    rnd:(a,b)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),
    zone:{x:0,y:0,r:9999},updateZone:noop,autoTake:noop,nearbyChest:noop,end:noop,
    hitsWall:()=>false,updateBot:noop,updatePlayer:()=>ctx.fire(P)};
  Object.assign(ctx,createCombatSystem(ctx));
  const sim=createSimulationSystem(ctx);
  for(let i=1;i<=360;i++){
    sim.update(1/60);
    if(i===14 && k==='burst')assert.equal(P.slots[0].ammo,21);
    if(target.hp<=0)return i/60;
  }
  return Infinity;
}
for(const type of Object.keys(SUPPLIES)){
  const e={hp:50,armor:20,...makeLoadout({k:'pistol',ammo:1})};
  const id=ammoTypeOf({type});if(id){assert(addAmmo(e,4,id));assert.equal(e.ammoReserve[id],id==='light'?40:4);continue;}
  e.slots[1]={type,count:1};assert(useSlot(e,1));
  assert(e.hp>50||e.armor>20||e.boost>0);
}
for(const k of [...BASE_GUNS,...EXOTICS,'rifle_legendary','sniper_legendary']){
  const results=[80,240,420].map(d=>{
    const t=Array.from({length:100},(_,i)=>trial(k,d,Math.imul(i+1,2654435761))).sort((a,b)=>a-b);
    return (Number.isFinite(t[49])?t[49].toFixed(2):'—')+' ('+t.filter(Number.isFinite).length+'%)';
  });
  console.log('| '+[GUNS[k].n,...results].join(' | ')+' |');
}
