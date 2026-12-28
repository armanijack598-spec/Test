export const W=5600,N=30,TAU=Math.PI*2;
export const GUNS={
 pistol:{n:'Pistol',dmg:14,rate:.36,spd:760,spread:.05,pel:1,mag:12,rel:1.1,life:.7,critChance:.08,col:'#d8d8d0'},
 smg:{n:'SMG',dmg:9,rate:.09,spd:800,spread:.13,pel:1,mag:30,rel:1.6,life:.6,critChance:.07,col:'#5fd0ff'},
 shotgun:{n:'Shotgun',dmg:10,rate:.85,spd:700,spread:.3,pel:7,mag:5,rel:2,life:.36,critChance:.06,col:'#ffb13d'},
 rifle:{n:'Rifle',dmg:24,rate:.2,spd:1050,spread:.035,pel:1,mag:24,rel:1.9,life:.85,critChance:.08,col:'#c58bff'},
 revolver:{n:'Revolver',dmg:38,rate:.55,spd:900,spread:.025,pel:1,mag:6,rel:1.5,life:.75,critChance:.12,col:'#ffe066'},
 auto:{n:'Auto shotgun',dmg:7,rate:.32,spd:720,spread:.27,pel:6,mag:8,rel:2.3,life:.38,critChance:.06,col:'#ff7a9c'},
 lmg:{n:'LMG',dmg:13,rate:.11,spd:950,spread:.09,pel:1,mag:75,rel:3.4,life:.75,critChance:.06,col:'#8cffb0'},
 sniper:{n:'Sniper',dmg:80,rate:1.25,spd:1700,spread:.004,pel:1,mag:5,rel:2.4,life:.8,critChance:.14,col:'#ffffff'},
 rocket:{n:'Rocket',dmg:75,rate:1.1,spd:520,spread:.02,pel:1,mag:2,rel:2.8,life:1.1,critChance:.05,col:'#ff5a36',boom:100},
 pulse:{n:'Pulse Blaster',dmg:20,rate:.24,spd:1180,spread:.018,pel:1,mag:18,rel:1.7,life:.9,critChance:.08,col:'#62f0dc'},
 arc:{n:'Arc Caster',dmg:34,rate:.72,spd:760,spread:.09,pel:1,mag:7,rel:2.1,life:.7,critChance:.09,col:'#c39bff'},
 arc_exotic:{n:'Exotic Arc Caster',dmg:70,rate:.55,spd:820,spread:.06,pel:1,mag:9,rel:1.9,life:.8,critChance:.12,col:'#ff8cf4',boom:118,exotic:true}};
export const RARITIES=[{id:'common',label:'Common',color:'#aeb4b8',mult:1},{id:'uncommon',label:'Uncommon',color:'#55c878',mult:1.08},{id:'rare',label:'Rare',color:'#4e9cff',mult:1.16},{id:'epic',label:'Epic',color:'#b46bfa',mult:1.25},{id:'legendary',label:'Legendary',color:'#f5bd45',mult:1.35}];
// Exotic weapons are standalone items and must not receive standard rarity variants.
export const BASE_GUNS=Object.keys(GUNS).filter(k=>!GUNS[k].exotic);
for(const k of BASE_GUNS){const base=GUNS[k];for(const r of RARITIES){const id=k+'_'+r.id;GUNS[id]={...base,n:base.n+' · '+r.label,col:r.color,dmg:Math.round(base.dmg*r.mult),rarity:r.id,model:k}}}
GUNS.arc_exotic.rarity='exotic';GUNS.arc_exotic.model='arc';
export const ODDS={pistol:14,smg:18,shotgun:14,rifle:17,revolver:12,auto:8,lmg:7,sniper:7,rocket:3,arc:6};
