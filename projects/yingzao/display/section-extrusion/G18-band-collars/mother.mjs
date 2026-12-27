import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandUndersideBatch} from '../G15-bands/mother.mjs';

const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const vec=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function commonCollar(){
  const faces=[];
  const add=(quad,axis,sign)=>{
    const [a,b,c,d]=quad;
    const n0=cross(vec(b,a),vec(c,a)), n1=cross(vec(c,a),vec(d,a));
    const direction=n0[axis]+n1[axis];
    if(Math.abs(direction)<1e-9)throw new Error('Invalid collar face orientation');
    faces.push((Math.sign(direction)===sign?quad:[b,a,d,c]).map(q=>q.map(x=>x*unit)));
  };
  const xFace=(x,sign,a,b,z0,z1)=>add([[x,a,z0],[x,b,z0],[x,b,z1],[x,a,z1]],0,sign);
  const yFace=(y,sign,a,b,z0,z1)=>add([[a,y,z0],[a,y,z1],[b,y,z1],[b,y,z0]],1,sign);
  const cx=-5.24815843,cy=20.87589569,r=5.24962382;
  const start=Math.atan2(21-cy,-cx),stop=Math.atan2(25-cy,-2-cx);
  const crown=[[0,21],...[1,2].map(i=>{
    const a=start+(stop-start)*i/3;
    return [-cx-r*Math.cos(a),cy+r*Math.sin(a)];
  }),[2,25],[2,27]];
  // The central source stations are the narrow counterpart to the four
  // radius-3 chord samples at either side of a raised ridge.
  const wing=[0,1,2,3].map(i=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),21-3*Math.cos(a)];
  });
  const narrowed=[[-.19072,19.448889],...[1,2,3].map(i=>{
    const a=i*Math.PI/6;
    return [1.5*Math.sin(a),21-1.5*Math.cos(a)];
  })];
  for(const sx of [-1,1]){
    const end=sx<0?12:110,band=sx<0?60:64;
    for(let i=0;i+1<crown.length;i++){
      const [a,z0]=crown[i],[b,z1]=crown[i+1];
      const m=end-sx*a,n=end-sx*b;
      add([[m,-4,z0],[m,4,z0],[n,4,z1],[n,-4,z1]],0,sx);
    }
    for(const [a,b] of [[-5,-4],[4,5]])xFace(band,-sx,a,b,21,27);
  }
  for(const sy of [-1,1]){
    for(let i=0;i+1<crown.length;i++){
      const [a,z0]=crown[i],[b,z1]=crown[i+1];
      const m=sy*(36-a),n=sy*(36-b);
      add([[60,m,z0],[64,m,z0],[64,n,z1],[60,n,z1]],1,sy);
    }
  }
  for(const c of [32,90])for(const sx of [-1,1]){
    const seat=c+5*sx,mid=c+6.5*sx,out=c+8*sx;
    const span0=Math.min(seat,out),span1=Math.max(seat,out),
      inset0=Math.min(mid,out),inset1=Math.max(mid,out);
    for(const sy of [-1,1]){
      yFace(5*sy,-sy,span0,span1,8,10);
      yFace(5*sy,-sy,inset0,inset1,6,8);
      for(const side of [-1,1]){
        const base=side<0?8:18;
        for(let i=0;i+1<wing.length;i++){
          const [a,z0]=wing[i],[b,z1]=wing[i+1],
            [c0,w0]=narrowed[i],[c1,w1]=narrowed[i+1];
          add([[seat,sy*(base+side*a),z0],[seat,sy*(base+side*b),z1],
               [c,sy*(base+side*c1),w1],[c,sy*(base+side*c0),w0]],2,1);
        }
      }
    }
    for(const dir of [-1,1])xFace(mid,dir,-5,5,6,8);
  }
  // Last narrow arc borders on either side of the stepped side plates.
  // Both axes use the same radius-3 section and four source chord stations.
  for(const [center,dir] of [[15,-1],[23,1],[99,-1],[107,1]]){
    for(const y of [-5,4])for(let i=0;i+1<wing.length;i++){
      const [a,z0]=wing[i],[b,z1]=wing[i+1];
      add([[center+dir*a,y,z0],[center+dir*a,y+1,z0],
           [center+dir*b,y+1,z1],[center+dir*b,y,z1]],2,1);
    }
  }
  for(const [center,dir] of [[-33,-1],[-8,1],[8,-1],[33,1]]){
    for(const x of [57,66])for(let i=0;i+1<wing.length;i++){
      const [a,z0]=wing[i],[b,z1]=wing[i+1];
      add([[x,center+dir*a,z0],[x+1,center+dir*a,z0],
           [x+1,center+dir*b,z1],[x,center+dir*b,z1]],2,1);
    }
  }
  for(const [end,dir] of [[26,-1],[96,1]]){
    for(const y of [-5,4])for(let i=0;i<3;i++){
      const [a,z0]=crown[i],[b,z1]=crown[i+1];
      add([[end+dir*a,y,z0],[end+dir*a,y+1,z0],
           [end+dir*b,y+1,z1],[end+dir*b,y,z1]],0,dir);
    }
  }
  return {bounds:{min:[12*unit,-36*unit,6*unit],max:[110*unit,36*unit,27*unit]},
    regions:null,position(){throw new Error('Partial crown collar boundaries');},
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}
export function readBandCollarBatch(prior){
  const mother=commonCollar(),key='band-crown-collars',quads=mother.domains().length,count=prior.placements.length;
  if(count!==92)throw new Error('Unexpected collar scope');
  const b={key:'source001/band-crown-collars',kind:'bandCrownCollars',label:'共用翼冠弧过渡及座口回贴',carrier:true,
    definitions:[{id:key,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:prior.placements,sourceGroups:[],parentSourceGroups:prior.parentSourceGroups,
    instanceBounds:[],surfaceQuads:[],uiEntries:[{first:0,key,label:'共用翼冠弧过渡及座口回贴',instances:count}],
    instanceRecords:[]};
  for(const r of prior.instanceRecords){
    const {sourcePrototype,sourceGroup}=r,id=`source001/${sourceGroup}/band-crown-collar`;
    b.sourceGroups.push(id);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
  }
  b.selectors=new Float32Array(count*2);
  for(let i=0;i<count;i++)b.selectors[2*i+1]=quads;
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(mother.rows.flat());
  b.usedDefinitionRows=mother.rows.length;
  b.definitionVariableBytes=mother.rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}
export async function bandCrownCollarBatch(){
  return readBandCollarBatch(await bandUndersideBatch());
}

