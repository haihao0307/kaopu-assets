// Only the 001 film edition adds age to the shared, signed Wood V26 shading.
export {memberVertex,setLights} from './shading.mjs';
import {hallShader as base} from './shading.mjs';
export function hallShader(...args){
  const src=base(...args);
  const fill='    float fill=.152+.050*ng.y;';
  const rough=',m.rough,0.,.22)';
  if(src.split(fill).length!==2||src.split(rough).length!==3)throw Error('木材着色版本与 001 不匹配');
  return src.replace(fill,`    // Light patina only. Follow the V26 longitudinal field across cuts,
    // retaining the recipe, growth rings and relative tone of each member.
    vec3 patinaP=vWoodP*vec3(3.1,.55,3.1);
    float spread=max(length(dFdx(patinaP)),length(dFdy(patinaP)));
    float mottling=(woodNoise(patinaP,identity+67u).v-.5)*(1.-smoothstep(.24,.75,spread));
    float wear=.15+.13*mottling+.044*(temp-.5);
    float luma=dot(base,vec3(.2126,.7152,.0722));
    base=mix(base,luma*vec3(1.09,1.,.83),wear)*(.93+.07*mottling);
    float matte=min(.98,m.rough+.27*wear);
`+fill).replaceAll(rough,',matte,0.,.22)');
}
