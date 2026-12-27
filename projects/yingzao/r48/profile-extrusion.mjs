// Direct evaluation of a simple, hole-free profile extruded along one axis.
// Caps are described as horizontal interval bands, not stored triangulations.
import {point} from '../r19/frame.mjs';
export function profileExtrusion(shape,transform){
 const {axis,range,outline}=shape;
 if(![0,1,2].includes(axis)||!Array.isArray(range)||range.length!==2||range.some(n=>!Number.isFinite(n))||range[1]<=range[0]||!Array.isArray(outline)||outline.length<3||outline.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)))||!Array.isArray(transform)||transform.length!==16||transform.some(n=>!Number.isFinite(n)))throw Error('invalid profile extrusion');
 const axes=[0,1,2].filter(i=>i!==axis),out=[],n=outline.length;
 const world=(x,y,z)=>{const p=[0,0,0];p[axis]=z;p[axes[0]]=x;p[axes[1]]=y;return point(transform,p)};
 for(let i=0;i<n;i++){const a=outline[i],b=outline[(i+1)%n];out.push({kind:'side',position:(u,v)=>world(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,range[0]+(range[1]-range[0])*v)});}
 const levels=[...new Set(outline.map(p=>p[1]))].sort((a,b)=>a-b);
 for(let i=0;i<levels.length-1;i++){const y0=levels[i],y1=levels[i+1];if(y1<=y0)continue;const mid=(y0+y1)/2,edges=[];
  for(let j=0;j<n;j++){const a=outline[j],b=outline[(j+1)%n];if((a[1]<mid&&b[1]>mid)||(b[1]<mid&&a[1]>mid)){const x=y=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);edges.push({mid:x(mid),x});}}
  edges.sort((a,b)=>a.mid-b.mid);if(edges.length%2)throw Error('invalid profile boundary');
  for(let j=0;j<edges.length;j+=2){const left=edges[j].x,right=edges[j+1].x;for(const z of range)out.push({kind:'cap',position:(u,v)=>{const y=y0+(y1-y0)*v;return world(left(y)+(right(y)-left(y))*u,y,z)}});}
 }
 return out;
}
export function openProfileStudy(doc){if(doc.schema!=='kaopu.source-profile-extrusion/1')throw Error('unsupported document');const shapes=new Map(doc.prototypes.map(x=>[x.id,x]));return{instances:doc.instances,domains(x){const s=shapes.get(x.prototype);if(!s)throw Error('missing prototype');return profileExtrusion(s,x.transform)}};}
