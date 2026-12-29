import assert from 'node:assert/strict';
import {createProfile,TIERS} from '../js/systems/profile.js';
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
const p=createProfile(storage);assert.equal(p.equipped.id,'ember');assert.equal(p.data.tokens,0);assert.equal(p.redeem('copper'),false);
assert.equal(p.equip('cobalt'),false,'locked cosmetic cannot equip');
p.award({place:1,win:true,seconds:120});assert.equal(p.data.xp,200);assert.equal(p.data.tokens,60);assert.ok(p.data.owned.includes(TIERS[0].cosmetic));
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
