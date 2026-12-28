import { W, N, TAU, GUNS, RARITIES, BASE_GUNS, ODDS } from "./config.js";
import { rnd, clamp, dist } from "./math.js";
import { createWorld } from "./systems/world.js";
import { createCanvasTools } from "./systems/canvas.js";
import { createLootTools } from "./systems/loot.js";

let W_,H_,dpr,P,ents,bushes,loot,shots,fx,feed,zone,state='menu',cam={x:W/2,y:W/2},scale=1,zoom=1,time=0;


const cv=document.getElementById('c'),g=cv.getContext('2d'),card=document.getElementById('card');

function resize(){dpr=Math.min(devicePixelRatio||1,2);W_=cv.clientWidth;H_=cv.clientHeight;cv.width=W_*dpr;cv.height=H_*dpr;scale=clamp(Math.min(W_,H_)/560,.62,1.2)}
addEventListener('resize',resize);resize();

const world=createWorld(W);
let walls=world.walls;
const addWall=world.addWall, hitsWall=world.hitsWall, freeSpot=world.freeSpot;
const {gun,pickGun,rarityPick,rarityGun}=createLootTools(GUNS,RARITIES,ODDS,rnd);
let chests=[],activeChest=null;
function addChests(){chests=[];for(let i=0;i<78;i++){const p=freeSpot();const c={...p,type:'chest',rare:false,opened:false};chests.push(c);loot.push(c)}const p=freeSpot();const c={...p,type:'chest',rare:true,opened:false};chests.push(c);loot.push(c)}
function nearbyChest(e){if(e!==P)return null;let best=null,bd=82;for(const c of chests){if(c.opened)continue;const d=dist(e,c);if(d<bd){bd=d;best=c}}return best}
function openChest(c){if(!c||c.opened)return;c.opened=true;const i=loot.indexOf(c);if(i>=0)loot.splice(i,1);if(c.rare){loot.push({x:c.x,y:c.y,type:'gun',gun:gun('arc_exotic'),rarity:'exotic',fromChest:true});loot.push({x:c.x+20,y:c.y+12,type:'gun',gun:gun('pulse_legendary'),rarity:'legendary',fromChest:true})}else{const r=rarityPick(),k=pickGun(),id=rarityGun(k,r);loot.push({x:c.x,y:c.y,type:'gun',gun:gun(id),rarity:r.id,fromChest:true});if(Math.random()<.58){const r2=rarityPick(),k2=pickGun();loot.push({x:c.x+18,y:c.y+12,type:'gun',gun:gun(rarityGun(k2,r2)),rarity:r2.id,fromChest:true})}}}


