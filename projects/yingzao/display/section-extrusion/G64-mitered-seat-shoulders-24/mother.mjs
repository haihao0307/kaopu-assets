import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';
import {pairedReturnStations} from '../G42-double-wing-crowns/mother.mjs';

const unit=.3579097,turn=127*unit;
const recesses=[[10,31],[41,60],[70,91],[101,117]];
export function miter24ShoulderDomains(){
  const slots=recesses.flatMap(([start,end])=>{
    const rows=[26,31,36].map((x,i)=>
      pairedReturnStations(start,end,21,3,i===1,.1907,.0511).map(([y,z])=>[x*unit,y*unit,z*unit]));
    const curved=rows.slice(1).flatMap((row,j)=>row.slice(1).map((_,i)=>[rows[j][i],row[i],row[i+1],rows[j][i+1]]));
    const lips=[0,7].flatMap(i=>{
      const [a,b,c]=rows.map(row=>row[i]);
      const m=[b[0],a[1],21*unit];
      return [[a,m,b],[m,c,b]].map(t=>[...t,t[2]]);
    });
    return [...curved,...lips];
  });
  const mirror=slots.map(q=>q.map(([x,y,z])=>[turn-y,turn-x,z]).reverse());
  return [...slots,...mirror].flatMap(q=>[q,q.slice().reverse()]);
}

export function readMiter24Shoulders(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-shoulder-support/1',candidates:miter24ShoulderDomains(),
    id:'source001/paired-mitered-seat-shoulder/24',kind:'miteredSeatShoulder24',label:'正交承带圆肩过渡 · 局部'});
}
export async function miteredSeatShoulder24Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带圆肩原生数据不可读');
    return r.json();
  };
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Shoulders(doc,proof);
}
