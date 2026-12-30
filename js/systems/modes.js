// Original local rulesets; squadmates and opponents are AI controlled.
export const MODES=Object.freeze({
 solo:{name:'Solo',count:30,size:1,description:'30 contestants · last contestant standing'},
 duo:{name:'Duo',count:30,size:2,description:'15 pairs · one AI teammate'},
 trio:{name:'Trio',count:30,size:3,description:'10 teams · two AI teammates'},
 squads:{name:'Squads',count:28,size:4,description:'7 squads · three AI teammates'},
 steady:{name:'Steady Storm',count:30,size:1,steady:true,description:'Solo · the safe circle shrinks continuously after a short grace period'},
 juggernaut:{name:'Juggernaut',count:9,size:1,boss:true,description:'You are the armored juggernaut against eight AI challengers'},
 blitz:{name:'Blitz',count:30,size:1,blitz:true,description:'Solo · accelerated storm and faster matches'}
});
export const modeFor=id=>Object.hasOwn(MODES,id)?MODES[id]:MODES.solo;
export const allied=(a,b)=>a!==b&&a?.team!==undefined&&a.team===b?.team;
export const teamKey=e=>e.team??e;
export const remainingTeams=ents=>new Set(ents.filter(e=>e.hp>0).map(teamKey));
export function matchOutcome(ents,p){
 const alive=remainingTeams(ents),own=teamKey(p);
 if(!alive.size)return {win:false,place:1,draw:true};
 if(!alive.has(own))return {win:false,place:alive.size+1,draw:false};
 if(alive.size===1)return {win:true,place:1,draw:false};
 return null;
}
