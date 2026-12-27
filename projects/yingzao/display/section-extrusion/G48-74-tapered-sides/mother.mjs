const symmetry=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const outside=[
  [19.6,41,21],[22.45714,38.42855,25.05147],[23.6,37.4,25.72674],
  [28.17143,35.85713,28.42772],[31.6,34.7,29.50813],[36.74286,33.92858,31.1287],
  [43.6,32.9,32.34417],[48.17143,32.64285,33.15445],
  [88.6,32,15.01619],[91.45717,32,15.32264],[108.6,32,16.08876],
];
const counterShoulder=[
  [48.6,41,0],[51.45715,38.25712,4.59679],[52.6,37.4,5.36295],
  [57.17143,35.85713,8.42746],[60.6,34.7,9.65329],[65.74286,33.92858,11.49197],
  [72.6,32.9,12.87102],[91.45717,33.5,5.71429],[108.6,33.5,6],
];

export function taperedSideCharts(unit=1){
  const q=[];
  const pushJoin=(a,b,c)=>q.push([a,b,c,c]);
  const extend=p=>q.push(p,p.toReversed());
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const convert=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    const a=outside.map(convert),b=counterShoulder.map(convert);
    const start=q.length;
    pushJoin(a[1],a[0],b[0]);
    pushJoin(a[6],a[5],b[4]);
    pushJoin(a[4],b[2],b[3]);
    pushJoin(a[10],a[9],b[8]);
    pushJoin(a[7],b[5],b[6]);
    pushJoin(a[3],a[2],b[1]);
    pushJoin(a[8],b[7],b[8]);
    for(let i=start;i<q.length;i++)if(sx*sy<0)q[i].reverse();
  }
  extend([[0,42,5],[10,42,5],[10,50,5],[0,50,5]]);
  extend([[-30,42,4],[-20,42,4],[-20,50,4],[-30,50,4]]);
  extend([[-30,42,10.27684],[-20,42,13.924145],[-20,50,13.924145],[-30,50,10.27684]]);
  return q.map(q=>q.map(p=>p.map(x=>x*unit)));
}

export async function taperedSide74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 tapered sides require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-tapered-side74-source/1'||!proof.passed)throw Error('74 tapered sides are unverified');
  const generated=taperedSideCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-tapered-sides/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'taperedSide74',key,label:'下檐 74 族翼侧收分与内承面 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 翼侧收分与内承面',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
