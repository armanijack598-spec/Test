// Original continuous terrain field. The same normalized coordinates drive
// lobby, overview and game rendering; no horizontal bands or hard ellipse edges.
export const REGIONS=Object.freeze([
 {name:'Frostlands',x:.51,y:.215,col:[204,223,217],scale:1.16},
 {name:'Pine Country',x:.23,y:.34,col:[64,119,76],scale:1.04},
 {name:'Greenheart',x:.49,y:.46,col:[132,174,79],scale:1.05},
 {name:'River Country',x:.79,y:.42,col:[82,151,124],scale:1.06},
 {name:'Copper Highlands',x:.29,y:.73,col:[160,133,86],scale:1.12},
 {name:'Sunbelt',x:.65,y:.74,col:[220,180,103],scale:1.16}
].map(Object.freeze));
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y);let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
function scores(x,y){
 const dx=(noise(x*7+5,y*7+8)-.5)*.112+(noise(x*19,y*19)-.5)*.04;
 const dy=(noise(x*7+31,y*7+17)-.5)*.112+(noise(x*19+11,y*19+7)-.5)*.04;
 return REGIONS.map(r=>({r,d:Math.hypot(x+dx-r.x,y+dy-r.y)/r.scale})).sort((a,b)=>a.d-b.d);
}
export function regionAt(x,y){return scores(x,y)[0].r;}
// Broad terrain masses and smaller texture share the same noise field. The
// contour shading is cartographic decoration, not a height/collision mechanic.
function landform(x,y){
 return .62*noise(x*8+14,y*8+27)+.27*noise(x*19+9,y*19+2)+.11*noise(x*41,y*41);
}
export function vegetationDensity(x,y){
 const name=regionAt(x,y).name,base={'Frostlands':.16,'Pine Country':.94,'Greenheart':.72,'River Country':.63,'Copper Highlands':.38,'Sunbelt':.23}[name];
 return Math.min(1,base*(.35+landform(x,y)*1.45));
}
export function terrainColor(x,y){
 const list=scores(x,y),base=list[0].d;let sum=0,channels=[0,0,0];
 const height=landform(x,y),fine=(noise(x*23+4,y*23+15)-.5)*18+(noise(x*77,y*77)-.5)*10;
 // Narrow, discontinuous contour highlights are strongest on rocky and sandy land.
 const contour=Math.abs((height*10)%1-.5)<.032?1:0;
 const palettes={
  'Frostlands':[[124,155,158],[238,244,240]],
  'Pine Country':[[37,84,53],[99,151,83]],
  'Greenheart':[[94,143,60],[161,190,88]],
  'River Country':[[59,121,93],[118,171,135]],
  'Copper Highlands':[[121,100,68],[190,162,112]],
  'Sunbelt':[[193,139,69],[237,204,132]]
 };
 for(const {r,d} of list){
  const t=Math.max(0,1-(d-base)/.068),w=t*t;if(!w)continue;sum+=w;
  const [low,high]=palettes[r.name],f=Math.max(0,Math.min(1,(height-.15)/.7));
  const relief=['Frostlands','Copper Highlands','Sunbelt'].includes(r.name)?contour*8:contour*2;
  for(let i=0;i<3;i++)channels[i]+=(low[i]+(high[i]-low[i])*f+relief)*w;
 }
 return channels.map(c=>Math.max(0,Math.min(255,Math.round(c/sum+fine))));
}
let tile;
// A fixed 384px cached terrain layer is independent of world dimensions and DPR.
export function paintTerrain(g,x,y,size){
 if(tile===undefined){
   tile=null;
   const cv=globalThis.document?.createElement?.('canvas'),ctx=cv?.getContext?.('2d');
   if(ctx&&typeof ctx.createImageData==='function'){
     const n=384;cv.width=cv.height=n;const image=ctx.createImageData(n,n);
     if(image?.data){for(let iy=0;iy<n;iy++)for(let ix=0;ix<n;ix++){const c=terrainColor((ix+.5)/n,(iy+.5)/n),i=(iy*n+ix)*4;image.data[i]=c[0];image.data[i+1]=c[1];image.data[i+2]=c[2];image.data[i+3]=255;}ctx.putImageData(image,0,0);tile=cv;}
   }
 }
 if(tile&&typeof g.drawImage==='function'){g.drawImage(tile,x,y,size,size);return;}
 // Headless test contexts and restricted canvases retain a lightweight fallback.
 g.fillStyle='#86b957';g.fillRect(x,y,size,size);
}

// Shallow, traversable watercourses; the coast alone is impassable. Curves
// follow gaps between settlements and are shared by all three map views.
const streamControls=[
 [[.633,.470],[.660,.439],[.697,.418],[.742,.366],[.804,.354],[.852,.328],[.940,.331]],
 [[.378,.539],[.347,.519],[.314,.522],[.270,.541],[.235,.575],[.185,.590],[.110,.600],[.060,.610]]
];
export const STREAMS=Object.freeze(streamControls.map((controls,i)=>{
 const points=[];
 for(let j=0;j<controls.length-1;j++){
   const a=controls[Math.max(0,j-1)],b=controls[j],c=controls[j+1],d=controls[Math.min(controls.length-1,j+2)];
   for(let k=0;k<8;k++){const t=k/8,t2=t*t,t3=t2*t;const v=n=>.5*((2*b[n])+(-a[n]+c[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t2+(-a[n]+3*b[n]-3*c[n]+d[n])*t3);points.push(Object.freeze({x:v(0),y:v(1)}));}
 }
 const end=controls.at(-1);points.push(Object.freeze({x:end[0],y:end[1]}));
 return Object.freeze({points:Object.freeze(points),width:i===0?.009:.007});
}));
export function nearStream(x,y,size,margin=0){
 const px=x/size,py=y/size;
 for(const s of STREAMS){
   const limit=s.width*.8+margin/size;
   for(let i=1;i<s.points.length;i++){
     const a=s.points[i-1],b=s.points[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy)));
     if((px-a.x-t*dx)**2+(py-a.y-t*dy)**2<limit*limit)return true;
   }
 }
 return false;
}
export function paintStreams(g,x,y,size){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const s of STREAMS){
   const trace=()=>{g.beginPath();for(let i=0;i<s.points.length;i++){const p=s.points[i];i?g.lineTo(x+p.x*size,y+p.y*size):g.moveTo(x+p.x*size,y+p.y*size);}};
   for(const [factor,color] of [[1.55,'#c4c59a'],[1.22,'#86c9c4'],[.9,'#479db7'],[.36,'#6dbdca']]){trace();g.lineWidth=Math.max(.7,s.width*size*factor);g.strokeStyle=color;g.stroke();}
   const p=s.points[0];g.fillStyle='#a9d3c4';g.beginPath();g.ellipse(x+p.x*size,y+p.y*size,s.width*size,.7*s.width*size,-.4,0,Math.PI*2);g.fill();
   g.fillStyle='#529fb4';g.beginPath();g.ellipse(x+p.x*size,y+p.y*size,.77*s.width*size,.51*s.width*size,-.4,0,Math.PI*2);g.fill();
 }
 g.restore();
}
