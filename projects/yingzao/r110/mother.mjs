// One section/path construction kernel. Path controls are centreline variables, never surface vertices.
const unit=v=>{const n=Math.hypot(...v);if(n<1e-10)throw Error('Collapsed path span');return v.map(x=>x/n);};
export const MiteredPathKernel=Object.freeze({id:'planar-mitered-polygon-boundary/1',volumeKnown:false});
export function MiteredPath(section,parameters){
 if(section.sides!==8||!Number.isFinite(section.radius)||section.radius<=0)throw Error('Unverified polygon section');
 const {path,roll}=parameters;
 if(!Array.isArray(path)||path.length<3||path.length>8||!Number.isFinite(roll)||path.some(p=>p.length!==2||p.some(v=>!Number.isFinite(v))))throw Error('Invalid centreline controls');
 if(Math.hypot(...path[0])>1e-10||path.some((p,i)=>i&&p[0]<=path[i-1][0]))throw Error('Centreline stations must start at origin and increase');
 const tangents=path.slice(1).map((p,i)=>unit([p[0]-path[i][0],p[1]-path[i][1]]));
 const offsets=path.map((p,i)=>{const before=tangents[Math.max(0,i-1)],after=tangents[Math.min(tangents.length-1,i)],t=unit([before[0]+after[0],before[1]+after[1]]),a=[-t[1],t[0]],b=[-before[1],before[0]],d=a[0]*b[0]+a[1]*b[1];if(d<.2)throw Error('Unsupported folded path');return a.map(v=>v/d);});
 const ring=(i,j)=>{const theta=roll+j*Math.PI/4,s=Math.sin(theta),c=Math.cos(theta),p=path[i],a=offsets[i],r=section.radius;return[r*(p[0]+s*a[0]),r*(p[1]+s*a[1]),r*c];};
 const surface=(segment,side,u,v)=>{const a=ring(segment,side),b=ring(segment,side+1),c=ring(segment+1,side),d=ring(segment+1,side+1);return a.map((x,k)=>(x+(b[k]-x)*u)*(1-v)+(c[k]+(d[k]-c[k])*u)*v);};
 const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
 for(let i=0;i<path.length;i++)for(let j=0;j<8;j++){const p=ring(i,j);for(let k=0;k<3;k++){bounds.min[k]=Math.min(bounds.min[k],p[k]);bounds.max[k]=Math.max(bounds.max[k],p[k]);}}
 return{...MiteredPathKernel,kernel:MiteredPathKernel,section,parameters,bounds,materialRegions:null,domains:()=>Array.from({length:(path.length-1)*8},(_,i)=>({id:'path/'+Math.floor(i/8)+'/side/'+i%8,kind:'boundary',position:(u,v)=>surface(Math.floor(i/8),i%8,1-u,v)})),position(){throw Error('Original tube ends are open; no material volume is defined');}};
}
export function openMiteredPaths(doc){
 if(doc.status!=='independently source face and reverse-area checked')throw Error('Unverified mitered path source');
 const section=doc.sections[0],definitions=doc.parameterGroups.map(p=>({...p,mother:MiteredPath(section,p.parameters)})),byId=new Map(definitions.map(p=>[p.id,p]));
 if(byId.size!==definitions.length||doc.instances.some(x=>!byId.has(x.parameterGroup)))throw Error('Invalid centreline identity references');
 return{definitions,instances:doc.instances,getMother:x=>byId.get(x.parameterGroup).mother};
}
