import assert from 'node:assert/strict';
import {createProfile,TIERS,COSMETICS,COSMETIC_KINDS} from '../js/systems/profile.js';
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
const p=createProfile(storage);assert.equal(p.equipped.id,'ember');assert.equal(p.data.tokens,0);assert.equal(p.redeem('copper'),false);
assert.equal(p.equip('cobalt'),false,'locked cosmetic cannot equip');
p.award({place:1,win:true,seconds:120});assert.equal(p.data.xp,200);assert.equal(p.data.tokens,60);assert.ok(!p.data.owned.includes(TIERS[0].cosmetic),'XP earns a claim, not an automatic grant');assert.equal(p.claimTier(2),false);
p.award({place:1,win:true,seconds:220});assert.ok(p.redeem('copper'));assert.equal(p.data.tokens,0);assert.equal(p.redeem('copper'),false);assert.ok(p.equip('copper'));
p.setSetting('autoPickupWeapons',true);
const reload=createProfile(storage);assert.equal(reload.data.settings.autoPickupWeapons,true);assert.equal(reload.data.history.length,2);assert.equal(reload.equipped.id,'copper');assert.equal(reload.data.matches,2);assert.equal(reload.data.wins,2);assert.equal(reload.data.best,1);
console.log('Local profile passed: deterministic rewards, unlocks, cosmetic equip, token redemption and persisted progress.');

const match={matchId:'test-match-1',win:false,place:10,kills:2,seconds:90};
assert.equal(reload.award(match).xp,150);
assert.deepEqual(reload.award(match),{xp:0,tokens:0});
assert.deepEqual(createProfile(storage).award(match),{xp:0,tokens:0},'receipt persists across reload');
for(const invalid of [{...match,matchId:'bad',place:0},{...match,matchId:'bad',win:true},{...match,matchId:'bad',kills:Infinity}]){
 assert.deepEqual(reload.award(invalid),{xp:0,tokens:0});
}
console.log('Profile receipt and invalid reward regression passed.');


// Earned tiers must be manually claimed exactly once; legacy outfits remain owned.
const before=reload.data.tokens;
assert.equal(reload.claimTier(1),true);
assert.equal(reload.data.tokens,before+TIERS[0].tokens);
assert.ok(reload.data.owned.includes(TIERS[0].cosmetic));
assert.equal(reload.claimTier(1),false);
const reloaded=createProfile(storage);
assert.equal(reloaded.claimTier(1),false,'claims persist');
assert.equal(reloaded.claimAll(),1,'only one other tier earned');
assert.equal(reloaded.claimAll(),0);
assert.equal(reloaded.claimTier(18),false,'locked tier cannot be claimed');
const legacy={getItem:()=>JSON.stringify({version:1,xp:350,owned:['cobalt','dune'],equipped:'cobalt',tokens:40}),setItem(){}};
const old=createProfile(legacy);assert.equal(old.equipped.id,'cobalt');assert.ok(old.data.owned.includes('dune'));
assert.equal(old.claimTier(1),true,'existing owner may collect the new fixed bonus');
assert.equal(old.data.owned.filter(id=>id==='cobalt').length,1);
console.log('Battle pass claim, claim-all, persistence and legacy migration passed.');

// Full track and shop: catalog identity, category equip, independent slots,
// progression preservation, fixed token claims, and persisted extra cosmetics.
assert.equal(TIERS.length,100);assert.equal(COSMETICS.filter(c=>c.source==='shop').length,100);
assert.equal(new Set(COSMETICS.map(c=>c.id)).size,COSMETICS.length);
assert.ok(TIERS.every((t,i)=>i===0||t.xp>TIERS[i-1].xp));
const allStorage={getItem:()=>JSON.stringify({version:1,xp:TIERS.at(-1).xp,tokens:5000}),setItem:(k,v)=>allStorage.saved=v};
const full=createProfile(allStorage);assert.equal(full.claimAll(),100);assert.equal(full.claimAll(),0);
for(const kind of Object.keys(COSMETIC_KINDS)){
 const c=COSMETICS.find(c=>c.kind===kind&&c.source==='pass');assert.ok(full.equip(c.id));
}
assert.equal(Object.keys(full.loadout).length,5);
const later=createProfile({getItem:()=>allStorage.saved});assert.equal(Object.keys(later.loadout).length,5);
const shopExtra=COSMETICS.find(c=>c.kind==='trail'&&c.source==='shop');
assert.ok(full.redeem(shopExtra.id));assert.ok(full.equip(shopExtra.id));assert.equal(full.loadout.trail.id,shopExtra.id);assert.ok(full.loadout.back);
assert.ok(full.unequip(shopExtra.id));assert.equal(full.loadout.trail,undefined);
assert.equal(full.award({place:7,win:false,fieldSize:7}).xp,100,'squad placement rewards must not all receive top bonus');
console.log('100 tiers, 100 shop items, six cosmetic categories, persisted loadouts and mode rewards passed.');

const expandedProfile=createProfile();
assert.ok(expandedProfile.award({place:60,win:false,fieldSize:60,kills:0,matchId:'expanded-last'}).xp>0);
assert.ok(expandedProfile.award({place:1,win:true,fieldSize:60,kills:59,matchId:'expanded-first'}).xp>0);
assert.equal(expandedProfile.award({place:61,win:false,fieldSize:61,kills:0,matchId:'invalid-expanded'}).xp,0);
console.log('Expanded field placement and reward validation passed.');
