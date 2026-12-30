import assert from 'node:assert/strict';
import {createProfile,TIERS} from '../js/systems/profile.js';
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
