// Consistent edge arguments for the 109 rolled return on float32 GPUs.
// Rotate both local parameters of an end cap. This preserves the winding,
// chart image and diagonal. The edge at v=0 then has the very same parameter
// direction as the adjacent rolled profile at u=0. No quantization.
import {tailParameters,tailAdapter,tail109GLSL} from './tail-109.mjs';
export function orientedTail109(key,group,index,domain){
 const p=tailParameters(key,group),d=tailAdapter(key,group,index,domain);
 if(!p || p.first<0)return d;
 const f=index-p.first;
 if(f<0 || f>=90 || f%6!==5)return d;
 return {...d,position(u,v){return d.position(1-u,1-v)}};
}
export const orientedTail109GLSL=tail109GLSL+String.raw`
vec3 orientedTail109(int base,int face,vec2 uv,vec3 coefficients,int first){
 int f=face-first;
 if(first>=0 && f>=0 && f<90 && f%6==5){
   vec3 seam=longBeamSurface(base,face-5,vec2(0.,uv.x));
   vec3 foot=mix(longBeamSurface(base,face,vec2(1.,0.)),longBeamSurface(base,face,vec2(0.,0.)),uv.x);
   vec3 p=mix(seam,foot,uv.y);
   p.y=p.y*coefficients.y+coefficients.x;
   return p;
 }
 return correctedTail109(base,face,uv,coefficients,first);
}
`;
