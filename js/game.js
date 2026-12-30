import {modeFor,allied,remainingTeams} from './systems/modes.js';
import {createProfile} from './systems/profile.js';
import {createEncounterSystem,chooseEncounters,objectiveItem} from './systems/encounters.js';
import {createLobbyUI} from './systems/lobby.js';
import { W, N, TAU, GUNS, RARITIES, BASE_GUNS, ODDS,AMMO_IDS,AMMO_TYPES,ammoTypeOf,ammoDrop,chestOpenSeconds } from "./config.js";
import { rnd, clamp, dist } from "./math.js";
import {islandContains,projectToIsland,islandSegmentClear} from "./systems/island.js";
import { createWorld } from "./systems/world.js";
import { createCanvasTools } from "./systems/canvas.js";
import { createLootTools, rollSupply } from "./systems/loot.js";
import { createBotSystem } from "./systems/bots.js";
import { createCombatSystem } from "./systems/combat.js";
import { createRenderer } from "./systems/render.js";
import { createInputSystem } from "./systems/input.js";
import { DISTRICTS, createMatchSystem } from "./systems/match.js";
import { createZoneSystem, ZONE_RADII } from "./systems/zone.js";
import { createSimulationSystem } from "./systems/simulation.js";
import { createPlayerSystem } from "./systems/player.js";
import { createInventorySystem, makeLoadout, selectSlot, useSlot, rearrange, dropSlot, dropAmmo } from "./systems/inventory.js";
import { createInventoryUI } from "./systems/inventory-ui.js";
import { bootGame } from "./systems/lifecycle.js";
import { createSpawnMenu } from "./systems/dev-menu.js";

export let W_,H_,dpr,P,ents,bushes,loot,shots,fx,feed,zone,state='menu',cam={x:W/2,y:W/2},scale=1,zoom=1,time=0;


const cv=document.getElementById('c'),g=cv.getContext('2d'),card=document.getElementById('card');

function resize(){dpr=Math.min(devicePixelRatio||1,2);W_=cv.clientWidth;H_=cv.clientHeight;cv.width=W_*dpr;cv.height=H_*dpr;scale=clamp(Math.min(W_,H_)/560,.62,1.2)}
addEventListener('resize',resize);resize();

