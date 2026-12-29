export function createSimulationSystem(ctx) {
  function update(dt) {
    ctx.time += dt;
    ctx.updateChestOpening?.(dt);
    ctx.updateZone(dt);
    for (const e of ctx.ents) {
      if (e.hp <= 0 || !['play','spectate'].includes(ctx.state)) continue;
      e.cd -= dt; e.seen = Math.max(0, e.seen - dt); e.hurtT = Math.max(0, (e.hurtT || 0) - dt);
      if (e.rel > 0 && (e.rel -= dt) <= 0) { e.rel = 0; const w = e.guns[e.cur]; w.ammo = ctx.GUNS[w.k].mag; }
      if (e.heal > 0 && (e.heal -= dt) <= 0) { e.heal = 0; e.meds--; ctx.fx.push({ x: e.x, y: e.y, vx: 0, vy: -60, t: .5, col: '#8ee36b' }); e.hp = Math.min(100, e.hp + 55); }
      for(const timer of ['boost','chill']) if(e[timer]>0)e[timer]=Math.max(0,e[timer]-dt);
      if(e.burstGun){
        if(e.burstGun!==e.guns[e.cur]||e.rel>0)e.burstGun=null;
        else if(e.cd<=0)ctx.fire(e,true);
      }
      e.bot ? ctx.updateBot(e, dt) : ctx.updatePlayer(dt);
      if(e.bot)ctx.updateBotChest?.(e,dt);
      ctx.autoTake(e);
      if (e === ctx.P) ctx.activeChest = ctx.nearbyChest(ctx.P);
      for (let i = ctx.loot.length - 1; i >= 0; i--) {
        const l = ctx.loot[i]; if (ctx.dist(e, l) > 48) continue;
        if(applySupply(e,l.type,ctx.GUNS)){ctx.loot.splice(i,1);continue}
        if (l.type === 'med' && e.meds < 4) { e.meds++; ctx.loot.splice(i, 1); }
        else if (l.type === 'armor' && e.armor <= 85) { e.armor = Math.min(100, e.armor + 50); ctx.loot.splice(i, 1); }
      }
      if (Math.hypot(e.x - ctx.zone.x, e.y - ctx.zone.y) > ctx.zone.r) ctx.hurt(e, [2,3,4,6,9,13,18][ctx.zone.phase] * dt);
    }
    for (let i = ctx.shots.length - 1; i >= 0; i--) {
      const b = ctx.shots[i]; b.life -= dt; let dead = b.life <= 0;
      for (let k = 0; k < 3 && !dead; k++) {
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
        if (ctx.hitsWall(b.x, b.y, 2)) { dead = true; ctx.fx.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: .15, col: '#fff' }); break; }
        for (const e of ctx.ents) if (e !== b.own && e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r) {
          if(b.slow)e.chill=b.slow;
          if (!b.boom) ctx.hurt(e, b.dmg, b.own, b.crit);
          dead = true; ctx.fx.push({ x: b.x, y: b.y, vx: ctx.rnd(-60, 60), vy: ctx.rnd(-60, 60), t: .25, col: '#fff' }); break;
        }
      }
      if (dead) { ctx.shots.splice(i, 1); if (b.boom) ctx.explode(b); }
    }
    for (let i = ctx.fx.length - 1; i >= 0; i--) { const f = ctx.fx[i]; f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.t <= 0) ctx.fx.splice(i, 1); }
    for (let i = ctx.feed.length - 1; i >= 0; i--) if ((ctx.feed[i].t -= dt) <= 0) ctx.feed.splice(i, 1);
  }
  return { update };
}


export function applySupply(e,type,guns){
  switch(type){
    case 'bandage':
      if(e.hp>65)return false;
      e.hp=Math.min(75,e.hp+20);break;
    case 'shield_small':case 'shield_large':case 'repair': {
      const cap=type==='shield_small'?50:100;
      if(cap-e.armor<15 || (type==='repair'&&!e.armor))return false;
      e.armor=Math.min(cap,e.armor+({shield_small:25,shield_large:75,repair:40})[type]);break;
    }
    case 'adrenaline':
      if(e.boost>0)return false;
      e.boost=6;break;
    case 'ammo_box':
      if(e.guns.every(w=>w.ammo===guns[w.k].mag))return false;
      for(const w of e.guns)w.ammo=guns[w.k].mag;
      e.rel=0;break;
    default:return false;
  }
  return true;
}
