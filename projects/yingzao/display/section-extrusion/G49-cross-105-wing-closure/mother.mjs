import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const halfWidth=1.78937;
const radius=1.07362;
const ridgeNarrowing=.068268;
const ridgeDropCorrection=.018289;
const width=2*halfWidth;
const mouth=[15.03070,17.89371];

function faceWithSign(q,axis,sign) {
  const a=q[1].map((x,i)=>x-q[0][i]), b=q[2].map((x,i)=>x-q[0][i]);
  const n=a[(axis+1)%3]*b[(axis+2)%3]-a[(axis+2)%3]*b[(axis+1)%3];
  return n*sign>=0?q:q.reverse();
}
function triangle(a,b,c) { return (b[0]-a[0])*(c[1]-a[1])>=0?[a,b,c,c]:[a,c,b,b]; }

export function wingBoundaryRemainders({left,base}) {
  if(![left,base].every(Number.isFinite))throw Error('横翼槽口原位无效');
  const right=left+width, ridge=left+halfWidth, top=base+5.36810;
  const faces=[];
  const shoulder=[7.157486,14.672836,18.251572,25.766922];
  for(const [j,datum] of shoulder.entries()){
    const direction=j%2===0?1:-1;
    const stations=Array.from({length:4},(_,i)=>{
      const ang=Math.PI*i/6;
      const dx=radius*(1-Math.cos(ang)), height=radius*Math.sin(ang);
      const edge=[datum+direction*dx,top-height];
      const peak=[datum+direction*(radius/2+dx/2+(i===3?ridgeNarrowing:0)),top-height/2-(i===3?ridgeDropCorrection:0)];
      return {edge,peak};
    });
    const first=stations[0], p0=[ridge,...first.peak];
    faces.push(triangle([left,...first.edge],[right,...first.edge],p0));
    for(const x of [left,right]){
      for(let i=1;i<stations.length;i++){
        const {edge:a,peak:b}=stations[i-1],{edge:c,peak:d}=stations[i];
        const q=faceWithSign([[x,...a],[ridge,...b],[ridge,...d],[x,...c]],2,1);
        faces.push(q);
      }
    }
  }
  for(const [a,b] of [[shoulder[1],mouth[0]],[mouth[1],shoulder[2]]]){
    faces.push([[left,a,top],[right,a,top],[right,b,top],[left,b,top]]);
  }
  const sole=[[left,10.73622,base],[right,10.73622,base],[right,22.18819,base],[left,22.18819,base]];
  faces.push(faceWithSign(sole,2,-1));
  for(const [x,sign] of [[left,-1],[right,1]]){
    const [a,b]=mouth, hi=base+halfWidth;
    faces.push(faceWithSign([[x,a,base],[x,b,base],[x,b,hi],[x,a,hi]],0,sign));
  }
  return faces;
}

export async function crossingWingClosureBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('横翼开槽参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./closure.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-wing-closure/1'||doc.sourceComplete!==false||
      doc.wings.length!==2||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('横翼连续边界原生范围不一致');
  const candidates=doc.wings.flatMap(wingBoundaryRemainders);
  const faces=doc.selected.map(([i,alternate])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(alternate))throw Error('横翼边界段无效');
    return alternate?[q[1],q[2],q[3],q[0]]:q;
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-wing-continuation',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('横翼开槽边界原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-wing-continuation`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingWingClosure',label:'外侧横翼槽口与圆弧收边 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
