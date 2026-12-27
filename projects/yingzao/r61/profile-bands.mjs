// Direct interval decomposition of polygon sections, including explicit holes.
// Bands are computed from the declared outlines; they are not triangulations.
export function sectionBands(domains){
 if(!Array.isArray(domains)||!domains.length)throw RangeError('section domains required');const bands=[];
 for(const domain of domains){if(!Array.isArray(domain)||!domain.length)throw RangeError('outer boundary required');const rings=domain.map(r=>{if(!Array.isArray(r)||r.length<3||Array.from(r).some(p=>!Array.isArray(p)||p.length!==2||Array.from(p).some(x=>!Number.isFinite(x))))throw RangeError('invalid section ring');const a=r.map(p=>p.slice());if(a.length>3&&a[0][0]===a.at(-1)[0]&&a[0][1]===a.at(-1)[1])a.pop();return a});const levels=[...new Set(rings.flatMap(r=>r.map(p=>p[1])))].sort((a,b)=>a-b);
  for(let k=0;k<levels.length-1;k++){const y0=levels[k],y1=levels[k+1],mid=(y0+y1)/2,edges=[];for(const ring of rings)for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(a[1]!==b[1]&&Math.min(a[1],b[1])<=y0&&Math.max(a[1],b[1])>=y1){const x=y=>y===a[1]?a[0]:y===b[1]?b[0]:a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);edges.push({mid:x(mid),x})}}edges.sort((a,b)=>a.mid-b.mid);if(edges.length%2)throw RangeError('invalid section parity');for(let i=0;i<edges.length;i+=2){const l=edges[i].x,r=edges[i+1].x;bands.push({y0,y1,position:(u,v)=>{const y=v===0?y0:v===1?y1:y0+(y1-y0)*v;return[l(y)+(r(y)-l(y))*u,y]}});}}
 }if(!bands.length)throw RangeError('empty section');return bands;
}
export function checkQ(q,n){if(!Array.isArray(q)||q.length!==n||Array.from(q).some(v=>!Number.isFinite(v)||v<0||v>1))throw RangeError('material coordinate outside unit domain');}