function newGame(){
 world.reset();bushes=[];loot=[];shots=[];fx=[];feed=[];time=0;
 // houses with doorways, then loose crates
 for(let i=0,made=0;i<600&&made<36;i++){
  const w=rnd(180,280),h=rnd(160,240),x=rnd(100,W-380),y=rnd(100,W-340),t=16;
  if(walls.some(o=>x<o.x+o.w+70&&x+w+70>o.x&&y<o.y+o.h+70&&y+h+70>o.y))continue;
  const d=70,a=(w-d)/2;made++;
  [{x,y,w:a,h:t},{x:x+w-a,y,w:a,h:t},{x,y:y+h-t,w:a,h:t},{x:x+w-a,y:y+h-t,w:a,h:t},{x,y:y+t,w:t,h:h-2*t},{x:x+w-t,y:y+t,w:t,h:h-2*t}].forEach(addWall);
  for(let j=0;j<3;j++){const p={x:x+rnd(45,w-45),y:y+rnd(45,h-45)};
   loot.push(j?{...p,type:Math.random()<.5?'med':'armor'}:{...p,type:'gun',gun:gun(pickGun())})}
 }
 for(let i=0;i<150;i++){const s=rnd(40,62),p=freeSpot();addWall({x:p.x-s/2,y:p.y-s/2,w:s,h:s,crate:1})}
 for(let i=0;i<230;i++)bushes.push({x:rnd(40,W-40),y:rnd(40,W-40),r:rnd(30,52)});
 for(let i=0;i<200;i++){const p=freeSpot(),r=Math.random();loot.push(r<.55?{...p,type:'gun',gun:gun(pickGun())}:{...p,type:r<.78?'med':'armor'})}
 // Chests replace most loose weapon spawns and become the main weapon source.
 for(let i=loot.length-1;i>=0;i--)if(loot[i].type==='gun'&&Math.random()<.90)loot.splice(i,1);
 addChests();
 const names=['Juniper','Moss','Ace','Vex','Pickle','Rook','Nova','Biscuit','Fang','Echo','Tango','Waffle','Grit','Sable','Zed','Maple','Bruno','Kit','Flint','Onyx','Pepper','Jinx','Cobalt','Hazel','Ridge','Mango','Sprocket','Luna','Dune'];
 ents=[];
 for(let i=0;i<N;i++){
  let p,tries=0;do{p=freeSpot()}while(ents.some(e=>dist(e,p)<300)&&++tries<40);
  ents.push({...p,r:16,hp:100,armor:0,meds:i?0:1,guns:[gun('pistol')],cur:0,cd:0,rel:0,heal:0,a:rnd(0,TAU),kills:0,
   bot:i>0,name:i?names[i-1]:'You',col:i?`hsl(${(i*47)%360} 55% 55%)`:'#ff5a36',think:0,strafe:1,goal:null,skill:rnd(.35,.8),seen:0,stuck:0,side:1});
 }
 P=ents[0];cam.x=P.x;cam.y=P.y;
 lock=null;zone={x:W/2,y:W/2,r:W*.75,from:null,to:null,phase:0,t:60,shrinking:false};
 state='play';card.style.display='none';
}

const ZR=[2100,1450,900,520,260,80],SHRINK=42;
function updateZone(dt){
 const z=zone;if(z.phase>=ZR.length)return;
 if(!z.to){const nr=ZR[z.phase],slack=Math.max(0,Math.min(z.r,W/2)-nr),a=rnd(0,TAU),d=rnd(0,slack*.8);
  z.to={x:clamp(z.x+Math.cos(a)*d,200,W-200),y:clamp(z.y+Math.sin(a)*d,200,W-200),r:nr}}
 z.t-=dt;
 if(!z.shrinking){if(z.t<=0){z.shrinking=true;z.t=SHRINK;z.from={x:z.x,y:z.y,r:z.r}}}
 else{const k=clamp(1-z.t/SHRINK,0,1);for(const p of['x','y','r'])z[p]=z.from[p]+(z.to[p]-z.from[p])*k;
  if(z.t<=0){z.shrinking=false;z.phase++;z.to=null;z.t=42}}
}

function move(e,dx,dy){
 let hit=false;
 const nx=clamp(e.x+dx,e.r,W-e.r);if(!hitsWall(nx,e.y,e.r))e.x=nx;else hit=true;
 const ny=clamp(e.y+dy,e.r,W-e.r);if(!hitsWall(e.x,ny,e.r))e.y=ny;else hit=true;
 return hit;
}
function reload(e){const w=e.guns[e.cur];if(!e.rel&&w.ammo<GUNS[w.k].mag)e.rel=GUNS[w.k].rel}
function fire(e){
 const w=e.guns[e.cur],s=GUNS[w.k];
 if(e.cd>0||e.rel>0)return;
 if(w.ammo<=0){reload(e);return}
 e.cd=s.rate;w.ammo--;e.seen=1;
 for(let i=0;i<s.pel;i++){const a=e.a+rnd(-s.spread,s.spread),v=s.spd*rnd(.92,1.08);
  shots.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:s.life,dmg:s.dmg*(e.bot?.7:1),own:e,col:s.col,boom:s.boom})}
}
const HEAL=1.4;
function startHeal(e){if(e.meds>0&&e.hp<100&&!e.heal)e.heal=HEAL}
function swap(e){if(e.guns.length>1){e.cur^=1;e.rel=0;e.cd=Math.min(Math.max(e.cd,.12),.4)}}
function nearGun(e){let best=null,bd=64;for(const l of loot){if(l.type!=='gun')continue;const d=dist(e,l);if(d<bd){bd=d;best=l}}return best}
// fill an empty slot, or trade a pistol for anything better, without a button press
function autoTake(e){for(const l of loot){if(l.type!=='gun'||l.gun.k==='pistol'||dist(e,l)>40)continue;
 if(e.guns.length<2){takeGun(e,l);return}
 const i=e.guns.findIndex(w=>w.k==='pistol');
 if(i>=0){const old=e.guns[i];e.guns[i]=l.gun;l.gun=old;if(i===e.cur)e.rel=0;else e.cur=i;return}}}