const world=createWorld(W,{island:true});
let currentMode=modeFor("solo");
let walls=world.walls, buildings=[], spectator=null, mapLayout=null, mapOpen=false, waypoint=null;
const addWall=world.addWall, hitsWall=world.hitsWall, freeSpot=world.freeSpot;
function visibleToPlayer(e){return !P||P.bot||Math.abs(e.x-P.x)*zoom<=W_/2&&Math.abs(e.y-P.y)*zoom<=H_/2;}
const runtimeContext = {
  W, GUNS, rnd, clamp, dist,
  get ents(){return ents}, get P(){return P}, get zone(){return zone},
  get loot(){return loot}, get bushes(){return bushes}, get shots(){return shots},
  get fx(){return fx}, get feed(){return feed}, get time(){return time},
  hitsWall, lineClear:world.lineClear, dropPoint:(e,p)=>p.x>=16&&p.y>=16&&p.x<=W-16&&p.y<=W-16&&!hitsWall(p.x,p.y,12)&&world.lineClear(e,p)?p:e, move, visibleToPlayer, canOpenVault, encounterTarget:(e,c)=>encounters.next(e,c), onDamage:recordVaultCombat, end: (...args)=>end(...args)
};
const combat = createCombatSystem(runtimeContext);
const {HEAL,reload,fire,startHeal,swap,hurt,explode,impact}=combat;
const botContext=Object.create(runtimeContext);
Object.assign(botContext,{fire,reload,startHeal,landGoal:p=>projectToIsland(p.x,p.y,W,60),landRoute:(a,b)=>islandSegmentClear(a,b,W,18)});
const {hidden,sight,botThink,updateBot}=createBotSystem(botContext);
const renderContext={
  get g(){return g}, get dpr(){return dpr}, get W_(){return W_}, get H_(){return H_},
  get P(){return P}, get viewer(){return state==="spectate"?spectator:P.hp>0?P:ents.find(e=>e.hp>0&&allied(P,e))||P}, get mode(){return currentMode}, get cam(){return cam}, get scale(){return scale}, get zoom(){return zoom}, set zoom(v){zoom=v},
  get time(){return time}, get state(){return state}, get ents(){return ents}, get loot(){return loot}, get openingChest(){return openingChest}, vaultStatus, canOpenVault, encounterTarget:(e,c)=>encounters.next(e,c), get nextResupply(){return nextResupply},
  get shots(){return shots}, get fx(){return fx}, get feed(){return feed}, get zone(){return zone},
  get bushes(){return bushes}, get walls(){return walls}, get buildings(){return buildings}, get mapLayout(){return mapLayout}, get mapOpen(){return mapOpen}, get waypoint(){return waypoint}, setWaypoint, toggleMap, DISTRICTS, get lock(){return input.lock}, get sticks(){return input.sticks},
  get autoAim(){return input.autoAim}, get pressed(){return input.pressed}, get touchUI(){return input.touchUI},
  get hidden(){return hidden}, get dist(){return dist}, get TAU(){return TAU}, toggleAim:()=>input.toggleAim(),
  GUNS,ZR:ZONE_RADII,HEAL,W,TAU,dist,hidden,circ:null,rect:null,text:null,
  nearbyChest,nearGun,openChest,takeGun,startHeal,reload,swap,selectItem,useSelected,inventoryOpen:()=>inventoryUI.open
};
const {circ,rect,text}=createCanvasTools(g,TAU);
renderContext.circ=circ;renderContext.rect=rect;renderContext.text=text;
const {gun,pickGun,rarityPick,rarityGun}=createLootTools(GUNS,RARITIES,ODDS,rnd);
const RESUPPLY_TIMES=[35,105];
let chests=[],activeChest=null,openingChest=null,resupplyIndex=0,nextResupply=RESUPPLY_TIMES[0];
const encounters=createEncounterSystem({
  mode:()=>currentMode,time:()=>time,dist,
  inRange:(e,c)=>dist(e,c)<96&&world.lineClear(e,c),
  remove(v){for(const item of [v,...v.nodes]){const i=loot.indexOf(item);if(i>=0)loot.splice(i,1);}}
});
const interactionSeconds=(e,c)=>objectiveItem(c)?encounters.duration(e,c):chestOpenSeconds(c);
function objectiveFeedback(e,c,result){
 if(!result.core)return;
 if(e===P&&!result.reward){
   const label=result.reset?'Incorrect sequence · encounter reset':encounters.status(e,c).filter(r=>!r.done).at(-1)?.label||'Return to claim your exotic';
   feed.unshift({s:result.core.challenge.title+' · '+label,t:5});feed.length=Math.min(feed.length,4);
   fx.push({x:c.x,y:c.y,vx:0,vy:0,t:.6,col:result.reset?'#ff8b7a':result.core.challenge.color,shape:'ring'});
 }
}

function addChests(spots){openingChest=null;activeChest=null;resupplyIndex=0;nextResupply=RESUPPLY_TIMES[0];chests=[];for(const p of spots){const c={...p,type:'chest',rare:!!p.rare,opened:false};chests.push(c);loot.push(c)}}

