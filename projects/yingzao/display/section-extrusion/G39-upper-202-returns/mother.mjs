import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, west=-50.99157533, shoulder=60.986756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function endReturnStock(){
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
  const roll=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  for(const [datum,side,z,bands] of [
    [136,-1,42,[[-4,4]]],[122,1,42,[[-4,4]]],
    [-14,1,40,[[-5,-3],[3,5]]],[west+11,1,shoulder-6,[[-5,-3],[3,5]]],
  ]){
    for(const [i,[a,h]] of roll.slice(0,-1).entries()){
      const [b,j]=roll[i+1];
      for(const [y0,y1] of bands)lip('inner bearing rim rise',side,datum+side*a,datum+side*b,z+h,z+j,y0,y1,y0,y1);
    }
  }
  for(const [a,b] of [[-5,-4],[4,5]])lip('narrow shoulder shelf',1,125,133,39,39,a,b,a,b);
  for(const y of [-5,5]){
    const a=37,b=57,mid=49.4118,lo=44.2523517,hi=50.29127;
    const topMid=48+(hi-48)*(mid-a)/(b-a);
    const lowMid=lo+(48-lo)*(mid-a)/(b-a);
    flank('short sloping overlap lip',y,a,mid,48,48,48,topMid);
    flank('short sloping overlap lip',y,mid,b,48,topMid,hi,hi);
    flank('short sloping overlap lip',y,a,mid,lo,lo,lowMid,48);
    flank('short sloping overlap lip',y,mid,b,lowMid,48,48,48);
  }
  // Both west-toe ends share the same short sloping exit plane and width break.
  // A neighboring stiffener restricts the upper width at this interface.
  for(const [a,z] of [[-43,20.09645],[-69.10462,34.15063]]){
    const lower=[a,z],upper=[a-.76225,z+2.52442];
    add('west toe sloping end wall',0,-1,[
      [lower[0],-5,lower[1]],[lower[0],5,lower[1]],
      [upper[0],3.05065,upper[1]],[upper[0],-3.05065,upper[1]],
    ]);
  }
  for(const [datum,z,k] of [[-26,40,.78565],[west-1,shoulder-6,.77457]]){
    const tip=datum-k,rise=z-k*.30194795;
    lip('west opening crown corner',1,tip,datum,rise,z,3.05065,3.05065,-3,5);
    lip('west opening crown corner',1,tip,datum,rise,z,-3.05065,-3.05065,-5,3);
  }
  return stock;
}

export function readUpper202EndReturns(prior,indices){
  const stock=endReturnStock();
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
    const quads=charts.length,id='upper-202-end-return-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202EndReturns',
      label:'上段下坡薄舌与内承座折返',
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

export async function upper202EndReturnBatches(prior=null){
  const response=await fetch(new URL('./END_RETURN_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-end-return-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202EndReturns(prior??await bandWingBatch(),chartIndices);
}