function takeGun(e,l){
 if(e.guns.length<2){e.guns.push(l.gun);e.cur=e.guns.length-1;loot.splice(loot.indexOf(l),1)}
 else{const old=e.guns[e.cur];e.guns[e.cur]=l.gun;l.gun=old}
 e.rel=0;
}
function hurt(e,d,by){
 if(e.hp<=0)return;
 if(by){const a=Math.min(e.armor,d*.6);e.armor-=a;d-=a;e.hurtBy=by;e.hurtT=3}
 e.hp-=d;
 if(e.hp<=0){
  e.hp=0;if(by)by.kills++;
  feed.unshift({s:by?`${by.name} → ${e.name}`:`${e.name} lost to the storm`,t:5});feed.length=Math.min(feed.length,4);
  loot.push({x:e.x,y:e.y,type:'gun',gun:e.guns[e.cur]},{x:e.x+22,y:e.y,type:e.meds?'med':'armor'});
  for(let i=0;i<18;i++)fx.push({x:e.x,y:e.y,vx:rnd(-160,160),vy:rnd(-160,160),t:.6,col:e.col});
  const alive=ents.filter(o=>o.hp>0);
  if(e===P)end(false,alive.length+1);else if(alive.length===1&&alive[0]===P)end(true,1);
 }
}
function end(win,place){
 if(state!=='play')return;state='over';
 document.getElementById('title').textContent=win?'You won!':'Eliminated';
 document.getElementById('msg').textContent=`You placed #${place} of ${N} with ${P.kills} elimination${P.kills===1?'':'s'}.`;
 document.getElementById('go').textContent='Drop in again';
 for(const k in sticks)delete sticks[k];mouse.down=false;
 setTimeout(()=>card.style.display='flex',700);
}

function explode(b){
 for(const e of ents){const d=Math.hypot(e.x-b.x,e.y-b.y);if(e!==b.own&&e.hp>0&&d<b.boom)hurt(e,b.dmg*(1-d/b.boom*.6),b.own)}
 for(let i=0;i<30;i++)fx.push({x:b.x,y:b.y,vx:rnd(-280,280),vy:rnd(-280,280),t:rnd(.15,.4),col:i%2?'#ffb13d':'#ff5a36'});
}
function sight(a,b){const d=dist(a,b),n=Math.ceil(d/20);for(let i=1;i<n;i++){const t=i/n;if(hitsWall(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,2))return false}return true}
const hidden=e=>!e.seen&&bushes.some(b=>dist(b,e)<b.r-8);

