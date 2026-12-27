import {specializeReturns} from './returns.mjs';
// The source carrier contains unrelated tower, tile and furniture evaluators.
// Select the live dispatch at batch creation, never change its equations or vertices.
const direct = new Set(('obliqueAxial arcWedge insetLayer openStep widthFold rectPath inclinedPocket raisedSpine crownPocket crownSingle singleGroove steppedCross cornerRelief raisedFloor endSloped taperedLongitudinal longitudinal').split(' '));
export function geometryKey(b) {
  if (b.kind==='halfEntry'||b.kind==='steppedHalf') return 'rectPath';
  return direct.has(b.kind) ? b.kind : b.carrier ? 'carrier' : b.kind==='block' ? 'block' : 'prism';
}
const generic = new Set([0,4,5,6,28,29,30,31,32,35,36,38,39,40,41,42,43,44,45,47,48,50]);
export function dispatch(b,key) {
  if (key!=='carrier' && key!=='obliqueAxial') return '';
  const op=new Set();
  for (let i=0; i<b.placements.length; i++) {
    const code=b.carrierRows[4*Math.floor(b.selectors[2*i])];
    if (!generic.has(code)) throw Error('未识别的母函数 '+b.key+' / '+code);
    op.add(code);
  }
  return Array.from(op).sort((a,b)=>a-b).join(',');
}
export function specialize(vs,opcode) {
  if (!opcode) return vs;
  const a=vs.indexOf('vec3 carrierSurface(int base,int vertex){');
  const b=vs.indexOf('void main(){',a);
  if (a<0 || b<=a) throw Error('母函数分派入口已变化');
  const head=vs.slice(a,vs.indexOf('if(type==',a));
  const branches=new Map(Array.from(vs.slice(a,b).matchAll(/if\(type==(\d+)\)(\{[^{}]*\}|return [^;]+;)/g),m=>[m[1],m[2]]));
  branches.set('4','return vec3(bandPosition(base+1+f*2,uv),h.z);');
  const ops=opcode.split(',');
  const code=ops.map((op,i)=>{
    if (!branches.has(op)) throw Error('构造分派没有匹配项 '+op);
    return (i===ops.length-1?'':'if(type=='+op+')')+branches.get(op);
  }).join('\n');
  return vs.slice(0,a)+head+code+'\n}\n'+vs.slice(b);
}

