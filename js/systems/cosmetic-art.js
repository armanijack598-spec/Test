// Cosmetic-only canvas geometry shared by the lobby and the arena.
export function drawBack(g,c,r=16){
 if(!c)return;
 g.save();g.fillStyle=c.color;g.strokeStyle='#25313b';g.lineWidth=2;
 const k=r/16;g.scale(k,k);
 if(c.variant===0){g.beginPath();g.moveTo(-22,-9);g.lineTo(-13,-15);g.lineTo(-8,0);g.lineTo(-13,15);g.lineTo(-22,9);g.closePath();g.fill();g.stroke();}
 else if(c.variant===1){for(const y of [-1,1]){g.beginPath();g.moveTo(-10,y*5);g.lineTo(-26,y*15);g.lineTo(-24,y*4);g.closePath();g.fill();g.stroke();}}
 else if(c.variant===2){g.beginPath();g.roundRect(-24,-10,15,20,4);g.fill();g.stroke();}
 else if(c.variant===3){g.beginPath();g.arc(-20,0,9,0,Math.PI*2);g.fill();g.stroke();g.beginPath();g.arc(-20,0,4,0,Math.PI*2);g.stroke();}
 else{g.beginPath();g.moveTo(-26,-13);g.lineTo(-14,-8);g.lineTo(-22,0);g.lineTo(-14,8);g.lineTo(-26,13);g.lineTo(-18,0);g.closePath();g.fill();g.stroke();}
 g.restore();
}
export function drawTrail(g,c,x,y,a,time){
 if(!c)return;
 g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c.color;g.strokeStyle=c.color;
 for(let i=0;i<5;i++){const t=(time*2+i/5)%1;g.globalAlpha=(1-t)*.65;const px=-19-t*47,py=Math.sin(t*9+i)*7;
  if(c.variant===0||c.variant===3){g.beginPath();g.arc(px,py,2+t*3,0,Math.PI*2);c.variant===3?g.stroke():g.fill();}
  else if(c.variant===1)g.fillRect(px-5,py,8,2);
  else{g.save();g.translate(px,py);g.rotate(t*5);if(c.variant===2){for(let j=0;j<4;j++){g.rotate(Math.PI/2);g.beginPath();g.ellipse(0,-3,2,4,0,0,Math.PI*2);g.fill();}}else{g.beginPath();g.moveTo(0,-5);g.lineTo(4,0);g.lineTo(0,5);g.lineTo(-4,0);g.closePath();g.fill();}g.restore();}
 }
 g.restore();
}
export function drawWrap(g,c,w){
 if(!c)return;
 g.save();g.fillStyle=c.color;g.globalAlpha=.82;
 if(c.variant===0)g.fillRect(-w*.22,-2,w*.42,4);
 else if(c.variant===1)for(let i=0;i<4;i++)g.fillRect(-w*.25+i*w*.14,-3,3,6);
 else if(c.variant===2){for(let i=0;i<4;i++){g.save();g.translate(-w*.25+i*w*.14,0);g.rotate(Math.PI/4);g.fillRect(-3,-1,6,2);g.restore();}}
 else if(c.variant===3){g.fillRect(-w*.28,-4,w*.55,2);g.fillRect(-w*.28,2,w*.55,2);}
 else for(let i=0;i<6;i++){g.globalAlpha=.2+i*.12;g.fillRect(-w*.3+i*w*.1,-3,w*.1,6);}
 g.restore();
}
