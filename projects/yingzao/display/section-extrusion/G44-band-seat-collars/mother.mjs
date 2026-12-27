import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {packWingBatches} from '../G42-double-wing-crowns/mother.mjs';
import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';

const unit=.3937008;
const patterns={
  223:{crosses:[25,135],length:170},
  231:{crosses:[20,178],length:208},
};
function seatCollars({crosses,length},family){
  const faces=[];
  const push=(q,sign)=>faces.push((sign>0?q:q.reverse()).map(p=>p.map(v=>v*unit)));
  const xAt=(x,sign,a,b,lo,hi)=>push([[x,a,lo],[x,b,lo],[x,b,hi],[x,a,hi]],sign);
  const yAt=(y,sign,a,b,lo,hi)=>push([[a,y,lo],[a,y,hi],[b,y,hi],[b,y,lo]],sign);
  const zAt=(z,sign,a,b,lo,hi)=>push([[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]],sign);
  const arc=shoulderRise().map(([x,z])=>[x,z-21]);
  for(const start of crosses){
    const stop=start+10, center=start+5;
    zAt(6,-1,start,stop,-4,4);
    zAt(6,1,start,stop,-9,9);
    for(const [slot,side] of [[start,-1],[stop,1]]){
      const outer=slot+3*side,jog=slot+1.5*side;
      const a=Math.min(slot,outer),b=Math.max(slot,outer);
      xAt(slot,-side,-9,9,6,10);
      xAt(slot,-side,-5,5,10,11);
      for(const [lo,hi] of [[-5,-4],[4,5]])xAt(slot,-side,lo,hi,11,21);
      xAt(jog,side,-5,5,6,8);
      xAt(jog,-side,-5,5,6,8);
      xAt(outer,side,-5,5,4,6);
      for(const [lo,hi] of [[-9,-5],[5,9]]){
        xAt(outer,side,lo,hi,4,10);
        zAt(10,1,a,b,lo,hi);
      }
      for(const ysign of [-1,1]){
        yAt(ysign*9,ysign,a,b,4,10);
        yAt(ysign*5,-ysign,a,b,8,10);
        yAt(ysign*5,-ysign,Math.min(jog,outer),Math.max(jog,outer),6,8);
      }
      zAt(8,1,Math.min(slot,jog),Math.max(slot,jog),-5,5);
      zAt(8,-1,Math.min(slot,jog),Math.max(slot,jog),-5,5);
      zAt(6,1,Math.min(jog,outer),Math.max(jog,outer),-5,5);
      for(let i=1;i<arc.length;i++){
        const [[a,z],[b,t]]=arc.slice(i-1,i+1);
        const p=center+side*(6+a),q=center+side*(6+b),u=side*(7+a),v=side*(7+b);
        push([[p,-7-a,z],[p,7+a,z],[q,7+b,t],[q,-7-b,t]],side);
        push([[center-6-a,u,z],[center+6+a,u,z],[center+6+b,v,t],[center-6-b,v,t]],-side);
      }
    }
    for(const side of [-1,1])yAt(side*9,side,start,stop,4,6);
  }
  if(family===223){
    for(const side of [-1,1]){
      const outer=side<0?0:length;
      const stations=[0,.1,.3,.6,1];
      const heights=[15,11.4,8.7,6.9,6];
      for(let i=1;i<stations.length;i++){
        const a=outer-side*16*stations[i-1],b=outer-side*16*stations[i];
        const z=heights[i-1],t=heights[i];
        push([[a,-5,z],[b,-5,t],[b,5,t],[a,5,z]],side);
      }
      xAt(outer,side,-5,5,15,21);
    }
    zAt(6,-1,16,23.5,-5,5);
    zAt(6,-1,length-23.5,length-16,-5,5);
    zAt(21,1,0,12,-5,5);
    zAt(21,1,length-12,length,-5,5);
  }
  return faces;
}
export function readSeatCollars(stock,proof=null){
  const definitions=Object.fromEntries(Object.entries(patterns).map(([family,pattern])=>[family,seatCollars(pattern,Number(family))]));
  return packWingBatches(stock,proof,definitions,'doubleWingSeatCollars','横翼底座与贯口承台 · 局部');
}
export async function seatCollarBatches(stock=null){
  const response=await fetch(new URL('./COVERAGE.json',import.meta.url));
  if(!response.ok)throw Error('横翼底座证据不可读');
  const proof=await response.json();
  if(proof.schema!=='kaopu.001-double-wing-seat-support/1'||proof.families.length!==2||proof.sourceComplete!==false)
    throw Error('横翼底座证据格式不一致');
  return readSeatCollars(stock??await bandCrossingBatch(),proof);
}
