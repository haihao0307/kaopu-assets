// Reuse a single rolled return for the four corner assemblies.
// The host seat, stock width, lateral datum and all four poses stay unchanged.
import {fixedParameters109,fixedTail109,fixedTail109GLSL} from '../precision/fixed-109.mjs';
const KEY='source001/109-tail-finish';
const targets=[897,898,9597,9598];
export function prepareReturns(batches) {
  const found=batches.filter(b=>b.key===KEY),b=found[0];
  if(found.length!==1||b.definitions.length!==1||b.placements.length!==targets.length||
    !targets.every(n=>b.parentSourceGroups.includes(n)))throw Error('109 返回段的物件身份变化');
  const param=fixedParameters109(KEY,targets[0]);
  if(!(param.first>=0&&param.widthRatio===1&&param.shift===0&&param.radiusRatio>0&&param.radiusRatio<1) ||
    !targets.every(id=>JSON.stringify(param)===JSON.stringify(fixedParameters109(KEY,id))))
    throw Error('109 滚肩不满足接边不变的共用条件');
  const d=b.definitions[0],prior=d.mother;
  const domains=()=>prior.domains().map((v,i)=>fixedTail109(KEY,targets[0],i,v));
  if(domains().length!==d.quads||d.quads<param.first+90)throw Error('109 肩部函数域数目有误');
  d.mother={...prior,domains,rolledReturn:{...param}};
  b.return109=param;
  return {key:KEY,sourceGroups:b.parentSourceGroups,params:param,regions:d.quads};
}
export function specializeReturns(src) {
  const body='return longBeamSurface(base,f,uv);';
  if(!src.includes(body))return src;
  if(!src.includes('vec3 carrierSurface(int base,int vertex){')||src.split(body).length!==2)
    throw Error('109 需要原有的同一长材函数');
  return src.replace('vec3 carrierSurface(int base,int vertex){',
     fixedTail109GLSL+'\nuniform vec2 uShoulder109;\nvec3 carrierSurface(int base,int vertex){')
    .replace(body,'{if(uShoulder109.x>=0.)return fixedTail109(base,f,uv,vec3(0.,1.,uShoulder109.y),int(uShoulder109.x));'+body+'}');
}
export function setReturn(gl,p,b) {
  const law=b.return109;
  if (p.shoulder109!=null)gl.uniform2f(p.shoulder109,law?law.first:-1,law?law.radiusRatio:1);
  else if(law)throw Error('109 滚肩函数未编译');
}
