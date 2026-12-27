// Explicit shape domains matching the R12 box and linear-profile lathe contracts.
import {matrix,point,radial} from './frame.mjs';
export function BasicDomains(type,geometry,{position=[0,0,0],yaw=0,scale=1}={}){
 const M=matrix(position,yaw,scale),out=[],emit=fn=>out.push({kind:'patch',position:(u,v)=>point(M,fn(u,v))});
 if(type==='box'){
  if(!Array.isArray(geometry.size)||geometry.size.length!==3||!geometry.size.every(x=>Number.isFinite(x)&&x>0))throw RangeError('invalid box dimensions');
  const h=geometry.size.map(v=>v/2);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const a=(axis+1)%3,b=(axis+2)%3;emit((u,v)=>{const p=[0,0,0];p[axis]=sign*h[axis];p[a]=sign*(2*u-1)*h[a];p[b]=(2*v-1)*h[b];return p;});}
 }else if(type==='lathe'){
  let profile=geometry.profile;if(!Array.isArray(profile)||profile.length<2||profile.some(v=>!Array.isArray(v)||v.length!==2||v.some(x=>!Number.isFinite(x))||v[0]<0))throw RangeError('invalid lathe profile');profile=profile.map(v=>v.slice());if(geometry.cap&&profile[0][0]!==0)profile.unshift([0,profile[0][1]]);
  for(let i=0;i<profile.length-1;i++){const [r0,y0]=profile[i],[r1,y1]=profile[i+1];for(let k=0;k<4;k++)emit((u,v)=>{const a=(k+u)*Math.PI/2,r=r0+(r1-r0)*v;return radial(r,a,y0+(y1-y0)*v);});}
 }else throw RangeError('unsupported primitive');return out;
}
