window.catalog50={"zx85":{"name":"ZX85USB-5A","blade":true,"offset":true,"rubber":true,"cyl":1,"entry":"ZX85USB-5A.html","series":"zx","config":{"schemaVersion":1,"id":"zx85","model":"ZX85USB-5A","revision":"R41","factory":{"id":"zx85-native","export":"zx85NativeOriginal.create"},"source":{"file":"../Derived_R27/ZX85USB-5A_R27_高精度无损本体.KaoPu","sha256":"549581b0010c278a050427a162d86e92e185e56fa0e86909151daa596aa7143c"},"frame":{"length":"m","angle":"rad","forward":"+X","left":"+Y","up":"+Z","native":{"length":"mm","angle":"deg","scaleToMeters":0.001,"yawOffsetRad":3.141592653589793}},"capabilities":{"track":{"status":"exposed"},"boom":{"status":"exposed"},"arm":{"status":"exposed"},"bucket":{"status":"exposed"},"slew":{"status":"exposed"},"blade":{"status":"exposed"},"sideSwing":{"status":"unexposed-native-assembly"}},"commands":{"boom":{"previewRate":0.3,"unit":"rad/s","nativeField":"boomDegrees"},"arm":{"previewRate":0.38,"unit":"rad/s","nativeField":"armDegrees"},"bucket":{"previewRate":0.55,"unit":"rad/s","nativeField":"linkageDegrees"},"slew":{"previewRate":0.55,"unit":"rad/s","nativeField":"slewDegrees"},"blade":{"previewRate":0.19,"unit":"rad/s","nativeField":"bladeDegrees"},"track":{"call":"setTravel","inputs":["leftMM","rightMM"]}},"topology":{"boomLiftCylinders":1}},"usesSolids":false,"key":"zx85","modules":{"runtime":"zx.js","factory":"zx85.js","inputs":"zx85-inputs.js"}},"zx135":{"name":"ZX135US-7H","blade":true,"cyl":2,"entry":"ZX135US-7H.html","series":"zx","config":{"schemaVersion":1,"id":"zx135","model":"ZX135US-7H","revision":"R41","factory":{"id":"zx135-r19","export":"createZX135US7H"},"source":{"file":"../../Hitachi_ZX135US-7H/Rebuild_R19/kaopu-object/ZX135US-7H_R19_本体.KaoPu","sha256":"df7cf32e3088363dad550aa3e2600f7448af723252a2c6eb104f016258711f7f"},"frame":{"length":"m","angle":"rad","forward":"+X","left":"+Y","up":"+Z"},"capabilities":{"track":{"status":"exposed"},"boom":{"status":"exposed"},"arm":{"status":"exposed"},"bucket":{"status":"exposed"},"slew":{"status":"exposed"},"blade":{"status":"exposed"},"sideSwing":{"status":"absent"}},"commands":{"boom":{"previewRate":0.3,"unit":"rad/s"},"arm":{"previewRate":0.38,"unit":"rad/s"},"bucket":{"previewRate":0.55,"unit":"rad/s"},"slew":{"previewRate":0.55,"unit":"rad/s"},"blade":{"previewRate":0.19,"unit":"m/s"},"track":{"call":"setTrackDistances","inputs":["leftM","rightM"]}},"topology":{"boomLiftCylinders":2}},"usesSolids":true,"key":"zx135","modules":{"runtime":"zx.js","factory":"zx135.js","kernel":"zx-pair.js","solids":"zx-solids.js"}},"zx200":{"name":"ZX200-7","cyl":2,"entry":"ZX200-7.html","series":"zx","config":{"schemaVersion":1,"id":"zx200","model":"ZX200-7","revision":"R41","factory":{"id":"zx200-r18","export":"createDerivedZX200"},"source":{"file":"../R18_两台挖机靠谱本体/ZX200-7_靠谱本体.KaoPu","sha256":"dc8b534bfda51d0ea0d98ac03b14b5dc635c664fb729da06df777bae1ce7babf"},"frame":{"length":"m","angle":"rad","forward":"+X","left":"+Y","up":"+Z"},"capabilities":{"track":{"status":"exposed"},"boom":{"status":"exposed"},"arm":{"status":"exposed"},"bucket":{"status":"exposed"},"slew":{"status":"exposed"},"blade":{"status":"absent"},"sideSwing":{"status":"absent"}},"commands":{"boom":{"previewRate":0.3,"unit":"rad/s"},"arm":{"previewRate":0.38,"unit":"rad/s"},"bucket":{"previewRate":0.55,"unit":"rad/s"},"slew":{"previewRate":0.55,"unit":"rad/s"},"blade":{"previewRate":0.19,"unit":"rad/s"},"track":{"call":"setTrackDistances","inputs":["leftM","rightM"]}},"topology":{"boomLiftCylinders":2}},"usesSolids":true,"key":"zx200","modules":{"runtime":"zx.js","factory":"zx200.js","kernel":"zx-pair.js","solids":"zx-solids.js"}},"shovel":{"name":"EX8000-7 正铲","mining":true,"dump":true,"entry":"EX8000-7-shovel.html","series":"ex","config":{"id":"large-pink","name":"EX8000-7 粉湖","size":"large","attachment":"shovel","pink":true,"position":[-5.15,9.6],"mass":827},"key":"shovel","modules":{"runtime":"ex.js"}},"backhoe":{"name":"EX8000-7 反铲","mining":true,"entry":"EX8000-7-backhoe.html","series":"ex","config":{"id":"large","name":"EX8000-7 原色","size":"large","attachment":"backhoe","pink":false,"position":[-5.15,-9.6],"mass":839},"key":"backhoe","modules":{"runtime":"ex.js"}}};window.volume50={"records":552,"blocks":102,"nodes":35021,"groups":238,"nativeB":5902336,"files":{"runtime.js":19030,"shared.js":251086,"zx-solids.js":1159746,"zx-pair.js":508109,"zx85-inputs.js":955695,"zx85.js":1452874,"zx135.js":65765,"zx200.js":329711,"zx.js":237998,"ex.js":603438,"index.html":479,"ZX85USB-5A.html":481,"ZX135US-7H.html":482,"ZX200-7.html":479,"EX8000-7-shovel.html":497,"EX8000-7-backhoe.html":499,"registry.js":4693}};
(async()=>{
'use strict';
const catalog=window.catalog50,params=new URLSearchParams(location.search);
if(!catalog)throw Error("請複製完整目錄 / Missing registry.js");
const query=params.get('machine')||params.get('model');
const id=window.active50=window.entry50||(Object.hasOwn(catalog,query)?query:'zx85');
const model=catalog[id],branch=model.series,ex=branch==='ex',entry=window.entry50?model.entry:'index.html';
const stats=window.volume50,files=stats.files;
window.dual50=ex&&(params.has('dual')||params.get('scene')==='coast');
const loaded=new Set([entry,'runtime.js','registry.js']),pending=new Map(),slots=[];
const fmt=n=>n.toLocaleString('en-US');
function update(){
 const field=document.querySelector('#used50');
 if(field)field.textContent=fmt([...loaded].reduce((n,k)=>n+files[k],0))+' B · '+loaded.size+' 個檔案 / files';
}
const decode=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
window.decode48=s=>{
 if(typeof s==='string')return decode(s);
 if(!slots[s.id])throw Error('缺少零件數據 / Missing part '+s.id);
 return slots[s.id].slice();
};

document.getElementById('model').textContent = model.name;
if (!window.DecompressionStream || !crypto.subtle) throw Error('Browser update required');
let expandSolid;
(()=>{// Helical sweep in mm. The two ground ends retain the cut boundary from CAD.
function spring56(turns,segments,sides,wire,outer,front,back){
 const w=wire/2,r=outer/2-w,d=back-front+wire,arc=2*Math.PI*turns*r,L=Math.hypot(arc,d);
 const xyz=new Float32Array((segments+1)*sides*3),idx=new Uint32Array(6*segments*sides);
 let lo=Infinity,hi=-Infinity;
 for(let j=0;j<=segments;j++){
  const u=j/segments,t=u*turns*Math.PI*2,c=Math.cos(t),s=Math.sin(t);
  for(let i=0;i<sides;i++){
   const phi=i*Math.PI*2/sides,h=w*Math.sin(phi),a=r+w*Math.cos(phi),b=h*d/L;
   const v=j*sides+i,k=v*3;
   xyz[k]=front-w+d*u-h*arc/L;
   lo=Math.min(lo,xyz[k]);hi=Math.max(hi,xyz[k]);
   xyz[k+1]=c*a-s*b;xyz[k+2]=s*a+c*b;
   if(j<segments){
    const next=j*sides+(i+1)%sides,q=6*v;
    idx[q]=v;idx[q+1]=next;idx[q+2]=next+sides;
    idx[q+3]=v;idx[q+4]=next+sides;idx[q+5]=v+sides;
   }
  }
 }
 const scale=(front-back+.9)/(hi-lo);
 for(let i=0;i<xyz.length;i+=3)xyz[i]=(xyz[i]-lo)*scale+back-.45;
 for(let i=0;i<xyz.length;i++)xyz[i]*=Math.fround(.001);
 return [xyz,idx]
}
function expandSpring56(bytes,unplanes53){
 const head=new DataView(bytes.buffer,bytes.byteOffset),size=head.getUint32(0,true);
 const [args,offset,n,m,extra,cut]=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
 let at=4+size;
 function column(count,width){
  const v=width===2?new Uint16Array(count):new Uint32Array(count);
  for(let b=0;b<width;b++)for(let i=0;i<count;i++)v[i]|=bytes[at++]<<(b*8);
  return v
 }
 const [points,faces]=spring56(...args),map=column(points.length/3,4),order=column(faces.length/3,4);
 for(const a of [map,order]){
  let last=0;
  for(let i=0;i<a.length;i++)a[i]=last+=(a[i]>>>1)^-(a[i]&1);
 }
 const patch=column(extra*4,4),ends=column(cut*4,2),normals=column(points.length+extra*3,4);
 const rest=unplanes53(bytes.slice(at)),out=new Uint8Array(rest.length+12*(2*n+m));
 out.set(rest.subarray(0,offset));out.set(rest.subarray(offset),offset+12*(2*n+m));
 const pos=new Uint32Array(out.buffer,offset,n*3),src=new Uint32Array(points.buffer);
 const tri=new Uint32Array(out.buffer,offset+24*n,3*m);
 for(let i=0;i<map.length;i++)if(map[i]!==65535){
  for(let k=0;k<3;k++)pos[map[i]*3+k]=src[3*i+k]
 }
 for(let i=0;i<patch.length;i+=4)pos.set(patch.subarray(i+1,i+4),patch[i]*3);
 for(let i=0;i<order.length;i++)if(order[i]){
  const code=order[i]-1,a=code-code%3;
  for(let k=0;k<3;k++)tri[a+k]=map[faces[3*i+(code+k)%3]]
 }
 for(let i=0;i<ends.length;i+=4)tri.set(ends.subarray(i+1,i+4),ends[i]*3);
 const shading=new Uint32Array(out.buffer,offset+12*n,3*n);
 const lag=3*args[2]*Math.round(args[1]/args[0]);
 for(let i=lag;i<points.length;i++)normals[i]^=normals[i-lag];
 for(let i=0;i<map.length;i++)if(map[i]!==65535){
  for(let k=0;k<3;k++)shading[map[i]*3+k]=normals[3*i+k]
 }
 for(let i=0;i<extra;i++)for(let k=0;k<3;k++)shading[3*patch[i*4]+k]=normals[points.length+i*3+k];
 return out
}
expandSolid=expandSpring56})();
const readModel = (function modelLoader(manifest) {
  const ui = document.getElementById('download');
  const label = document.getElementById('phase');
  const retry = document.getElementById('retry');
  const bar = document.getElementById('progress');
  const counter = document.getElementById('bytes');
  const zh = navigator.language.toLowerCase().startsWith('zh');
  const queue = [];
  let active = 0, total = 0, received = 0, retrying = 0, paused;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const mb = value => (value / 1e6).toFixed(2);
  function update() {
    if (!ui.isConnected) return;
    const ratio = total ? received / total : 0;
    bar.value = ratio;
    counter.textContent = Math.floor(100 * ratio) + '% · ' + mb(received) + ' / ' + mb(total) + ' MB';
    label.textContent = paused ? (zh ? '下載中斷，已保留進度' : 'Download paused')
      : retrying ? (zh ? '正在重新連線…' : 'Reconnecting…')
      : ratio === 1 ? (zh ? '正在組裝模型…' : 'Building model…')
      : zh ? '正在載入模型' : 'Loading model';
  }
  function schedule(job) {
    return new Promise((resolve, reject) => {
      const run = () => {
        active++;
        job().then(resolve, reject).finally(() => {
          active--;
          queue.shift()?.();
        });
      };
      if (active < 4) run();
      else queue.push(run);
    });
  }
  function resume() {
    if (!paused) {
      paused = new Promise(resolve => {
        retry.hidden = false;
        retry.onclick = () => {
          paused = null;
          retry.hidden = true;
          update();
          resolve();
        };
      });
      update();
    }
    return paused;
  }
  async function piece([hash, length], dest, refresh) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    let idle, offset = 0;
    const deadline = setTimeout(abort, 60000);
    const reset = () => {
      clearTimeout(idle);
      idle = setTimeout(abort, 15000);
    };
    try {
      reset();
      const response = await fetch('./data/' + hash + '.bin', {
        signal: controller.signal, cache: refresh ? 'reload' : 'force-cache'
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const reader = response.body.getReader();
      for (;;) {
        const {value, done} = await reader.read();
        if (done) break;
        reset();
        dest.set(value, offset);
        offset += value.length;
        received += value.length;
        update();
      }
      if (offset !== length) throw Error('Incomplete data');
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', dest));
      if (Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') !== hash)
        throw Error('Checksum mismatch');
    } catch (error) {
      controller.abort();
      received -= offset;
      update();
      throw error;
    } finally {
      clearTimeout(idle);
      clearTimeout(deadline);
    }
  }
  async function reliable(part, dest) {
    for (let attempt = 0; ; attempt++) {
      if (paused) await paused;
      try {
        await piece(part, dest, attempt > 0);
        return;
      } catch (error) {
        if (attempt % 3 === 2) {
          if (!ui.isConnected) throw error;
          await resume();
        } else {
          retrying++;
          update();
          await wait(600 * (1 + attempt % 3));
          retrying--;
          update();
        }
      }
    }
  }
  return async file => {
    const parts = manifest[file];
    const length = parts.reduce((sum, part) => sum + part[1], 0);
    const data = new Uint8Array(length);
    total += length;
    update();
    let pos = 0;
    await Promise.all(parts.map(part => {
      const dest = data.subarray(pos, pos += part[1]);
      return schedule(() => reliable(part, dest));
    }));
    const stream = new Response(data).body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };
})({"ex.js":[["0da4146c550796f2cae80c5e31cd4fc687faacb9002ae670ba55310af4a09b1e",196608],["64077c2f4c35ae9f0317442f5ac122abd6f41cdad52192902eb91d7f697e9c7a",196608],["27c37ef34bee12bc19a14c9a1b05e13e453db8227e6ef752dfb9c639e5f6e1f0",194818]],"shared.js":[["af9876240653337037d011947db1ec02eb0eb6ac53c36e75a8ee2e81b70932e8",196608],["2153739aac5274b2bbc97974d4410186dfcf016bca92f1b23a52f02ff530d76b",47868]],"zx-pair.js":[["99d6495396d714cc9ec856057c053315f8481b4d0ab7b866b3d1625a03cdacd0",196608],["06428a5309840b45fc8b69f6521e0fae6dd7c24492c688cdd69a790b5d4a73b3",196608],["dbfc47b273570e59c5446b2619797be5d0b479997fbe6e7cbee64065ec305dbf",102211]],"zx-solids.js":[["c6f024918835ef31cc75b4b63a663f594e18a4a2b54a80c264db4b74e221ceca",196608],["1cacea6e30bdba323f7a6bde678432558857c5d55e82e60e32dbc6744e3dbe31",196608],["45f110df85358a13bcc395df26bb790978bd2dab952d4dc7eeddbe3a137fb694",196608],["af11042a3975735655090f9a336ffdaec475c9b60d835a064be04d825b09552a",196608],["ad6edf986c0c820ce860f83c0c00a7a93e49a9c6a0e3cff4e7237591b544cf1e",196608],["95f34caa5dbe5337d29a3f4acafeaf9b60b253223de7741315ddfa99d02e1bea",140696]],"zx.js":[["c8431f55bee8e1874f9679e844a4fc929ba298f02ffce3c82fb966514cc64d68",196608],["fbdd51b27581986325601fbabd5bbc9cc8ae495e8fb834d9b2d5093b22e19071",35124]],"zx135.js":[["e9bb6ea019a2a2e5206b50b2eb9e8bff6dbb7cbcc36cdfcdbca2728abe78e920",64219]],"zx200.js":[["c84eba5308b903bc8ab089afd979bee546f724e08293fcc05ff837089a004401",196608],["ec41127eaff1ae82aa6e20a31379221cae840803e173a91a358b1a02c6593104",124588]],"zx85-inputs.js":[["87840513763e1641d34f313efdd7320cdc914b2abff756a9d453a43860decdd0",196608],["5a806ab7742ee1000d265c1c7a5269686b1e3eb44ac78c03d91430777ac827a8",196608],["f6c3e31f735057201950de78e33bec6d1297133ef36ca4b5d31f4017c0738d85",196608],["5834d3c7153aa9582c283530f21482376c5fa39c19736881b79493b7e2233c97",196608],["8c9e573933eaab86411f0b1fbbc7107aa2f60d6e007af9d110ae8a797b245d23",142857]],"zx85.js":[["f95a60022a8da07058bd2dccb2250c3c3342f969ac0d15300437686db932fea4",196608],["c4505bda219304594b6739929a0b593482a0b223f45f4ab1a231cb6e72e63d7b",196608],["52fd4f1e14a0ee07038625a785145dce68ac3862675af73b9536d97c259b042e",196608],["c9f760b7ef12786853c7d1067d81af4b5cfbb56300123016b60d0b8b3350a344",196608],["b5569b2f49eff11dfe43c2ef30e5f3a997af1146af7af2db5ac4eb1fd9dcd25d",196608],["5975c25440873a579d5f7075bddb543ed98618596d8b3dd2dc347d30cd9b311e",196608],["553fa9ebdeac367aedd5c3d6db88a50222908542546e5bd912365047374d97f3",196608],["479a92f02f67a994b664ea4f32933eefe9022ffff87d3b47897c239066a409d6",39486]]});
// Recover local triangle strips from recent vertices, signed offsets
// and the highest index emitted in each continuous span.
function unplanes53(src){
 const d=new DataView(src.buffer,src.byteOffset),count=d.getUint32(0,true),n=d.getUint32(4,true),base=8+count*8;
 const rest=decodeWords(src.slice(base+4*n)),out=new Uint32Array(rest.length/4+n);
 const words=new Uint32Array(rest.buffer);
 let j=0,pos=0,read=0;
 for(let k=0;k<count;k++){
  const start=d.getUint32(8+k*8,true),end=d.getUint32(12+k*8,true);
  if(start<pos||end<start||end>out.length)throw Error('Invalid span');
  out.set(words.subarray(read,read+start-pos),pos);read+=start-pos;
  let last=0,peak=0;
  for(let i=start;i<end;i++,j++){
   const off=base+j;
   const c=src[off]|src[off+n]<<8|src[off+n*2]<<16|src[off+n*3]<<24;
   if(c<9)last=out[i-c-1];
   else{
    const z=c-9;
    last=((z&1)?peak+1:last)+((z>>>2)^(-((z>>>1)&1)));
   }
   out[i]=last;if(last>peak)peak=last;
  }
  pos=end;
 }
 if(j!==n||words.length-read!==out.length-pos)throw Error('Invalid topology');
 out.set(words.subarray(read),pos);
 return new Uint8Array(out.buffer)
}
function decodeWords(src){
 const n=new DataView(src.buffer).getUint32(0,true),base=4+2*n,count=(src.length-base)/4;
 if(!Number.isInteger(count)||count<0)throw Error('Invalid solid block');
 const words=new Uint32Array(n);
 let j=base;
 for(let i=0;i<n;i++){
  const ref=src[4+i]|src[4+n+i]<<8,back=ref&32767;
  if(back>i)throw Error('Invalid solid reference');
  if(back)words[i]=words[i-back]^((ref&32768)<<16);
  else{words[i]=src[j]|src[j+count]<<8|src[j+2*count]<<16|src[j+3*count]<<24;j++}
 }
 if(j!==base+count)throw Error('Invalid solid size');
 return new Uint8Array(words.buffer)
}
function unpack(bytes){
 let count=0, floats;
 if(new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true)===0){
  count=new DataView(bytes.buffer,bytes.byteOffset).getUint32(4,true);
  if(!count||8+8*count>=bytes.length)throw Error('Invalid coordinates');
  const dst=new Uint8Array(count*8);
  for(let k=0;k<8;k++)for(let i=0,off=8+k*count;i<count;i++){
   const j=i*8+k;
   dst[j]=bytes[off+i]^(i>=2?dst[j-16]:0);
  }
  floats=new DataView(dst.buffer);
  bytes=bytes.subarray(8+count*8);
 }
 const d=new DataView(bytes.buffer,bytes.byteOffset),out=new Uint8Array(d.getUint32(0,true));
 let dest=0;
 for(let i=4;i<bytes.length;){
  const run=d.getUint32(i,true),src=d.getUint32(i+4,true),len=d.getUint32(i+8,true);
  i+=12;out.set(bytes.subarray(i,i+run),dest);dest+=run;i+=run;
  if(src+len>dest)throw Error('數據超出範圍 / Invalid offset');
  out.copyWithin(dest,src,src+len);dest+=len;
 }
 if(dest!==out.length)throw Error('數據長度不符 / Invalid length');
 let text=new TextDecoder().decode(out);
 if(count){
  let i=0;
  text=text.replace(/\x01/g,()=>{
   const s=String(floats.getFloat64(8*i++,true));
   return s.startsWith("0.")?s.slice(1):s;
  });
  if(i!==count)throw Error("Invalid coordinate count");
 }
 return JSON.parse(text);
}

function load(file,format='module') {
  if (!pending.has(file)) pending.set(file, readModel(file).then(bytes => {
    loaded.add(file);
    update();
    return format === 'solids' ? expandSolid(bytes,unplanes53) : format === 'inputs' ? bytes : unpack(bytes);
  }));
  return pending.get(file);
}
let assembled;
window.chain50=(file)=>assembled??=load(file,'solids').then(bytes=>{
 const d=new DataView(bytes.buffer);
 const size=d.getUint32(0,true);
 const {index,ranges}=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
 for(const [id,start,end] of ranges)slots[id]=bytes.subarray(4+size+start,4+size+end);
 return {index,buffer:slots[44].slice().buffer};
});
// One provider per model. Shared sections are resolved before executing the factory.
// Each factory has a private lexical scope, including its material and pose caches.
const providers=new Map(),kernels=new Map();
function prepare(key){
 if(providers.has(key))return providers.get(key);
 const plan=catalog[key].modules;
 const job=Promise.all([
  load(plan.factory),plan.kernel&&load(plan.kernel),plan.inputs&&load(plan.inputs,'inputs'),
  plan.solids&&window.chain50(plan.solids)
 ]).then(([unit,library,packed])=>{
  const inputs=[],parts=Object.assign([],unit.items);
  if(packed){
   const view=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
   for(let pos=0;pos<packed.length;){
    const length=view.getUint32(pos,true);pos+=4;
    if(pos+length>packed.length)throw Error('Incomplete input '+key);
    inputs.push(packed.subarray(pos,pos+length));pos+=length;
   }
   if(inputs.length!==unit.fields)throw Error('Input count '+key);
  }
  if(library){
   slots.forEach((b,i)=>{if(b)parts[i]={id:i}});
   parts[9]=library.decal
  }
  const code=unit.program.map(item=>typeof item==='number'?library.sections[item]:item).join('');
  return {code,parts,inputs,kernel:library?.kernel,plan};
 });
 providers.set(key,job);return job;
}
function factory51(code){
 const el=document.createElement('script');
 el.textContent='"use strict";document.currentScript.factory=('+code+');';
 document.body.append(el);el.remove();
 if(!el.factory)throw Error('Assembly function unavailable');
 return el.factory;
}
window.createZX51=async(key,shared)=>{
 const {code,parts,inputs,kernel,plan}=await prepare(key);
 if(kernel&&!kernels.has(plan.kernel))kernels.set(plan.kernel,factory51(kernel)(shared));
 const result=await factory51(code)(shared,parts,inputs,kernels.get(plan.kernel));
 providers.delete(key);pending.delete(plan.factory);
 if(plan.inputs)pending.delete(plan.inputs);
 return result;
};


const [common,unit]=await Promise.all([load('shared.js'),load(model.modules.runtime),ex?null:prepare(id)]);

pending.delete('shared.js');pending.delete(model.modules.runtime);
const runtime=Object.values(files).reduce((a,b)=>a+b,0);
const mb=x=>(x/1e6).toFixed(1);
const info={entry:(files[entry]/1000).toFixed(1),entryB:fmt(files[entry]),nativeB:fmt(stats.nativeB),runtimeB:fmt(runtime),sumB:fmt(runtime+stats.nativeB),native:mb(stats.nativeB),runtime:mb(runtime),total:mb(runtime+stats.nativeB),records:stats.records,blocks:stats.blocks,nodes:fmt(stats.nodes),groups:stats.groups};
info.menu=Object.values(catalog).map(m=>'<a href="'+m.entry+'">'+m.name+'</a>').join('');
const patch=s=>s.replace(/@@(\w+)@@/g,(m,key)=>info[key]??m);
const html=patch(unit.html);
document.open();document.write(html);document.close();update();const translation=document.createElement("script");translation.textContent=common.hk;document.body.append(translation);translation.remove();
if(ex&&!window.dual50)document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn||btn.disabled)return;
 const select=Object.values(catalog).find(m=>m.series==='ex'&&m.config.id===btn.dataset.machine);
 let dest;
 if(select&&select!==model)dest=select.entry;
 if(btn.id==='cycle')dest=model.entry+'?dual=cycle';
 if(btn.id==='studio')dest=model.entry+'?scene=coast';
 if(dest){ev.preventDefault();ev.stopImmediatePropagation();location.href=dest}
},true);

