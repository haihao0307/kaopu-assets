import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';
const unit=.3579097;
const turn=127*unit;
export function miter24MouthDomains(){
  const short=27.66010,left=31.82851,right=left-10*unit;
  const rise=(x)=>6*unit+(x-14.84643)*Math.tan(Math.PI/9);
  const front=31*unit, back=41*unit;
  const farBearing=[[short,front,rise(short)],[left,front,rise(left)],
    [right,back,rise(right)],[short,back,rise(short)]];
  const arcWalls=[];
  for(const y of [32,40]){
    arcWalls.push([[26,y,11],[36,y,11],[36,y,21],[26,y,21]].map(p=>p.map(v=>v*unit)));
  }
  arcWalls.push([[26,32,11],[36,32,11],[36,40,11],[26,40,11]].map(p=>p.map(v=>v*unit)));
  for(const a of [0,1]){
    const z=a===0?6:8;
    arcWalls.push([[24.5,31,z],[37.5,31,z],[37.5,41,z],[24.5,41,z]].map(p=>p.map(v=>v*unit)));
  }
  const one=[farBearing,...arcWalls];
  const other=one.map(f=>f.map(([x,y,z])=>[turn-y,turn-x,z]).reverse());
  return [...one,...other].flatMap(q=>[q,q.slice().reverse()]);
}

export function readMiter24Mouth(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-mouth-support/1',candidates:miter24MouthDomains(),
    id:'source001/paired-mitered-seat-mouth/24',kind:'miteredSeatMouth24',label:'正交承带共用穿口与斜托 · 局部'});
}
export async function miteredSeatMouth24Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带穿口原生数据不可读');
    return r.json();
  };
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Mouth(doc,proof);
}
