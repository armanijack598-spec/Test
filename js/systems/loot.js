const supplyWeights=[['med',19],['bandage',22],['shield_small',23],['shield_large',12],['adrenaline',12],['repair',12]];
export function rollSupply(random=Math.random){
  let r=random()*100;for(const [type,weight] of supplyWeights){if((r-=weight)<0)return type;}return 'bandage';
}
export function createLootTools(GUNS, RARITIES, ODDS, rnd) {
  const gun=k=>({k,ammo:GUNS[k].mag});
  const total=Object.values(ODDS).reduce((a,b)=>a+b,0);
  function pickGun(){let r=Math.random()*total;for(const k in ODDS)if((r-=ODDS[k])<0)return k;return'pistol'}
  function rarityPick(){const n=Math.random();return n<.50?RARITIES[0]:n<.76?RARITIES[1]:n<.91?RARITIES[2]:n<.98?RARITIES[3]:RARITIES[4]}
  function rarityGun(k,r){const id=k+'_'+r.id;return GUNS[id]?id:k}
  return {gun,pickGun,rarityPick,rarityGun};
}

