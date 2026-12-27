import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, slope=.30194795, crown=88.886756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function heelStock(){
  const stock=[];
  const active=59.8884, notch=59.88844, end=notch+.108186*slope;
  const below=x=>70.68551689+slope*x;
  const at=x=>x<=notch?crown:crown+(below(end)-crown)*(x-notch)/(end-notch);
  for(const y of [-4,4]){
    for(const [a,b] of [[active,notch],[notch,end]]){
      const q=[[a,y,below(a)],[a,y,at(a)],[b,y,at(b)],[b,y,below(b)]];
      const direction=Math.sign(y);
      stock.push({label:'narrow heel of upper crown channel',axis:1,direction,
        points:(direction>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(v=>v*unit))});
    }
  }
  return stock;
}

export function readUpper202Heels(prior,indices){
  const stock=heelStock();
  const parts=[indices];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper slot and foot boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-heel-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202Heels',
      label:'上段冠槽收口窄边',
      carrier:true,definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:[],sourceGroups:[],
      parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
    for(const [i,{sourceGroup,sourcePrototype}] of prior.instanceRecords.entries()){
      if(sourcePrototype!==202)continue;
      const physicalId='source001/'+sourceGroup+'/'+id;
      b.placements.push(prior.placements[i]);
      b.sourceGroups.push(physicalId);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id:physicalId,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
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
  });
}

export async function upper202HeelBatches(prior=null){
  const response=await fetch(new URL('./HEEL_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-heel-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Heels(prior??await bandWingBatch(),chartIndices);
}




















