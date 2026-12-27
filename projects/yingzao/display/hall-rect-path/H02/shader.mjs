import {miteredPathCarrierGLSL} from '../../../r110/path-shader.mjs';
import {carrierGLSL,carrierVertexGLSL} from '../../../r68/carrier-shader.mjs';
import {longitudinalGLSL} from '../../../r90/longitudinal-glsl.mjs';
// The retained pathRing function supplies the miter frame. No octagonal surface is displayed.
const shared=miteredPathCarrierGLSL.slice(0,miteredPathCarrierGLSL.indexOf('vec3 carrierSurface'));
export const rectanglePathCarrierGLSL=`${shared}\n${longitudinalGLSL}
bool rectSourceReflection=false;
vec3 rectPathPosition(int b,vec3 q,int region){
 vec3 material=longitudinalPosition(b+6,q,0);float t=material.x+.5,y=material.y-.5;int i=region+1;vec4 p=valueAt(b+5);
 vec2 a=pathStation(b,i),c=pathStation(b,i+1),A=pathRing(b,i,2).xy-a,B=pathRing(b,i+1,2).xy-c;
 return vec3(mix(a,c,t)+p.xy+y*mix(A,B,t),material.z+(region==0?(1.-t)*p.w:0.));
}
vec3 carrierPosition(int b,vec3 q,int region){return rectPathPosition(b,q,region);}
vec3 carrierSurface(int b,int vertex){
 int f=vertex/6,region=f<16?f/4:f==16?0:3,face=f<16?2+f%4:f==16?0:1;
 vec2 uv=carrierUV(vertex%6);if(rectSourceReflection)uv.x=1.-uv.x;
 int axis=face/2,a=(axis+1)%3,c=(axis+2)%3;float sign=face%2==0?-1.:1.;vec3 p=vec3(0);
 p[axis]=sign*.5;p[a]=sign*(uv.x-.5);p[c]=uv.y-.5;
 return rectPathPosition(b,p+.5,region);
}`;
export const rectanglePathVertexGLSL=carrierVertexGLSL.replace(carrierGLSL,rectanglePathCarrierGLSL)
 .replace('int base=int(aDefinition.x);','int base=int(aDefinition.x);rectSourceReflection=fract(aDefinition.x)>.1;')
 .replace('vStencil=int(valueAt(base).x)==22?vec4(local,valueAt(base).w):vec4(0);','vStencil=vec4(0);');
