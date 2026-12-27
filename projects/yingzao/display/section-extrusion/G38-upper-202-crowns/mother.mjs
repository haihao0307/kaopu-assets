import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, shoulder=60.986756, west=-50.99157533;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function crownStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const xWall=(label,x,dir,a,b,z,w)=>{
    add(label,0,dir,[[x,a,z],[x,b,z],[x,b,w],[x,a,w]]);
  };
  const roll=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  for(const [datum,side,z] of [[136,-1,63],[west+11,1,shoulder+15]]){
    for(const [i,[a,h]] of roll.slice(0,-1).entries()){
      const [b,j]=roll[i+1];
      lip('radius rise over bearing crown',side,datum+side*a,datum+side*b,z+h,z+j,-5,5,-5,5);
    }
  }
  for(const [datum,sign,z] of [[147,1,48],[west,-1,shoulder]]){
    lip('top taper to center crest',sign,datum+sign*15.74275,datum+sign*20,z+15,z+13.143056,-5,5,0,0);
  }
  const transverse={sideOuter:21.9859,sideInner:8};
  for(const [a,b,hA,hB] of [[111,116,0,1],[116,121,1,0]]){
    const range=h=>[-transverse.sideOuter+.19076*h,-transverse.sideInner-.19076*h];
    lip('asymmetric wing crest to shoulder',1,a,b,39+1.448889*hA,39+1.448889*hB,...range(hA),...range(hB));
  }
  for(const [a,b] of [[-5,-4],[4,5]]){
    lip('upper slot internal return',-1,-25,-15,102.9774,102.9774,a,b,a,b);
  }
  xWall('short inner notch',-15,-1,4,5,50.4874,61);
  xWall('short inner notch',-15,-1,-5,-4,51,61);
  const lowerSole=[
    [-10.3771,29.21054],[-8.65873,28.20781],[-6.7073,28.595],
    [-5.3173,27.6088],[-3.7032,27.0618],[-2,27],
  ];
  for(const [i,[a,z]] of lowerSole.slice(0,-1).entries()){
    const [b,w]=lowerSole[i+1];
    lip('lower irregular tongue sole',-1,a,b,z,w,-5,5,-5,5);
  }
  return stock;
}

export function readUpper202Crowns(prior,indices){
  const stock=crownStock();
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
    const quads=charts.length,id='upper-202-crown-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202Crowns',
      label:'上段圆肩承顶与收坡端顶',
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

export async function upper202CrownBatches(prior=null){
  const response=await fetch(new URL('./CROWN_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-crown-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Crowns(prior??await bandWingBatch(),chartIndices);
}











