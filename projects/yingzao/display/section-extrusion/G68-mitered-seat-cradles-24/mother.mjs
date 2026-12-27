import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';

const unit=.3579097;
const turn=127*unit;
const axes=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const samples=[[0,0],[1,0],[1,1],[0,1]];

export function cradleCutDomains({center=[31,36],base=0,scale=unit}={}){
  const outer=[8,9], through=5, opening=4;
  const low=4, blade=6, high=10, pocket=11, crown=21;
  const [x,y]=center;
  const domains=[];
  function cap(axis,at,lowAxis,origin,outline){
    const elevation=at*scale;
    const raw=profileExtrusion({axis,range:[elevation-scale,elevation],
      outline:outline.map(([d,z])=>[(d+origin)*scale,(z+base)*scale])},axes);
    for(const patch of raw.filter(d=>d.kind==='cap')){
      const q=samples.map(p=>patch.position(...p));
      if(q[0][axis]!==elevation)continue;
      domains.push(lowAxis?q.reverse():q);
    }
  }
  const skirt=(edge)=>[[-edge,low],[edge,low],[edge,high],[through,high],
    [through,blade],[-through,blade],[-through,high],[-edge,high]];
  for(const sign of [-1,1]){
    cap(0,x+sign*outer[0],sign<0,y,skirt(outer[1]));
    cap(1,y+sign*outer[1],sign<0,x,skirt(outer[0]));
    const cheek=[[-outer[1],blade],[outer[1],blade],[outer[1],high],[through,high],[through,crown],
      [opening,crown],[opening,pocket],[-opening,pocket],[-opening,crown],[-through,crown],
      [-through,high],[-outer[1],high]];
    cap(0,x+sign*through,sign>0,y,cheek);
  }
  function rect(a,b,c,d,z){
    domains.push([[a,c,z],[b,c,z],[b,d,z],[a,d,z]].map(([u,v,w])=>[u*scale,v*scale,(w+base)*scale]));
  }
  for(const [a,b] of [[x-outer[0],x-through],[x+through,x+outer[0]]]){
    for(const [c,d] of [[y-outer[1],y-through],[y+through,y+outer[1]]])rect(a,b,c,d,high);
    rect(a,b,y-through,y+through,blade);
  }
  return domains;
}

export function miter24CradleDomains(){
  const domains=cradleCutDomains();
  const x=31, through=5;
  for(const [a,b] of [[x-through,x-through+1],[x+through-1,x+through]]){
    for(const [c,d] of [[73,88],[104,114]])domains.push([[a,c,18],[b,c,18],[b,d,18],[a,d,18]].map(p=>p.map(v=>v*unit)));
  }
  const mirror=domains.map(q=>q.map(([a,b,z])=>[turn-b,turn-a,z]).reverse());
  return domains.concat(mirror).flatMap(q=>[q,q.slice().reverse()]);
}

export function readMiter24Cradles(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-cradle-support/1',candidates:miter24CradleDomains(),
    id:'source001/paired-mitered-seat-cradles/24',kind:'miteredSeatCradle24',label:'正交承带足座与穿口围肩 · 局部'});
}
export async function miteredSeatCradle24Batch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带围肩原生数据不可读');
    return r.json();
  }
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Cradles(doc,proof);
}
