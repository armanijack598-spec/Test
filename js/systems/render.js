export function createRenderer(ctx) {
  let buttons=[];
  // Sprite loading is browser-only; keep the renderer importable in Node smoke tests.
  const spriteAtlas = typeof Image !== 'undefined' ? new Image() : null;
  if (spriteAtlas) spriteAtlas.src = './assets/last-circle-sprites.png';
  // Weapon art uses distinct atlas cells; the Exotic Arc Caster shares the arc silhouette and adds its own energy overlay.
  const weaponCells = {pistol:[0,0],revolver:[1,0],smg:[1,1],rifle:[2,0],rifle_legendary:[3,0],shotgun:[2,1],rocket:[0,1],auto:[3,1],sniper:[0,2],lmg:[1,2],pulse:[2,2],arc:[3,2],arc_exotic:[3,2]};
  const itemCells = {commonChest:[256,480,160],rareChest:[512,480,160],med:[256,640,128],armor:[512,640,128],grenade:[768,640,128]};
  function drawAtlasItem(kind,x,y,w,h){const p=itemCells[kind];if(spriteAtlas?.complete&&spriteAtlas.naturalWidth&&p)ctx.g.drawImage(spriteAtlas,p[0],p[1],256,p[2],x-w/2,y-h/2,w,h);}
  function gunModel(gun,x,y,angle=0,ground=false){
    const rawKey=gun.k||gun.model||'pistol',defs=ctx.GUNS||{},key=rawKey==='arc_exotic'?'arc_exotic':rawKey==='rifle_legendary'?'rifle_legendary':(defs[rawKey]?.model||rawKey),shapeKey=key==='arc_exotic'?'arc':key==='rifle_legendary'?'rifle':key,g=ctx.g,s=ground?.72:1;
    g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
    const metal='#202a2b',edge='#11191a',accent=gun.col||'#d8d8d0';
    // High-contrast silhouettes are drawn procedurally so weapon classes remain readable at a distance.
    const stock=(x1,y1,x2,y2,color)=>{g.strokeStyle=edge;g.lineWidth=6;g.lineCap='square';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=color;g.lineWidth=3.5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
    const barrel=(x1,y1,x2,y2,w=3)=>{g.strokeStyle=edge;g.lineWidth=w+2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=accent;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
    const receiver=(x,y,w,h,color=metal)=>{g.fillStyle=edge;g.beginPath();g.roundRect(x-w/2-1,y-h/2-1,w+2,h+2,2);g.fill();g.fillStyle=color;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,2);g.fill()};
    if(shapeKey==='shotgun'){
      stock(-13,0,-23,5,'#a66a35');receiver(-2,0,18,9);barrel(5,-2,24,-2,4);barrel(5,3,24,3,3);receiver(-4,7,5,9,'#a66a35');g.fillStyle='#d8b06b';g.fillRect(8,-6,4,2);
    }else if(shapeKey==='auto'){
      stock(-14,0,-23,4,'#a66a35');receiver(-1,0,21,10);barrel(8,-3,24,-3,3);barrel(8,1,24,1,3);receiver(-3,8,7,9);g.fillStyle='#d8b06b';g.fillRect(14,-7,3,3);
    }else if(shapeKey==='rifle'){
      stock(-13,0,-25,0,'#a66a35');receiver(0,0,23,8);barrel(11,-2,28,-2,2.5);receiver(-2,8,5,10);g.fillStyle='#b7c2c4';g.fillRect(-5,-6,8,2);g.fillRect(8,-5,5,2);
    }else if(shapeKey==='lmg'){
      stock(-15,0,-26,1,'#8b633d');receiver(0,0,26,9);barrel(12,-3,30,-3,3);receiver(-3,9,7,13,'#59666a');g.fillStyle='#c3a34b';g.fillRect(2,5,8,9);g.fillRect(-6,-7,10,2);
    }else if(shapeKey==='smg'){
      stock(-12,0,-20,3,'#6f5540');receiver(0,0,22,9);barrel(11,-2,23,-2,2.5);receiver(-1,8,5,8);g.fillStyle='#aeb9bd';g.fillRect(-7,-6,7,2);
    }else if(shapeKey==='sniper'){
      stock(-14,0,-27,0,'#87613d');receiver(0,0,25,6);barrel(12,-2,34,-2,2);receiver(-1,-7,13,4,'#82949a');g.fillStyle='#11191a';g.fillRect(3,-8,3,6);receiver(-5,6,4,7);
    }else if(shapeKey==='rocket'){
      stock(-13,0,-23,3,'#6b5941');receiver(1,0,24,11,'#52605d');g.fillStyle='#b9c3b8';g.fillRect(8,-7,20,14);g.fillStyle='#8caa53';g.beginPath();g.moveTo(28,-7);g.lineTo(35,0);g.lineTo(28,7);g.closePath();g.fill();g.fillStyle='#d4ddd0';g.fillRect(5,-9,3,18);
    }else if(shapeKey==='pulse'||shapeKey==='arc'){
      stock(-13,0,-22,3,'#52616a');receiver(0,0,25,11,'#536878');barrel(11,-2,28,-2,3);g.fillStyle=shapeKey==='arc'?'#48eaff':'#66baff';g.shadowColor=g.fillStyle;g.shadowBlur=7;g.fillRect(-4,-2,12,3);g.shadowBlur=0;g.fillStyle='#b8d8e8';g.fillRect(3,-8,5,3);
    }else if(shapeKey==='pistol'||shapeKey==='revolver'){
      receiver(0,-1,20,8);barrel(8,-3,19,-3,2);receiver(-3,7,7,11,'#65513e');if(shapeKey==='revolver'){g.fillStyle='#b8c2c4';g.beginPath();g.arc(-2,-1,4,0,Math.PI*2);g.fill();g.strokeStyle=edge;g.lineWidth=1;g.stroke()}
    }else{
      receiver(0,0,24,9);barrel(10,-3,27,-3,3);receiver(-2,8,6,9);
    }
    if(key==='arc_exotic'){g.save();g.globalCompositeOperation='lighter';g.strokeStyle='#ff62e8';g.fillStyle='rgba(255,83,225,.42)';g.lineWidth=2;g.beginPath();g.arc(18,-1,6,-.9,.9);g.stroke();g.beginPath();g.arc(18,-1,2.8,0,Math.PI*2);g.fill();g.restore()}
    if(key==='rifle_legendary'){g.strokeStyle='#ffc94a';g.lineWidth=2;g.beginPath();g.moveTo(-8,-7);g.lineTo(2,-7);g.lineTo(7,-4);g.stroke()}
    g.restore();
  }
  function chestModel(chest){
    const g=ctx.g,{x,y,rare,opened}=chest;
    g.save();g.translate(x,y);
    const body=rare?'#563b83':'#76502f',edge=rare?'#211638':'#392719',lid=rare?'#a56be0':'#b77a3e',trim=rare?'#f0c7ff':'#e2b96b';
    g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(0,13,24,7,0,0,Math.PI*2);g.fill();
    g.fillStyle=edge;g.beginPath();g.roundRect(-21,-7,42,27,4);g.fill();
    g.fillStyle=body;g.beginPath();g.roundRect(-19,-5,38,23,3);g.fill();
    g.fillStyle=edge;g.beginPath();g.roundRect(-21,opened?-17:-19,42,opened?11:17,5);g.fill();
    g.fillStyle=lid;g.beginPath();g.roundRect(-19,opened?-16:-18,38,opened?8:14,4);g.fill();
    g.fillStyle=trim;g.fillRect(-3,-17,6,35);g.fillRect(-19,3,38,3);
    g.fillStyle=rare?'#fff0ff':'#f7d68b';g.fillRect(-2,-4,4,7);
    if(rare){g.strokeStyle='#f5d8ff';g.lineWidth=2;g.beginPath();g.moveTo(-14,-14);g.lineTo(-8,-20);g.lineTo(0,-15);g.lineTo(8,-20);g.lineTo(14,-14);g.stroke();}
    if(opened){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-16,7,32,3)}
    g.restore();
  }
  function itemModel(kind,x,y){
    const g=ctx.g;g.save();g.translate(x,y);
    if(kind==='med'){
      g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=4;g.fillStyle='#f4f3e9';g.beginPath();g.roundRect(-12,-12,24,24,5);g.fill();g.shadowBlur=0;
      g.fillStyle='#d9342b';g.fillRect(-8,-3,16,6);g.fillRect(-3,-8,6,16);g.strokeStyle='#b9b9ae';g.lineWidth=1.5;g.strokeRect(-12,-12,24,24);
    }else if(kind==='armor'){
      g.fillStyle='#245c9f';g.strokeStyle='#142e52';g.lineWidth=2;g.beginPath();g.moveTo(0,-14);g.lineTo(12,-8);g.lineTo(10,6);g.lineTo(0,14);g.lineTo(-10,6);g.lineTo(-12,-8);g.closePath();g.fill();g.stroke();
      g.fillStyle='#8fc9ff';g.beginPath();g.moveTo(0,-9);g.lineTo(7,-5);g.lineTo(6,4);g.lineTo(0,9);g.lineTo(-6,4);g.lineTo(-7,-5);g.closePath();g.fill();
    }else{
      g.rotate(-.45);g.fillStyle='#26343a';g.strokeStyle='#10191c';g.lineWidth=2;g.beginPath();g.roundRect(-10,-5,20,10,3);g.fill();g.stroke();g.fillStyle='#ff9b35';g.fillRect(5,-3,6,6);g.fillStyle='#c6d0c8';g.fillRect(-5,-8,9,3);
    }
    g.restore();
  }
  function bulletModel(b){
    const g=ctx.g,a=Math.atan2(b.vy,b.vx),rocket=!!b.boom;
    g.save();g.translate(b.x,b.y);g.rotate(a);
    if(rocket){
      g.shadowColor='#ff8a35';g.shadowBlur=12;g.fillStyle='#e7e5d6';g.beginPath();g.roundRect(-10,-4,19,8,3);g.fill();g.shadowBlur=0;
      g.fillStyle='#ffb13d';g.beginPath();g.moveTo(-10,-3);g.lineTo(-19,0);g.lineTo(-10,3);g.closePath();g.fill();
      g.fillStyle='#ff5a36';g.fillRect(7,-2,5,4);
    }else{
      g.shadowColor=b.col||'#fff';g.shadowBlur=8;g.fillStyle=b.col||'#fff';g.beginPath();g.ellipse(0,0,6,2.6,0,0,Math.PI*2);g.fill();g.shadowBlur=0;
      g.fillStyle='rgba(255,255,255,.85)';g.fillRect(-7,-.7,4,1.4);
    }
    g.restore();
  }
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
  if(l.type==='chest'){chestModel(l)}
  else if(l.type==='gun'){circ(l.x,l.y,12,GUNS[l.gun.k].col);gunModel(l.gun,l.x,l.y,-.18,true)}
  else if(l.type==='med'){itemModel('med',l.x,l.y)}
  else if(l.type==='armor'){itemModel('armor',l.x,l.y)}
  else if(l.type==='grenade'){itemModel('grenade',l.x,l.y)}
 }
 for(const e of ents){
  if(e.hp<=0||(e!==P&&hidden(e)&&dist(e,P)>70))continue;
  circ(e.x+3,e.y+5,e.r,'rgba(0,0,0,.25)');
  // Draw the entity body first, then exactly one active weapon model above it.
  circ(e.x,e.y,e.r,e.col);g.strokeStyle=e===P?'#fff':'#14201c';g.lineWidth=3;g.stroke();
  gunModel(e.guns[e.cur],e.x,e.y,e.a,false);
  if(e!==P){text(e.name,e.x,e.y-34,12,'#fff','center');rect(e.x-18,e.y-25,36,5,'#14201c',2);rect(e.x-18,e.y-25,36*e.hp/100,5,e.armor>0?'#6fb2ff':'#8ee36b',2)}
 }
 if(lock&&lock.hp>0&&P.hp>0){g.strokeStyle='#ff5a36';g.lineWidth=3;g.beginPath();g.arc(lock.x,lock.y,25,0,TAU);for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),n=Math.sin(a);g.moveTo(lock.x+c*19,lock.y+n*19);g.lineTo(lock.x+c*33,lock.y+n*33)}g.stroke()}
 for(const b of shots)bulletModel(b);
 for(const f of fx){if(f.damageText!==undefined)text(f.damageText,f.x,f.y,16,f.col||'#fff','center');else circ(f.x,f.y,4,f.col)}
 for(const b of bushes){if(!seen(b.x,b.y))continue;const a=dist(b,P)<b.r?.45:.93;circ(b.x,b.y,b.r,`rgba(47,103,52,${a})`);circ(b.x-b.r*.25,b.y-b.r*.25,b.r*.55,`rgba(76,135,62,${a})`)}
 for(const w of walls){if(!seen(w.x,w.y,240))continue;if(w.crate){rect(w.x,w.y,w.w,w.h,'#b07a3c',4);g.strokeStyle='#6d4a22';g.lineWidth=4;g.strokeRect(w.x+5,w.y+5,w.w-10,w.h-10);g.beginPath();g.moveTo(w.x+5,w.y+5);g.lineTo(w.x+w.w-5,w.y+w.h-5);g.stroke()}else rect(w.x,w.y,w.w,w.h,'#4b4f55',3)}
 g.fillStyle='rgba(123,77,255,.34)';g.beginPath();g.rect(cam.x-3000,cam.y-3000,6000,6000);g.arc(zone.x,zone.y,zone.r,0,TAU,true);g.fill();
 g.strokeStyle='#c9b3ff';g.lineWidth=5;g.beginPath();g.arc(zone.x,zone.y,zone.r,0,TAU);g.stroke();
 if(zone.to){g.setLineDash([14,12]);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(zone.to.x,zone.to.y,zone.to.r,0,TAU);g.stroke();g.setLineDash([])}
 g.restore();
 if(state==='play')hud();
}
function hud(){
 const {g,W_,H_,P,time,ents,feed,zone,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 const {pressed,touchUI}=ctx,alive=ents.filter(e=>e.hp>0).length,short=H_<430,portrait=H_>W_;
 text(`${alive} alive   ${P.kills} KO`,12,20,short?14:18);
 const z=zone;text(z.phase>=ZR.length?'Final circle':z.shrinking?`Storm closing ${Math.ceil(z.t)}s`:`Storm moves in ${Math.ceil(z.t)}s`,12,42,12,'#d9c9ff');
 feed.slice(0,2).forEach((f,i)=>text(f.s,12,62+i*16,11));
 const m=Math.min(portrait?94:short?82:112,W_*.22),mx=W_-m-10,my=8,k=m/W;
 rect(mx,my,m,m,'rgba(16,32,28,.82)');g.save();g.beginPath();g.rect(mx,my,m,m);g.clip();g.lineWidth=2;g.strokeStyle='#b08cff';g.beginPath();g.arc(mx+z.x*k,my+z.y*k,z.r*k,0,TAU);g.stroke();
 if(z.to){g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(mx+z.to.x*k,my+z.to.y*k,z.to.r*k,0,TAU);g.stroke()}circ(mx+P.x*k,my+P.y*k,3.5,'#ff5a36');g.restore();
 if(Math.hypot(P.x-z.x,P.y-z.y)>z.r)text('IN THE STORM — get inside the circle',W_/2,H_*.3,14,'#ffb3a3','center');
 buttons=[];const down=id=>pressed.id===id&&time-pressed.t<.14,bw=Math.min(portrait?220:250,W_*.48),bx=(W_-bw)/2,barY=H_-17;
 rect(bx,barY,bw,10,'rgba(16,32,28,.85)');rect(bx,barY,bw*P.hp/100,10,P.hp>35?'#8ee36b':'#ff5a36');rect(bx,barY-5,bw*P.armor/100,3,'#6fb2ff',1);text(Math.ceil(P.hp),W_/2,barY-7,10,'#fff','center');
 const slotW=(bw-8)/2,sy=H_-76;
 for(let i=0;i<2;i++){const w=P.guns[i],x=bx+i*(slotW+8),on=i===P.cur,o=down('s'+i)?2:0;rect(x+o,sy+o,slotW-2*o,38-2*o,on?'rgba(16,32,28,.96)':'rgba(16,32,28,.72)',7);text(w?GUNS[w.k].n:'Empty',x+slotW/2,sy+14,11,w?GUNS[w.k].col:'#8fa396','center');if(w)text(on&&P.rel?'reloading':`${w.ammo}/${GUNS[w.k].mag}`,x+slotW/2,sy+29,10,'#f3f1e4','center');if(w)buttons.push({id:'s'+i,x,y:sy,w:slotW,h:38,act:()=>{if(P.cur!==i)swap(P)}})}
 const btn=(id,x,y,rad,label,sub,act,ring=0)=>{x=Math.max(rad+4,Math.min(W_-rad-4,x));y=Math.max(rad+4,Math.min(H_-rad-4,y));buttons.push({id,x:x-rad,y:y-rad,w:rad*2,h:rad*2,act});circ(x,y,down(id)?rad*.94:rad,'rgba(16,32,28,.88)');if(ring){g.strokeStyle='#8ee36b';g.lineWidth=4;g.beginPath();g.arc(x,y,rad-2,-TAU/4,-TAU/4+TAU*ring);g.stroke()}text(label,x,y-6,12,'#f3f1e4','center');if(sub)text(sub,x,y+9,9,'#b9c9bd','center')};
 const right=W_-48,base=H_-106,rad=short?25:30;btn('fire',right,base,short?34:40,'FIRE','',null);
 btn('heal',right,base-(short?68:78),rad,P.heal?'Heal…':'Heal',`×${P.meds}`,()=>startHeal(P),P.heal?1-P.heal/HEAL:0);
 btn('rel',right,base-(short?136:156),rad,'Reload','',()=>reload(P));
 btn('aim',right-(portrait?70:short?82:92),base,rad,'Aim',autoAim?'auto':'manual',ctx.toggleAim);
 const c=nearbyChest(P),l=nearGun(P);if(c)btn('openChest',right-(portrait?0:short?82:92),base-(short?72:82),rad,'OPEN',c.rare?'Rare chest':'Chest',()=>openChest(nearbyChest(P)));else if(l)btn('take',right-(portrait?0:short?82:92),base-(short?72:82),rad,'Take',GUNS[l.gun.k].n,()=>{const n=nearGun(P);if(n)takeGun(P,n)});
 if(touchUI)for(const s of Object.values(sticks)){if(s.fire&&Math.hypot(s.x,s.y)<=.35)continue;circ(s.ox,s.oy,42,'rgba(255,255,255,.14)');circ(s.ox+s.x*42,s.oy+s.y*42,19,'rgba(255,255,255,.5)')}
}
  return { draw, get buttons(){return buttons;} };
}
