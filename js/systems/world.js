import { rnd, clamp } from "../math.js";

export function createWorld(size) {
  const CELL=200;
  let walls=[];
  let grid=new Map();
  function reset(){ walls.length=0; grid.clear(); }
  function addWall(w){walls.push(w);for(let i=Math.floor(w.x/CELL);i<=Math.floor((w.x+w.w)/CELL);i++)for(let j=Math.floor(w.y/CELL);j<=Math.floor((w.y+w.h)/CELL);j++){const k=`${i},${j}`;grid.has(k)?grid.get(k).push(w):grid.set(k,[w])}}
  function hitsWall(x,y,r){for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((y-r)/CELL);j<=Math.floor((y+r)/CELL);j++){const c=grid.get(`${i},${j}`);if(c)for(const w of c){const dx=x-clamp(x,w.x,w.x+w.w),dy=y-clamp(y,w.y,w.y+w.h);if(dx*dx+dy*dy<r*r)return true}}return false}
  function freeSpot(){
    for(let i=0;i<60;i++){const x=rnd(80,size-80),y=rnd(80,size-80);if(!hitsWall(x,y,30))return {x,y};}
    for(let y=80;y<=size-80;y+=20)for(let x=80;x<=size-80;x+=20)if(!hitsWall(x,y,30))return {x,y};
    throw new Error('No clear map position available');
  }
  function freeSpotNear(cx,cy,radius){
    for(let i=0;i<100;i++){
      const a=rnd(0,Math.PI*2),d=Math.sqrt(rnd(0,1))*radius;
      const x=clamp(cx+Math.cos(a)*d,80,size-80),y=clamp(cy+Math.sin(a)*d,80,size-80);
      if(!hitsWall(x,y,30))return {x,y};
    }
    return freeSpot();
  }
  return {get walls(){return walls;}, reset, addWall, hitsWall, freeSpot, freeSpotNear};
}
