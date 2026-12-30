import {GUNS,VAULT_CHALLENGES,vaultRequirements,chestOpenSeconds} from '../config.js';
import { COSMETICS,TIERS } from './profile.js';
import {DISTRICTS} from './pois.js';
export function createLobbyUI({profile}){
  const $=id=>document.getElementById(id),shell=$('lobby-shell');
  if(!shell)return {show(){},render(){},hide(){}};
  const panels=['play','locker','pass','shop','stats'];
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  function preview(){
    const cv=$('lobby-avatar'),g=cv?.getContext('2d');if(!g)return;
    const c=profile.equipped.color;
    g.clearRect(0,0,cv.width,cv.height);g.save();g.translate(cv.width/2,cv.height/2);g.scale(3.7,3.7);g.rotate(-.36);
    function circle(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
    function rect(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,2);g.fill();}
    circle(2,4,18,'#071d2088');rect(-12,-12,11,6,'#24303a');rect(-12,6,11,6,'#24303a');circle(0,0,16,c);
    g.strokeStyle='#fff9df';g.lineWidth=1.8;g.stroke();circle(-4,0,12,'#182831');circle(-5,0,10,'#324152');circle(-7,-2,6.7,'#536478');
    rect(-3,-6,5,12,'#192637');rect(-2,-5,2,8,'#7ceafa');circle(16,6,5,'#192736');circle(16,6,3.5,'#d99a69');circle(10,-6,5,'#192736');circle(10,-6,3.5,'#d99a69');
    g.restore();
  }
  function card(c,mode){
    const p=profile.data,owned=p.owned.includes(c.id),on=p.equipped===c.id;
    const item=el('article',undefined,'cosmetic-card');
    const sample=el('div',undefined,'cosmetic-swatch');sample.style.setProperty('--skin',c.color);const helmet=el('div',undefined,'cosmetic-helmet');sample.appendChild(helmet);item.appendChild(sample);
    item.appendChild(el('strong',c.name));item.appendChild(el('span',on?'Equipped':owned?'Unlocked':c.source==='pass'?'Reward track tier '+c.tier:c.source==='shop'?c.cost+' tokens':'Starter','cosmetic-info'));
    const b=el('button',on?'Equipped':owned?'Equip':mode==='shop'?'Unlock':'Locked');b.type='button';
    b.disabled=on||(!owned&&(mode!=='shop'||p.tokens<c.cost));
    b.addEventListener('click',()=>{if(owned)profile.equip(c.id);else if(mode==='shop')profile.redeem(c.id);render();});
    item.appendChild(b);return item;
  }
  function landingInfo(){
    const d=DISTRICTS.find(d=>d.id===$('deployment')?.value),target=$('deployment-desc');
    if(target)target.textContent=d?d.desc+' · '+d.chests+' standard chests':'Land anywhere on the island.';
    const brief=$('deployment-vault'),v=VAULT_CHALLENGES.find(v=>v.poi===d?.id);
    if(brief){brief.hidden=!v;brief.replaceChildren();if(v){brief.append(el('strong',GUNS[v.weapon].n+' vault'),el('span',vaultRequirements(v).map(r=>r.goal+r.suffix+' '+r.name.toLowerCase()).join(' · ')+' · '+chestOpenSeconds({vault:true})+'s uninterrupted unlock'));}}
  }
  $('deployment')?.addEventListener('change',landingInfo);
  const pickup=$('auto-weapon-pickup');if(pickup){pickup.checked=profile.data.settings.autoPickupWeapons;pickup.addEventListener('change',()=>profile.setSetting('autoPickupWeapons',pickup.checked));}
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
    landingInfo();
    const p=profile.data,tier=TIERS.filter(t=>p.xp>=t.xp).length,next=TIERS[tier];
    $('lobby-tokens').textContent=p.tokens;$('lobby-level').textContent='Tier '+tier;$('lobby-xp').textContent=p.xp+' XP';
    $('lobby-name').textContent=profile.equipped.name;$('lobby-wins').textContent=p.wins;$('lobby-matches').textContent=p.matches;
    $('lobby-next').textContent=next?(next.xp-p.xp)+' XP to next reward':'Reward track completed';
    const start=tier?TIERS[tier-1].xp:0;const goal=next?.xp??start;
    $('lobby-progress').value=next?Math.min(100,(p.xp-start)/(goal-start)*100):100;
    const filter=$('locker-filter')?.value||'all',shopFilter=$('shop-filter')?.value||'all';
    const locker=COSMETICS.filter(c=>filter==='all'||(filter==='owned'?p.owned.includes(c.id):c.source===filter));
    const shop=COSMETICS.filter(c=>c.source==='shop'&&(shopFilter==='all'||(!p.owned.includes(c.id)&&(shopFilter!=='affordable'||p.tokens>=c.cost))));
    $('lobby-locker-grid').replaceChildren(...locker.map(c=>card(c,'locker')));
    $('lobby-shop-grid').replaceChildren(...(shop.length?shop.map(c=>card(c,'shop')):[el('p','No outfits match this filter.')]));
    $('locker-collection').textContent=p.owned.length+' / '+COSMETICS.length+' collected';
    $('shop-collection').textContent=p.tokens+' tokens available · '+COSMETICS.filter(c=>c.source==='shop'&&p.owned.includes(c.id)).length+' owned';
    const claimable=TIERS.filter(t=>p.xp>=t.xp&&!p.passClaims.includes(t.level));
    $('pass-progress-label').textContent=p.passClaims.length+' / '+TIERS.length+' claimed · Tier '+tier;
    $('pass-next').textContent=next?'Next tier: '+(next.xp-p.xp)+' XP remaining':'All tiers reached';
    $('pass-progress').value=Math.min(p.xp,TIERS.at(-1).xp);
    $('pass-claimable').textContent=claimable.length?claimable.length+' reward'+(claimable.length===1?'':'s')+' ready to claim':'0 rewards ready';
    $('pass-claim-all').disabled=!claimable.length;
    $('lobby-tab-pass').textContent=claimable.length?'Battle Pass ('+claimable.length+')':'Battle Pass';
    const upcoming=claimable[0]||next;
    $('lobby-next-reward').replaceChildren(...(upcoming?[el('strong',COSMETICS.find(c=>c.id===upcoming.cosmetic).name),el('span',claimable.length?claimable.length+' Battle Pass rewards ready':'Next Battle Pass outfit')]:[el('strong','Track complete')]));
    const tiers=TIERS.map(t=>{
      const c=COSMETICS.find(c=>c.id===t.cosmetic),earned=p.xp>=t.xp,claimed=p.passClaims.includes(t.level),status=claimed?'claimed':earned?'ready':'locked';
      const a=el('article',undefined,'pass-step '+status);a.setAttribute('data-tier',String(t.level));
      const head=el('div',undefined,'pass-node');head.append(el('span',claimed?'✓':String(t.level),'pass-number'),el('span','Tier '+t.level,'tier-label'));a.appendChild(head);
      const box=el('div',undefined,'tier-card');
      box.appendChild(el('span',claimed?'Claimed':earned?'Ready to claim':'Locked','pass-state'));
      const sample=el('div',undefined,'cosmetic-swatch pass-swatch');sample.style.setProperty('--skin',c.color);sample.appendChild(el('div',undefined,'cosmetic-helmet'));box.appendChild(sample);
      box.append(el('strong',c.name),el('span','Outfit','cosmetic-info'),el('span','+'+t.tokens+' tokens','pass-token'),el('span',t.xp.toLocaleString('en-US')+' XP','pass-xp'));
      const b=el('button',claimed?(p.equipped===c.id?'Equipped':'Equip'):earned?'Claim':(t.xp-p.xp)+' XP to go');
      b.disabled=(!earned)||(claimed&&p.equipped===c.id);b.type='button';
      b.addEventListener('click',()=>{if(claimed)profile.equip(c.id);else profile.claimTier(t.level);render();});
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
    for(const k of panels){$('lobby-'+k).hidden=k!==name;const b=$('lobby-tab-'+k);b.setAttribute('aria-selected',String(k===name));b.classList.toggle('active',k===name);}
    render();
  }
  for(const k of panels)$('lobby-tab-'+k).addEventListener('click',()=>select(k));
  return {show(){shell.hidden=false;select('play');},hide(){shell.hidden=true;},render,select};
}
