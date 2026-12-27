import {grainPath} from './grain.mjs';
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
flat out uint vWoodSeed;flat out float vOwner;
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
  int fiber=int(X.w)&3;vOwner=floor(X.w*.25);
  mat3 woodFrame=(fiber==0?mat3(frame[2],frame[0],frame[1]):(fiber==2?mat3(frame[1],frame[2],frame[0]):frame));
  float gauge=length(frame[0]);
  vWoodP=gauge*(fiber==0?p.zxy:(fiber==2?p.yzx:p))/16.535434;
  vWoodToWorld=view*(woodFrame/gauge);
  vec3 info=fetch4(op+3).yzw;
  if(info.z>1.5){
    int at=int(info.x);vec4 a0=fetch4(at),a1=fetch4(at+1);
    for(int i=2;i<16;i++){
      if(i>=int(info.z)||p.y<=a1.x)break;
      a0=a1;a1=fetch4(at+i);
    }
    // Use the same section coordinates for both faces at a turn.
    if(abs(p.y-a1.x)<abs(p.y-a0.x))a0=a1;
    float theta=a0.w;vec2 t=vec2(cos(theta),sin(theta)),n=vec2(-t.y,t.x);
    vec2 rel=p.yz-a0.xy;
    vWoodP=gauge*vec3(p.x,a0.z+dot(rel,t),dot(rel,n))/16.535434;
    vec2 along=vec2(cos(info.y),sin(info.y));
    vWoodToWorld=view*frame*mat3(vec3(1,0,0),vec3(0,along),vec3(0,-along.y,along.x))/gauge;
  }else if(info.z<-.5){
    vec3 t=fetch4(int(info.x)).xyz;
    vec3 u=normalize(cross(t,abs(t.z)<.9?vec3(0,0,1):vec3(1,0,0)));
    mat3 wood=mat3(u,t,cross(u,t));
    vWoodP=gauge*(transpose(wood)*p)/16.535434;
    vWoodToWorld=view*frame*wood/gauge;
  }
  // Keep longitudinal detail slow even on long members. Diameter and end rings
  // retain the original scale. The signed distance is continuous through bends.
  vWoodP.y*=.55;
  vWoodSeed=uint(Y.w);
  vIdentity=uint(origin.w);
  vStoneTop=Z.w;vHeight=(frame*p+origin.xyz).z;
  float depth=-vWorld.z;
  gl_Position=vec4(vWorld.xy*camera.xy,depth*camera.z-camera.w,depth);
  // Exact full duplicates have already been consolidated. At a shared plane
  // use a stable owner priority only in the depth comparison, never in world
  // coordinates, wood coordinates or the source-side measurement.
  float order=float((vWoodSeed>>8u)&255u)/255.-.5;
  gl_Position.z+=order*6.e-6*depth;
}`;
// The short-sample quadratic lateral bend grows without bound on roof runs.
// Grain direction is already supplied by the host frame. Retain Wood Mother
// rings, knots, noise and the bounded, species-profile wave only.
function straightTimber(fragment){
  const sample="uWoodSettings.z,.025,.012,0.,1.,-1.,0)";
  if(!fragment.includes(sample))throw Error("木纹轴向参数版本不匹配");
  return fragment.replace(sample,"uWoodSettings.z,0.,0.,0.,1.,-1.,0)");
}
export function frameDraw(canvas,preserveDrawingBuffer=false,options={}){
  const gl=canvas.getContext('webgl2',{antialias:!options.resolve,alpha:false,depth:true,preserveDrawingBuffer});
  if(!gl)throw Error('此浏览器未提供 WebGL 2，不能显示剖架母函数。');
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,straightTimber(options.fragment)]]){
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
      const {skin}=stocks.get(i);poses.sort((a,b)=>a.stage-b.stage||(a.reveal??0)-(b.reveal??0)||a.id-b.id);
      const spec=grainPath(skin,poses[0]),offset=data.length/4;
      if(spec?.path)for(const [j,station] of spec.path.entries()){
        const [y,z,d,theta]=station;
        data.push(y,z,d,j?(theta+spec.path[j-1][3])*.5:theta);
      }
      if(spec?.dir)data.push(...spec.dir,0);
      const start=data.length/4,chords=doc.stocks[i].stock.chords||1;
      for(const event of skin){
        if(event.length>16||!event.every(Number.isFinite))throw Error('剖架边界事件无效');
        data.push(...event,...Array(16-event.length).fill(0));
        if(spec?.dir||spec?.path){
          if(event.length>13)throw Error('木纹参考架占位冲突');
          if(spec.path){
            const y=(event[5]+event[6]+event[7]+event[8])/4;
            const j=spec.path.findIndex(a=>a[0]>=y);
            data[data.length-2]=spec.path[j<0?spec.path.length-2:Math.max(j-1,0)][3];
          }
          data[data.length-3]=offset;data[data.length-1]=spec.path?.length??-1;
        }
      }
      const at=data.length/4;
      for(const {origin,axes,fiber,id,role,seed,stone,depthClass=0} of poses){

        data.push(...origin,id*256+role,...axes[0],(spec?.fiber??fiber)+4*depthClass,...axes[1],seed,...axes[2],stone);
      }
      const vertexCount=skin.length*6*chords;
      commands.push({start,at,chords,vertexCount,keys:poses.map(m=>m.stage+(m.reveal??0)),sizes:[0,1,2,3,4].map(s=>poses.filter(m=>m.stage<=s).length)});
      count+=vertexCount*poses.length/3;n+=poses.length;
    }
    const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const width=Math.min(limit,1024),height=Math.ceil(data.length/(4*width));
    if(height>limit)throw Error('显卡不支持当前的剖架母函数表。');
    const values=new Float32Array(width*height*4);values.set(data);bytes=values.byteLength;
    gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,width,height);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,values);
    if(gl.getError()!==gl.NO_ERROR)throw Error('剖架函数参数未能送入显卡。');
  }
  // Four independent color/depth samples per display pixel, with no
  // stored geometry. Pick IDs are always read at the original resolution.
  let target;
  function release(){
    if(!target)return;
    gl.deleteFramebuffer(target.fb);gl.deleteRenderbuffer(target.rgb);gl.deleteRenderbuffer(target.depth);target=null;
  }
  function prepare(w,h){
    if(target&&(target.w!==w||target.h!==h))release();
    if(!target){
      const limit=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
      if(w>limit||h>limit||w*h>16777216)return false;
      const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      function attach(kind,fmt){
        const r=gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,kind,gl.RENDERBUFFER,r);return r;
      }
      target={w,h,fb,rgb:attach(gl.COLOR_ATTACHMENT0,gl.RGBA8),depth:attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24)};
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);release();return false;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);return true;
  }
  function draw(args){
    if(!tex||gl.isContextLost())return;
    const {view,center,span,offset,camera,stage=4,orange=false}=args;
    if(!Number.isInteger(stage)||stage<0||stage>4)throw RangeError('stage');
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const resolve=options.resolve&&!args.picking&&prepare(w*2,h*2);
    gl.viewport(0,0,resolve?w*2:w,resolve?h*2:h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(key.view,false,view);
    gl.uniform3fv(key.center,center);gl.uniform1f(key.span,span);
    gl.uniform3fv(key.offset,offset);gl.uniform4fv(key.camera,camera);
    if(!options.fragment)gl.uniform1i(key.orange,orange?1:0);
    if(options.setUniforms)options.setUniforms(gl,program,args);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(key.controls,0);
    for(const cmd of commands){
      let instances=cmd.sizes[stage];if(args.reveal!=null)while(instances>0&&cmd.keys[instances-1]>args.reveal)instances--;if(!instances)continue;
      gl.uniform3i(key.layoutAt,cmd.start,cmd.at,cmd.chords);
      gl.drawArraysInstanced(gl.TRIANGLES,0,cmd.vertexCount,instances);
    }
    if(resolve){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,0,w*2,h*2,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
  }
  return {gl,draw,upload,reset,dispose(){release();reset();gl.deleteProgram(program);},get count(){return count;},get members(){return n;},get bytes(){return bytes;}};
}
