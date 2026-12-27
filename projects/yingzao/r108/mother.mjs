// Only six sampled-circle upper boundary strips are known here. No whole profile or volume.
export function SampledArcStrip(parameters){
 const p=structuredClone(parameters),{radius:R,stepRadians:a,halfSegments:n,clipFraction:f,depth:d,winding:w}=p;
 if(![R,a,f,d].every(Number.isFinite)||R<=0||a<=0||!Number.isInteger(n)||n<2||n>64||n*a>=Math.PI/2||f<=0||f>1||d<=0||![1,-1].includes(w))throw RangeError('Invalid sampled arc boundary variables');
 const raw=i=>[R*Math.sin((i-n)*a),R*(1-Math.cos((i-n)*a))];
 const edge=i=>{if(!Number.isInteger(i)||i<0||i>2*n)throw RangeError('Invalid arc station');if(i!==0&&i!==2*n)return raw(i);const inner=raw(i===0?1:2*n-1),outer=raw(i);return inner.map((x,k)=>x+(outer[k]-x)*f);};
 const sample=(i,u,v)=>{if(!Number.isInteger(i)||i<0||i>=2*n||![u,v].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw RangeError('Outside sampled arc boundary');const a=edge(i),b=edge(i+1);return[...a.map((x,k)=>u===0?x:u===1?b[k]:x+(b[k]-x)*u),w*(v-.5)*d];};
 const last=edge(2*n),bounds={min:[-last[0],0,-d/2],max:[last[0],last[1],d/2]};
 return{id:'sampled-arc-strip/1',parameters:p,bounds,regions:null,partialBoundary:true,wholeProfileRepresented:false,physicalRole:null,physicalConnections:null,units:null,position(){throw Error('Only an observed upper boundary fragment; whole profile and material volume unknown');},domains:()=>Array.from({length:2*n},(_,i)=>({kind:'sampled-arc-strip',descriptor:[i,0,0,0],position:(u,v)=>sample(i,u,v)}))};
}
export function openArcStrips(doc){
 if(doc.schema!=='kaopu.source-sampled-arc-strips/1'||doc.status!=='source partial boundary and reverse-area checked')throw Error('Unverified source arc strip');
 const definitions=doc.parameterGroups.map(g=>({...g,mother:SampledArcStrip(g.parameters)})),byId=new Map(definitions.map(d=>[d.id,d.mother])),ids=new Set();
 const instances=doc.instances.map(x=>{if(ids.has(x.id)||!byId.has(x.parameterGroup)||x.parentSourceId===x.id||x.transform.length!==16||!x.transform.every(Number.isFinite))throw Error('Invalid partial source arc identity');ids.add(x.id);return{...x,mother:byId.get(x.parameterGroup)};});return{definitions,instances};
}
