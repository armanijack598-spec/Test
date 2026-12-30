import assert from 'node:assert/strict';
import {createLobbyUI} from '../js/systems/lobby.js';
import {createProfile} from '../js/systems/profile.js';
import {MODES} from '../js/systems/modes.js';
class Node {
  constructor(){this.children=[];this.handlers={};this.style={setProperty(){}};this.attrs={};this.classList={toggle(){}};this.hidden=false;this.width=160;this.height=160;}
  appendChild(n){this.children.push(n);return n;}
  append(...ns){this.children.push(...ns);}
  replaceChildren(...ns){this.children=ns;}
  addEventListener(k,cb){this.handlers[k]=cb;}
  setAttribute(k,v){this.attrs[k]=v;}
  click(){if(!this.disabled)this.handlers.click?.();}
  getContext(){return new Proxy({}, {get:()=>()=>{}});}
}
const nodes=new Map();
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);},createElement(){return new Node();}};
const $=id=>document.getElementById(id);
const profile=createProfile();
const lobby=createLobbyUI({profile});
lobby.show();
assert.equal($('lobby-play').hidden,false);
assert.equal($('deployment').children.slice(1).flatMap(g=>g.children).length,36,'all 36 landmarks selectable');
assert.equal($('deployment').children.length,7,'six region groups and random deployment');
assert.equal($('lobby-locker').hidden,true);
assert.equal($('lobby-tab-play').attrs['aria-controls'],'lobby-play');
assert.equal($('lobby-tab-play').tabIndex,0);
$('lobby-change-mode').click();
assert.equal($('lobby-modes').hidden,false);
assert.equal($('lobby-play').hidden,true);
assert.equal($('lobby-mode-grid').children.length,Object.keys(MODES).length);
for (const [i,[id,mode]] of Object.entries(Object.entries(MODES))) {
  $('lobby-mode-grid').children[+i].click();
  assert.equal($('game-mode').value,id);
  assert.equal($('mode-label').textContent,mode.name);
  assert.equal($('mode-desc').textContent,mode.description);
  assert.equal($('lobby-play').hidden,false);
  $('lobby-change-mode').click();
  assert.equal($('lobby-mode-grid').children[+i].attrs['aria-pressed'],'true');
}
$('lobby-mode-back').click();
$('deployment').value='grove';$('deployment').handlers.change();
assert.equal($('lobby-island').attrs['aria-label'],'Island map: Copper Grove selected');
$('deployment').value='random';$('deployment').handlers.change();
assert.equal($('lobby-island').attrs['aria-label'],'Island map: random landing');
$('lobby-tab-settings').click();
assert.equal($('lobby-settings').hidden,false);
$('practice-mode').checked=true;$('practice-mode').handlers.change();
$('lobby-tab-play').click();
assert.equal($('lobby-practice-status').hidden,false);
$('practice-mode').checked=false;$('practice-mode').handlers.change();
assert.equal($('lobby-practice-status').hidden,true);
$('lobby-view-pass').click();assert.equal($('lobby-pass').hidden,false);
$('lobby-tab-play').click();
$('lobby-edit-outfit').click();assert.equal($('lobby-locker').hidden,false);
$('lobby-tab-play').handlers.keydown({key:'ArrowRight',preventDefault(){}});
assert.equal($('lobby-modes').hidden,false);
$('lobby-tab-play').click();
$('lobby-tab-locker').click();
assert.equal($('lobby-locker').hidden,false);
assert.equal($('lobby-play').hidden,true);
assert.equal($('lobby-tab-locker').attrs['aria-selected'],'true');
$('lobby-locker-grid').children[1].children.at(-1).click();
assert.equal(profile.equipped.id,'moss');
assert.equal($('lobby-name').textContent,'Moss');
$('lobby-tab-shop').click();
assert.equal($('lobby-shop-grid').children[0].children.at(-1).disabled,true);
profile.award({place:1,win:true});profile.award({place:1,win:true});
lobby.render();
$('lobby-shop-grid').children[0].children.at(-1).click();
assert.equal(profile.data.tokens,0);
assert.ok(profile.data.owned.includes('copper'));
$('lobby-shop-grid').children[0].children.at(-1).click();
assert.equal(profile.equipped.id,'copper');
$('lobby-tab-pass').click();
assert.equal($('lobby-pass').hidden,false);
assert.equal($('lobby-tier-grid').children.length,100);
assert.equal($('lobby-level').textContent,'Tier 2');
const tiers=$('lobby-tier-grid').children;
assert.equal(tiers[0].className,'pass-step ready');
assert.equal(tiers[2].className,'pass-step locked');
assert.equal(tiers[2].children.at(-1).children.at(-1).disabled,true);
tiers[0].children.at(-1).children.at(-1).click();
assert.ok(profile.data.owned.includes('cobalt'));
assert.equal($('lobby-tier-grid').children[0].className,'pass-step claimed');
$('pass-claim-all').click();
assert.ok(profile.data.owned.includes('dune'));assert.equal($('pass-claim-all').disabled,true);
$('lobby-tab-stats').click();
assert.equal($('stats-wins').textContent,2);
assert.equal($('stats-matches').textContent,2);
$('auto-weapon-pickup').checked=true;$('auto-weapon-pickup').handlers.change();assert.equal(profile.data.settings.autoPickupWeapons,true);
assert.equal($('career-history').children.length,2);
lobby.hide();assert.equal($('lobby-shell').hidden,true);
lobby.show();assert.equal($('lobby-play').hidden,false);
console.log('Lobby navigation, all seven mode selections, island preview, settings, cosmetic equip, reward track, shop redemption, career, and return-to-play passed.');
