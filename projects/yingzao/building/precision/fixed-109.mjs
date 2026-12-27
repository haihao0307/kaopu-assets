// Runtime interface-preserving candidate. Preserve every host y position,
// both original widths, the original poses and all external end boundaries.
import {orientedTail109,orientedTail109GLSL} from './frame-109.mjs';
import {tailParameters} from './tail-109.mjs';
export function fixedParameters109(key,group){
 const c=tailParameters(key,group);
 return c?{...c,shift:0,widthRatio:1}:null;
}
export function fixedTail109(key,group,index,domain){
 const c=fixedParameters109(key,group);
 if(!c||c.first<0)return domain;
 const f=index-c.first;
 if(f<0||f>=90)return domain;
 const oriented=orientedTail109(key,group,index,domain);
 const roll=f%6===5;
 if(!roll&&f>=30&&f<60)return domain;
 return {...oriented,position(u,v){
  if(roll)return domain.position(1-u,1-v);
  const xyz=oriented.position(u,v);
  xyz[1]=domain.position(u,v)[1];
  return xyz;
 }};
}
export const fixedTail109GLSL=orientedTail109GLSL+String.raw`
vec3 fixedTail109(int base,int face,vec2 uv,vec3 coefficients,int first){
 return orientedTail109(base,face,uv,vec3(0.,1.,coefficients.z),first);
}`;
