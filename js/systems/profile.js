// Local, non-monetized cosmetic progression; never affects gameplay stats.
export const COSMETICS=Object.freeze([
 {id:'ember',name:'Ember',color:'#ff5a36',source:'starter'},
 {id:'moss',name:'Moss',color:'#73a860',source:'starter'},
 {id:'cobalt',name:'Cobalt',color:'#4c9fe7',source:'pass',tier:1},
 {id:'dune',name:'Dune',color:'#e8c17c',source:'pass',tier:2},
 {id:'violet',name:'Violet',color:'#a87be6',source:'pass',tier:3},
 {id:'mint',name:'Mint',color:'#65e1be',source:'pass',tier:4},
 {id:'coral',name:'Coral',color:'#ef8090',source:'pass',tier:5},
 {id:'onyx',name:'Onyx',color:'#78848d',source:'pass',tier:6},
 {id:'copper',name:'Copper',color:'#c98a50',source:'shop',cost:120},
 {id:'glacier',name:'Glacier',color:'#91d7ec',source:'shop',cost:180},
 {id:'orchid',name:'Orchid',color:'#d78bd2',source:'shop',cost:240},
 {id:'goldleaf',name:'Goldleaf',color:'#e2c354',source:'shop',cost:300},
]);
export const TIERS=Object.freeze([150,350,650,1000,1450,2000].map((xp,i)=>({level:i+1,xp,cosmetic:COSMETICS.find(c=>c.tier===i+1).id})));
const STORAGE_KEY='last-circle-profile-v1';
const starters=COSMETICS.filter(c=>c.source==='starter').map(c=>c.id);
const newProfile=()=>({version:1,xp:0,tokens:0,owned:[...starters],equipped:'ember',matches:0,wins:0,top10:0,best:null,last:null});
const num=v=>Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
export function createProfile(storage){
  let p=newProfile();
  try{
    const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');
    if(saved?.version===1){
      for(const k of ['xp','tokens','matches','wins','top10'])p[k]=num(saved[k]);
      p.best=Number.isInteger(saved.best)&&saved.best>=1&&saved.best<=30?saved.best:null;
      p.last=saved.last&&Number.isFinite(saved.last.xp)&&Number.isFinite(saved.last.tokens)?{xp:num(saved.last.xp),tokens:num(saved.last.tokens)}:null;
      p.owned=[...new Set([...starters,...(Array.isArray(saved.owned)?saved.owned.filter(id=>COSMETICS.some(c=>c.id===id)):[])])];
      if(p.owned.includes(saved.equipped))p.equipped=saved.equipped;
    }
  }catch{}
  function unlockTiers(){for(const t of TIERS)if(p.xp>=t.xp&&!p.owned.includes(t.cosmetic))p.owned.push(t.cosmetic);}
  function save(){try{storage?.setItem(STORAGE_KEY,JSON.stringify(p));}catch{}}
  unlockTiers();
  function award({place,win,seconds}){
    // Fixed rewards for completed solo matches. No paid track, random rewards or external currency.
    const xp=100+(place<=10?50:0)+(win?50:0),tokens=30+(place<=10?15:0)+(win?15:0);
    p.matches++;if(win)p.wins++;if(place<=10)p.top10++;
    p.best=p.best===null?place:Math.min(p.best,place);p.xp+=xp;p.tokens+=tokens;p.last={xp,tokens};
    unlockTiers();save();return p.last;
  }
  function equip(id){if(!p.owned.includes(id))return false;p.equipped=id;save();return true;}
  function redeem(id){const c=COSMETICS.find(c=>c.id===id);if(c?.source!=='shop'||p.owned.includes(id)||p.tokens<c.cost)return false;p.tokens-=c.cost;p.owned.push(id);save();return true;}
  return {get data(){return p;},get equipped(){return COSMETICS.find(c=>c.id===p.equipped)||COSMETICS[0];},award,equip,redeem};
}
