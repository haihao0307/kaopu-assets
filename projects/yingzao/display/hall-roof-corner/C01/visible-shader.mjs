// Visible boundaries are evaluated directly from one circle rule and four poses.
export const vertexSource=`#version 300 es
precision highp float;precision highp int;
uniform mat4 viewProjection;uniform float radius,stepAngle,depth,s0,c0;
uniform vec2 arc0,bottom;uniform vec3 origin,translation[4];uniform mat3 frame;
uniform float reflected[4],offset[4];
out vec3 vLocal;out vec3 vSource;out vec3 vWorld;
vec2 stableMix(vec2 a,vec2 b,float t){return t==0.?a:t==1.?b:mix(a,b,t);}
vec2 arc(int i){float d=float(i)*stepAngle,d2=d*d;float s=d*(1.+d2*(-.16666666666666667+d2*(.008333333333333333-d2*.0001984126984126984)));float cm1=d2*(-.5+d2*(.041666666666666664+d2*(-.001388888888888889+d2*.0000248015873015873)));return arc0+radius*vec2(c0*cm1-s0*s,s0*cm1+c0*s);}
vec2 uv(int n){if(n==0)return vec2(0,0);if(n==1)return vec2(1,0);if(n==2||n==3)return vec2(0,1);if(n==4)return vec2(1,0);return vec2(1,1);}
void main(){int id=gl_VertexID/6;vec2 st=uv(gl_VertexID%6),q;float z;
 if(id<24){int side=id/12,i=id%12;q=stableMix(bottom,stableMix(arc(i),arc(i+1),st.x),st.y);z=float(side)*depth;}
 else if(id<36){int i=id-24;q=stableMix(arc(i),arc(i+1),st.x);z=st.y*depth;}
 else{q=stableMix(bottom,arc(id==36?0:12),st.x);z=st.y*depth;}
 vLocal=vec3(q,z);int k=gl_InstanceID;vec3 s=origin+frame*vLocal+translation[k];if(reflected[k]>.5)s.x=offset[k]-s.x;vSource=s;vWorld=vec3(s.x,s.z,-s.y);gl_Position=viewProjection*vec4(vWorld,1.);}`;
export const fragmentSource=`#version 300 es
precision highp float;in vec3 vWorld;uniform vec3 eye;out vec4 color;
void main(){vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(dot(n,eye-vWorld)<0.)n=-n;float a=max(dot(n,normalize(vec3(-1.,1.5,1.))),0.);float b=max(dot(n,normalize(vec3(1.,.8,-1.))),0.);vec3 c=vec3(.56,.28,.19)*(.32+.65*a+.42*b);color=vec4(pow(c/(c+vec3(.32)),vec3(1./2.2)),1.);}`;
export function setWedgeUniforms(gl,program,doc){
 const p=doc.parameters,f=doc.sourceFrame,u=n=>gl.getUniformLocation(program,n);
 const arc0=[p.center[0]+p.radius*Math.cos(p.angleStart),p.center[1]+p.radius*Math.sin(p.angleStart)];
 for(const[n,v]of Object.entries({radius:p.radius,stepAngle:p.angleStep,depth:p.depth,s0:Math.sin(p.angleStart),c0:Math.cos(p.angleStart)}))gl.uniform1f(u(n),v);
 gl.uniform2fv(u('arc0'),arc0);gl.uniform2fv(u('bottom'),p.bottom);gl.uniform3fv(u('origin'),f.origin);gl.uniformMatrix3fv(u('frame'),false,new Float32Array(f.axes.flat()));
 gl.uniform3fv(u('translation[0]'),new Float32Array(doc.placements.flatMap(x=>x.translation||[0,0,0])));
 gl.uniform1fv(u('reflected[0]'),new Float32Array(doc.placements.map(x=>'offset'in x?1:0)));
 gl.uniform1fv(u('offset[0]'),new Float32Array(doc.placements.map(x=>x.offset||0)));
}