function nearbyChest(e){if(e!==P)return null;let best=null,bd=96;for(const c of chests){if(c.opened||c.cancelled)continue;const d=dist(e,c);if(d<bd&&world.lineClear(e,c)){bd=d;best=c}}return best}
function openChest(c){if(!c||c.opened||openingChest||P.hp<=0||state!=='play'||!chests.includes(c)||dist(P,c)>=96||!world.lineClear(P,c)||!canOpenVault(P,c))return;openingChest={chest:c,t:0,duration:interactionSeconds(P,c),damageSerial:P.damageSerial||0};P.vaultChannel=objectiveItem(c);}
function finishChestOpen(c,e){
  if(!c||c.opened||e.hp<=0||!chests.includes(c)||!world.lineClear(e,c)||!canOpenVault(e,c))return;
  if(objectiveItem(c)){
    const result=encounters.complete(e,c);objectiveFeedback(e,c,result);
    if(!result.reward||!encounters.claim(result.core))return;
  }else{c.opened=true;const i=loot.indexOf(c);if(i>=0)loot.splice(i,1);}
  const drops=[];
  if(c.poi&&!c.vault&&!c.rare&&!c.resupply){e.poiChests??={};e.poiChests[c.poi]=(e.poiChests[c.poi]||0)+1;}
  if(c.vault){
    drops.push({type:'gun',gun:gun(c.challenge.weapon),rarity:'exotic'});
    feed.unshift({s:GUNS[c.challenge.weapon].n+' unlocked at '+c.challenge.name,t:5});feed.length=Math.min(feed.length,4);
  }else if(c.resupply){
    drops.push({type:'med',count:1},{type:'shield_large',count:1});
    // Reserve packs for three different families; no universal reserve.
    const i=Math.floor(rnd(0,AMMO_IDS.length));
    for(let n=0;n<3;n++){const id=AMMO_IDS[(i+n)%AMMO_IDS.length];drops.push(ammoDrop(id,AMMO_TYPES[id].max));}
  }else if(c.rare){
    drops.push({type:'gun',gun:gun(pickGun()+'_legendary'),rarity:'legendary'});
    drops.push({type:'gun',gun:gun(pickGun()+'_epic'),rarity:'epic'});
  }else{
    const r=rarityPick();drops.push({type:'gun',gun:gun(rarityGun(pickGun(),r)),rarity:r.id});
    if(Math.random()<.42){const r2=rarityPick();drops.push({type:'gun',gun:gun(rarityGun(pickGun(),r2)),rarity:r2.id});}
  }
  // Each chest contains a supply and ammunition; extra supplies appear frequently.
  if(!c.resupply){
    if(!c.vault){drops.push({type:rollSupply(),count:1});if(c.rare||Math.random()<.58)drops.push({type:rollSupply(),count:1});}
    const families=[...new Set(drops.filter(d=>d.type==='gun').map(d=>GUNS[d.gun.k].ammoType))];
    for(const id of families){const a=AMMO_TYPES[id];drops.push(ammoDrop(id,Math.round(rnd(a.min,a.max)*(c.rare||c.vault?1.5:1))));}
  }
  drops.forEach((drop,j)=>{
    const angle=j*TAU/drops.length;
    const candidate={x:clamp(c.x+Math.cos(angle)*42,35,W-35),y:clamp(c.y+Math.sin(angle)*42,35,W-35)};
    const p=(hitsWall(candidate.x,candidate.y,16)||!world.lineClear(c,candidate))?{x:c.x,y:c.y}:candidate;
    loot.push({...p,...drop,fromChest:true});
  });
}
function updateBotChest(e,dt){
  const c=e.goal?.chest;
  if(!c||c.opened||!canOpenVault(e,c)||e.urgent||e.target?.hp>0||dist(e,c)>64||!world.lineClear(e,c)||(!objectiveItem(c)&&openingChest?.chest===c)){
    e.chestProgress=null;e.vaultChannel=false;return;
  }
  if(e.chestProgress?.chest!==c)e.chestProgress={chest:c,t:0,duration:interactionSeconds(e,c),damageSerial:e.damageSerial||0};
  if(objectiveItem(c)&&(e.damageSerial||0)!==e.chestProgress.damageSerial){e.chestProgress=null;e.vaultChannel=false;return;}
  e.vaultChannel=objectiveItem(c);
  e.chestProgress.t+=dt;
  if(e.chestProgress.t>=e.chestProgress.duration){e.chestProgress=null;e.vaultChannel=false;finishChestOpen(c,e);}
}
function updateChestOpening(dt){
  if(!openingChest)return;
  const c=openingChest.chest;
  const cancel=()=>{openingChest=null;P.vaultChannel=false;};
  if(P.hp<=0||state!=='play'||dist(P,c)>(objectiveItem(c)?95:122)||!world.lineClear(P,c)||!canOpenVault(P,c)||(objectiveItem(c)&&(P.damageSerial||0)!==openingChest.damageSerial)){cancel();return;}
  openingChest.t+=dt;
  if(openingChest.t>=openingChest.duration){cancel();finishChestOpen(c,P);playCue('chest');}
}

