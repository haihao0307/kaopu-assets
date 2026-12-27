import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {packWingBatches} from '../G42-double-wing-crowns/mother.mjs';

const unit=.3937008;
const theta=[0,Math.PI/6,Math.PI/3,Math.PI/2];
const shoulder=radius=>theta.map(a=>[radius*(1-Math.cos(a)),21-radius*Math.sin(a)]);
export const shoulderRise=()=>{
  const radius=5.25, chord=Math.hypot(2,4);
  const shift=Math.sqrt(radius*radius-chord*chord/4);
  const cx=1+4*shift/chord, cz=2-2*shift/chord;
  const a=Math.atan2(-cz,-cx),b=Math.atan2(4-cz,2-cx);
  return Array.from({length:4},(_,i)=>{
    const t=a+(b-a)*i/3;
    return [cx+radius*Math.cos(t),21+cz+radius*Math.sin(t)];
  });
};
function widenArc(station,sign){
  return shoulderRise().map(([u,z])=>[station+sign*u,z]);
}
function edge(x,stations){
  for(let i=1;i<stations.length;i++){
    const [[a,h],[b,k]]=stations.slice(i-1,i+1);
    if(x>=a-1e-8&&x<=b+1e-8)return h+(k-h)*(x-a)/(b-a);
  }
  throw Error('纵向侧颊边界站超出截面');
}

function strip(rows,bottom,top,a,b){
  const stations=[a,...[...new Set([...bottom,...top].map(([x])=>x))]
    .filter(x=>x>a+1e-8&&x<b-1e-8).sort((a,b)=>a-b),b];
  for(let i=1;i<stations.length;i++){
    const u=stations[i-1],v=stations[i];
    rows.push([[u,edge(u,bottom)],[v,edge(v,bottom)],[v,edge(v,top)],[u,edge(u,top)]]);
  }
}
function sides223(){
  const rows=[];
  const bottom=Array.from({length:5},(_,i)=>[16*i*(i+1)/20,6+9*(4-i)*(5-i)/20]);
  bottom.push([23.5,6]);
  const lead=shoulder(3).map(([u,z])=>[12+u,z]);
  const exit=shoulder(3).map(([u,z])=>[24-u,z]).reverse();
  strip(rows,bottom,[[0,21],...lead,...exit],0,23.5);
  strip(rows,[[23.5,8],[24,8]],exit,23.5,24);
  strip(rows,widenArc(24,-1).reverse(),[[22,27],[24,27]],22,24);
  strip(rows,[[24,8],[25,8]],[[24,27],[25,27]],24,25);
  strip(rows,[[25,21],[35,21]],[[25,27],[35,27]],25,35);
  strip(rows,[[35,8],[36.5,8]],[[35,27],[36.5,27]],35,36.5);
  return rows;
}
function sides231(apertureEnd){
  const rows=[],start=4.25722,upperSeat=apertureEnd+1;
  const bottom=[[start,21],[start+5.2,8],[start+11,6],[18.5,6]];
  strip(rows,bottom,[[start,21],[18.5,21]],start,18.5);
  strip(rows,[[18.5,8],[20,8]],[[18.5,21],[20,21]],18.5,20);
  strip(rows,[[apertureEnd,8],[apertureEnd+1.5,8]],
    [[apertureEnd,21],...widenArc(upperSeat,1)],apertureEnd,apertureEnd+1.5);
  strip(rows,[[apertureEnd+1.5,6],[upperSeat+2,6]],widenArc(upperSeat,1),apertureEnd+1.5,upperSeat+2);
  return rows;
}
const cheek=(rows,length,reflect)=>[-1,1].flatMap(side=>rows.map(points=>{
  const q=points.map(([x,z])=>[(reflect?length-x:x)*unit,side*5*unit,z*unit]);
  return (side===1)!==reflect?q.reverse():q;
}));
function definitions(){
  const symmetric=sides223();
  return {
    223:[...cheek(symmetric,170,false),...cheek(symmetric,170,true)],
    231:[...cheek(sides231(28),208,false),...cheek(sides231(30),208,true)],
  };
}
export function readLongitudinalCheeks(stock,proof=null){
  return packWingBatches(stock,proof,definitions(),'doubleWingLongitudinalCheeks','两檐共用纵梁侧颊 · 局部');
}
export async function longitudinalCheekBatches(stock=null){
  const response=await fetch(new URL('./COVERAGE.json',import.meta.url));
  if(!response.ok)throw Error('纵梁侧颊范围不可读');
  const proof=await response.json();
  if(proof.schema!=='kaopu.001-longitudinal-cheek-support/1'||proof.families.length!==2||proof.sourceComplete!==false)
    throw Error('纵梁侧颊证据格式不一致');
  return readLongitudinalCheeks(stock??await bandCrossingBatch(),proof);
}
