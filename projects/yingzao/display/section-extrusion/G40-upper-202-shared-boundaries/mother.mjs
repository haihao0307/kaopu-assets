import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';
import {slotStock} from '../G29-upper-202-slots/mother.mjs';
import {returnStock} from '../G33-upper-202-returns/mother.mjs';
import {slopeStock} from '../G34-upper-202-slopes/mother.mjs';
import {cheekStock} from '../G35-upper-202-cheeks/mother.mjs';
import {shoulderStock} from '../G36-upper-202-shoulders/mother.mjs';
import {collarStock} from '../G37-upper-202-collars/mother.mjs';
import {crownStock} from '../G38-upper-202-crowns/mother.mjs';
import {endReturnStock} from '../G39-upper-202-returns/mother.mjs';

const supportedStages=[
  ['../G29-upper-202-slots/SLOT_SUPPORT.json','slot',slotStock],
  ['../G33-upper-202-returns/RETURN_SUPPORT.json','return',returnStock],
  ['../G34-upper-202-slopes/SLOPE_SUPPORT.json','slope',slopeStock],
  ['../G35-upper-202-cheeks/CHEEK_SUPPORT.json','cheek',cheekStock],
  ['../G36-upper-202-shoulders/SHOULDER_SUPPORT.json','shoulder',shoulderStock],
  ['../G37-upper-202-collars/COLLAR_SUPPORT.json','collar',collarStock],
  ['../G38-upper-202-crowns/CROWN_SUPPORT.json','crown',crownStock],
  ['../G39-upper-202-returns/END_RETURN_SUPPORT.json','end-return',endReturnStock],
];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const carrierCapacity=341;

async function activeCharts(sourceGroups,additionalStages){
  const groups=await Promise.all([...supportedStages,...additionalStages].map(async ([file,key,stock])=>{
    const response=await fetch(new URL(file,import.meta.url));
    if(!response.ok)throw Error('Missing evidence for source 001 / 202 upper '+key);
    const data=await response.json(),accepted=stock();
    if(data.schema!=='kaopu.001-upper-202-'+key+'-support/1'||
       data.sourceGroups.length!==sourceGroups.length||
       data.sourceGroups.some((id,index)=>id!==sourceGroups[index])){
      throw Error('Source 001 / 202 evidence mismatch for '+key);
    }
    return data.chartIndices.map(index=>accepted[index].points);
  }));
  return groups.flat();
}

function pack(prior,instances,charts,index){
  const id='upper-202-shared-boundaries-'+(index+1),quads=charts.length;
  const points=charts.flat();
  const bounds={
    min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i]))),
  };
  const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={
    bounds,rows,regions:null,
    position(){throw Error('Partial upper boundaries use explicit chart domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
  };
  const placements=instances.map(i=>prior.placements[i]);
  const parentSourceGroups=instances.map(i=>prior.instanceRecords[i].sourceGroup);
  const sourceGroups=parentSourceGroups.map(group=>'source001/'+group+'/'+id);
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const selectors=new Float32Array(placements.length*2);
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  const label='上段共用穿槽、圆肩与端部承托';
  return {
    key:'source001/'+id,kind:'upper202SharedBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:parentSourceGroups.map((sourceGroup,i)=>({
      id:sourceGroups[i],sourceGroup,sourcePrototype:202,sourceComplete:false,physicalConnections:null,materialVolume:null,
    })),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper202SharedBatches(prior=null,additionalStages=[]){
  const batch=prior??await bandWingBatch();
  const instances=batch.instanceRecords.flatMap(({sourcePrototype},i)=>sourcePrototype===202?[i]:[]);
  const groups=instances.map(i=>batch.instanceRecords[i].sourceGroup).sort((a,b)=>a-b);
  const charts=await activeCharts(groups,additionalStages);
  const batchCount=Math.ceil(charts.length/carrierCapacity);
  const batchSize=Math.ceil(charts.length/batchCount);
  return Array.from({length:batchCount},(_,i)=>pack(batch,instances,charts.slice(i*batchSize,(i+1)*batchSize),i));
}


