import {allied,matchOutcome} from "./modes.js";
import {activeGun,finishHeal,spendAmmo} from "./inventory.js";
export function createSimulationSystem(ctx) {
  function update(dt) {
    ctx.time += dt;
    ctx.updateChestOpening?.(dt);
    ctx.updateZone(dt);
    for (const e of ctx.ents) {
      if (e.hp <= 0 || !['play','spectate'].includes(ctx.state)) continue;
      e.cd -= dt; e.seen = Math.max(0, e.seen - dt); e.hurtT = Math.max(0, (e.hurtT || 0) - dt);
      e.pickupClock=(e.pickupClock||0)+dt;
      if(e.rel>0&&(e.rel-=dt)<=0){e.rel=0;const w=e.reloadItem;e.reloadItem=null;if(w&&w===activeGun(e)){w.ammo+=spendAmmo(e,w,ctx.GUNS[w.k].mag-w.ammo);}}
      if(e.heal>0&&(e.heal-=dt)<=0&&finishHeal(e))ctx.fx.push({x:e.x,y:e.y,vx:0,vy:-60,t:.5,col:"#8ee36b"});
      for(const timer of ['boost','chill']) if(e[timer]>0)e[timer]=Math.max(0,e[timer]-dt);
      if(e.burstGun){
        if(e.burstGun!==activeGun(e)||e.rel>0)e.burstGun=null;
        else if(e.cd<=0)ctx.fire(e,true);
      }
      e.bot ? ctx.updateBot(e, dt) : ctx.updatePlayer(dt);
      if(e.bot)ctx.updateBotChest?.(e,dt);
      ctx.autoTake(e);
      if (e === ctx.P) ctx.activeChest = ctx.nearbyChest(ctx.P);
      if (Math.hypot(e.x - ctx.zone.x, e.y - ctx.zone.y) > ctx.zone.r) ctx.hurt(e, [2,3,4,6,9,13,18][ctx.zone.phase] * dt);
    }
    const targets=[...ctx.ents,...(ctx.npcs||[])];
    for (let i = ctx.shots.length - 1; i >= 0; i--) {
      const b = ctx.shots[i]; if(b.own?.npc&&b.own.event.cancelled){ctx.shots.splice(i,1);continue;} b.life -= dt; let dead = b.life <= 0;
      for (let k = 0; k < 3 && !dead; k++) {
        const x=b.x,y=b.y,tx=x+b.vx*dt/3,ty=y+b.vy*dt/3;
        const wallT=ctx.traceWall?.(x,y,tx,ty,2)??(ctx.hitsWall(tx,ty,2)?1:Infinity);
        let first=wallT,target=null;
        const dx=tx-x,dy=ty-y,a=dx*dx+dy*dy;
        for(const e of targets){
          if(e===b.own||allied(e,b.own)||e.hp<=0||(e===ctx.P&&!e.bot&&b.playerVisibleAtFire===false))continue;
          const ox=x-e.x,oy=y-e.y,c=ox*ox+oy*oy-e.r*e.r,q=ox*dx+oy*dy;
          const discriminant=q*q-a*c;
          const t=c<=0?0:a>0&&discriminant>=0?(-q-Math.sqrt(discriminant))/a:Infinity;
          if(t>=0&&t<=1&&t<first){first=t;target=e;}
        }
        if(target){
          b.x=x+dx*first;b.y=y+dy*first;
          if(b.slow&&!target.shielded&&!b.boom)target.chill=Math.max(target.chill||0,b.slow);
          if(!b.boom){if(ctx.impact)ctx.impact(target,b);else ctx.hurt(target,b.dmg,b.own,b.crit);}
          dead=true;ctx.fx.push({x:b.x,y:b.y,vx:ctx.rnd(-60,60),vy:ctx.rnd(-60,60),t:.25,col:'#fff'});break;
        }
        if(wallT<=1){const t=Math.max(0,wallT-1e-5);b.x=x+dx*t;b.y=y+dy*t;dead = true; ctx.fx.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: .15, col: '#fff' }); break; }
        b.x=tx;b.y=ty;
      }
      if (dead) { ctx.shots.splice(i, 1); if (b.boom) ctx.explode(b); }
    }
    // Resolve after every damage source in this tick, including projectiles
    // that remain in flight after their owner is eliminated.
    if(ctx.state==='play'){
      const outcome=matchOutcome(ctx.ents,ctx.P);
      if(outcome)ctx.end?.(outcome.win,outcome.place,outcome.draw||undefined);
    }
    for (let i = ctx.fx.length - 1; i >= 0; i--) { const f = ctx.fx[i]; f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.t <= 0) ctx.fx.splice(i, 1); }
    for (let i = ctx.feed.length - 1; i >= 0; i--) if ((ctx.feed[i].t -= dt) <= 0) ctx.feed.splice(i, 1);
  }
  return { update };
}