const engine=factory51(common.engine)(factory51(common.three)());
if(engine.THREE.REVISION!=='187')throw Error('Three.js revision mismatch');
window.engine52=()=>engine;
delete common.three;delete common.engine;
for(const key of unit.order){
 const el=document.createElement('script');
 el.textContent=patch(common[key]??unit.scripts[key]);
 document.body.append(el);el.remove();
}
if(id==='backhoe'){
 const head=document.querySelector('header.masthead'),bar=document.querySelector('.command-bar'),fps=document.getElementById('fps');
 const style=document.createElement('style');
 style.textContent=[
 'body header.masthead#modelBar{display:flex;flex-wrap:nowrap;height:52px;min-height:52px;gap:clamp(6px,.8vw,16px)!important;padding:0 12px!important;overflow:hidden;background:#222930}',
 '#modelBar .identity{display:flex;gap:9px;align-items:center}body header#modelBar.masthead .identity .hitachi{height:1em!important;width:auto!important}#modelBar .identity{font-size:clamp(13px,1.27vw,22px)}',
 'body header.masthead#modelBar h1.workbench-title{font:800 clamp(17px,1.72vw,30px)/1.1 Arial,sans-serif!important;letter-spacing:-.4px;margin:0;white-space:nowrap}#modelBar h1 small,#modelBar #all47,#modelBar #package{display:none!important}',
 '#modelBar #storage49{display:inline-block;background:transparent;border:0;padding:0;font:500 13px system-ui!important;color:#b9cbd9;white-space:nowrap}#modelBar #storage49:before{display:none}',
 '#modelBar nav{display:flex;gap:5px;align-items:center;min-width:0;overflow-x:auto;scrollbar-width:thin}#modelBar nav a{font:600 clamp(11px,.92vw,15px)/1.2 Arial,system-ui,sans-serif;text-decoration:none;color:#deebf3;white-space:nowrap;padding:7px clamp(5px,.55vw,10px);border-radius:4px;border:1px solid #46535e;background:#29343e}',
 '#modelBar nav a:hover,#modelBar nav a[aria-current]{background:#195d7c;color:white;border-color:#408db0}body header#modelBar #fps{display:block!important;margin-left:auto;flex:none;color:#77dbff;min-width:62px;text-align:right}',
 '.command-bar #lighting{display:flex;gap:4px}.command-bar #speed,.command-bar #scene-mode{font:12px system-ui;color:#b5c8d6;white-space:nowrap}',
 '@media(max-width:1150px){body header.masthead#modelBar h1.workbench-title{font-size:16px!important}#modelBar .identity{font-size:12px}#modelBar nav a{padding:6px 4px;font-size:11px}#modelBar nav{gap:3px}}'
 ].join('');document.head.append(style);
 head.id='modelBar';
 const size=document.getElementById('storage49');
 size.textContent=files[entry]+' B';
 const nav=document.createElement('nav');
 for(const [k,m] of Object.entries(catalog)){
  const a=document.createElement('a');a.href=m.entry;a.textContent=window.hk50.pair(m.name);if(k===id)a.setAttribute('aria-current','page');nav.append(a)
 }
 
 const end=bar.querySelector('.actions');
 for(const node of [head.querySelector('#speed'),head.querySelector('#scene-mode'),head.querySelector('#lighting'),head.querySelector('#package + button')])if(node&&node!==size)bar.insertBefore(node,end);
 head.append(fps,nav);
 const dock=document.querySelector('.dock'),split=dock.querySelector('.separation-bar'),status=dock.querySelector('.status-bar');
 dock.id='compact50';
 const keyboard=status.querySelector('#keyboard-help');
 dock.querySelector('.motion-bar').title=keyboard.textContent;
 const info=status.querySelector('#configuration-size');
 size.title=info.textContent;
 const readout=split.querySelector('span');
 readout.after(...status.children);
 split.append(document.getElementById('speed'),document.getElementById('scene-mode'));
 status.hidden=true;
 if(!window.dual50)bar.querySelector('.machine-mode').hidden=true;
 style.textContent+=[
 'body header#modelBar #storage49{margin-left:auto;flex:none}body header#modelBar #fps{margin-left:0}body header#modelBar nav{margin:0}',
 '#compact50 [hidden],#compact50 #configuration-size,#compact50 #keyboard-help{display:none!important}',
 '#compact50 .command-bar,#compact50 .motion-bar,#compact50 .separation-bar{gap:5px;padding:4px 0;align-items:center;font-size:11px}',
 '#compact50 .separation-bar{border:0;color:#c6d6e1}#compact50 #group-look{margin:0}#compact50 #group{width:clamp(120px,11vw,175px)}#compact50 #split{flex:1 1 95px;max-width:15vw}',
 '#compact50 #picked{flex:2 1 140px}#compact50 #scene-mode{color:#a6bacb}#compact50 #speed{white-space:nowrap;color:#c3dcea}#compact50 #showPhase{width:auto}',
 '#compact50 .configuration label[for=paint]{display:none}#compact50 .axes{gap:5px;flex:1 1 335px}#compact50 .axes .axis{gap:3px;grid-template-columns:auto minmax(31px,1fr) 26px;min-width:91px}',
 '#compact50 .views,#compact50 .actions,#compact50 .configuration,#compact50 .travel,#compact50 .track-mode{gap:3px;margin-right:0}',
 '#compact50 button,#compact50 select,#compact50 summary{padding:4px clamp(4px,.38vw,7px);font-size:clamp(11px,.77vw,13px);line-height:1.25}',
 '@media(max-width:1399px){#compact50 .actions input{width:60px}#compact50 button,#compact50 select,#compact50 summary{padding:4px 3px}#compact50 .command-bar,#compact50 .motion-bar,#compact50 .separation-bar{gap:3px}#compact50 .axes{flex-basis:295px}}',
 '@media(max-width:1099px){#compact50 .axes{flex-basis:100%}#compact50 #split{max-width:30vw}}'
 ].join('');
 const tip=new MutationObserver(()=>{for(const n of [readout,document.getElementById('picked')])n.title=n.textContent});
 for(const n of [readout,document.getElementById('picked')]){n.title=n.textContent;tip.observe(n,{childList:true,subtree:true,characterData:true})}

 const family=bar.querySelector('#lighting + button');
 if(family)split.insertBefore(family,split.querySelector('#track-settings'));
 style.textContent+='body #compact50 .separation-bar #speed{width:auto}#compact50 #scene-mode{display:none}#compact50 .separation-bar>span:first-of-type{max-width:16vw;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;display:block}#compact50 #picked{flex:1 1 90px}#compact50 #group{width:125px}#compact50 .axes{flex:1 1 0;min-width:0}#compact50 .axes .axis{flex:1 1 0;min-width:0}#compact50 button,#compact50 select,#compact50 summary{font-size:11px;padding:4px}#compact50 .command-bar,#compact50 .motion-bar,#compact50 .separation-bar{gap:4px} @media(min-width:1050px){#compact50 .command-bar,#compact50 .motion-bar,#compact50 .separation-bar,#compact50 .travel,#compact50 .axes,#compact50 .actions,#compact50 .views{flex-wrap:nowrap}#compact50 .axes{min-width:395px}#compact50 .command-bar,#compact50 .motion-bar,#compact50 .separation-bar{zoom:clamp(.72,var(--fit),1)}#compact50 .axis{line-height:1.15}}@media(max-width:1049px){#compact50 .axes{flex-basis:100%}#compact50 .axes .axis{min-width:110px}}';
 const fit=()=>dock.style.setProperty('--fit',String((innerWidth-20)/1480));
 fit();addEventListener('resize',fit);
 for(const [sel,text] of Object.entries({'[data-view=whole]':'整機 / All','[data-view=lower]':'下車 / Base','[data-view=front]':'工作裝置 / Tools','[data-view=cab]':'駕駛位 / Cab','[data-drive-mode=left]':'左履帶 / Left','[data-drive-mode=both]':'雙履帶 / Both','[data-drive-mode=right]':'右履帶 / Right','[data-drive=forward]':'前進 / Fwd','[data-drive=backward]':'倒車 / Rev'})){
  const b=dock.querySelector(sel);if(b){b.title=b.textContent+' '+b.title;b.textContent=text}
 }

 const brief=n=>{
  const t=n.textContent;
  if(t.startsWith('拖動拆裝進度')||t.startsWith('拖动拆装进度'))n.textContent='Esc 裝回 / Restore';
  if(t.startsWith('點選零件查看名稱')||t.startsWith('点击零件查看名称'))n.textContent='點選零件 / Pick part';
 };
 for(const n of [document.getElementById('picked'),document.getElementById('showPhase')]){
  brief(n);new MutationObserver(()=>brief(n)).observe(n,{childList:true,characterData:true,subtree:true});
 }
 style.textContent+='#compact50 .command-bar:has(#stair-controls:not([hidden])){flex-wrap:wrap}#compact50 .command-bar:has(#stair-controls:not([hidden])) .actions{flex-wrap:wrap}';

}