function botThink(e){
 e.think=rnd(.2,.4);
 let best=null,bd=430;
 for(const o of ents){if(o===e||o.hp<=0)continue;const d=dist(e,o);if(d<bd&&(!hidden(o)||d<70)&&sight(e,o)){best=o;bd=d}}
 if(!best&&e.hurtT>0&&e.hurtBy.hp>0)best=e.hurtBy;
 e.target=best;
 if(Math.random()<.25)e.strafe*=-1;
 const safe=zone.to||zone;
 if(Math.hypot(e.x-safe.x,e.y-safe.y)>safe.r*.85){if(!e.goal||Math.hypot(e.goal.x-safe.x,e.goal.y-safe.y)>safe.r*.8)e.goal={x:safe.x+rnd(-.4,.4)*safe.r,y:safe.y+rnd(-.4,.4)*safe.r};e.urgent=true;return}
 e.urgent=false;
 let l=null,ld=500;
 for(const it of loot){if(it.type==='chest')continue;const d=dist(e,it);
  const want=it.type==='med'?e.meds<4:it.type==='armor'?e.armor<60:e.guns.length<2||(e.guns[e.cur].k==='pistol'&&it.gun.k!=='pistol');
  if(want&&d<ld){l=it;ld=d}}
 if(l)e.goal={x:l.x,y:l.y};
 else if(!e.goal||dist(e,e.goal)<30)e.goal={x:clamp(safe.x+rnd(-.8,.8)*Math.min(safe.r,900),50,W-50),y:clamp(safe.y+rnd(-.8,.8)*Math.min(safe.r,900),50,W-50)};
}
function updateBot(e,dt){
 if((e.think-=dt)<=0)botThink(e);
 let ang=null,sp=165;
 const t=e.target;
 if(t&&t.hp>0&&!e.urgent){
  const d=dist(e,t),want=Math.atan2(t.y-e.y,t.x-e.x)+Math.sin(time*3+e.kills+e.skill*20)*(1-e.skill)*.35;
  let diff=Math.atan2(Math.sin(want-e.a),Math.cos(want-e.a));e.a+=clamp(diff,-6*dt,6*dt);
  if(e.hp<35&&e.meds&&d>220)startHeal(e);
  if(Math.abs(diff)<.3&&d<GUNS[e.guns[e.cur].k].spd*GUNS[e.guns[e.cur].k].life&&Math.random()<e.skill)fire(e);
  const ideal={shotgun:110,auto:110,sniper:380,rocket:260}[e.guns[e.cur].k]||240;
  ang=want+(d>ideal+60?0:d<ideal-60?Math.PI:Math.PI/2*e.strafe);sp=130;
 }else{
  if(e.hp<75&&e.meds&&!e.urgent)startHeal(e);
  if(e.guns[e.cur].ammo<GUNS[e.guns[e.cur].k].mag)reload(e);
  if(e.goal&&dist(e,e.goal)>10){ang=Math.atan2(e.goal.y-e.y,e.goal.x-e.x);e.a=ang}
  if(t&&t.hp>0){e.a=Math.atan2(t.y-e.y,t.x-e.x);if(Math.random()<e.skill*.5)fire(e)}
 }
 if(ang!==null){
  if(e.stuck>0){e.stuck-=dt;ang+=e.side*1.7}
  const s=sp*(e.heal?.6:1)*dt;
  if(move(e,Math.cos(ang)*s,Math.sin(ang)*s)&&e.stuck<=0){e.stuck=rnd(.3,.8);e.side=Math.random()<.5?-1:1}
 }
}

