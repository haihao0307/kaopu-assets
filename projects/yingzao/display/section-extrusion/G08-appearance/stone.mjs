import {coldLightGLSL,warmLightGLSL} from './lighting.mjs';

export const mineralField = `
float hallLattice(vec3 p) {
  ivec3 c=ivec3(floor(p)); vec3 f=fract(p);
  vec3 w=f*f*f*(f*(6.0*f-15.0)+10.0);
  float sum=0.0;
  for(uint k=0u;k<8u;k++){
    uvec3 b=uvec3(k&1u,(k>>1u)&1u,(k>>2u)&1u);
    uvec3 cell=uvec3(c)+b;
    uint h=(cell.x*747796405u+cell.y*2891336453u)^(cell.z*277803737u);
    h=((h>>((h>>28u)+4u))^h)*277803737u; h=(h>>22u)^h;
    vec3 weight=mix(1.0-w,w,vec3(b)); sum+=float(h&65535u)/65535.0*weight.x*weight.y*weight.z;
  }
  return sum;
}
float hallFilteredLattice(vec3 p) {
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  return mix(hallLattice(p),0.5,smoothstep(.25,1.4,footprint));
}
vec4 hallStoneColor(vec3 world,vec3 eye,vec3 left,vec3 right) {
  vec3 p=world/42.0;
  vec3 q=vec3(dot(p,vec3(.74,.21,-.64)),dot(p,vec3(-.38,.91,-.14)),dot(p,vec3(.55,.35,.76)));
  float matrixTone=hallFilteredLattice(q*2.65+vec3(9.4,17.6,5.2));
  float inclusion=hallFilteredLattice(q*10.7+vec3(28.1,3.4,12.1));
  float sheet=.5+.5*sin(q.y*22.0+(matrixTone-.5)*3.1+inclusion*1.7);
  float grain=hallFilteredLattice(q*105.0+vec3(inclusion*2.2,matrixTone*1.9,sheet*.67)+37.3);
  float quartz=smoothstep(.59,.76,.69*grain+.31*inclusion);
  float mica=1.0-smoothstep(.26,.43,.76*grain+.24*sheet);
  vec3 pigment=mix(vec3(.065,.079,.081),vec3(.205,.209,.184),matrixTone);
  pigment*=.83+.21*inclusion+.10*sheet;
  pigment=mix(pigment,vec3(.285,.298,.270),quartz*.57);
  pigment=mix(pigment,vec3(.032,.037,.034),mica*.49);
  float height=42.0*((inclusion-.5)*.007+(sheet-.5)*.00115+(grain-.5)*.001+quartz*.00058-mica*.00072);
  vec3 dx=dFdx(world),dy=dFdy(world),v=normalize(eye-world);
  vec3 n0=normalize(cross(dx,dy)); if(dot(n0,v)<0.)n0=-n0;
  vec3 a=cross(dy,n0),b=cross(n0,dx); float det=dot(dx,a);
  vec3 n=normalize(max(abs(det),1e-8)*n0-sign(det)*(dFdx(height)*a+dFdy(height)*b));
  vec3 l=normalize(left-world),r=normalize(right-world);
  float rough=clamp(.90-quartz*.12-mica*.09,.65,.99);
  vec3 light=vec3(.31)+.65*max(dot(n,l),0.)*${coldLightGLSL}+.47*max(dot(n,r),0.)*${warmLightGLSL};
  float exponent=mix(30.,8.,rough);
  vec3 shine=.02*(pow(max(dot(n,normalize(l+v)),0.),exponent)*${coldLightGLSL}
    +.7*pow(max(dot(n,normalize(r+v)),0.),exponent)*${warmLightGLSL});
  return vec4(pow(clamp(pigment*light+vec3(shine),0.,1.),vec3(1./2.2)),1.);
}`;

export function mineralStoneFragment(source){
  return source.replace('void main(){',mineralField+'void main(){color=hallStoneColor(vWorld,uEye,uLeftLight,uRightLight);return;');
}
export function mineralShaftFragment(source){
  return source.replace('void shadeSourceGray(){',mineralField+'void shadeSourceGray(){')
    .replace('shadeSourceGray();return;','if(vSourceTimber!=0u){color=hallStoneColor(vWorld,uEye,uLeftLight,uRightLight);return;}shadeSourceGray();return;');
}
