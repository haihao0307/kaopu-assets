import{multiply}from'../r55/mother.mjs';
// One longitudinal material map. Straight/moon profiles preserve the old beam
// arithmetic; clipped upper ends are parameters, not a source polygon list.
export function LongitudinalMother(parameters){
 const p=structuredClone(parameters),{length:L,height:H,depth:D}=p;
 if(![L,H,D].every(x=>Number.isFinite(x)&&x>0))throw RangeError('invalid longitudinal dimensions');
 if(!['straight','moon','clipped-ramp'].includes(p.profile))throw RangeError('unsupported longitudinal law');
 if(p.profile==='moon'&&(!(Number.isFinite(p.u)&&p.u>0)||6*p.u>=H))throw RangeError('invalid moon underside');
 const clipped=p.profile==='clipped-ramp',a=clipped?p.headRun:0,b=clipped?p.tailRun:0,c=clipped?p.headDrop:0,d=clipped?p.tailDrop:0;
 if(clipped&&(![a,b,c,d].every(x=>Number.isFinite(x)&&x>=0)||a+b>L||c>=H||d>=H||(a===0)!==(c===0)||(b===0)!==(d===0)))throw RangeError('invalid end clipping');
 const mix=(a,b,t)=>a+(b-a)*t,underside=t=>p.profile==='moon'?6*p.u*(1-(2*t-1)**2)**2:0;
 const upper=t=>H-(a?c*Math.max(0,1-t*L/a):0)-(b?d*Math.max(0,1-(1-t)*L/b):0);
 function position(q,region=0){if(!Array.isArray(q)||q.length!==3||q.some(x=>!Number.isFinite(x)||x<0||x>1))throw RangeError('material domain must be [0,1]^3');if(region!==0)throw RangeError('unknown longitudinal material region');const[t,v,w]=q;return[(t-.5)*L,mix(underside(t),upper(t),v),(w-.5)*D]}
 const stations=[...new Set([0,...(a?[a/L]:[]),...(b?[1-b/L]:[]),1])].sort((a,b)=>a-b);
 function domains(){const out=[{kind:'longitudinal-envelope-bottom',descriptor:[0,0,1,0],position:(u,v)=>position([u,0,v])}];for(let i=0;i<stations.length-1;i++){const lo=stations[i],hi=stations[i+1];out.push({kind:'longitudinal-envelope-top',descriptor:[1,lo,hi,0],position:(u,v)=>position([mix(lo,hi,u),1,v])});for(const w of[0,1])out.push({kind:'longitudinal-envelope-width',descriptor:[2,lo,hi,w],position:(u,v)=>position([mix(lo,hi,u),v,w])})}for(const t of[0,1])out.push({kind:'longitudinal-envelope-end',descriptor:[3,t,0,0],position:(u,v)=>position([t,u,v])});return out}
 return{id:'longitudinal-envelope/1',parameters:p,regions:[0],axis:'X',origin:'bottom midspan datum',units:null,physicalRole:null,physicalConnections:null,position,underside,upper,domains};
}
export function openLongitudinalStudy(doc){if(doc.schema!=='kaopu.longitudinal-study/1'||doc.status!=='independently source face and reverse-area checked')throw Error('longitudinal source not verified');return{*instances(){for(const g of doc.groups){const m=LongitudinalMother(g.parameters);for(const x of g.instances)yield{...x,id:'source-001/'+x.sourceGroup+'/longitudinal',parameterGroup:'longitudinal/parameters/'+g.prototype,mother:m,transform:multiply(x.transform,g.motherToSourcePrototype),physicalRole:null,physicalConnections:null,units:null,time:null}}}}}
