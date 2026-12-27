import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);

function saddle({length,width,rim,well,lower}) {
  const charts=[];
  const add=(q,n)=>charts.push(dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),n)>=0?q:[q[1],q[0],q[3],q[2]]);
  for(let i=1;i<lower.length;i++){
    const [x,z]=lower[i-1],[next,h]=lower[i];
    add([[x,0,z],[next,0,h],[next,width,h],[x,width,z]],[h-z,0,x-next]);
  }
  const trough=[[0,rim],[width/2,well],[width,rim]];
  for(let i=1;i<trough.length;i++){
    const [y,z]=trough[i-1],[next,h]=trough[i];
    add([[0,y,z],[length,y,z],[length,next,h],[0,next,h]],[0,z-h,next-y]);
    for(const [x,bottom,sign] of [[0,lower[0][1],-1],[length,lower.at(-1)[1],1]]) {
      add([[x,y,bottom],[x,next,bottom],[x,next,h],[x,y,z]],[sign,0,0]);
    }
  }
  const outline=[...lower,[length,rim],[0,rim]];
  const caps=profileExtrusion({axis:1,range:[0,width],outline},I).filter(d=>d.kind==='cap');
  for(const [i,d] of caps.entries()){
    add([[0,0],[1,0],[1,1],[0,1]].map(pair=>d.position(...pair)),[0,i%2===0?-1:1,0]);
  }
  const rows=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  return {rows,bounds:{min:[0,0,0],max:[length,width,rim]},regions:null,
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    position(){throw new RangeError('No native material-domain map')}};
}

export function readSaddles(doc){
  if(doc.schema!=='kaopu.001-roof-saddle/1'||doc.sourcePrototype!==300||doc.instances.length!==6) {
    throw new Error('Invalid roof saddle data');
  }
  const {instances}=doc,mother=saddle(doc.shape),{rows,bounds}=mother;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  const quads=mother.domains().length,id='source001/roof-saddle/300';
  carrierRows.set(rows.flat());
  for(let i=0;i<instances.length;i++) selectors.set([0,quads],i*2);
  const sourceGroups=instances.map(r=>r.sourceGroup);
  return {key:id,kind:'roofSaddle',label:'檐架折肩槽顶构件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:instances.map(r=>r.transform),sourceGroups,parentSourceGroups:sourceGroups,
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 300',instances:instances.length}],
    instanceRecords:sourceGroups.map(sourceGroup=>({id:'source001/'+sourceGroup,sourceGroup,
      sourcePrototype:300,sourceComplete:true,physicalConnections:null,materialVolume:null})),
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function roofSaddleBatch(){
  const response=await fetch(new URL('./saddles.native.json',import.meta.url));
  if(!response.ok) throw new Error('300 族槽顶构件读取失败');
  return readSaddles(await response.json());
}
