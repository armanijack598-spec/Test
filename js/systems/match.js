import { modeFor } from "./modes.js";
import { TAU,AMMO_IDS,AMMO_TYPES,ammoDrop } from "../config.js";

import { makeLoadout } from "./inventory.js";
import { rollSupply } from "./loot.js";

import {DISTRICTS,buildPOILayout,districtAt} from './pois.js';
export {DISTRICTS} from './pois.js';

export function createMatchSystem(ctx) {
  function start(deployment = "random", cosmeticColor = "#ff5a36", modeId="solo", cosmetics={}) {
    const mode=modeFor(modeId);ctx.world.reset();
    ctx.buildings = []; ctx.bushes = []; ctx.loot = []; ctx.shots = []; ctx.fx = []; ctx.feed = []; ctx.time = 0;
    const layout=buildPOILayout({W:ctx.W,addWall:ctx.addWall,buildings:ctx.buildings,bushes:ctx.bushes});
    ctx.mapLayout=layout;
    const outside=p=>!layout.sites.some(d=>p.x>d.x0-85&&p.x<d.x0+d.w+85&&p.y>d.y0-85&&p.y<d.y0+d.h+85);
    const offRoad=p=>!layout.roads.some(r=>p.x>r.x-35&&p.x<r.x+r.w+35&&p.y>r.y-35&&p.y<r.y+r.h+35);
    const clear=(p,r=30)=>!ctx.world.hitsWall(p.x,p.y,r);
    function spot(predicate=()=>true,spacing=32){
      for(let n=0;n<350;n++){const p=ctx.world.freeSpot();if(clear(p,spacing)&&predicate(p))return p;}
      for(let y=90;y<ctx.W-90;y+=85)for(let x=90;x<ctx.W-90;x+=85){const p={x,y};if(clear(p,spacing)&&predicate(p))return p;}
      throw new Error('Map has no valid placement spot');
    }
    // Loose scenery belongs in the spaces between the handcrafted POIs.
    for(let i=0;i<110;i++){
      const s=ctx.rnd(40,62),p=spot(p=>outside(p)&&offRoad(p),s*.75+18);
      ctx.addWall({x:p.x-s/2,y:p.y-s/2,w:s,h:s,crate:1});
    }
    for(let i=0;i<195;i++){
      const p=spot(p=>outside(p)&&offRoad(p),50);
      ctx.bushes.push({...p,r:ctx.rnd(30,48)});
    }
    const used=[],far=(p,d=78)=>used.every(q=>ctx.dist(p,q)>=d);
    const takeAnchor=(id,inside=false)=>{
      const pool=layout.lootAnchors.filter(p=>p.poi===id&&(!inside||p.inside)&&clear(p,32)&&far(p));
      if(!pool.length)return null;
      const p=pool[Math.floor(ctx.rnd(0,pool.length))%pool.length];used.push(p);return p;
    };
    // Same chest budget as the previous build; the majority now live in identifiable POIs.
    const chestSpots=[];
    for(const d of DISTRICTS)for(let i=0;i<d.chests;i++){
      const p=takeAnchor(d.id)||spot(p=>districtAt(p.x,p.y,ctx.W)?.id===d.id&&far(p),36);
      if(!used.includes(p))used.push(p);
      chestSpots.push({...p,poi:d.id,rare:false});
    }
    while(chestSpots.length<78){
      const p=spot(p=>outside(p)&&far(p,100),35);used.push(p);chestSpots.push({...p,rare:false});
    }
    const rareSite=DISTRICTS[Math.floor(ctx.rnd(0,DISTRICTS.length))%DISTRICTS.length];
    const rare=takeAnchor(rareSite.id)||spot(p=>districtAt(p.x,p.y,ctx.W)?.id===rareSite.id&&far(p),38);
    if(!used.includes(rare))used.push(rare);chestSpots.push({...rare,poi:rareSite.id,rare:true});
    ctx.addChests(chestSpots);
    // Floor loot stays plentiful but supplies and reserve ammo remain primarily in chests.
    for(let i=0;i<80;i++){
      const d=DISTRICTS[i%DISTRICTS.length];
      const p=(i<27&&takeAnchor(d.id,true))||spot(p=>far(p,48)&&(i<40?districtAt(p.x,p.y,ctx.W)?.id===d.id:outside(p)),24);
      if(!used.includes(p))used.push(p);ctx.loot.push({...p,type:'gun',gun:ctx.gun(ctx.pickGun())});
    }
    for(let i=0;i<12;i++){const p=spot(p=>far(p,55),25);used.push(p);ctx.loot.push({...p,type:rollSupply(),count:1});}
    for(let i=0;i<49;i++){const p=spot(p=>far(p,55),25),id=AMMO_IDS[i%AMMO_IDS.length],a=AMMO_TYPES[id];used.push(p);ctx.loot.push({...p,...ammoDrop(id,Math.round(ctx.rnd(a.min,a.max)))});}
    const names = ['Juniper','Moss','Ace','Vex','Pickle','Rook','Nova','Biscuit','Fang','Echo','Tango','Waffle','Grit','Sable','Zed','Maple','Bruno','Kit','Flint','Onyx','Pepper','Jinx','Cobalt','Hazel','Ridge','Mango','Sprocket','Luna','Dune'];
    ctx.ents = [];
    for (let i = 0; i < mode.count; i++) {
      const team=mode.boss?(i===0?0:1):Math.floor(i/mode.size),leader=!mode.boss&&mode.size>1?ctx.ents.find(e=>e.team===team):null;
      let p, tries = 0;
      const district = leader?null:i === 0 ? DISTRICTS.find(d => d.id === deployment) : i%3!==0 ? DISTRICTS[(i-1-Math.floor(i/3))%DISTRICTS.length] : null;
      const valid=q=>clear(q,30)&&ctx.ents.every(e=>ctx.dist(e,q)>=(leader&&e.team===team?70:250))&&(!district||Math.hypot(q.x-district.x*ctx.W,q.y-district.y*ctx.W)<=490)&&(!leader||ctx.dist(leader,q)<=460);
      while(tries++<40){
        const q=leader?ctx.world.freeSpotNear(leader.x,leader.y,460):district?ctx.world.freeSpotNear(district.x*ctx.W,district.y*ctx.W,490):ctx.freeSpot();
        if(valid(q)){p=q;break;}
      }
      if(!p){
        // Maintain safe spacing even when the random search is exhausted.
        for(let y=90;y<ctx.W-90&&!p;y+=50)for(let x=90;x<ctx.W-90;x+=50){
          if(valid({x,y})){p={x,y};break;}
        }
      }
      if(!p&&i>0)p=spot(q=>ctx.ents.every(e=>ctx.dist(e,q)>=(leader&&e.team===team?70:250)),30);
      if(!p)throw new Error('No valid deployment position');
      ctx.ents.push({ ...p, team, r: 16, hp: 100, armor: 0, ...makeLoadout(ctx.gun('pistol'),!i), cd: 0, rel: 0, heal: 0, a: ctx.rnd(0, TAU), kills: 0,
        bot: i > 0, name: i ? names[i - 1] : 'You', col: i ? `hsl(${(i * 47) % 360} 55% 55%)` : '#ff5a36', think: i ? ctx.rnd(0, .45) : 0, strafe: 1, goal: null, skill: ctx.rnd(.35, .8), seen: 0, stuck: 0, side: 1 });
    }
    ctx.P = ctx.ents[0]; ctx.P.col=cosmeticColor;ctx.P.cosmetics=cosmetics;
    if(mode.boss){ctx.P.hp=ctx.P.maxHp=600;ctx.P.armor=100;ctx.P.juggernaut=true;ctx.P.slots[0]=ctx.gun("rifle_legendary");ctx.P.slots[2]=ctx.gun("lmg_epic");ctx.P.ammoReserve.medium=150;} ctx.cam.x = ctx.P.x; ctx.cam.y = ctx.P.y;
    ctx.input.lock = null;
    for (const k in ctx.input.keys) delete ctx.input.keys[k];
    for (const k in ctx.input.sticks) delete ctx.input.sticks[k];
    ctx.input.mouse.down = false;
    ctx.title.textContent = 'Last Circle';
    ctx.go.textContent = 'Deploy';
    ctx.onStart?.();
    ctx.zone = { x: ctx.W / 2, y: ctx.W / 2, r: ctx.W * .75, from: null, to: null, phase: 0, t: mode.steady?10:mode.blitz?25:60, shrinking: false, steady:!!mode.steady, blitz:!!mode.blitz };
    ctx.state = 'play'; ctx.card.style.display = 'none';
  }
  function end(win, place, draw=false) {
    if (ctx.state !== 'play') return;
    ctx.state = 'over';
    ctx.title.textContent = draw ? 'Draw' : win ? 'You won!' : 'Eliminated';
    ctx.msg.textContent = `You placed #${place} of ${new Set(ctx.ents.map(e=>e.team??e)).size} ${new Set(ctx.ents.map(e=>e.team??e)).size<ctx.ents.length?"teams":"contestants"} with ${ctx.P.kills} elimination${ctx.P.kills === 1 ? '' : 's'}.`;
    ctx.go.textContent = 'Play again';
    ctx.onEnd?.({win,place,draw,seconds:ctx.time,kills:ctx.P.kills});
    for (const k in ctx.input.sticks) delete ctx.input.sticks[k];
    ctx.input.mouse.down = false;
    ctx.card.style.display = 'flex';
  }
  return { start, end };
}

