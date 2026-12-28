export function bootGame(ctx) {
  ctx.go.addEventListener('click', e => { e.target.blur(); ctx.newGame(); });
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    if (ctx.state !== 'menu') { if (ctx.state === 'play') ctx.update(dt); ctx.draw(); }
    requestAnimationFrame(loop);
  }
  ctx.newGame(); ctx.state = 'menu'; ctx.card.style.display = 'flex'; ctx.draw();
  requestAnimationFrame(loop);
  return loop;
}
