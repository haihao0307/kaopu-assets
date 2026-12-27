import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795, web=81.986756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function transitionStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const flank=(label,y,a,b,loA,hiA,loB,hiB)=>{
    add(label,1,Math.sign(y),[[a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB]]);
  };
  const wall=(label,x,dir,r,z,w)=>{
    add(label,0,dir,[[x,-r,z],[x,r,z],[x,r,w],[x,-r,w]]);
  };
  // The upper web has a narrow offset seat: the outside return and
  // the inside waist do not have the same width at the first event.
  const datum=37, joint=37.06948, waist=37.230864, stop=37.42779;
  const z=x=>web+(x-stop)*pitch;
  for(const [a,b,yA,yB] of [
    [datum,joint,-5,-3.37566],
    [joint,waist,4,.396767],
    [waist,stop,.396767,5],
  ])lip('offset underside channels',-1,a,b,z(a),z(b),-5,yA,-5,yB);
  for(const [x,dir] of [[-25,1],[-15,-1]])wall('upper stepped bridge ledge',x,dir,4,web,82);
  for(const y of [-4,4]){
    const a=37.03681,b=37.06948,c=37.42779;
    flank('web mouth upper trace',y,a,b,web,web,z(b),web);
    flank('web mouth upper trace',y,b,c,z(b),web,web,web);
    const d=-11.99853,e=-11.99031,f=(x)=>45.12616+(x-d)*pitch;
    flank('lower entry throat margin',y,d,e,45.12616,45.12616,f(e),51.39616);
  }
  return stock;
}

export function readUpper202Transitions(prior,indices){
  const stock=transitionStock();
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
    const quads=charts.length,id='upper-202-transition-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202Transitions',
      label:'上段中槽错口过渡',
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

export async function upper202TransitionBatches(prior=null){
  const response=await fetch(new URL('./TRANSITION_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-transition-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Transitions(prior??await bandWingBatch(),chartIndices);
}


