// Each match activates six encounters, with all nine available in practice.
// A Juggernaut match can only place encounters inside its smaller starting zone.
function addVaults(){
  const chosen=chooseEncounters({random:()=>rnd(0,1),practice:practiceMode,boss:currentMode.boss,eligible:r=>{
    const d=mapLayout.sites.find(s=>s.id===r.poi);return d&&dist({x:d.cx,y:d.cy},zone)<zone.r-730;
  }});
  const cores=[];
  for(const challenge of chosen){
    const site=mapLayout.sites.find(d=>d.id===challenge.poi),placed=[];
    function position(angle,radius){
      for(let n=0;n<72;n++){
        const a=angle+(n%12)*TAU/12,r=radius+(Math.floor(n/12)%2?1:-1)*Math.floor(n/12)*30;
        const p={x:site.cx+Math.cos(a)*Math.max(0,r),y:site.cy+Math.sin(a)*Math.max(0,r)};
        if(dist(p,{x:site.cx,y:site.cy})>site.radius-45||hitsWall(p.x,p.y,35)||loot.some(l=>dist(p,l)<72)||placed.some(l=>dist(p,l)<120)||bushes.some(b=>dist(p,b)<b.r+30))continue;
        placed.push(p);return p;
      }
      for(let y=-600;y<=600;y+=45)for(let x=-600;x<=600;x+=45){
        const p={x:site.cx+x,y:site.cy+y};
        if(Math.hypot(x,y)>site.radius-45||hitsWall(p.x,p.y,35)||loot.some(l=>dist(p,l)<65)||placed.some(l=>dist(p,l)<120)||bushes.some(b=>dist(p,b)<b.r+30))continue;
        placed.push(p);return p;
      }
      return null;
    }
    const p=position(0,70);if(!p)continue;
    const nodes=challenge.nodes.map((label,i)=>{const q=position(i*TAU/challenge.nodes.length+.4,385);return q&&{...q,type:'encounter-node',encounterNode:true,poi:challenge.poi,nodeId:i,label,challenge,opened:false};});
    if(nodes.some(n=>!n))continue;
    const c={...p,type:'vault',vault:true,challenge,poi:challenge.poi,opened:false,rare:false,nodes};
    cores.push(c);loot.push(c,...nodes);chests.push(c,...nodes);
  }
  encounters.reset(cores);
}
function trackVaultProgress(dt){
  if(state!=='play'&&state!=='spectate')return;
  for(const e of ents){
    if(e.hp<=0)continue;
    for(const d of mapLayout.sites){
      const dx=e.x-d.cx,dy=e.y-d.cy;
      if(dx*dx+dy*dy>d.radius*d.radius)continue;
      e.poiTime??={};e.poiTime[d.id]=(e.poiTime[d.id]||0)+dt;break;
    }
  }
}
function recordVaultCombat(by,target,amount,eliminated){
  if(!by||by===target||amount<=0||!mapLayout)return;
  const site=mapLayout.sites.find(d=>Math.hypot(by.x-d.cx,by.y-d.cy)<=d.radius&&Math.hypot(target.x-d.cx,target.y-d.cy)<=d.radius);
  if(!site)return;
  by.poiDamage??={};by.poiDamage[site.id]=(by.poiDamage[site.id]||0)+amount;
  if(eliminated){by.poiKills??={};by.poiKills[site.id]=(by.poiKills[site.id]||0)+1;}
}
function vaultStatus(e,c){return objectiveItem(c)?encounters.status(e,c):[];}
function canOpenVault(e,c){return !objectiveItem(c)||encounters.available(c,e);}
// Scheduled shared resources appear inside the upcoming safe circle.
function updateResupply(){
  if(nextResupply==null||time<nextResupply)return;
  const safe=zone.to||zone,alive=ents.filter(e=>e.hp>0);
  for(let i=0;i<160;i++){
    const angle=rnd(0,TAU),d=Math.sqrt(rnd(0,1))*Math.max(0,safe.r-90);
    const p={x:safe.x+Math.cos(angle)*d,y:safe.y+Math.sin(angle)*d};
    if(p.x<90||p.y<90||p.x>W-90||p.y>W-90||dist(p,zone)>zone.r-65||hitsWall(p.x,p.y,65))continue;
    if(buildings.some(b=>p.x>b.x-65&&p.x<b.x+b.w+65&&p.y>b.y-65&&p.y<b.y+b.h+65))continue;
    if(bushes.some(b=>dist(p,b)<b.r+45)||loot.some(l=>dist(p,l)<100)||alive.some(e=>dist(p,e)<170))continue;
    // Prefer a contestable resource rather than an isolated corner of the map.
    // Fall back to any valid safe spot after the first 100 attempts.
    if(i<100&&!alive.some(e=>dist(p,e)<=650))continue;
    const c={...p,type:'chest',rare:false,resupply:true,opened:false};
    chests.push(c);loot.push(c);
    feed.unshift({s:'Resupply cache available on the map',t:6});feed.length=Math.min(feed.length,4);
    resupplyIndex++;nextResupply=RESUPPLY_TIMES[resupplyIndex]??null;
    return;
  }
  nextResupply=time+2;
}


