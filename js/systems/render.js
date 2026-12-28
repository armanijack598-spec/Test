export function createRenderer(ctx) {
  let buttons=[];
  // The current art pack is the user's 1536×1024 labeled atlas, not the legacy 4×3 sheet.
  let spriteAtlas = typeof Image !== 'undefined' ? new Image() : null;
  let usingNewAtlas = true;
  if (spriteAtlas) {
    spriteAtlas.onerror = () => {
      // Keep the game drawable until the new PNG is added to assets/.
      usingNewAtlas = false;
      spriteAtlas.onerror = null;
      spriteAtlas.src = './assets/last-circle-sprites.png';
    };
    spriteAtlas.src = './assets/last-circle-atlas.png';
  }
  // Source rectangles are pixel coordinates from sprite-map.json. Legendary Rifle and Exotic Arc Caster
  // use their dedicated neighboring tiles; the mapper export did not include separate keys for those two.
  const spriteCells = {
    pistol:[48,55,154,127], shotgun:[259,50,194,139], auto:[508,47,187,138],
    smg:[757,51,175,126], rifle:[989,47,227,128], sniper:[1275,46,220,136],
    revolver:[46,281,156,147], lmg:[262,300,190,116], pulse:[512,300,185,117],
    rocket:[750,309,197,103], arc:[1283,293,218,130],
    rifle_legendary:[1000,286,220,145], arc_exotic:[1283,293,218,130],
    commonChest:[61,547,175,143], rareChest:[336,529,199,163],
    med:[638,547,161,137], armor:[942,537,114,146], grenade:[1222,543,116,141],
    crate:[58,793,172,147], bush:[318,798,171,144]
  };
  const legacyWeaponCells = {pistol:[0,0],revolver:[1,0],smg:[1,1],rifle:[2,0],rifle_legendary:[3,0],shotgun:[2,1],rocket:[0,1],auto:[3,1],sniper:[0,2],lmg:[1,2],pulse:[2,2],arc:[3,2],arc_exotic:[3,2]};
  const legacyItemCells = {commonChest:[256,480],rareChest:[512,480],med:[256,640],armor:[512,640],grenade:[768,640]};
  function drawAtlasItem(kind,x,y,w,h){
    if(!spriteAtlas?.complete||!spriteAtlas.naturalWidth)return;
    if(usingNewAtlas){
      const p=spriteCells[kind];
      if(p)ctx.g.drawImage(spriteAtlas,p[0],p[1],p[2],p[3],x-w/2,y-h/2,w,h);
    }else{
      const p=legacyItemCells[kind];
      if(p)ctx.g.drawImage(spriteAtlas,p[0],p[1],256,160,x-w/2,y-h/2,w,h);
    }
  }
  function gunModel(gun,x,y,angle=0,ground=false){
    const rawKey=gun.k||gun.model||'pistol',defs=ctx.GUNS||{};
    const key=rawKey==='arc_exotic'?'arc_exotic':rawKey==='rifle_legendary'?'rifle_legendary':(defs[rawKey]?.model||rawKey);
    if(!spriteAtlas?.complete||!spriteAtlas.naturalWidth)return;
    const g=ctx.g,scale=ground?.72:1;
    g.save();g.translate(x,y);g.rotate(angle);
    if(usingNewAtlas){
      const p=spriteCells[key]||spriteCells.pistol;
      g.drawImage(spriteAtlas,p[0],p[1],p[2],p[3],-42*scale,-27*scale,84*scale,54*scale);
    }else{
      const cell=legacyWeaponCells[key]||legacyWeaponCells[defs[key]?.model]||legacyWeaponCells.pistol;
      g.drawImage(spriteAtlas,cell[0]*256,cell[1]*160,256,160,-34*scale,-22*scale,68*scale,44*scale);
    }
    g.restore();
  }
  function chestModel(chest){
    const key=chest.rare?'rareChest':'commonChest';
    drawAtlasItem(key,chest.x,chest.y,62,52);
    if(chest.opened){
      const g=ctx.g;g.save();g.strokeStyle='rgba(255,239,180,.8)';g.lineWidth=2;
      g.beginPath();g.arc(chest.x,chest.y-12,23,Math.PI,Math.PI*2);g.stroke();g.restore();
    }
  }
  function itemModel(kind,x,y){
    const key=kind==='med'?'med':kind==='armor'?'armor':'grenade';
    drawAtlasItem(key,x,y,kind==='grenade'?30:38,kind==='grenade'?36:36);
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
 for(const b of bushes){if(!seen(b.x,b.y))continue;const a=dist(b,P)<b.r?.58:1;g.save();g.globalAlpha=a;drawAtlasItem('bush',b.x,b.y,b.r*2.5,b.r*2.1);g.restore()}
 for(const w of walls){if(!seen(w.x,w.y,240))continue;if(w.crate){drawAtlasItem('crate',w.x+w.w/2,w.y+w.h/2,w.w,w.h)}else rect(w.x,w.y,w.w,w.h,'#4b4f55',3)}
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
