// Direct scalar-rule evaluation. No position/index geometry buffer is used.
export const widthFoldGLSL=`
uniform vec4 uShape0; // length,width,height,headStraight
uniform vec4 uShape1; // foldRun,transitionRun,lowerBevel,lowerPositiveEventLag
float eventX(int j){if(j==0)return 0.;if(j==1)return uShape0.w;if(j<=5){float k=float(j-1);return uShape0.w+uShape1.x*k*(k+1.)/20.;}if(j==6)return uShape0.w+uShape1.x+uShape1.y;return uShape0.x;}
vec3 eventCorner(int j,int e){
 float W=uShape0.y,H=uShape0.z,k=clamp(float(j-1),0.,4.);
 float width=j<=5?W-W*.5*(4.-k)*(5.-k)/20.:W;
 float a=(W-width)*.5,I=j>=6?W/20.:0.;
 float y=e==0||e==5?a+I:e==1||e==4?W-a-I:e==2||e==3?W-a:a;
 float z=e<2?0.:e==2||e==7?uShape1.z:e==3||e==6?H-W*.25:H;
 return vec3(eventX(j)+(j==6&&e==2?uShape1.w:0.),y,z);
}
vec3 eventWall(int s,int e,float u,float v){
 vec3 a=eventCorner(s,e),b=eventCorner(s+1,e),c=eventCorner(s+1,(e+1)%8),d=eventCorner(s,(e+1)%8);
 if(e%4==3)return u+v<=1.?a+u*(b-a)+v*(d-a):c+(1.-u)*(d-c)+(1.-v)*(b-c);
 return u>=v?a+u*(b-a)+v*(c-b):a+v*(d-a)+u*(c-d);
}
vec3 widthFoldPosition(vec3 q,int region){int s=region/8,e=region%8;float x=mix(eventX(s),eventX(s+1),q.x);return mix(vec3(x,uShape0.y*.5,uShape0.z*.5),eventWall(s,e,q.x,q.z),q.y);}
vec3 widthFoldBoundary(int domain,vec2 q){if(domain<56)return widthFoldPosition(vec3(q.x,1.,1.-q.y),domain);int end=(domain-56)/8,e=(domain-56)%8;return widthFoldPosition(vec3(float(end),q.x,end==1?q.y:1.-q.y),(end==1?6:0)*8+e);}
`;
export function shapeUniforms(gl,program,p){gl.uniform4f(gl.getUniformLocation(program,'uShape0'),p.length,p.width,p.height,p.headStraight);gl.uniform4f(gl.getUniformLocation(program,'uShape1'),p.foldRun,p.transitionRun,p.lowerBevel,p.lowerPositiveEventLag);}
export function compileProgram(gl,vertex,fragment,{feedback=[]}={}){
 const p=gl.createProgram();for(const[type,source]of[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}
 if(feedback.length)gl.transformFeedbackVaryings(p,feedback,gl.INTERLEAVED_ATTRIBS);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
}
