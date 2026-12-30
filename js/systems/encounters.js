import {EXOTIC_EVENTS} from '../config.js';
const TAU=Math.PI*2;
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
   const finish=()=>{if(run.length>=26&&(!best||run.length>best.points.length))best={id:road.id,points:run};run=[];};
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
       const i=10;
       e.carrier=actor(e,e.route[i],'carrier',def.hp,29,i);
       e.members=[e.carrier,actor(e,e.route[5],'escort',145,17,5),actor(e,e.route[0],'escort',145,17,0)];
       e.carrier.shielded=true;
     }else{
       let home=null;
       for(let i=0;i<96;i++){
         const a=i*TAU/17,r=180+Math.floor(i/17)*50,p={x:site.cx+Math.cos(a)*r,y:site.cy+Math.sin(a)*r};
         if(safe(p)&&clear(p,32)&&homes.every(h=>dist(h,p)>150)){home=p;break;}
       }
       if(!home)continue;homes.push(home);e.home=home;
       e.carrier=actor(e,home,'boss',def.hp,30);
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
 function patrol(n,dt){
   const r=n.event.route;
   if(!r)return;
   const next=n.routeIndex+n.dir;
   if(next<0||next>=r.length){n.dir*=-1;return;}
   if(advance(n,r[next],80,dt))n.routeIndex=next;
 }
 function target(n){
   return ctx.contestants().filter(t=>t.hp>0&&dist(n,t)<390&&ctx.lineClear(n,t)&&(t!==ctx.player()||ctx.visible(n))).sort((a,b)=>dist(a,n)-dist(b,n))[0];
 }
 function attack(n,t,dt){
   n.cooldown=Math.max(0,n.cooldown-dt);
   if(n.windup>0){
     n.windup-=dt;
     if(n.windup<=0){
       const a=n.aim,pattern=n.role==='escort'?'burst':n.event.def.pattern,enraged=n.role==='boss'&&n.hp<n.maxHp*.5;
       const offsets=pattern==='ring'?Array.from({length:enraged?10:8},(_,i)=>i*TAU/(enraged?10:8)):pattern==='fan'?[-.31,-.15,0,.15,.31]:[-.07,0,.07];
       for(const p of offsets)ctx.shots().push({x:n.x,y:n.y,vx:Math.cos(a+p)*440,vy:Math.sin(a+p)*440,life:.92,dmg:n.role==='escort'?5:pattern==='ring'?10:pattern==='fan'?8:9,own:n,col:n.col,playerVisibleAtFire:ctx.visible(n)&&n.visibleAtWindup});
       n.cooldown=n.role==='escort'?2.8:enraged?1.6:2.5;
     }
     return;
   }
   if(t&&n.cooldown<=0){n.windup=.7;n.aim=Math.atan2(t.y-n.y,t.x-n.x);n.visibleAtWindup=ctx.visible(n);}
 }
 function tick(dt){
   for(const e of events){
     if(e.cancelled||e.defeated)continue;
     if(!safe(e.carrier)){e.cancelled=true;for(const n of e.members){n.active=false;n.hp=0;}continue;}
     if(!active(e))continue;
     if(!e.announced){e.announced=true;notify(e.def.title+' is active');}
     for(const n of e.members){
       if(n.hp<=0)continue;
       n.active=true;n.chill=Math.max(0,n.chill-dt);
       const t=target(n);
       if(n.role==='boss'){
         if(n.windup<=0){
           const home=e.home,d=dist(n,home);
           const p=t&&dist(t,home)<540&&dist(n,t)>165?t:d>130?home:{x:home.x+Math.cos(ctx.time()*.3)*110,y:home.y+Math.sin(ctx.time()*.3)*110};
           advance(n,p,n.hp<n.maxHp*.5?100:75,dt);
         }
       }else patrol(n,dt);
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
