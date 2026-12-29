export function createInputSystem(ctx) {
  const keys = {}, mouse = { x: 0, y: 0, down: false }, sticks = {};
  let autoAim = true, lock = null, pressed = { id: '', t: -9 }, touchUI = matchMedia('(pointer:coarse)').matches;
  const pos = ev => { const r = ctx.cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  function toggleAim() { autoAim = !autoAim; lock = null; }

  addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey) return;
    keys[ev.code] = true;
    if (ctx.state !== 'play') return;
    if(ev.code==='KeyM'&&!ctx.inventoryOpen?.()){ev.preventDefault();if(!ev.repeat)ctx.toggleMap?.();return;}
    if(ctx.mapOpen?.()){if(ev.code==='Escape')ctx.toggleMap?.(false);return;}
    if(ev.code==='KeyI'){ev.preventDefault();if(!ev.repeat)ctx.toggleInventory();return;}
    if(ctx.inventoryOpen?.()){if(ev.code==='Escape')ctx.toggleInventory();return;}
    if (ev.code === 'F2') { ev.preventDefault(); ctx.toggleSpawnMenu?.(); return; }
    if (ev.code === 'Escape') { ctx.toggleSpawnMenu?.(false); return; }
    if (ev.code.startsWith('Arrow') || ev.code === 'Space') ev.preventDefault();
    if(ev.code==='KeyU'&&!ev.repeat)ctx.useSelected?.(ctx.P);
    if (ev.code === 'KeyH') ctx.startHeal(ctx.P);
    if (ev.code === 'KeyQ') ctx.swap(ctx.P);
    if (ev.code === 'KeyR') ctx.reload(ctx.P);
    if(/^Digit[1-5]$/.test(ev.code))ctx.selectSlot(ctx.P,Number(ev.code.slice(-1))-1);
    if (ev.code === 'KeyT') toggleAim();
    if (ev.code === 'KeyF') { const c = ctx.nearbyChest(ctx.P); if (c) ctx.openChest(c); }
    if (ev.code === 'KeyE') { const l = ctx.nearGun(ctx.P); if (l) ctx.takeGun(ctx.P, l); }
  });
  addEventListener('keyup', ev => { keys[ev.code] = false; });
  addEventListener('blur', () => { for (const k in keys) delete keys[k]; for(const k in sticks)delete sticks[k]; mouse.down = false; lock=null; });
  ctx.cv.addEventListener('pointerdown', ev => {
    ev.preventDefault(); if (ctx.state !== 'play'||ctx.inventoryOpen?.()) return;
    const p = pos(ev);
    const b = ctx.getButtons().find(b => p.x > b.x - 8 && p.x < b.x + b.w + 8 && p.y > b.y - 6 && p.y < b.y + b.h + 6);
    if(ctx.mapOpen?.()&&!['mapClose','mapPin'].includes(b?.id))return;
    if (b) {
      pressed = { id: b.id, t: ctx.time };
      if (b.id === 'fire') {
        try { ctx.cv.setPointerCapture(ev.pointerId); } catch (e) {}
        if (ev.pointerType !== 'mouse') touchUI = true;
        sticks.aim = { id: ev.pointerId, ox: p.x, oy: p.y, x: 0, y: 0, fire: true };
      } else b.act(p);
      return;
    }
    try { ctx.cv.setPointerCapture(ev.pointerId); } catch (e) {}
    if (ev.pointerType === 'mouse') { touchUI = false; Object.assign(mouse, p, { down: true }); }
    else {
      touchUI = true;
      const side = p.x < ctx.W_ / 2 ? 'move' : 'aim';
      if (side === 'aim' && sticks.aim?.fire) return;
      sticks[side] = { id: ev.pointerId, ox: p.x, oy: p.y, x: 0, y: 0 };
    }
  });
  ctx.cv.addEventListener('pointermove', ev => {
    const p = pos(ev);
    if (ev.pointerType === 'mouse') { mouse.x = p.x; mouse.y = p.y; return; }
    for (const k in sticks) {
      const s = sticks[k]; if (s.id !== ev.pointerId) continue;
      let x = (p.x - s.ox) / 50, y = (p.y - s.oy) / 50;
      const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
      s.x = x; s.y = y;
    }
  });
  const up = ev => {
    if (ev.pointerType === 'mouse') mouse.down = false;
    for (const k in sticks) if (sticks[k].id === ev.pointerId) delete sticks[k];
  };
  ctx.cv.addEventListener('pointerup', up);
  ctx.cv.addEventListener('pointercancel', up);
  ctx.cv.addEventListener('wheel', ev => { ev.preventDefault(); if(ctx.state==='play'&&!ctx.inventoryOpen?.()&&!ctx.mapOpen?.()&&ctx.P.cd<=0)ctx.swap(ctx.P,ev.deltaY<0?-1:1); }, { passive: false });
  ctx.cv.addEventListener('contextmenu', ev => ev.preventDefault());
  return {
    keys, mouse, sticks,
    get autoAim() { return autoAim; }, get lock() { return lock; }, set lock(v) { lock = v; },
    get pressed() { return pressed; }, get touchUI() { return touchUI; }, toggleAim
  };
}