const keys={},mouse={x:0,y:0,down:false},sticks={};
let autoAim=true,lock=null,pressed={id:'',t:-9},buttons=[],touchUI=matchMedia('(pointer:coarse)').matches;
addEventListener('keydown',ev=>{
 if(ev.ctrlKey||ev.metaKey)return;
 keys[ev.code]=true;if(state!=='play')return;
 if(ev.code.startsWith('Arrow')||ev.code==='Space')ev.preventDefault();
 if(ev.code==='KeyH')startHeal(P);if(ev.code==='KeyQ')swap(P);if(ev.code==='KeyR')reload(P);
 if(ev.code==='Digit1'&&P.cur!==0)swap(P);if(ev.code==='Digit2'&&P.cur!==1)swap(P);
 if(ev.code==='KeyT')toggleAim();
 if(ev.code==='KeyF'){const c=nearbyChest(P);if(c)openChest(c)}
 if(ev.code==='KeyE'){const l=nearGun(P);if(l)takeGun(P,l)}
});
addEventListener('keyup',ev=>keys[ev.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false});
const pos=ev=>{const r=cv.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top}};
cv.addEventListener('pointerdown',ev=>{
 ev.preventDefault();if(state!=='play')return;
 const p=pos(ev);
 const b=buttons.find(b=>p.x>b.x-8&&p.x<b.x+b.w+8&&p.y>b.y-6&&p.y<b.y+b.h+6);
 if(b){pressed={id:b.id,t:time};
  if(b.id==='fire'){try{cv.setPointerCapture(ev.pointerId)}catch(e){}if(ev.pointerType!=='mouse')touchUI=true;sticks.aim={id:ev.pointerId,ox:p.x,oy:p.y,x:0,y:0,fire:true}}
  else b.act();return}
 try{cv.setPointerCapture(ev.pointerId)}catch(e){}
 if(ev.pointerType==='mouse'){touchUI=false;Object.assign(mouse,p,{down:true})}
 else{touchUI=true;const side=p.x<W_/2?'move':'aim';if(side==='aim'&&sticks.aim?.fire)return;sticks[side]={id:ev.pointerId,ox:p.x,oy:p.y,x:0,y:0}}
});
cv.addEventListener('pointermove',ev=>{
 const p=pos(ev);
 if(ev.pointerType==='mouse'){mouse.x=p.x;mouse.y=p.y;return}
 for(const k in sticks){const s=sticks[k];if(s.id!==ev.pointerId)continue;
  let x=(p.x-s.ox)/50,y=(p.y-s.oy)/50;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}s.x=x;s.y=y}
});
const up=ev=>{if(ev.pointerType==='mouse')mouse.down=false;for(const k in sticks)if(sticks[k].id===ev.pointerId)delete sticks[k]};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',ev=>{ev.preventDefault();if(state==='play'&&P.cd<=0)swap(P)},{passive:false});
cv.addEventListener('contextmenu',ev=>ev.preventDefault());

function updatePlayer(dt){
 let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
 const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
 if(sticks.move){x=sticks.move.x;y=sticks.move.y}
 const sp=190*(P.heal?.85:1)*dt;move(P,x*sp,y*sp);
 const s=sticks.aim,drag=s&&Math.hypot(s.x,s.y)>.35;
 lock=autoAim&&!drag?findTarget():null;
 if(lock)P.a=Math.atan2(lock.y-P.y,lock.x-P.x);
 else if(drag)P.a=Math.atan2(s.y,s.x);
 else if(!touchUI)P.a=Math.atan2((mouse.y-H_/2)/zoom+cam.y-P.y,(mouse.x-W_/2)/zoom+cam.x-P.x);
 else if(x||y)P.a=Math.atan2(y,x);
 if(s?.fire||keys.Space||(!touchUI&&mouse.down))fire(P);
}
// nearest visible enemy on screen and within the gun's reach; sticks to the current one to avoid jitter
function findTarget(){
 const G=GUNS[P.guns[P.cur].k],reach=Math.min(G.spd*G.life,P.guns[P.cur].k==='sniper'?650:480);
 let best=null,bd=Infinity;
 for(const o of ents){if(o===P||o.hp<=0)continue;const d=dist(P,o);
  if(d>reach||(hidden(o)&&d>70)||Math.abs(o.x-P.x)*zoom>W_/2||Math.abs(o.y-P.y)*zoom>H_/2||!sight(P,o))continue;
  const score=o===lock?d-60:d;if(score<bd){bd=score;best=o}}
 return best;
}
function toggleAim(){autoAim=!autoAim;lock=null}

