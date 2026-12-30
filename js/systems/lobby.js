import {W,GUNS,EXOTIC_EVENTS} from '../config.js';
import { COSMETICS,TIERS,COSMETIC_KINDS } from './profile.js';
import {DISTRICTS,buildPOILayout,traceDistrict} from './pois.js';
import {drawBack,drawTrail} from "./cosmetic-art.js";
import {MODES,modeFor} from "./modes.js";
import {COAST} from './island.js';
import {paintTerrain,paintStreams} from './terrain.js';
export function createLobbyUI({profile}){
  const $=id=>document.getElementById(id),shell=$('lobby-shell');
  if(!shell)return {show(){},render(){},hide(){}};
  const panels=['play','modes','locker','pass','shop','stats','settings'];
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  function preview(){
    const cv=$('lobby-avatar'),g=cv?.getContext('2d');if(!g)return;
    const c=profile.equipped.color;
    g.clearRect(0,0,cv.width,cv.height);g.save();g.translate(cv.width/2,cv.height/2);g.scale(cv.width/70,cv.height/70);g.rotate(-.36);
    function circle(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
    function rect(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,2);g.fill();}
    drawTrail(g,profile.loadout.trail,0,0,0,.4);drawBack(g,profile.loadout.back,16);circle(2,4,18,'#071d2088');rect(-12,-12,11,6,'#24303a');rect(-12,6,11,6,'#24303a');circle(0,0,16,c);
    g.strokeStyle='#fff9df';g.lineWidth=1.8;g.stroke();circle(-4,0,12,'#182831');circle(-5,0,10,'#324152');circle(-7,-2,6.7,'#536478');
    rect(-3,-6,5,12,'#192637');rect(-2,-5,2,8,'#7ceafa');circle(16,6,5,'#192736');circle(16,6,3.5,'#d99a69');circle(10,-6,5,'#192736');circle(10,-6,3.5,'#d99a69');
    g.restore();
  }
  function sampleFor(c,pass=false){
    const sample=el('div',undefined,'cosmetic-swatch'+(pass?' pass-swatch':''));
    sample.style.setProperty('--skin',c.color);
    const icon=el('div',undefined,c.kind==='outfit'?'cosmetic-helmet':'cosmetic-symbol cosmetic-'+c.kind+' variant-'+c.variant);
    if(c.kind!=='outfit')icon.textContent={back:['◆','✦','▣','◉','♜'],trail:['✧','➶','❋','≋','◇'],wrap:['▰','▥','▧','▱','▨'],burst:['✴','✺','✦','◎','★'],banner:['⚑','▣','◈','⛨','⚐']}[c.kind][c.variant];
    sample.appendChild(icon);return sample;
  }
  function card(c,mode){
    const p=profile.data,owned=p.owned.includes(c.id),on=profile.isEquipped(c.id);
    const item=el('article',undefined,'cosmetic-card');
    item.appendChild(sampleFor(c));
    item.append(el('strong',c.name),el('span',COSMETIC_KINDS[c.kind],'cosmetic-info'));item.appendChild(el('span',on?'Equipped':owned?'Unlocked':c.source==='pass'?'Reward track tier '+c.tier:c.source==='shop'?c.cost+' tokens':'Starter','cosmetic-info'));
    const b=el('button',on?(c.kind==='outfit'?'Equipped':'Remove'):owned?'Equip':mode==='shop'?'Unlock':'Locked');b.type='button';
    b.disabled=(on&&c.kind==='outfit')||(!owned&&(mode!=='shop'||p.tokens<c.cost));
    b.addEventListener('click',()=>{if(on&&c.kind!=='outfit')profile.unequip(c.id);else if(owned)profile.equip(c.id);else if(mode==='shop')profile.redeem(c.id);render();});
    item.appendChild(b);return item;
  }
  // The briefing map is drawn from the same coastline and landmark data as the match.
  let previewLayout,previewBuildings=[];
  function islandPreview(selected){
    const cv=$('lobby-island'),g=cv?.getContext('2d');if(!g)return;
    const w=cv.width,h=cv.height,size=h*.94,x=(w-size)/2,y=(h-size)/2;
    g.clearRect(0,0,w,h);g.fillStyle='#102e4a';g.fillRect(0,0,w,h);
    g.strokeStyle='#81c5df22';g.lineWidth=1;
    for(let i=0;i<w;i+=28){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();}
    for(let i=0;i<h;i+=28){g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}
    const coast=()=>{g.beginPath();for(let i=0;i<COAST.length;i+=3){const p=COAST[i],px=x+p.x*size,py=y+p.y*size;i?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();};
    coast();g.fillStyle='#afc28d';g.fill();g.strokeStyle='#ead7a7';g.lineWidth=4;g.stroke();
    g.save();coast();g.clip();
    paintTerrain(g,x,y,size);
    previewLayout??=buildPOILayout({W,buildings:previewBuildings,bushes:[],addWall(){}});
    const k=size/W;
    const colors={ridge:'#a69b7b',woodland:'#46714b',grassbank:'#94b077',snowfield:'#e1e9df',dunes:'#d7b06d'};
    for(const n of previewLayout.natural){g.fillStyle=colors[n.kind];g.beginPath();g.ellipse(x+n.x*k,y+n.y*k,n.rx*k,n.ry*k,n.angle,0,Math.PI*2);g.fill();}
    for(const d of previewLayout.sites){traceDistrict(g,d,x,y,k);g.fillStyle=d.ground;g.fill();}
    paintStreams(g,x,y,size);
    g.lineCap='round';g.lineJoin='round';
    for(const route of previewLayout.roadRoutes){g.strokeStyle=route.major?'#a49d87':'#c9b282';g.lineWidth=Math.max(.7,route.width*k);g.beginPath();route.points.forEach((p,i)=>i?g.lineTo(x+p.x*k,y+p.y*k):g.moveTo(x+p.x*k,y+p.y*k));g.stroke();}
    g.fillStyle='#354c48';
    for(const b of previewBuildings)g.fillRect(x+b.x*k,y+b.y*k,Math.max(.8,b.w*k),Math.max(.8,b.h*k));
    g.restore();
    if(selected){
      const site=previewLayout.sites.find(d=>d.id===selected.id);
      if(site){traceDistrict(g,site,x,y,k,1.03);g.strokeStyle='#fff5bd';g.lineWidth=2;g.stroke();}
    }
    cv.setAttribute('aria-label',selected?'Island map: '+selected.name+' selected':'Island map: random landing');
  }
  const modeTheme={solo:['#59d3b4','Classic'],duo:['#73b8fc','Teams'],trio:['#c7a2fc','Teams'],squads:['#e8c66c','Teams'],steady:['#a5c7ff','Storm'],juggernaut:['#ff9a76','Special'],blitz:['#f4d665','Fast-paced']};
  function renderModes(){
    const chosen=$('game-mode')?.value||'solo',grid=$('lobby-mode-grid');if(!grid)return;
    grid.replaceChildren(...Object.entries(MODES).map(([id,m])=>{
      const b=el('button',undefined,'mode-card mode-'+id);b.type='button';
      b.style.setProperty('--mode-color',modeTheme[id][0]);b.setAttribute('aria-pressed',String(id===chosen));
      const art=el('span',undefined,'mode-art');art.setAttribute('aria-hidden','true');
      const squad=el('span',undefined,'mode-squad');
      for(let i=0;i<m.size;i++)squad.appendChild(el('span',undefined,'mode-person'));
      art.appendChild(squad);
      const info=el('span',undefined,'mode-card-info');info.append(el('span',modeTheme[id][1],'mode-category'),el('strong',m.name),el('span',m.description,'mode-card-desc'),el('span',id===chosen?'Selected':'Select mode','mode-card-action'));
      b.append(art,info);
      b.addEventListener('click',()=>{$('game-mode').value=id;select('play');$('go')?.focus?.();});
      return b;
    }));
  }
  function landingInfo(){
    const mode=modeFor($('game-mode')?.value);if($('mode-desc'))$('mode-desc').textContent=mode.description;if($('mode-label'))$('mode-label').textContent=mode.name;
    const d=DISTRICTS.find(d=>d.id===$('deployment')?.value),target=$('deployment-desc');
    if(target)target.textContent=d?d.desc+' · '+d.chests+' standard chests':'Land anywhere on the island.';
    islandPreview(d);
    if($('lobby-practice-status'))$('lobby-practice-status').hidden=!$('practice-mode')?.checked;
    const brief=$('deployment-vault'),events=EXOTIC_EVENTS.filter(v=>v.poi===d?.id);
    if(brief){brief.hidden=!events.length;brief.replaceChildren();for(const v of events){brief.append(el('strong',GUNS[v.weapon].n+' · '+v.title),el('span',v.kind==='boss'?'Roaming guardian · defeat it to claim the exotic':'Armored road convoy · defeat both escorts, then cargo carrier'));}if(events.length)brief.append(el('span','Events rotate each match. Convoys travel along roads.'));}

  }
  const deployment=$('deployment');
  if(deployment){
    const selected=deployment.value||'random';
    const random=el('option','Random deployment');random.value='random';deployment.replaceChildren(random);
    for(const region of new Set(DISTRICTS.map(d=>d.region))){
      const group=el('optgroup');group.label=region;
      for(const d of DISTRICTS.filter(d=>d.region===region)){const option=el('option',d.name);option.value=d.id;group.appendChild(option);}
      deployment.appendChild(group);
    }
    deployment.value=DISTRICTS.some(d=>d.id===selected)?selected:'random';
  }
  $('deployment')?.addEventListener('change',landingInfo);$('game-mode')?.addEventListener('change',()=>{landingInfo();renderModes();});
  $('practice-mode')?.addEventListener('change',landingInfo);
  for(const [id,page] of Object.entries({'lobby-change-mode':'modes','lobby-mode-back':'play','lobby-edit-outfit':'locker','lobby-view-pass':'pass'}))$(id)?.addEventListener('click',()=>{select(page);$('lobby-tab-'+page)?.focus?.();});
  const pickup=$('auto-weapon-pickup');if(pickup){pickup.checked=profile.data.settings.autoPickupWeapons;pickup.addEventListener('change',()=>profile.setSetting('autoPickupWeapons',pickup.checked));}
  $('locker-kind')?.addEventListener('change',()=>render());$('shop-kind')?.addEventListener('change',()=>render());
  $('locker-filter')?.addEventListener('change',()=>render());
  $('shop-filter')?.addEventListener('change',()=>render());
  $('pass-claim-all')?.addEventListener('click',()=>{profile.claimAll();render();});
  $('pass-prev')?.addEventListener('click',()=>$('lobby-tier-grid').scrollBy?.({left:-500,behavior:'smooth'}));
  $('pass-forward')?.addEventListener('click',()=>$('lobby-tier-grid').scrollBy?.({left:500,behavior:'smooth'}));
  $('pass-current')?.addEventListener('click',()=>{
    const p=profile.data,t=TIERS.find(t=>p.xp>=t.xp&&!p.passClaims.includes(t.level))||TIERS.find(t=>p.xp<t.xp)||TIERS.at(-1);
    $('lobby-tier-grid').children[t.level-1]?.scrollIntoView?.({behavior:'smooth',block:'nearest',inline:'center'});
  });
  function render(){
    landingInfo();renderModes();
    const p=profile.data,tier=TIERS.filter(t=>p.xp>=t.xp).length,next=TIERS[tier];
    $('lobby-tokens').textContent=p.tokens;$('lobby-level').textContent='Tier '+tier;$('lobby-xp').textContent=p.xp+' XP';
    $('lobby-name').textContent=profile.equipped.name;if($('lobby-equipped-extras'))$('lobby-equipped-extras').textContent=Object.values(profile.loadout).map(c=>c.name).join(' · ')||'No accessories equipped';$('lobby-wins').textContent=p.wins;$('lobby-matches').textContent=p.matches;
    $('lobby-next').textContent=next?(next.xp-p.xp)+' XP to next reward':'Reward track completed';
    const start=tier?TIERS[tier-1].xp:0;const goal=next?.xp??start;
    $('lobby-progress').value=next?Math.min(100,(p.xp-start)/(goal-start)*100):100;
    const filter=$('locker-filter')?.value||'all',shopFilter=$('shop-filter')?.value||'all';
    const lockerKind=$('locker-kind')?.value||'all',shopKind=$('shop-kind')?.value||'all';
    const locker=COSMETICS.filter(c=>(lockerKind==='all'||c.kind===lockerKind)&&(filter==='all'||(filter==='owned'?p.owned.includes(c.id):c.source===filter)));
    const shop=COSMETICS.filter(c=>c.source==='shop'&&(shopKind==='all'||c.kind===shopKind)&&(shopFilter==='all'||(!p.owned.includes(c.id)&&(shopFilter!=='affordable'||p.tokens>=c.cost))));
    $('lobby-locker-grid').replaceChildren(...locker.map(c=>card(c,'locker')));
    $('lobby-shop-grid').replaceChildren(...(shop.length?shop.map(c=>card(c,'shop')):[el('p','No cosmetics match this filter.')]));
    $('locker-collection').textContent=p.owned.length+' / '+COSMETICS.length+' collected';
    $('shop-collection').textContent=p.tokens+' tokens available · '+COSMETICS.filter(c=>c.source==='shop'&&p.owned.includes(c.id)).length+' owned';
    const claimable=TIERS.filter(t=>p.xp>=t.xp&&!p.passClaims.includes(t.level));
    $('pass-progress-label').textContent=p.passClaims.length+' / '+TIERS.length+' claimed · Tier '+tier;
    $('pass-next').textContent=next?'Next tier: '+(next.xp-p.xp)+' XP remaining':'All tiers reached';
    $('pass-progress').max=TIERS.at(-1).xp;$('pass-progress').value=Math.min(p.xp,TIERS.at(-1).xp);
    $('pass-claimable').textContent=claimable.length?claimable.length+' reward'+(claimable.length===1?'':'s')+' ready to claim':'0 rewards ready';
    $('pass-claim-all').disabled=!claimable.length;
    $('lobby-tab-pass').textContent=claimable.length?'Battle Pass ('+claimable.length+')':'Battle Pass';
    const upcoming=claimable[0]||next;
    $('lobby-next-reward').replaceChildren(...(upcoming?[el('strong',COSMETICS.find(c=>c.id===upcoming.cosmetic).name),el('span',claimable.length?claimable.length+' Battle Pass rewards ready':'Next Battle Pass reward')]:[el('strong','Track complete')]));
    const tiers=TIERS.map(t=>{
      const c=COSMETICS.find(c=>c.id===t.cosmetic),earned=p.xp>=t.xp,claimed=p.passClaims.includes(t.level),status=claimed?'claimed':earned?'ready':'locked';
      const a=el('article',undefined,'pass-step '+status);a.setAttribute('data-tier',String(t.level));
      const head=el('div',undefined,'pass-node');head.append(el('span',claimed?'✓':String(t.level),'pass-number'),el('span','Tier '+t.level,'tier-label'));a.appendChild(head);
      const box=el('div',undefined,'tier-card');
      box.appendChild(el('span',claimed?'Claimed':earned?'Ready to claim':'Locked','pass-state'));
      box.appendChild(sampleFor(c,true));
      box.append(el('strong',c.name),el('span',COSMETIC_KINDS[c.kind],'cosmetic-info'),el('span','+'+t.tokens+' tokens','pass-token'),el('span',t.xp.toLocaleString('en-US')+' XP','pass-xp'));
      const b=el('button',claimed?(profile.isEquipped(c.id)?(c.kind==='outfit'?'Equipped':'Remove'):'Equip'):earned?'Claim':(t.xp-p.xp)+' XP to go');
      b.disabled=(!earned)||(claimed&&profile.isEquipped(c.id)&&c.kind==='outfit');b.type='button';
      b.addEventListener('click',()=>{if(claimed){if(profile.isEquipped(c.id)&&c.kind!=='outfit')profile.unequip(c.id);else profile.equip(c.id);}else profile.claimTier(t.level);render();});
      box.appendChild(b);a.appendChild(box);return a;
    });
    const track=$('lobby-tier-grid'),scroll=track.scrollLeft;track.replaceChildren(...tiers);if(Number.isFinite(scroll))track.scrollLeft=scroll;
    for(const [id,value] of Object.entries({'stats-matches':p.matches,'stats-wins':p.wins,'stats-top10':p.top10,'stats-best':p.best?'#'+p.best:'—','stats-xp':p.xp,'stats-kills':p.eliminations,'stats-win-rate':p.matches?Math.round(p.wins/p.matches*100)+'%':'0%','stats-streak':p.bestStreak,'stats-time':Math.floor(p.seconds/60)+'m'}))$(id).textContent=value;
    const milestones=[['First deployment',p.matches,1],['Island veteran',p.matches,25],['Top contender',p.top10,10],['Last survivor',p.wins,1],['Champion',p.wins,10],['Collector',p.owned.length,15]];
    $('career-milestones').replaceChildren(...milestones.map(([name,count,goal])=>{const a=el('article',undefined,'milestone-card'),bar=el('progress');bar.max=goal;bar.value=Math.min(count,goal);a.append(el('strong',name),bar,el('span',Math.min(count,goal)+' / '+goal));return a;}));
    $('career-history').replaceChildren(...(p.history.length?p.history.map(r=>{const a=el('div',undefined,'history-row');a.append(el('strong','#'+r.place),el('span',r.kills+' KO'),el('span',Math.floor(r.seconds/60)+':'+String(r.seconds%60).padStart(2,'0')),el('span','+'+r.xp+' XP'),el('span','+'+r.tokens+' tokens'));return a;}):[el('p','Complete a match to begin your career history.')]));
    preview();
  }
  function select(name){
    if(!panels.includes(name))return;
    for(const k of panels){$('lobby-'+k).hidden=k!==name;const b=$('lobby-tab-'+k);b.setAttribute('aria-selected',String(k===name));b.setAttribute('aria-controls','lobby-'+k);b.tabIndex=k===name?0:-1;b.classList.toggle('active',k===name);}
    const overlay=$('card');if(overlay)overlay.scrollTop=0;
    render();
  }
  for(const k of panels){
    const tab=$('lobby-tab-'+k);tab.addEventListener('click',()=>select(k));
    tab.addEventListener('keydown',e=>{
      const i=panels.indexOf(k),next=e.key==='ArrowRight'?panels[(i+1)%panels.length]:e.key==='ArrowLeft'?panels[(i+panels.length-1)%panels.length]:e.key==='Home'?panels[0]:e.key==='End'?panels.at(-1):null;
      if(next){e.preventDefault();select(next);$('lobby-tab-'+next)?.focus?.();}
    });
  }
  return {show(){shell.hidden=false;select('play');},hide(){shell.hidden=true;},render,select};
}
