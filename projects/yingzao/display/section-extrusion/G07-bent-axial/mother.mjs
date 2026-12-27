import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

function bend({stations,diagonals,sectionOrder}) {
  const rings=stations.map(([center,a,b])=>Array.from({length:sectionOrder},(_,i)=>{
    const t=i*2*Math.PI/sectionOrder;
    return center.map((s,k)=>s+a[k]*Math.cos(t)+b[k]*Math.sin(t));
  }));
  const domains=[];
  const tri=(a,b,c)=>domains.push([a,b,c,c]);
  for(let k=0;k<rings.length-1;k++) for(let i=0;i<sectionOrder;i++){
    const j=(i+1)%sectionOrder;
    const quad=[rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]];
    if(diagonals[k][i]) quad.push(quad.shift());
    const [a,b,c,d]=quad;
    tri(a,b,d);
    tri(d,b,c);
  }
  for(let i=1;i<sectionOrder-1;i++){
    tri(rings[0][0],rings[0][i+1],rings[0][i]);
    tri(rings.at(-1)[0],rings.at(-1)[i],rings.at(-1)[i+1]);
  }
  const rows=[[longBeamCarrierType,0,0,0],...domains.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const coords=[0,1,2].map(i=>rings.flat().map(p=>p[i]));
  return {rows,bounds:{min:coords.map(x=>Math.min(...x)),max:coords.map(x=>Math.max(...x))},regions:null,
    position(){throw new RangeError('No certified material-domain map')},
    domains:()=>domains.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
}

export function readBentAxial(doc){
  if(doc.schema!=='kaopu.001-bent-axial/1'||doc.sourcePrototype!==328||doc.sectionOrder!==8||doc.instances.length!==4) {
    throw new Error('Invalid bent axial data');
  }
  const {instances}=doc,mother=bend(doc),{rows,bounds}=mother;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  const quads=mother.domains().length,id='source001/bent-axial/328';
  carrierRows.set(rows.flat());
  for(let i=0;i<instances.length;i++) selectors.set([0,quads],i*2);
  const sourceGroups=instances.map(r=>r.sourceGroup);
  return {key:id,kind:'bentAxial328',label:'三截面斜折轴件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:instances.map(r=>r.transform),sourceGroups,parentSourceGroups:sourceGroups,
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 328',instances:instances.length}],
    instanceRecords:sourceGroups.map(sourceGroup=>({id:'source001/'+sourceGroup,sourceGroup,
      sourcePrototype:328,sourceComplete:true,physicalConnections:null,materialVolume:null})),
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function bentAxialBatch(){
  const response=await fetch(new URL('./bent-axial.native.json',import.meta.url));
  if(!response.ok) throw new Error('328 族斜折轴件读取失败');
  return readBentAxial(await response.json());
}
