import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';
import {bandUndersideBatch} from '../G15-bands/mother.mjs';
import {bandRidgeReturnBatch} from '../G16-band-ridges/mother.mjs';
import {bandCrownCollarBatch} from '../G18-band-collars/mother.mjs';

const unit=.3937008, uv=[[0,0],[1,0],[1,1],[0,1]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const transfers=[
  ['west-narrow',27,-25,40],['west-wide',57,-25,61],
  ['entry-narrow',27,1,21],['entry-wide',57,1,42],
  ['middle-west',57,27,21],['middle-east',57,85,21],['east',27,111,21],
];

export function upperWingStocks(){
  const underside=bandUndersideBatch();
  const ridge=bandRidgeReturnBatch();
  return Promise.all([bandWingBatch(),underside,ridge,bandCrownCollarBatch()]);
}

export function candidates(stocks) {
  const stock=stocks.map(batch=>({kind:batch.kind,charts:batch.definitions[0].mother.domains().map(d=>uv.map(p=>d.position(...p)))}));
  return transfers.flatMap(([key,stockX,targetX,rise])=>stock.map(({kind,charts})=>{
    const eligible=charts.filter(q=>q.every(p=>p[0]/unit>=stockX-3-1e-7&&p[0]/unit<=stockX+13+1e-7)
      && !q.every(p=>Math.abs(p[0]-q[0][0])<1e-7));
    return {key:key+'/'+kind,charts:eligible.map(q=>q.map(([x,y,z])=>[x+(targetX-stockX)*unit,y,z+rise*unit]))};
  }));
}

export function readUpper202Wing(prior,stocks,indices) {
  const stock=candidates(stocks).flatMap(x=>x.charts);
  const charts=indices.map(i=>stock[i]),points=charts.flat(),id='upper-202-wing-profile';
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper crossbeam transitions');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const quads=charts.length;
  const b={key:'source001/'+id,kind:'upper202CrossbeamTransitions',label:'上段横翼折斜承底与收边',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:[],sourceGroups:[],
    parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  for(const [i,{sourceGroup,sourcePrototype}] of prior.instanceRecords.entries()){
    if(sourcePrototype!==202)continue;
    const physicalId='source001/'+sourceGroup+'/'+id;
    b.placements.push(prior.placements[i]);
    b.sourceGroups.push(physicalId);
    b.parentSourceGroups.push(sourceGroup);
    b.instanceBounds.push(bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id:physicalId,sourceGroup,sourcePrototype,sourceComplete:false,
      physicalConnections:null,materialVolume:null});
  }
  b.uiEntries.push({first:0,key:id,label:b.label,instances:b.placements.length});
  b.selectors=new Float32Array(b.placements.length*2);
  for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}

export async function upper202WingBatch(stocks=null) {
  const response=await fetch(new URL('./WING_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 crossbeam source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-wing-support/1')throw new Error('Unexpected upper 202 crossbeam verification');
  stocks??=await upperWingStocks();
  return readUpper202Wing(stocks[0],stocks,chartIndices);
}
