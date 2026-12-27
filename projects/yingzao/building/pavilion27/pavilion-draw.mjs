import {compilePavilion} from './mother.mjs';

const vertex=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D controls;
uniform mat3 view;
uniform vec3 center;
uniform float span;
uniform vec3 offset;
uniform vec4 camera;
uniform ivec3 layoutAt;
out vec3 vWorld;
out vec3 vWoodP;
flat out mat3 vWoodToWorld;
flat out uint vWoodSeed;
flat out uint vIdentity;
flat out float vStoneTop;
vec4 fetch4(int pos){
  int width=textureSize(controls,0).x;
  return texelFetch(controls,ivec2(pos%width,pos/width),0);
}
float field(vec4 b,vec2 uv){
  return mix(mix(b.x,b.y,uv.x),mix(b.z,b.w,uv.x),uv.y);
}
void main(){
  int region=gl_VertexID/6;
  int k=gl_VertexID%6;
  vec2 uv=vec2((k==1||k==2||k==4)?1.:0.,(k==2||k==4||k==5)?1.:0.);
  int op=layoutAt.x+4*(region/layoutAt.z);
  vec4 a=fetch4(op),b=fetch4(op+1);
  vec3 p;
  if(a.x==2.){
    float angle=6.283185307179586*mod(float(region%layoutAt.z)+uv.x,b.y)/b.y;
    float radius=mix(a.z,b.x,uv.y);
    p=vec3(radius*vec2(cos(angle),sin(angle)),mix(a.y,a.w,uv.y));
  }else{
    vec4 c=fetch4(op+2),d=fetch4(op+3);
    p=vec3(field(vec4(a.yzw,b.x),uv),field(vec4(b.yzw,c.x),uv),field(vec4(c.yzw,d.x),uv));
    if(a.x==1.)p=p.zxy;
  }
  int pose=layoutAt.y+4*gl_InstanceID;
  vec4 origin=fetch4(pose),X=fetch4(pose+1),Y=fetch4(pose+2),Z=fetch4(pose+3);
  mat3 frame=mat3(X.xyz,Y.xyz,Z.xyz);
  vWorld=view*((frame*p+origin.xyz-center)/span)-offset;
  int fiber=int(X.w);
  mat3 woodFrame=(fiber==0?mat3(frame[2],frame[0],frame[1]):(fiber==2?mat3(frame[1],frame[2],frame[0]):frame));
  vWoodP=(fiber==0?p.zxy:(fiber==2?p.yzx:p))/16.535434;
  vWoodToWorld=view*woodFrame;
  vWoodSeed=uint(Y.w);
  vIdentity=uint(origin.w);
  vStoneTop=-1.e7;
  float depth=-vWorld.z;
  gl_Position=vec4(vWorld.xy*camera.xy,depth*camera.z-camera.w,depth);
}`;
const basic=`#version 300 es
precision highp float;
precision highp int;
in vec3 vWorld;
flat in uint vIdentity;
uniform bool orange;
out vec4 color;
void main(){
  vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  if(dot(n,vWorld)>0.) n=-n;
  vec3 l=normalize(vec3(-1.,1.,.83)),r=normalize(vec3(1.,.5,.83));
  vec3 a=orange?vec3(1.,.09084171,.03310477):vec3(.69,.636,.528);
  vec3 x=a*(.235+.065*n.y+.69*vec3(.63,.80,1.)*max(dot(n,l),0.)+.56*vec3(1.,.78,.57)*max(dot(n,r),0.));
  color=vec4(mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,greaterThan(x,vec3(.0031308))),1.);
}`;

// Some perpendicular rail pairs occupy the same top and bottom gauges
// at a crossing. Give the earlier rail both shared patches. Only
// split the display intervals of the other rail, never its material domain,
// side walls, pose or fibers. Verify orthogonality, gauge and full coverage.
export function railOwners(doc,members){
  const rails=members.filter(m=>doc.stocks[m.stock].mother==='rail');
  const dot=(a,b)=>a.reduce((n,v,j)=>n+v*b[j],0),out=new Map();
  for(const r of rails){
    const [w,len,h]=doc.stocks[r.stock].section,cuts=[];
    for(const a of rails){
      if(a.id>=r.id||r.stage!==a.stage)continue;
      const [w2,len2,h2]=doc.stocks[a.stock].section;
      if(h!==h2||Math.abs(dot(a.axes[1],r.axes[1]))>1e-7||Math.abs(dot(a.axes[2],r.axes[2]))<.99999999)continue;
      const delta=a.origin.map((v,j)=>v-r.origin[j]),s=dot(delta,r.axes[1]);
      if(Math.abs(dot(delta,r.axes[2]))>1e-6||Math.abs(s)+w2/2>=len/2||
         Math.abs(dot(delta,a.axes[1]))+w/2>=len2/2)continue;
      cuts.push([s-w2/2,s+w2/2,a.id]);
    }
    if(cuts.length)out.set(r.id,cuts.sort((a,b)=>a[0]-b[0]));
  }
  return out;
}
function *displayBatches(doc,members,stocks){
  const claims=railOwners(doc,members);
  for(const [i,s] of stocks.entries()){
    const poses=members.filter(m=>m.stock===i).sort((a,b)=>a.stage-b.stage||a.id-b.id);
    const full=poses.filter(m=>!claims.has(m.id));
    if(full.length)yield {i,poses:full,skin:s.skin};
    for(const m of poses){
      const cuts=claims.get(m.id);if(!cuts)continue;
      const skin=s.skin.flatMap(q=>{
        if(!q.slice(9,13).every(z=>z===q[9]))return [q];
        const spans=[];let start=q[5];
        for(const [lo,hi] of cuts){
          if(lo<=start||hi>=q[7])throw Error('外圈横件公共区间无效');
          spans.push([start,lo]);start=hi;
        }
        spans.push([start,q[7]]);
        return spans.map(([a,b])=>[...q.slice(0,5),a,a,b,b,...q.slice(9)]);
      });
      yield {i,poses:[m],skin};
    }
  }
}

export function pavilionDraw(canvas,preserveDrawingBuffer=false,options={}){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true,preserveDrawingBuffer});
  if(!gl)throw Error('此浏览器未提供 WebGL 2，不能显示亭榭母函数。');
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,options.fragment||basic]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const key=Object.fromEntries(['controls','view','center','span','offset','camera','layoutAt','orange'].map(k=>[k,gl.getUniformLocation(program,k)]));
  let tex=null,commands=[],count=0,bytes=0,n=0;
  function reset(){
    if(tex)gl.deleteTexture(tex);
    tex=null;commands=[];count=0;bytes=0;n=0;
    gl.clearColor(37/255,39/255,42/255,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  }
  function upload(doc){
    reset();const {stocks,members}=compilePavilion(doc);
    const data=[];
    for(const {i,poses,skin} of displayBatches(doc,members,stocks)){
      const start=data.length/4,chords=doc.stocks[i].chords||1;
      for(const event of skin){
        if(event.length>16||!event.every(Number.isFinite))throw Error('亭榭边界事件无效');
        data.push(...event,...Array(16-event.length).fill(0));
      }
      const at=data.length/4;
      for(const {origin,axes,fiber,id,role,stage} of poses){
        const seed=Math.imul(id+24027,0x9e3779b1)>>>8;
        data.push(...origin,id*256+role,...axes[0],fiber,...axes[1],seed,...axes[2],stage);
      }
      const vertexCount=skin.length*6*chords;
      commands.push({start,at,chords,vertexCount,sizes:doc.stages.map(s=>poses.filter(m=>m.stage<=s.id).length)});
      count+=vertexCount*poses.length/3;n+=poses.length;
    }
    const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const width=Math.min(limit,1024),height=Math.ceil(data.length/(4*width));
    if(height>limit)throw Error('显卡不支持当前的亭榭母函数表。');
    const values=new Float32Array(width*height*4);values.set(data);bytes=values.byteLength;
    gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,width,height);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,values);
    if(gl.getError()!==gl.NO_ERROR)throw Error('亭榭函数参数未能送入显卡。');
  }
  function draw(args){
    if(!tex||gl.isContextLost())return;
    const {view,center,span,offset,camera,stage=4,orange=false}=args;
    if(!Number.isInteger(stage)||stage<0||stage>4)throw RangeError('stage');
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(key.view,false,view);
    gl.uniform3fv(key.center,center);gl.uniform1f(key.span,span);
    gl.uniform3fv(key.offset,offset);gl.uniform4fv(key.camera,camera);
    if(!options.fragment)gl.uniform1i(key.orange,orange?1:0);
    if(options.setUniforms)options.setUniforms(gl,program,args);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(key.controls,0);
    for(const cmd of commands){
      const instances=cmd.sizes[stage];if(!instances)continue;
      gl.uniform3i(key.layoutAt,cmd.start,cmd.at,cmd.chords);
      gl.drawArraysInstanced(gl.TRIANGLES,0,cmd.vertexCount,instances);
    }
  }
  return {gl,draw,upload,reset,dispose(){reset();gl.deleteProgram(program);},get count(){return count;},get members(){return n;},get bytes(){return bytes;}};
}
