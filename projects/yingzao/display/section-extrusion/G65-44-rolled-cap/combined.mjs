import {internalEdges44Batch} from '../G63-44-internal-edges/mother.mjs';
import {returnJoints44Batch} from '../G64-44-return-joints/mother.mjs';
import {rolledCap44Batch} from './mother.mjs';

export async function internal44Carrier(){
  const batches=await Promise.all([internalEdges44Batch(),returnJoints44Batch(),rolledCap44Batch()]);
  const first=batches[0], parentSourceGroups=first.parentSourceGroups;
  const placements=first.placements;
  for(const b of batches){
    if(b.definitions.length!==1||b.parentSourceGroups.length!==parentSourceGroups.length||
        b.definitions[0].rows[0][0]!==44||b.parentSourceGroups.some((id,i)=>id!==parentSourceGroups[i])||
        b.placements.some((pose,i)=>pose.some((value,j)=>value!==placements[i][j])))
      throw Error('44 branch parent, definition or pose disagreement');
  }
  const charts=batches.map(b=>b.definitions[0]);
  const domains=charts.flatMap(d=>d.mother.domains());
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.map(d=>d.bounds.min[i]))),
    max:[0,1,2].map(i=>Math.max(...charts.map(d=>d.bounds.max[i])))};
  const rows=[[44,0,0,0],...charts.flatMap(d=>d.rows.slice(1))];
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const key='source001/internal-edges/44',quads=domains.length;
  const instanceRecords=parentSourceGroups.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  const mother={regions:null,bounds,domains:()=>domains};
  let start=0;
  const domainSources=batches.map(b=>{
    const range={key:b.key,first:start,count:b.definitions[0].quads};
    start+=range.count;
    return range;
  });
  return {kind:'internalEdges44',key,label:'下檐 44 族内棱、回口及圆卷端盖 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null,domainSources}],
    sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups,
    instanceBounds:parentSourceGroups.map(()=>bounds),surfaceQuads:parentSourceGroups.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 内棱、回口及端盖',instances:placements.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
