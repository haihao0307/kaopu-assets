import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {packWingBatches} from '../G42-double-wing-crowns/mother.mjs';
import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';

const unit=.3937008;
const height=21;
const setback=4.25722;
const endHeight=19.14299;
const thin=[[-5,-4],[4,5]];
const angles=[0,Math.PI/6,Math.PI/3,Math.PI/2];

function chartBuilder(){
  const faces=[];
  const add=(q,sign=1)=>faces.push((sign>0?q:q.reverse()).map(p=>p.map(x=>x*unit)));
  const zAt=(z,sign,a,b,lo,hi)=>add([[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]],sign);
  return {faces,add,zAt};
}

function lobeCaps(){
  const {faces,add,zAt}=chartBuilder();
  const radius=angles.map(a=>[3*(1-Math.cos(a)),height-3*Math.sin(a)]);
  const rise=[...shoulderRise(),[2,27]];
  const low=[...radius.map(([x,z])=>[x+12,z]),...radius.slice().reverse().map(([x,z])=>[24-x,z])];
  const high=rise.slice(0,-1);
  const before=(rows,x)=>rows.findIndex(([v])=>v>=x-1e-9);
  const interpolate=(rows,x)=>{
    const i=before(rows,x);
    if(i===0)return rows[0][1];
    const [[a,z],[b,t]]=rows.slice(i-1,i+1);
    return z+(t-z)*(x-a)/(b-a);
  };
  const stops=[...low.map(([x])=>x),...high.flatMap(([x])=>[12+x,24-x])].sort((a,b)=>a-b);
  const stations=stops.filter((x,i)=>i===0||x-stops[i-1]>1e-8);
  const highAt=x=>interpolate(high,Math.max(0,Math.min(x-12,24-x,2)));
  for(const direction of [-1,1]){
    const X=x=>direction<0?x:170-x;
    for(const side of [-1,1]) {
      for(let i=1;i<stations.length;i++){
        const x=stations[i-1],y=stations[i];
        const h=interpolate(low,x),k=interpolate(low,y);
        let u=highAt(x),v=highAt(y);
        if(x>=14-1e-8&&y<=22+1e-8){u=27;v=27;}
        add([[X(x),side*4,h],[X(y),side*4,k],[X(y),side*4,v],[X(x),side*4,u]],side*direction);
      }
    }
    for(const [lo,hi] of thin){
      const x=X(22);
      add([[x,lo,25],[x,hi,25],[x,hi,27],[x,lo,27]],direction);
      for(let i=1;i<high.length;i++){
        const [[a,z],[b,t]]=high.slice(i-1,i+1);
        const u=X(24-a),v=X(24-b);
        add([[u,lo,z],[u,hi,z],[v,hi,t],[v,lo,t]],direction);
      }
    }
    for(const side of [-1,1]){
      const station=side<0?12:24;
      for(let i=1;i<rise.length;i++){
        const [[a,h],[b,k]]=rise.slice(i-1,i+1);
        const x=X(station-side*a),y=X(station-side*b);
        add([[x,-4,h],[x,4,h],[y,4,k],[y,-4,k]],side*direction*-1);
      }
      const base=side<0?12:24;
      for (const [lo,hi] of thin) for(let i=1;i<radius.length;i++){
        const [[x,h],[y,k]]=radius.slice(i-1,i+1);
        const start=X(base-side*x),end=X(base-side*y);
        add([[start,lo,h],[end,lo,k],[end,hi,k],[start,hi,h]],side*direction);
      }
    }
  }
  for(const [a,b] of [[25,35],[135,145]])for(const [lo,hi] of thin)zAt(21,-1,a,b,lo,hi);
  for(const [a,b] of [[15,21],[149,155]])for(const [lo,hi] of thin)zAt(18,1,a,b,lo,hi);
  return faces;
}

function taperedCaps(){
  const {faces,add,zAt}=chartBuilder();
  const tip=[0,0,endHeight],mid=[setback+.2,0,8],heel=[setback+6,0,6];
  for(const [direction,outerCross,endSlot] of [[-1,20,28],[1,20,30]]){
    const U=q=>direction<0?q:q.map(([x,y,z])=>[208-x,y,z]);
    for(const side of [-1,1]){
      const lead=[setback,side*5,21],shoulder=[setback+5.2,side*5,8],tail=[setback+11,side*5,6];
      add(U([tip,lead,shoulder,mid]),-side*direction);
      add(U([mid,shoulder,tail,heel]),-side*direction);
      add(U([heel,tail,[18.5,side*5,6],[18.5,0,6]]),-side*direction);
    }
    const top=[tip,[setback,-5,21],[setback,5,21]];
    add(U([...top,top[2]]),-direction);
    const plate=(a,b,lo,hi,z,sign)=>add(U([[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]]),-direction*sign);
    plate(setback,outerCross,-5,5,21,1);
    plate(endSlot,endSlot+1,-5,5,21,1);
    const c=endSlot+1;
    const rise=[...shoulderRise(),[2,27]];
    for(let i=1;i<rise.length;i++){
      const [[a,h],[b,k]]=rise.slice(i-1,i+1);
      add(U([[c+a,-5,h],[c+a,5,h],[c+b,5,k],[c+b,-5,k]]),direction);
    }
    for(const s of [-1,1])plate(outerCross,endSlot,-4,4,21,s);
  }
  for(const [start,stop] of [[20,30],[178,188]])for(const [a,b] of thin)zAt(21,-1,start,stop,a,b);
  const xAt=(x,sign,a,b,lo,hi)=>add([[x,a,lo],[x,b,lo],[x,b,hi],[x,a,hi]],sign);
  xAt(28,-1,-4,4,8,11);
  xAt(28,-1,-5,-4,8,11);
  xAt(28,-1,4,5,8,11);
  for(const side of [-1,1]){
    add([[28,side*4,11],[28,side*5,8],[28,side*5,21],[28,side*4,21]],-side);
  }
  xAt(29.5,-1,-5,5,6,8);
  zAt(8,-1,28,29.5,-5,5);
  for(const [lo,hi] of thin)zAt(21,1,28,29,lo,hi);
  zAt(21,1,28,29,-4,4);
  xAt(30,-1,-5,5,6,8);
  for(const [a,b] of [[-9,-5],[5,9]])xAt(30,-1,a,b,6,10);
  zAt(6,-1,30,31,-5,5);
  zAt(6,-1,175,176.5,-5,5);
  return faces;
}
export function readBandCaps(stock,proof=null){
  return packWingBatches(stock,proof,{223:lobeCaps(),231:taperedCaps()},'doubleWingCapTransitions','端冠及座间过渡 · 局部');
}
export async function bandCapTransitionBatches(stock=null){
  const response=await fetch(new URL('./COVERAGE.json',import.meta.url));
  if(!response.ok)throw Error('端冠过渡证据不可读');
  const proof=await response.json();
  if(proof.schema!=='kaopu.001-band-cap-transition-support/1'||proof.families.length!==2||proof.sourceComplete!==false)
    throw Error('端冠过渡证据格式不一致');
  return readBandCaps(stock??await bandCrossingBatch(),proof);
}
