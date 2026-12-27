import{carrierTableGLSL,carrierUVGLSL}from'./carrier-core.mjs';
import{foldGrooveGLSL}from'../r88/groove-glsl.mjs';
import{grooveFamilyGLSL}from'../r86/groove-glsl.mjs';
import{grooveGLSL}from'../r85/groove-glsl.mjs';
import{contractionGLSL}from'../r84/contraction-glsl.mjs';
import{smallHallGLSL}from'../r81/smallhall-glsl.mjs';
import{octagonalGLSL}from'../r80/octagonal-glsl.mjs';
import {tilesGLSL} from '../r77/tiles-glsl.mjs';
import {ridgeGLSL} from '../r76/ridge-glsl.mjs';
import {curveSphereGLSL} from '../r78/curve-sphere-glsl.mjs';
import {authoredExtrusionGLSL} from '../r74/extrusion-glsl.mjs';
import {pavilionGLSL} from '../r77/pavilion-glsl.mjs';
import {libraryGLSL} from '../r72/library-glsl.mjs';
import {stableTrigGLSL} from './math-glsl.mjs';
// std140 table contains shape dimensions, declared edges, angles and interval coefficients.
// It is never a vertex/index geometry buffer; every position is evaluated in the shader.
export const carrierGLSL=`
${carrierTableGLSL}
${stableTrigGLSL}
${libraryGLSL}
${pavilionGLSL}
${authoredExtrusionGLSL}
${curveSphereGLSL}
${ridgeGLSL}
${tilesGLSL}
${octagonalGLSL}
${smallHallGLSL}
${contractionGLSL}
${grooveGLSL}
${grooveFamilyGLSL}
${foldGrooveGLSL}
vec3 maskedCylinder(int b,vec3 q){vec3 p=pvCylinder(b,q);if(q.x==0.)return vec3(0,p.y,0);if(q.y==.25)p.z=p.x*6.123233995736766e-17;else if(q.y==.5)p.x=-p.z*1.2246467991473532e-16;else if(q.y==.75)p.z=p.x*1.8369701987210297e-16;else if(q.y==1.)p.x=p.z*(-2.4492935982947064e-16);return p;}
vec2 bandPosition(int row,vec2 q){vec4 L=valueAt(row),R=valueAt(row+1);return vec2(mix(mix(L.z,L.w,q.y),mix(R.x,R.y,q.y),q.x),mix(L.x,L.y,q.y));}
vec2 angularDirection(int row,int k){return sourceSinCos(valueAt(row+k).x);}
vec3 radialAt(int angleRow,int count,int sector,vec2 rz,float t){vec2 d=mix(angularDirection(angleRow,sector),angularDirection(angleRow,(sector+1)%count),t);return vec3(rz.x*d,rz.y);}
vec3 axialAt(int base,int sector,float r,float z,float u){vec4 h=valueAt(base);float phase=valueAt(base+1).x,n=h.z;vec2 a=sourceSinCos(phase+6.283185307179586*float(sector)/n),b=sourceSinCos(phase+6.283185307179586*float((sector+1)%int(n))/n);return vec3(r*mix(a,b,u),z);}
vec3 miterAt(int base,int segment,int sector,float rho,float u,float t){vec4 h=valueAt(base),a=valueAt(base+2+segment),b=valueAt(base+3+segment);vec2 d=mix(sourceSinCos(6.283185307179586*float(sector)/h.z),sourceSinCos(6.283185307179586*float((sector+1)%int(h.z))/h.z),u);return vec3(h.w*rho*d.x,mix(a.xy,b.xy,t)+h.w*rho*d.y*mix(a.zw,b.zw,t));}
vec3 axialMaterialPosition(int base,vec3 q,int region){vec4 h=valueAt(base);int n=int(h.z),i=int(valueAt(base+2+int(h.y)+region/n).x);vec4 e=valueAt(base+2+i);float r=mix(e.x,e.z,q.z)*q.x,z=mix(e.y,e.w,q.z);return axialAt(base,region%n,r,z,q.y);}
vec3 carrierPosition(int base,vec3 q,int region){vec4 h=valueAt(base);int type=int(h.x);if(type==32)return foldGroovePosition(base,q,region);if(type==31)return edgeGroovePosition(base,q,region);if(type==30)return crownedGroovePosition(base,q,region);if(type==29)return sourceContractionPosition(base,q,region);if(type==28){vec3 p=axialMaterialPosition(base,q,region);p.y*=valueAt(base+1).z;return p;}if(type==27)return vec3(0);if(type==26)return shShoulderChart(base,region,q);if(type==25)return shSectionChart(base,region,q);if(type==24||type==23)return vec3(0);if(type==22)return vec3(0);if(type==21)return vec3(0);if(type==20)return vec3(0);if(type==19)return vec3(0);if(type==17)return spherePosition(base,q);if(type==18)return vec3(0);if(type==16)return authoredPosition(base,q,region);if(type>=12)return pavilionPosition(base,q,region);if(type>=7)return libraryPosition(base,q,region);if(type==6)return miterAt(base,region/int(h.z),region%int(h.z),q.x,q.y,q.z);if(type==0)return(q-.5)*h.yzw;if(type==5)return axialMaterialPosition(base,q,region);if(type==1)return vec3(bandPosition(base+1+int(h.y)+region*2,q.xy),q.z*h.w);if(type==3&&h.w>0.){int n=int(h.z),bands=base+1+int(h.y)+n;return radialAt(base+1+int(h.y),n,region%n,bandPosition(bands+(region/n)*2,q.xy),q.z);}return vec3(0);}
${carrierUVGLSL}
vec3 axialBoundaryPosition(int base,int f,vec2 uv){vec4 h=valueAt(base);int n=int(h.z),edge=f/n,sector=f%n;if(edge<int(h.y)){vec4 e=valueAt(base+2+edge);vec2 rz=mix(e.xy,e.zw,uv.y);return axialAt(base,sector,rz.x,rz.y,uv.x);}bool bottom=(int(h.w)&1)==1&&edge==int(h.y);vec4 e=valueAt(base+2+(bottom?0:int(h.y)-1));return axialAt(base,sector,(bottom?e.x:e.z)*uv.x,bottom?e.y:e.w,uv.y);}
vec3 carrierSurface(int base,int vertex){vec4 h=valueAt(base);int type=int(h.x),f=vertex/6;vec2 uv=carrierUV(vertex%6);
 if(type==32)return foldGrooveSurface(base,vertex);if(type==31)return edgeGrooveSurface(base,vertex);if(type==30)return crownedGrooveSurface(base,vertex);if(type==29)return sourceContractionSurface(base,vertex);if(type==28){vec3 p=axialBoundaryPosition(base,f,uv);p.y*=valueAt(base+1).z;return p;}if(type==27)return shHipTilesSurface(base,vertex);if(type==26)return shShoulderSurface(base,vertex);if(type==25)return shSectionSurface(base,vertex);if(type==24)return octagonalTilesSurface(base,vertex);if(type==23)return profileRevolutionSurface(base,vertex);if(type==22){vec4 d=valueAt(base+1);int n=int(d.x),rows=int(d.y),i=f/n,k=f%n;if(i<rows)return maskedCylinder(base,vec3(1.,(float(k)+uv.x)/float(n),1.-(float(i)+uv.y)/float(rows)));return maskedCylinder(base,vec3(uv.x,(float(k)+uv.y)/float(n),i==rows?1.:0.));}if(type==21)return ribbonSurface(base,vertex);if(type==20)return roofTilesSurface(base,vertex);if(type==19)return ridgeSurface(base,vertex);if(type==17)return sphereSurface(base,vertex);if(type==18)return curveTubeSurface(base,vertex);if(type==16)return authoredSurface(base,vertex);if(type>=12)return pavilionSurface(base,vertex);
 if(type>=7)return librarySurface(base,vertex);
 if(type==6){int n=int(h.z),i=f/n,k=f%n;if(i<int(h.y))return miterAt(base,i,k,1.,uv.x,uv.y);bool bottom=(int(valueAt(base+1).x)&1)==1&&i==int(h.y);return miterAt(base,bottom?0:int(h.y)-1,k,uv.x,uv.y,bottom?0.:1.);}
 if(type==5)return axialBoundaryPosition(base,f,uv);
 if(type==0){int axis=f/2,a=(axis+1)%3,b=(axis+2)%3;float s=f%2==0?-1.:1.;vec3 p=vec3(0);p[axis]=s*.5;p[a]=s*(uv.x-.5);p[b]=uv.y-.5;return p*h.yzw;}
 if(type==1){int edges=int(h.y);if(f<edges){vec4 e=valueAt(base+1+f);return vec3(mix(e.xy,e.zw,uv.x),uv.y*h.w);}int k=f-edges;return carrierPosition(base,vec3(uv,k%2==0?0.:1.),k/2);}
 if(type==2){vec4 e=valueAt(base+1+f);return vec3(mix(e.xy,e.zw,uv.x),uv.y*h.z);}
 if(type==3){int n=int(h.z),edge=f/n,sector=f%n;vec4 e=valueAt(base+1+edge);vec2 rz=mix(e.xy,e.zw,uv.y);return radialAt(base+1+int(h.y),n,sector,rz,uv.x);}
 return vec3(bandPosition(base+1+f*2,uv),h.z);
}`;
export const carrierVertexGLSL=`#version 300 es
precision highp float;
layout(location=0)in mat4 aPlacement;
layout(location=4)in vec2 aDefinition;
uniform mat4 uViewProjection;
uniform int uSurfaceFirst;
out vec3 vWorld;out vec4 vStencil;
${carrierGLSL}
void main(){if(gl_VertexID>=int(aDefinition.y)*6){vWorld=vec3(0);vStencil=vec4(0);gl_Position=vec4(2,2,2,1);return;}int base=int(aDefinition.x);vec3 local=carrierSurface(base,gl_VertexID+uSurfaceFirst*6);vStencil=int(valueAt(base).x)==22?vec4(local,valueAt(base).w):vec4(0);vWorld=(aPlacement*vec4(local,1)).xyz;gl_Position=uViewProjection*vec4(vWorld,1);}`;
export function attachCarrierBlock(gl,program){const index=gl.getUniformBlockIndex(program,'CarrierDefinitions');if(index===gl.INVALID_INDEX)throw Error('source definition block missing');gl.uniformBlockBinding(program,index,0);}
