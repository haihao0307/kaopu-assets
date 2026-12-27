import {carrierUVGLSL} from '../../../r68/carrier-core.mjs';import {compileProgram} from '../../../r68/material-shader.mjs';
export {compileProgram};
export const insetBoundaryGLSL=`uniform vec4 uEnvelope0,uEnvelope1,uEnvelope2;
float edgeX(int i){float W=uEnvelope0.x,w=uEnvelope0.z,S=uEnvelope1.x,B=uEnvelope1.y;if(i==0)return-W*.5;if(i==9)return W*.5;if(i==1)return-S-w*.5;if(i==2)return-S+w*.5;if(i==3)return-w*.5;if(i==4)return B-w*.5;if(i==5)return w*.5;if(i==6)return B+w*.5;if(i==7)return S-w*.5;return S+w*.5;}
float stableMix(float a,float b,float t){return t==0.?a:t==1.?b:mix(a,b,t);}
vec3 capPoint(int i,int j,float a,float b,float z,vec2 q){return vec3(stableMix(edgeX(i),edgeX(j),q.x),stableMix(a,b,q.y),z);}
vec3 wallPoint(vec2 a,vec2 b,float z0,float z1,vec2 q){return vec3(stableMix(a.x,b.x,q.x),stableMix(a.y,b.y,q.x),stableMix(z0,z1,q.y));}
vec3 insetBoundaryPoint(int id,vec2 q){float X=uEnvelope0.x*.5,Y=uEnvelope0.y*.5,d=uEnvelope0.w,L=uEnvelope1.z,M=uEnvelope1.w,H=uEnvelope2.x;
 if(id<9)return capPoint(id,id+1,-Y,Y,L,q);
 const int front[4]=int[4](1,3,4,7);const int back[2]=int[2](4,5);
 if(id<13){int i=front[id-9];return capPoint(i,i+1,-Y-d,-Y,L,q);}if(id<15){int i=back[id-13];return capPoint(i,i+1,Y,Y+d,L,q);}
 if(id==15)return wallPoint(vec2(-X,Y),vec2(-X,-Y),0.,L,q);if(id==16)return wallPoint(vec2(X,-Y),vec2(X,Y),0.,L,q);
 const int fg[5]=int[5](0,2,5,6,8);const int bg[7]=int[7](0,1,2,3,6,7,8);
 if(id<22){int i=fg[id-17];return wallPoint(vec2(edgeX(i),-Y),vec2(edgeX(i+1),-Y),0.,L,q);}if(id<29){int i=bg[id-22];return wallPoint(vec2(edgeX(i+1),Y),vec2(edgeX(i),Y),0.,L,q);}
 if(id<33){int i=front[id-29];return wallPoint(vec2(edgeX(i),-Y-d),vec2(edgeX(i+1),-Y-d),0.,L,q);}if(id<35){int i=back[id-33];return wallPoint(vec2(edgeX(i+1),Y+d),vec2(edgeX(i),Y+d),0.,L,q);}
 const int side[8]=int[8](1,2,3,5,7,8,4,6);
 if(id<43){int k=id-35;float x=edgeX(side[k]);bool isBack=k>=6;float a=isBack?Y+d:-Y,b=isBack?Y:-Y-d;if(k%2==1){float tmp=a;a=b;b=tmp;}return wallPoint(vec2(x,a),vec2(x,b),0.,L,q);}
 if(id==43)return wallPoint(vec2(-X,Y),vec2(-X,-Y),L,M,q);if(id==44)return wallPoint(vec2(X,-Y),vec2(X,Y),L,M,q);
 if(id<54){int i=id-45;return wallPoint(vec2(edgeX(i),-Y),vec2(edgeX(i+1),-Y),L,M,q);}if(id<63){int i=id-54;return wallPoint(vec2(edgeX(i+1),Y),vec2(edgeX(i),Y),L,M,q);}return capPoint(0,9,-Y,Y,H,q);
}
${carrierUVGLSL}
vec3 insetBoundaryVertex(int id){return insetBoundaryPoint(id/6,carrierUV(id%6));}
`;
export function insetUniforms(gl,program,state){const a=state.table||state;for(let k=0;k<3;k++)gl.uniform4fv(gl.getUniformLocation(program,'uEnvelope'+k),a.subarray(k*4,k*4+4));}
