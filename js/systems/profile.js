// Local, non-monetized cosmetic progression; never affects gameplay stats.
const legacyCosmetics=[
 {id:'ember',name:'Ember',color:'#ff5a36',source:'starter'},
 {id:'moss',name:'Moss',color:'#73a860',source:'starter'},
 {id:'cobalt',name:'Cobalt',color:'#4c9fe7',source:'pass',tier:1},
 {id:'dune',name:'Dune',color:'#e8c17c',source:'pass',tier:2},
 {id:'violet',name:'Violet',color:'#a87be6',source:'pass',tier:3},
 {id:'mint',name:'Mint',color:'#65e1be',source:'pass',tier:4},
 {id:'coral',name:'Coral',color:'#ef8090',source:'pass',tier:5},
 {id:'onyx',name:'Onyx',color:'#78848d',source:'pass',tier:6},
 {id:'lilac',name:'Lilac',color:'#c5a4ea',source:'pass',tier:7},
 {id:'reef',name:'Reef',color:'#42bfb7',source:'pass',tier:8},
 {id:'amber',name:'Amber',color:'#e9a84d',source:'pass',tier:9},
 {id:'navy',name:'Midnight',color:'#4c679e',source:'pass',tier:10},
 {id:'rose',name:'Rose Quartz',color:'#de8fa8',source:'pass',tier:11},
 {id:'fern',name:'Fern',color:'#459873',source:'pass',tier:12},
 {id:'quartz',name:'Quartz',color:'#d7d8c9',source:'pass',tier:13},
 {id:'emberglow',name:'Emberglow',color:'#e3694e',source:'pass',tier:14},
 {id:'storm',name:'Stormlight',color:'#8cb8fb',source:'pass',tier:15},
 {id:'jade',name:'Jade',color:'#5dc397',source:'pass',tier:16},
 {id:'eclipse',name:'Eclipse',color:'#7962aa',source:'pass',tier:17},
 {id:'aurora',name:'Aurora',color:'#e6d16e',source:'pass',tier:18},
 {id:'copper',name:'Copper',color:'#c98a50',source:'shop',cost:120},
 {id:'glacier',name:'Glacier',color:'#91d7ec',source:'shop',cost:180},
 {id:'orchid',name:'Orchid',color:'#d78bd2',source:'shop',cost:240},
 {id:'goldleaf',name:'Goldleaf',color:'#e2c354',source:'shop',cost:300},
 {id:'lagoon',name:'Lagoon',color:'#319fb2',source:'shop',cost:160},
 {id:'papaya',name:'Papaya',color:'#f2a566',source:'shop',cost:200},
 {id:'periwinkle',name:'Periwinkle',color:'#8689d7',source:'shop',cost:260},
 {id:'forest',name:'Deep Forest',color:'#397858',source:'shop',cost:280},
 {id:'sunset',name:'Sunset',color:'#ee856b',source:'shop',cost:320},
 {id:'starlight',name:'Starlight',color:'#c9b8f0',source:'shop',cost:380},
 ];
