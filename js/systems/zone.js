import { clamp } from "../math.js";

export const ZONE_RADII = [2100, 1450, 900, 520, 260, 80];
export const ZONE_SHRINK_SECONDS = 42;

export function createZoneSystem(ctx) {
  function updateZone(dt) {
    const z = ctx.zone;
    if (z.phase >= ZONE_RADII.length) {
      z.t -= dt;
      if (z.t <= 0) z.r = Math.max(0, z.r - 2 * dt);
      return;
    }
    if (!z.to) {
      const nr = ZONE_RADII[z.phase], slack = Math.max(0, Math.min(z.r, ctx.W / 2) - nr), a = ctx.rnd(0, Math.PI * 2), d = ctx.rnd(0, slack * .8);
      z.to = { x: clamp(z.x + Math.cos(a) * d, 200, ctx.W - 200), y: clamp(z.y + Math.sin(a) * d, 200, ctx.W - 200), r: nr };
    }
    z.t -= dt;
    if (!z.shrinking) {
      if (z.t <= 0) { z.shrinking = true; z.t = ZONE_SHRINK_SECONDS; z.from = { x: z.x, y: z.y, r: z.r }; }
    } else {
      const k = clamp(1 - z.t / ZONE_SHRINK_SECONDS, 0, 1);
      for (const p of ['x', 'y', 'r']) z[p] = z.from[p] + (z.to[p] - z.from[p]) * k;
      if (z.t <= 0) { z.shrinking = false; z.phase++; z.to = null; z.t = ZONE_SHRINK_SECONDS; }
    }
  }
  return { updateZone };
}