function update(dt){
 time+=dt;updateZone(dt);
 for(const e of ents){
  if(e.hp<=0||state!=='play')continue;
  e.cd-=dt;e.seen=Math.max(0,e.seen-dt);e.hurtT=Math.max(0,(e.hurtT||0)-dt);
  if(e.rel>0&&(e.rel-=dt)<=0){e.rel=0;const w=e.guns[e.cur];w.ammo=GUNS[w.k].mag}
  if(e.heal>0&&(e.heal-=dt)<=0){e.heal=0;e.meds--;fx.push({x:e.x,y:e.y,vx:0,vy:-60,t:.5,col:'#8ee36b'});e.hp=Math.min(100,e.hp+55)}
  e.bot?updateBot(e,dt):updatePlayer(dt);
  autoTake(e);
  if(e===P)activeChest=nearbyChest(P);
  for(let i=loot.length-1;i>=0;i--){const l=loot[i];if(dist(e,l)>48)continue;
   if(l.type==='med'&&e.meds<4){e.meds++;loot.splice(i,1)}
   else if(l.type==='armor'&&e.armor<100){e.armor=Math.min(100,e.armor+50);loot.splice(i,1)}}
  if(Math.hypot(e.x-zone.x,e.y-zone.y)>zone.r)hurt(e,[2,3,4,6,9,13,18][zone.phase]*dt);
 }
 for(let i=shots.length-1;i>=0;i--){
  const b=shots[i];b.life-=dt;let dead=b.life<=0;
  for(let k=0;k<3&&!dead;k++){
   b.x+=b.vx*dt/3;b.y+=b.vy*dt/3;
   if(hitsWall(b.x,b.y,2)){dead=true;fx.push({x:b.x,y:b.y,vx:0,vy:0,t:.15,col:'#fff'});break}
   for(const e of ents)if(e!==b.own&&e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<e.r){if(!b.boom)hurt(e,b.dmg,b.own);dead=true;fx.push({x:b.x,y:b.y,vx:rnd(-60,60),vy:rnd(-60,60),t:.25,col:'#fff'});break}
  }
  if(dead){shots.splice(i,1);if(b.boom)explode(b)}
 }
 for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.t<=0)fx.splice(i,1)}
 for(let i=feed.length-1;i>=0;i--)if((feed[i].t-=dt)<=0)feed.splice(i,1);
}

const {circ,rect,text}=createCanvasTools(g,TAU);

