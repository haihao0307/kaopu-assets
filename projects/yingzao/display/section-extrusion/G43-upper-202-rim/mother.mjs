import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, west=-50.99157533, shoulder=60.986756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function rimStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const roll=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  const sweep=(a,b,zA,zB,sign,label)=>{
    for(const side of [-1,1]){
      add(label,2,sign,[[a,-.5+4.5*side,zA],[b,-.5+4.5*side,zB],[b,.5+4.5*side,zB],[a,.5+4.5*side,zA]]);
    }
  };
  for(const [datum,hand] of [[125,-1],[133,1]]){
    const arc=Array.from({length:4},(_,i)=>{
      const a=i*Math.PI/6;
      return [datum+hand*3*Math.sin(a),42-3*Math.cos(a)];
    });
    for(const [i,[a,zA]] of arc.slice(0,-1).entries()){
      const [b,zB]=arc[i+1];
      sweep(a,b,zA,zB,hand,'lower radius seat rim');
    }
  }
  for(const [datum,hand] of [[122,1],[136,-1]]){
    for(const [i,[a,zA]] of roll.slice(0,-1).entries()){
      const [b,zB]=roll[i+1];
      sweep(datum+hand*a,datum+hand*b,42+zA,42+zB,-hand,'upper radius seat rim');
    }
  }

  // The face at the toe shares the continuous slope but has four
  // radial events across its width, rather than a single width step.
  for(const [start,z] of [[-43,20.09645],[-69.10462,34.15063]]){
    const y=[-5,-3.05065,-1.02538,1.02538,3.05065,5];
    const above=[1.91461,2.52442,2.83316,2.83316,2.52442,1.91461];
    const lower=y.map(x=>2.52442*Math.min(1,(5-Math.abs(x))/(5-3.05065)));
    const point=(i,h)=>[start-.30194795*h,y[i],z+h];
    for(let i=0;i+1<y.length;i++){
      add('west toe radial face margin',0,-1,[
        point(i,lower[i]),point(i+1,lower[i+1]),point(i+1,above[i+1]),point(i,above[i]),
      ]);
    }
  }
  for(const [datum,z,c,d] of [
    [-26,40,.78565,1.1839],[west-1,shoulder-6,.77457,1.166705],
  ]){
    const a=datum-d,b=datum-c,f=x=>z+.30194795*(x-datum);
    const width=1.02538,inner=3.05065;
    lip('inclined tongue inner crown',1,a,b,f(a),f(b),-width,width,-inner,inner);
    lip('inclined tongue inner crown',1,b,datum,f(b),z,-inner,inner,-3,3);
  }
  for(const side of [-1,1]){
    const left=[-11.99853,3*side,45.12616],right=[-11.99853,4*side,45.12616],high=[-11.99031,4*side,51.39616];
    add('inclined entry wall closure',0,-side,[left,right,high,high]);
  }
  lip('narrow sloping break below crown',-1,37.0695,37.4278,81.8786,81.986756,-4,4,-4,4);
  return stock;
}

export function readUpper202Rims(prior,indices){
  const stock=rimStock();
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
    const quads=charts.length,id='upper-202-rim-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202Rims',
      label:'上段两端圆边和内舌边界',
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

export async function upper202RimBatches(prior=null){
  const response=await fetch(new URL('./RIM_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-rim-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Rims(prior??await bandWingBatch(),chartIndices);
}
















