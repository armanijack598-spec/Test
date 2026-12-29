export function createRenderer(ctx) {
  let buttons=[];
  const spriteAtlas = typeof Image !== 'undefined' ? new Image() : null;
  if (spriteAtlas) spriteAtlas.src = './assets/last-circle-sprites.png';
  // Tight source bounds in the original 1024 x 768 artwork.
  // Weapon entries also specify display width and barrel angle correction.
  const weapons = {
    revolver:[316,23,132,125,26,.37],
    rifle:[507,14,219,126,38,.33],
    smg:[287,188,198,106,31,.28],
    auto:[780,197,207,102,36,.25],
    sniper:[37,370,222,96,42,.17],
    lmg:[301,373,199,102,39,.06],
    pulse:[553,348,211,106,35,.29]
  };
  const itemCells = {
    commonChest:[282,508,127,97], rareChest:[430,508,128,97],
    med:[291,646,119,96], armor:[441,633,114,124], grenade:[578,647,91,100]
  };
  function drawAtlasItem(kind,x,y,w,h){
    const p=itemCells[kind];
    const g=ctx.g;
    if(spriteAtlas?.complete&&spriteAtlas.naturalWidth&&p){
      const scale=Math.min(w/p[2],h/p[3]);
      w=p[2]*scale;h=p[3]*scale;
      g.save();
      if(kind==='rareChest'){g.shadowColor='#ffbc36';g.shadowBlur=12}
      g.drawImage(spriteAtlas,...p,x-w/2,y-h/2,w,h);
      g.restore();
      return;
    }
    if(kind==='crate'){
      g.save();g.translate(x,y);
      g.fillStyle='#76502f';g.strokeStyle='#392719';g.lineWidth=4;
      g.fillRect(-w/2,-h/2,w,h);g.strokeRect(-w/2,-h/2,w,h);
      for(let i=0;i<4;i++){
        g.fillStyle=i%2?'#925534':'#a86739';
        g.fillRect(-w/2+i*w/4+1,-h/2+2,w/4-2,h-4);
      }
      g.strokeStyle='#efb568';g.lineWidth=4;g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);
      for(const dx of [-1,1])for(const dy of [-1,1]){
        g.fillStyle='#432f28';g.fillRect(dx*(w/2-4)-1,dy*(h/2-4)-1,3,3);
      }
      g.strokeStyle='#db934c';g.lineWidth=5;
      g.beginPath();g.moveTo(-w/2+5,-h/2+5);g.lineTo(w/2-5,h/2-5);g.moveTo(w/2-5,-h/2+5);g.lineTo(-w/2+5,h/2-5);g.stroke();
      g.restore();return;
    }
    if(kind==='bush'){
      g.save();g.translate(x,y);
      g.fillStyle='rgba(25,55,29,.28)';g.beginPath();g.ellipse(3,h*.12,w*.52,h*.38,0,0,Math.PI*2);g.fill();
      for(let i=0;i<15;i++){
        const a=i*2.4+x,ring=i<9?.32:.16;
        const px=Math.cos(a)*w*ring,py=Math.sin(a)*h*ring;
        g.fillStyle=i<9?'#28553a':'#448242';
        g.beginPath();g.ellipse(px,py,w*.19,h*.2,a,0,Math.PI*2);g.fill();
        g.fillStyle=i<9?'#407844':'#70a94b';
        g.beginPath();g.ellipse(px-2,py-4,w*.16,h*.14,a,0,Math.PI*2);g.fill();
        g.fillStyle=i<9?'#659a4c':'#a3c959';
        g.beginPath();g.ellipse(px-4,py-7,w*.067,h*.03,a,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
  }
  // Draw missing silhouettes in local coordinates with the muzzle facing right.
  function customWeapon(g,key,exotic){
    const dark='#201e30',steel='#58576c',light='#c6cede',wood='#ba6538';
    function part(x,y,w,h,color,r=1){
      g.beginPath();g.roundRect(x,y,w,h,r);
      g.lineWidth=1.4;g.strokeStyle=dark;g.stroke();g.fillStyle=color;g.fill();
    }
    function stripe(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
    if(key==='pistol'){
      part(-10,-1,7,11,steel,2);part(-5,0,7,5,dark);
      part(-10,-6,21,7,steel);stripe(-9,-5,19,2,light);
      stripe(-9,2,5,1,light);stripe(-9,5,5,1,dark);
      stripe(8,-7,2,2,dark);stripe(9,-5,2,4,dark);
      for(let i=-8;i<-3;i+=2)stripe(i,-3,1,3,dark);
    }else if(key==='shotgun'){
      part(-20,-2,11,8,wood,2);part(-11,-3,10,6,steel);
      part(-2,-4,22,4,steel);stripe(0,-4,19,1,light);
      stripe(-20,-2,2,8,dark);stripe(-17,-1,5,1,'#edab67');
      stripe(-9,-2,7,1,light);stripe(-7,3,3,3,dark);
      stripe(17,-5,2,2,dark);
      part(0,0,16,3,dark);part(2,-1,10,6,wood,2);
      for(let i=4;i<12;i+=3)stripe(i,0,1,4,'#72371e');
    }else if(key==='rocket'){
      part(-7,2,5,8,steel);part(1,-9,6,5,steel);
      part(-17,-5,32,11,'#738452',3);stripe(-14,-4,26,2,'#bfce83');
      part(-19,-7,5,15,steel);part(12,-7,6,15,steel);
      stripe(-18,-6,3,2,light);stripe(13,-6,4,2,light);
      stripe(-11,-5,2,11,dark);stripe(2,-8,4,2,'#ff853b');
      for(let i=-7;i<4;i+=3)stripe(i,0,2,3,'#435234');
      stripe(7,-5,3,11,'#ff853b');
    }else{
      const glow=exotic?'#ff77de':'#ae93ff';
      part(-17,-3,11,7,steel);part(-7,3,5,8,steel);
      part(-10,-7,17,15,steel,6);
      for(const y of [-8,4]){
        part(3,y,15,4,steel);stripe(9,y+1,8,2,glow);
      }
      g.shadowBlur=6;g.shadowColor=glow;
      part(-6,-4,10,9,glow,5);stripe(-4,-2,4,3,'white');
      stripe(6,-1,8,2,glow);
    }
  }
  function gunModel(gun,x,y,angle=0,ground=false){
    const raw=gun.k||gun.model||'pistol';
    const key=ctx.GUNS[raw]?.model||raw;
    const frame=weapons[key],g=ctx.g;
    g.save();g.translate(x,y);g.rotate(angle);
    if(ground)g.scale(1.1,1.1);
    else g.translate(key==='pistol'?14:11,0);
    if(frame&&spriteAtlas?.complete&&spriteAtlas.naturalWidth){
      const [sx,sy,sw,sh,w,tilt]=frame,h=w*sh/sw;
      g.rotate(tilt);
      g.drawImage(spriteAtlas,sx,sy,sw,sh,-w/2,-h/2,w,h);
    }else{
      customWeapon(g,frame?'pistol':key,raw==='arc_exotic');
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
  // Bake the grass once. A separate seed keeps decoration out of match RNG.
  let meadow;
  function terrain(g,size){
    if(meadow===undefined){
      meadow=null;
      const tile=globalThis.document?.createElement?.('canvas');
      if(tile?.getContext && g.createPattern){
        tile.width=tile.height=640;
        const t=tile.getContext('2d');
        let seed=572;
        const rand=()=> (seed=seed*16807%2147483647)/2147483647;
        t.fillStyle='#709c61';t.fillRect(0,0,640,640);
        for(let i=0;i<240;i++){
          const x=rand()*640,y=rand()*640,r=20+rand()*64;
          t.fillStyle=i%2?'#285e4713':'#dae67c16';
          for(const dx of [0,x<320?640:-640])for(const dy of [0,y<320?640:-640]){
            t.beginPath();t.ellipse(x+dx,y+dy,r,r*.58,0,0,Math.PI*2);t.fill();
          }
        }
        for(let i=0;i<360;i++){
          const x=8+rand()*624,y=8+rand()*624;
          t.fillStyle=i%4?'#31583b50':'#d4eb8e80';
          t.beginPath();t.moveTo(x-5,y-3);t.lineTo(x-1,y-1);t.lineTo(x,y-6);
          t.lineTo(x+1,y-1);t.lineTo(x+5,y-4);t.lineTo(x+2,y+1);t.lineTo(x-2,y+1);t.fill();
          if(i%21===0){t.fillStyle='#ffe19b';t.fillRect(x-4,y-5,3,3);t.fillRect(x+3,y-7,2,2)}
        }
        meadow=g.createPattern(tile,'repeat');
      }
    }
    g.fillStyle=meadow||'#709c61';g.fillRect(0,0,size,size);
  }
  function pickup(l,time){
    const {x,y,gun}=l,color=ctx.GUNS[gun.k].col;
    const lift=2*Math.sin(time*3+x);
    circ(x,y,24,'#162c38');
    const g=ctx.g;
    g.strokeStyle=color;g.lineWidth=2;g.stroke();
    circ(x,y,21,'#b4c6bb');
    g.save();g.globalAlpha=.3;circ(x,y,20,color);g.restore();
    rect(x-7,y+19,14,4,color,2);
    gunModel(gun,x,y+lift,-.32,true);
  }
  function fighter(e,player){
    const g=ctx.g,r=e.r;
    circ(e.x+3,e.y+5,r+1,'#142d3059');
    g.save();g.translate(e.x,e.y);g.rotate(e.a);
    circ(0,0,r,e.col);g.strokeStyle=player?'#fff9df':'#16292d';g.lineWidth=2.5;g.stroke();
    circ(-4,0,r*.75,'#18283199');
    circ(-5,0,r*.62,'#324152');
    circ(-7,-2,r*.42,'#536478');
    rect(-3,-6,5,12,'#192637',2);
    rect(-2,-5,2,8,player?'#7ceafa':'#ffc073',1);
    for(const side of [-1,1]){
      const x=side===1?10:16;
      circ(x,side*6,5,'#192736');circ(x,side*6,3.5,'#d99a69');
    }
    g.restore();
    gunModel(e.guns[e.cur],e.x,e.y,e.a,false);
  }
  function wall(w){
    const {x,y,w:width,h}=w;
    rect(x+4,y+6,width,h,'#1d322e55',3);
    if(w.crate){drawAtlasItem('crate',x+width/2,y+h/2,width,h);return}
    rect(x,y,width,h,'#273540',2);
    rect(x+2,y+2,width-4,h-5,'#84919a',2);
    rect(x+2,y+2,width-4,2,'#c7d0ce',1);
    for(let i=32;i<Math.max(width,h)-5;i+=32){
      if(width>h)rect(x+i,y+1,2,h-3,'#475866',0);
      else rect(x+1,y+i,width-2,2,'#475866',0);
    }
  }
function draw(){
 const {g,dpr,W_,H_,P,cam,scale,time,state,ents,loot,shots,fx,feed,zone,bushes,walls,lock,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,dist,hidden,toggleAim,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 let zoom=ctx.zoom;
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#1d4a5c';g.fillRect(0,0,W_,H_);
 if(P.hp>0){cam.x=P.x;cam.y=P.y}
 const want=scale*(P.guns[P.cur].k==='sniper'?.72:1);zoom+=(want-zoom)*.12;ctx.zoom=zoom;
 const vw=W_/2/zoom+80,vh=H_/2/zoom+80,seen=(x,y,m=0)=>Math.abs(x-cam.x)<vw+m&&Math.abs(y-cam.y)<vh+m;
 g.save();g.translate(W_/2,H_/2);g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
 terrain(g,W);
 for(const l of loot){
  if(!seen(l.x,l.y))continue;
  if(l.type==='gun'){pickup(l,time);continue}
  circ(l.x+2,l.y+5,15,'#142a3255');
  if(l.type==='chest'){chestModel(l)}
  else if(l.type==='med'){itemModel('med',l.x,l.y)}
  else if(l.type==='armor'){itemModel('armor',l.x,l.y)}
  else if(l.type==='grenade'){itemModel('grenade',l.x,l.y)}
 }
 for(const e of ents){
  if(e.hp<=0||(e!==P&&hidden(e)&&dist(e,P)>70))continue;
  fighter(e,e===P);
  if(e!==P){text(e.name,e.x,e.y-34,12,'#fff','center');rect(e.x-18,e.y-25,36,5,'#14201c',2);rect(e.x-18,e.y-25,36*e.hp/100,5,e.armor>0?'#6fb2ff':'#8ee36b',2)}
 }
 if(lock&&lock.hp>0&&P.hp>0){g.strokeStyle='#ff5a36';g.lineWidth=3;g.beginPath();g.arc(lock.x,lock.y,25,0,TAU);for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),n=Math.sin(a);g.moveTo(lock.x+c*19,lock.y+n*19);g.lineTo(lock.x+c*33,lock.y+n*33)}g.stroke()}
 for(const b of shots)bulletModel(b);
 for(const f of fx){if(f.damageText!==undefined)text(f.damageText,f.x,f.y,16,f.col||'#fff','center');else circ(f.x,f.y,4,f.col)}
 for(const b of bushes){if(!seen(b.x,b.y))continue;const a=dist(b,P)<b.r?.58:1;g.save();g.globalAlpha=a;drawAtlasItem('bush',b.x,b.y,b.r*2.5,b.r*2.1);g.restore()}
 for(const w of walls)if(seen(w.x,w.y,260))wall(w);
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

