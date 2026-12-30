import {EXOTIC_EVENTS} from '../config.js';
const TAU=Math.PI*2;

// Distinct fictional energy patterns. Each pulse has a visible windup;
// staggered pulses never reacquire/teleport their aim during the warning.
const ring=(count,phase=0)=>Array.from({length:count},(_,i)=>phase+i*TAU/count);
const pulse=(angles,dmg,speed=440,wait=.38,slow=0)=>({angles,dmg,speed,wait,slow});
const style=(label,windup,recovery,range,pace,ideal,waves)=>({label,windup,recovery,range,pace,ideal,waves});
export const BOSS_STYLES=Object.freeze({
 solar_cannon:style('Solar flare',.65,2.1,390,78,180,[pulse([-.36,-.18,0,.18,.36],7),pulse([-.27,-.09,.09,.27],7,420,.52)]),
 frostbite:style('Frost sweep',.78,2.6,360,63,220,[pulse([-.28,0,.28],8,330,.4,1.4),pulse([-.14,.14],8,330,.62,1.4)]),
 void_reaper:style('Rift rings',.8,2.8,370,63,150,[pulse(ring(8),9,390),pulse(ring(8,TAU/16),8,390,.65)]),
 thunderstrike:style('Skybolt',1.05,2.65,435,95,300,[pulse([0],22,610),pulse([-.19,.19],9,500,.55)]),
 dragon_breath:style('Cinder spiral',.7,2.1,330,102,110,[pulse([-.5,-.25,0,.25,.5],6,370),pulse([-.38,-.12,.12,.38],6,400,.42),pulse([-.25,0,.25],6,430,.42)]),
 aether_bloom:style('Bloom petals',.85,2.4,390,72,235,[pulse(ring(6),8,355),pulse([-.35,0,.35],11,410,.65)]),
 phase_bloom:style('Mirage cross',.75,2.5,400,90,245,[pulse([0,TAU/4,TAU/2,TAU*3/4],11,450),pulse([TAU/8,TAU*3/8,TAU*5/8,TAU*7/8],10,450,.57),pulse([0],13,490,.48)])
});
const convoyStyle=style('Cargo pulse',.75,2.8,350,80,0,[pulse([-.25,0,.25],7)]);
const escortStyle=style('Escort pulse',.8,3.1,330,80,0,[pulse([-.08,.08],5)]);
const profile=n=>n.role==='boss'?BOSS_STYLES[n.event.def.weapon]:n.role==='escort'?escortStyle:convoyStyle;

