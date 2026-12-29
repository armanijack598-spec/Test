export function createInventorySystem(ctx) {
  function nearGun(e) {
    let best = null, bd = 64;
    for (const l of ctx.loot) { if (l.type !== 'gun') continue; const d = ctx.dist(e, l); if (d < bd) { bd = d; best = l; } }
    return best;
  }
  function takeGun(e, l) {
    if (!l || l.type !== 'gun' || !l.gun || !ctx.loot.includes(l) || ctx.dist(e, l) > 64) return;
    if (e.guns.length < 2) { e.guns.push(l.gun); e.cur = e.guns.length - 1; ctx.loot.splice(ctx.loot.indexOf(l), 1); }
    else { const old = e.guns[e.cur]; e.guns[e.cur] = l.gun; l.gun = old; }
    e.rel = 0;
  }
  function autoTake(e) {
    for (const l of ctx.loot) {
      if (l.type !== 'gun' || l.gun.k === 'pistol' || ctx.dist(e, l) > 40) continue;
      if (e.guns.length < 2) { takeGun(e, l); return; }
      const i = e.guns.findIndex(w => w.k === 'pistol');
      if (i >= 0) { const old = e.guns[i]; e.guns[i] = l.gun; l.gun = old; if (i === e.cur) e.rel = 0; else e.cur = i; return; }
    }
  }
  return { nearGun, takeGun, autoTake };
}
