import { SUPPLIES } from '../config.js';
export function createSpawnMenu(ctx) {
  if(!ctx.wrap||typeof document.createElement!=="function")return{toggle(){},close(){},items:[]};
  const trigger=document.createElement("button");
  trigger.id="spawn-toggle";trigger.type="button";trigger.textContent="DEV";trigger.setAttribute("aria-label","Open developer spawn menu");
  trigger.hidden=true;
  ctx.wrap.appendChild(trigger);
  const root=document.createElement("section");
  root.id="spawn-menu";
  root.setAttribute("aria-label","Developer spawn menu");
  root.innerHTML='<header><h2>Developer Spawn Menu</h2><button class="spawn-close" type="button">Close ✕</button></header><input class="spawn-search" type="search" placeholder="Search everything…" aria-label="Search spawn items"><nav class="spawn-tabs" aria-label="Spawn categories"></nav><div class="spawn-grid"></div><p class="spawn-hint">Spawned at a clear spot near your player. Press F2 to toggle; Esc to close.</p>';
  ctx.wrap.appendChild(root);
  const tabs=root.querySelector(".spawn-tabs"),grid=root.querySelector(".spawn-grid"),search=root.querySelector(".spawn-search");
  let category="All";
  const gunItems=Object.keys(ctx.GUNS).map(id=>({label:ctx.GUNS[id].n,id,category:"Weapons",run:()=>ctx.spawnGun(id)}));
  const items=[
    ...gunItems,
    ...Object.entries(SUPPLIES).map(([id,label])=>({label,category:"Loot",run:()=>ctx.spawnLoot(id)})),
    {label:"Regular Chest",category:"Chests",run:()=>ctx.spawnChest(false)},
    {label:"Rare / Special Chest",category:"Chests",run:()=>ctx.spawnChest(true)},
    {label:"Medkit",category:"Loot",run:()=>ctx.spawnLoot("med")},
    {label:"Armor",category:"Loot",run:()=>ctx.spawnLoot("armor")},
    {label:"Bot",category:"Characters",run:()=>ctx.spawnBot()},
    {label:"Crate / Cover",category:"World",run:()=>ctx.spawnCrate()},
    {label:"Bush",category:"World",run:()=>ctx.spawnBush()}
  ];
  const categories=["All","Weapons","Chests","Loot","Characters","World"];
  function render(){
    tabs.innerHTML="";
    for(const name of categories){const b=document.createElement("button");b.type="button";b.textContent=name;b.className=name===category?"active":"";b.addEventListener("click",()=>{category=name;render()});tabs.appendChild(b)}
    const q=search.value.trim().toLowerCase();
    grid.innerHTML="";
    const visible=items.filter(item=>(category==="All"||item.category===category)&&(!q||item.label.toLowerCase().includes(q)||item.id?.toLowerCase().includes(q)));
    for(const item of visible){const b=document.createElement("button");b.type="button";b.className="spawn-item";b.textContent=item.label;b.addEventListener("click",()=>{if(ctx.allowed?.()&&ctx.state==="play"&&ctx.P)item.run()});grid.appendChild(b)}
    if(!visible.length){const p=document.createElement("p");p.textContent="No matching items.";grid.appendChild(p)}
  }
  function close(){root.classList.remove("open")}
  function toggle(force){if(!ctx.allowed?.()||ctx.state!=="play")return;const open=typeof force==="boolean"?force:!root.classList.contains("open");root.classList.toggle("open",open);if(open){search.focus();render()}}
  root.querySelector(".spawn-close").addEventListener("click",close);
  trigger.addEventListener("click",()=>toggle());
  search.addEventListener("input",render);
  render();
  function setEnabled(enabled){trigger.hidden=!enabled;if(!enabled)close();}
  return {toggle,close,setEnabled,root,trigger,items};
}

