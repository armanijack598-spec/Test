import { spritePath } from './sprites.js';
import { GUNS } from '../config.js';
import { SLOT_COUNT, AMMO_LIMIT, SUPPLY_INFO, isGun, itemName, itemSprite, canUse } from './inventory.js';

export function createInventoryUI(ctx){
  const get=id=>document.getElementById(id);
  const root=get('inventory-panel'),toggle=get('inventory-toggle');
  if(!root||!toggle)return {open:false,show(){},close(){},toggle(){},update(){}};
  const slots=get('inventory-slots'),details=get('inventory-details'),reserve=get('inventory-ammo'),move=get('inventory-move'),equip=get('inventory-equip'),use=get('inventory-use'),drop=get('inventory-drop');
  let open=false,selected=0,moving=null,signature='',drag=-1;
  function imageFor(item){
    const img=document.createElement('img');img.src=spritePath(itemSprite(item));img.alt='';img.draggable=false;
    return img;
  }
  function pick(i){
    if(moving!==null){if(i!==moving)ctx.swap(moving,i);moving=null;selected=i;}
    else selected=i;
    update(true);
  }
  const cells=Array.from({length:SLOT_COUNT},(_,i)=>{
    const b=document.createElement('button');b.type='button';b.className='inv-slot';b.addEventListener('click',()=>pick(i));
    b.addEventListener('dragstart',ev=>{if(!ctx.P.slots[i]){ev.preventDefault();return;}drag=i;ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',String(i));});
    b.addEventListener('dragover',ev=>{if(drag>=0)ev.preventDefault();});
    b.addEventListener('drop',ev=>{ev.preventDefault();if(drag>=0){ctx.swap(drag,i);selected=i;drag=-1;moving=null;update(true);}});
    b.addEventListener('dragend',()=>{drag=-1;});slots.appendChild(b);return b;
  });
  function addText(parent,tag,text,className){
    const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;parent.appendChild(el);return el;
  }
  function update(force=false){
    toggle.hidden=ctx.state!=='play';
    if(!open)return;
    if(ctx.state!=='play'){close();return;}
    const p=ctx.P;const sig=JSON.stringify([p.slots,p.cur,p.ammoReserve,selected,moving,p.hp>=100,p.hp>=75,p.armor>=50,p.armor>=100,p.armor>0,!!p.heal,!!p.boost]);
    if(!force&&signature===sig)return;signature=sig;
    reserve.textContent=p.ammoReserve+' / '+AMMO_LIMIT;
    for(let i=0;i<SLOT_COUNT;i++){
      const item=p.slots[i],b=cells[i];b.replaceChildren();b.classList.toggle('selected',i===selected);b.classList.toggle('equipped',i===p.cur);b.classList.toggle('moving',i===moving);
      b.draggable=!!item;b.style.setProperty('--rarity',isGun(item)?GUNS[item.k].col:'#8cbcaf');
      b.setAttribute('aria-label','Slot '+(i+1)+': '+itemName(item));b.setAttribute('aria-pressed',String(i===selected));
      addText(b,'span',String(i+1),'inv-number');
      if(item){b.appendChild(imageFor(item));addText(b,'span',isGun(item)?String(item.ammo):'×'+item.count,'inv-count');}
      else addText(b,'span','—','inv-empty');
      if(i===p.cur)addText(b,'span','Equipped','inv-equipped');
    }
    const item=p.slots[selected];details.replaceChildren();
    if(item){
      const header=document.createElement('div');header.className='inv-detail-head';header.appendChild(imageFor(item));
      const name=document.createElement('div');addText(name,'h3',itemName(item));
      if(isGun(item))addText(name,'span',GUNS[item.k].rarity||'common','inv-rarity').style.color=GUNS[item.k].col;
      else addText(name,'span','Consumable · ×'+item.count,'inv-rarity');
      header.appendChild(name);details.appendChild(header);
      if(isGun(item)){
        const spec=GUNS[item.k],stats=document.createElement('dl');stats.className='inv-stats';
        for(const [label,value] of [['Damage',spec.dmg+(spec.pel>1?' × '+spec.pel:'')],['Loaded',item.ammo+' / '+spec.mag],['Fire interval',spec.rate.toFixed(2)+'s'],['Reload',spec.rel.toFixed(2)+'s'],['Critical chance',Math.round((spec.critChance??.08)*100)+'%']]){
          const cell=document.createElement('div');addText(cell,'dt',label);addText(cell,'dd',String(value));stats.appendChild(cell);
        }
        details.appendChild(stats);
        const abilities=[];
        if(spec.boom)abilities.push('Area burst: affects nearby contestants.');
        if(spec.slow)abilities.push('Frost effect: slows movement by 25% for '+spec.slow+' seconds.');
        if(spec.burst)abilities.push('Burst: releases '+spec.burst+' shots per activation.');
        if(abilities.length||spec.exotic){addText(details,'h4','Special ability');addText(details,'p',abilities.join(' ')||'No unique scripted ability beyond this exotic item’s stats.');}
      }else addText(details,'p',SUPPLY_INFO[item.type].desc);
    }else{addText(details,'h3','Empty slot '+(selected+1));addText(details,'p','Pick up an item or move one here.');}
    equip.disabled=!item||selected===p.cur;use.hidden=!item||isGun(item);use.disabled=!item||!canUse(p,item?.type);drop.disabled=!item;
    move.disabled=!item&&moving===null;move.textContent=moving===null?'Move to slot':'Cancel move';
    get('inventory-hint').textContent=moving===null?'Tap to inspect. Drag items or choose Move to slot.':'Choose another slot to swap or move.';
  }
  function show(index=ctx.P.cur){
    if(ctx.state!=='play')return;
    open=true;selected=index;moving=null;root.hidden=false;ctx.clearInput();update(true);
  }
  function close(){open=false;moving=null;root.hidden=true;ctx.clearInput();}
  toggle.addEventListener('click',()=>open?close():show());
  get('inventory-close').addEventListener('click',close);
  move.addEventListener('click',()=>{moving=moving===null?selected:null;update(true);});
  equip.addEventListener('click',()=>{ctx.select(selected);update(true);});
  use.addEventListener('click',()=>{ctx.use(selected);update(true);});
  drop.addEventListener('click',()=>{ctx.drop(selected);moving=null;update(true);});
  return {get open(){return open;},show,close,toggle:()=>open?close():show(),update};
}
