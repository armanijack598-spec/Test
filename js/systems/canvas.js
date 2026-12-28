export function createCanvasTools(ctx, TAU) {
  const g=ctx;
  const circ=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
  const rect=(x,y,w,h,c,r=6)=>{g.fillStyle=c;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill()};
  const text=(s,x,y,size=14,c='#f3f1e4',al='left')=>{g.font=`700 ${size}px \"Space Grotesk\",system-ui,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='rgba(10,20,17,.7)';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};
  return {circ,rect,text};
}