export const COSMETIC_KINDS=Object.freeze({outfit:"Outfit",back:"Back charm",trail:"Trail",wrap:"Weapon finish",burst:"Elimination effect",banner:"Banner"});
const themes=[["Astral","#cba8ff"],["Emberfall","#f38c65"],["Glacier","#9cdef4"],["Verdant","#8fcf82"],["Sundial","#f4d06f"],["Vesper","#9ba7ef"],["Mariner","#50cdbd"],["Petal","#ed9fb7"],["Cinder","#d6aaa0"],["Ion","#7cf4b9"],["Tidal","#62b6e0"],["Quartz","#dfd6c0"],["Wisp","#b897de"],["Citron","#d2e978"],["Dusk","#a08ab9"],["Copperleaf","#deae74"],["Nimbus","#9ddbe9"],["Eclipse","#efaa74"]];
const extras=["back","trail","wrap","burst","banner"],suffix={back:["Beacon","Wings","Satchel","Orbit","Totem"],trail:["Sparks","Comets","Petals","Ripples","Prisms"],wrap:["Inlay","Bands","Lattice","Trim","Gradient"],burst:["Nova","Confetti","Shards","Halo","Stars"],banner:["Crest","Pennant","Signal","Emblem","Standard"]};
function collection(source,count){return Array.from({length:count},(_,i)=>{const kind=extras[i%5],theme=themes[Math.floor(i/5)%themes.length],variant=(Math.floor(i/5)+(source==="shop"?2:0))%5;return {id:source+"-"+kind+"-"+i,name:theme[0]+" "+suffix[kind][variant],color:theme[1],kind,variant,source,...(source==="pass"?{tier:i+19}:{cost:100+((i*37)%9)*25+(kind==="burst"?50:0)})};});}
export const COSMETICS=Object.freeze([...legacyCosmetics.map(c=>({...c,kind:"outfit"})),...collection("pass",81),{id:"pass-horizon",name:"Event Horizon",color:"#f7df9d",kind:"back",variant:4,source:"pass",tier:100},...collection("shop",90)]);
const thresholds=[150,350,650,1000,1450,2000,2650,3400,4250,5200,6250,7400,8650,10000,11450,13000,14700,16500];
for(let i=18;i<100;i++)thresholds.push(thresholds.at(-1)+500+Math.floor((i-18)/20)*100);
export const TIERS=Object.freeze(thresholds.map((xp,i)=>({level:i+1,xp,cosmetic:COSMETICS.find(c=>c.tier===i+1).id,tokens:(i+1)%6===0?60:(i+1)%3===0?35:15})));
const STORAGE_KEY='last-circle-profile-v1';
const starters=COSMETICS.filter(c=>c.source==='starter').map(c=>c.id);
const newProfile=()=>({version:1,xp:0,tokens:0,owned:[...starters],equipped:'ember',equippedExtras:{},matches:0,wins:0,top10:0,best:null,last:null,eliminations:0,seconds:0,streak:0,bestStreak:0,history:[],receipts:[],passClaims:[],settings:{autoPickupWeapons:false}});
const num=v=>Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
export function createProfile(storage){
  let p=newProfile();
  try{
    const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');
    if(saved?.version===1){
      for(const k of ['xp','tokens','matches','wins','top10','eliminations','seconds','streak','bestStreak'])p[k]=num(saved[k]);
      p.best=Number.isInteger(saved.best)&&saved.best>=1&&saved.best<=30?saved.best:null;
      p.last=saved.last&&Number.isFinite(saved.last.xp)&&Number.isFinite(saved.last.tokens)?{xp:num(saved.last.xp),tokens:num(saved.last.tokens)}:null;
      p.owned=[...new Set([...starters,...(Array.isArray(saved.owned)?saved.owned.filter(id=>COSMETICS.some(c=>c.id===id)):[])])];
      if(p.owned.includes(saved.equipped)&&COSMETICS.find(c=>c.id===saved.equipped)?.kind==="outfit")p.equipped=saved.equipped;
      for(const kind of extras){const id=saved.equippedExtras?.[kind];if(p.owned.includes(id)&&COSMETICS.find(c=>c.id===id)?.kind===kind)p.equippedExtras[kind]=id;}
      p.settings.autoPickupWeapons=saved.settings?.autoPickupWeapons===true;
      p.passClaims=Array.isArray(saved.passClaims)?[...new Set(saved.passClaims.filter(n=>Number.isInteger(n)&&n>=1&&n<=TIERS.length&&p.xp>=TIERS[n-1].xp))]:[];
      for(const n of p.passClaims){const id=TIERS[n-1].cosmetic;if(!p.owned.includes(id))p.owned.push(id);}
      p.receipts=Array.isArray(saved.receipts)?[...new Set(saved.receipts.filter(id=>typeof id==='string'&&id.length<=96))].slice(0,128):[];
      p.history=Array.isArray(saved.history)?saved.history.filter(r=>Number.isInteger(r.place)&&r.place>=1&&r.place<=30).slice(0,10).map(r=>({place:r.place,kills:num(r.kills),seconds:num(r.seconds),xp:num(r.xp),tokens:num(r.tokens)})):[];

    }
  }catch{}
  function save(){try{storage?.setItem(STORAGE_KEY,JSON.stringify(p));}catch{}}
  function award({place,win,seconds=0,kills=0,matchId,fieldSize=30}){
    const validId=matchId===undefined||(typeof matchId==='string'&&matchId.length>0&&matchId.length<=96);
    if(!validId||!Number.isInteger(fieldSize)||fieldSize<2||fieldSize>30||!Number.isInteger(place)||place<1||place>fieldSize||typeof win!=='boolean'||win!==(place===1)||!Number.isFinite(seconds)||seconds<0||!Number.isSafeInteger(kills)||kills<0||kills>29||p.receipts.includes(matchId))return {xp:0,tokens:0};
    if(matchId!==undefined){p.receipts.unshift(matchId);p.receipts=p.receipts.slice(0,128);}
    // Fixed rewards for completed solo matches. No paid track, random rewards or external currency.
    const top=place<=Math.ceil(fieldSize/3);
    const xp=100+(top?50:0)+(win?50:0),tokens=30+(top?15:0)+(win?15:0);
    p.matches++;if(win)p.wins++;if(top)p.top10++;
    p.best=p.best===null?place:Math.min(p.best,place);p.xp+=xp;p.tokens+=tokens;p.last={xp,tokens};
    p.eliminations+=num(kills);p.seconds+=num(seconds);p.streak=win?p.streak+1:0;p.bestStreak=Math.max(p.bestStreak,p.streak);
    p.history.unshift({place,kills:num(kills),seconds:num(seconds),xp,tokens});p.history=p.history.slice(0,10);
    save();return p.last;
  }
  function claimTier(level){
    const t=TIERS[level-1];
    if(!Number.isInteger(level)||!t||p.xp<t.xp||p.passClaims.includes(level))return false;
    p.passClaims.push(level);
    if(!p.owned.includes(t.cosmetic))p.owned.push(t.cosmetic);
    p.tokens+=t.tokens;
    save();return true;
  }
  function claimAll(){let n=0;for(const t of TIERS)if(claimTier(t.level))n++;return n;}
  function isEquipped(id){const c=COSMETICS.find(c=>c.id===id);return !!c&&(c.kind==='outfit'?p.equipped===id:p.equippedExtras[c.kind]===id);}
  function equip(id){const c=COSMETICS.find(c=>c.id===id);if(!c||!p.owned.includes(id))return false;if(c.kind==='outfit')p.equipped=id;else p.equippedExtras[c.kind]=id;save();return true;}
  function unequip(id){const c=COSMETICS.find(c=>c.id===id);if(!c||c.kind==='outfit'||!isEquipped(id))return false;delete p.equippedExtras[c.kind];save();return true;}
  function redeem(id){const c=COSMETICS.find(c=>c.id===id);if(c?.source!=='shop'||p.owned.includes(id)||p.tokens<c.cost)return false;p.tokens-=c.cost;p.owned.push(id);save();return true;}
  function setSetting(key,value){if(key!=='autoPickupWeapons')return false;p.settings[key]=!!value;save();return true;}
  return {setSetting,get data(){return p;},get equipped(){return COSMETICS.find(c=>c.id===p.equipped)||COSMETICS[0];},get loadout(){return Object.fromEntries(Object.entries(p.equippedExtras).map(([kind,id])=>[kind,COSMETICS.find(c=>c.id===id)]));},isEquipped,unequip,award,equip,redeem,claimTier,claimAll};
}
