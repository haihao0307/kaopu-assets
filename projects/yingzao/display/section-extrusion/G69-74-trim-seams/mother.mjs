const symmetry=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const bedding=[
  [48.6,41,0],[51.45715,39.08672,1.71428],[52.6,38.321414,2],
  [54.573135,42.0131,1.093241],[56.73223,46,1.118394],[57.17143,36.94385,3.14287],
  [58.540829,40.817455,2.085143],[59.84928,44.81636,1.54392],[60.20685,46,1.53923],
  [60.6,35.91072,3.60003],[60.72539,46,1.60202],[61.608495,39.893041,2.494165],
  [62.57373,43.99537,1.90719],[63.01093,46,1.87884],
];
const upper=[
  [23.6,37.4,25.72674],[24.04037,38.18874,28.38534],[28.17143,35.85713,28.42772],
  [28.17143,36.94385,32],[31.6,34.7,29.50813],[51.45715,38.25712,4.59679],
  [52.6,37.4,5.36295],
];

export function trimSeam74Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const connections=[
    ...[[3,4,8],[7,11,6],[7,11,12],[12,10,13],[12,7,10],[10,7,8]].map(ids=>ids.map(i=>bedding[i])),
    [upper[5],bedding[2],bedding[5]],[upper[3],upper[2],upper[4]],
    [upper[2],upper[1],upper[0]],[upper[6],bedding[5],bedding[9]],[upper[5],bedding[1],bedding[0]],
  ];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    for(const [a,b,c] of connections)add([a,b,c,c].map(reflect));
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function trimSeams74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 trim seams require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-trim-seams74-source/1'||!proof.passed)throw Error('74 trim seams are unverified');
  const generated=trimSeam74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-trim-seams/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'trimSeams74',key,label:'下檐 74 族檐侧走线与细转折 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 檐侧细转折',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
