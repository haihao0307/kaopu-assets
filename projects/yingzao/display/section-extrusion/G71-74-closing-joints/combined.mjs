import {latestUpper74CavityCarrier} from '../G55-74-apron-lips/combined.mjs';
import {finalApron74Batch} from '../G67-74-final-apron/mother.mjs';
import {crownReturns74Batch} from '../G68-74-crown-returns/mother.mjs';
import {trimSeams74Batch} from '../G69-74-trim-seams/mother.mjs';
import {wingEdges74Batch} from '../G70-74-wing-edge-closure/mother.mjs';
import {closingJoints74Batch} from './mother.mjs';

export async function finalUpper74CavityCarrier(){
  const [base,...details]=await Promise.all([
    latestUpper74CavityCarrier(),finalApron74Batch(),crownReturns74Batch(),
    trimSeams74Batch(),wingEdges74Batch(),closingJoints74Batch(),
  ]);
  return details.reduce(append,base);
}

function append(assembly,extension){
  const {parentSourceGroups,placements}=assembly;
  if(extension.parentSourceGroups.length!==parentSourceGroups.length||
      extension.parentSourceGroups.some((id,i)=>id!==parentSourceGroups[i])||
      extension.placements.some((pose,i)=>pose.some((value,j)=>value!==placements[i][j])))
    throw Error('74 closing details do not share the existing source identities and poses');
  const [existing]=assembly.definitions, [next]=extension.definitions;
  const domains=[...existing.mother.domains(),...next.mother.domains()];
  const bounds={min:existing.bounds.min.map((u,i)=>Math.min(u,next.bounds.min[i])),
    max:existing.bounds.max.map((u,i)=>Math.max(u,next.bounds.max[i]))};
  const rows=[...existing.rows,...next.rows.slice(1)],quads=domains.length;
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const def={...existing,rows,quads,bounds,mother:{regions:null,bounds,domains:()=>domains},
    domainSources:[...existing.domainSources,{key:extension.key,first:existing.quads,count:next.quads}]};
  return {...assembly,definitions:[def],instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
