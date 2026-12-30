export const W=18000,N=60,TAU=Math.PI*2;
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
 burst:{n:'Burst Rifle',dmg:16,rate:.42,burst:3,spd:1080,spread:.04,pel:1,mag:24,rel:2,life:.84,critChance:.08,col:'#83bc6b'},
 dmr:{n:'Marksman Rifle',dmg:43,rate:.47,spd:1400,spread:.015,pel:1,mag:10,rel:2,life:.95,critChance:.11,col:'#bbcca2'},
 double_barrel:{n:'Double Barrel',dmg:9,rate:.29,spd:720,spread:.34,pel:9,mag:2,rel:1.85,life:.32,critChance:.05,col:'#dc9353'},
 heavy_pistol:{n:'Heavy Pistol',dmg:32,rate:.41,spd:960,spread:.04,pel:1,mag:8,rel:1.65,life:.76,critChance:.09,col:'#e9dbc5'},
 minigun:{n:'Minigun',dmg:7,rate:.06,spd:960,spread:.17,pel:1,mag:90,rel:4,life:.62,critChance:.04,col:'#edba61'},
 crossbow:{n:'Crossbow',dmg:85,rate:.7,spd:780,spread:.008,pel:1,mag:1,rel:1.25,life:1.2,critChance:.14,col:'#a4d065'},
 solar_cannon:{n:'Solar Cannon',dmg:92,rate:.97,spd:680,spread:.025,pel:1,mag:4,rel:2.6,life:1.1,boom:130,critChance:.05,col:'#ff9a36',exotic:true},
 frostbite:{n:'Frostbite',dmg:41,rate:.4,spd:1170,spread:.025,pel:1,mag:12,rel:1.9,life:.85,slow:.7,critChance:.09,col:'#94edff',exotic:true},
 void_reaper:{n:'Void Reaper',dmg:27,rate:.21,spd:960,spread:.055,pel:1,mag:20,rel:2.1,life:.86,critChance:.11,col:'#be79ff',exotic:true},
 thunderstrike:{n:'Thunderstrike',dmg:82,rate:.94,spd:1650,spread:.01,pel:1,mag:5,rel:2.2,life:1,critChance:.15,col:'#76baff',exotic:true},
 dragon_breath:{n:"Dragon's Breath",dmg:10,rate:.72,spd:770,spread:.25,pel:9,mag:6,rel:2.3,life:.39,critChance:.06,col:'#ff6440',exotic:true},
 arc_exotic:{n:'Exotic Arc Caster',dmg:70,rate:.55,spd:820,spread:.06,pel:1,mag:9,rel:1.9,life:.8,critChance:.12,col:'#ff8cf4',boom:118,exotic:true},
 prism_weaver:{n:'Prism Weaver',dmg:34,rate:.62,spd:1050,spread:.025,pel:1,mag:8,rel:2.4,life:.85,col:'#8df6da',critChance:.04,chain:145,exotic:true},
 gravity_lance:{n:'Gravity Lance',dmg:48,rate:.85,spd:1300,spread:.012,pel:1,mag:5,rel:2.8,life:.9,col:'#ac9aff',critChance:.05,push:72,exotic:true},
 aether_bloom:{n:'Aether Bloom',dmg:24,rate:.33,spd:950,spread:.04,pel:1,mag:14,rel:2.2,life:.8,col:'#f5adcb',critChance:.06,siphon:.35,exotic:true},
 echo_spindle:{n:'Echo Spindle',dmg:19,rate:.58,burst:3,spd:1030,spread:.035,pel:1,mag:21,rel:2.15,life:.75,critChance:.05,col:'#83e9ff',slow:.85,exotic:true},
 ember_orbit:{n:'Ember Orbit',dmg:38,rate:.72,spd:850,spread:.045,pel:1,mag:7,rel:2.5,life:.8,critChance:.04,col:'#ffc56a',boom:92,slow:.8,exotic:true},
 phase_bloom:{n:'Phase Bloom',dmg:23,rate:.39,spd:990,spread:.03,pel:1,mag:14,rel:2.2,life:.75,critChance:.06,col:'#e0a8ff',chain:115,siphon:.24,exotic:true},
 tidal_pulse:{n:'Tidal Pulse',dmg:36,rate:.67,spd:1100,spread:.025,pel:1,mag:8,rel:2.45,life:.82,critChance:.06,col:'#70dbd3',push:42,slow:1.15,exotic:true}};
