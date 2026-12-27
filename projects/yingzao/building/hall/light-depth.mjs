// Visibility from two high, fixed directions. Only depth is retained. The
// lighting pass uses exactly the same placement tables and functions as the view.

export const visibilityGLSL=`
uniform highp sampler2DShadow uSkyA, uSkyB;
uniform mat4 uSkyClipA, uSkyClipB;
uniform float uSkyTexel;
uniform int uSkyDepthOnly;
uniform highp vec2 uDepthRange;
// Depth is linear in camera space so the resolution of the 24-bit buffer
// remains bounded under the eaves. 2^24-1 = 17 * 986895. Each depth step
// reserves 17 consecutive slots, one for each potentially coincident member
// at a fan corner. No slot can cross into the next step or the clear depth.
float hallDrawDepth(uint tags) {
  float depth=clamp((1./gl_FragCoord.w-uDepthRange.x)/uDepthRange.y,0.,1.);
  return (17.*floor(depth*986894.+.5)+float(tags>>24u))/16777215.;
}
float skyLight(highp sampler2DShadow map, mat4 projection, vec3 world, vec3 normal, vec3 dir) {
  vec3 q=(projection*vec4(world,1.)).xyz*.5+.5;
  if(any(greaterThanEqual(abs(q-.5),vec3(.5)))) return 1.;
  // Derive a receiver-plane depth slope for the PCF footprint without
  // moving the component or the light. Conservative clamp at grazing angles.
  vec3 n=mat3(projection)*normal;
  vec2 slope=clamp(-n.xy*sign(n.z)/max(abs(n.z),.000001),vec2(-1.25),vec2(1.25));
  q.z-=uSkyTexel*(.33+.62*(1.-abs(dot(normal,dir))));
  float v=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 delta=vec2(float(i),float(j))*uSkyTexel*1.18;
    float k=float((i==0?2:1)*(j==0?2:1));
    v+=k*texture(map,vec3(q.xy+delta,q.z+dot(delta,slope)));
  }
  return v*(1./16.);
}
float skyOcclusion(vec3 p,vec3 n) {
  if(uSkyTexel<=0.)return 1.;
  float a=skyLight(uSkyA,uSkyClipA,p,n,normalize(vec3(-.54,1.,.48)));
  float b=skyLight(uSkyB,uSkyClipB,p,n,normalize(vec3(.59,1.,.14)));
  return .724+.172*a+.104*b;
}
`;

export function ceilingLight(gl,Matrix4,Vector3) {
  const matrix=[new Matrix4(),new Matrix4()];
  const direction=[new Vector3(-.54,1,.48).normalize(),new Vector3(.59,1,.14).normalize()];
  const available=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const size=Math.min(available,gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0],gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1],2560);
  const unit=3, tex=gl.TEXTURE_2D, fb=gl.FRAMEBUFFER;
  const depth=w=>{
    const handle=gl.createTexture();
    gl.bindTexture(tex,handle);
    gl.texStorage2D(tex,1,gl.DEPTH_COMPONENT24,w,w);
    gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(tex,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    gl.bindTexture(tex,null);
    return handle;
  };
  const maps=[depth(size),depth(size)], empty=depth(1),target=gl.createFramebuffer();
  let last=null,valid=false,renders=0;
  function use(enabled) {
    for(let i=0;i<2;i++){
      gl.activeTexture(gl.TEXTURE0+unit+i);
      gl.bindTexture(tex,enabled?maps[i]:empty);
    }
    gl.activeTexture(gl.TEXTURE0);
  }
  function prepare(tag,center,radius,draw) {
    if(tag===last)return;
    const old=gl.getParameter(gl.VIEWPORT);
    const w=radius*1.002;
    const proj=new Matrix4().makeOrthographic(-w,w,w,-w,w,3*w);
    use(false);
    gl.bindFramebuffer(fb,target);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    gl.viewport(0,0,size,size);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(.8,1.);
    try{
      for(let i=0;i<2;i++) {
        gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,maps[i],0);
        if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('未能建立高位遮光深度帧');
        gl.clear(gl.DEPTH_BUFFER_BIT);
        const eye=center.clone().addScaledVector(direction[i],w*2);
        const inv=new Matrix4().lookAt(eye,center,new Vector3(0,1,0)).setPosition(eye).invert();
        matrix[i].multiplyMatrices(proj,inv);
        draw(matrix[i],null,true);
        renders++;
      }
      valid=true;last=tag;
    }finally{
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(fb,null);
      gl.viewport(...old);use(true);
    }
  }
  function uniforms(p,depthPass,camera) {
    const loc=k=>gl.getUniformLocation(p,k);
    gl.uniform1i(loc('uSkyDepthOnly'),depthPass?1:0);
    gl.uniform2f(loc('uDepthRange'),camera.near,camera.far-camera.near);
    gl.uniform1i(loc('uSkyA'),unit);gl.uniform1i(loc('uSkyB'),unit+1);
    if(!depthPass) {
      gl.uniformMatrix4fv(loc('uSkyClipA'),false,matrix[0].elements);
      gl.uniformMatrix4fv(loc('uSkyClipB'),false,matrix[1].elements);
      gl.uniform1f(loc('uSkyTexel'),valid?1/size:0);
    }
  }
  function dispose() {
    gl.deleteFramebuffer(target);
    for(const t of [...maps,empty])gl.deleteTexture(t);
  }
  use(false);
  return {prepare,uniforms,dispose,stats:()=>({size,renders,valid})};
}
