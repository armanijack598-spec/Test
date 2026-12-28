from pathlib import Path
p=Path("index.html")
s=p.read_text()

def rep(old,new,label):
 global s
 if old not in s: raise SystemExit("Missing patch anchor: "+label)
 s=s.replace(old,new,1)
rep("</style>", """@media (orientation:landscape) and (max-height:560px){
#wrap{height:100dvh;width:100%;border-radius:0}
#box{max-width:min(520px,76vw);padding:14px 20px}
h1{font-size:2rem}#box p{font-size:13px;margin:5px 0}
#go{width:auto;min-width:170px;padding:9px 18px;margin-top:6px}
}
@media (orientation:portrait){#wrap{height:100dvh}}
</style>""", "landscape CSS")
rep("const ODDS={pistol:14,smg:18,shotgun:14,rifle:17,revolver:12,auto:8,lmg:7,sniper:7,rocket:3};",
"""const ODDS={pistol:11,smg:13,shotgun:10,rifle:13,revolver:8,auto:6,lmg:5,sniper:5,rocket:2,pulse:7,burst:7,arc:6,repeater:7};""","weapon odds")
rep(" rocket:{n:'Rocket',dmg:75,rate:1.1,spd:520,spread:.02,pel:1,mag:2,rel:2.8,life:1.1,col:'#ff5a36',boom:100}};",
""" rocket:{n:'Rocket',dmg:75,rate:1.1,spd:520,spread:.02,pel:1,mag:2,rel:2.8,life:1.1,col:'#ff5a36',boom:100},
 pulse:{n:'Pulse Blaster',dmg:22,rate:.24,spd:1180,spread:.018,pel:1,mag:18,rel:1.7,life:.9,col:'#62f0dc'},
 burst:{n:'Burst Carbine',dmg:13,rate:.48,spd:1080,spread:.045,pel:3,mag:27,rel:1.9,life:.82,col:'#9be66b'},
 arc:{n:'Arc Caster',dmg:34,rate:.72,spd:760,spread:.09,pel:1,mag:7,rel:2.1,life:.7,col:'#c39bff'},
 repeater:{n:'Heavy Repeater',dmg:12,rate:.075,spd:980,spread:.11,pel:1,mag:60,rel:3.1,life:.78,col:'#ffcf69'}};""","new weapon definitions")
rep("side:1});","side:1,vx:0,vy:0,_px:p.x,_py:p.y});","entity velocity")
rep("function updatePlayer(dt){","""function interceptPoint(target,speed,maxFlight){
 const rx=target.x-P.x,ry=target.y-P.y,vx=target.vx||0,vy=target.vy||0;
 const a=vx*vx+vy*vy-speed*speed,b=2*(rx*vx+ry*vy),c=rx*rx+ry*ry;
 let t=0;
 if(Math.abs(a)<1e-6){if(Math.abs(b)>1e-6)t=-c/b}
 else{const disc=b*b-4*a*c;if(disc>=0){const q=Math.sqrt(disc),t1=(-b-q)/(2*a),t2=(-b+q)/(2*a);t=[t1,t2].filter(v=>v>0).sort((m,n)=>m-n)[0]||0}}
 t=clamp(t||Math.sqrt(c)/speed,0,maxFlight*.92);
 return{x:target.x+vx*t,y:target.y+vy*t,t};
}
function updatePlayer(dt){""","intercept solver")
rep("if(lock)P.a=Math.atan2(lock.y-P.y,lock.x-P.x);",
 """if(lock){
  const gun=GUNS[P.guns[P.cur].k],lead=interceptPoint(lock,gun.spd,gun.life);
  const desired=Math.atan2(lead.y-P.y,lead.x-P.x);
  const dx=lock.x-P.x,dy=lock.y-P.y,dist=Math.hypot(dx,dy);
  const rangeFade=1-clamp((dist-360)/760,0,1);
  const delta=Math.atan2(Math.sin(desired-P.a),Math.cos(desired-P.a));
  const cone=1.55+0.20*rangeFade;
  const strength=(0.82+0.16*rangeFade)*(1-Math.min(1,Math.abs(delta)/Math.PI)*.12);
  const maxTurn=(8.5+4.5*rangeFade)*dt;
  P.a+=clamp(delta*strength,-maxTurn,maxTurn);
 }""","Fortnite-style soft aim tracking")
