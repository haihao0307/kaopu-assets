// Solid identity attachment for clicks. Multisampling cannot mix two IDs.
// Use the same viewport scale as the normal view and only its 3×3 neighbourhood.
export function pickPass(gl) {
  const target=gl.createFramebuffer(),owned=[];
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  function attach(format,where){
    const rb=gl.createRenderbuffer();
    owned.push(rb);
    gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
    gl.renderbufferStorage(gl.RENDERBUFFER,format,3,3);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,where,gl.RENDERBUFFER,rb);
  }
  attach(gl.RGBA8,gl.COLOR_ATTACHMENT0);
  attach(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT);
  const valid=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  if(!valid)throw Error('无法建立构件辨认通道');
  const pixels=new Uint8Array(36);
  function read(state,px,py,draw,data){
    state.picking=true;
    state.crop=[1-px,1-py];
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.clearColor(0,0,0,0);gl.disable(gl.DITHER);
    try{
      draw();gl.readPixels(0,0,3,3,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      for(const i of [4,1,3,5,7,0,2,6,8]){
        const k=4*i;
        if(pixels[k+3]!==255)continue;
        const id=pixels[k]+pixels[k+1]*256-1;
        if(data.seq.role[id]!==pixels[k+2])throw Error('构件身份输出与角色不符');
        return id;
      }
      return -1;
    }finally{
      state.picking=false;state.crop=null;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.enable(gl.DITHER);gl.clearColor(37/255,39/255,42/255,1);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    }
  }
  return {read,dispose(){gl.deleteFramebuffer(target);for(const b of owned)gl.deleteRenderbuffer(b);}};
}
