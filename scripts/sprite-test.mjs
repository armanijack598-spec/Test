import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { GUNS } from '../js/config.js';
import { SUPPLY_INFO,itemSprite } from '../js/systems/inventory.js';
import { SPRITE_IDS, WEAPON_WIDTHS, TERRAIN_SPRITES, spritePath } from '../js/systems/sprites.js';
const names=new Set(SPRITE_IDS),hashes=new Set();
for(const key of Object.keys(GUNS)){
  const model=itemSprite({k:key});
  assert(names.has(model),key+' must resolve to an actual registered sprite');
  assert(WEAPON_WIDTHS[model]>0,key+' must have a render size');
}
for(const type of Object.keys(SUPPLY_INFO))assert(names.has(itemSprite({type})),type+' sprite registered');
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
for(const id of names){
  const b=readFileSync(new URL('../assets/sprites/'+id+'.png',import.meta.url));
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const hash=createHash('sha256').update(b).digest('hex');assert(!hashes.has(hash),'distinct sprite file: '+id);hashes.add(hash);
  assert(spritePath(id).endsWith(id+'.png?v=art2'));
  if(TERRAIN_SPRITES.includes(id))continue;
  const width=b.readUInt32BE(16),height=b.readUInt32BE(20);
  assert.equal(width,192,id+' width');assert.equal(height,192,id+' height');assert.equal(b[24],8);assert.equal(b[25],6,id+' RGBA');
  let pos=8,parts=[];
  while(pos<b.length){const n=b.readUInt32BE(pos),tag=b.toString('ascii',pos+4,pos+8);if(tag==='IDAT')parts.push(b.subarray(pos+8,pos+8+n));pos+=n+12;}
  const data=inflateSync(Buffer.concat(parts));let prior=Buffer.alloc(width*4),opaque=0,transparent=0,lit=0;
  for(let y=0,idx=0;y<height;y++){
    const f=data[idx++],row=Buffer.alloc(width*4);
    for(let x=0;x<row.length;x++){const a=x>=4?row[x-4]:0,bb=prior[x],c=x>=4?prior[x-4]:0;
      row[x]=(data[idx++]+(f===1?a:f===2?bb:f===3?Math.floor((a+bb)/2):f===4?paeth(a,bb,c):0))&255;
    }
    for(let x=0;x<width;x++){const i=x*4,alpha=row[i+3];if(alpha>128){opaque++;if(row[i]+row[i+1]+row[i+2]>80)lit++;}if(alpha===0)transparent++;
      if(x<2||x>=width-2||y<2||y>=height-2)assert.equal(alpha,0,id+' transparent margin');
    }
    prior=row;
  }
  assert(opaque>100&&transparent>100&&lit>opaque*.2,id+' must contain colored artwork and transparent space');
}
console.log('Sprite manifest verified: '+names.size+' unique files, all item mappings, sprite sizes, transparent margins and nonempty artwork.');
