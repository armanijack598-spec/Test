import { rnd, clamp } from "../math.js";
import {islandContains} from "./island.js";

export function createWorld(size,{island=false}={}) {
  const CELL=200;
  let walls=[];
  let grid=new Map();
  function reset(){ walls.length=0; grid.clear(); }
  function addWall(w){walls.push(w);for(let i=Math.floor(w.x/CELL);i<=Math.floor((w.x+w.w)/CELL);i++)for(let j=Math.floor(w.y/CELL);j<=Math.floor((w.y+w.h)/CELL);j++){const k=`${i},${j}`;grid.has(k)?grid.get(k).push(w):grid.set(k,[w])}}
  function isLand(x,y,r=0){return !island||islandContains(x,y,size,r);}
  function hitsWall(x,y,r){if(!isLand(x,y,r))return true;for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((y-r)/CELL);j<=Math.floor((y+r)/CELL);j++){const c=grid.get(`${i},${j}`);if(c)for(const w of c){const dx=x-clamp(x,w.x,w.x+w.w),dy=y-clamp(y,w.y,w.y+w.h);if(dx*dx+dy*dy<r*r)return true}}return false}
  // Earliest intersection of a segment with indexed solid cover. Padding is
  // conservative for projectiles; touches at an endpoint count as blocked.
  function traceWall(x,y,tx,ty,pad=0){
    let best=Infinity;const dx=tx-x,dy=ty-y,seen=new Set();
    for(let i=Math.floor((Math.min(x,tx)-pad)/CELL);i<=Math.floor((Math.max(x,tx)+pad)/CELL);i++)
      for(let j=Math.floor((Math.min(y,ty)-pad)/CELL);j<=Math.floor((Math.max(y,ty)+pad)/CELL);j++)
        for(const w of grid.get(`${i},${j}`)||[]){
          if(seen.has(w))continue;seen.add(w);
          let lo=0,hi=1;
          for(const [origin,delta,min,max] of [[x,dx,w.x-pad,w.x+w.w+pad],[y,dy,w.y-pad,w.y+w.h+pad]]){
            if(!delta){if(origin<min||origin>max){lo=Infinity;break;}continue;}
            const a=(min-origin)/delta,b=(max-origin)/delta;
            lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
          }
          if(lo<=hi&&lo<best)best=lo;
        }
    return best;
  }
  function lineClear(a,b){return traceWall(a.x,a.y,b.x,b.y)===Infinity;}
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
  return {get walls(){return walls;}, reset, addWall, isLand, hitsWall, traceWall, lineClear, freeSpot, freeSpotNear};
}
