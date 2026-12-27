import {sectionMother} from '../sections/mother.mjs';
const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);
// Four shaft ends retain a narrow outward lip on one sector of the rim.
// Its longitudinal extension and radial excess are measured from the same
// axis, not scaled from the surrounding member. The chart at the free end
// starts on the original chord and follows the measured interval function.
function lipped({sectors:n,profile,bands,lip}) {
  const {sector:i,stations}=lip,angle=2*Math.PI/n;
  const end=profile.findLastIndex(t=>t[1]>0),[height,radius]=profile[end];
  const reach=2*radius*Math.sin(angle/2);
  if(!(Number.isInteger(n)&&n>=3&&i>=0&&i<n&&stations.length&&
    stations.every(([d,e,h],j)=>d>(j?stations[j-1][0]:0)&&d<reach&&e>0&&Number.isFinite(h))))
    throw Error('椽口边界无效');
  const point=(k,j)=>{
    const [z,r]=profile[k],a=angle*(j%n);
    return [r*Math.cos(a),r*Math.sin(a),z];
  };
  const ranges=[0,...stations.map(x=>x[0]/reach),1],charts=[];
  const at=(k,j,t)=>mix(point(k,j),point(k,j+1),t);
  const lane=(a,b,c,d)=>charts.push((u,v)=>mix(mix(a,b,u),mix(c,d,u),v));
  const side=(i+.5)*angle;
  const outer=(k)=>{
    const p=at(end,i,ranges[k]);
    if(k===0||k===ranges.length-1)return p;
    const [,e,h]=stations[k-1];
    return [p[0]+Math.cos(side)*e,p[1]+Math.sin(side)*e,height+h];
  };
  const low=Math.min(0,...stations.map(p=>p[2]));
  const inner=(k)=>{
    const p=at(end,i,ranges[k]);
    // The lower lip may start before the main end. Its two neighbours
    // preserve the original radius. No cap is superposed under the lip.
    if(k&&k<ranges.length-1)p[2]+=low;
    return p;
  };
  for(const [a,b]of bands){
    for(let j=0;j<n;j++){
      const t=j===i?ranges:[0,1];
      const rim=(m,k)=>j!==i||m!==end?at(m,j,t[k]):(profile[a][1]===0||profile[b][1]===0)?outer(k):inner(k);
      for(let k=1;k<t.length;k++)lane(rim(a,k-1),rim(a,k),rim(b,k-1),rim(b,k));
    }
  }
  for(let j=1;j<ranges.length;j++)lane(inner(j-1),inner(j),outer(j-1),outer(j));
  function position(index,[u,v]){
    if(!charts[index]||!(u>=0&&u<=1&&v>=0&&v<=1))throw RangeError('椽口区间');
    return charts[index](u,v);
  }
  const skin=charts.map(f=>{
    const q=[f(0,0),f(1,0),f(0,1),f(1,1)];
    return [0,...[0,1,2].flatMap(k=>q.map(p=>p[k]))];
  });
  return {position,skin,domains:charts.length};
}
export function bracketMother(stock,review=false){
  return stock.mother==='lippedEnd'?lipped(stock):sectionMother(stock,review);
}
