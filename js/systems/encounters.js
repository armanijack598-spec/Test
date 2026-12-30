import {VAULT_CHALLENGES} from '../config.js';
// A contestant owns only their progress, never the shared reward. All
// interactions, including bot interactions, go through the same validation.
export const objectiveItem=c=>!!(c?.vault||c?.encounterNode);
export function chooseEncounters({random=Math.random,practice=false,boss=false,eligible=()=>true}={}){
 const pool=VAULT_CHALLENGES.filter(eligible);
 if(practice)return [...pool];
 const chosen=[];
 for(const [group,count] of [['standard',3],['dynamic',2],['hidden',1]]){
   const options=pool.filter(r=>r.group===group);
   for(let i=0;i<count&&options.length;i++){const index=Math.min(options.length-1,Math.max(0,Math.floor(random()*options.length)));chosen.push(options.splice(index,1)[0]);}
 }
 return boss?chosen.slice(0,3):chosen;
}
export function createEncounterSystem(ctx){
 let cores=[];
 const find=c=>c?.vault?c:cores.find(v=>v.challenge.poi===c?.poi);
 const state=(e,v)=>e.encounters?.[v.challenge.poi];
 const speed=()=>ctx.mode()?.blitz ? .55 : ctx.mode()?.steady ? .8 : 1;
 const windowFor=v=>v.challenge.window*speed()+15;
 const startTime=v=>(v.challenge.activeAt||0)*speed();
 const expired=(e,v)=>state(e,v)?.deadline!==undefined&&ctx.time()>state(e,v).deadline;
 const valid=v=>!!v&&!v.opened&&!v.cancelled&&ctx.time()>=startTime(v);
 const progress=(e,v)=>expired(e,v)?undefined:state(e,v);
 const stage=(e,v)=>v.challenge.steps[progress(e,v)?.index||0];
 const done=(e,v)=>!!v&&progress(e,v)?.index===v.challenge.steps.length;
 const targetId=c=>c.vault?-1:c.nodeId;
 const available=(c,e)=>{
   const v=find(c);if(!objectiveItem(c)||!valid(v)||c.cancelled||e.hp<=0)return false;
   const s=stage(e,v),p=progress(e,v),id=targetId(c);
   if(!s)return c===v&&done(e,v);
   return (s.targets.includes(id)&&!p?.completed?.includes(id))||(!c.vault&&v.challenge.resetOnWrong&&!s.targets.includes(id)&&id>=0&&s.targets[0]>=0);
 };
 function status(e,c){
   const v=find(c);if(!v)return[];
   const p=progress(e,v),s=stage(e,v),r=v.challenge;
   if(v.cancelled)return [{label:'Lost to storm',done:false}];
   if(v.opened)return [{label:'Reward claimed',done:true}];
   if(ctx.time()<startTime(v))return [{label:'Starts in '+Math.ceil(startTime(v)-ctx.time())+'s',done:false}];
   const result=[{label:'Stage '+Math.min((p?.index||0)+1,r.steps.length)+' / '+r.steps.length,done:done(e,v)}];
   if(s){result.push({label:s.label+(s.targets.length>1?' '+(p?.completed?.length||0)+'/'+s.targets.length:''),done:false});}
   else result.push({label:'Claim exotic reward',done:true});
   if(p?.deadline!==undefined)result.push({label:'Time left '+Math.max(0,Math.ceil(p.deadline-ctx.time()))+'s',done:true});
   return result;
 }
 function duration(e,c){
   const v=find(c);if(!v)return .72;
   const s=stage(e,v);return s?Math.max(1.2,s.seconds*speed()):4.5;
 }
 function complete(e,c){
   const v=find(c);if(!available(c,e)||!v||!ctx.inRange(e,c))return {ok:false};
   if(done(e,v)&&c===v){return {ok:true,reward:true,core:v};}
   e.encounters??={};
   let p=progress(e,v);
   if(!p)p=e.encounters[v.challenge.poi]={index:0,completed:[],deadline:ctx.time()+windowFor(v)};
   const s=v.challenge.steps[p.index],id=targetId(c);
   if(!s.targets.includes(id)){
     delete e.encounters[v.challenge.poi];return {ok:false,reset:true,core:v};
   }
   if(p.completed.includes(id))return {ok:false};
   p.completed.push(id);
   if(p.completed.length===s.targets.length){p.index++;p.completed=[];}
   return {ok:true,reward:false,core:v};
 }
 function next(e,v){
   if(!valid(v)||e.hp<=0)return null;
   const s=stage(e,v),p=progress(e,v);
   if(!s)return done(e,v)?v:null;
   const options=s.targets.filter(id=>!p?.completed?.includes(id)).map(id=>id===-1?v:v.nodes.find(n=>n.nodeId===id)).filter(Boolean);
   options.sort((a,b)=>ctx.dist(e,a)-ctx.dist(e,b));return options[0]||null;
 }
 function reset(newCores){cores=newCores;}
 function tick(zone){
   for(const v of cores){
     if(v.opened||v.cancelled)continue;
     if([v,...v.nodes].some(n=>ctx.dist(n,zone)>zone.r-25)){
       v.cancelled=true;for(const n of v.nodes)n.cancelled=true;ctx.remove(v);
     }
   }
 }
 function claim(v){if(v.opened||v.cancelled)return false;v.opened=true;for(const n of v.nodes)n.opened=true;ctx.remove(v);return true;}
 return {reset,tick,find,status,duration,available,complete,next,claim,valid,done,cores:()=>cores};
}
