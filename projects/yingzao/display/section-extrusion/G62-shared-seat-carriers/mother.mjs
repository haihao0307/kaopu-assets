import {miteredSeatBody24Batch} from '../G60-mitered-seat-body-24/mother.mjs';
import {miteredSeatUpper24Batch} from '../G61-mitered-seat-upper-24/mother.mjs';
import {miteredSeatFloor24Batch} from '../G62-mitered-seat-floor-24/mother.mjs';
import {steppedDiagonalSeat213Batch} from '../G54-stepped-diagonal-213/mother.mjs';
import {seat213BearingBatch} from '../G73-diagonal-cross-213-bearing-datums/mother.mjs';
import {seat213ThroatBatch} from '../G74-diagonal-seat-cradle-throat-213/mother.mjs';
import {seat213EdgeCollarsBatch} from '../G74-213-stepped-edge-collars/mother.mjs';
import {diagonalWingLips213Batch} from '../G74-213-wing-lips/mother.mjs';
import {diagonalWingDeck213Batch} from '../G75-213-wing-deck/mother.mjs';
import {seat213CradleBatch} from '../G72-diagonal-seat-cradle-213/mother.mjs';
import {miteredSeatRoundover24Batch} from '../G69-mitered-seat-roundovers-24/mother.mjs';
import {miteredSeatLipArc24Batch} from '../G70-mitered-seat-lip-arcs-24/mother.mjs';
import {diagonalCross213Batch} from '../G59-diagonal-cross-213/mother.mjs';
import {miteredSeatCradle24Batch} from '../G68-mitered-seat-cradles-24/mother.mjs';
import {miteredSeatMouth24Batch} from '../G63-mitered-seat-mouth-24/mother.mjs';
import {miteredSeatShoulder24Batch} from '../G64-mitered-seat-shoulders-24/mother.mjs';

function concatenateSections(batches,sourcePrototype,kind,label){
  const first=batches[0], {placements,parentSourceGroups}=first;
  const defs=batches.map(b=>b.definitions[0]);
  const header=defs[0].rows[0];
  for(const [i,b] of batches.entries()){
    if(b.definitions.length!==1||b.parentSourceGroups.length!==parentSourceGroups.length
      ||b.parentSourceGroups.some((id,j)=>id!==parentSourceGroups[j])
      ||b.placements.some((pose,j)=>pose.some((value,k)=>value!==placements[j][k]))
      ||defs[i].rows[0].some((p,k)=>p!==header[k]))
      throw Error('承座原位或共同图域载体不一致 '+sourcePrototype);
  }
  const domains=defs.flatMap(d=>d.mother.domains()), rows=[header,...defs.flatMap(d=>d.rows.slice(1))];
  if(rows.length>1024)throw Error('承座图域超出共享载体容量 '+sourcePrototype);
  const bounds={min:[0,1,2].map(i=>Math.min(...defs.map(d=>d.bounds.min[i]))),
    max:[0,1,2].map(i=>Math.max(...defs.map(d=>d.bounds.max[i])))};
  const quads=domains.length,id='source001/'+kind+'/'+sourcePrototype;
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=parentSourceGroups.map(sourceGroup=>({id:id+'/'+sourceGroup,sourceGroup,sourcePrototype,
    sourceComplete:false,physicalConnections:null,materialVolume:null}));
  const selectors=new Float32Array(parentSourceGroups.flatMap(()=>[0,quads]));
  let start=0;
  const domainSources=defs.map(d=>{
    const slice={key:d.id,first:start,count:d.quads};
    start+=d.quads;
    return slice;
  });
  const mother={bounds,rows,domains:()=>domains,regions:null};
  return {key:id,kind,label,carrier:true,placements,parentSourceGroups,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null,domainSources}],
    sourceGroups:instanceRecords.map(r=>r.id),instanceBounds:placements.map(()=>bounds),
    surfaceQuads:placements.map(()=>quads),instanceRecords,carrierRows,selectors,
    uiEntries:[{first:0,key:id,label,instances:placements.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function pairedSeat24AssemblyBatch(){
  const parts=await Promise.all([miteredSeatBody24Batch(),miteredSeatUpper24Batch(),miteredSeatFloor24Batch()]);
  return concatenateSections(parts,24,'pairedSeat24Assembly','正交承带共用回口及托底 · 局部');
}
export async function pairedSeat24MouthReturnsBatch(){
  const parts=await Promise.all([miteredSeatMouth24Batch(),miteredSeatShoulder24Batch(),miteredSeatCradle24Batch(),miteredSeatRoundover24Batch(),miteredSeatLipArc24Batch()]);
  return concatenateSections(parts,24,'pairedSeat24MouthReturns','正交承带穿口与回肩 · 局部');
}
export async function seat213FinishBatch(){
  const parts=await Promise.all([seat213ThroatBatch(),diagonalWingLips213Batch(),seat213EdgeCollarsBatch(),diagonalWingDeck213Batch()]);
  return concatenateSections(parts,213,'seat213Finish','三阶承座喉口、圆唇和翼顶');
}
export async function steppedSeat213AssemblyBatch(){
  const parts=await Promise.all([steppedDiagonalSeat213Batch(),diagonalCross213Batch(),seat213BearingBatch(),seat213CradleBatch()]);
  return concatenateSections(parts,213,'steppedSeat213Assembly','三阶承座及交斜回肩 · 局部');
}
