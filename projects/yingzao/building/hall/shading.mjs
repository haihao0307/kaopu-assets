import {mineralField} from '../../display/section-extrusion/G08-appearance/stone.mjs';
import {coldLightGLSL,warmLightGLSL} from '../../display/section-extrusion/G08-appearance/lighting.mjs';

// The first three entries are stone. 5 is a neutral enclosure. Others are
// deliberately different fields and tone ranges within one family of timbers.
// A recipe describes an appearance and never identifies the species of 001.
export const palette=[
 [0,.67,.70,.77],[0,1.08,1.04,.98],[0,.86,.83,.83],
 [6,1.16,1.12,1.06],[6,.86,.80,.77],[0,.55,.435,.31],
 [1,.75,.82,.70],[6,1.08,.91,.76],[4,1.20,1.04,.96],[7,1.06,.90,.72],
 [3,1.28,1.08,.86],[6,1.10,.89,.86],[4,.93,.87,.86],[3,.74,.69,.67],
 [7,.85,.71,.66],[1,.95,.80,.78],[1,1.03,1.09,1.06],[4,.95,.76,.72],
 [3,1.18,1.04,.99],[1,.89,.84,.81],[2,.96,.86,.77],[6,.81,.76,.69]
];
const colors=Float32Array.from(palette.flat());
// Material Mother R18, rock cases 05 / 07 / 08. A filtered mineral base,
// darker mica, sediment bands and quartz on the original solid coordinates.
// This shares the G08 lattice. No stone geometry, ray or texture is imported.
const layeredStone=mineralField.slice(0,mineralField.indexOf('vec4 hallStoneColor'))+`
float buildRockNoise(vec3 p,float width) {
  const mat3 spin=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
  float v=0.,gain=.5;
  for (int pass=0;pass<4;pass++) {
    if (width>=.70) break;
    v+=gain*(2.*hallLattice(p)-1.)*(1.-smoothstep(.24,.70,width));
    p=2.01*spin*p;width*=2.01;gain*=.52;
  }
  return v;
}
vec4 hallStoneColor(vec3 world,vec3 eye,vec3 left,vec3 right) {
  // G07 uses source coordinates, not metres. Skip frequencies that cannot be
  // resolved, including sediment bands seen from the top of the building.
  vec3 p=world/37.5;
  vec3 q=vec3(dot(p,vec3(.74,.21,-.64)),dot(p,vec3(-.05,.99,-.04)),dot(p,vec3(.55,.35,.76)));
  float px=max(length(dFdx(q)),length(dFdy(q)));
  float cloud=buildRockNoise(q*1.7+vec3(9.4,17.6,5.2),1.7*px);
  float mineral=buildRockNoise(q*8.8+vec3(28.1,3.4,12.1),8.8*px);
  float flake=buildRockNoise(q*32.+vec3(1.,.72,.34)*cloud,32.*px);
  float bed=sin(28.*q.y+cloud*2.45+mineral)*(.5-.5*smoothstep(.012,.10,px));
  float grain=hallFilteredLattice(q*134.+vec3(mineral,cloud,bed)*1.2+37.3);
  float quartz=smoothstep(.60,.81,.74*grain+.26*(.5+mineral));
  float mica=smoothstep(.02,.37,flake+(.47-grain)*1.12);
  vec3 pigment=mix(vec3(.146,.157,.157),vec3(.24,.238,.216),.5+.60*cloud);
  pigment*=1.+.13*mineral+.05*bed+.25*flake;
  pigment=mix(pigment,vec3(.36,.334,.294),quartz*.69);
  pigment=mix(pigment,vec3(.052,.062,.057),mica*.74);
  float height=.018*cloud+.029*mineral+.008*bed+.036*flake+.023*(grain-.5)+.009*quartz-.016*mica;
`+mineralField.slice(mineralField.indexOf('  vec3 dx=dFdx(world)'));
// G07 / V26 passes material-local Y along the member, with a single
// three-dimensional grain field for the end, slot, shoulder and side.
const attrs=`
layout(location=9)in vec4 aHallCenter;
layout(location=10)in vec4 aHallDirection;
layout(location=11)in uvec2 aHallIdentity;
uniform float uGrainScale;
out vec3 vWoodP;
flat out mat3 vWoodToWorld;
flat out uint vWoodSeed;
flat out uint vIdentity;
flat out float vStoneTop;
`;
const assign=`
  vec3 wy=normalize(aHallDirection.xyz);
  vec3 wx=normalize(cross(wy,abs(wy.y)<.92?vec3(0.,1.,0.):vec3(0.,0.,1.)));
  vWoodToWorld=mat3(wx,wy,cross(wx,wy));
  vWoodP=transpose(vWoodToWorld)*(vWorld-aHallCenter.xyz)/(uGrainScale*aHallCenter.w);
  vWoodSeed=aHallIdentity.x;
  vIdentity=aHallIdentity.y;
  vStoneTop=aHallDirection.w;
`;
export function memberVertex(src){
  const token='gl_Position=uViewProjection*vec4(vWorld,1);';
  if(src.split(token).length!==2||src.split('void main(){').length!==2) throw Error('构件着色接口已改变');
  return src.replace('void main(){',attrs+'void main(){').replace(token,assign+token);
}
export function hallShader(wood,viewCoordinates=false,visibility='') {
  const cut=wood.indexOf('void main(){');
  if (cut<0 || !wood.includes('WoodResult woodEvaluate('))throw Error('Wood V26 场缺失');
  const shader=wood.slice(0,cut)+layeredStone+visibility+`
flat in uint vIdentity;
flat in float vStoneTop;
uniform highp vec4 uPalettes[22];
uniform int uScene;
uniform int uPicked;
uniform uint uVariant;
uniform int uPicking;
uniform mat4 uViewToStone;
uint hallMix(uint x) {
  uint h=x*747796405u+2891336453u;
  h=((h>>((h>>28u)+4u))^h)*277803737u;
  return h^(h>>22u);
}
vec3 displayTone(vec3 v) {return pow(woodToneMap(v),vec3(1./2.2));}
void main() {
  ${visibility?'if(uSkyDepthOnly==1){gl_FragDepth=gl_FragCoord.z;color=vec4(1.);return;}gl_FragDepth=hallDrawDepth(vIdentity);':''}
  uint id=(vIdentity>>8u)&65535u;
  int role=int(vIdentity&255u);
  if (uPicking==1) {
    uint code=id+1u;
    color=vec4(float(code&255u),float(code>>8u),float(role),255.)/255.;
    return;
  }
  vec3 ng=normalize(cross(dFdx(vWorld),dFdy(vWorld))), view=normalize(uEye-vWorld);
  if(dot(ng,view)<0.)ng=-ng;
  vec3 left=`+coldLightGLSL+`, right=`+warmLightGLSL+`;
  float l=max(dot(ng,normalize(uLeftLight-vWorld)),0.),r=max(dot(ng,normalize(uRightLight-vWorld)),0.);
  vec3 light=vec3(.20)+.81*l*left+.66*r*right;
  vec4 tone=uPalettes[role];
  if (uScene==1 || uScene==2) {
    vec3 base=(uScene==1)?vec3(.36):vec3(1.,.09084,.0331);
    color=vec4(pow(clamp(base*light,vec3(0),vec3(1)),vec3(1./2.2)),1.);
  } else if (role<=2 || vWorld.y<vStoneTop-.0001) {
    vec3 ratio=(role<=2?tone.yzw:uPalettes[2].yzw);
    color=hallStoneColor(vWorld,uEye,uLeftLight,uRightLight);
    color.rgb*=sqrt(ratio);
  } else if(role==5) {
    color=vec4(pow(tone.yzw*light,vec3(1./2.2)),1.);
  } else {
    uint identity=uVariant==0u?vWoodSeed:hallMix(vWoodSeed^uVariant);
    uint tint=hallMix(identity^0x87d3412du);
    float value=float(tint&65535u)/65535.,temp=float(tint>>16u)/65535.;
    int profile=uWoodRecipe.x==8?int(tone.x):uWoodRecipe.x;
    vec3 localN=transpose(vWoodToWorld)*ng;
    WoodParams par=WoodParams(identity,profile,0,uWoodRecipe.y,uWoodSettings.x,uWoodSettings.y,uWoodSettings.z,.025,.012,0.,1.,-1.,0);
    WoodResult m=woodEvaluate(vWoodP,localN,par,dFdx(vWoodP),dFdy(vWoodP));
    vec3 n=normalize(vWoodToWorld*m.normal);
    vec3 variation=mix(vec3(.942,.998,1.06),vec3(1.058,.997,.93),temp)*mix(.855,1.145,value);
    float screen=max(length(dFdx(vWoodP)),length(dFdy(vWoodP)));
    vec3 substrate=mix(m.base,woodProfile(profile,0).base,.065+.20*smoothstep(.005,.08,screen));
    vec3 base=substrate*mix(vec3(1.),tone.yzw,uWoodRecipe.x==8?1.:.72)*variation;
    float fill=.152+.050*ng.y;
    vec3 c=base*fill;
    c+=.82*left*woodLight(base,n,ng,view,uLeftLight,m.rough,0.,.22);
    c+=.64*right*woodLight(base,n,ng,view,uRightLight,m.rough,0.,.22);
    color=vec4(displayTone(c),1.);
  }
  ${visibility?'if(uScene==0)color.rgb*=skyOcclusion(vWorld,ng);':''}
  if(uPicked==int(id)) color.rgb=mix(color.rgb,vec3(1.,.76,.32),.54);
}
`;
  if (viewCoordinates) return shader.replace('hallStoneColor(vWorld,uEye,uLeftLight,uRightLight)',
    'hallStoneColor((uViewToStone*vec4(vWorld,1)).xyz,(uViewToStone*vec4(uEye,1)).xyz,(uViewToStone*vec4(uLeftLight,1)).xyz,(uViewToStone*vec4(uRightLight,1)).xyz)');
  // Retain all samples and exact iteration order. Loop bounds supplied once
  // as uniforms keep ANGLE from expanding nested noise loops in each program.
  return shader.replace('#version 300 es','#version 300 es\nuniform highp ivec4 uResolve;')
    .replace(/for\(int ([abc])=0;\1<2;\1\+\+\)/g,'for(int $1=0;$1<uResolve.x;$1++)')
    .replace('k=0;k<3;k++','k=0;k<uResolve.y;k++')
    .replace('pass=0;pass<4;pass++','pass=0;pass<uResolve.z;pass++')
    .replace('k=0u;k<8u;k++','k=0u;k<uint(uResolve.z*2);k++')
    .replace('i=0;i<4;i++','i=0;i<uResolve.z;i++')
    .replace('i=-1;i<=1;i++','i=-1;i<=uResolve.w;i++')
    .replace('j=-1;j<=1;j++','j=-1;j<=uResolve.w;j++');
}
export function setLights(gl,p,wood,hallColor,state,rig) {
  const uniform=s=>gl.getUniformLocation(p,s), value=hallColor.value;
  const profile=value.startsWith('wood-')?Number(value.slice(5)):8;
  gl.uniform4i(uniform('uResolve'),2,3,4,1);
  gl.uniform4i(uniform('uWoodRecipe'),profile,wood.knotStyle,0,0);
  gl.uniform4f(uniform('uWoodSettings'),wood.exposure,wood.damage,wood.grain,wood.coatRough);
  gl.uniform1f(uniform('uGrainScale'),wood.scale);
  gl.uniform4fv(uniform('uPalettes[0]'),colors);
  gl.uniform1i(uniform('uScene'),value==='source'?2:value==='gray'?1:0);
  gl.uniform1i(uniform('uPicked'),state.picked);
  gl.uniform1ui(uniform('uVariant'),state.variant);
  gl.uniform1i(uniform('uPicking'),state.picking?1:0);
  for(const [name,v] of [['uLightRight',rig.right],['uLightUp',rig.up]])
    gl.uniform3f(uniform(name),v.x,v.y,v.z);
  gl.uniform1f(uniform('uLightRadius'),rig.span*.14);
}
