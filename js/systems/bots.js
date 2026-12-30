import {allied} from "./modes.js";
import {ammoTypeOf,vaultRequirements} from '../config.js';
import { activeGun,gunItems,canStore,canUse,useSlot,selectSlot,supplyCount,reserveFor } from "./inventory.js";
export function createBotSystem(ctx) {
  const hidden = e => !e.seen && ctx.bushes.some(b => ctx.dist(b, e) < b.r - 8);

  function sight(a, b) {
    if(ctx.lineClear)return ctx.lineClear(a,b);
    const d = ctx.dist(a, b), n = Math.ceil(d / 20);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (ctx.hitsWall(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2)) return false;
    }
    return true;
  }

  function botThink(e) {
    e.think = ctx.rnd(.2, .4);
    let best = null, bd = 430;
    for (const o of ctx.ents) {
      if (o === e || allied(e,o) || o.hp <= 0) continue;
      const d = ctx.dist(e, o);
      if (d < bd && (!hidden(o) || d < 70) && sight(e, o)) { best = o; bd = d; }
    }
    if (!best && e.hurtT > 0 && e.hurtBy?.hp > 0 && !allied(e,e.hurtBy) && ctx.dist(e,e.hurtBy)<430 && sight(e,e.hurtBy) && (!hidden(e.hurtBy)||ctx.dist(e,e.hurtBy)<70)) best = e.hurtBy;
    e.target = best;
    if (Math.random() < .25) e.strafe *= -1;
    const safe = ctx.zone.to || ctx.zone;
    if (Math.hypot(e.x - safe.x, e.y - safe.y) > safe.r * .85) {
      if (!e.goal || Math.hypot(e.goal.x - safe.x, e.goal.y - safe.y) > safe.r * .8)
        e.goal = { x: safe.x + ctx.rnd(-.4, .4) * safe.r, y: safe.y + ctx.rnd(-.4, .4) * safe.r };
      e.urgent = true; return;
    }
    e.urgent = false;
    const leader=ctx.ents.find(o=>o.hp>0&&allied(e,o));
    if(!best&&leader&&ctx.dist(e,leader)>680){e.goal={x:leader.x,y:leader.y,chest:null};return;}
    // Compete for a nearby vault without bypassing any of its checks. Bots
    // that already have an exotic return to ordinary survival priorities.
    const wantsExotic=!best&&e.hp>45&&!gunItems(e).some(w=>ctx.GUNS[w.k].exotic);
    let focus=null,focusDist=850;
    if(wantsExotic&&e.vaultPlan&&!e.vaultPlan.opened&&ctx.dist(e.vaultPlan,safe)<safe.r*.9&&ctx.dist(e,e.vaultPlan)<1750){focus=e.vaultPlan;focusDist=ctx.dist(e,focus);}
    if(wantsExotic&&!focus)for(const v of ctx.loot){
      if(!v.vault||v.opened)continue;
      const d=ctx.dist(e,v);
      if(d<focusDist&&ctx.dist(v,safe)<safe.r*.9){focus=v;focusDist=d;}
    }
    if(focus)e.vaultPlan=focus;else e.vaultPlan=null;
    if(focus&&ctx.canOpenVault?.(e,focus)){e.goal={x:focus.x,y:focus.y,chest:focus};return;}
    const challenge=focus?.challenge;
    const needsChests=!!challenge&&(e.poiChests?.[challenge.poi]||0)<challenge.chests;
    const needsForeign=!!challenge&&Object.entries(e.poiChests||{}).reduce((n,[id,v])=>n+(id!==challenge.poi?v:0),0)<(challenge.foreign||0);
    const needsAmmo=!!challenge?.ammo&&(e.ammoReserve[challenge.ammo.id]||0)<challenge.ammo.amount;
    let l = null, ld = 500;
    for (const it of ctx.loot) {
      const dx=e.x-it.x,dy=e.y-it.y,limit=needsForeign?3000:750;
      if(Math.abs(dx)>limit||Math.abs(dy)>limit)continue;
      const distance=Math.hypot(dx,dy);
      const localChest=needsChests&&it.type==='chest'&&!it.rare&&!it.resupply&&it.poi===challenge.poi;
      const foreignChest=needsForeign&&!needsChests&&it.type==='chest'&&!it.rare&&!it.resupply&&it.poi&&it.poi!==challenge.poi&&ctx.dist(it,safe)<safe.r*.9;
      const vaultAmmo=needsAmmo&&ammoTypeOf(it)===challenge.ammo.id;
      const d=distance*(localChest ? .45 : foreignChest ? .15 : vaultAmmo ? .65 : it.resupply ? .75 : 1);
      if(d>=ld||distance>(foreignChest?3000:localChest?750:it.resupply?660:500))continue;
      const count=gunItems(e).length;
      const want=it.vault?ctx.canOpenVault?.(e,it):it.type==='chest'?!it.opened&&(it.resupply?(reserveFor(e)<35||e.hp<80||e.armor<50):(localChest||foreignChest||count<2||reserveFor(e)<20||e.slots.includes(null))):
        it.type==='gun'?(count<2&&canStore(e,it)||ctx.GUNS[it.gun.k].exotic&&e.slots.some(s=>s?.k&&!ctx.GUNS[s.k].exotic)):
        ammoTypeOf(it)?canStore(e,it)&&(vaultAmmo||e.slots.some(s=>s?.k&&ctx.GUNS[s.k].ammoType===ammoTypeOf(it))):
        canStore(e,it)&&canUse(e,it.type);
      if (want && d < ld) { l = it; ld = d; }
    }
    if (l) e.goal = { x: l.x, y: l.y, chest: l.type === 'chest'||l.vault ? l : null };
    else if(focus&&vaultRequirements(challenge,e,ctx.time).filter(c=>!c.done).every(c=>c.name==='POI time'||c.name==='Match time')&&focusDist<500)
      e.goal={x:focus.x,y:focus.y,chest:null};
    else if (!e.goal || e.goal.chest?.opened || ctx.dist(e, e.goal) < 30)
      e.goal = { x: ctx.clamp(e.x + ctx.rnd(-1, 1) * Math.min(safe.r, 1100), 50, ctx.W - 50), y: ctx.clamp(e.y + ctx.rnd(-1, 1) * Math.min(safe.r, 1100), 50, ctx.W - 50) };
  }

  function updateBot(e, dt) {
    if ((e.think -= dt) <= 0){
      if(!e.heal){
        const i=e.slots.findIndex(s=>s?.type&&s.type!=='med'&&canUse(e,s.type));if(i>=0)useSlot(e,i);
      }
      const w=activeGun(e);
      if(!w||(!w.ammo&&!reserveFor(e,w))){
        const i=e.slots.findIndex(s=>s?.k&&(s.ammo>0||reserveFor(e,s)>0));if(i>=0)selectSlot(e,i);
      }
      botThink(e);
      // Non-swimming contestants choose a land destination and route around
      // coves. Keep the original loot goal so the chest interaction still works.
      if(e.goal&&ctx.landGoal){
        if(!e.goal.chest){
          const q=ctx.landGoal(e.goal);
          // A projected storm goal could fall outside the target circle: use
          // its guaranteed on-land center instead.
          const safe=ctx.zone.to||ctx.zone;
          e.goal=e.urgent&&ctx.dist(q,safe)>safe.r*.8?{x:safe.x,y:safe.y}:{...e.goal,...q};
        }
        e.landDetour=ctx.landRoute?.(e,e.goal)===false?{x:ctx.W/2,y:ctx.W/2}:null;
      }else e.landDetour=null;
    }
    const w=activeGun(e),spec=w&&ctx.GUNS[w.k];
    let ang = null, sp = 165;
    if(e.target&&allied(e,e.target))e.target=null;
    if(e.target&&ctx.lineClear&&(!sight(e,e.target)||(hidden(e.target)&&ctx.dist(e,e.target)>=70)))e.target=null;
    const t = e.target;
    if (t && t.hp > 0 && !e.urgent) {
      const d = ctx.dist(e, t), want = Math.atan2(t.y - e.y, t.x - e.x) + Math.sin(ctx.time * 3 + e.kills + e.skill * 20) * (1 - e.skill) * .35;
      const diff = Math.atan2(Math.sin(want - e.a), Math.cos(want - e.a)); e.a += ctx.clamp(diff, -6 * dt, 6 * dt);
      if (e.hp < 35 && supplyCount(e,"med") && d > 220) ctx.startHeal(e);
      if (spec && (t!==ctx.P||ctx.visibleToPlayer?.(e)!==false) && Math.abs(diff) < .3 && d < spec.spd * spec.life && Math.random() < e.skill) ctx.fire(e);
      const ideal = { double_barrel: 90, dragon_breath: 110, dmr: 340, shotgun: 110, auto: 110, sniper: 380, rocket: 260 }[spec?.model||w?.k] || 240;
      ang = t===ctx.P&&ctx.visibleToPlayer?.(e)===false?want:want + (d > ideal + 60 ? 0 : d < ideal - 60 ? Math.PI : Math.PI / 2 * e.strafe); sp = 130;
    } else {
      if (e.hp < 75 && supplyCount(e,"med") && !e.urgent) ctx.startHeal(e);
      if(w&&w.ammo<spec.mag)ctx.reload(e);
      const goal=e.landDetour||e.goal;
      if (goal && ctx.dist(e, goal) > 10) { ang = Math.atan2(goal.y - e.y, goal.x - e.x); e.a = ang; }
      if (t && t.hp > 0) { e.a = Math.atan2(t.y - e.y, t.x - e.x); if ((t!==ctx.P||ctx.visibleToPlayer?.(e)!==false)&&Math.random() < e.skill * .5) ctx.fire(e); }
    }
    if (ang !== null) {
      if (e.stuck > 0) { e.stuck -= dt; ang += e.side * 1.7; }
      const s = sp * (e.heal ? .6 : 1) * dt;
      if (ctx.move(e, Math.cos(ang) * s, Math.sin(ang) * s) && e.stuck <= 0) { e.stuck = ctx.rnd(.3, .8); e.side = Math.random() < .5 ? -1 : 1; }
    }
  }
  return { hidden, sight, botThink, updateBot };
}

