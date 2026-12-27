import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008;
const uv=[[0,0],[1,0],[1,1],[0,1]];
const wingTransfers=[
  ['west-lower',27,-25,40],['west-upper',57,-25,61],
  ['center-entry-lower',27,1,21],['center-entry-upper',57,1,42],
  ['center-west',57,27,21],['center-east',57,85,21],
  ['east',27,111,21],
];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const quantized=(value,wanted)=>Math.abs(value-wanted*unit)<1e-7;

export function candidates(prior) {
  const stock=prior.definitions[0].mother.domains().map(d=>uv.map(p=>d.position(...p)));
  const slots=wingTransfers.map(([key,stockX,targetX,rise])=>{
    const charts=[];
    for(const edge of [0,10]){
      const plane=stockX+edge;
      const domains=stock.filter(q=>q.every(p=>quantized(p[0],plane)));
      charts.push(...domains.map(q=>q.map(([x,y,z])=>[x+(targetX-stockX)*unit,y,z+rise*unit])));
    }
    return {key,charts};
  });
  const soles=[];
  const rect=(z,sign,x0,x1,y0,y1)=>{
    const points=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
    soles.push((sign>0?points:[points[1],points[0],points[3],points[2]]).map(p=>p.map(v=>v*unit)));
  };
  for(const [a,b] of [[-2,-.5],[12.5,57],[67,109.5],[122.5,132]])rect(27,-1,a,b,-5,5);
  for(const a of [27,85])for(const [y0,y1] of [[-34,-5],[5,34]])rect(27,-1,a,a+10,y0,y1);
  for(const a of [1,111])rect(27,-1,a,a+10,-15,15);
  for(const a of [1,27,57,85,111])rect(32,-1,a,a+10,-4,4);
  for(const [a,b] of [[67,85],[95,111],[121,135.5]])rect(48,-1,a,b,-5,5);
  for(const [a,b] of [[-34,-4],[4,34]]){
    rect(48,-1,1,11,a,b);
    rect(67,-1,-25,-15,a,b);
  }
  rect(42,1,136,148,-5,5);
  slots.push({key:'level-floors',charts:soles});
  return slots;
}

function motherFromCharts(charts){
  const coords=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...coords.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...coords.map(p=>p[i])))};
  return {bounds,regions:null,position(){throw new Error('Partial upper span boundaries');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}

export function readUpper202Batches(prior,accepted) {
  const ranges=candidates(prior).map(({key,charts})=>({key,charts:accepted[key].flatMap(([a,b])=>charts.slice(a,b))}));
  const parts=[ranges.slice(0,4),ranges.slice(4)];
  return parts.map((ranges,index)=>{
    const mother=motherFromCharts(ranges.flatMap(r=>r.charts)),id='upper-202-spans/'+(index+1);
    const quads=mother.domains().length;
    const b={key:'source001/'+id,kind:index===0?'upper202WestReturns':'upper202EastReturns',
      label:index===0?'上段西侧共用横翼':'上段中东侧横翼与承底',
      carrier:true,definitions:[{id,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
      placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
    for(const [i,{sourceGroup,sourcePrototype}] of prior.instanceRecords.entries()){
      if(sourcePrototype!==202)continue;
      const physicalId='source001/'+sourceGroup+'/'+id;
      b.placements.push(prior.placements[i]);
      b.sourceGroups.push(physicalId);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id:physicalId,sourceGroup,sourcePrototype,sourceComplete:false,
        physicalConnections:null,materialVolume:null});
    }
    b.uiEntries.push({first:0,key:id,label:b.label,instances:b.placements.length});
    b.selectors=new Float32Array(b.placements.length*2);
    for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
    b.carrierRows=new Float32Array(4096);
    b.carrierRows.set(mother.rows.flat());
    b.usedDefinitionRows=mother.rows.length;
    b.definitionVariableBytes=mother.rows.length*16;
    b.vertexCapacity=6*quads;
    return b;
  });
}

export async function upper202Batches(){
  const url=new URL('./UPPER_SUPPORT.json',import.meta.url);
  const response=await fetch(url);
  if(!response.ok)throw new Error('Upper 202 source verification unavailable');
  const {schema,ranges}=await response.json();
  if(schema!=='kaopu.001-upper-202-source-support/1')throw new Error('Unexpected upper 202 source verification');
  return readUpper202Batches(await bandWingBatch(),ranges);
}