let evaluationMode=false,practiceMode=false,matchId=null,matchSerial=0;
const ui = id => document.getElementById(id);
let storage;try{storage=globalThis.localStorage;}catch{}
const profile=createProfile(storage);
const lobbyUI=createLobbyUI({profile});
let audio=null;
function unlockAudio(){
  if(!ui('sound')?.checked)return;
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  try{
    audio ||= new Audio();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function playCue(kind){
  if(!ui('sound')?.checked||audio?.state!=='running')return;
  // Short interface feedback, not background music. No asset downloads.
  try{
    const cues={deploy:[330,510,.14],chest:[450,850,.18],zone:[180,120,.28],result:[430,230,.23]};
    const [from,to,duration]=cues[kind];
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.type='sine';osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.07,now+.012);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+duration+.02);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }catch{}
}
ui('go').addEventListener('click',unlockAudio);
ui('sound')?.addEventListener('change',unlockAudio);
function toggleMap(force){mapOpen=typeof force==='boolean'?force:!mapOpen;for(const k in input.keys)delete input.keys[k];for(const k in input.sticks)delete input.sticks[k];input.mouse.down=false;input.lock=null;}
function setWaypoint(p){if(!p){waypoint=null;return;}if(islandContains(p.x,p.y,W,16))waypoint={x:p.x,y:p.y};}
function newGame(deployment = ui('deployment')?.value || 'random',modeId=ui('game-mode')?.value||'solo'){currentMode=modeFor(modeId);evaluationMode=false;practiceMode=ui("practice-mode")?.checked===true;matchId=globalThis.crypto?.randomUUID?.()??(Date.now()+"-"+(++matchSerial));mapOpen=false;waypoint=null;match.start(deployment,profile.equipped.color,modeId,profile.loadout);addVaults();playCue('deploy');}
function showLobbyPanel(){
  card.classList?.add('lobby-active');if(ui('box'))ui('box').hidden=true;lobbyUI.show();
}
function showResultPanel(){
  card.classList?.remove('lobby-active');lobbyUI.hide();if(ui('box'))ui('box').hidden=false;
}
function showErrorPanel(){
  showResultPanel();if(ui('results'))ui('results').hidden=true;
  if(ui('replay'))ui('replay').textContent='Try again';
}
function showResults(){
  state='over'; card.style.display='flex';showResultPanel();
  if(ui('watch-controls'))ui('watch-controls').hidden=true;
  if(ui('spectate'))ui('spectate').hidden=ents.filter(e=>e.hp>0).length<2;
}
function cycleSpectator(direction=1){
  const alive=ents.filter(e=>e.hp>0);
  if(alive.length<2){showResults();return;}
  const i=alive.indexOf(spectator);
  spectator=alive[(i<0?0:(i+direction+alive.length)%alive.length)];
  if(ui('watch-name'))ui('watch-name').textContent=spectator.name+' · '+alive.length+' remaining';
}
function beginSpectate(){
  if(state!=='over'||P.hp>0||ents.filter(e=>e.hp>0).length<2)return;
  state='spectate'; spectator=null;card.style.display='none';
  if(ui('watch-controls'))ui('watch-controls').hidden=false;
  cycleSpectator();
}
ui('spectate')?.addEventListener('click',beginSpectate);
ui('watch-prev')?.addEventListener('click',()=>cycleSpectator(-1));
ui('watch-next')?.addEventListener('click',()=>cycleSpectator(1));
ui('watch-exit')?.addEventListener('click',showResults);
function showLobby(){
  spawnMenu.setEnabled?.(false);inventoryUI.close();state='menu'; card.style.display='flex';
  ui('go').textContent='Deploy';showLobbyPanel();
}
ui('lobby')?.addEventListener('click', showLobby);

