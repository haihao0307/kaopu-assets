import {sharedRoofSpan249Batches} from '../G49-249-roof-long-reuse/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';
import {upper202PackedHeelBatches} from '../G46-upper-202-crown-heel/packed.mjs';
import {stock249} from './geometry.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const samples=[[0,0],[1,0],[1,1],[0,1]];
const center=18.110246, transverse=27.949413;
const register=([x,y,z])=>[center-y,transverse+x,z];

export async function roof249ClosureInput(){
  const [existing,prior]=await Promise.all([sharedRoofSpan249Batches(),bandWingBatch()]);
  const packed=await upper202PackedHeelBatches(prior);
  const catalog=(batches,label)=>batches.flatMap(b=>b.definitions.flatMap(d=>d.mother.domains().map(domain=>({
    label,points:samples.map(uv=>register(domain.position(...uv))),
  }))));
  const [span]=existing;
  const rows=span.placements.map((transform,i)=>({transform,sourceGroup:span.parentSourceGroups[i]}));
  return {stock:[...stock249(),...catalog(packed,'202 共用纵向承壁及肩口'),...catalog([prior],'202 共用早期封存截面')],rows};
}

function build(stock,indices,rows,name){
  const charts=indices.map(i=>stock[i].points),quads=charts.length;
  const mother=packSectionDomains(charts,charts.flat()),{rows:data,bounds}=mother;
  const id='249-shared-upper-'+name,key='source001/'+id,label='249 两跨共用斜承与肩口';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(g=>'source001/'+g+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {key,kind:'roof249Closure',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:rows.map(({sourceGroup},i)=>({id:sourceGroups[i],sourceGroup,sourcePrototype:249,sourceComplete:false,
      physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads};
}

export async function roof249ClosureBatches(){
  const [{stock,rows},response]=await Promise.all([roof249ClosureInput(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!response.ok)throw Error('Missing approved 249 boundaries');
  const {schema,accepted}=await response.json();
  if(schema!=='kaopu.001-249-shared-upper-finish/1')throw Error('Unexpected 249 source return');
  const capacity=Math.ceil(accepted.length/Math.ceil(accepted.length/341)),batches=[];
  for(let i=0;i<accepted.length;i+=capacity)batches.push(build(stock,accepted.slice(i,i+capacity),rows,i/capacity+1));
  return batches;
}



