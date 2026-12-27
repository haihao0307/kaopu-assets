import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795;
const west=-50.99157533, shoulder=60.986756, crown=88.886756;
const stem=x=>33.08020219+x*pitch;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function returnStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const flank=(y,a,b,zA,zB,hiA,hiB,label,normal=Math.sign(y))=>{
    add(label,1,normal,[[a,y,zA],[a,y,hiA],[b,y,hiB],[b,y,zB]]);
  };
  const pair=(width,...args)=>{
    for(const side of [-1,1])flank(width*side,...args);
  };
  const wall=(x,dir,a,b,z0,z1,label)=>{
    add(label,0,dir,[[x,a,z0],[x,b,z0],[x,b,z1],[x,a,z1]]);
  };
  // Both outside tapered returns use the same height stations and
  // socket width. The western return mirrors the eastern axial reference.
  for(const [datum,sign,z] of [[147,1,48],[west,-1,shoulder]]){
    for(const [a,b,za,zb,roofA,roofB] of [
      [0,1.5,2,2,15,15],[1.5,2,0,0,15,15],[2,3.5,0,0,2,2],
      [3.5,4.74275,0,0,15,15],[4.74275,10.54275,0,2,15,15],
      [10.54275,15.74275,2,15,15,15],
    ]){
      if(sign>0)pair(5,datum+a,datum+b,z+za,z+zb,z+roofA,z+roofB,'outer tapered return');
      else pair(5,datum-b,datum-a,z+zb,z+za,z+roofB,z+roofA,'outer tapered return');
    }
  }
  // Axial rounded bearing shoulders keep the measured top trace and the radius-three lower return.
  const arc=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3-3*Math.cos(a),3*Math.sin(a)];
  });
  const profile=(stations,x)=>{
    const i=stations.findIndex(p=>p[0]>=x-1e-9);
    if(i<1)return stations[Math.max(0,i)][1];
    const [[a,b],[c,d]]=stations.slice(i-1,i+1);
    return b+(d-b)*(x-a)/(c-a);
  };
  const eastSurvey=[[0,0],[.2601,1.5122],[.9463,2.8846],[2,4]];
  const bearing=(a,b,z)=>{
    const lo=[...arc.map(([x,h])=>[a+x,z-h]),...arc.map(([x,h])=>[b-x,z-h]).reverse()];
    const hi=[
      ...eastSurvey.map(([x,h])=>[a+x,z+h]),[a+2,z+6],[b-2,z+6],
      ...eastSurvey.map(([x,h])=>[b-x,z+h]).reverse(),
    ];
    const events=[...new Set([...lo,...hi].map(([x])=>x))].sort((x,y)=>x-y);
    for(const [i,x] of events.slice(0,-1).entries()){
      const y=events[i+1],hA=x===b-2?z+4:profile(hi,x),hB=y===a+2?z+4:profile(hi,y);
      pair(4,x,y,profile(lo,x),profile(lo,y),hA,hB,'rounded bearing cheek');
    }
  };
  bearing(122,136,42);
  for(const [a,b,z,raised] of [[122,124,42,false],[134,136,63,true],[west+11,west+13,shoulder+15,false]]){
    for(const [i,[x,h]] of eastSurvey.slice(0,-1).entries()){
      const [y,j]=eastSurvey[i+1];
      if(raised)pair(5,b-y,b-x,50,50,z+j,z+h,'foot upper shoulder return');
      else pair(5,a+x,a+y,z+h,z+j,z+6,z+6,'foot upper shoulder return');
    }
  }
  const westStop=-32.1206;
  pair(5,west+13,westStop,shoulder,shoulder,shoulder+21,shoulder+21,'west elevated back');
  pair(5,west+11,west+13,shoulder,shoulder,shoulder+15,shoulder+15,'west raised bearing cheek');
  pair(5,west+10,west+11,shoulder+2,shoulder,shoulder+15,shoulder+15,'west raised bearing cheek');
  pair(5,west+11,west+11.5,shoulder+2,shoulder+2,shoulder+15,shoulder+15,'west raised bearing cheek');
  pair(5,westStop,-25,shoulder,stem(-25)+37.6053147,shoulder,shoulder,'west sloped lip');
  pair(5,111,118.9602,stem(111),69,69,69,'standing midlevel shoulder');
  pair(5,37,49.4118,stem(37),48,48,48,'sloped midlevel lower shoulder');
  pair(5,49.4118,57,48,48,48,stem(57),'sloped midlevel lower shoulder');
  pair(4,52,59.8884,70.68551689+52*pitch,70.68551689+59.8884*pitch,crown,crown,'lower roof slot cheek');
  for(const [x,d] of [[27,1],[37,-1],[57,1],[67,-1],[85,1],[95,-1]])wall(x,d,-5,5,27,31,'narrow lower seat');
  wall(67,-1,-5,5,53,53.3107,'short collar shoulder');
  wall(111,-1,-5,5,stem(111),69.0226,'east lower bearing closure');
  wall(148,1,-5,5,36,42,'east rounded bearing anchor');
  wall(72,-1,-4,5,crown+10,crown+15,'upper slot crown lip');
  wall(72,-1,-5,-4,crown,92.4258,'upper slot low cheeks');
  wall(72,-1,4,5,crown,92.4258,'upper slot low cheeks');
  wall(-12,1,-9,-3,44,50,'central entry foot');
  wall(-12,1,3,9,44,50,'central entry foot');
  wall(-12,1,-3,3,45.1262,50,'central entry foot');
  flank(3,85,95,53,53,63,63,'asymmetric shoulder reduction');
  flank(-34.9859,111,121,36,36,42,42,'asymmetric outer shoulder');
  return stock;
}

export function readUpper202Returns(prior,indices){
  const stock=returnStock();
  const parts=[indices.filter(i=>stock[i].axis===0),indices.filter(i=>stock[i].axis!==0)];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper slot and foot boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-return-'+(index+1);
    const b={key:'source001/'+id,kind:index===0?'upper202ReturnEndWalls':'upper202ReturnSides',
      label:index===0?'上段窄座与台阶端壁':'上段对称收坡端与侧肩',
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

export async function upper202ReturnBatches(prior=null){
  const response=await fetch(new URL('./RETURN_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-return-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Returns(prior??await bandWingBatch(),chartIndices);
}







