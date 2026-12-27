const midpoint=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const bellyProfile=[[0,4],[4.23984,4.13844],[8.42863,4.80863],[12.5,6]];
const cheekStations=[
  // Each group joins two stations on the sloping long arm to the opposite shoulder.
  [[59.6,0,34.23486],[48.17143,.64286,33.15445],[72.6,.9,12.87102]],
  [[62.45715,0,34.50494],[77.17146,.64286,13.79036],[88.6,0,15.01619]],
];

export function wingCheekCharts(unit=1){
  const faces=[];
  const plane=(a,b,c,d,z,up)=>faces.push(up?[[a,c,z],[b,c,z],[b,d,z],[a,d,z]]:[[a,d,z],[b,d,z],[b,c,z],[a,c,z]]);
  for(const [a,b] of [[10,29.5],[40,48.6]]) plane(a,b,41,51,0,false);
  for(const [a,b] of [[41,42],[50,51]]) plane(29.5,40,a,b,0,false);
  for(const [a,b] of [[1,3],[7,9]]) for(const [c,d] of [[10,41],[51,82]]) plane(a,b,c,d,15,true);
  for(const [a,b] of [[0,1],[9,10]]) for(const [c,d] of [[13,38],[54,79]]) plane(a,b,c,d,12,true);
  for(const [c,d] of [[41,42],[50,51]]) for(const [a,b] of [[0,3],[3,7],[7,10]]) plane(a,b,c,d,15,true);

  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect = ([x,y,z])=>[sx<0?x:2*midpoint-x,sy<0?y:92-y,z];
    const push=(q,winding)=>faces.push(sx*sy*winding>0?q.map(reflect):q.toReversed().map(reflect));
    for(const chart of cheekStations){
      const [a,b,c]=chart.map(([x,offset,z])=>[x,32+offset,z]);
      push([a,b,c,c],1);
      push([a,b,c,c],-1);
    }
    {
      const a=[23.6,37.4,25.72674],b=[48.6,41,0],c=[51.45715,38.25712,4.59679];
      push([a,b,c,c],1);
      push([a,b,c,c],-1);
    }
    const corner=([half,z],near)=>[near?121.68013:108.6+(6-z)/120,46-half,z];
    // This second strip reuses the same section at its asymmetric station cut.
    const middle=(section,near)=>sx<0?corner(section,near):[2*midpoint-(near?121.68013:131.18016-(6-section[1])/120),46-section[0],section[1]];
    for(let i=1;i<bellyProfile.length;i++){
      const a=bellyProfile[i-1], b=bellyProfile[i];
      const corners=[middle(a,false),middle(b,false),middle(b,true),middle(a,true)];
      push(corners,1);
      push(corners,-1);
    }
    if(sy===-1){
      push([[22.45714,38.6658,27],[28.17143,36.9439,32],[28.17143,55.0561,32],[22.45714,53.3342,27]],1);
      push([[22.45714,38.6658,27],[28.17143,36.9439,32],[28.17143,55.0561,32],[22.45714,53.3342,27]],-1);
    }
  }
  for(const [outer,inner] of [[32,33.5],[60,58.5]]){
    const q=[[108.6,outer,16.0888],[131.18016,outer,16.0888],[131.18016,inner,6],[108.6,inner,6]];
    faces.push(q,q.toReversed());
  }
  for(const [y,z0,sign] of [[42,5,1],[50,5,-1]]){
    const q=[[0,y,z0],[0,y,15],[10,y,15],[10,y,z0]];
    faces.push(sign>0?q:q.toReversed());
  }
  return faces.map(q=>q.map(p=>p.map(x=>x*unit)));
}

export async function wingCheek74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 wing cheeks require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-wing-cheek74-source/1'||!proof.passed)throw Error('74 wing cheeks are unverified');
  const generated=wingCheekCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-cheeks/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'wingCheek74',key,label:'下檐 74 族宽翼侧颊与下承域 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 宽翼侧颊与下承域',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
