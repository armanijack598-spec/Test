import assert from 'node:assert/strict';

const noop = () => {};
const globalEvents = new Map();
const canvasEvents = new Map();
const canvasContext = new Proxy({}, { get: (obj, key) => obj[key] ?? noop, set: (obj, key, value) => (obj[key] = value, true) });
const canvas = {
  clientWidth: 900, clientHeight: 700, width: 0, height: 0,
  getContext: () => canvasContext,
  addEventListener: (name, fn) => canvasEvents.set(name, fn),
  getBoundingClientRect: () => ({ left: 0, top: 0 }),
  setPointerCapture: noop
};
const elements = {
  c: canvas,
  card: { style: { display: '' } },
  title: { textContent: '' },
  msg: { textContent: '' },
  go: { textContent: '', addEventListener: (name, fn) => { elements.go[name] = fn; } }
};
globalThis.document = { getElementById: id => elements[id] };
globalThis.window = {};
globalThis.devicePixelRatio = 1;
globalThis.addEventListener = (name, fn) => globalEvents.set(name, fn);
globalThis.matchMedia = () => ({ matches: false });
globalThis.requestAnimationFrame = noop;
globalThis.performance = { now: () => 0 };
globalThis.setTimeout = noop;

const game = await import('../js/game.js');
assert.equal(game.state, 'menu');
assert.equal(game.ents.length, 30, 'expected player plus 29 bots');

window.__lc.start();
assert.equal(game.state, 'play');
assert.equal(game.ents.length, 30);
assert.doesNotThrow(() => window.__lc.draw(), 'first gameplay frame must render after match start');
for (let i = 0; i < 180; i++) {
  window.__lc.step(1 / 60);
  if (i % 30 === 0) assert.doesNotThrow(() => window.__lc.draw(), `gameplay frame ${i} must render`);
}
assert.ok(game.ents.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)));

const chest = game.loot.find(item => item.type === 'chest' && !item.rare);
assert.ok(chest, 'standard chest should spawn');
game.P.x = chest.x; game.P.y = chest.y;
globalEvents.get('keydown')({ code: 'KeyF', ctrlKey: false, metaKey: false, preventDefault: noop });
assert.equal(chest.opened, false, 'chest should require a short opening interaction');
for (let i = 0; i < 50; i++) window.__lc.step(1 / 60);
assert.ok(chest.opened, 'chest should open after the interaction completes');
assert.ok(game.loot.some(item => item.type === 'gun' && item.fromChest), 'opening a chest should create weapon loot');

game.P.rel = 0; game.P.cd = 0;
globalEvents.get('keydown')({ code: 'Space', ctrlKey: false, metaKey: false, preventDefault: noop });
window.__lc.step(1 / 60);
assert.ok(game.P.cd > 0, 'Space should trigger the player firing cooldown');

for (let i = 0; i < 60; i++) window.__lc.step(1 / 60);
assert.equal(game.state, 'play');
console.log('Smoke test passed: boot, match start, bot simulation, chest interaction, and player firing.');


// Verify that a runtime rendering failure is surfaced and does not silently
// kill the animation-frame pump.
const { bootGame } = await import('../js/systems/lifecycle.js');
let scheduledFrame;
const oldRaf = globalThis.requestAnimationFrame;
globalThis.requestAnimationFrame = fn => { scheduledFrame = fn; };
const diagnostic = { title: { textContent: '' }, msg: { textContent: '' }, card: { style: { display: 'none' } }, go: { addEventListener: (name, fn) => { diagnostic.click = fn; } }, state: 'play', newGame: noop, update: noop, draw: () => { throw new Error('intentional-render-test'); } };
bootGame(diagnostic);
const failedFrame = scheduledFrame;
failedFrame(16);
assert.equal(diagnostic.title.textContent, 'Game runtime error');
assert.match(diagnostic.msg.textContent, /intentional-render-test/);
assert.equal(diagnostic.card.style.display, 'flex');
assert.equal(diagnostic.state, 'error');
assert.equal(typeof scheduledFrame, 'function', 'animation loop must continue scheduling after a render error');
globalThis.requestAnimationFrame = oldRaf;

// Restart must discard pending chest interactions from the previous match.
window.__lc.start();
const pending = game.loot.find(item => item.type === 'chest' && !item.rare);
assert.ok(pending);
game.P.x = pending.x; game.P.y = pending.y;
globalEvents.get('keydown')({ code: 'KeyF', ctrlKey: false, metaKey: false, preventDefault: noop });
window.__lc.start();
game.P.x = pending.x; game.P.y = pending.y;
for (let i = 0; i < 50; i++) window.__lc.step(1 / 60);
assert.equal(pending.opened, false, 'restart must discard previous chest interaction');
console.log('Match reset regression passed.');
