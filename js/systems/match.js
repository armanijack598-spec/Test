import { N, TAU } from "../config.js";

import { makeLoadout } from "./inventory.js";
import { rollSupply } from "./loot.js";

export const DISTRICTS = [
  { id:'grove', name:'Copper Grove', x:.23, y:.24, color:'#597f50', radius:760 },
  { id:'yards', name:'Slate Yards', x:.76, y:.24, color:'#87938a', radius:760 },
  { id:'basin', name:'Sunset Basin', x:.24, y:.76, color:'#b6a16e', radius:760 },
  { id:'relay', name:'Northstar Relay', x:.76, y:.76, color:'#647f8d', radius:760 },
  { id:'crossing', name:'Willow Crossing', x:.50, y:.50, color:'#90a36d', radius:660 }
];

export function createMatchSystem(ctx) {
  function start(deployment = "random", skin = "classic") {
    ctx.world.reset();
    ctx.buildings = []; ctx.bushes = []; ctx.loot = []; ctx.shots = []; ctx.fx = []; ctx.feed = []; ctx.time = 0;
    // Houses with doorways, then loose crates.
    for (let i = 0, made = 0; i < 600 && made < 36; i++) {
      const district = DISTRICTS[made % DISTRICTS.length];
      const w = ctx.rnd(180, 280), h = ctx.rnd(160, 240), t = 16;
      // Spread half the buildings through named districts; the rest remain scattered.
      const clustered = made < 24 && i < 420;
      const x = clustered ? district.x * ctx.W + ctx.rnd(-620, 620) - w/2 : ctx.rnd(100, ctx.W - 380);
      const y = clustered ? district.y * ctx.W + ctx.rnd(-620, 620) - h/2 : ctx.rnd(100, ctx.W - 340);
      if (ctx.walls.some(o => x < o.x + o.w + 70 && x + w + 70 > o.x && y < o.y + o.h + 70 && y + h + 70 > o.y)) continue;
      const d = 70, a = (w - d) / 2; made++;
      ctx.buildings.push({x,y,w,h,color:clustered?district.color:"#a8a29a",floor:district.id==="yards"||district.id==="relay"?"stone_floor":"wood_floor"});
      [{x,y,w:a,h:t},{x:x+w-a,y,w:a,h:t},{x,y:y+h-t,w:a,h:t},{x:x+w-a,y:y+h-t,w:a,h:t},{x,y:y+t,w:t,h:h-2*t},{x:x+w-t,y:y+t,w:t,h:h-2*t}].forEach(ctx.addWall);
      const p={x:x+ctx.rnd(45,w-45),y:y+ctx.rnd(45,h-45)};
      if(Math.random()<.65)ctx.loot.push({...p,type:'gun',gun:ctx.gun(ctx.pickGun())});
      if(Math.random()<.18)ctx.loot.push({x:x+w/2,y:y+h/2,type:rollSupply(),count:1});
    }
    for (let i = 0; i < 150; i++) { const s = ctx.rnd(40, 62), p = ctx.freeSpot(); ctx.addWall({ x: p.x - s / 2, y: p.y - s / 2, w: s, h: s, crate: 1, kind:i%4===0?"rock":"crate" }); }
    for (let i = 0; i < 230; i++) ctx.bushes.push({ x: ctx.rnd(40, ctx.W - 40), y: ctx.rnd(40, ctx.W - 40), r: ctx.rnd(30, 52), kind:i%4===0?"tree":"bush" });
    // Consumables and ammo are primarily chest rewards. Only a small subset spawns loose.
    for(let i=0;i<60;i++)ctx.loot.push({...ctx.freeSpot(),type:'gun',gun:ctx.gun(ctx.pickGun())});
    for(let i=0;i<12;i++)ctx.loot.push({...ctx.freeSpot(),type:rollSupply(),count:1});
    for(let i=0;i<20;i++)ctx.loot.push({...ctx.freeSpot(),type:'ammo_box',amount:Math.round(ctx.rnd(18,36))});
    ctx.addChests();
    const names = ['Juniper','Moss','Ace','Vex','Pickle','Rook','Nova','Biscuit','Fang','Echo','Tango','Waffle','Grit','Sable','Zed','Maple','Bruno','Kit','Flint','Onyx','Pepper','Jinx','Cobalt','Hazel','Ridge','Mango','Sprocket','Luna','Dune'];
    ctx.ents = [];
    for (let i = 0; i < N; i++) {
      let p, tries = 0;
      const district = i === 0 && DISTRICTS.find(d => d.id === deployment);
      do {
        p = district ? ctx.world.freeSpotNear(district.x * ctx.W, district.y * ctx.W, 490) : ctx.freeSpot();
      } while (ctx.ents.some(e => ctx.dist(e, p) < 300) && ++tries < 40);
      ctx.ents.push({ ...p, r: 16, hp: 100, armor: 0, ...makeLoadout(ctx.gun('pistol'),!i), cd: 0, rel: 0, heal: 0, a: ctx.rnd(0, TAU), kills: 0,
        bot: i > 0, name: i ? names[i - 1] : 'You', col: i ? `hsl(${(i * 47) % 360} 55% 55%)` : '#ff5a36', think: i ? ctx.rnd(0, .45) : 0, strafe: 1, goal: null, skill: ctx.rnd(.35, .8), seen: 0, stuck: 0, side: 1 });
    }
    ctx.P = ctx.ents[0]; ctx.P.skin=skin==="explorer"?"explorer":"classic"; ctx.cam.x = ctx.P.x; ctx.cam.y = ctx.P.y;
    ctx.input.lock = null;
    for (const k in ctx.input.keys) delete ctx.input.keys[k];
    for (const k in ctx.input.sticks) delete ctx.input.sticks[k];
    ctx.input.mouse.down = false;
    ctx.title.textContent = 'Last Circle';
    ctx.go.textContent = 'Deploy';
    ctx.onStart?.();
    ctx.zone = { x: ctx.W / 2, y: ctx.W / 2, r: ctx.W * .75, from: null, to: null, phase: 0, t: 60, shrinking: false };
    ctx.state = 'play'; ctx.card.style.display = 'none';
  }
  function end(win, place) {
    if (ctx.state !== 'play') return;
    ctx.state = 'over';
    ctx.title.textContent = win ? 'You won!' : 'Eliminated';
    ctx.msg.textContent = `You placed #${place} of ${N} with ${ctx.P.kills} elimination${ctx.P.kills === 1 ? '' : 's'}.`;
    ctx.go.textContent = 'Play again';
    ctx.onEnd?.({win,place,seconds:ctx.time,kills:ctx.P.kills});
    for (const k in ctx.input.sticks) delete ctx.input.sticks[k];
    ctx.input.mouse.down = false;
    ctx.card.style.display = 'flex';
  }
  return { start, end };
}

