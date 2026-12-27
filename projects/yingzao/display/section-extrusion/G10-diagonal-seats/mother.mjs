import {readSections} from '../G04-roof-spans/mother.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';

export function readDiagonalSeatsBatch(doc){
  if(doc.schema!=='kaopu.001-diagonal-seat-returns/1'||doc.definitions.length!==3) throw new Error('Invalid diagonal seat source document');
  const [first]=doc.definitions;
  if(doc.definitions.some((d,i)=>d.sourcePrototype!==213||d.segment!==i||d.instances.length!==8||
       d.depth!==first.depth||JSON.stringify(d.outline)!==JSON.stringify(first.outline)||
       JSON.stringify(d.coveredSides)!==JSON.stringify(first.coveredSides))) throw new Error('Inconsistent repeated seat section');
  const seed={...doc,schema:'kaopu.001-repeated-roof-section/1',definitions:[first]};
  const base=readSections(seed)[0].definitions[0].mother;
  const sides=new Set(first.coveredSides);
  const visible=base.domains().filter((_,i)=>i>=first.outline.length||sides.has(i));
  const rows=[[longBeamCarrierType,0,0,0],...visible.flatMap(d=>{
    const [a,b,c,z]=[[0,0],[1,0],[1,1],[0,1]].map(uv=>d.position(...uv));
    return [[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...z]];
  })];
  const mother={rows,bounds:base.bounds,domains:()=>visible,
    position(){throw new Error('The registered seat boundaries omit compound joins');}};
  const id='source001/diagonal-seat-return',quads=visible.length;
  const placements=[],instanceRecords=[],seen=new Set();
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(48);
  carrierRows.set(rows.flat());
  for(const d of doc.definitions) for(const {sourceGroup,transform,sourceFaceResidual} of d.instances){
    const instanceId='source001/'+sourceGroup+'/diagonal-seat/'+d.segment;
    if(!Number.isInteger(sourceGroup)||seen.has(instanceId)||transform.length!==16||!transform.every(Number.isFinite)||
        !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)) throw new Error('Invalid seat source instance');
    seen.add(instanceId);
    selectors.set([0,quads],2*placements.length);
    placements.push(transform);
    instanceRecords.push({id:instanceId,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null});
  }
  return {key:id,kind:'diagonalSeatReturn',label:'斜向三环承座 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds:base.bounds,mother,regions:null}],placements,
    sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
    instanceRecords,instanceBounds:placements.map(()=>base.bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 213',instances:24}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function diagonalSeatsBatch(){
  const response=await fetch(new URL('./seats.native.json',import.meta.url));
  if(!response.ok)throw new Error('斜向三环承座原生参数读取失败');
  return readDiagonalSeatsBatch(await response.json());
}
