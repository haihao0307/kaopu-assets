import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';
import {doubleShoulderSection} from '../G59-diagonal-cross-213/section.mjs';

const unit=.3579097;
export function miter24FloorDomains(){
  const rect=(a,b,c,d,z,sign)=>{
    const face=[[a,c,z],[b,c,z],[b,d,z],[a,d,z]].map(p=>p.map(v=>unit*v));
    return sign>0?face:face.reverse();
  };
  const project=q=>q.map(([x,y,z])=>[127*unit-y,127*unit-x,z]).reverse();
  const floorLimb=[rect(16,26,91,101,6,-1),rect(36,107,91,101,6,-1)];
  const rootFoot=rect(25,37,29,43,0,-1);
  const seatBed=rect(26,36,27,45,6,1);
  const skirts=[rect(26,36,20,91,6,-1),rect(26,36,101,111,6,-1)];
  const slots=[[10,31],[41,60],[70,91],[101,117]];
  const innerLips=slots.flatMap(([a,b])=>{
    const edge=doubleShoulderSection({first:0,last:127,recessStart:a,recessEnd:b,radius:3,crest:21,
      footRise:9,firstRun:20,lastRun:16,firstSteps:5,lastSteps:4}).slice(1,9);
    const walls=[27,35].flatMap(x=>edge.slice(1).flatMap(([u,v],i)=>{
      const [y,z]=edge[i];
      const q=[[x,y,z],[x,u,v],[x,u,21],[x,y,21]].map(p=>p.map(n=>n*unit));
      return [q,q.slice().reverse()];
    }));
    return [rect(27,35,a,b,21,1),...walls];
  });
  return [...floorLimb,rootFoot,project(rootFoot),seatBed,project(seatBed),...skirts,...innerLips,...innerLips.map(project)];
}

export function readMiter24Floor(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-floor-support/1',candidates:miter24FloorDomains(),
    id:'source001/paired-mitered-seat-floors/24',kind:'miteredSeatFloor24',label:'正交承带共用托底与足座 · 局部'});
}
export async function miteredSeatFloor24Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交足座原生数据不可读');
    return r.json();
  };
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Floor(doc,proof);
}