function draw(){
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#1d4a5c';g.fillRect(0,0,W_,H_);
 if(P.hp>0){cam.x=P.x;cam.y=P.y}
 const want=scale*(P.guns[P.cur].k==='sniper'?.72:1);zoom+=(want-zoom)*.12;
 const vw=W_/2/zoom+80,vh=H_/2/zoom+80,seen=(x,y,m=0)=>Math.abs(x-cam.x)<vw+m&&Math.abs(y-cam.y)<vh+m;
 g.save();g.translate(W_/2,H_/2);g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
 g.fillStyle='#6f9a55';g.fillRect(0,0,W,W);
 g.strokeStyle='rgba(0,0,0,.07)';g.lineWidth=2;g.beginPath();for(let i=0;i<=W;i+=140){g.moveTo(i,0);g.lineTo(i,W);g.moveTo(0,i);g.lineTo(W,i)}g.stroke();
 for(const l of loot){
  if(!seen(l.x,l.y))continue;
  circ(l.x,l.y,15,'rgba(0,0,0,.25)');
  if(l.type==='chest'){rect(l.x-5,l.y-3.5,10,7,l.rare?'#a84fc7':'#9a6332',2);rect(l.x-5,l.y-1,10,1.5,l.rare?'#f2b8ff':'#e1b56e',1);circ(l.x,l.y,1.1,'#f8e9b0')}
  else if(l.type==='gun'){const rarity=GUNS[l.gun.k].rarity;circ(l.x,l.y,12,rarity?GUNS[l.gun.k].col:GUNS[l.gun.k].col);rect(l.x-8,l.y-3,16,5,'#222',1);rect(l.x-7,l.y,5,7,'#222',1)}
  else if(l.type==='med'){rect(l.x-11,l.y-11,22,22,'#f6f6f0',4);rect(l.x-7,l.y-2.5,14,5,'#d9342b',0);rect(l.x-2.5,l.y-7,5,14,'#d9342b',0)}
  else{circ(l.x,l.y,12,'#3b7ddd');circ(l.x,l.y,6,'#bcd8ff')}
 }
 for(const e of ents){
  if(e.hp<=0||(e!==P&&hidden(e)&&dist(e,P)>70))continue;
  circ(e.x+3,e.y+5,e.r,'rgba(0,0,0,.25)');
  g.save();g.translate(e.x,e.y);g.rotate(e.a);rect(6,-4,{sniper:36,rocket:30,lmg:32,rifle:30}[e.guns[e.cur].k]||22,e.guns[e.cur].k==='rocket'?12:8,'#222',2);g.restore();
  circ(e.x,e.y,e.r,e.col);g.strokeStyle=e===P?'#fff':'#14201c';g.lineWidth=3;g.stroke();
  if(e!==P){text(e.name,e.x,e.y-34,12,'#fff','center');rect(e.x-18,e.y-25,36,5,'#14201c',2);rect(e.x-18,e.y-25,36*e.hp/100,5,e.armor>0?'#6fb2ff':'#8ee36b',2)}
 }
 if(lock&&lock.hp>0&&P.hp>0){g.strokeStyle='#ff5a36';g.lineWidth=3;g.beginPath();g.arc(lock.x,lock.y,25,0,TAU);for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),n=Math.sin(a);g.moveTo(lock.x+c*19,lock.y+n*19);g.lineTo(lock.x+c*33,lock.y+n*33)}g.stroke()}
 for(const b of shots){g.strokeStyle=b.col;g.lineWidth=b.boom?10:4;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*.018,b.y-b.vy*.018);g.stroke()}
 for(const f of fx)circ(f.x,f.y,4,f.col);
 for(const b of bushes){if(!seen(b.x,b.y))continue;const a=dist(b,P)<b.r?.45:.93;circ(b.x,b.y,b.r,`rgba(47,103,52,${a})`);circ(b.x-b.r*.25,b.y-b.r*.25,b.r*.55,`rgba(76,135,62,${a})`)}
 for(const w of walls){if(!seen(w.x,w.y,240))continue;if(w.crate){rect(w.x,w.y,w.w,w.h,'#b07a3c',4);g.strokeStyle='#6d4a22';g.lineWidth=4;g.strokeRect(w.x+5,w.y+5,w.w-10,w.h-10);g.beginPath();g.moveTo(w.x+5,w.y+5);g.lineTo(w.x+w.w-5,w.y+w.h-5);g.stroke()}else rect(w.x,w.y,w.w,w.h,'#4b4f55',3)}
 g.fillStyle='rgba(123,77,255,.34)';g.beginPath();g.rect(cam.x-3000,cam.y-3000,6000,6000);g.arc(zone.x,zone.y,zone.r,0,TAU,true);g.fill();
 g.strokeStyle='#c9b3ff';g.lineWidth=5;g.beginPath();g.arc(zone.x,zone.y,zone.r,0,TAU);g.stroke();
 if(zone.to){g.setLineDash([14,12]);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(zone.to.x,zone.to.y,zone.to.r,0,TAU);g.stroke();g.setLineDash([])}
 g.restore();
 if(state==='play')hud();
}
function hud(){
 const alive=ents.filter(e=>e.hp>0).length;
 text(`${alive} alive   ${P.kills} KO`,12,20,18);
 const z=zone;text(z.phase>=ZR.length?'Final circle':z.shrinking?`Storm closing ${Math.ceil(z.t)}s`:`Storm moves in ${Math.ceil(z.t)}s`,12,44,14,'#d9c9ff');
 feed.forEach((f,i)=>text(f.s,12,68+i*19,12));
 const m=Math.min(120,W_*.28),mx=W_-m-10,my=10,k=m/W;
 rect(mx,my,m,m,'rgba(16,32,28,.8)');g.save();g.beginPath();g.rect(mx,my,m,m);g.clip();
 g.lineWidth=2;g.strokeStyle='#b08cff';g.beginPath();g.arc(mx+z.x*k,my+z.y*k,z.r*k,0,TAU);g.stroke();
 if(z.to){g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(mx+z.to.x*k,my+z.to.y*k,z.to.r*k,0,TAU);g.stroke()}
 circ(mx+P.x*k,my+P.y*k,3.5,'#ff5a36');g.restore();
 if(Math.hypot(P.x-z.x,P.y-z.y)>z.r)text('IN THE STORM — get inside the circle',W_/2,H_*.3,14,'#ffb3a3','center');
 const bw=Math.min(260,W_-24),bx=(W_-bw)/2,by=H_-20;
 rect(bx,by,bw,14,'rgba(16,32,28,.8)');rect(bx,by,bw*P.hp/100,14,P.hp>35?'#8ee36b':'#ff5a36');
 rect(bx,by-8,bw*P.armor/100,5,'#6fb2ff',2);
 text(Math.ceil(P.hp),W_/2,by+8,11,'#fff','center');
 buttons=[];
 const down=id=>pressed.id===id&&time-pressed.t<.14;
 const slotW=(bw-8)/2,sy=by-64;
 for(let i=0;i<2;i++){
  const w=P.guns[i],x=bx+i*(slotW+8),on=i===P.cur,o=down('s'+i)?2:0;
  rect(x+o,sy+o,slotW-2*o,48-2*o,on?'rgba(16,32,28,.95)':'rgba(16,32,28,.6)',8);
  if(on){g.strokeStyle=GUNS[w.k].col;g.lineWidth=2;g.strokeRect(x+4,sy+45,slotW-8,0)}
  text(w?GUNS[w.k].n:'Empty',x+slotW/2,sy+16,13,w?GUNS[w.k].col:'#8fa396','center');
  if(w)text(on&&P.rel?'reloading':`${w.ammo}/${GUNS[w.k].mag}`,x+slotW/2,sy+34,11,'#f3f1e4','center');
  if(on&&P.rel)rect(x,sy,slotW*(1-P.rel/GUNS[w.k].rel),3,'#fff',1);
  if(w)buttons.push({id:'s'+i,x,y:sy,w:slotW,h:48,act:()=>{if(P.cur!==i)swap(P)}});
 }
 const btn=(id,x,y,r,label,sub,act,ring=0)=>{const k=down(id)?.9:1;buttons.push({id,x:x-r,y:y-r,w:r*2,h:r*2,act});
  circ(x,y,r*k,down(id)?'rgba(243,241,228,.35)':'rgba(16,32,28,.8)');
  if(ring){g.strokeStyle='#8ee36b';g.lineWidth=4;g.beginPath();g.arc(x,y,r-2,-TAU/4,-TAU/4+TAU*ring);g.stroke()}
  text(label,x,y-7,13,'#f3f1e4','center');text(sub,x,y+10,10,'#b9c9bd','center')};
 const fx0=W_-54,fy=sy-56;
 btn('fire',fx0,fy,44,'','',null);
 circ(fx0,fy,39,sticks.aim?.fire?'#ff5a36':'rgba(255,90,54,.65)');text('FIRE',fx0,fy,17,'#fff','center');
 btn('heal',W_-42,fy-86,30,P.heal?'Healing':'Heal',`×${P.meds}`,()=>startHeal(P),P.heal?1-P.heal/HEAL:0);
 btn('rel',W_-42,fy-154,28,'Reload','',()=>reload(P));
 btn('aim',W_-36,my+m+34,26,'Aim',autoAim?'auto':'manual',toggleAim);
 const c=nearbyChest(P);
 if(c){btn('openChest',W_-142,sy-44,38,'OPEN',c.rare?'Exotic chest':'Chest',()=>openChest(nearbyChest(P)))}
 const l=nearGun(P);
 if(!c&&l){btn('take',W_-142,sy-44,36,'Take',GUNS[l.gun.k].n,()=>{const n=nearGun(P);if(n)takeGun(P,n)})}
 if(touchUI)for(const s of Object.values(sticks)){if(s.fire&&Math.hypot(s.x,s.y)<=.35)continue;circ(s.ox,s.oy,50,'rgba(255,255,255,.14)');circ(s.ox+s.x*50,s.oy+s.y*50,22,'rgba(255,255,255,.5)')}
}

document.getElementById('go').addEventListener('click',e=>{e.target.blur();newGame()});
let last=performance.now();
function loop(now){
 const dt=Math.min(.033,(now-last)/1000);last=now;
 if(state!=='menu'){if(state==='play')update(dt);draw()}
 requestAnimationFrame(loop);
}
newGame();state='menu';card.style.display='flex';draw();
requestAnimationFrame(loop);
window.__lc={step:update,get s(){return{ents,state,zone,P}},start:newGame,draw};

