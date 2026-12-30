import assert from 'node:assert/strict';
import {COAST,islandContains,islandPosition,projectToIsland,islandSegmentClear} from '../js/systems/island.js';
import {DISTRICTS,MAP_GRID,buildPOILayout,districtAt} from '../js/systems/pois.js';
import {createMatchSystem,MAP_BUDGET} from '../js/systems/match.js';
import {createWorld} from '../js/systems/world.js';
import {W,N,AMMO_IDS,ammoTypeOf} from '../js/config.js';
import {buildGroundDecor} from '../js/systems/render.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const raw=createWorld(W,{island:true}), buildings=[], bushes=[];
const layout=buildPOILayout({W,addWall:raw.addWall,buildings,bushes});
assert.equal(DISTRICTS.length,36);
assert.equal(new Set(DISTRICTS.map(d=>d.name)).size,36);
assert.equal(layout.sites.length,36);
const area=COAST.reduce((s,p,i)=>{const q=COAST[(i+1)%COAST.length];return s+p.x*q.y-q.x*p.y;},0)/2*W*W;
assert.ok(area>185e6&&area<200e6,'preserve previous land area while rounding the coastline');
assert.ok(!islandContains(200,200,W)&&!islandContains(W-200,W-200,W));
assert.ok(raw.hitsWall(200,200,16),'ocean is not navigable');
for(const c of COAST.filter((_,i)=>i%15===0)){
 const outer={x:W*(.5+(c.x-.5)*1.03),y:W*(.5+(c.y-.5)*1.03)};
 assert.ok(!islandContains(outer.x,outer.y,W));
 const land=projectToIsland(outer.x,outer.y,W,50);
 assert.ok(islandContains(land.x,land.y,W,50));
 assert.ok(islandSegmentClear(land,{x:W/2,y:W/2},W,16));
}
console.log('Island coastline, water collision and preserved land area passed.');
assert.ok(layout.roads.length>=24);assert.equal(layout.natural.length,25);
assert.equal(layout.roadRoutes.length,60,'36 locations have 60 direct connectors');
const connections=new Set();
for(const route of layout.roadRoutes){
  connections.add(route.from+'-'+route.to);
  const a=DISTRICTS.find(d=>d.id===route.from),b=DISTRICTS.find(d=>d.id===route.to);
  assert.deepEqual(route.points[0],{x:a.x*W,y:a.y*W});assert.deepEqual(route.points.at(-1),{x:b.x*W,y:b.y*W});
  assert.equal(route.corners.length,2);
  assert.ok(route.points.slice(1).some((p,i)=>Math.abs(p.x-route.points[i].x)>1&&Math.abs(p.y-route.points[i].y)>1),'connector should curve naturally');
  assert.ok(route.points.every(p=>islandContains(p.x,p.y,W,65)),'road must stay on land');
  for(const p of route.points)assert.ok(layout.roads.some(r=>r.route===route.id&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h),'road exclusion covers actual centerline');
}
assert.equal(connections.size,60);
assert.equal(layout.roads.filter(r=>r.kind==='corner').length,60*24);
console.log('Road network passed: 60 continuous connectors and 120 curved corner pieces.');
assert.ok(layout.props.length>=15);
assert.ok(buildings.length>=35);
for(const d of DISTRICTS){
 assert.ok(buildings.filter(b=>b.poi===d.id).length>=3);
 assert.ok(layout.lootAnchors.filter(a=>a.poi===d.id).length>=d.chests);
 assert.ok(layout.spawnAnchors.find(a=>a.poi===d.id&&!raw.hitsWall(a.x,a.y,30)));
}
for(const a of layout.lootAnchors)assert.ok(!raw.hitsWall(a.x,a.y,25),JSON.stringify(a));
const furniture=raw.walls.filter(w=>w.interior);
assert.ok(furniture.length>=40,'large rooms should have solid furniture');
for(const f of furniture)assert.ok(raw.hitsWall(f.x+f.w/2,f.y+f.h/2,16),'furniture should collide');
for(const b of buildings){
 for(const [x,y] of [[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]])assert.ok(islandContains(x,y,W,20),'room corner on land');
 for(const [x,y] of [[b.x+b.w/2,b.y],[b.x+b.w/2,b.y+b.h],[b.x,b.y+b.h/2],[b.x+b.w,b.y+b.h/2]]){
  assert.ok(!raw.hitsWall(x,y,16),'doorway blocked by furnishings');
 }
 assert.ok(!raw.hitsWall(b.x+b.w/2,b.y+b.h/2,30),'room center should be free');
}
console.log('Interior furniture passed: '+furniture.length+' solid props and all room entrances clear.');

