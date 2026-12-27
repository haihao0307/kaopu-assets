// Film-only secondary motion. No chip buffers or stored triangles.
const vertex=`#version 300 es
precision highp float;
uniform mat4 vp,model;
uniform vec4 layoutCut;
uniform float time;
out vec3 tint;
float hash(float s){return fract(sin(s*139.37+31.2)*15683.37);}
void main(){
 float id=float(gl_InstanceID), seed=id+layoutCut.w*137.;
 float beat=floor(id/36.),phase=hash(seed+2.);
 float birth=(beat+.12*phase)/20.;
 float age=time-birth;
 bool curl=mod(id,36.)<3.;
 float life=.093+.065*hash(seed+3.);
 if(age<0.||age>=life){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t=age/life,signZ=hash(seed+7.)<.5?-1.:1.;
 float x=(hash(seed+8.)-.5)*4.+3.5*sin(beat*1.73);
 float z=(hash(seed+4.)-.5)*6.;
 if(layoutCut.w>0.&&mod(beat,3.)==1.){
  x*=.57; z=(5.6+(layoutCut.y*.5-6.4)*hash(seed+5.))*(layoutCut.w==1.?1.:signZ);
 }
 if(layoutCut.w==2.&&abs(x)>4.35)x*=.7;
 float yaw=hash(seed+9.)*6.283,tilt=hash(seed+12.)*6.283+t*10.;
 vec3 a=vec3(cos(yaw),0.,sin(yaw)),b=vec3(-a.z,0.,a.x),up=vec3(0,1,0);
 vec3 pos=vec3(x,10.-birth*4.,z)+a*t*(4.+hash(seed+1.)*9.)+up*t*(21.+hash(seed+11.)*14.-41.*t);
 int k=gl_VertexID%6;
 float u=(float(gl_VertexID/6)+(k==1||k==2||k==4?1.:0.))/20.;
 float v=k==2||k==4||k==5?1.:-1.;
 float scale=(.48+.75*hash(seed+10.))*(1.-smoothstep(.72,1.,t))*smoothstep(0.,.06,t);
 float angle=tilt+(curl?u*8.7:u*.8);
 vec3 radial=cos(angle)*a+sin(angle)*up;
 vec3 ribbon=.39*radial+b*(.54*u+.145*v*(1.-.5*u));
 vec3 chip=vec3(cos(tilt)*a+sin(tilt)*up)*(u-.5)*.72+b*v*.12*(1.-u*u)+.05*radial;
 pos+=scale*(curl?ribbon:chip);
 vec3 n=curl?radial:cross(b,cos(tilt)*a+sin(tilt)*up);
 tint=mix(vec3(.68,.38,.16),vec3(1.,.84,.55),hash(seed+15.))*(.62+.55*abs(dot(n,normalize(vec3(.3,.8,.55)))));
 gl_Position=vp*model*vec4(pos,1.);
}`;
const fragment=`#version 300 es
precision highp float;
uniform vec2 depthRange;in vec3 tint;out vec4 rgba;
void main(){gl_FragDepth=clamp((1./gl_FragCoord.w-depthRange.x)/depthRange.y,0.,1.);rgba=vec4(tint,1.);}`;
const programs=new WeakMap();
export function shavings(gl,VP,state,members,camera){
 if(state.cut==null||state.cut<=.001||state.cut>=1||state.picking||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let p=programs.get(gl);
 if(!p){
  p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  programs.set(gl,p);
 }
 const {b,i}=members.byGroup.get(state.toolId)[0],a=b.parameters;
 const cull=gl.isEnabled(gl.CULL_FACE);gl.disable(gl.CULL_FACE);
 gl.useProgram(p);const loc=n=>gl.getUniformLocation(p,n);
 gl.uniformMatrix4fv(loc('model'),false,b.placements[i].elements);gl.uniformMatrix4fv(loc('vp'),false,VP.elements);
 gl.uniform4f(loc('layoutCut'),a.width,a.depth,a.slotWidth,['single-slot','one-sided-notch','cross-slot-bridged'].indexOf(a.topLayout.type));
 gl.uniform2f(loc('depthRange'),camera.near,camera.far-camera.near);
 gl.uniform1f(loc('time'),state.cut*1.12);
 gl.drawArraysInstanced(gl.TRIANGLES,0,120,720);
 if(cull)gl.enable(gl.CULL_FACE);
}
export function cutShader(src){
 return src.replace('uniform int uPicking;', 'uniform int uPicking;uniform mat4 cutLocal;uniform float cutting;')
 .replace('if(uPicked==int(id))',`
 if(cutting>0. && uScene==0){
   vec3 q=(cutLocal*vec4(vWorld,1.)).xyz;
   float fresh=1.-smoothstep(.01,.055,abs(q.y-(10.-4.*cutting)));
   vec2 cell=q.xz*vec2(1.3,6.7);
   cell.y+=.37*sin(q.x*1.1+q.z*2.)+.15*sin(q.x*3.);
   cell.x+=sin(floor(cell.y)*71.)*5.;
   float r=fract(sin(dot(floor(cell),vec2(71.7,33.2)))*19253.);
   vec2 d=fract(cell)-.5+.36*(fract(vec2(23.7,47.1)*r)-.5);
   float tool=length(d*vec2(1.,1.65))+.055*sin(33.*d.x+r*41.);
   float lip=exp(-pow(abs(tool-.32)*15.,2.))*smoothstep(.55,.95,r);
   float pit=(1.-smoothstep(.05,.41,tool))*smoothstep(.54,.95,r);
   color.rgb=mix(color.rgb,color.rgb*vec3(1.12,1.085,1.02)*(.97+.07*r-.42*pit+.22*lip)+vec3(.047,.029,.012),fresh*smoothstep(.001,.05,cutting));
 }
 if(uPicked==int(id))`);
}
