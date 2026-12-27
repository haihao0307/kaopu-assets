import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';
import {sloped44Outline} from '../G30-sloped44/mother.mjs';

const datum=-.0226;
const variantB=.000235;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function northerlyReturn44Chart(unit=1){
  const [,low,high]=shoulderRise();
  const sh=([x,z],y)=>[-19+x+variantB,y,z-27+datum];
  const [x,z]=sloped44Outline().find(([u])=>Math.abs(u+18.7182)<1e-7);
  const mouth=43,p=[x,mouth,z];
  return [sh(high,39-high[0]),sh(low,mouth),p,p].map(pt=>pt.map(n=>unit*n));
}

export async function northerlyReturn44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 narrow return requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-northerly-return44-source/1'||!proof.passed)throw Error('44 narrow return is unverified');
  const verified=new Set(proof.sourceGroups);
  const instances=d.instances.filter(x=>verified.has(x.sourceGroup));
  if(instances.length!==verified.size)throw Error('44 source placement missing');
  const q=northerlyReturn44Chart(d.unit),[a,b,c,e]=proof.reverse?q.toReversed():q;
  const quads=1,rows=[[44,0,0,0],[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...e]];
  const bounds={min:[0,1,2].map(i=>Math.min(...q.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...q.map(p=>p[i])))};
  const mother={regions:null,bounds,domains:()=>[{position:(u,v)=>mix(mix(a,b,u),mix(e,c,u),v)}]};
  const key='source001/return-north/44';
  const placements=instances.map(r=>r.transform),parents=instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'northerlyReturn44',key,label:'下檐 44 族五处回口收边',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 五处回口收边',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
