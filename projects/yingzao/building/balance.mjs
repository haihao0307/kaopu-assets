// Mirror the two area lights while keeping the cool/warm source colors.
export function balance(src){
 return src.replace('.81*l*left+.66*r*right','.74*l*left+.74*r*right')
  .replace('.82*left*woodLight','.73*left*woodLight')
  .replace('.64*right*woodLight','.73*right*woodLight');
}
export function level(rig,up,span){
 rig.left.addScaledVector(up,-.5*span);
 rig.right.addScaledVector(up,.5*span);
 return rig;
}
