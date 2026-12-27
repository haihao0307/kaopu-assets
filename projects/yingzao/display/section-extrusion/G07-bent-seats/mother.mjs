import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.7874;
const lerp=(a,b,t)=>a+(b-a)*t;
const stations=[[0,7.5],[.1,5.7],[.3,4.35],[.6,3.45],[1,3]];

export function outerBentSeat({length,run,topBeforeCut}) {
  const local=[];
  const a=1.5,b=6.5,top=10.5;
  const add=(a,b,c,d)=>local.push([a,b,c,d]);
  add([0,b,7.5],[0,a,7.5],[0,b,top],[0,a,top]);
  add([0,a,top],[topBeforeCut,a,top],[0,b,top],[topBeforeCut,b,top]);
  for(let i=1;i<stations.length;i++){
    const [f0,z0]=stations[i-1], [f1,z1]=stations[i];
    const x0=f0*run,x1=f1*run;
    add([x0,b,z0],[x1,b,z1],[x0,a,z0],[x1,a,z1]);
    if(x0>=topBeforeCut)continue;
    const end=Math.min(x1,topBeforeCut),endZ=lerp(z0,z1,(end-x0)/(x1-x0));
    add([x0,a,z0],[end,a,endZ],[x0,a,top],[end,a,top]);
    add([end,b,endZ],[x0,b,z0],[end,b,top],[x0,b,top]);
  }
  const quads=local.concat(local.map(q=>[q[1],q[0],q[3],q[2]].map(([x,y,z])=>[length-x,y,z]))).map(q=>q.map(p=>p.map(x=>x*u)));
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  return {quads,rows,bounds:{min:[0,a*u,3*u],max:[length*u,b*u,top*u]},
    regions:null,position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

import {SeatMother} from '../G05-seats/mother.mjs';
export function bentSeatBase({left,right}){
  const z3=3*u,z4=4*u;
  const y0=1.5*u,y1=6.5*u,x0=left*u,x1=(left+1)*u,x2=(right-1)*u,x3=right*u;
  const quads=SeatMother({unit:u,arms:[[left,right,0,8]],slots:[[left,right,1.5,6.5]]}).quads
     .flatMap(q=>{
      if(q.every(p=>Math.abs(p[2]-z3)<1e-7))return [];
      if(q.every(p=>Math.abs(p[1]-y0)<1e-7)||q.every(p=>Math.abs(p[1]-y1)<1e-7)){
        if(q.some(p=>Math.abs(p[2]/u-5)<1e-7)&&q.some(p=>Math.abs(p[2]-z3)<1e-7)){
          const y=q[0][1], forward=q[1][0]>q[0][0];
          return [[x0,x1,z3],[x1,x2,z4],[x2,x3,z3]].map(([a,b,z])=>forward
            ? [[a,y,z],[b,y,z],[a,y,5*u],[b,y,5*u]]
            : [[b,y,z],[a,y,z],[b,y,5*u],[a,y,5*u]]);
        }
      }
      return [q];
    });
  quads.push([[x0,y0,z3],[x1,y0,z3],[x0,y1,z3],[x1,y1,z3]]);
  quads.push([[x2,y0,z3],[x3,y0,z3],[x2,y1,z3],[x3,y1,z3]]);
  quads.push([[x1,y0,z4],[x2,y0,z4],[x1,y1,z4],[x2,y1,z4]]);
  quads.push([[x1,y1,z3],[x1,y0,z3],[x1,y1,z4],[x1,y0,z4]]);
  quads.push([[x2,y0,z3],[x2,y1,z3],[x2,y0,z4],[x2,y1,z4]]);
  return quads;
}

export function bentSeatUpper({length,run,topBeforeCut,notchEnd,left,right}){
 const a=1.5,m=4,b=6.5,top=10.5;
 const x0=left+1,x1=right-1;
 const curves=stations.map(([f,z])=>[f*run,z]);
 const q=[];
 const add=(p,r,s,t)=>q.push([p,r,s,t]);
 const depth=(x,p)=>{
   for(let i=1;i<p.length;i++)if(x<=p[i][0]){
     const [a,b]=p[i-1],[c,d]=p[i];
     return lerp(b,d,(x-a)/(c-a));
   }
   return p.at(-1)[1];
 };
 const cut=mid=>{
   const radius=mid?.75:1.5;
   const lo=topBeforeCut+(mid?.75:0), hi=notchEnd-(mid?.75:0);
   const curve=[0,1,2,3].map(i=>{
     if(mid&&i===3)return [.84492,9.72495];
     const angle=i*Math.PI/6;
     return [radius*(1-Math.cos(angle)),top-radius*Math.sin(angle)];
   });
   const notch=curve.map(([x,z])=>[lo+x,z]).concat(curve.toReversed().map(([x,z])=>[hi-x,z]));
   return [[0,top],...notch,...notch.toReversed().map(([x,z])=>[length-x,z]),[length,top]];
 };
 const side=cut(false),mid=cut(true);
 const bottom=[...curves,[x0,3],[x1,3],...curves.toReversed().map(([x,z])=>[length-x,z])];
 const breaks=[...new Set([...side,...bottom].map(r=>r[0]))].sort((a,b)=>a-b);
 for(let i=1;i<breaks.length;i++){
   const x=breaks[i-1],y=breaks[i],h0=depth(x,side),h1=depth(y,side);
   const rise=x>=x0&&y<=x1?1:0;
   const d0=depth(x,bottom)+rise,d1=depth(y,bottom)+rise;
   add([x,a,d0],[y,a,d1],[x,a,h0],[y,a,h1]);
   add([y,b,d1],[x,b,d0],[y,b,h1],[x,b,h0]);
   add([x,b,d0],[y,b,d1],[x,a,d0],[y,a,d1]);
 }
 add([x0,a,3],[x0,b,3],[x0,a,4],[x0,b,4]);
 add([x1,b,3],[x1,a,3],[x1,b,4],[x1,a,4]);
 add([0,b,7.5],[0,a,7.5],[0,b,top],[0,a,top]);
 add([length,a,7.5],[length,b,7.5],[length,a,top],[length,b,top]);
 for(const [y0,y1,p,r] of [[a,m,side,mid],[m,b,mid,side]])for(let i=1;i<p.length;i++){
   add([...p[i-1].slice(0,1),y0,p[i-1][1]],[p[i][0],y0,p[i][1]],
       [r[i-1][0],y1,r[i-1][1]],[r[i][0],y1,r[i][1]]);
 }
 return q.map(p=>p.map(v=>v.map(x=>x*u)));
}

export function fullBentSeat(parameters) {
 const quads=bentSeatBase(parameters).concat(bentSeatUpper(parameters));
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[parameters.length*u,8*u,10.5*u]},
   regions:null,position(){throw new RangeError('No material-domain map')},
   domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
 };
}

export async function fullBentSeatBatches(){
 const response=await fetch(new URL('./full-bent-seats.native.json',import.meta.url));
 if(!response.ok)throw new Error('檐间弯翼座参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.bent-seats/1')throw new Error('Invalid bent seats document');
 return doc.definitions.map(def=>{
   const mother=fullBentSeat(def.parameters),{rows,bounds}=mother;
   const quads=mother.quads.length,id='source001/full-bent-seat/'+def.sourcePrototype;
   const batch={
     key:id,kind:'fullBentSeat',label:'檐间弯翼座',carrier:true,
     definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
     placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
     uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
     instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
     vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
   };
   batch.carrierRows.set(rows.flat());
   for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
     if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Bent seat outside source tolerance');
     batch.placements.push(transform);
     batch.sourceGroups.push(sourceGroup);
     batch.parentSourceGroups.push(sourceGroup);
     batch.instanceBounds.push(bounds);
     batch.surfaceQuads.push(quads);
     batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:def.sourcePrototype,
       sourceComplete:true,physicalConnections:null,materialVolume:null});
     batch.selectors.set([0,quads],i*2);
   }
   return batch;
 });
}
