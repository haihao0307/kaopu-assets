import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {pairedSectionCarrierType} from '../E09-paired/mother.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];

export function readOpenReturn(doc) {
  const {family,outline,depth,instances}=doc;
  const open=family===215&&doc.schema==='kaopu.001.open-swept-return/1';
  const oriented=family===335&&doc.schema==='kaopu.001.oriented-swept-return/1';
  if((!open&&!oriented)||instances.length!==2||instances.some(r=>r.openSide!==instances[0].openSide)) {
    throw new Error('Invalid source return document');
  }
  const inward=new Set(doc.inwardSideIndices??[]);
  const shape=profileExtrusion({axis:1,range:[0,depth],outline},identity);
  const sides=shape.filter(d=>d.kind==='side')
    .map((d,i)=>inward.has(i)?{kind:'side',position:(u,v)=>d.position(1-u,v)}:d)
    .filter((_,i)=>i!==instances[0].openSide);
  const caps=shape.filter(d=>d.kind==='cap');
  const lower=caps.filter((_,i)=>i%2===0);
  const domains=sides.concat(caps.map((d,i)=>i%2===0?d:{kind:'cap',position:(u,v)=>d.position(1-u,v)}));
  const rows=[[pairedSectionCarrierType,depth,sides.length,lower.length]];
  for(const side of sides) {
    const [x0,,z0]=side.position(0,0),[x1,,z1]=side.position(1,0);
    rows.push([x0,z0,x1,z1]);
  }
  for(const cap of lower) {
    const [a,,z0]=cap.position(0,0),[b]=cap.position(1,0);
    const [c,,z1]=cap.position(0,1),[d]=cap.position(1,1);
    rows.push([a,b,c,d],[z0,z1,0,0]);
  }
  const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
  const bounds={min:[Math.min(...xs),0,Math.min(...zs)],max:[Math.max(...xs),depth,Math.max(...zs)]};
  const mother={domains:()=>domains,regions:null,position(){throw new RangeError('Open source has no volume map')}};
  const id='source001/oriented-return/'+family,quads=domains.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  carrierRows.set(rows.flat());
  for(let i=0;i<instances.length;i++) selectors.set([0,quads],i*2);
  const sourceGroups=instances.map(r=>r.sourceGroup);
  return {key:id,kind:'sourceReturn',label:'来源折肩挤压件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:instances.map(r=>r.transform),sourceGroups,parentSourceGroups:sourceGroups,
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 '+family,instances:instances.length}],
    instanceRecords:sourceGroups.map(sourceGroup=>({id:'source001/'+sourceGroup,sourceGroup,
      sourcePrototype:family,openBoundary:open,sourceComplete:true,physicalConnections:null,materialVolume:null})),
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function sourceReturnBatches(){
  return Promise.all(['returns.native.json','oriented-returns.native.json'].map(async name=>{
    const response=await fetch(new URL(name,import.meta.url));
    if(!response.ok) throw new Error('来源折肩挤压读取失败 '+name);
    return readOpenReturn(await response.json());
  }));
}