const ZR=ZONE_RADII;
const {updateZone}=createZoneSystem({W,rnd, clearCenter:(p)=>islandContains(p.x,p.y,W,Math.min(360,Math.max(100,p.r||100)))&&!hitsWall(p.x,p.y,35), get zone(){return zone}});

export function move(e,dx,dy){
 const speed=(e.boost>0?1.2:1)*(e.chill > 0 ? .75 : 1);
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return true;
 // Limit a movement request to a normal simulation tick.
 const length=Math.hypot(dx,dy);if(length>12){dx*=12/length;dy*=12/length;}
 dx*=speed;dy*=speed;
 let hit=false;
 const nx=clamp(e.x+dx,e.r,W-e.r);if(!hitsWall(nx,e.y,e.r))e.x=nx;else hit=true;
 const ny=clamp(e.y+dy,e.r,W-e.r);if(!hitsWall(e.x,ny,e.r))e.y=ny;else hit=true;
 return hit;
}
function nearGun(e){return inventory.nearItem(e)}
function autoTake(e){return inventory.autoTake(e)}
function takeGun(e,l){return inventory.takeItem(e,l,true)}
function selectItem(e,index){if(e.slots[index])selectSlot(e,index);}
function useSelected(e){return !!(e&&e.hp>0&&state==='play'&&useSlot(e,e.cur));}
function toggleInventory(){inventoryUI.toggle();}
function end(win,place,draw=false){if(!evaluationMode)match.end(win,place,draw)}