// Submit all vertex variants before waiting. All programs share one physical
// fragment shader. The same function table and the indexed poses remain bound.
// Group only kernels with the same vertex, placement and definition-table
// contract. A uniform branch selects the original kernel, never its bounds.
// The small tables (1 and 3 rows) keep their own exact buffer lengths.
const sets=[
  ['block','prism'],
  ['widthFold','rectPath','taperedLongitudinal','longitudinal','endSloped'],
  ['raisedFloor','cornerRelief','steppedCross'],
  ['singleGroove','crownSingle'],
  ['crownPocket','inclinedPocket']
];
const codes=['0,4,5,6,28','29','30,31,32','35,36,38,39,40','41,42,43,44,45','47,48,50'];
const typeFor=(key,op)=>{
  if(key!=='carrier')return op;
  return codes.find(set=>op.split(',').every(item=>set.split(',').includes(item)))??op;
};
export function combine(sources,names) {
  if(names.length===1)return sources[names[0]][0];
  const regular=names[0]==='block',tail='gl_Position=uViewProjection*vec4(vWorld,1);';
  const first=sources[names[0]][0];
  const marker=regular?'out vec3 vWorld;':'vec4 valueAt(int i){return carrierData[i];}';
  let prefix=first.slice(0,first.indexOf(marker)+marker.length)+'\nuniform int uAssemblyOp;\n';
  let cases='';
  for(let n=0;n<names.length;n++){
    const name=names[n],code=sources[name][0];
    if(!code.includes(marker)||code.split(tail).length!==2)throw Error('不能合用形体头 '+name);
    const raw=code.slice(code.indexOf(marker)+marker.length,code.indexOf('void main(){')).replace(/\/\/[^\n]*/g,'');
    const body=code.slice(code.indexOf('void main(){')+12,code.indexOf(tail));
    let depth=0,lt=0;
    const locals=new Set();
    for(let i=0;i<raw.length;i++){
      if(raw[i]==='{')depth++;
      if(raw[i]==='}')depth--;
      if((raw[i]===';'&&depth===0)||(raw[i]==='{'&&depth===1)){
        const s=raw.slice(lt,i);
        const declaration=s.match(/^\s*(?:const\s+)?(?:vec[234]|ivec[234]|mat[234]|float|bool|int|void)\s+([a-zA-Z_]\w*)/);
        if(declaration)locals.add(declaration[1]);
        lt=i+1;
      }
      if(raw[i]==='}'&&depth===0)lt=i+1;
    }
    // Uniforms and the common carrier block keep their names for the
    // existing binding code. Scope any helper of this kernel independently.
    const qualify=src=>src.replace(/\b[a-zA-Z_]\w*\b/g,id=>locals.has(id)?'k'+n+'_'+id:id);
    prefix+=qualify(raw)+'\n';
    cases+=(n?'else ':'')+(n===names.length-1?'':'if(uAssemblyOp=='+n+')')+'{'+qualify(body)+'}\n';
  }
  return prefix+'void main(){\n'+cases+tail+'}';
}
// The immutable 001 release has a known set of indexed dispatches. Submit
// those while its 13 packages are checked. When the loaded instances arrive
// their actual signatures must consume all requested programs.
export function prepare(gl,sources,programs,sharedVertex,adjustVertex,fragment,table,attachFrames) {
  const ext=gl.getExtension('KHR_parallel_shader_compile');
  const queue=new Map(), shaders=[];
  const compile=(type,src)=>{
    const s=gl.createShader(type); shaders.push(s);
    gl.shaderSource(s,src); gl.compileShader(s); return s;
  };
  const fs=compile(gl.FRAGMENT_SHADER,fragment),start=performance.now();
  const timings=[];
  const request=(key,op,indexed,b=null)=>{
      const family=sets.find(set=>set.includes(key))??[key];
      const tag=family[0]+':'+op+(indexed?':indexed':':full');
      if(b)b.kernel=family.length>1?family.indexOf(key):-1;
      if (!queue.has(tag)) {
        const withTable=sources[key][2],original=combine(sources,family);
        let src=adjustVertex(specialize(original,op));
        if(key==='carrier'&&op.split(',').includes('44'))src=specializeReturns(src);
        if (indexed) src=sharedVertex(src);
        const p=programs[tag]=gl.createProgram(), vs=compile(gl.VERTEX_SHADER,src);
        gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
        queue.set(tag,{p,vs,withTable,indexed,used:false});
      }
      if(b){b.hallProgram=programs[tag];queue.get(tag).used=true;}
  };
  // Slowest kernels go first. No generated vertices are cached.
  for(const op of [codes[2],codes[3],codes[4],codes[5],codes[0],codes[1]])request('carrier',op,true);
  request('obliqueAxial','28',true);
  for(const key of ['arcWedge','insetLayer','openStep','raisedSpine',...sets.map(set=>set[0])])request(key,'',true);
  gl.flush();
  return async (batches,progress)=>{
   try {
    for(const b of batches) {
      const key=geometryKey(b);
      request(key,typeFor(key,dispatch(b,key)),!!b.sharedPlacement,b);
    }
    if([...queue.values()].some(entry=>!entry.used))throw Error('001 母函数目录与装配不同');
    let done=0;
    const pending=new Map(queue);
    while(pending.size){
      for(const [tag,{p}] of pending) {
        if(ext&&!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))continue;
        pending.delete(tag);
        timings.push([tag,Math.round(performance.now()-start)]);
        progress(++done,queue.size);
      }
      if(pending.size)await new Promise(resolve=>setTimeout(resolve,15));
    }
    for(const [tag,{p,vs,withTable,indexed}] of queue) {
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))
        throw Error(tag+'\n'+gl.getProgramInfoLog(p)+'\n'+gl.getShaderInfoLog(fs)+'\n'+gl.getShaderInfoLog(vs));
      if(withTable) table(gl,p);
      if(indexed) attachFrames(gl,p);
      p.assemblyOp=gl.getUniformLocation(p,'uAssemblyOp');
      p.shoulder109=gl.getUniformLocation(p,'uShoulder109');
    }
   } finally {for (const shader of shaders) gl.deleteShader(shader);}
   return {programs:queue.size,sharedFragment:true,parallel:!!ext,timings};
  };
}
