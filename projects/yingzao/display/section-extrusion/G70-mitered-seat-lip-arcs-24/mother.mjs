import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';

const unit=.3579097, turn=127*unit;
export function miter24LipArcDomains(){
  const arcs=[];
  const radius=3, top=21;
  for(const [a,b] of [[26,27],[35,36]]){
    for(const [start,sign] of [[70,1],[91,-1],[101,1],[117,-1]]){
      const path=[0,Math.PI/6,Math.PI/3,Math.PI/2].map(t=>[start+sign*radius*(1-Math.cos(t)),top-radius*Math.sin(t)]);
      for(let i=0;i+1<path.length;i++){
        const [[y0,z0],[y1,z1]]=path.slice(i,i+2);
        arcs.push([[a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1]].map(q=>q.map(v=>v*unit)));
      }
    }
  }
  const mirrored=arcs.map(q=>q.map(([x,y,z])=>[turn-y,turn-x,z]).reverse());
  const runEnd=49.71685;
  const zAtEnd=19.03363;
  const slope=Math.tan(Math.PI/9);
  const plane=(x,y)=>[x,y,zAtEnd+(runEnd-y)*slope].map(v=>v*unit);
  const corner=38.071;
  const crossing=[[plane(86,corner+10),plane(96,corner),plane(96,runEnd),plane(86,runEnd)]];
  return arcs.concat(mirrored,crossing).flatMap(q=>[q,q.slice().reverse()]);
}

export function readMiter24LipArcs(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-lip-arc/1',candidates:miter24LipArcDomains(),
    id:'source001/paired-mitered-seat-lip-arcs/24',kind:'miteredSeatLipArc24',label:'正交承带四处弧肩收边 · 局部'});
}
export async function miteredSeatLipArc24Batch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带弧肩原生数据不可读');
    return r.json();
  }
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24LipArcs(doc,proof);
}
