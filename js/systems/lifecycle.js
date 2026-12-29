export function bootGame(ctx) {
  let halted = false,accumulator=0;
  function reportError(error) {
    halted = true;
    const detail = error?.stack || error?.message || String(error);
    ctx.title.textContent = 'Game runtime error';
    ctx.msg.textContent = detail;
    ctx.card.style.display = 'flex';
    ctx.state = 'error';
    ctx.onError?.();
  }
  const begin=e=>{
    e.target.blur();
    try { halted = false; accumulator=0; last=performance.now(); ctx.newGame(); }
    catch (error) { reportError(error); }
  };
  ctx.go.addEventListener('click',begin);
  ctx.replay?.addEventListener('click',begin);
  addEventListener('error', event => reportError(event.error || event.message));
  addEventListener('unhandledrejection', event => reportError(event.reason));
  let last = performance.now();
  function loop(now) {
    try {
      if (!halted) {
        const elapsed = Math.max(0,(now-last)/1000);
        last = now;
        if (ctx.state !== 'menu') {
          // Catch up ordinary slow frames. A suspended tab pauses rather
          // than simulating an unbounded backlog on return.
          if(elapsed>.25)accumulator=0;else accumulator+=elapsed;
          while(accumulator>=1/60&&(ctx.state==='play'||ctx.state==='spectate')){ctx.update(1/60);accumulator-=1/60;}
          if(ctx.state!=='play'&&ctx.state!=='spectate')accumulator=0;
          ctx.draw();
        }
      }
    } catch (error) {
      reportError(error);
    } finally {
      // Always keep the frame pump alive; a single bad frame must not silently
      // terminate rendering and leave the player staring at a frozen arena.
      requestAnimationFrame(loop);
    }
  }
  try {
    ctx.newGame();
    ctx.state = 'menu';
    ctx.card.style.display = 'flex';
    ctx.onMenu?.();
    ctx.draw();
  } catch (error) {
    reportError(error);
  }
  requestAnimationFrame(loop);
  return loop;
}
