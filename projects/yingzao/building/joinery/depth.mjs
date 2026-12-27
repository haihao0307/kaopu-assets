// Adjacent members are assigned different visibility classes, never a
// displacement. Store only depth in this order: 21 bits of linear depth,
// then 3 bits of stable class ownership. One extra depth interval per
// priority guards rounding either way at the same planar boundary.
// Positions, camera projection, shading and source records stay intact.
export function sectionDepth(fragment){
  if(!fragment.includes('void main()'))throw Error('着色器入口缺失');
  return fragment.replace('void main()', 'void shadeSection()')+`
uniform vec2 uDepthDomain;
void main(){
  shadeSection();
  float z=clamp((-vWorld.z-uDepthDomain.x)*uDepthDomain.y,0.,1.);
  float owner=float((vWoodSeed>>8u)&7u);
  float key=8.*floor(z*2097140.+.5)+9.*owner+8.;
  gl_FragDepth=key/16777215.;
}`;
}
export function depthDomain(gl,program,{camera}){
  const near=camera[3]/(camera[2]+1),far=camera[3]/(camera[2]-1);
  gl.uniform2f(gl.getUniformLocation(program,'uDepthDomain'),near,1/(far-near));
}

