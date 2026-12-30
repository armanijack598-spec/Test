import {districtAt,traceDistrict} from './pois.js';
import {COAST,islandContains} from "./island.js";
import {paintTerrain,paintStreams,nearStream} from "./terrain.js";
import {drawBack,drawTrail,drawWrap} from "./cosmetic-art.js";
import {allied,remainingTeams} from "./modes.js";
import {AMMO_TYPES,ammoTypeOf,chestOpenSeconds} from '../config.js';
import { WEAPON_WIDTHS, SPRITE_IDS, weaponSprite, spritePath } from './sprites.js';
import {activeGun,activeItem,isGun,itemName,itemSprite,supplyCount,reserveFor} from "./inventory.js";
// Stable ground decoration is visual only. It never consumes gameplay RNG,
// adds cover, or occupies the entrances, roads and loot anchors.
const siteVegetation={
  grove:'clover',works:'reeds',yards:'tufts',gardens:'flowers',crossing:'flowers',
  station:'dryGrass',basin:'succulents',quarry:'shale',relay:'tufts',harbor:'reeds',research:'tufts',lodge:'clover',farm:'flowers',industry:'dryGrass',ruins:'shale'
};
const pondFor=n=>({x:n.x+n.rx*.08,y:n.y-n.ry*.03,rx:n.rx*.46,ry:n.ry*.31,angle:-.16});
function overlapsPond(x,y,r,n){
  const p=pondFor(n),dx=x-p.x,dy=y-p.y,c=Math.cos(p.angle),s=Math.sin(p.angle);
  return ((dx*c+dy*s)/(p.rx+r))**2+((-dx*s+dy*c)/(p.ry+r))**2<1;
}
export function buildGroundDecor(layout,{buildings=[],walls=[],bushes=[]}={}){
  const decor=[],blocks=[...layout.roads,...layout.props,...buildings,...walls];
  const overlaps=(b,x,y,r)=>x+r>b.x&&x-r<b.x+b.w&&y+r>b.y&&y-r<b.y+b.h;
  function scatter(cx,cy,rx,ry,count,kind,region,n=null){
    const localBlocks=blocks.filter(b=>overlaps(b,cx,cy,Math.max(rx,ry)+60));
    const nearby=b=>Math.abs(b.x-cx)<rx+100&&Math.abs(b.y-cy)<ry+100;
    const localBushes=bushes.filter(nearby),localAnchors=layout.lootAnchors.filter(nearby);
    const clear=(x,y,r)=>!localBlocks.some(b=>overlaps(b,x,y,r+7))
      &&!localBushes.some(b=>Math.hypot(x-b.x,y-b.y)<r+b.r)
      &&!localAnchors.some(b=>Math.hypot(x-b.x,y-b.y)<r+40)
      &&!decor.some(b=>Math.hypot(x-b.x,y-b.y)<r+b.r+12);
    let seed= Math.floor(cx*13+cy*31)+17;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    let added=0;
    for(let i=0;i<count*20&&added<count;i++){
      const angle=rand()*Math.PI*2,d=Math.sqrt(rand())*.94;
      const x=cx+Math.cos(angle)*rx*d,y=cy+Math.sin(angle)*ry*d;
      const r=11+rand()*8,variant=Math.floor(rand()*3),rotation=rand()*Math.PI*2;
      if(n?.kind==='grassbank'&&overlapsPond(x,y,r+10,n))continue;
      if(!islandContains(x,y,layout.size,r)||nearStream(x,y,layout.size,r)||!clear(x,y,r))continue;
      decor.push({x,y,r,kind,variant,rotation,region});added++;
    }
  }
  for(const d of layout.sites)scatter(d.cx,d.cy,d.w*.56,d.h*.56,28,siteVegetation[d.theme]||'tufts',d.id);
  for(const n of layout.natural)scatter(n.x,n.y,n.rx,n.ry,24,['ridge','snowfield'].includes(n.kind)?'shale':n.kind==='dunes'?'succulents':n.kind==='grassbank'?'reeds':'clover',n.kind,n);
  return decor;
}
export function createRenderer(ctx) {
  let buttons=[];
  const widths=WEAPON_WIDTHS;
  const sprites=new Map();
  if(typeof Image!=='undefined'){
    for(const id of SPRITE_IDS){
      const image=new Image();image.src=spritePath(id);sprites.set(id,image);
    }
  }
  function drawSprite(kind,x,y,w,h){
    const g=ctx.g,image=sprites.get(kind);
    if(image?.complete && image.naturalWidth){
      const size=kind==='bush'?w:Math.min(w,h);
      const ratio=image.naturalWidth/(image.naturalHeight||image.naturalWidth);
      const iw=size*Math.min(1,ratio),ih=size*Math.min(1,1/ratio);
      g.save();
      if(kind==='rareChest'){g.shadowColor='#ffbc36';g.shadowBlur=12}
      g.drawImage(image,x-iw/2,y-ih/2,iw,ih);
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
  function gunModel(gun,x,y,angle=0,ground=false,wrap=null){
    const raw=gun.k||gun.model||'pistol';
    const key=weaponSprite(raw);
    const image=sprites.get(key),g=ctx.g,w=widths[key]||36;
    g.save();g.translate(x,y);g.rotate(angle);
    if(ground)g.scale(1.1,1.1);
    else g.translate(key==='pistol'?14:11,0);
    if(image?.complete && image.naturalWidth){
      const ratio=image.naturalWidth/(image.naturalHeight||image.naturalWidth);
      const iw=w*Math.min(1,ratio),ih=w*Math.min(1,1/ratio);
      g.drawImage(image,-iw/2,-ih/2,iw,ih);
    }else{
      g.fillStyle='#242535';g.fillRect(-w*.35,-4,w*.75,7);
      g.fillStyle='#abbaca';g.fillRect(-w*.35,-4,w*.75,2);
    }
    if(!ground)drawWrap(g,wrap,w);
    g.restore();
  }
  function chestModel(chest){
    const key=chest.rare?'rareChest':'commonChest';
    if(chest.resupply){
      const g=ctx.g,x=chest.x,y=chest.y;
      circ(x,y,37,'#72dce655');g.strokeStyle='#8cecf1';g.lineWidth=2;g.stroke();
      rect(x-26,y-21,52,42,'#244f61',6);rect(x-23,y-18,46,36,'#74cbd1',4);
      rect(x-3,y-18,6,36,'#e8f5dc',1);rect(x-16,y-3,32,6,'#e8f5dc',1);
      text('SUPPLIES',x,y-34,11,'#e5fcff','center');
    }else drawSprite(key,chest.x,chest.y,62,52);
    if(ctx.openingChest?.chest===chest){
      const g=ctx.g;g.strokeStyle='#f3f4d0';g.lineWidth=4;g.beginPath();g.arc(chest.x,chest.y,39,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,ctx.openingChest.t/(ctx.openingChest.duration||chestOpenSeconds(chest))));g.stroke();
    }
    if(chest.opened){
      const g=ctx.g;g.save();g.strokeStyle='rgba(255,239,180,.8)';g.lineWidth=2;
      g.beginPath();g.arc(chest.x,chest.y-12,23,Math.PI,Math.PI*2);g.stroke();g.restore();
    }
  }
  function itemModel(kind,x,y){
    const key=kind==='med'?'med':kind==='armor'?'armor':'grenade';
    drawSprite(key,x,y,kind==='grenade'?30:38,kind==='grenade'?36:36);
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
  function coastPath(g,ox,oy,size){
    g.beginPath();
    for(let i=0;i<COAST.length;i++){const p=COAST[i],x=ox+p.x*size,y=oy+p.y*size;if(!i)g.moveTo(x,y);else g.lineTo(x,y);}
    g.closePath();
  }
  // The visible beach and shallow shelf follow the collision polygon exactly.
  function islandWater(g,ox,oy,size){
    const k=size/ctx.W;
    g.fillStyle='#337d98';g.fillRect(ox,oy,size,size);
    g.save();g.lineJoin='round';g.lineCap='round';
    coastPath(g,ox,oy,size);
    g.strokeStyle='#4696aa';g.lineWidth=780*k;g.stroke();
    g.strokeStyle='#65b2b9';g.lineWidth=400*k;g.stroke();
    g.strokeStyle='#a2d8ce';g.lineWidth=165*k;g.stroke();
    g.strokeStyle='#c5e7db';g.lineWidth=12*k;g.setLineDash([110*k,92*k]);g.stroke();
    g.restore();g.save();coastPath(g,ox,oy,size);g.clip();
  }
  function islandBeach(g,ox,oy,size){
    const k=size/ctx.W;
    g.save();g.lineJoin='round';coastPath(g,ox,oy,size);
    g.strokeStyle='#d4b77c';g.lineWidth=310*k;g.stroke();
    g.strokeStyle='#f0d6a0';g.lineWidth=235*k;g.stroke();
    g.strokeStyle='#cce7d9';g.lineWidth=28*k;g.stroke();
    if(size===ctx.W){
      const cam=ctx.cam,reach=Math.hypot(ctx.W_/2/ctx.zoom,ctx.H_/2/ctx.zoom)+230;
      g.fillStyle='#bba07166';
      for(let i=0;i<COAST.length;i+=2){
        const p=COAST[i],dx=p.x-.5,dy=p.y-.5,r=Math.hypot(dx,dy);
        const inset=38+(i*31%90),x=(p.x-dx/r*inset/size)*size,y=(p.y-dy/r*inset/size)*size;
        if(Math.abs(x-cam.x)>reach||Math.abs(y-cam.y)>reach)continue;
        g.fillRect(x,y,3+i%4,2+i%3);
        g.fillRect(x+9,y-6,2,2);
      }
    }
    g.restore();
  }
  function terrain(g,size){
    if(meadow===undefined){
      meadow=null;
      const tile=globalThis.document?.createElement?.('canvas');
      if(tile?.getContext && g.createPattern){
        tile.width=tile.height=640;
        const t=tile.getContext('2d');
        let seed=572;
        const rand=()=> (seed=seed*16807%2147483647)/2147483647;
        t.fillStyle='#86b957';t.fillRect(0,0,640,640);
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
    g.fillStyle=meadow||'#86b957';g.fillRect(0,0,size,size);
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
    // Cosmetic animation, independent of collision and match randomness.
    const moving=e.renderX!==undefined&&Math.hypot(e.x-e.renderX,e.y-e.renderY)>.25;
    e.renderX=e.x;e.renderY=e.y;
    const stride=moving?Math.sin(ctx.time*15+e.x*.03)*4:0;
    if(moving)drawTrail(g,e.cosmetics?.trail,e.x,e.y,e.a,ctx.time);
    if(e.chill>0||e.boost>0)circ(e.x,e.y,r+4,e.chill>0?'#83e9ff':'#ffe765');
    circ(e.x+3,e.y+5,r+1,'#142d3059');
    g.save();g.translate(e.x,e.y);g.rotate(e.a);
    rect(-12+stride,-12,11,6,'#24303a',3);
    rect(-12-stride,6,11,6,'#24303a',3);
    drawBack(g,e.cosmetics?.back,r);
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
    const held=activeItem(e);if(isGun(held))gunModel(held,e.x,e.y,e.a,false,e.cosmetics?.wrap);else if(held)drawSprite(itemSprite(held),e.x+Math.cos(e.a)*14,e.y+Math.sin(e.a)*14,23,23);
  }
  const floors={cabin:'#b49a72',utility:'#b0bcc0',warehouse:'#9aa7ab',glasshouse:'#b0cdb5',market:'#cfb995',station:'#c8baaa',adobe:'#d3ae7d',lab:'#b4ced0'};
  function streets(routes,minX,maxX,minY,maxY){
    const g=ctx.g,visible=routes.filter(r=>r.x+r.w>=minX&&r.x<=maxX&&r.y+r.h>=minY&&r.y<=maxY);
    g.save();g.lineJoin='round';g.lineCap='round';
    const trace=r=>{g.beginPath();g.moveTo(r.points[0].x,r.points[0].y);for(const p of r.points.slice(1))g.lineTo(p.x,p.y);};
    // Draw each material across the entire network before the next layer:
    // shoulders, road edge, asphalt and a center marking through every bend.
    for(const [extra,major,minor] of [[12,'#55634f','#876f48'],[0,'#c2baa0','#d7bd85'],[-8,'#9fa39b','#be9d66']]){
      for(const r of visible){g.lineWidth=r.width+extra;g.strokeStyle=r.major?major:minor;trace(r);g.stroke();}
    }
    g.lineCap='butt';g.lineWidth=4;g.strokeStyle='#e0d4a4';g.setLineDash([34,32]);
    for(const r of visible.filter(r=>r.major)){
      // Keep junction centers clear of lane markings.
      const pts=r.points,a=pts[0],b=pts[1],z=pts.at(-1),y=pts.at(-2);
      const inset=(p,q)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);return {x:p.x+(q.x-p.x)*90/d,y:p.y+(q.y-p.y)*90/d};};
      const first=inset(a,b),last=inset(z,y);g.beginPath();g.moveTo(first.x,first.y);
      for(const p of pts.slice(1,-1))g.lineTo(p.x,p.y);g.lineTo(last.x,last.y);g.stroke();
    }
    g.restore();
  }
  function groundVegetation(d){
    const g=ctx.g,{x,y,r,kind,rotation,variant}=d;
    g.save();g.translate(x,y);g.rotate(rotation);g.scale(r/16,r/16);
    // Flat clusters read as ground detail rather than solid obstacles.
    if(kind==='shale'){
      for(let i=0;i<4;i++){const px=(i%2)*12-8,py=Math.floor(i/2)*10-5;
        g.fillStyle=i%2?'#b3a58c':'#837d6c';
        g.beginPath();g.moveTo(px-4,py);g.lineTo(px-1,py-4);g.lineTo(px+5,py-2);g.lineTo(px+3,py+3);g.closePath();g.fill();
        rect(px-1,py-3,4,1,'#e4d2ab',0);
      }
    }else if(kind==='succulents'){
      for(const [px,py,size] of [[-6,3,1],[7,-5,.75]]){
        g.save();g.translate(px,py);g.scale(size,size);
        for(let i=0;i<7;i++){g.rotate(Math.PI*2/7);g.fillStyle=i%2?'#65956e':'#90b579';g.beginPath();g.ellipse(0,-4,2.8,6,0,0,Math.PI*2);g.fill();}
        circ(0,0,2.4,'#d1dca1');g.restore();
      }
    }else if(kind==='flowers'||kind==='clover'){
      const petals=kind==='clover'?['#ecd798','#d99a60','#f0e0bf']:['#edb0b0','#fff0b1','#d6b6ed'];
      for(const [px,py] of [[-8,3],[2,-6],[8,5]]){
        for(const side of [-1,1]){
          g.fillStyle='#628b51';g.beginPath();g.ellipse(px+side*3,py+3,2.3,4,side*.8,0,Math.PI*2);g.fill();
        }
        for(let i=0;i<5;i++){const a=i*Math.PI*2/5;circ(px+Math.cos(a)*2.5,py+Math.sin(a)*2.5,2.5,petals[variant]);}
        circ(px,py,1.7,'#d8a14e');
      }
    }else{
      const dry=kind==='dryGrass',reed=kind==='reeds';
      for(const [px,py] of [[-8,4],[0,-4],[7,6]]){
        for(let i=0;i<5;i++){
          const dx=(i-2)*2.6,dy=reed?9:6;
          g.fillStyle=dry?(i%2?'#cbaf71':'#a79155'):(i%2?'#8eb266':'#527c4d');
          g.beginPath();g.moveTo(px-1,py+3);g.lineTo(px+dx,py-dy-i%2*2);g.lineTo(px+1,py+3);g.closePath();g.fill();
          if(reed&&i%2===0){circ(px+dx,py-dy,1.5,'#a08158');}
        }
      }
    }
    g.restore();
  }
  function drawPond(n,ox=0,oy=0,k=1,details=true){
    const g=ctx.g,p=pondFor(n);g.save();g.translate(ox+p.x*k,oy+p.y*k);g.rotate(p.angle);g.scale(k,k);
    g.fillStyle='#c5b078';g.beginPath();g.ellipse(0,0,p.rx,p.ry,0,0,Math.PI*2);g.fill();
    g.fillStyle='#56b9d2';g.beginPath();g.ellipse(0,0,p.rx*.85,p.ry*.81,0,0,Math.PI*2);g.fill();
    if(details){
      g.fillStyle='#a9e3e4';g.beginPath();g.ellipse(0,0,p.rx*.75,p.ry*.7,0,0,Math.PI*2);g.fill();
      g.fillStyle='#72c7d7';g.beginPath();g.ellipse(0,0,p.rx*.56,p.ry*.56,0,0,Math.PI*2);g.fill();
      // Shallow water, lily pads and highlights imply a walkable bank.
      for(const [x,y] of [[-.38,-.32],[.42,.28],[-.42,.37]]){
        const px=x*p.rx,py=y*p.ry;
        g.fillStyle='#6b995b';g.beginPath();g.arc(px,py,7,.6,Math.PI*2);g.lineTo(px,py);g.closePath();g.fill();
        circ(px-1,py-2,2.5,'#f0d8bf');
      }
      for(const [x,y] of [[-.15,-.18],[.18,.06],[-.24,.28]])rect(x*p.rx,y*p.ry,23,2,'#d5f1e5',1);
    }
    g.restore();
  }
  function biomeGround(g,layout,ox=0,oy=0,k=1){
    paintTerrain(g,ox,oy,layout.size*k);
  }
  const wildernessColors={ridge:'#a49a78',woodland:'#446e4b',grassbank:'#86a66d',snowfield:'#dce6de',dunes:'#d3af6d'};
  function organicPath(g,x,y,rx,ry,angle,phase=0){
    g.beginPath();const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<44;i++){const a=i*Math.PI/22,f=1+.14*Math.sin(a*3+phase)+.07*Math.cos(a*7-phase),u=Math.cos(a)*rx*f,v=Math.sin(a)*ry*f;
      const px=x+u*c-v*s,py=y+u*s+v*c;i?g.lineTo(px,py):g.moveTo(px,py);}
    g.closePath();
  }
  function wildernessShape(g,n,ox=0,oy=0,k=1){
    const {x,y,rx,ry,kind,angle}=n,phase=(x+y)*.013;
    const cx=ox+x*k,cy=oy+y*k;
    g.save();
    for(const [scale,alpha] of [[1.16,.22],[1.04,.36],[.9,.86]]){
      organicPath(g,cx,cy,rx*k*scale,ry*k*scale,angle,phase);g.fillStyle=wildernessColors[kind];g.globalAlpha=alpha;g.fill();
    }
    if(['ridge','dunes','snowfield'].includes(kind)){
      for(let i=1;i<=4;i++){organicPath(g,cx,cy,rx*k*(.88-i*.14),ry*k*(.88-i*.14),angle,phase);g.strokeStyle=kind==='snowfield'?'#8aa8a6':kind==='dunes'?'#a27a47':'#736c57';g.globalAlpha=.4;g.lineWidth=Math.max(.5,7*k);g.stroke();}
    }else if(kind==='woodland'){
      for(let i=0;i<22;i++){const a=i*2.39996,r=.13+.64*Math.sqrt(i/22),px=cx+Math.cos(a)*rx*k*r,py=cy+Math.sin(a)*ry*k*r;
        g.fillStyle=i%3?'#315a3e':'#6a8b51';g.globalAlpha=.63;g.beginPath();g.ellipse(px,py,(32+i%4*13)*k,(25+i%5*9)*k,a,0,Math.PI*2);g.fill();}
    }
    g.restore();
  }
  function naturalGround(n){
    wildernessShape(ctx.g,n);
    if(n.kind==='grassbank')drawPond(n);
  }
  let decoratedLayout,groundDecor=[];
  function vegetation(layout,seen){
    if(layout!==decoratedLayout){
      decoratedLayout=layout;
      groundDecor=buildGroundDecor(layout,{buildings:ctx.buildings,walls:ctx.walls,bushes:ctx.bushes});
    }
    for(const d of groundDecor)if(seen(d.x,d.y,d.r+4))groundVegetation(d);
  }
  function districtGround(g,d,ox,oy,k){
    const palette={grove:'#9cba70',gardens:'#b2ce7b',works:'#a8b9b3',yards:'#b4b9ad',crossing:'#d2bd94',station:'#c5b59b',basin:'#e1c17f',quarry:'#c4b39a',relay:'#b7c9cb'};
    g.save();
    // Polygonal footprints are the actual developed areas, with a soft
    // fringe instead of a repeating ellipse. On a tiny map the core stays legible.
    for(const [factor,alpha] of [[1.10,.11],[1.045,.21],[1,.74]]){
      traceDistrict(g,d,ox,oy,k,factor);g.fillStyle=palette[d.theme]||d.ground;g.globalAlpha=alpha;g.fill();
    }
    g.restore();
  }
  function siteGround(d){
    const g=ctx.g;// Organic, deterministic district silhouettes, shared with the overview.
    districtGround(g,d,0,0,1);
    g.save();traceDistrict(g,d,0,0,1);g.clip();g.globalAlpha=.22;
    if(['grove','gardens'].includes(d.theme)){
      for(let x=d.x0+45;x<d.x0+d.w-40;x+=110){rect(x,d.y0+30,6,d.h-60,'#4b6745',2);rect(x+8,d.y0+30,2,d.h-60,'#d9e7a8',1);}
    }else if(['quarry','basin'].includes(d.theme)){
      for(let i=0;i<28;i++){const x=d.x0+35+(i*139)% (d.w-80),y=d.y0+35+(i*229)%(d.h-80);
        rect(x,y,38+(i%6)*9,3,'#75644c',2);rect(x+4,y+4,24,2,'#ead3a5',2);}
    }else if(['yards','works','station','industry','research','relay','harbor'].includes(d.theme)){
      // Painted maintenance lines remain within the developed core, not the wilderness.
      for(let x=d.cx-205;x<d.cx+205;x+=102)rect(x,d.cy-220,2,440,'#596362',0);
      for(let y=d.cy-205;y<d.cy+205;y+=102)rect(d.cx-220,y,440,2,'#596362',0);
    }
    g.restore();
  }
  function groundProp(p){
    const {x,y,w,h,kind,col}=p,g=ctx.g;
    if(kind==='rails'){rect(x,y,w,h,'#b4a58b',0);for(let i=0;i<w;i+=29)rect(x+i,y+2,5,h-4,'#776858',0);rect(x,y+9,w,4,'#424950',0);rect(x,y+h-13,w,4,'#424950',0);return;}
    if(kind==='pipe'){rect(x,y+h/2-8,w,16,'#4b686d',5);rect(x,y+h/2-7,w,5,'#95bcc1',2);for(let i=20;i<w;i+=45)rect(x+i,y+h/2-11,6,22,'#496466',2);return;}
    rect(x,y,w,h,col,kind==='plaza'||kind==='ring'||kind==='relay'?42:9);
    g.save();g.globalAlpha=.4;
    if(kind==='ring'||kind==='relay'||kind==='garden'){
      g.strokeStyle='#e7e5c8';g.lineWidth=5;g.beginPath();g.arc(x+w/2,y+h/2,Math.min(w,h)*.36,0,Math.PI*2);g.stroke();
      g.beginPath();g.arc(x+w/2,y+h/2,Math.min(w,h)*.19,0,Math.PI*2);g.stroke();
    }else for(let i=16;i<w-6;i+=28)rect(x+i,y+5,2,h-10,'#f0ead4',0);
    g.restore();
  }
  // Painted interior details are cosmetic and never imply solid collision.
  function roomDetails(b){
    const {x,y,w,h,style}=b,g=ctx.g;
    const palette={cabin:['#a77548','#e6bd83'],adobe:['#bd7951','#f5d49b'],utility:['#657f88','#b9d5d6'],warehouse:['#71818b','#c5c9bd'],glasshouse:['#699d60','#c1d98c'],market:['#c47f57','#f4d3a0'],station:['#788d9d','#d5c7a3'],lab:['#5899ac','#c5e7e7']};
    const [dark,light]=palette[style]||palette.cabin;
    // Flat rugs, tile inlays and painted service zones keep doorways readable.
    const rw=Math.min(64,w*.22),rh=Math.min(46,h*.22);
    for(const side of [-1,1]){
      const px=x+w/2+side*w*.27-rw/2,py=y+h/2-rh/2;
      rect(px,py,rw,rh,dark,5);rect(px+4,py+4,rw-8,rh-8,light,3);
      g.save();g.globalAlpha=.55;
      for(let i=9;i<rw-6;i+=10)rect(px+i,py+7,2,rh-14,dark,1);
      g.restore();
    }
    if(style==='lab'||style==='utility'||style==='warehouse'){
      for(const side of [-1,1]){
        const px=x+w/2+side*w*.29-12,py=y+h*.22;
        rect(px,py,24,12,'#d7b963',2);
        for(let i=3;i<22;i+=6)rect(px+i,py+2,2,8,'#58635e',0);
      }
    }
  }
  function roomFloor(b){
    const {x,y,w,h,style}=b,g=ctx.g,color=floors[style]||b.color;
    rect(x+5,y+7,w,h,'#233a3377',4);rect(x,y,w,h,'#35463f',2);
    rect(x,y,w,h,color,1); // Wall segments are rendered separately; doorways retain the floor color.
    g.save();g.globalAlpha=.22;
    if(style==='cabin'||style==='adobe'){
      for(let i=y+34;i<y+h-16;i+=18){rect(x+18,i,w-36,1,'#5a4635',0);for(let j=x+35+(i%3)*15;j<x+w-18;j+=75)rect(j,i-17,1,17,'#5a4635',0);}
    }else{
      for(let i=y+43;i<y+h-17;i+=32)rect(x+17,i,w-34,1,'#344e4d',0);
      for(let j=x+43;j<x+w-17;j+=32)rect(j,y+17,1,h-34,'#344e4d',0);
    }
    g.restore();
    if(style==='glasshouse'){
      rect(x+30,y+28,11,h-56,'#71946d',2);rect(x+w-41,y+28,11,h-56,'#71946d',2);
    }else if(style==='market'||style==='station'){
      rect(x+28,y+28,w-56,5,'#d39358',1);rect(x+28,y+h-33,w-56,5,'#d39358',1);
    }else if(style==='lab'){
      rect(x+27,y+27,w-54,4,'#6aa9bc',1);rect(x+27,y+h-31,w-54,4,'#6aa9bc',1);
    }
    roomDetails(b);
  }
  function landmark(w){
    const {x,y,w:ww,h,kind,col}=w,g=ctx.g;
    rect(x+5,y+7,ww,h,'#172d3060',6);
    if(w.interior){
      const colors={table:'#b98553',sofa:'#c38665',bench:'#ba925d',shelf:'#889b99',growbed:'#967544',counter:'#ab7860',console:'#597883'};
      rect(x,y,ww,h,'#354344',4);rect(x+3,y+3,ww-6,h-6,colors[kind]||'#a08d77',3);
      if(kind==='sofa'||kind==='bench'){
        rect(x+5,y+3,ww-10,5,'#e4c6a0',2);
        for(let i=12;i<ww-6;i+=16)rect(x+i,y+9,2,h-13,'#6d574d',1);
      }else if(kind==='growbed'){
        rect(x+5,y+5,ww-10,h-10,'#66573c',2);
        for(let i=10;i<ww-5;i+=10){circ(x+i,y+h/2,5,'#7da35f');circ(x+i-1,y+h/2-2,2,'#d1df9d');}
      }else if(kind==='console'){
        rect(x+5,y+5,ww*.5,h-10,'#293e48',2);
        rect(x+7,y+7,ww*.5-4,3,'#83d3c2',1);
        for(let i=ww*.65;i<ww-4;i+=6)circ(x+i,y+h/2,2,'#f0d28b');
      }else if(kind==='shelf'||kind==='counter'){
        for(let i=7;i<ww-4;i+=12)rect(x+i,y+6,7,h-12,i%3?'#d5c49f':'#8daeb1',2);
      }else{rect(x+6,y+5,ww-12,3,'#e5bf88',2);circ(x+ww*.7,y+h/2,4,'#e5e1c1');}
      return;
    }
    if(['tank','antenna','fountain'].includes(kind)){
      rect(x,y,ww,h,'#32484a',10);
      circ(x+ww/2,y+h/2,Math.min(ww,h)*.46,col||'#7c9596');
      g.strokeStyle='#c5d1c6';g.lineWidth=5;g.stroke();
      circ(x+ww/2,y+h/2,Math.min(ww,h)*.29,kind==='fountain'?'#82d3d5':'#465d65');
      if(kind==='antenna'){rect(x+ww/2-3,y+11,6,h-22,'#d4d4bc',1);rect(x+12,y+h/2-3,ww-24,6,'#d4d4bc',1);}
      else if(kind==='fountain')circ(x+ww/2,y+h/2,9,'#d9eddb');
      else rect(x+ww*.28,y+h*.32,ww*.44,5,'#b9d5cf',2);
      return;
    }
    rect(x,y,ww,h,'#354343',5);rect(x+3,y+3,ww-6,h-6,col||'#8a8f80',3);
    if(kind==='container'||kind==='railcar'){
      for(let i=12;i<ww-10;i+=13)rect(x+i,y+7,3,h-14,'#43514d',1);
      rect(x+5,y+5,ww-10,3,'#d1c7ab',0);rect(x+ww-12,y+8,3,h-16,'#e2c6a1',1);
      if(kind==='railcar')for(let i=20;i<ww-16;i+=45)rect(x+i,y+8,21,13,'#c7d5c7',2);
    }else if(kind==='solar'){
      for(let i=8;i<ww-7;i+=22)for(let j=7;j<h-6;j+=21){rect(x+i,y+j,19,17,'#224d6b',1);rect(x+i+1,y+j+1,15,2,'#8cbdd2',0);}
    }else if(kind==='planter'){
      rect(x+4,y+4,ww-8,h-8,'#c7a16a',4);
      rect(x+7,y+7,ww-14,h-14,'#69563a',3);
      for(let i=15;i<ww-10;i+=21){circ(x+i,y+h*.37,10,'#4c7b42');circ(x+i+2,y+h*.67,9,'#8eb16a');}
    }else if(kind==='stall'){
      for(let i=5;i<ww-5;i+=20)rect(x+i,y+5,11,h-10,'#e9cba5',0);
      rect(x+5,y+h-8,ww-10,4,'#544640',1);
    }else if(kind==='pool'){
      rect(x+4,y+4,ww-8,h-8,'#f0d7a3',10);
      rect(x+9,y+9,ww-18,h-18,'#58b8d5',8);
      rect(x+14,y+13,ww-28,4,'#a4e4ec',2);
      for(let i=15;i<ww-12;i+=24)rect(x+i,y+h*.32,15,2,'#d0ebdb',1);
    }else if(kind==='stone'){
      g.fillStyle='#b1a58f';g.beginPath();g.moveTo(x+4,y+h*.6);g.lineTo(x+ww*.2,y+4);g.lineTo(x+ww*.7,y+5);g.lineTo(x+ww-5,y+h*.35);g.lineTo(x+ww*.7,y+h-4);g.lineTo(x+ww*.2,y+h-4);g.closePath();g.fill();
      rect(x+ww*.22,y+h*.35,ww*.44,3,'#d4c3a5',1);
    }
  }
  function wall(w){
    const {x,y,w:width,h}=w;
    if(w.kind){landmark(w);return;}
    rect(x+4,y+6,width,h,'#1d322e55',3);
    if(w.crate){drawSprite('crate',x+width/2,y+h/2,width,h);return}
    rect(x,y,width,h,'#273540',2);
    rect(x+2,y+2,width-4,h-5,w.style==='glasshouse'?'#81b9ac':w.style==='cabin'||w.style==='adobe'?'#a18b68':'#84919a',2);
    rect(x+2,y+2,width-4,2,'#c7d0ce',1);
    for(let i=32;i<Math.max(width,h)-5;i+=32){
      if(width>h)rect(x+i,y+1,2,h-3,'#475866',0);
      else rect(x+1,y+i,width-2,2,'#475866',0);
    }
  }
function draw(){
 const {g,dpr,W_,H_,P,cam,scale,time,state,ents,loot,shots,fx,feed,zone,bushes,walls,lock,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,dist,hidden,toggleAim,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 let zoom=ctx.zoom;
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#337d98';g.fillRect(0,0,W_,H_);
 const viewer=ctx.viewer||P;
 if(viewer.hp>0){cam.x=viewer.x;cam.y=viewer.y}
 const want=scale*(ctx.GUNS[activeGun(viewer)?.k]?.scope||1);zoom+=(want-zoom)*.12;ctx.zoom=zoom;
 const vw=W_/2/zoom+80,vh=H_/2/zoom+80,seen=(x,y,m=0)=>Math.abs(x-cam.x)<vw+m&&Math.abs(y-cam.y)<vh+m;
 g.save();g.translate(W_/2,H_/2);g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
 const nearCoast=!islandContains(cam.x,cam.y,W,Math.hypot(vw,vh)+220);
 if(nearCoast)islandWater(g,0,0,W);
 const layout=ctx.mapLayout;
 if(!layout)terrain(g,W);
 if(layout){
  biomeGround(g,layout);g.save();g.globalAlpha=.12;terrain(g,W);g.restore();if(nearCoast)islandBeach(g,0,0,W);
  for(const n of layout.natural||[])if(seen(n.x,n.y,Math.max(n.rx,n.ry)))naturalGround(n);
  for(const d of layout.sites)if(seen(d.cx,d.cy,920))siteGround(d);
  paintStreams(g,0,0,W);
  streets(layout.roadRoutes,cam.x-vw,cam.x+vw,cam.y-vh,cam.y+vh);
  for(const p of layout.props)if(seen(p.x+p.w/2,p.y+p.h/2,Math.max(p.w,p.h)/2))groundProp(p);
  vegetation(layout,seen);
 }
 if(nearCoast)g.restore();
 for(const b of ctx.buildings){if(seen(b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)/2))roomFloor(b);}
 for(const d of ctx.DISTRICTS){
   const x=d.x*W,y=d.y*W;
   if(seen(x,y,160))text(d.name,x,y-61,24,'#fff4d8','center');
 }
 if(ctx.waypoint&&seen(ctx.waypoint.x,ctx.waypoint.y,35)){
   const {x,y}=ctx.waypoint;
   circ(x,y,18,'#ffd66a45');g.strokeStyle='#ffda76';g.lineWidth=3;g.stroke();
   rect(x-2,y-12,4,24,'#ffda76',1);rect(x-12,y-2,24,4,'#ffda76',1);
 }
 for(const l of loot){
  if(!seen(l.x,l.y))continue;
  if(l.type==='gun'){pickup(l,time);continue}
  circ(l.x+2,l.y+5,15,'#142a3255');
  if(l.type==='chest'){chestModel(l)}
  else if(ammoTypeOf(l)){const a=AMMO_TYPES[ammoTypeOf(l)];rect(l.x-16,l.y-12,32,24,'#273841',4);rect(l.x-13,l.y-9,26,18,a.color,3);text(a.mark,l.x,l.y,13,'#15252c','center');text(String(l.amount),l.x,l.y+19,10,'#fff','center');}
  else if(l.type==='med'){itemModel('med',l.x,l.y)}
  else if(l.type==='armor'){itemModel('armor',l.x,l.y)}
  else drawSprite(l.type,l.x,l.y,34,34);
 }
 // Original mechanical encounter silhouettes and visible attack warning.
 for(const n of ctx.npcs||[]){
   if(!seen(n.x,n.y,100))continue;
   const r=n.r,c=n.col;
   g.save();g.translate(n.x,n.y);g.rotate(n.a);
   if(n.role==='carrier'){
     rect(-r-7,-r,r*2+14,r*2,'#182633',8);
     for(const y of [-r,r-8])rect(-r-7,y,r*2+14,8,'#0d1820',3);
     rect(-r,-r+9,r*2-6,r*2-18,'#526578',5);
     rect(-15,-15,27,30,c,4);rect(r-12,-10,15,20,'#204554',3);
     if(n.shielded){g.strokeStyle='#85dfff';g.lineWidth=3;g.beginPath();g.arc(0,0,r+12,0,TAU);g.stroke();}
   }else{
     circ(0,0,r+4,'#182633');circ(0,0,r,c);circ(0,0,r-7,'#354754');
     if(n.role==='boss'){rect(-r-9,-r+9,12,r*2-18,c,4);rect(r-3,-r+9,12,r*2-18,c,4);}
     circ(0,0,r*.4,c);rect(0,-3,r+8,6,'#d9ecf2',3);
   }
   g.restore();
   if(n.windup>0){
     const a=n.aim,length=115;g.strokeStyle='#ffe3a3';g.lineWidth=3;g.setLineDash([8,5]);g.beginPath();g.moveTo(n.x,n.y);g.lineTo(n.x+Math.cos(a)*length,n.y+Math.sin(a)*length);g.stroke();g.setLineDash([]);
     g.strokeStyle='#ffe3a3';g.beginPath();g.arc(n.x,n.y,r+10,0,TAU);g.stroke();
   }
   text(n.name,n.x,n.y-r-24,12,'#fff4dd','center');
   rect(n.x-32,n.y-r-16,64,7,'#172532',2);rect(n.x-32,n.y-r-16,64*n.hp/n.maxHp,7,c,2);
   if(n.shielded)text('ESCORT SHIELD',n.x,n.y+r+13,10,'#9ce6ff','center');
 }
 for(const e of ents){
  if(e.hp<=0||!seen(e.x,e.y,65)||(e!==viewer&&hidden(e)&&dist(e,viewer)>70))continue;
  fighter(e,e===viewer);
  if(e.cosmetics?.banner){rect(e.x-19,e.y-46,38,8,e.cosmetics.banner.color,2);text(['⚑','▣','◈','⛨','⚐'][e.cosmetics.banner.variant],e.x,e.y-42,8,'#14201c','center');}
  if(e!==P){text((allied(e,P)?'◆ ':'')+e.name,e.x,e.y-34,12,allied(e,P)?'#a6f7c6':'#fff','center');rect(e.x-18,e.y-25,36,5,'#14201c',2);rect(e.x-18,e.y-25,36*e.hp/(e.maxHp||100),5,e.armor>0?'#6fb2ff':'#8ee36b',2)}
 }
 if(lock&&lock.hp>0&&P.hp>0){g.strokeStyle='#ff5a36';g.lineWidth=3;g.beginPath();g.arc(lock.x,lock.y,25,0,TAU);for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),n=Math.sin(a);g.moveTo(lock.x+c*19,lock.y+n*19);g.lineTo(lock.x+c*33,lock.y+n*33)}g.stroke()}
 for(const b of shots)bulletModel(b);
 for(const f of fx){if(f.damageText!==undefined)text(f.damageText,f.x,f.y,16,f.col||'#fff','center');else if(f.shape==='spark'||f.shape==='star'){g.save();g.translate(f.x,f.y);g.rotate(f.t*8);for(let a=0;a<(f.shape==='star'?5:4);a++){g.rotate(TAU/(f.shape==='star'?5:4));rect(0,-1,7,2,f.col,0);}g.restore();}else if(f.shape==='shard'||f.shape==='confetti'){g.save();g.translate(f.x,f.y);g.rotate(f.t*8);rect(-4,-2,8,4,f.col,0);g.restore();}else if(f.shape==='ring'){g.beginPath();g.arc(f.x,f.y,4+12*(1-f.t),0,TAU);g.strokeStyle=f.col;g.lineWidth=2;g.stroke();}else circ(f.x,f.y,4,f.col)}
 for(const b of bushes){if(!seen(b.x,b.y,b.r*1.25))continue;const a=dist(b,viewer)<b.r?.58:1;g.save();g.globalAlpha=a;drawSprite('bush',b.x,b.y,b.r*2.5,b.r*2.1);g.restore()}
 for(const w of walls)if(seen(w.x+w.w/2,w.y+w.h/2,Math.max(w.w,w.h)/2+12))wall(w);
 g.fillStyle='rgba(123,77,255,.34)';g.beginPath();g.rect(-W,-W,3*W,3*W);g.moveTo(zone.x+zone.r,zone.y);g.arc(zone.x,zone.y,zone.r,0,TAU,true);g.fill("evenodd");
 g.strokeStyle='#c9b3ff';g.lineWidth=5;g.beginPath();g.arc(zone.x,zone.y,zone.r,0,TAU);g.stroke();
 if(zone.to){g.setLineDash([14,12]);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(zone.to.x,zone.to.y,zone.to.r,0,TAU);g.stroke();g.setLineDash([])}
 g.restore();
 if(state==='play'&&P.hp>0)hud();else {buttons=[];if(state==='play')text('Watching teammate · '+viewer.name,W_/2,30,16,'#a5e8ca','center');}
}
// Cache static terrain separately from moving storm markers and contestants.
// Canvas dimensions depend only on the displayed map, not the world size.
let mapCacheLayout=null;const mapCache=new Map();
function mapBase(g,mx,my,m,full,layout){
 const k=m/ctx.W;
 islandWater(g,mx,my,m);g.fillStyle='#86b957';g.fillRect(mx,my,m,m);
 if(!layout){islandBeach(g,mx,my,m);g.restore();return;}
 biomeGround(g,layout,mx,my,k);islandBeach(g,mx,my,m);
 for(const n of layout.natural||[])wildernessShape(g,n,mx,my,k);
 for(const d of layout.sites)districtGround(g,d,mx,my,k);
 for(const n of layout.natural||[])if(n.kind==='grassbank'){
   const p=pondFor(n);g.fillStyle='#72b2bf';g.beginPath();g.ellipse(mx+p.x*k,my+p.y*k,p.rx*k,p.ry*k,p.angle,0,Math.PI*2);g.fill();
 }
 paintStreams(g,mx,my,m);
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const r of layout.roadRoutes){g.strokeStyle=r.major?'#8e887a':'#b49a6b';g.lineWidth=Math.max(.8,r.width*k);g.beginPath();g.moveTo(mx+r.points[0].x*k,my+r.points[0].y*k);for(const p of r.points.slice(1))g.lineTo(mx+p.x*k,my+p.y*k);g.stroke();}
 g.restore();
 if(full)for(const p of layout.props){g.fillStyle=p.col||'#8c927b';g.fillRect(mx+p.x*k,my+p.y*k,Math.max(1,p.w*k),Math.max(1,p.h*k));}
 const roofs={cabin:'#675744',adobe:'#826d52',utility:'#52636a',warehouse:'#3e5055',glasshouse:'#4c7664',market:'#795b46',station:'#596b6b',lab:'#4d6775'};
 for(const p of ctx.buildings){g.fillStyle=roofs[p.style]||'#3b4c4b';g.fillRect(mx+p.x*k,my+p.y*k,Math.max(full?1:.6,p.w*k),Math.max(full?1:.6,p.h*k));}
 if(full){
   for(const p of ctx.walls)if(p.kind&&!p.interior){g.fillStyle=p.col||'#647d6e';g.fillRect(mx+p.x*k,my+p.y*k,Math.max(1,p.w*k),Math.max(1,p.h*k));}
   g.fillStyle='#3c6746';for(const b of ctx.bushes)if(b.r>=30){g.beginPath();g.arc(mx+b.x*k,my+b.y*k,Math.max(1.2,b.r*k*.6),0,Math.PI*2);g.fill();}
 }
 g.restore();
}
function mapGraphic(mx,my,m,full=false){
 const {g,zone:z,P,W,mapLayout:layout}=ctx,k=m/W;
 g.save();g.beginPath();g.rect(mx,my,m,m);g.clip();
 if(mapCacheLayout!==layout){mapCacheLayout=layout;mapCache.clear();}
 const key=String(full)+':'+Math.round(m);
 let tile=mapCache.get(key);
 if(!tile){
   tile=globalThis.document?.createElement?.('canvas');
   if(tile?.getContext){tile.width=tile.height=Math.ceil(m);const mg=tile.getContext('2d');if(mg){mapBase(mg,0,0,tile.width,full,layout);if(mapCache.size>=4)mapCache.clear();mapCache.set(key,tile);}else tile=null;}
 }
 if(tile?.getContext)g.drawImage(tile,mx,my,m,m);else mapBase(g,mx,my,m,full,layout);
 g.strokeStyle='#c4a8ff';g.lineWidth=full?3:1.5;g.beginPath();g.arc(mx+z.x*k,my+z.y*k,z.r*k,0,Math.PI*2);g.stroke();
 if(z.to){g.setLineDash(full?[5,4]:[]);g.strokeStyle='#fff';g.lineWidth=full?2:1;g.beginPath();g.arc(mx+z.to.x*k,my+z.to.y*k,z.to.r*k,0,Math.PI*2);g.stroke();g.setLineDash([]);}
 for(const d of ctx.DISTRICTS)if(full){const x=mx+d.x*m,y=my+d.y*m,size=Math.max(7,Math.min(11,m*.017));text(m<280?d.short.slice(0,5):d.short,x,y+Math.max(size*1.1,d.bounds.maxY*k+size*.55),size,'#fff8df','center');}
 for(const e of ctx.events||[]){
   if(e.cancelled||e.defeated)continue;
   const n=e.carrier,x=mx+n.x*k,y=my+n.y*k,r=full?6:3.5;
   if(e.def.kind==='convoy'){rect(x-r,y-r,r*2,r*2,e.def.color,1);g.strokeStyle='#163340';g.lineWidth=1;g.stroke();}
   else {circ(x,y,r,e.def.color);g.strokeStyle='#3d2844';g.lineWidth=1;g.stroke();}
   if(full)text(e.def.kind==='convoy'?'CONVOY':'BOSS',x,y-r-3,8,'#fff','center');
 }
 for(const c of ctx.loot)if(c.resupply&&!c.opened){
   const x=mx+c.x*k,y=my+c.y*k,r=full?5:3;
   rect(x-r,y-r,r*2,r*2,'#5cd7f0',1);g.strokeStyle='#153e52';g.lineWidth=1;g.stroke();
   if(full){rect(x-3,y-1,6,2,'#fff',0);rect(x-1,y-3,2,6,'#fff',0);}
 }
 if(ctx.waypoint){
   const x=mx+ctx.waypoint.x*k,y=my+ctx.waypoint.y*k,r=full?6:4;
   g.fillStyle='#ffda76';g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill();g.strokeStyle='#785721';g.lineWidth=1;g.stroke();
 }
 for(const e of ctx.ents)if(e.hp>0&&allied(e,P))circ(mx+e.x*k,my+e.y*k,full?4:2.8,'#8ff4bd');
 circ(mx+P.x*k,my+P.y*k,full?5:3.5,'#ff633e');g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();g.restore();
}
function overview(){
 const {W_,H_,g}=ctx;
 rect(0,0,W_,H_,'#101f1de8',0);const m=Math.max(50,Math.min(W_-26,H_-104,680)),x=(W_-m)/2,y=(H_-m)/2+12;
 text('ISLAND MAP',W_/2,y-24,20,'#f6efdb','center');
 mapGraphic(x,y,m,true);
 const bx=W_-84,by=8;rect(bx,by,74,32,'#344c41',5);text('CLOSE',bx+37,by+16,12,'#fff','center');
 text('Tap land to set or clear a waypoint',W_/2,y+m+15,11,'#f6efdb','center');
 text('Cyan: supplies · Circles: bosses · Squares: convoys',W_/2,y+m+29,10,'#f6efdb','center');
 buttons=[{id:'mapClose',x:bx,y:by,w:74,h:32,act:()=>ctx.toggleMap(false)},
   {id:'mapPin',x,y,w:m,h:m,act:p=>{
     if(!p||p.x<x||p.x>x+m||p.y<y||p.y>y+m)return;
     const point={x:(p.x-x)*ctx.W/m,y:(p.y-y)*ctx.W/m};
     if(!islandContains(point.x,point.y,ctx.W,16))return;
     ctx.setWaypoint(ctx.waypoint&&Math.hypot(point.x-ctx.waypoint.x,point.y-ctx.waypoint.y)<ctx.W/m*15?null:point);
   }}];
}
function hud(){
 const {g,W_,H_,P,time,ents,feed,zone,sticks,autoAim,GUNS,ZR,HEAL,W,TAU,nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap}=ctx;
 const {pressed,touchUI}=ctx,alive=ents.filter(e=>e.hp>0).length,short=H_<430,portrait=H_>W_;
 text(`${alive} alive   ${P.kills} KO${ctx.mode?.size>1?" · "+remainingTeams(ents).size+" teams":""}`,12,20,short?14:18);
 const z=zone;text(z.phase>=ZR.length?'Final circle':z.shrinking?`Storm closing ${Math.ceil(z.t)}s`:`Storm moves in ${Math.ceil(z.t)}s`,12,42,12,'#d9c9ff');
 feed.slice(0,2).forEach((f,i)=>text(f.s,12,62+i*16,11));
 const right=W_-48,base=H_-132,rad=short?25:30,actionRadius=short?34:40;
 const rowGap=short?68:78,columnGap=portrait?76:short?96:92;
 // Reserve room for the minimap caption and the expanded touch hitboxes.
 // Compact landscape uses a third action column instead of stacking reload
 // into the map. Very short displays also shift the heal/interaction row.
 const mapLimit=portrait?Infinity:Math.max(44,base-actionRadius-30);
 const m=Math.min(portrait?96:short?86:120,W_*.23,mapLimit),mx=W_-m-10,my=8;
 const mapBottom=my+m+22;
 const compactReload=!portrait&&base-2*rowGap-rad-6<mapBottom;
 const compactHeal=!portrait&&base-rowGap-rad-6<mapBottom;
 mapGraphic(mx,my,m);
 text('MAP',mx+m/2,my+m-8,9,'#fff','center');
 const local=districtAt(P.x,P.y,W);
 text(local?.name||'Open country',mx+m/2,my+m+12,10,'#f3ebd7','center');
 if(ctx.mapOpen){overview();return;}
 if(ctx.waypoint){
   const dx=ctx.waypoint.x-P.x,dy=ctx.waypoint.y-P.y,a=Math.atan2(dy,dx);
   const x=W_/2,y=short?17:24;
   g.save();g.translate(x-36,y);g.rotate(a);g.fillStyle='#ffda76';g.beginPath();g.moveTo(8,0);g.lineTo(-5,-5);g.lineTo(-3,0);g.lineTo(-5,5);g.closePath();g.fill();g.restore();
   text(Math.round(Math.hypot(dx,dy))+' u',x+4,y,12,'#ffda76','center');
 }
 if(Math.hypot(P.x-z.x,P.y-z.y)>z.r)text('IN THE STORM — get inside the circle',W_/2,H_*.3,14,'#ffb3a3','center');
 buttons=[{id:'map',x:mx,y:my,w:m,h:m,act:()=>ctx.toggleMap()}];const down=id=>pressed.id===id&&time-pressed.t<.14,bw=Math.min(330,W_*.62),bx=(W_-bw)/2,barY=H_-17;
 rect(bx,barY,bw,10,'rgba(16,32,28,.85)');rect(bx,barY,bw*P.hp/(P.maxHp||100),10,P.hp>35?'#8ee36b':'#ff5a36');rect(bx,barY-5,bw*P.armor/100,3,'#6fb2ff',1);text(Math.ceil(P.hp),W_/2,barY-7,10,'#fff','center');
 const gap=4,slotW=(bw-gap*4)/5,sy=H_-85;
 for(let i=0;i<5;i++){
   const item=P.slots[i],x=bx+i*(slotW+gap),on=i===P.cur;
   rect(x,sy,slotW,44,on?'#315a4d':'#10201cdd',6);
   if(item){
     const color=isGun(item)?GUNS[item.k].col:'#a1d6b7';
     rect(x+2,sy+41,slotW-4,3,color,1);
     drawSprite(itemSprite(item),x+slotW/2,sy+21,Math.min(40,slotW-5),Math.min(34,slotW-5));
     text(isGun(item)?(on&&P.rel?'…':String(item.ammo)):'×'+item.count,x+slotW-4,sy+35,10,'#f3f1e4','right');
   }
   text(String(i+1),x+5,sy+7,9,on?'#fff0b0':'#a1b4aa');
   if(item)buttons.push({id:'s'+i,x,y:sy,w:slotW,h:44,act:()=>ctx.selectItem(P,i)});
 }

 const btn=(id,x,y,rad,label,sub,act,ring=0)=>{x=Math.max(rad+4,Math.min(W_-rad-4,x));y=Math.max(rad+4,Math.min(H_-rad-4,y));buttons.push({id,x:x-rad,y:y-rad,w:rad*2,h:rad*2,act});circ(x,y,down(id)?rad*.94:rad,'rgba(16,32,28,.88)');if(ring){g.strokeStyle='#8ee36b';g.lineWidth=4;g.beginPath();g.arc(x,y,rad-2,-TAU/4,-TAU/4+TAU*ring);g.stroke()}text(label,x,y-6,12,'#f3f1e4','center');if(sub)text(sub,x,y+9,9,'#b9c9bd','center')};
 const held=activeItem(P);
 if(isGun(held)){const a=AMMO_TYPES[ctx.GUNS[held.k].ammoType];text(held.ammo+' / '+reserveFor(P,held)+' '+a.label, W_/2,sy-12,12,a.color,'center');}
 if(isGun(held))btn('fire',right,base,actionRadius,'FIRE','',null);
 else if(held)btn('useItem',right,base,actionRadius,P.heal&&held.type==='med'?'USING…':'USE',itemName(held),()=>ctx.useSelected(P),P.heal&&held.type==='med'?1-P.heal/HEAL:0);
 btn('heal',right-(compactHeal?columnGap:0),base-rowGap,rad,P.heal?'Heal…':'Heal',`×${(supplyCount(P,'med')+supplyCount(P,'bandage'))}`,()=>startHeal(P),P.heal?1-P.heal/HEAL:0);
 btn('rel',compactReload?right-2*columnGap:right,compactReload?base:base-2*rowGap,rad,'Reload','',()=>reload(P));
 btn('aim',right-(portrait?70:columnGap),base,rad,'Aim',autoAim?'auto':'manual',ctx.toggleAim);
 const c=nearbyChest(P),l=nearGun(P);
 if(c)btn('openChest',right-(compactHeal?2*columnGap:columnGap),base-(short?72:82),rad,ctx.openingChest?.chest===c?'Working':'OPEN',c.resupply?'Supplies':c.rare?'Rare chest':'Chest',()=>openChest(nearbyChest(P)),ctx.openingChest?.chest===c?ctx.openingChest.t/(ctx.openingChest.duration||chestOpenSeconds(c)):0);
 else if(l)btn('take',right-(compactHeal?2*columnGap:columnGap),base-(short?72:82),rad,'Take',ammoTypeOf(l)?AMMO_TYPES[ammoTypeOf(l)].label+' ammo':itemName(l.gun||{type:l.type}),()=>{const n=nearGun(P);if(n)takeGun(P,n)});
 // Event title, shield status and health without covering the minimap.
 const event=(ctx.events||[]).filter(e=>!e.cancelled&&!e.defeated&&ctx.dist(P,e.carrier)<750).sort((a,b)=>ctx.dist(P,a.carrier)-ctx.dist(P,b.carrier))[0];
 if(event){
   const n=event.carrier,boxW=Math.min(W_-24,310),bx=(W_-boxW)/2,by=portrait?Math.max(100,mapBottom+6):short?90:94;
   rect(bx,by,boxW,40,'#152735e8',7);
   text(event.def.title+' · '+GUNS[event.def.weapon].n,W_/2,by+10,11,event.def.color,'center');
   const msg=!n.active?'Arrives in '+Math.max(0,Math.ceil(event.activeAt-time))+'s':n.shielded?'Escort drones remaining: '+event.members.filter(m=>m.role==='escort'&&m.hp>0).length:Math.ceil(n.hp)+' / '+n.maxHp+' integrity';
   text(msg,W_/2,by+25,10,'#f8efd9','center');
   rect(bx+9,by+33,boxW-18,3,'#334959',1);rect(bx+9,by+33,(boxW-18)*n.hp/n.maxHp,3,event.def.color,1);
 }
 if(touchUI)for(const s of Object.values(sticks)){if(s.fire&&Math.hypot(s.x,s.y)<=.35)continue;circ(s.ox,s.oy,42,'rgba(255,255,255,.14)');circ(s.ox+s.x*42,s.oy+s.y*42,19,'rgba(255,255,255,.5)')}
}
  return { draw, get buttons(){return buttons;} };
}