// Modest scaling for teams; shortened matches get lower integrity so
// encounters can still be finished before the storm. Juggernaut stays capped.
export function encounterScale(mode={}){
 return (mode.blitz ? .82 : mode.steady ? .92 : 1)*(mode.boss?1:1+.07*Math.max(0,Math.min(3,(mode.size||1)-1)));
}
function routeMetrics(points){
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
 return lengths;
}
function routePoint(e,d){
 const r=e.route,l=e.lengths;d=Math.max(0,Math.min(l.at(-1),d));
 let lo=0,hi=l.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(l[m]<=d)lo=m;else hi=m;}
 const a=r[lo],b=r[hi],t=(d-l[lo])/Math.max(.001,l[hi]-l[lo]);
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,a:Math.atan2(b.y-a.y,b.x-a.x)};
}
export function chooseEncounters({random=Math.random,practice=false,boss=false,eligible=()=>true}={}){
 const pool=EXOTIC_EVENTS.filter(eligible);
 if(practice)return [...pool];
 const picked=[];
 for(const [kind,count] of [['boss',boss?1:4],['convoy',boss?1:2]]){
   const options=pool.filter(r=>r.kind===kind);
   for(let i=0;i<count&&options.length;i++){
     const distinct=options.filter(r=>!picked.some(p=>p.poi===r.poi));
     const list=distinct.length?distinct:options;
     const r=list[Math.min(list.length-1,Math.floor(random()*list.length))];
     picked.push(r);options.splice(options.indexOf(r),1);
   }
 }
 return picked;
}
// Sample road centerlines, retaining contiguous, collision-safe segments.
// NPCs stay outside the contestant roster and never count towards placement.
export function roadPatrol(routes,site,clear,safe,used=new Set()){
 const ordered=[...routes].sort((a,b)=>Math.min(...a.points.map(p=>Math.hypot(p.x-site.cx,p.y-site.cy)))-Math.min(...b.points.map(p=>Math.hypot(p.x-site.cx,p.y-site.cy))));
 let best=null;
 for(const road of ordered){
   if(used.has(road.id))continue;
   let run=[];
   const finish=()=>{if(run.length>=26&&routeMetrics(run).at(-1)>=320&&(!best||run.length>best.points.length))best={id:road.id,points:run};run=[];};
   for(let i=1;i<road.points.length;i++){
     const a=road.points[i-1],b=road.points[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/20));
     for(let j=i===1?0:1;j<=n;j++){
       const p={x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n};
       if(!safe(p)||!clear(p,30)||run.length&&!clear(p,30,run.at(-1))){finish();continue;}
       run.push(p);
     }
   }
   finish();if(best)return best;
 }
 return null;
}
export function createEncounterSystem(ctx){
 let events=[],npcs=[];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const safe=p=>dist(p,ctx.zone())<ctx.zone().r-45;
 const active=e=>!e.cancelled&&!e.defeated&&ctx.time()>=e.activeAt;
 const clear=(p,r,from)=>!ctx.hitsWall(p.x,p.y,r)&&(!from||ctx.clearPath(from,p,r));
 const notify=s=>ctx.notify?.(s);
 function actor(event,p,role,hp,r,routeIndex=0){
   return {...p,event,role,name:role==='escort'?'Escort drone':event.def.title,npc:true,team:'world-events',bot:true,hp,maxHp:hp,armor:0,r,seen:1,col:event.def.color,a:0,kills:0,cooldown:1.2,windup:0,chill:0,routeIndex,dir:1,active:false};
 }
 function reset(defs,layout){
   events=[];npcs=[];const used=new Set(),homes=[];
   for(const def of defs){
     const site=layout.sites.find(s=>s.id===def.poi);if(!site)continue;
     const e={def,activeAt:def.activeAt*(ctx.mode()?.blitz ? .55 : ctx.mode()?.steady ? .8 : 1),defeated:false,cancelled:false,announced:false};
     // The armored transport runs on a real continuous road, with two drones.
     if(def.kind==='convoy'){
       const patrol=roadPatrol(layout.roadRoutes,site,clear,safe,used);if(!patrol)continue;
       used.add(patrol.id);e.route=patrol.points;
       e.lengths=routeMetrics(e.route);e.distance=Math.min(170,e.lengths.at(-1)/2);e.direction=1;
       const hp=encounterScale(ctx.mode());
       e.carrier=actor(e,routePoint(e,e.distance),'carrier',Math.round(def.hp*hp),29);
       e.members=[e.carrier,actor(e,routePoint(e,e.distance-80),'escort',Math.round(145*hp),17),actor(e,routePoint(e,e.distance+80),'escort',Math.round(145*hp),17)];
       e.members.forEach((n,i)=>n.formationOffset=[0,-80,80][i]);
       e.carrier.shielded=true;
     }else{
       let home=null;
       for(let i=0;i<96;i++){
         const a=i*TAU/17,r=180+Math.floor(i/17)*50,p={x:site.cx+Math.cos(a)*r,y:site.cy+Math.sin(a)*r};
         if(safe(p)&&clear(p,32)&&homes.every(h=>dist(h,p)>150)){home=p;break;}
       }
       if(!home)continue;homes.push(home);e.home=home;
       e.carrier=actor(e,home,'boss',Math.round(def.hp*encounterScale(ctx.mode())),30);
       e.members=[e.carrier];
     }
     events.push(e);npcs.push(...e.members);
   }
 }
 function advance(n,p,speed,dt){
   const d=dist(n,p);if(d<1)return true;
   const step=Math.min(d,speed*dt*(n.chill>0?.75:1)),a=Math.atan2(p.y-n.y,p.x-n.x);
   n.a=a;
   for(const offset of [0,.85,-.85,1.6,-1.6]){
     const q={x:n.x+Math.cos(a+offset)*step,y:n.y+Math.sin(a+offset)*step};
     if(safe(q)&&clear(q,n.r,n)){n.x=q.x;n.y=q.y;return offset===0&&d<=step+1;}
   }
   return false;
 }
 // All living convoy members use one arc-length clock. At a corner or
 // turnaround they maintain their slots, instead of independently reversing.
 function patrol(e,dt){
   const living=e.members.filter(n=>n.hp>0);
   const speed=living.some(n=>n.chill>0)?60:80;
   const min=-Math.min(...living.map(n=>n.formationOffset)),max=e.lengths.at(-1)-Math.max(...living.map(n=>n.formationOffset));
   const attempt=dir=>{
     const d=e.distance+dir*speed*dt;if(d<min||d>max)return false;
     const positions=living.map(n=>routePoint(e,d+n.formationOffset));
     if(!positions.every((p,i)=>safe(p)&&clear(p,living[i].r,living[i])))return false;
     e.distance=d;e.direction=dir;
     living.forEach((n,i)=>{const p=positions[i];n.x=p.x;n.y=p.y;n.a=p.a+(dir<0?Math.PI:0);});
     return true;
   };
   if(!attempt(e.direction))attempt(-e.direction);
 }
 function target(n){
   const range=profile(n).range;
   return ctx.contestants().filter(t=>t.hp>0&&dist(n,t)<range&&ctx.lineClear(n,t)&&(t!==ctx.player()||ctx.visible(n))).sort((a,b)=>dist(a,n)-dist(b,n))[0];
 }
 function attack(n,t,dt){
   const spec=profile(n);
   n.cooldown=Math.max(0,n.cooldown-dt);
   if(n.windup>0){
     n.windup-=dt;
     if(n.windup<=0){
       const phase=n.attackPhase,shot=spec.waves[phase],enraged=n.role==='boss'&&n.hp<n.maxHp*.5;
       const visible=ctx.visible(n)&&n.visibleAtWindup;
       for(const offset of shot.angles)ctx.shots().push({x:n.x,y:n.y,vx:Math.cos(n.aim+offset)*shot.speed,vy:Math.sin(n.aim+offset)*shot.speed,life:Math.min(1.25,(spec.range+30)/shot.speed),dmg:shot.dmg,slow:shot.slow||undefined,own:n,col:n.col,playerVisibleAtFire:visible});
       if(phase+1<spec.waves.length){
         n.attackPhase++;const next=spec.waves[n.attackPhase];n.warningAngles=next.angles;n.warningRange=Math.min(125,spec.range);n.windup=next.wait;
       }else{
         n.warningAngles=null;n.attackPhase=0;n.cooldown=spec.recovery*(enraged ? .78 : 1);
       }
     }
     return;
   }
   if(t&&n.cooldown<=0){
     n.attackPhase=0;n.attackLabel=spec.label;n.warningAngles=spec.waves[0].angles;n.warningRange=Math.min(125,spec.range);
     n.windup=spec.windup;n.aim=Math.atan2(t.y-n.y,t.x-n.x);n.visibleAtWindup=ctx.visible(n);
   }
 }
 function tick(dt){
   for(const e of events){
     if(e.cancelled||e.defeated)continue;
     if(!safe(e.carrier)){e.cancelled=true;for(const n of e.members){n.active=false;n.hp=0;}continue;}
     if(!active(e))continue;
     if(!e.announced){e.announced=true;notify(e.def.title+' is active');}
     if(e.def.kind==='convoy')patrol(e,dt);
     for(const n of e.members){
       if(n.hp<=0)continue;
       n.active=true;n.chill=Math.max(0,n.chill-dt);
       const t=target(n);
       if(n.role==='boss'){
         if(n.windup<=0){
           const home=e.home,d=dist(n,home),spec=profile(n);
           const p=t&&dist(t,home)<540&&dist(n,t)>spec.ideal?t:d>130?home:{x:home.x+Math.cos(ctx.time()*.3)*110,y:home.y+Math.sin(ctx.time()*.3)*110};
           advance(n,p,spec.pace*(n.hp<n.maxHp*.5?1.25:1),dt);
         }
       }
       attack(n,t,dt);
     }
   }
 }
 function damage(n,d,by){
   if(!npcs.includes(n)||!n.active||n.hp<=0||n.event.cancelled||n.event.defeated||!by||by.npc||!ctx.contestants().includes(by)||!Number.isFinite(d)||d<=0)return 0;
   if(n.shielded)return 0;
   const actual=Math.min(n.hp,d);n.hp-=actual;
   if(n.hp<=0){
     n.active=false;
     const e=n.event;
     if(n.role==='escort'){
       if(e.members.filter(x=>x.role==='escort').every(x=>x.hp<=0)){e.carrier.shielded=false;notify(e.def.title+' cargo shield disabled');}
     }else{
       e.defeated=true;for(const member of e.members){member.hp=0;member.active=false;}
       if(safe(n)){ctx.reward(e.def,n);notify(e.def.title+' defeated · exotic dropped');}
     }
   }
   return actual;
 }
 return {reset,tick,damage,events:()=>events,targets:()=>npcs.filter(n=>n.active&&n.hp>0)};
}