document.title = 'Hitachi ' + window.hk50.pair(model.name);
document.querySelector('#modelBar nav')?.remove();
if (!ex) document.querySelector('footer nav')?.remove();
if (ex && !window.dual50) {
  for (const button of document.querySelectorAll('button[data-machine]')) button.remove();
}
document.getElementById('all47')?.remove();
const homeLink = document.createElement('a');
homeLink.href = '/#tools/metal/hitachi';
homeLink.textContent = '‹ kaopu.to';
homeLink.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;color:#deebf3;white-space:nowrap;font:650 14px system-ui;flex:none;padding:0 4px;text-decoration:none';
window.kaopuMountHome?.(homeLink);
document.querySelector('header').prepend(homeLink);
const compactHeader = document.createElement('style');
compactHeader.textContent = '@media(max-width:820px){body header #storage49,body header#modelBar #storage49,body header#modelBar #fps{display:none!important}}';
document.head.append(compactHeader);
})().catch(e=>{window.hitachiError(e)});


/*<!--
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

EX8000 reconstructed with modified walkway and railing details based on this reference:
Model Information:
* title:	Terex Rh 400
* source:	https://sketchfab.com/3d-models/terex-rh-400-b0fda18c3521431a892a5526b2b9a8e1
* author:	liebherr996litronic (https://sketchfab.com/liebherr996litronic)

Model License:
* license type:	CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
* requirements:	Author must be credited. Commercial use is allowed.

If you use this 3D model in your project be sure to copy paste this credit wherever you share it:
This work is based on "Terex Rh 400" (https://sketchfab.com/3d-models/terex-rh-400-b0fda18c3521431a892a5526b2b9a8e1) by liebherr996litronic (https://sketchfab.com/liebherr996litronic) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
-->*/
