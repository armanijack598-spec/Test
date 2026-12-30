import { GUNS,AMMO_TYPES,AMMO_IDS,ammoTypeOf,ammoDrop } from '../config.js';
import { weaponSprite } from './sprites.js';

export const SLOT_COUNT=5, START_AMMO=36;
export const SUPPLY_INFO={
  med:{name:'Medkit',sprite:'med',stack:3,desc:'Restores 55 health after a 1.4-second use.'},
  bandage:{name:'Bandage',sprite:'bandage',stack:4,desc:'Restores 20 health, up to 75.'},
  armor:{name:'Armor',sprite:'armor',stack:3,desc:'Adds 50 shield, up to 100.'},
  shield_small:{name:'Small Shield',sprite:'shield_small',stack:4,desc:'Adds 25 shield, up to 50.'},
  shield_large:{name:'Large Shield',sprite:'shield_large',stack:3,desc:'Adds 75 shield, up to 100.'},
  adrenaline:{name:'Adrenaline',sprite:'adrenaline',stack:3,desc:'Increases movement speed by 20% for 6 seconds.'},
  repair:{name:'Repair Kit',sprite:'repair',stack:3,desc:'Restores 40 shield if you have some remaining.'}
};
export const isGun=item=>!!item?.k;
export const activeItem=e=>e.slots?.[e.cur]||null;
export const activeGun=e=>isGun(activeItem(e))?activeItem(e):null;
export const gunItems=e=>e.slots.filter(isGun);
export const supplyCount=(e,type)=>e.slots.reduce((n,s)=>n+(s?.type===type?s.count:0),0);
export const itemName=item=>isGun(item)?GUNS[item.k].n:SUPPLY_INFO[item?.type]?.name||'Empty';
export const itemSprite=item=>isGun(item)?weaponSprite(item.k):SUPPLY_INFO[item?.type]?.sprite;
export const makeLoadout=(weapon,med=false)=>({slots:[weapon,med?{type:'med',count:1}:null,null,null,null],ammoReserve:Object.fromEntries(AMMO_IDS.map(id=>[id,id===(GUNS[weapon.k]?.ammoType||'light')?Math.min(START_AMMO,AMMO_TYPES[id].cap):0])),cur:0});
export const reserveFor=(e,weapon=activeGun(e))=>weapon?e.ammoReserve[GUNS[weapon.k].ammoType]||0:0;
export const totalReserve=e=>AMMO_IDS.reduce((n,id)=>n+(e.ammoReserve[id]||0),0);
export function spendAmmo(e,weapon,amount){
  const id=GUNS[weapon?.k]?.ammoType;if(!id||!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(e.ammoReserve[id])||e.ammoReserve[id]<0)return 0;
  const n=Math.min(amount,e.ammoReserve[id]);e.ammoReserve[id]-=n;return n;
}
export function cancelReload(e){e.rel=0;e.reloadItem=null;e.burstGun=null;e.remaining=0;}
export function selectSlot(e,index){
  if(!Number.isInteger(index)||index<0||index>=SLOT_COUNT||index===e.cur||!e.slots[index])return false;
  e.cur=index;cancelReload(e);e.cd=Math.max(e.cd||0,.12);return true;
}
export function cycleSlot(e,direction=1){
  for(let i=1;i<SLOT_COUNT;i++){const n=(e.cur+i*direction+SLOT_COUNT)%SLOT_COUNT;if(e.slots[n])return selectSlot(e,n);}
  return false;
}
export function rearrange(e,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=SLOT_COUNT||to>=SLOT_COUNT||from===to||!e.slots[from])return false;
  [e.slots[from],e.slots[to]]=[e.slots[to],e.slots[from]];
  if(e.cur===from)e.cur=to;else if(e.cur===to)e.cur=from;
  return true;
}
export function canUse(e,type){
  if(e.hp<=0||e.heal>0||e.rel>0)return false;
  switch(type){
    case 'med':return e.hp<(e.maxHp||100)&&!e.heal;
    case 'bandage':return e.hp<75;
    case 'armor':case 'shield_large':return e.armor<100;
    case 'shield_small':return e.armor<50;
    case 'repair':return e.armor>0&&e.armor<100;
    case 'adrenaline':return !e.boost;
    default:return false;
  }
}
function removeOne(e,item){
  const idx=e.slots.indexOf(item);if(idx<0)return false;
  if(--item.count<=0)e.slots[idx]=null;
  return true;
}
export function useSlot(e,index=e.cur){
  const item=e.slots[index];if(!item||isGun(item)||!canUse(e,item.type))return false;
  if(!Number.isSafeInteger(item.count)||item.count<=0)return false;
  if(item.type==='med'){e.heal=1.4;e.healItem=item;return true;}
  if(!removeOne(e,item))return false;
  switch(item.type){
    case 'bandage':e.hp=Math.min(75,e.hp+20);break;
    case 'shield_small':e.armor=Math.min(50,e.armor+25);break;
    case 'shield_large':e.armor=Math.min(100,e.armor+75);break;
    case 'armor':e.armor=Math.min(100,e.armor+50);break;
    case 'repair':e.armor=Math.min(100,e.armor+40);break;
    case 'adrenaline':e.boost=6;break;
  }
  return true;
}
export function finishHeal(e){
  const item=e.healItem;e.heal=0;e.healItem=null;
  if(item&&removeOne(e,item)){e.hp=Math.min(e.maxHp||100,e.hp+55);return true;}
  return false;
}
export function dropSlot(e,index,loot,x=e.x,y=e.y){
  if(!Number.isInteger(index)||index<0||index>=SLOT_COUNT)return false;
  const item=e.slots[index];if(!item)return false;
  if(e.healItem===item){e.heal=0;e.healItem=null;}
  if(e.cur===index)cancelReload(e);
  loot.push(isGun(item)?{x,y,type:'gun',gun:item,ignore:e,ignoreUntil:(e.pickupClock||0)+1}:{x,y,type:item.type,count:item.count,ignore:e,ignoreUntil:(e.pickupClock||0)+1});
  e.slots[index]=null;
  return true;
}
export function dropAmmo(e,id,loot){
  const spec=AMMO_TYPES[id],amount=Math.min(e.ammoReserve[id]||0,spec?.max||0);
  if(!amount)return false;
  e.ammoReserve[id]-=amount;
  loot.push({x:e.x,y:e.y,...ammoDrop(id,amount),ignore:e,ignoreUntil:(e.pickupClock||0)+1});
  return true;
}
export function addAmmo(e,amount,id='light'){
  const spec=AMMO_TYPES[id];if(!spec||!Number.isSafeInteger(amount)||amount<=0)return 0;
  const accepted=Math.min(amount,Math.max(0,spec.cap-(e.ammoReserve[id]||0)));
  e.ammoReserve[id]=(e.ammoReserve[id]||0)+accepted;return accepted;
}
export function canStore(e,l){
  const ammo=ammoTypeOf(l);if(ammo)return (e.ammoReserve[ammo]||0)<AMMO_TYPES[ammo].cap;
  if(l.type==='gun')return e.slots.includes(null);
  const info=SUPPLY_INFO[l.type];
  return !!info&&(e.slots.includes(null)||e.slots.some(s=>s?.type===l.type&&s.count<info.stack));
}
export function createInventorySystem(ctx){
  // A dropped item must not jump back into the same inventory while the
  // owner is standing over it, but may be collected on a later return.
  const eligible=(e,l,manual=false)=>{
    if(manual||l.ignore!==e)return true;
    if((e.pickupClock||0)>=(l.ignoreUntil||0)&&ctx.dist(e,l)>64){
      delete l.ignore;delete l.ignoreUntil;return true;
    }
    return false;
  };
  const collectible=l=>{
    if(!l)return false;
    if(l.type==='gun')return !!GUNS[l.gun?.k]&&Number.isSafeInteger(l.gun.ammo)&&l.gun.ammo>=0&&l.gun.ammo<=GUNS[l.gun.k].mag;
    const ammo=ammoTypeOf(l),count=ammo?(l.amount??AMMO_TYPES[ammo].min):(l.count??1);
    return (ammo||SUPPLY_INFO[l.type])&&Number.isSafeInteger(count)&&count>0;
  };
  const reachable=(e,l)=>ctx.lineClear?.(e,l)!==false;
  function nearItem(e){
    let best=null,bd=64;
    // Manual weapons should remain selectable even when another pickup is closer.
    for(const l of ctx.loot){const dx=e.x-l.x,dy=e.y-l.y;if(dx*dx+dy*dy>=64*64||!collectible(l)||(ammoTypeOf(l)&&!canStore(e,l)))continue;const d=ctx.dist(e,l);
      if(d>=64||!reachable(e,l))continue;
      if(l.type==='gun'&&best?.type!=='gun'){best=l;bd=d;continue;}
      if(best?.type==='gun'&&l.type!=='gun')continue;
      if(d<bd){best=l;bd=d;}
    }
    return best;
  }
  function takeItem(e,l,manual=false){
    if(!l||!collectible(l)||!eligible(e,l,manual)||!ctx.loot.includes(l)||ctx.dist(e,l)>64||!reachable(e,l)||e.hp<=0)return false;
    const remove=()=>ctx.loot.splice(ctx.loot.indexOf(l),1);
    const ammo=ammoTypeOf(l);
    if(ammo){
      const amount=l.amount??AMMO_TYPES[ammo].min,n=addAmmo(e,amount,ammo);if(!n)return false;
      if(n===amount)remove();else l.amount=amount-n;return true;
    }
    if(l.type==='gun'){
      let idx=e.slots.indexOf(null);
      if(!manual&&e.bot&&(gunItems(e).length>=2||idx===-1)){
        // A claimed exotic is worth replacing one ordinary item instead of
        // leaving the hard-earned reward on the ground.
        if(!GUNS[l.gun.k].exotic)return false;
        idx=e.slots.findIndex(s=>s?.k&&!GUNS[s.k].exotic);
        if(idx<0)return false;
        dropSlot(e,idx,ctx.loot,l.x,l.y);
      }
      if(idx===-1){if(!manual)return false;idx=e.cur;dropSlot(e,idx,ctx.loot,l.x,l.y);}
      const hadActive=!!activeItem(e);e.slots[idx]=l.gun;remove();
      if(!hadActive||e.bot||manual)selectSlot(e,idx);
      return true;
    }
    const info=SUPPLY_INFO[l.type];let left=l.count??1,initial=left;
    for(const item of e.slots){if(item?.type===l.type&&item.count<info.stack){const n=Math.min(left,info.stack-item.count);item.count+=n;left-=n;if(!left)break;}}
    while(left>0){
      let idx=e.slots.indexOf(null);
      if(idx===-1){if(!manual||left!==initial)break;idx=e.cur;dropSlot(e,idx,ctx.loot,l.x,l.y);}
      const n=Math.min(left,info.stack);e.slots[idx]={type:l.type,count:n};left-=n;
    }
    if(left===initial)return false;
    if(left)l.count=left;else remove();return true;
  }
  function autoTake(e){
    for(const l of ctx.loot){if(l.ignore===e&&!eligible(e,l))continue;const dx=e.x-l.x,dy=e.y-l.y;if(dx*dx+dy*dy>1600||!collectible(l)||(l.type==='gun'&&!e.bot&&!ctx.autoPickupWeapons?.()))continue;if(takeItem(e,l))return true;}
    return false;
  }
  return {nearItem,takeItem,autoTake};
}
