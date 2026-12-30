import {COAST,islandContains,islandSegmentClear} from "./island.js";
import {regionAt,REGIONS,nearStream} from "./terrain.js";
// Original fixed landmark plans; only loot and outlying scenery vary each match.
// Coordinates are relative to each POI center in world-space units.
const original=[
  {id:'grove',name:'Copper Grove',short:'Grove',x:.17,y:.19,color:'#587c4d',ground:'#72925d',radius:710,theme:'grove',chests:7,desc:'Orchard trails and timber cabins'},
  {id:'works',name:'Rainwater Works',short:'Works',x:.49,y:.16,color:'#739a99',ground:'#9ba9a0',radius:710,theme:'works',chests:6,desc:'Waterworks, pump rooms and tanks'},
  {id:'yards',name:'Slate Yards',short:'Yards',x:.82,y:.20,color:'#79878d',ground:'#9ba39e',radius:710,theme:'yards',chests:8,desc:'Freight sheds and container rows'},
  {id:'gardens',name:'Glasshouse Gardens',short:'Gardens',x:.19,y:.49,color:'#86ad63',ground:'#91aa72',radius:710,theme:'gardens',chests:6,desc:'Greenhouses and garden beds'},
  {id:'crossing',name:'Willow Crossing',short:'Crossing',x:.50,y:.49,color:'#a69b76',ground:'#b4aa87',radius:710,theme:'crossing',chests:9,desc:'Central market and town square'},
  {id:'station',name:'Sunspill Station',short:'Station',x:.82,y:.52,color:'#bba276',ground:'#c5b494',radius:710,theme:'station',chests:7,desc:'Rail depot and platform lanes'},
  {id:'basin',name:'Sunset Basin',short:'Basin',x:.16,y:.82,color:'#ce9c65',ground:'#c7b07c',radius:710,theme:'basin',chests:6,desc:'Desert lodges and resort courtyard'},
  {id:'quarry',name:'Driftstone Quarry',short:'Quarry',x:.49,y:.81,color:'#aaa28d',ground:'#b3a68b',radius:710,theme:'quarry',chests:6,desc:'Stone terraces and processing sheds'},
  {id:'relay',name:'Northstar Relay',short:'Relay',x:.83,y:.81,color:'#688390',ground:'#9daeb0',radius:710,theme:'relay',chests:7,desc:'Communications compound and solar arrays'}
];
const additions=[
 ['frostport','Frostport','harbor',6,'Frozen wharf and warehouses'],
 ['observatory','Starfall Observatory','research',6,'Telescopes and research labs'],
 ['icebreak','Icebreak Camp','lodge',5,'Polar outpost and supply shelters'],
 ['pinewatch','Pinewatch','lodge',5,'Forest ranger cabins'],
 ['windmill','Windmill Fields','farm',6,'Granaries and windmill paddocks'],
 ['mistlake','Mistlake Lodge','harbor',6,'Lakeside boathouses'],
 ['foundry','Ironveil Foundry','industry',7,'Smelting sheds and machinery'],
 ['snowline','Snowline Depot','industry',6,'Winter cargo depot'],
 ['basalt','Basalt Bluff','ruins',5,'Dark stone ruins'],
 ['orchard','Amber Orchard','farm',6,'Fruit storage and orchard rows'],
 ['archive','Hollow Archive','research',6,'Archive wings and reading courtyards'],
 ['harbor','Tideglass Harbor','harbor',7,'Coastal cargo and dock buildings'],
 ['lantern','Lantern Village','lodge',6,'Village lanes and gathering hall'],
 ['canal','Reedwater Canal','harbor',6,'Canal-side storehouses'],
 ['commons','Clover Commons','farm',6,'Farmland and communal barns'],
 ['workshop','Brass Workshop','industry',6,'Mechanical workshops'],
 ['boardwalk','Driftwood Boardwalk','harbor',6,'Boardwalk shops and kiosks'],
 ['ridgegate','Ridgegate Ruins','ruins',5,'Stone towers and courtyards'],
 ['canyon','Redrock Canyon','ruins',6,'Canyon shelters and boulders'],
 ['marigold','Marigold Ranch','farm',6,'Ranch houses and paddocks'],
 ['solar','Helio Array','research',6,'Solar labs and energy storage'],
 ['saltflats','Saltflat Outpost','ruins',5,'Salt-worn shelters'],
 ['embercamp','Ember Camp','lodge',5,'Desert expedition camp'],
 ['oasis','Mirage Oasis','harbor',6,'Oasis market and pools'],
 ['stonefield','Stonefield','ruins',6,'Ancient rock structures'],
 ['dunes','Saffron Dunes','lodge',5,'Sandstone shelters'],
 ['signalpoint','Signalpoint','research',6,'Remote antenna station']
];
// Coordinates are authored on the coast itself, with staggered settlements,
// uneven gaps, and no underlying rectangular grid. All names/vault IDs survive.
const positions=[
 ['frostport',.351,.182],['observatory',.575,.196],['lantern',.437,.297],['snowline',.465,.183],['works',.581,.300],['relay',.674,.204],
 ['pinewatch',.210,.335],['gardens',.165,.525],['grove',.318,.376],['mistlake',.240,.213],['orchard',.258,.471],['icebreak',.318,.281],
 ['windmill',.411,.448],['archive',.594,.402],['commons',.547,.556],['workshop',.503,.367],['crossing',.519,.459],
 ['canal',.704,.509],['yards',.712,.305],['harbor',.902,.484],['station',.797,.426],['boardwalk',.806,.561],
 ['foundry',.259,.689],['quarry',.420,.823],['stonefield',.429,.643],['marigold',.319,.570],['basalt',.308,.791],['ridgegate',.188,.750],['signalpoint',.164,.647],['canyon',.388,.730],
 ['basin',.625,.725],['solar',.833,.658],['oasis',.557,.841],['dunes',.740,.731],['embercamp',.695,.619],['saltflats',.501,.731]
];
const palettes={harbor:['#568c93','#9bbfc2'],research:['#7389a2','#bdced8'],lodge:['#748b77','#a6b995'],farm:['#9b9e61','#c4cb8b'],industry:['#927b6d','#c3a58d'],ruins:['#a38a76','#c4ad8e']};
const byId=new Map([...original,...additions.map(([id,name,theme,chests,desc])=>({id,name,short:name.split(' ')[0],theme,chests,desc,radius:710,color:palettes[theme][0],ground:palettes[theme][1]}))].map(d=>[d.id,d]));
export const DISTRICTS=Object.freeze(positions.map(([id,x,y])=>Object.freeze({...byId.get(id),x,y,region:regionAt(x,y).name})));
export function districtAt(x,y,size,margin=0){
  return DISTRICTS.find(d=>Math.hypot(x-d.x*size,y-d.y*size)<=d.radius+margin)||null;
}
export function buildPOILayout({W,addWall,buildings,bushes}){
  const roads=[],roadRoutes=[],sites=[],props=[],lootAnchors=[],spawnAnchors=[],natural=[];
  // Build a short, irregular mesh: a connected spanning backbone plus local
  // loops. Roads follow cardinal entrances at the settlements and curve between them.
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const worldPoints=DISTRICTS.map(d=>({...d,x:d.x*W,y:d.y*W}));
  const candidates=[];
  function makeRoute(a,b,index){
    const span=distance(a,b),dx=b.x-a.x,dy=b.y-a.y;
    const horizontal=Math.abs(dx)>Math.abs(dy),lead=Math.min(590,span*.32),ux=horizontal?Math.sign(dx):0,uy=horizontal?0:Math.sign(dy);
    const entry={x:a.x+ux*lead,y:a.y+uy*lead},exit={x:b.x-ux*lead,y:b.y-uy*lead};
    for(const bend of [1,-1,.48,-.48,0]){
      const deviation=bend*(130+(index*73%235));
      const mid={x:(entry.x+exit.x)/2-dy/span*deviation,y:(entry.y+exit.y)/2+dx/span*deviation};
      const points=[{x:a.x,y:a.y},entry],corners=[];
      const tangent={x:(exit.x-entry.x)*.19,y:(exit.y-entry.y)*.19};
      function cubic(from,c1,c2,to){
        const first=points.length-1;
        for(let i=1;i<=12;i++){const t=i/12,u=1-t;points.push({x:u*u*u*from.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*to.x,y:u*u*u*from.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*to.y});}
        corners.push({from:first,to:points.length-1});
      }
      cubic(entry,{x:entry.x+ux*span*.12,y:entry.y+uy*span*.12},{x:mid.x-tangent.x,y:mid.y-tangent.y},mid);
      cubic(mid,{x:mid.x+tangent.x,y:mid.y+tangent.y},{x:exit.x-ux*span*.12,y:exit.y-uy*span*.12},exit);
      points.push({x:b.x,y:b.y});
      if(!points.every((p,i)=>islandContains(p.x,p.y,W,70)&&(!i||islandSegmentClear(points[i-1],p,W,70))))continue;
      if(worldPoints.some(d=>d.id!==a.id&&d.id!==b.id&&points.some(p=>distance(p,d)<840)))continue;
      return {points,corners};
    }
    return null;
  }
  for(let i=0;i<worldPoints.length;i++)for(let j=i+1;j<worldPoints.length;j++){
    const a=worldPoints[i],b=worldPoints[j],length=distance(a,b);
    if(length>W*.24)continue;
    const route=makeRoute(a,b,i*37+j);
    if(route)candidates.push({i,j,a,b,length,...route});
  }
  candidates.sort((a,b)=>a.length-b.length);
  const parent=worldPoints.map((_,i)=>i),root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
  const selected=[],degree=worldPoints.map(()=>0);
  function choose(r,major){selected.push({...r,major});degree[r.i]++;degree[r.j]++;}
  for(const r of candidates){const a=root(r.i),b=root(r.j);if(a!==b){parent[a]=b;choose(r,true);}}
  if(selected.length!==worldPoints.length-1)throw Error('Island road network disconnected');
  const cross=(a,b,c,d)=>{
    const det=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    return det(a,b,c)*det(a,b,d)<0&&det(c,d,a)*det(c,d,b)<0;
  };
  for(const r of candidates){
    if(selected.length>=48)break;
    if(degree[r.i]>=4||degree[r.j]>=4||selected.some(s=>s.i===r.i&&s.j===r.j||cross(s.a,s.b,r.a,r.b)))continue;
    choose(r,false);
  }
  for(const r of selected){
    const index=roadRoutes.length,{points,corners}=r,width=r.major?104:70,half=width/2+8;
    for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i];roads.push({x:Math.min(p.x,q.x)-half,y:Math.min(p.y,q.y)-half,w:Math.abs(p.x-q.x)+half*2,h:Math.abs(p.y-q.y)+half*2,route:index,kind:i===1||i===points.length-1?'straight':'corner'});}
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    roadRoutes.push({id:index,from:r.a.id,to:r.b.id,points,corners,width,major:r.major,x:Math.min(...xs)-half,y:Math.min(...ys)-half,w:Math.max(...xs)-Math.min(...xs)+half*2,h:Math.max(...ys)-Math.min(...ys)+half*2});
  }
  // Wilderness is distributed in irregular gaps, with different cover densities
  // and sizes per biome; no decoration or solid cover on roads or inside POIs.
  let seed=43197;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const offRoad=(x,y,r)=>!roads.some(b=>x+r>b.x&&x-r<b.x+b.w&&y+r>b.y&&y-r<b.y+b.h);
  for(let attempt=0;attempt<4200&&natural.length<48;attempt++){
    const x=(.08+rand()*.84)*W,y=(.08+rand()*.84)*W,rx=230+rand()*520,ry=rx*(.5+rand()*.48);
    if(!islandContains(x,y,W,Math.max(rx,ry)+45)||worldPoints.some(d=>distance(d,{x,y})<Math.max(rx,ry)+800)||natural.some(n=>distance(n,{x,y})<(n.rx+rx)*.87)||!offRoad(x,y,Math.min(rx,ry)*.44)||nearStream(x,y,W,Math.min(rx,ry)*.45))continue;
    const region=regionAt(x/W,y/W).name;
    const kinds=region==='Frostlands'?['ridge','snowfield','ridge']:region==='Sunbelt'?['dunes','ridge','grassbank']:region==='Copper Highlands'?['ridge','woodland','dunes']:region==='River Country'?['grassbank','woodland','grassbank']:['woodland','woodland','grassbank','ridge'];
    const kind=kinds[Math.floor(rand()*kinds.length)],angle=rand()*Math.PI;
    natural.push({x,y,rx,ry,kind,angle});
    const count=kind==='woodland'?23:kind==='grassbank'?10:kind==='ridge'?12:6;
    for(let i=0;i<count;i++){
      const a=i*2.39996,r=.21+.75*Math.sqrt((i+1)/count),px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
      if(!islandContains(px,py,W,60)||!offRoad(px,py,58)||nearStream(px,py,W,65)||worldPoints.some(d=>distance(d,{x:px,y:py})<780))continue;
      if(kind==='ridge'&&i%3===0)addWall({x:px-35,y:py-27,w:70,h:54,kind:'stone',col:'#978e7d'});
      else if(kind!=='snowfield')bushes.push({x:px,y:py,r:28+i%4*4});
    }
  }
  const biomes=REGIONS;
  for(const d of DISTRICTS){
    const cx=d.x*W,cy=d.y*W,site={...d,cx,cy,x0:cx-640,y0:cy-610,w:1280,h:1220};
    sites.push(site);
    function room(dx,dy,w,h,style='wood',door=88){
      const x=cx+dx-w/2,y=cy+dy-h/2,t=16;
      const b={x,y,w,h,color:d.color,style,poi:d.id};buildings.push(b);
      // Four broad doorways; this keeps interiors and chest spawns reachable.
      const a=(w-door)/2,c=(h-door)/2;
      for(const v of [{x,y,w:a,h:t},{x:x+w-a,y,w:a,h:t},{x,y:y+h-t,w:a,h:t},{x:x+w-a,y:y+h-t,w:a,h:t},
        {x,y:y+t,w:t,h:c-t},{x,y:y+h-c,w:t,h:c-t},{x:x+w-t,y:y+t,w:t,h:c-t},{x:x+w-t,y:y+h-c,w:t,h:c-t}]){
        if(v.w>0&&v.h>0)addWall({...v,style,poi:d.id});
      }
      // Small, solid furnishings make large rooms distinct without narrowing
      // the four central door lanes. Compact rooms stay open.
      if(w>=240&&h>=190){
        const kinds={cabin:'table',adobe:'sofa',utility:'console',warehouse:'shelf',glasshouse:'growbed',market:'counter',station:'bench',lab:'console'};
        const kind=kinds[style]||'table',fw=Math.min(54,(w-door)/2-34),fh=24;
        if(fw>=28){
          for(const [px,py] of [[x+26,y+26],[x+w-26-fw,y+h-26-fh]]){
            addWall({x:px,y:py,w:fw,h:fh,kind,interior:true,poi:d.id,style});
          }
        }
      }
      lootAnchors.push({x:cx+dx,y:cy+dy,poi:d.id,inside:true});
    }
    function solid(dx,dy,w,h,kind,col){
      addWall({x:cx+dx-w/2,y:cy+dy-h/2,w,h,kind,col,poi:d.id});
    }
    function deco(dx,dy,w,h,kind,col){props.push({x:cx+dx-w/2,y:cy+dy-h/2,w,h,kind,col,poi:d.id});}
    function bush(dx,dy,r=40){bushes.push({x:cx+dx,y:cy+dy,r});}
    function loot(dx,dy){lootAnchors.push({x:cx+dx,y:cy+dy,poi:d.id,inside:false});}
    // An open paved center and clear east/west/north/south streets between rooms.
    spawnAnchors.push({x:cx,y:cy,poi:d.id});
    for(const [x,y] of [[-220,0],[220,0],[0,-220],[0,220]])loot(x,y);
    switch(d.theme){
      case 'grove':
        for(const x of [-350,350])for(const y of [-345,345])room(x,y,242,190,'cabin');
        room(0,-445,260,148,'cabin');room(0,445,260,148,'cabin');
        for(const x of [-520,-410,-300,300,410,520])for(const y of [-155,155])bush(x,y,39);
        deco(0,0,200,200,'ring','#a49262');deco(-445,0,190,110,'trail','#ac9a70');deco(445,0,190,110,'trail','#ac9a70');
        break;
      case 'works':
        room(-335,-355,370,250,'utility');room(355,-365,240,180,'utility');room(-365,355,220,210,'utility');
        room(340,365,330,220,'utility');
        for(const x of [-480,-315,315,480])solid(x,-120,108,108,'tank','#68a2b0');
        deco(0,0,230,170,'utility','#698c91');deco(-350,205,305,64,'pipe','#567d83');deco(350,205,305,64,'pipe','#567d83');
        loot(-500,42);loot(500,42);break;
      case 'yards':
        for(const x of [-330,330])for(const y of [-355,355])room(x,y,350,220,'warehouse',112);
        for(const x of [-470,-280,280,470])solid(x,-145,136,60,'container',x<0?'#b37754':'#557f83');
        for(const x of [-455,-260,260,455])solid(x,145,132,58,'container',x<0?'#617a7d':'#b68a55');
        deco(0,0,205,180,'cargo','#bca77d');loot(-550,0);loot(550,0);break;
      case 'gardens':
        for(const x of [-440,-220,220,440])room(x,-350,158,330,'glasshouse',90);
        for(const x of [-330,330])room(x,355,302,205,'glasshouse',105);
        for(const x of [-475,-295,295,475])solid(x,-115,128,55,'planter','#7eaf66');
        for(const x of [-475,-295,295,475])solid(x,115,128,55,'planter','#a6bd72');
        deco(0,0,175,175,'garden','#82ad72');
        for(const x of [-520,520])for(const y of [-490,490])bush(x,y,45);
        loot(-520,0);loot(520,0);break;
      case 'crossing':
        for(const x of [-335,335])for(const y of [-340,340])room(x,y,310,244,'market',110);
        for(const x of [-375,375])for(const y of [-120,120])solid(x,y,110,68,'stall',y>0?'#e5a660':'#71a1a0');
        deco(0,0,260,260,'plaza','#c3b79b');
        solid(-150,-150,70,70,'fountain','#7aaeb6');solid(150,150,70,70,'fountain','#7aaeb6');
        loot(-500,0);loot(500,0);loot(0,-500);loot(0,500);break;
      case 'station':
        room(-340,-350,350,220,'station',110);room(340,-350,350,220,'station',110);
        room(-340,350,290,184,'utility');room(340,350,290,184,'utility');
        for(const y of [-145,145]){deco(0,y,1080,45,'rails','#6b6b67');for(const x of [-410,410])solid(x,y,220,74,'railcar',y<0?'#a58865':'#607d80');}
        deco(0,0,250,150,'platform','#a8a49a');loot(-570,0);loot(570,0);break;
      case 'basin':
        for(const x of [-335,335])for(const y of [-335,335])room(x,y,260,220,'adobe');
        room(0,-455,270,162,'adobe');room(0,455,270,162,'adobe');
        solid(-275,-112,175,70,'pool','#6bb5c2');solid(275,112,175,70,'pool','#6bb5c2');
        for(const x of [-520,520])for(const y of [-130,130])bush(x,y,36);
        deco(0,0,230,230,'plaza','#cab684');loot(-525,0);loot(525,0);break;
      case 'quarry':
        room(-385,-380,260,180,'utility');room(345,-360,365,190,'warehouse');room(-345,355,320,220,'warehouse');
        deco(345,360,330,270,'quarry','#a3917a');solid(350,372,205,130,'stone','#928471');
        for(const [x,y,w,h] of [[-490,-135,135,84],[-260,-135,100,80],[260,135,100,80],[490,135,135,84],[-420,135,120,70],[420,-135,120,70]])solid(x,y,w,h,'stone','#938779');
        deco(0,0,220,220,'quarry','#bcac8f');deco(-365,0,405,150,'quarry','#9b8f7a');deco(365,0,405,150,'quarry','#9b8f7a');
        loot(-560,0);loot(560,0);break;
      case 'relay':
        room(-340,-365,330,225,'lab',105);room(340,-365,330,225,'lab',105);
        room(-360,350,230,255,'utility',105);room(350,365,330,180,'lab',105);
        for(const x of [-470,-290,290,470])for(const y of [-120,120])solid(x,y,130,60,'solar','#395c77');
        deco(0,0,250,250,'relay','#768e92');solid(-175,175,86,86,'antenna','#738890');solid(175,-175,86,86,'antenna','#738890');
        loot(-550,0);loot(550,0);break;
      case 'harbor':
        room(-360,-365,350,210,'warehouse');room(350,-365,280,205,'utility');
        room(-370,350,300,190,'station');room(350,355,320,220,'warehouse');
        deco(-390,-135,250,76,'pipe','#65949e');deco(390,135,250,76,'platform','#a0b2a7');
        for(const x of [-480,-305,305,480])solid(x, x<0?145:-145,110,66,'container','#739596');
        deco(0,0,200,180,'ring','#79b1ba');loot(-550,0);loot(550,0);break;
      case 'research':
        room(-350,-340,320,260,'lab');room(350,-340,270,230,'lab');room(0,390,320,190,'utility');
        room(-410,370,200,170,'lab');room(410,370,200,170,'lab');
        for(const x of [-350,350])solid(x,100,95,100,'antenna','#778eaa');
        deco(0,0,240,240,'relay','#8c9fb0');loot(-520,0);loot(520,0);break;
      case 'lodge':
        for(const x of [-365,365])for(const y of [-345,345])room(x,y,235,180,'cabin');
        room(0,-460,275,160,'cabin');room(0,460,275,160,'cabin');
        for(const x of [-520,-340,340,520])bush(x, x<0?130:-130,40);
        deco(0,0,230,190,'ring','#b2a282');loot(-540,0);loot(540,0);break;
      case 'farm':
        room(-345,-360,330,200,'cabin');room(345,-360,280,180,'warehouse');
        room(-345,360,300,180,'warehouse');room(345,360,260,200,'cabin');
        for(const x of [-440,-270,270,440]){solid(x,130,105,54,'planter','#859357');solid(x,-130,105,54,'planter','#b8b578');}
        deco(0,0,180,180,'garden','#b0bd79');loot(-560,0);loot(560,0);break;
      case 'industry':
        room(-350,-355,360,235,'warehouse',110);room(350,-355,330,235,'utility',110);
        room(-350,355,350,235,'utility',110);room(350,355,360,235,'warehouse',110);
        for(const x of [-465,-285,285,465])solid(x,x<0?-125:125,110,76,'tank','#a48c72');
        deco(0,0,220,200,'cargo','#bba58d');loot(-550,0);loot(550,0);break;
      case 'ruins':
        room(-370,-350,245,220,'adobe');room(365,-350,270,180,'adobe');room(-345,365,285,180,'adobe');room(355,365,245,200,'adobe');
        for(const [x,y,w,h] of [[-475,-135,125,65],[-300,135,80,85],[300,-135,80,85],[475,135,125,65]])solid(x,y,w,h,'stone','#a18a75');
        deco(0,0,250,210,'quarry','#c3a78b');loot(-550,0);loot(550,0);break;
    }
  }
  return {sites,roads,roadRoutes,props,lootAnchors,spawnAnchors,natural,biomes,coast:COAST,size:W};
}