rep(" for(let i=shots.length-1;i>=0;i--){\n  const b=shots[i];",
" for(const e of ents){if(e.hp>0){e.vx=(e.x-e._px)/Math.max(dt,.001);e.vy=(e.y-e._py)/Math.max(dt,.001);e._px=e.x;e._py=e.y}}\n for(let i=shots.length-1;i>=0;i--){\n  const b=shots[i];","velocity sampling")
model="""function drawWeaponModel(kind,x,y,angle,size=1){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
 const body=(x,y,w,h,c)=>rect(x,y,w,h,c,Math.min(3,h/2)),dark='#202a2b',metal='#aebbb5';
 switch(kind){
 case'pistol':body(-11,-4,22,8,metal);body(-3,2,7,9,dark);body(7,-2,4,4,'#e5d5a5');break;
 case'smg':body(-17,-5,30,10,'#596d72');body(-4,4,7,10,dark);body(12,-2,10,4,metal);body(-14,-8,9,3,'#d4a65b');break;
 case'shotgun':body(-20,-5,37,10,'#8b6542');body(8,-3,19,5,metal);body(-4,4,8,10,dark);break;
 case'rifle':body(-20,-5,39,10,'#657a66');body(8,-2,18,4,metal);body(-8,4,7,9,dark);body(-17,-9,12,3,'#c7a0ff');break;
 case'revolver':body(-12,-5,24,10,'#b6a17b');circ(-1,0,5,dark);body(9,-2,7,4,metal);body(-4,4,7,9,dark);break;
 case'auto':body(-18,-6,34,12,'#8a5360');body(9,-3,19,5,metal);body(-8,5,8,9,dark);circ(-10,0,4,'#dca0a8');break;
 case'lmg':case'repeater':body(-23,-6,43,12,kind==='lmg'?'#58765d':'#8b7045');body(12,-2,21,5,metal);body(-10,5,8,10,dark);body(-16,-11,18,4,'#d1b46b');break;
 case'sniper':body(-24,-4,48,8,'#68717f');body(-1,-9,18,4,'#c6d4dc');body(14,-2,23,3,metal);body(-9,4,7,8,dark);break;
 case'rocket':body(-22,-7,42,14,'#8a493a');body(17,-5,13,10,'#d8d4c5');body(-8,6,9,8,dark);body(-24,-10,6,20,'#d9a04a');break;
 case'pulse':body(-19,-6,36,12,'#285d63');body(10,-3,17,6,'#62f0dc');body(-7,5,8,9,dark);circ(0,0,4,'#a9fff5');break;
 case'burst':body(-21,-5,40,10,'#56704c');body(10,-2,18,4,'#b6c7a1');body(-9,4,8,9,dark);body(-15,-9,12,3,'#9be66b');break;
 case'arc':body(-17,-7,34,14,'#51436f');body(8,-4,18,8,'#c39bff');body(-7,6,8,9,dark);circ(0,0,5,'#e6d7ff');break;
 default:body(-15,-4,30,8,metal);body(-4,3,7,8,dark);
 }
 g.restore();
}
function draw(){"""
rep("function draw(){",model,"weapon model renderer")
rep("if(l.type==='gun'){circ(l.x,l.y,12,GUNS[l.gun.k].col);rect(l.x-8,l.y-3,16,5,'#222',1);rect(l.x-7,l.y,5,7,'#222',1)}",
"if(l.type==='chest'){rect(l.x-8,l.y-6,16,12,l.rare?'#a84fc7':'#9a6332',3);rect(l.x-8,l.y-1,16,3,l.rare?'#f2b8ff':'#e1b56e',1);circ(l.x,l.y,2,'#f8e9b0')}else if(l.type==='gun'){circ(l.x,l.y,16,GUNS[l.gun.k].col);drawWeaponModel(l.gun.k,l.x,l.y,-.18,.72)}","weapon and chest pickup models")
rep("g.save();g.translate(e.x,e.y);g.rotate(e.a);rect(6,-4,{sniper:36,rocket:30,lmg:32,rifle:30}[e.guns[e.cur].k]||22,e.guns[e.cur].k==='rocket'?12:8,'#222',2);g.restore();",
"drawWeaponModel(e.guns[e.cur].k,e.x,e.y,e.a,.9);","held weapon model")
rep("const bw=Math.min(260,W_-24),bx=(W_-bw)/2,by=H_-20;",
"const compactLandscape=W_>H_&&H_<520;\n const bw=Math.min(compactLandscape?210:260,W_-24),bx=(W_-bw)/2,by=H_-(compactLandscape?14:20);","landscape health bar")
rep("const slotW=(bw-8)/2,sy=by-64;","const slotW=(bw-8)/2,sy=by-(compactLandscape?54:64);","landscape slots")
rep("const fx0=W_-54,fy=sy-56;\n btn('fire',fx0,fy,44,'','',null);\n circ(fx0,fy,39,sticks.aim?.fire?'#ff5a36':'rgba(255,90,54,.65)');text('FIRE',fx0,fy,17,'#fff','center');\n btn('heal',W_-42,fy-86,30,P.heal?'Healing':'Heal',`×${P.meds}`,()=>startHeal(P),P.heal?1-P.heal/HEAL:0);\n btn('rel',W_-42,fy-154,28,'Reload','',()=>reload(P));",
"const fx0=W_-52,fy=compactLandscape?H_-104:sy-56,fireR=compactLandscape?36:44;\n btn('fire',fx0,fy,fireR,'','',null);\n circ(fx0,fy,fireR-5,sticks.aim?.fire?'#ff5a36':'rgba(255,90,54,.65)');text('FIRE',fx0,fy,compactLandscape?14:17,'#fff','center');\n btn('heal',W_-42,compactLandscape?H_-188:fy-86,compactLandscape?26:30,P.heal?'Healing':'Heal',`×${P.meds}`,()=>startHeal(P),P.heal?1-P.heal/HEAL:0);\n btn('rel',W_-42,compactLandscape?H_-250:fy-154,compactLandscape?24:28,'Reload','',()=>reload(P));","landscape controls")
rep("const m=Math.min(120,W_*.28),mx=W_-m-10,my=10,k=m/W;",
"const m=Math.min(W_>H_?92:120,W_*.28),mx=W_-m-10,my=10,k=m/W;","landscape minimap")
import re
s,n=re.subn(r'const\s+W\s*=\s*\d+\s*,\s*N\s*=\s*30\s*,\s*TAU\s*=\s*Math\.PI\s*\*\s*2\s*;', 'const W=5600,N=30,TAU=Math.PI*2;', s, count=1)
if not n: raise SystemExit("Could not find map-size declaration")
s,n=re.subn(r'zone\s*=\s*\{x:W/2,y:W/2,r:W\*\.75,from:null,to:null,phase:0,t:\d+,shrinking:false\};', 'zone={x:W/2,y:W/2,r:W*.75,from:null,to:null,phase:0,t:60,shrinking:false};', s, count=1)
if not n: raise SystemExit("Could not find initial storm settings")
p.write_text(s)

