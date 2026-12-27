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
out float vHeight;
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
  float gauge=length(frame[0]);
  vWoodP=gauge*(fiber==0?p.zxy:(fiber==2?p.yzx:p))/16.535434;
  vWoodToWorld=view*(woodFrame/gauge);
  vWoodSeed=uint(Y.w);
  vIdentity=uint(origin.w);
  vStoneTop=Z.w;vHeight=(frame*p+origin.xyz).z;
  float depth=-vWorld.z;
  gl_Position=vec4(vWorld.xy*camera.xy,depth*camera.z-camera.w,depth);
  // Exact full duplicates have already been consolidated. At a shared plane
  // use a stable owner priority only in the depth comparison, never in world
  // coordinates, wood coordinates or the source-side measurement.
  float order=float((vWoodSeed>>8u)&255u)/255.-.5;
  int usageCode=int(vIdentity&255u);
  // These four plates have coplanar marks and zero-thickness foot squares.
  // Their priority changes only depth ownership, never geometric height.
  float priority=usageCode>=8 ? float(8-usageCode) :
     (usageCode==0?1.0:usageCode==2?0.:usageCode==5?-.75:-1.);
  float front=dot(view[2],offset)+center.z/span>=0.? 1.:-1.;
  gl_Position.z+=usageCode>=8 ? front*priority*5.e-3*depth : (priority+order*.28)*5.e-6*depth;
}`;
export function frameDraw(canvas,preserveDrawingBuffer=false,options={}){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true,preserveDrawingBuffer});
  if(!gl)throw Error('此浏览器未提供 WebGL 2，不能显示地盘母函数。');
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,options.fragment]]){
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
  function upload(doc,compiled,scope=null){
    reset();const {stocks,members}=compiled;
    const groups=new Map(); for(const m of members){if(scope&&!scope.has(m.id))continue;if(!groups.has(m.stock))groups.set(m.stock,[]);groups.get(m.stock).push(m);}
    const data=[];
    for(const [i,poses]of groups){
      const {skin}=stocks.get(i);poses.sort((a,b)=>a.stage-b.stage||a.id-b.id);
      const start=data.length/4,chords=doc.stocks[i].stock.chords||1;
      for(const event of skin){
        if(event.length>16||!event.every(Number.isFinite))throw Error('地盘边界事件无效');
        data.push(...event,...Array(16-event.length).fill(0));
      }
      const at=data.length/4;
      for(const {origin,axes,fiber,id,role,seed,stone} of poses){

        data.push(...origin,id*256+role,...axes[0],fiber,...axes[1],seed,...axes[2],stone);
      }
      const vertexCount=skin.length*6*chords;
      commands.push({start,at,chords,vertexCount,sizes:[0,1,2,3,4].map(s=>poses.filter(m=>m.stage<=s).length)});
      count+=vertexCount*poses.length/3;n+=poses.length;
    }
    const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const width=Math.min(limit,1024),height=Math.ceil(data.length/(4*width));
    if(height>limit)throw Error('显卡不支持当前的地盘母函数表。');
    const values=new Float32Array(width*height*4);values.set(data);bytes=values.byteLength;
    gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,width,height);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,values);
    if(gl.getError()!==gl.NO_ERROR)throw Error('地盘函数参数未能送入显卡。');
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
