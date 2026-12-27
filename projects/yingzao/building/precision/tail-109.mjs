// Isolated G20 / G58 transverse and shoulder correction. No rows, source
// vertices, triangle indices, per-point differences or poses are patched.
// Read the same immutable control functions at a common datum.
import {tail109Stock} from '../../display/section-extrusion/G58-seat-tail-109/mother.mjs';
const read=async path=>{
  const r=await fetch(new URL(path,import.meta.url));
  if(!r.ok)throw Error('109 来源不可读 '+path);
  return r.json();
};
const [recipe,support]=await Promise.all([
  read('./datum-109.json'),read('../../display/section-extrusion/G58-seat-tail-109/SUPPORT.json')]);
const stock=tail109Stock();
const label='空域边界圆弧同心滚肩';
const start=stock.findIndex(q=>q.label===label);
const head=support.accepted.indexOf(start);
const offsets=new Map(recipe.references.flatMap(row=>row.groups.map(n=>[n,row.delta])));
if(recipe.schema!=='kaopu.001.tail109-local-datum/1'||offsets.size!==4||start<0||head<0)throw Error('109 基准不符');
for(let i=0;i<90;i++){
  if(support.accepted[head+i]!==start+i||(stock[start+i].label===label)!==(i%6!==5))
    throw Error('109 弧头与轴端相对顺序发生变化');
}
const spanKey='source001/109-bearing-tail/tail',endKey='source001/109-tail-finish';
export function tailParameters(key,group){
  if(key!==spanKey&&key!==endKey)return null;
  if(!offsets.has(group))throw Error('109 横向基准缺失 '+group);
  return {
    shift:offsets.get(group),
    widthRatio:key===spanKey?recipe.width/recipe.originalWidth:1,
    radiusRatio:recipe.outerCrownDepth/recipe.originalCrownDepth,
    first:key===spanKey?-1:head
  };
}
// Only the two outer shoulders share this fit. The central return already
// has its own measured radius. The tangency edges at each end stay fixed.
export function tailAdapter(key,group,index,domain){
  const p=tailParameters(key,group);
  if(!p)return domain;
  const f=index-p.first, sector=f%6;
  const outer=p.first>=0&&f>=0&&f<90&&(f<30||f>=60)&&sector<5;
  const profile=outer?stock[start+Math.floor(f/30)*30+sector].points:null;
  return {...domain,position(u,v){
    const x=domain.position(u,v);
    if(outer){
      const L=domain.position(0,v),R=domain.position(1,v);
      for(const k of [0,2]){
        const left=sector===0?0:L[k]-profile[0][k];
        const right=sector===4?0:R[k]-profile[1][k];
        x[k]+=(p.radiusRatio-1)*((1-u)*left+u*right);
      }
    }
    x[1]=x[1]*p.widthRatio+p.shift;
    return x;
  }};
}
// Same longitudinal interpolation and transverse law on the GPU. The
// original F01 longBeamSurface reads existing immutable mother parameters.
export const tail109GLSL=String.raw`
vec3 correctedTail109(int base,int face,vec2 uv,vec3 coefficients,int first){
  vec3 p=longBeamSurface(base,face,uv);
  int f=face-first;
  if(first>=0 && f>=0 && f<90 && (f<30||f>=60) && f%6<5){
    int j=f%6,origin=first+(f/30)*30+j;
    vec2 left=longBeamSurface(base,face,vec2(0.,uv.y)).xz-longBeamSurface(base,origin,vec2(0.,0.)).xz;
    vec2 right=longBeamSurface(base,face,vec2(1.,uv.y)).xz-longBeamSurface(base,origin,vec2(1.,0.)).xz;
    p.xz+=(coefficients.z-1.)*mix(j==0?vec2(0.):left,j==4?vec2(0.):right,uv.x);
  }
  p.y=p.y*coefficients.y+coefficients.x;
  return p;
}
`;