export const RARITIES=[{id:'common',label:'Common',color:'#aeb4b8',mult:1},{id:'uncommon',label:'Uncommon',color:'#55c878',mult:1.08},{id:'rare',label:'Rare',color:'#4e9cff',mult:1.16},{id:'epic',label:'Epic',color:'#b46bfa',mult:1.25},{id:'legendary',label:'Legendary',color:'#f5bd45',mult:1.35}];
// Fictional inventory families: each has its own ground pickup and storage cap.
export const AMMO_TYPES=Object.freeze({
 light:{label:'Light',mark:'L',color:'#e3c975',cap:180,min:24,max:40},
 medium:{label:'Medium',mark:'M',color:'#8ed39e',cap:180,min:24,max:40},
 shell:{label:'Shell',mark:'S',color:'#ef946d',cap:48,min:8,max:14},
 precision:{label:'Precision',mark:'P',color:'#b6caff',cap:36,min:5,max:10},
 energy:{label:'Energy',mark:'E',color:'#b793ee',cap:160,min:20,max:36},
 heavy:{label:'Heavy',mark:'H',color:'#ecad61',cap:18,min:3,max:6},
 bolt:{label:'Bolt',mark:'B',color:'#b6d889',cap:28,min:6,max:12}
});
export const AMMO_IDS=Object.keys(AMMO_TYPES);
const families={pistol:'light',smg:'light',revolver:'light',heavy_pistol:'light',rifle:'medium',burst:'medium',lmg:'medium',minigun:'medium',shotgun:'shell',auto:'shell',double_barrel:'shell',dragon_breath:'shell',sniper:'precision',dmr:'precision',thunderstrike:'precision',pulse:'energy',arc:'energy',arc_exotic:'energy',frostbite:'energy',void_reaper:'energy',solar_cannon:'energy',prism_weaver:'energy',gravity_lance:'precision',aether_bloom:'energy',echo_spindle:'energy',ember_orbit:'heavy',phase_bloom:'energy',tidal_pulse:'energy',rocket:'heavy',crossbow:'bolt'};
for(const [id,g] of Object.entries(GUNS)){g.ammoType=families[id];if(id==='sniper'||id==='thunderstrike')g.scope=.72;}
export const ammoPickupType=id=>'ammo_'+id;
export const ammoTypeOf=item=>item?.type==='ammo_box'?'light':AMMO_IDS.find(id=>item?.type===ammoPickupType(id))||null;
export const ammoDrop=(id,amount)=>({type:ammoPickupType(id),amount});
// Exotic weapons are standalone items and must not receive standard rarity variants.
export const BASE_GUNS=Object.keys(GUNS).filter(k=>!GUNS[k].exotic);
for(const k of BASE_GUNS){const base=GUNS[k];for(const r of RARITIES){const id=k+'_'+r.id;GUNS[id]={...base,n:base.n+' · '+r.label,col:r.color,dmg:Math.round(base.dmg*r.mult),rarity:r.id,model:k}}}
export const EXOTICS=Object.keys(GUNS).filter(k=>GUNS[k].exotic);
for(const k of EXOTICS) GUNS[k].rarity='exotic';
export const SUPPLIES={
 bandage:'Bandage',shield_small:'Small Shield',shield_large:'Large Shield',
 adrenaline:'Adrenaline',repair:'Repair Kit',...Object.fromEntries(AMMO_IDS.map(id=>[ammoPickupType(id),AMMO_TYPES[id].label+' ammo']))
};
export const ODDS={pistol:14,smg:18,shotgun:14,rifle:17,revolver:12,auto:8,lmg:7,sniper:7,rocket:3,pulse:3,arc:6,burst:8,dmr:6,double_barrel:6,heavy_pistol:8,minigun:2,crossbow:4};


// Each rare reward belongs to exactly one original world event.
const event=(poi,weapon,title,kind,color,hp,pattern,activeAt=18)=>Object.freeze({poi,weapon,title,kind,color,hp,pattern,activeAt});
export const EXOTIC_EVENTS=Object.freeze([
 event('station','solar_cannon','Helios Sentinel','boss','#ffbf59',620,'fan'),
 event('works','frostbite','Glacier Warden','boss','#8ce9ff',540,'burst'),
 event('quarry','void_reaper','Rift Colossus','boss','#bb8dff',690,'ring'),
 event('relay','thunderstrike','Skywatch','boss','#85baff',560,'burst'),
 event('basin','dragon_breath','Cinder Guardian','boss','#ff8759',680,'fan'),
 event('gardens','arc_exotic','Circuit Courier','convoy','#f49aff',340,'burst',28),
 event('grove','prism_weaver','Prism Caravan','convoy','#9cf3d7',340,'burst',30),
 event('yards','gravity_lance','Atlas Hauler','convoy','#c2a6ff',380,'fan',32),
 event('crossing','aether_bloom','Bloom Warden','boss','#ffa8d8',580,'ring'),
 event('relay','echo_spindle','Echo Harvester','convoy','#83e9ff',320,'burst',34),
 event('station','ember_orbit','Ember Transport','convoy','#ffc56a',350,'fan',36),
 event('quarry','phase_bloom','Mirage Construct','boss','#e0a8ff',610,'ring'),
 event('works','tidal_pulse','Tide Carrier','convoy','#70dbd3',360,'fan',38)
]);
export const chestOpenSeconds=()=>.72;