// Environmental art must remain stable between frames and clear of navigable
// building interiors, roads, interactive cover and loot anchors.
const decorationContext={buildings,walls:raw.walls,bushes};
const geometryBefore=JSON.stringify({layout,buildings,walls:raw.walls,bushes});
const decoration=buildGroundDecor(layout,decorationContext);
assert.deepEqual(buildGroundDecor(layout,decorationContext),decoration,'ground decoration must be deterministic');
assert.equal(JSON.stringify({layout,buildings,walls:raw.walls,bushes}),geometryBefore,'decoration must not modify collision geometry');
for(const d of DISTRICTS)assert.ok(decoration.filter(p=>p.region===d.id).length>=20,'missing district vegetation: '+d.name);
assert.ok(new Set(decoration.map(p=>p.kind)).size>=6,'distinct terrain decoration');
for(const p of decoration){
 assert.ok(islandContains(p.x,p.y,W,p.r),'decoration offshore');
 assert.ok(![...layout.roads,...layout.props,...buildings,...raw.walls].some(b=>p.x+p.r+7>b.x&&p.x-p.r-7<b.x+b.w&&p.y+p.r+7>b.y&&p.y-p.r-7<b.y+b.h),'decoration overlaps a road, room or solid prop');
 assert.ok(layout.lootAnchors.every(a=>dist(a,p)>=p.r+40),'decoration overlaps a loot anchor');
 assert.ok(bushes.every(b=>dist(b,p)>=p.r+b.r),'decoration overlaps existing concealment');
}
console.log('District vegetation passed: '+decoration.length+' deterministic, non-blocking ground clusters.');
// Confirm all room centers and each POI are part of the same traversable terrain.
// 20-unit samples are conservative for 16-unit player collision and 88-unit doors.
const step=20,n=Math.floor(W/step),seen=new Uint8Array(n*n),queue=[];
const cell=(x,y)=>y*n+x;
const push=(x,y)=>{if(x<1||y<1||x>=n-1||y>=n-1||seen[cell(x,y)]||raw.hitsWall(x*step,y*step,16))return;seen[cell(x,y)]=1;queue.push([x,y]);};
push(Math.round(W*DISTRICTS[14].x/step),Math.round(W*DISTRICTS[14].y/step));for(let i=0;i<queue.length;i++){const [x,y]=queue[i];push(x+1,y);push(x-1,y);push(x,y+1);push(x,y-1);}
for(const p of [...layout.lootAnchors,...layout.spawnAnchors]){
 const x=Math.round(p.x/step),y=Math.round(p.y/step);assert.ok([-1,0,1].some(a=>[-1,0,1].some(b=>seen[cell(x+a,y+b)])), 'unreachable POI/loot: '+JSON.stringify(p));
}
console.log('POI geometry and navigation passed: 36 connected locations, '+buildings.length+' rooms, '+queue.length+' walkable grid samples.');
// Multi-match placement stress: ensure all loot/chests/spawns have clearance.
for(let seed=1;seed<=9;seed++){
 const world=createWorld(W,{island:true});let s=seed;const rnd=(a,b)=>{s=(s*48271)%2147483647;return a+(b-a)*(s/2147483647);};
 const ctx={W,dist,rnd,world,addWall:world.addWall,freeSpot:world.freeSpot,gun:k=>({k,ammo:12}),pickGun:()=> 'pistol',
  get walls(){return world.walls;},addChests(spots){ctx.loot.push(...spots.map(p=>({...p,type:'chest',opened:false})));},cam:{},card:{style:{}},title:{},go:{},input:{keys:{},sticks:{},mouse:{}}};
 createMatchSystem(ctx).start(DISTRICTS[(seed-1)*4].id);
 assert.equal(ctx.ents.length,N);assert.equal(ctx.loot.filter(l=>l.type==='chest').length,DISTRICTS.reduce((n,d)=>n+d.chests,0)+MAP_BUDGET.wildernessChests+1);assert.equal(ctx.loot.filter(l=>l.type==='chest'&&l.rare).length,1);
 assert.equal(ctx.loot.filter(l=>l.type==='gun').length,MAP_BUDGET.floorGuns);assert.equal(ctx.loot.filter(ammoTypeOf).length,MAP_BUDGET.ammoPerFamily*AMMO_IDS.length);for(const id of AMMO_IDS)assert.equal(ctx.loot.filter(l=>ammoTypeOf(l)===id).length,MAP_BUDGET.ammoPerFamily);
 for(const d of DISTRICTS)assert.equal(ctx.loot.filter(l=>l.type==='chest'&&!l.rare&&l.poi===d.id).length,d.chests,d.name);
 for(const b of ctx.bushes)assert.ok(islandContains(b.x,b.y,W,b.r),'bush offshore');
 for(const p of ctx.loot)assert.ok(!world.hitsWall(p.x,p.y,16),'loot collision '+JSON.stringify(p));
 for(const e of ctx.ents)assert.ok(!world.hitsWall(e.x,e.y,e.r),'spawn collision');
 assert.equal(districtAt(ctx.P.x,ctx.P.y,W).id,DISTRICTS[(seed-1)*4].id);
}
console.log('POI loot and deployment stress passed across 9 map resets: expanded chest, weapon and typed-ammo budgets per match.');
