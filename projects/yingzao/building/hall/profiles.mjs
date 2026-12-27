// Two circumferential sampling rates for the very same 10 axial profiles.
// Keep measurements, material frame, placement, parent and open ends untouched.
export function columnResolution(batches,refine,state,request) {
  const b=batches.find(x=>x.key==='source-hall/axial');
  const defs=b.definitions.filter(x=>/^axial-parameters\/\d+$/.test(x.id));
  function snapshot(){
    return {
      defs:defs.map(d=>({quads:d.quads,rows:d.rows.map(r=>r.slice()),mother:d.mother,regions:d.regions})),
      surfaceQuads:b.surfaceQuads.slice(),capacity:b.vertexCapacity,
      selectors:b.selectors.slice(),params:b.carrierRows.slice()
    };
  }
  const original=snapshot();
  const {sourceGroups,parameterGroups}=refine(batches);
  const smooth=snapshot();
  if(defs.length!==10||sourceGroups.length!==96)throw Error('柱形截面范围改变');
  function set(value,gl){
    const s=value?smooth:original;
    for(const [i,d] of defs.entries())Object.assign(d,s.defs[i]);
    b.surfaceQuads=s.surfaceQuads.slice();
    b.vertexCapacity=b.vertices=s.capacity;
    b.carrierRows.set(s.params);
    b.selectors.set(s.selectors);
    state.roundColumns=value;
    globalThis.__roundColumns=value?{sourceGroups,parameterGroups}:null;
    if(gl) {
      const p=gl.getParameter(gl.UNIFORM_BUFFER_BINDING),a=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.bindBuffer(gl.UNIFORM_BUFFER,b.definitionBuffer);
      gl.bufferSubData(gl.UNIFORM_BUFFER,0,b.carrierRows);
      gl.bindBuffer(gl.ARRAY_BUFFER,b.selectorBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,b.selectors);
      gl.bindBuffer(gl.UNIFORM_BUFFER,p);
      gl.bindBuffer(gl.ARRAY_BUFFER,a);
    }
  }
  set(request.get('roundColumns')==='1');
  return function install(gl,schedule) {
    const select=document.getElementById('column-resolution');
    select.value=state.roundColumns?'1':'0';
    select.onchange=()=>{
      set(select.value==='1',gl);
      const addr=new URL(location.href);
      if(state.roundColumns)addr.searchParams.delete('roundColumns');
      else addr.searchParams.set('roundColumns','0');
      history.replaceState(null,'',addr);
      schedule();
    };
  };
}
