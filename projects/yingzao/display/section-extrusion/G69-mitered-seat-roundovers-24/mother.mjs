import {packMiter24} from '../G61-mitered-seat-upper-24/mother.mjs';
const unit=.3579097, turn=127*unit;

export function footingRoundoverDomains([x,y],base=0){
  const section=[[0,0],[.2601,1.512195],[.9463,2.884596],[2,4]];
  const ring=section.map(([r,z])=>[[x-6-r,y-7-r,base+z],[x+6+r,y-7-r,base+z],[x+6+r,y+7+r,base+z],[x-6-r,y+7+r,base+z]]);
  const shapes=[];
  for(let i=0;i+1<ring.length;i++){
    const [a,b]=ring.slice(i,i+2);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      shapes.push([a[j],a[k],b[k],b[j]]);
    }
  }
  return shapes;
}

export function miter24RoundoverDomains(){
  const shapes=footingRoundoverDomains([31,36]);
  const a=10.25736,b=a+.2,c=21.25736,d=15.45736;
  const crowns=[[a,31,21],[a,41,21]];
  const rising=[6,36,19.1432];
  const key=[b,36,8], tail=[c-5,36,6];
  const sideAt=(y)=>[d,y,8];
  const baseAt=(y)=>[c,y,6];
  for(const [i,y] of [31,41].entries()){
    shapes.push([crowns[i],sideAt(y),key,rising]);
    shapes.push([key,sideAt(y),baseAt(y),tail]);
  }
  shapes.push([crowns[0],rising,crowns[1],crowns[1]],[baseAt(31),baseAt(41),tail,tail]);
  const prepared=shapes.map(q=>q.map(p=>p.map(v=>v*unit)));
  const opposite=prepared.map(q=>q.map(([x,y,z])=>[turn-y,turn-x,z]).reverse());
  return prepared.concat(opposite).flatMap(q=>[q,q.slice().reverse()]);
}

export function readMiter24Roundovers(doc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-roundover/1',candidates:miter24RoundoverDomains(),
    id:'source001/paired-mitered-seat-roundovers/24',kind:'miteredSeatRoundover24',label:'正交承带圆足与斜尾 · 局部'});
}
export async function miteredSeatRoundover24Batch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带圆足原生数据不可读');
    return r.json();
  }
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Roundovers(doc,proof);
}
