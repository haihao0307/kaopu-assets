export const hallLightColors={left:[0.63,0.80,1],right:[1,0.78,0.57]};
const rgb=name=>'vec3('+hallLightColors[name].map(x=>x.toFixed(3)).join(',')+')';
export const coldLightGLSL=rgb('left');
export const warmLightGLSL=rgb('right');

export function hallLightPositions(eye,right,up,span){
  return {left:eye.clone().addScaledVector(right,-span*2).addScaledVector(up,span*2),
    right:eye.clone().addScaledVector(right,span*2).addScaledVector(up,span)};
}

export function tintHallFragment(shader){
  return shader
    .replaceAll('(.25+.70*L+.48*R)', '(vec3(.25)+.70*L*'+coldLightGLSL+'+.48*R*'+warmLightGLSL+')')
    .replace('c+=.88*woodLight(base,n,ng,v,uLeftLight,m.rough,coat,coatRough)+.72*woodLight(base,n,ng,v,uRightLight,m.rough,coat,coatRough);',
      'c+=.88*'+coldLightGLSL+'*woodLight(base,n,ng,v,uLeftLight,m.rough,coat,coatRough)+.72*'+warmLightGLSL+'*woodLight(base,n,ng,v,uRightLight,m.rough,coat,coatRough);');
}
