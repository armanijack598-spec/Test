// A single, original radial coastline shared by collision, map layout and art.
// World coordinates remain square for the camera; only the island is playable.
const TAU=Math.PI*2, STEPS=1080, CENTER=.5;
function radiusAt(a){
  // Broad headlands and indented bays, with a little irregularity at their edges.
  return .433+.026*Math.sin(3*a+.8)+.021*Math.cos(5*a-.6)
    +.012*Math.sin(8*a+1.9)+.006*Math.cos(13*a-.4);
}
const radii=Array.from({length:STEPS},(_,i)=>radiusAt(i*TAU/STEPS));
const MIN_RADIUS=Math.min(...radii)*Math.cos(Math.PI/STEPS);
export const COAST=Object.freeze(radii.map((r,i)=>Object.freeze({
  x:CENTER+Math.cos(i*TAU/STEPS)*r,y:CENTER+Math.sin(i*TAU/STEPS)*r
})));
// Intersect the ray with the very same polygon that the renderer uses.
function radialLimit(a){
  const t=((a/TAU+1)%1)*STEPS,i=Math.floor(t),f=t-i;
  const r0=radii[i%STEPS],r1=radii[(i+1)%STEPS],d=TAU/STEPS;
  return r0*r1*Math.sin(d)/(r1*Math.sin((1-f)*d)+r0*Math.sin(f*d));
}
export function islandContains(x,y,size,margin=0){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(size)||size<=0)return false;
  const dx=x/size-CENTER,dy=y/size-CENTER,r=Math.hypot(dx,dy);
  // A conservative buffer accounts for the slope of the shore as well as radius.
  const buffered=r+margin*1.6/size;
  return buffered<=MIN_RADIUS||buffered<=radialLimit(Math.atan2(dy,dx));
}
export function projectToIsland(x,y,size,margin=50){
  if(islandContains(x,y,size,margin))return {x,y};
  const a=Math.atan2(y-size/2,x-size/2),r=Math.max(0,radialLimit(a)*size-margin*1.6-1);
  return {x:size/2+Math.cos(a)*r,y:size/2+Math.sin(a)*r};
}
// Redistribute the original 6x6 layout into the coastline without scaling the POIs.
// A square-to-disc transform prevents the corner districts from spilling into the sea.
export function islandPosition(x,y){
  const u=2*x-1,v=2*y-1;
  const dx=u*Math.sqrt(1-v*v/2),dy=v*Math.sqrt(1-u*u/2);
  const a=Math.atan2(dy,dx),r=radialLimit(a)*Math.hypot(dx,dy)*.91;
  return {x:CENTER+Math.cos(a)*r,y:CENTER+Math.sin(a)*r};
}
export function islandSegmentClear(a,b,size,margin=30){
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/130));
  for(let i=0;i<=steps;i++){
    const t=i/steps;if(!islandContains(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,size,margin))return false;
  }
  return true;
}
