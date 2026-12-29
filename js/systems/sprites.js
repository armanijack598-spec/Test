// One manifest is shared by the world renderer and the inventory.
import { GUNS } from '../config.js';
export const WEAPON_WIDTHS=Object.freeze({
  burst:41,dmr:43,double_barrel:38,heavy_pistol:36,minigun:43,crossbow:40,
  solar_cannon:41,frostbite:42,void_reaper:40,thunderstrike:44,dragon_breath:40,
  pistol:34,revolver:36,smg:38,rifle:41,shotgun:42,auto:40,
  lmg:42,sniper:44,rocket:41,pulse:38,arc:40,arc_exotic:40
});
export const PROP_SPRITES=Object.freeze(['commonChest','rareChest','crate','rock','bush','tree','explorer']);
export const SUPPLY_SPRITES=Object.freeze(['med','armor','grenade','bandage','shield_small','shield_large','repair','adrenaline','ammo_box']);
export const TERRAIN_SPRITES=Object.freeze(['terrain','wood_floor','stone_floor']);
export const SPRITE_IDS=Object.freeze([...Object.keys(WEAPON_WIDTHS),...SUPPLY_SPRITES,...PROP_SPRITES,...TERRAIN_SPRITES]);
export const weaponSprite=k=>GUNS[k]?.model||k;
// Original artwork is preserved byte-for-byte; the selected illustrated assets coexist.
export const ILLUSTRATED_SPRITES=Object.freeze(['bandage','shield_small','shield_large','repair','frostbite','tree','rock','explorer',...TERRAIN_SPRITES]);
export const CLASSIC_SPRITES=Object.freeze(SPRITE_IDS.filter(id=>!ILLUSTRATED_SPRITES.includes(id)));
export const spritePath=id=>'./assets/sprites/'+id+'.png?v=hybrid1';