# Add rarity variants and chest-driven loot to the restored game.
s=p.read_text()
injection = r"""
const __RARITIES = [
 {id:'common',label:'Common',color:'#aeb4b8',mult:1},
 {id:'uncommon',label:'Uncommon',color:'#55c878',mult:1.08},
 {id:'rare',label:'Rare',color:'#4e9cff',mult:1.16},
 {id:'epic',label:'Epic',color:'#b46bfa',mult:1.25},
 {id:'legendary',label:'Legendary',color:'#f5bd45',mult:1.35}
];
const __baseGunKeys=Object.keys(GUNS);
for(const __k of __baseGunKeys){
 const __base=GUNS[__k];
 for(const __r of __RARITIES){
  const __id=__k+'_'+__r.id;
  GUNS[__id]={...__base,n:__base.n+' · '+__r.label,col:__r.color,
   dmg:Math.round(__base.dmg*__r.mult),rarity:__r.id,model:__k};
 }
}
GUNS.arc_exotic={...GUNS.arc,n:'EXOTIC · Arc Caster',col:'#ff8cf4',
 dmg:Math.round(GUNS.arc.dmg*1.48),rarity:'exotic',model:'arc',boom:68,exoticEffect:'shockwave'};
const __chestRng=()=>Math.random();
const __pickChestRarity=()=>{
 const n=__chestRng();
 return n<.50?__RARITIES[0]:n<.76?__RARITIES[1]:n<.91?__RARITIES[2]:n<.98?__RARITIES[3]:__RARITIES[4];
};
let __lastCircleChests=[];
let __chestsInitialized=false;
let __activeChest=null;
let __openChestRequested=false;
let __chestInteractButton=null;
function __requestChestOpen(){if(__activeChest&&!__activeChest.opened)__openChestRequested=true;}
window.addEventListener('keydown',e=>{if((e.code==='KeyE'||e.code==='Enter')&&!e.repeat)__requestChestOpen();});
function __spawnLastCircleChests(){
 if(__chestsInitialized)return;
 __chestsInitialized=true;
 for(let i=0;i<44;i++){const __c={x:rand(180,W-180),y:rand(180,W-180),opened:false,rare:false};__c.marker={type:'chest',x:__c.x,y:__c.y,rare:false};__lastCircleChests.push(__c);loot.push(__c.marker);}
 const __rare={x:rand(300,W-300),y:rand(300,W-300),opened:false,rare:true};__rare.marker={type:'chest',x:__rare.x,y:__rare.y,rare:true};__lastCircleChests.push(__rare);loot.push(__rare.marker);
}
function __dropChestGun(x,y,key,rarity){
 const __r=rarity||__pickChestRarity();
 const __variant=key+'_'+__r.id;
 loot.push({type:'gun',x:x+rand(-24,24),y:y+rand(-24,24),
  gun:{k:__variant,ammo:GUNS[__variant].mag,rarity:__r.id},rarity:__r.id,fromChest:true});
}
const __originalUpdatePlayer=updatePlayer;
function __setupChestInteract(){
 if(__chestInteractButton)return;
 __chestInteractButton=document.createElement('button');
 __chestInteractButton.type='button';
 __chestInteractButton.textContent='OPEN CHEST · E';
 Object.assign(__chestInteractButton.style,{position:'fixed',left:'50%',bottom:'max(92px, env(safe-area-inset-bottom) + 78px)',transform:'translateX(-50%)',zIndex:'9999',display:'none',padding:'12px 20px',border:'2px solid #e4bd78',borderRadius:'12px',background:'linear-gradient(180deg,#76502e,#3b291d)',color:'#fff3d6',font:'700 14px system-ui',letterSpacing:'.06em',boxShadow:'0 4px 18px #0009',touchAction:'manipulation'});
 __chestInteractButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();__requestChestOpen();});
 document.body.appendChild(__chestInteractButton);
}
__setupChestInteract();
updatePlayer=function(dt){
 __spawnLastCircleChests();
 __originalUpdatePlayer(dt);
 __activeChest=null;
 for(let __i=loot.length-1;__i>=0;__i--){
  const __l=loot[__i];
  if(__l.type!=='gun'||!__l.gun||__l.fromChest||__l._rarityDone)continue;
  __l._rarityDone=true;
  if(Math.random()<.68){loot.splice(__i,1);continue;}
  const __base=__l.gun.k.replace(/_(common|uncommon|rare|epic|legendary)$/,'');
  const __r=__pickChestRarity(),__variant=__base+'_'+__r.id;
  if(GUNS[__variant]){__l.gun.k=__variant;__l.gun.rarity=__r.id;__l.rarity=__r.id;}
 }
 for(const __c of __lastCircleChests){
  const __near=!__c.opened&&Math.hypot(P.x-__c.x,P.y-__c.y)<=76;
  if(__near)__activeChest=__c;
  if(__c.opened||!__near||!__openChestRequested)continue;
  __openChestRequested=false;__c.opened=true;__activeChest=null;
  const __markerIndex=loot.indexOf(__c.marker);if(__markerIndex>=0)loot.splice(__markerIndex,1);
  if(__c.rare){
   __dropChestGun(__c.x,__c.y,'arc',{id:'exotic',label:'Exotic',color:'#ff8cf4',mult:1.48});
   __dropChestGun(__c.x,__c.y,'pulse',__RARITIES[4]);
  }else{
   const __keys=Object.keys(ODDS);
   __dropChestGun(__c.x,__c.y,__keys[Math.floor(__chestRng()*__keys.length)]);
   if(__chestRng()<.58)__dropChestGun(__c.x,__c.y,__keys[Math.floor(__chestRng()*__keys.length)]);
  }
 }
 if(__chestInteractButton)__chestInteractButton.style.display=__activeChest?'block':'none';
};
""";
s=s.replace("</script>", injection+"\n</script>",1);
s=s.replace("switch(kind){","switch((GUNS[kind]&&GUNS[kind].model)||kind.split('_')[0]){",1);
p.write_text(s)

