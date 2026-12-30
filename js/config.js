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
 aether_bloom:{n:'Aether Bloom',dmg:24,rate:.33,spd:950,spread:.04,pel:1,mag:14,rel:2.2,life:.8,col:'#f5adcb',critChance:.06,siphon:.35,exotic:true}};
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
const families={pistol:'light',smg:'light',revolver:'light',heavy_pistol:'light',rifle:'medium',burst:'medium',lmg:'medium',minigun:'medium',shotgun:'shell',auto:'shell',double_barrel:'shell',dragon_breath:'shell',sniper:'precision',dmr:'precision',thunderstrike:'precision',pulse:'energy',arc:'energy',arc_exotic:'energy',frostbite:'energy',void_reaper:'energy',solar_cannon:'energy',prism_weaver:'energy',gravity_lance:'precision',aether_bloom:'energy',rocket:'heavy',crossbow:'bolt'};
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


// Each exotic is earned through an original sequence of physical POI stations.
// "all" requires every listed station, in any order; a one-target stage is ordered.
const step=(label,targets,seconds)=>({label,targets,seconds});
export const VAULT_CHALLENGES=Object.freeze([
 {poi:'station',weapon:'solar_cannon',name:'Sunspill Station',title:'Solar Array',group:'standard',color:'#ffbf59',nodes:['Generator A','Generator B','Generator C'],window:80,steps:[step('Restore all generators',[0,1,2],2.5),step('Hold reactor charge',[-1],9)]},
 {poi:'works',weapon:'frostbite',name:'Rainwater Works',title:'Cold Circuit',group:'standard',color:'#8ce9ff',nodes:['Coolant Alpha','Coolant Beta','Coolant Gamma'],window:100,steps:[step('Collect coolant Alpha',[0],2),step('Deliver Alpha to chamber',[-1],2),step('Collect coolant Beta',[1],2),step('Deliver Beta to chamber',[-1],2),step('Collect coolant Gamma',[2],2),step('Freeze chamber',[-1],7)]},
 {poi:'quarry',weapon:'void_reaper',name:'Driftstone Quarry',title:'Anomaly Trial',group:'dynamic',color:'#bb8dff',nodes:['Void Anchor','Echo Anchor','Rift Anchor'],activeAt:32,window:65,steps:[step('Anchor the rift',[0,1,2],2.5),step('Stabilize the anomaly',[-1],11)]},
 {poi:'relay',weapon:'thunderstrike',name:'Northstar Relay',title:'Storm Synchronization',group:'dynamic',color:'#85baff',nodes:['West antenna','East antenna','Central antenna'],activeAt:40,window:48,steps:[step('Synchronize west antenna',[0],3),step('Synchronize east antenna',[1],3),step('Synchronize central antenna',[2],3),step('Receive the storm charge',[-1],6)]},
 {poi:'basin',weapon:'dragon_breath',name:'Sunset Basin',title:'Guardian Trial',group:'dynamic',color:'#ff8759',nodes:['Ember seal','Sun seal','Ash seal'],activeAt:38,window:75,steps:[step('Awaken the ember seal',[0],3),step('Break the sun seal',[1],4),step('Resolve the ash seal',[2],4),step('Endure the guardian charge',[-1],10)]},
 {poi:'gardens',weapon:'arc_exotic',name:'Glasshouse Gardens',title:'Arc Network',group:'standard',color:'#f49aff',nodes:['Node A','Node B','Node C'],resetOnWrong:true,window:65,steps:[step('Route power: B',[1],2),step('Route power: A',[0],2),step('Route power: C',[2],2),step('Test repaired circuit',[-1],6)]},
 {poi:'grove',weapon:'prism_weaver',name:'Copper Grove',title:'Prism Alignment',group:'hidden',color:'#9cf3d7',nodes:['Amber prism','Jade prism','Violet prism'],resetOnWrong:true,window:70,steps:[step('Align violet prism',[2],2),step('Align amber prism',[0],2),step('Align jade prism',[1],2),step('Focus the beam',[-1],6)]},
 {poi:'yards',weapon:'gravity_lance',name:'Slate Yards',title:'Counterweight Balance',group:'standard',color:'#c2a6ff',nodes:['Light counterweight','Heavy counterweight','Balance lever'],window:90,steps:[step('Collect light counterweight',[0],2),step('Install light counterweight',[-1],2),step('Collect heavy counterweight',[1],3),step('Install heavy counterweight',[-1],3),step('Balance gravity lever',[2],4),step('Stabilize platform',[-1],6)]},
 {poi:'crossing',weapon:'aether_bloom',name:'Willow Crossing',title:'Aether Garden',group:'hidden',color:'#ffa8d8',nodes:['Seed cache A','Seed cache B','Seed cache C'],window:105,steps:[step('Collect seed A',[0],2),step('Plant seed A',[-1],2),step('Collect seed B',[1],2),step('Plant seed B',[-1],2),step('Collect seed C',[2],2),step('Nurture the garden',[-1],10)]}
].map(r=>Object.freeze({...r,nodes:Object.freeze(r.nodes),steps:Object.freeze(r.steps.map(s=>Object.freeze({...s,targets:Object.freeze(s.targets)})))})));
export const chestOpenSeconds=c=>c?.vault?4.5:.72;
