export function createRenderer(ctx) {
  let buttons=[];
  const circ=ctx.circ, rect=ctx.rect, text=ctx.text;
function draw(){
 const {g,dpr,W_,H_,P,cam,scale,time,state,ents,loot,shots,fx,feed,zone,bushes,walls,lock,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,dist,hidden,toggleAim,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 let zoom=ctx.zoom;
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#1d4a5c';g.fillRect(0,0,W_,H_);
 if(P.hp>0){cam.x=P.x;cam.y=P.y}
 const want=scale*(P.guns[P.cur].k==='sniper'?.72:1);zoom+=(want-zoom)*.12;ctx.zoom=zoom;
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
 const {g,dpr,W_,H_,P,cam,scale,time,state,ents,loot,shots,fx,feed,zone,bushes,walls,lock,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,dist,hidden,toggleAim,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 const {pressed,touchUI}=ctx;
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

  return { draw, get buttons(){return buttons;} };
}
