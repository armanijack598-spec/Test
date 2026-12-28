export const rnd=(a,b)=>a+Math.random()*(b-a);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
