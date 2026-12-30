import {allied} from "./modes.js";
import { activeGun } from "./inventory.js";

export function createPlayerSystem(ctx) {
  function findTarget() {
    const weapon=activeGun(ctx.P);if(!weapon)return null;
    const G=ctx.GUNS[weapon.k],reach=Math.min(G.spd*G.life,G.scope?650:480);
    let best = null, bd = Infinity;
    for (const o of [...ctx.ents,...(ctx.npcs||[])]) {
      if (o === ctx.P || allied(o,ctx.P) || o.hp <= 0 || o.shielded) continue;
      const d = ctx.dist(ctx.P, o);
      if (d > reach || (ctx.hidden(o) && d > 70) || Math.abs(o.x - ctx.P.x) * ctx.zoom > ctx.W_ / 2 || Math.abs(o.y - ctx.P.y) * ctx.zoom > ctx.H_ / 2 || !ctx.sight(ctx.P, o)) continue;
      const score = o === ctx.input.lock ? d - 60 : d;
      if (score < bd) { bd = score; best = o; }
    }
    return best;
  }

  function updatePlayer(dt) {
    if(ctx.inventoryOpen?.()){ctx.input.lock=null;return;}
    let x = (ctx.input.keys.KeyD || ctx.input.keys.ArrowRight ? 1 : 0) - (ctx.input.keys.KeyA || ctx.input.keys.ArrowLeft ? 1 : 0);
    let y = (ctx.input.keys.KeyS || ctx.input.keys.ArrowDown ? 1 : 0) - (ctx.input.keys.KeyW || ctx.input.keys.ArrowUp ? 1 : 0);
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    if (ctx.input.sticks.move) { x = ctx.input.sticks.move.x; y = ctx.input.sticks.move.y; }
    const sp = 190 * (ctx.P.heal ? .85 : 1) * dt;
    ctx.move(ctx.P, x * sp, y * sp);
    const s = ctx.input.sticks.aim, drag = s && Math.hypot(s.x, s.y) > .35;
    ctx.input.lock = ctx.input.autoAim && !drag ? findTarget() : null;
    if (ctx.input.lock) ctx.P.a = Math.atan2(ctx.input.lock.y - ctx.P.y, ctx.input.lock.x - ctx.P.x);
    else if (drag) ctx.P.a = Math.atan2(s.y, s.x);
    else if (!ctx.input.touchUI) ctx.P.a = Math.atan2((ctx.input.mouse.y - ctx.H_ / 2) / ctx.zoom + ctx.cam.y - ctx.P.y, (ctx.input.mouse.x - ctx.W_ / 2) / ctx.zoom + ctx.cam.x - ctx.P.x);
    else if (x || y) ctx.P.a = Math.atan2(y, x);
    if (s?.fire || ctx.input.keys.Space || (!ctx.input.touchUI && ctx.input.mouse.down)) ctx.fire(ctx.P);
  }
  return { updatePlayer, findTarget };
}