const inputContext={
  cv, get state(){return state==="play"&&P.hp<=0?"spectate":state}, get P(){return P}, get time(){return time}, get W_(){return W_},
  getButtons:()=>renderer.buttons, startHeal,swap,reload,nearbyChest,openChest,nearGun,takeGun,selectSlot,useSelected,toggleInventory,inventoryOpen:()=>inventoryUI.open, mapOpen:()=>mapOpen,toggleMap, toggleSpawnMenu:()=>spawnMenu?.toggle()
};
const renderer=createRenderer(renderContext);
const draw=renderer.draw;
const input=createInputSystem(inputContext);
const inventory=createInventorySystem({get loot(){return loot},dist,lineClear:world.lineClear,autoPickupWeapons:()=>profile.data.settings.autoPickupWeapons});
const inventoryUI=createInventoryUI({
  get P(){return P},get state(){return state==="play"&&P.hp<=0?"spectate":state},
  select:(i)=>selectSlot(P,i),swap:(from,to)=>rearrange(P,from,to),
  use:(i)=>useSlot(P,i),drop:(i)=>dropSlot(P,i,loot),dropAmmo:id=>dropAmmo(P,id,loot),
  clearInput(){for(const k in input.keys)delete input.keys[k];for(const k in input.sticks)delete input.sticks[k];input.mouse.down=false;}
});
const spawnMenu=createSpawnMenu({
  wrap:document.getElementById("wrap"), allowed:()=>practiceMode, get state(){return state}, get P(){return P},
  GUNS, RARITIES, BASE_GUNS, gun,
  spawnGun(id){const p=spawnPoint();loot.push({...p,type:"gun",gun:gun(id),rarity:GUNS[id]?.rarity||"common",fromDevMenu:true});},
  spawnLoot(type){const p=spawnPoint(),id=ammoTypeOf({type});loot.push({...p,type,...(id?{amount:AMMO_TYPES[id].max}:{count:1}),fromDevMenu:true});},
  spawnChest(rare){const p=spawnPoint();const c={...p,type:"chest",rare,opened:false,fromDevMenu:true};chests.push(c);loot.push(c);},
  spawnBot(){const p=spawnPoint();const names=["Test Bot","Spawn Bot","Practice Bot"];ents.push({...p,r:16,hp:100,armor:0,...makeLoadout(gun("pistol")),cd:0,rel:0,heal:0,a:rnd(0,TAU),kills:0,bot:true,name:names[ents.length%names.length],col:"#62b6ff",think:0,strafe:1,goal:null,skill:.55,seen:0,stuck:0,side:1});},
  spawnCrate(){const p=spawnPoint();const s=54;addWall({x:p.x-s/2,y:p.y-s/2,w:s,h:s,crate:1});},
  spawnBush(){const p=spawnPoint();bushes.push({...p,r:42});}
});
function spawnPoint(){for(let i=0;i<60;i++){const a=rnd(0,TAU),d=rnd(72,112),p={x:clamp(P.x+Math.cos(a)*d,35,W-35),y:clamp(P.y+Math.sin(a)*d,35,W-35)};if(!hitsWall(p.x,p.y,45)&&world.lineClear(P,p)&&ents.every(e=>e.hp<=0||dist(e,p)>60))return p;}return world.freeSpotNear(P.x,P.y,180);}

const playerSystem=createPlayerSystem({
  GUNS,dist,hidden,sight,move,fire,cam,
  inventoryOpen:()=>inventoryUI.open||mapOpen,get P(){return P},get ents(){return ents},get zoom(){return zoom},get W_(){return W_},get H_(){return H_},input
});
const updatePlayer=playerSystem.updatePlayer;

