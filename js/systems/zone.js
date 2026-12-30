import { W } from "../config.js";
import { clamp } from "../math.js";

export const ZONE_RADII = [W*.42, W*.27, W*.15, 900, 360, 80];
export const ZONE_SHRINK_SECONDS = 42;

export function createZoneSystem(ctx) {
  function updateZone(dt) {
    const z = ctx.zone,radii=z.radii||ZONE_RADII,shrink=z.phase<2&&!z.radii?(z.blitz?42:72):z.blitz?24:ZONE_SHRINK_SECONDS;
    if (z.phase >= radii.length) {
      z.t -= dt;
      if (z.t <= 0) z.r = Math.max(0, z.r - 2 * dt);
      return;
    }
    if (!z.to) {
      if(z.r<radii[z.phase])return; // Already smaller than this scheduled target.
      const nr=radii[z.phase],slack=Math.max(0,Math.min(z.r,ctx.W/2)-nr);
      const valid=p=>Math.hypot(p.x-z.x,p.y-z.y)+nr<=z.r+1e-6&&ctx.clearCenter?.(p)!==false;
      for(let i=0;i<80;i++){
        const a=ctx.rnd(0,Math.PI*2),d=ctx.rnd(0,slack*.8);
        const p={x:clamp(z.x+Math.cos(a)*d,200,ctx.W-200),y:clamp(z.y+Math.sin(a)*d,200,ctx.W-200),r:nr};
        if(valid(p)){z.to=p;break;}
      }
      if(!z.to){
        // Deterministic fallback inside the previous circle.
        for(let r=0;r<=z.r-nr&&!z.to;r+=20)for(let j=0;j<24;j++){
          const a=j*Math.PI/12,p={x:clamp(z.x+Math.cos(a)*r,200,ctx.W-200),y:clamp(z.y+Math.sin(a)*r,200,ctx.W-200),r:nr};
          if(valid(p)){z.to=p;break;}
        }
        if(!z.to)throw new Error('No navigable center for the next safe zone');
      }
    }
    z.t -= dt;
    if (!z.shrinking) {
      if (z.t <= 0) { z.shrinking = true; z.t = shrink; z.from = { x: z.x, y: z.y, r: z.r }; }
    } else {
      const k = clamp(1 - z.t / shrink, 0, 1);
      for (const p of ['x', 'y', 'r']) z[p] = z.from[p] + (z.to[p] - z.from[p]) * k;
      if (z.t <= 0) { z.shrinking = false; z.phase++; z.to = null; z.t = z.steady?0:Math.min(shrink,42); }
    }
  }
  return { updateZone };
}
