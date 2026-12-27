import {intermediateCarrierType} from '../G01-middle/mother.mjs';
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

function plane(axis,sign,at,u0,u1,v0,v1){
  const u=(axis+1)%3,v=(axis+2)%3;
  const p=(a,b)=>{const q=[0,0,0];q[axis]=at;q[u]=a;q[v]=b;return q;};
  const result=[p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)];
  return sign>0?result:[result[1],result[0],result[3],result[2]];
}

export function coreReturnMother(group) {
  const s=group.parameters.slotWidth/10;
  const patches=[
    plane(1,1,27,-21,-5,-4,4),plane(1,1,27,5,21,-4,4),
    plane(2,-1,4,-5,5,17,27),plane(2,1,-4,-5,5,17,27),
    plane(1,-1,17,-4,4,-5,5),plane(1,1,17,-4,4,-5,5),
    plane(1,-1,12,-16,16,-5,5),
    plane(1,-1,12,-5,5,-16,-8),plane(1,-1,12,-5,5,8,16),
    plane(1,-1,16,-5,5,-8,-5),plane(1,1,16,-5,5,-8,-5),
    plane(1,-1,16,-5,5,5,8),plane(1,1,16,-5,5,5,8),
  ].map(q=>q.map(p=>p.map(x=>x*s)));
  return {
    bounds:{min:[-20*s,12*s,-21*s],max:[20*s,27*s,21*s]},regions:null,
    position(){throw new Error('Partial bracket boundary');},
    domains:()=>patches.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...patches.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readCoreReturnBatch(doc) {
  const b={key:'source001/bracket-core-return',kind:'bracketCoreReturn',label:'柱头上部交叉承带与座口',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  const selectors=[],rows=[];
  for (const group of doc.groups) {
    const id=`core-return/${group.prototype}`,mother=coreReturnMother(group),offset=rows.length,quads=mother.domains().length;
    b.definitions.push({id,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key:id,label:`来源同形族 ${group.prototype}`,instances:group.instances.length});
    rows.push(...mother.rows);
    for(const item of group.instances){
      const {sourceGroup,transform}=item,id=`source001/${sourceGroup}/core-return`;
      b.placements.push(transform);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.push(offset,quads);
    }
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function coreReturnBatch(){
  const source=await fetch(new URL('../E05/lower-shoulders.native.json',import.meta.url));
  if(!source.ok)throw new Error('未能读取已验柱头参考架');
  return readCoreReturnBatch(await source.json());
}
