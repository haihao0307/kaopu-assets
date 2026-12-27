import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const stepOrigins=[[6.69540,4.72440],[21.16732,12.99213],[35.08269,21.25983]];
const seatY=9.83910;
const unit=.3937008;

function supportOutline(seat,left) {
  const stepZ=21*unit, path=[[left,0]];
  const curvedSeat=seat.slice(9).concat(seat.slice(0,5));
  for(const [i,[x,z]] of stepOrigins.entries()){
    const base=i*stepZ;
    const overhang=x+7.08661+12*unit;
    path.push([overhang-16*unit,base]);
    for(let k=1;k<=4;k++){
      const a=4-k;
      path.push([overhang-16*unit*(a*(a+1)/20),base+9*unit*k*(k+1)/20]);
    }
    path.push([overhang,z+seat[9][1]]);
    path.push(...curvedSeat.map(([u,v])=>[x+u,z+v]));
  }
  path.push([52.30425,24.80314],[54.5877,25.59054],[56.635,30.70864]);
  const [topX,topZ]=stepOrigins.at(-1);
  path.push(...seat.slice(5,10).reverse().map(([u,v])=>[topX+u,topZ+stepZ+v]),[left,33.070864]);
  return path;
}

export function seat213BodyDomains(outline) {
  const start=9.44541,end=13.38243;
  const low=supportOutline(outline,1.97958),high=supportOutline(outline,1.95742);
  const caps=[[low,start,-1],[high,end,1]].flatMap(([profile,y,sign])=>
    profileExtrusion({axis:1,range:[y-1,y],outline:profile},I).filter(d=>d.kind==='cap')
      .map(d=>uv.map(p=>d.position(...p))).filter(q=>q[0][1]===y).map(q=>{
        const yNormal=(q[1][2]-q[0][2])*(q[2][0]-q[0][0])-(q[1][0]-q[0][0])*(q[2][2]-q[0][2])
          +(q[2][2]-q[0][2])*(q[3][0]-q[0][0])-(q[2][0]-q[0][0])*(q[3][2]-q[0][2]);
        return yNormal*sign>0?q:q.reverse();
      }));
  const sides=low.flatMap(([x,z],i)=>{
    const j=(i+1)%low.length;
    const [u,v]=low[j],[s,t]=high[j],[p,q]=high[i];
    const face=[[x,start,z],[u,start,v],[s,end,t],[p,end,q]];
    return [face,face.slice().reverse()];
  });
  const boards=[...(Array.from({length:3},(_,i)=>{
    const x=[12.2072,26.6791,40.5945][i],z=i*21*unit;
    return [[0,11.425,z],[1.95742,end,z],[x,end,z],[x,start,z],[1.97958,start,z]];
  })), [[0,11.425,33.070864],[1.97958,start,33.070864],[41.3819,start,33.070864],
    [41.3819,end,33.070864],[1.95742,end,33.070864]]];
  const toe=boards.flatMap(rim=>{
    const [a,b,c,d,e]=rim;
    const q=[b,c,d,e],t=[a,b,e,e];
    return [q,q.slice().reverse(),t,t.slice().reverse()];
  });
  const deck=[];
  const addBoth=q=>deck.push(q,q.slice().reverse());
  const head=11.425;
  const deckStart=(z,x)=>{
    const nose=[[0,head,z],[1.95742,end,z],[1.97958,start,z],[1.97958,start,z]];
    addBoth(nose);
    addBoth([[1.97958,start,z],[x,start,z],[x,end,z],[1.95742,end,z]]);
  };
  for(const [i,[x,z]] of stepOrigins.entries()){
    const h=z+outline[4][1],u=x+outline[4][0],v=x+outline[5][0];
    deckStart(h,u);
    addBoth([[u,seatY,h],[v,seatY,h],[v,seatY+3.1496,h],[u,seatY+3.1496,h]]);
    if(i===2){
      const b=v+.59055;
      deckStart(h,42.6026);
      addBoth([[v,start,h],[b,start,h],[b,end,h],[v,end,h]]);
    }
  }
  const noseTop=33.070864;
  for(const [edge,y] of [[1.97958,start],[1.95742,end]]){
    addBoth([[0,head,0],[edge,y,0],[edge,y,noseTop],[0,head,noseTop]]);
  }
  return [...caps,...sides,...toe,...deck];
}

export function seat213Base(transform){
  const frame=transform.slice();
  const origin=[stepOrigins[0][0],seatY,stepOrigins[0][1]];
  for(let i=0;i<3;i++)frame[12+i]-=origin.reduce((v,p,a)=>v+p*frame[a*4+i],0);
  return frame;
}

export function readSeat213Body(stock,proof){
  if(stock.schema!=='kaopu.001-diagonal-seat-returns/1'||proof.schema!=='kaopu.001-stepped-diagonal-seat/1'
    ||proof.sourceComplete!==false||stock.definitions[0].instances.length!==8
    ||!(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶承座原生范围不一致');
  const doc=stock.definitions[0],candidates=seat213BodyDomains(doc.outline);
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('三阶承座边界选择失败');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const id='source001/stepped-diagonal-seat/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096),selectors=new Float32Array(16);
  carrierRows.set(rows.flat());
  const records=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('三阶承座原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(r=>seat213Base(r.transform));
  return {key:id,kind:'steppedDiagonalSeat213',label:'三阶承座共用升层与曲肩 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
    surfaceQuads:records.map(()=>quads),instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 213',instances:8}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function steppedDiagonalSeat213Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶承座原生数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readSeat213Body(stock,proof);
}