const matchContext={
  W,rnd,dist,world,addWall,freeSpot,gun,pickGun,addChests,cam,card,
  get buildings(){return buildings},set buildings(v){buildings=v},get mapLayout(){return mapLayout},set mapLayout(v){mapLayout=v},
  onStart(){spawnMenu.setEnabled?.(practiceMode);inventoryUI.close();lobbyUI.hide();if(ui('box'))ui('box').hidden=true;spectator=null;if(ui("watch-controls"))ui("watch-controls").hidden=true;if(ui('setup'))ui('setup').hidden=false;if(ui('results'))ui('results').hidden=true;},
  onEnd({win,place,seconds,kills,draw}){
    spawnMenu.setEnabled?.(false);
    inventoryUI.close();mapOpen=false;
    showResultPanel();
    const reward=practiceMode||draw?{xp:0,tokens:0}:profile.award({win,place,seconds,kills,matchId,fieldSize:new Set(ents.map(e=>e.team??e)).size});
    if(ui('match-rewards'))ui('match-rewards').textContent=practiceMode?'Practice match · no progression':draw?'Draw · no progression':'+'+reward.xp+' XP · +'+reward.tokens+' tokens';
    if(ui('replay'))ui('replay').textContent='Play again';
    playCue('result');
    if(ui('spectate'))ui('spectate').hidden=win||ents.filter(e=>e.hp>0).length<2;
    if(ui('setup'))ui('setup').hidden=true;
    if(ui('results'))ui('results').hidden=false;
    if(ui('placement'))ui('placement').textContent='#'+place;
    if(ui('duration'))ui('duration').textContent=Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
    if(ui('eliminations'))ui('eliminations').textContent=kills;
  },
  get walls(){return walls}, get bushes(){return bushes}, set bushes(v){bushes=v},
  get loot(){return loot}, set loot(v){loot=v}, get shots(){return shots}, set shots(v){shots=v},
  get fx(){return fx}, set fx(v){fx=v}, get feed(){return feed}, set feed(v){feed=v}, get ents(){return ents}, set ents(v){ents=v},
  get P(){return P}, set P(v){P=v}, get zone(){return zone}, set zone(v){zone=v}, get time(){return time}, set time(v){time=v},
  get state(){return state}, set state(v){state=v}, input, title:document.getElementById('title'), msg:document.getElementById('msg'), go:document.getElementById('go')
};
const match=createMatchSystem(matchContext);
const simulation=createSimulationSystem({
  GUNS,rnd,dist,hitsWall,traceWall:world.traceWall,end,fire,updateZone,updateBot,updatePlayer,autoTake,nearbyChest,hurt,explode,impact,
  get time(){return time},set time(v){time=v},get ents(){return ents},get P(){return P},get state(){return state},
  get zone(){return zone},get loot(){return loot},get shots(){return shots},get fx(){return fx},get feed(){return feed},
  set activeChest(v){activeChest=v},updateChestOpening,updateBotChest
});
function update(dt){
  const wasShrinking=zone.shrinking;
  trackVaultProgress(dt);
  if(state==='play'||state==='spectate')encounters.tick(zone);
  simulation.update(dt);
  if(waypoint&&dist(P,waypoint)<45)waypoint=null;
  if(state==='play'||state==='spectate')updateResupply();
  inventoryUI.update();
  if(state==='play'&&!wasShrinking&&zone.shrinking)playCue('zone');
  if(state==='spectate'){
    if(remainingTeams(ents).size<2)showResults();
    else if(!spectator||spectator.hp<=0)cycleSpectator();
    else if(ui('watch-name')){const label=spectator.name+' · '+ents.filter(e=>e.hp>0).length+' remaining';if(ui('watch-name').textContent!==label)ui('watch-name').textContent=label;}
  }
}



bootGame({go:document.getElementById('go'),replay:ui('replay'),onMenu:showLobbyPanel,onError:showErrorPanel,title:document.getElementById('title'),msg:document.getElementById('msg'),newGame,draw,update,get state(){return state},set state(v){state=v},card});
if(typeof process!=='undefined'&&process.versions?.node)window.__lc={step:update,get s(){return{ents,state,zone,P,mode:currentMode,mapLayout,buildings,walls,bushes,loot,mapOpen,nextResupply,waypoint,resupply:{spawned:resupplyIndex,opened:chests.filter(c=>c.resupply&&c.opened).length},vaults:{spawned:chests.filter(c=>c.vault).length,opened:chests.filter(c=>c.vault&&c.opened).length}}},encounterTarget:(e,c)=>encounters.next(e,c),vaultStatus,interactionSeconds,canOpenVault,start:newGame,startEvaluation(modeId='solo'){newGame("random",modeId);evaluationMode=true;P.bot=true;},draw,toggleMap,get buttons(){return renderer.buttons},openChest,spawnMenu,inventoryUI,inventory,profile,useSelected:()=>useSelected(P),selectSlot:(i)=>selectSlot(P,i),rearrange:(i,j)=>rearrange(P,i,j),useSlot:(i)=>useSlot(P,i),reload:()=>reload(P),beginSpectate,cycleSpectator,showResults,get spectator(){return spectator}};


