import {allied} from './modes.js';
import {AMMO_IDS,ammoDrop} from '../config.js';
import {activeGun,cycleSlot,useSlot,dropSlot,reserveFor} from "./inventory.js";
export function createCombatSystem(ctx) {
  const HEAL = 1.4, CRIT_MULTIPLIER = 1.75;
  function reload(e) { const w=activeGun(e); if(e.hp>0&&!e.heal&&w&&!e.rel&&reserveFor(e,w)>0&&w.ammo<ctx.GUNS[w.k].mag){e.reloadItem=w;e.rel=ctx.GUNS[w.k].rel;} }
  function fire(e, followUp=false) {
    if(e.hp<=0||e.heal>0||e.cd>0||e.rel>0||e.vaultChannel)return;
    const w=activeGun(e);if(!w)return;
    const s=ctx.GUNS[w.k];
    if (w.ammo <= 0) { reload(e); return; }
    w.ammo--;
    if(s.burst){
      e.remaining=followUp?e.remaining-1:s.burst-1;
      if(!w.ammo)e.remaining=0;
      e.burstGun=e.remaining?w:null;
    }
    e.cd = e.burstGun === w ? .085 : s.rate;
    e.seen = 1;
    for (let i = 0; i < s.pel; i++) {
      const a = e.a + ctx.rnd(-s.spread, s.spread), v = s.spd * ctx.rnd(.92, 1.08);
      const crit = ctx.rnd(0, 1) < (s.critChance ?? .08);
      ctx.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: s.life, dmg: s.dmg * (e.bot ? .7 : 1) * (e.juggernaut?1.15:1) * (crit ? CRIT_MULTIPLIER : 1), crit, slow:s.slow, chain:s.chain,push:s.push,siphon:s.siphon, own: e, playerVisibleAtFire:!e.bot||ctx.visibleToPlayer?.(e)!==false, col: s.col, boom: s.boom });
    }
  }
  function startHeal(e) { const i=e.slots.findIndex(s=>s?.type==="med");if(i>=0&&useSlot(e,i))return;const b=e.slots.findIndex(s=>s?.type==="bandage");if(b>=0)useSlot(e,b); }
  function swap(e,direction=1){cycleSlot(e,direction);}
  function hurt(e, d, by, crit = false) {
    if (e.hp <= 0 || (by&&(by===e||allied(by,e))) || !Number.isFinite(d) || d<=0) return;
    if(e.npc){
      const actual=ctx.hurtNPC?.(e,d,by)||0;
      if(actual>0)ctx.fx.push({x:e.x,y:e.y-e.r-8,vx:0,vy:-34,t:.75,col:crit?'#ffe66d':'#fff2a8',damageText:String(Math.round(actual))});
      else if(e.shielded)ctx.fx.push({x:e.x,y:e.y-e.r-8,vx:0,vy:-24,t:.45,col:'#85dfff',damageText:'SHIELD'});
      return actual;
    }
    const before=e.hp+e.armor;e.damageSerial=(e.damageSerial||0)+1;
    const displayedDamage = Math.max(0, Math.round(d));
    if (by && displayedDamage > 0) ctx.fx.push({ x: e.x, y: e.y - e.r - 8, vx: ctx.rnd(-10, 10), vy: -34, t: .9, col: crit ? '#ffe66d' : '#fff2a8', damageText: crit ? `CRIT ${displayedDamage}` : String(displayedDamage) });
    if (by) { const a = Math.min(e.armor, d * .6); e.armor -= a; d -= a; e.hurtBy = by; e.hurtT = 3; }
    e.hp -= d;
    const actual=before-(Math.max(0,e.hp)+e.armor);
    if(by&&by!==e)ctx.onDamage?.(by,e,actual,e.hp<=0);
    if (e.hp <= 0) {
      e.hp = 0; if (by&&!by.npc){by.kills++;if(by.juggernaut&&by.hp>0){by.hp=Math.min(by.maxHp,by.hp+60);by.armor=Math.min(100,by.armor+25);}}
      ctx.feed.unshift({ s: by ? `${by.name} → ${e.name}` : `${e.name} lost to the storm`, t: 5 }); ctx.feed.length = Math.min(ctx.feed.length, 4);
      for(let i=0;i<e.slots.length;i++){const a=i*Math.PI*2/e.slots.length,p={x:e.x+Math.cos(a)*24,y:e.y+Math.sin(a)*24};const q=ctx.dropPoint?.(e,p)??p;dropSlot(e,i,ctx.loot,q.x,q.y);}
      for(const id of AMMO_IDS)if(e.ammoReserve[id]>0){ctx.loot.push({x:e.x,y:e.y,...ammoDrop(id,e.ammoReserve[id])});e.ammoReserve[id]=0;}
      const effect=by?.cosmetics?.burst;
      for (let i = 0; i < (effect?24:18); i++) ctx.fx.push({ x: e.x, y: e.y, vx: ctx.rnd(-160, 160), vy: ctx.rnd(-160, 160), t: .6, col:effect?.color||e.col,shape:effect?["spark","confetti","shard","ring","star"][effect.variant]:undefined });
    }
    return actual;
  }
  function impact(target,b){
    const actual=hurt(target,b.dmg,b.own,b.crit)||0;
    if(!actual)return;
    const owner=b.own;
    const eligible=e=>e!==owner&&e!==target&&e.hp>0&&!e.shielded&&!allied(e,owner)&&!(e===ctx.P&&!e.bot&&b.playerVisibleAtFire===false);
    if(b.chain){
      const other=[...ctx.ents,...(ctx.npcs||[])].filter(e=>eligible(e)&&Math.hypot(e.x-target.x,e.y-target.y)<=b.chain&&ctx.lineClear?.(target,e)!==false).sort((a,c)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(c.x-target.x,c.y-target.y))[0];
      if(other){hurt(other,b.dmg*.48,owner);for(let i=0;i<=8;i++)ctx.fx.push({x:target.x+(other.x-target.x)*i/8,y:target.y+(other.y-target.y)*i/8,vx:0,vy:0,t:.24,col:'#8df6da'});}
    }
    if(b.push&&target.hp>0&&!target.npc&&ctx.move){
      const d=Math.hypot(b.vx,b.vy)||1;
      for(let i=0;i<6;i++)if(ctx.move(target,b.vx/d*b.push/6,b.vy/d*b.push/6))break;
    }
    if(b.siphon&&owner?.hp>0)owner.armor=Math.min(100,owner.armor+Math.min(12,actual*b.siphon));
  }
  function explode(b) {
    for (const e of [...ctx.ents,...(ctx.npcs||[])]) { const d = Math.hypot(e.x - b.x, e.y - b.y); if (e !== b.own && !allied(e,b.own) && e.hp > 0 && d < b.boom && ctx.lineClear?.(b,e)!==false && !(e===ctx.P&&!e.bot&&b.playerVisibleAtFire===false)) {const actual=hurt(e, b.dmg * (1 - d / b.boom * .6), b.own, b.crit);if(actual&&b.slow)e.chill=Math.max(e.chill||0,b.slow);} }
    for (let i = 0; i < 30; i++) ctx.fx.push({ x: b.x, y: b.y, vx: ctx.rnd(-280, 280), vy: ctx.rnd(-280, 280), t: ctx.rnd(.15, .4), col: i % 2 ? '#ffb13d' : '#ff5a36' });
  }
  return { HEAL, reload, fire, startHeal, swap, hurt, explode,impact };
}

