// Original fixed landmark plans; only loot and outlying scenery vary each match.
// Coordinates are relative to each POI center in world-space units.
export const DISTRICTS=Object.freeze([
  {id:'grove',name:'Copper Grove',short:'Grove',x:.17,y:.19,color:'#587c4d',ground:'#72925d',radius:710,theme:'grove',chests:7,desc:'Orchard trails and timber cabins'},
  {id:'works',name:'Rainwater Works',short:'Works',x:.49,y:.16,color:'#739a99',ground:'#9ba9a0',radius:710,theme:'works',chests:6,desc:'Waterworks, pump rooms and tanks'},
  {id:'yards',name:'Slate Yards',short:'Yards',x:.82,y:.20,color:'#79878d',ground:'#9ba39e',radius:710,theme:'yards',chests:8,desc:'Freight sheds and container rows'},
  {id:'gardens',name:'Glasshouse Gardens',short:'Gardens',x:.19,y:.49,color:'#86ad63',ground:'#91aa72',radius:710,theme:'gardens',chests:6,desc:'Greenhouses and garden beds'},
  {id:'crossing',name:'Willow Crossing',short:'Crossing',x:.50,y:.49,color:'#a69b76',ground:'#b4aa87',radius:710,theme:'crossing',chests:9,desc:'Central market and town square'},
  {id:'station',name:'Sunspill Station',short:'Station',x:.82,y:.52,color:'#bba276',ground:'#c5b494',radius:710,theme:'station',chests:7,desc:'Rail depot and platform lanes'},
  {id:'basin',name:'Sunset Basin',short:'Basin',x:.16,y:.82,color:'#ce9c65',ground:'#c7b07c',radius:710,theme:'basin',chests:6,desc:'Desert lodges and resort courtyard'},
  {id:'quarry',name:'Driftstone Quarry',short:'Quarry',x:.49,y:.81,color:'#aaa28d',ground:'#b3a68b',radius:710,theme:'quarry',chests:6,desc:'Stone terraces and processing sheds'},
  {id:'relay',name:'Northstar Relay',short:'Relay',x:.83,y:.81,color:'#688390',ground:'#9daeb0',radius:710,theme:'relay',chests:7,desc:'Communications compound and solar arrays'}
]);
export function districtAt(x,y,size,margin=0){
  return DISTRICTS.find(d=>Math.hypot(x-d.x*size,y-d.y*size)<=d.radius+margin)||null;
}
export function buildPOILayout({W,addWall,buildings,bushes}){
  const roads=[],roadRoutes=[],sites=[],props=[],lootAnchors=[],spawnAnchors=[],natural=[];
  // Each connector has straight entrances and two tangent cubic corner pieces.
  // Short segment bounds drive scenery placement; a continuous centerline drives
  // both the world and minimap, so road edges never form overlapping rectangles.
  function connector(a,b,horizontal,index){
    const start={x:a.x*W,y:a.y*W},end={x:b.x*W,y:b.y*W};
    const along=horizontal?'x':'y',across=horizontal?'y':'x';
    const span=end[along]-start[along],lead=Math.min(610,span*.35);
    const entry={...start,[along]:start[along]+lead},exit={...end,[along]:end[along]-lead};
    const mid={[along]:(entry[along]+exit[along])/2,[across]:(entry[across]+exit[across])/2+(index%2?1:-1)*(95+index%3*18)};
    const points=[start,entry],corners=[];
    function bend(from,to){
      const d=(to[along]-from[along])*.45;
      const c1={...from,[along]:from[along]+d},c2={...to,[along]:to[along]-d};
      const first=points.length-1;
      for(let i=1;i<=12;i++){
        const t=i/12,u=1-t;
        points.push({x:u*u*u*from.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*to.x,y:u*u*u*from.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*to.y});
      }
      corners.push({from:first,to:points.length-1});
    }
    bend(entry,mid);bend(mid,exit);points.push(end);
    const width=104,half=58; // include shoulder in the placement exclusion
    for(let i=1;i<points.length;i++){
      const p=points[i-1],q=points[i];
      roads.push({x:Math.min(p.x,q.x)-half,y:Math.min(p.y,q.y)-half,w:Math.abs(p.x-q.x)+half*2,h:Math.abs(p.y-q.y)+half*2,route:index,kind:i===1||i===points.length-1?'straight':'corner'});
    }
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    roadRoutes.push({id:index,from:a.id,to:b.id,points,corners,width,x:Math.min(...xs)-half,y:Math.min(...ys)-half,w:Math.max(...xs)-Math.min(...xs)+half*2,h:Math.max(...ys)-Math.min(...ys)+half*2});
  }
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const a=DISTRICTS[row*3+col];
    if(col<2)connector(a,DISTRICTS[row*3+col+1],true,roadRoutes.length);
    if(row<2)connector(a,DISTRICTS[(row+1)*3+col],false,roadRoutes.length);
  }
  for(const [fx,fy,rx,ry,kind] of [[.34,.33,260,205,'woodland'],[.67,.34,250,210,'grassbank'],[.33,.66,280,205,'woodland'],[.67,.67,260,225,'ridge']]){
    const x=fx*W,y=fy*W;natural.push({x,y,rx,ry,kind});
    for(let i=0;i<14;i++){
      const a=i*2.39996,r=.19+.72*Math.sqrt((i+1)/14),px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
      if(roads.some(r=>px+42>r.x&&px-42<r.x+r.w&&py+42>r.y&&py-42<r.y+r.h))continue;
      if(kind==='ridge'&&i%3===0)addWall({x:px-35,y:py-27,w:70,h:54,kind:'stone',col:'#978e7d'});
      else bushes.push({x:px,y:py,r:28+i%4*4});
    }
  }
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
    }
  }
  return {sites,roads,roadRoutes,props,lootAnchors,spawnAnchors,natural};
}
