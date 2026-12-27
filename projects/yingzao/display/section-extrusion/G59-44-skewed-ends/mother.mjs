const datum=-.0226;
const slope=(27.10643-5.2631)/60;
const top=x=>5.2631+slope*x;
const bottom=x=>-10.70002+slope*x;
const zHead=21+datum,zDeck=36+datum,slotTop=15.00417;
const crossing=(zHead-top(0))/slope;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function skewedEnd44Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const xAt=(x,a,b,c,d)=>add([[x,a,c],[x,b,c],[x,b,d],[x,a,d]]);
  const zAt=(a,b,c,d,z)=>add([[a,c,z],[b,c,z],[b,d,z],[a,d,z]]);
  const yAt=(y,a,b,low,high)=>add([[a,y,low(a)],[b,y,low(b)],[b,y,high(b)],[a,y,high(a)]]);
  for(const [start,end,bottom,ceiling] of [[-25,-21,zHead,zDeck],[95,91,23.88524,zDeck-.0124]]){
    const at=(x,half,z)=>[x,46+half,z];
    for(const sign of [-1,1])add([at(start,2*sign,bottom),at(end,1.5*sign,bottom),
      at(end,1.5*sign,ceiling),at(start,2*sign,ceiling)]);
    for(const z of [bottom,ceiling])add([at(start,-2,z),at(end,-1.5,z),at(end,1.5,z),at(start,2,z)]);
    xAt(start,44,48,bottom,ceiling);
    for(const [a,b] of [[41,44.5],[47.5,51]])xAt(end,a,b,bottom,ceiling);
  }
  for(const x of [0,10]){
    xAt(x,41,51,zHead,zDeck-10);
    for(const [a,b] of [[41,42],[50,51]])xAt(x,a,b,zDeck-10,zDeck);
    xAt(x,41,51,top(x),15+datum);
    for(const [a,b] of [[41,42],[50,51]])xAt(x,a,b,0,top(x));
  }
  for(const x of [-30,-20]){
    xAt(x,41,51,datum,4+datum);
    xAt(x,42,50,4+datum,5+datum);
    for(const [a,b] of [[41,42],[50,51]])xAt(x,a,b,4+datum,15+datum);
  }
  for(const [a,b] of [[39,43],[49,53]])zAt(-31,-19,a,b,-6+datum);
  zAt(24.40476,crossing,41,51,zHead);
  for(const [y,inset] of [[10,1.5],[41,-1.5],[51,1.5],[82,-1.5]]){
    const p=[5,y+inset,15];add([[0,y,15],[10,y,15],p,p]);
  }
  for(const y of [41,51]){
    yAt(y,26.7635,30,()=>slotTop,top);
    yAt(y,30,40,()=>slotTop,top);
    yAt(y,40,crossing,()=>slotTop,top);
    yAt(y,crossing,70,()=>slotTop,()=>zHead);
    yAt(y,70,84.3671,bottom,()=>bottom(90));
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function skewedEnds44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 skewed ends require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-skewed-ends44-source/1'||!proof.passed)throw Error('44 skewed ends are unverified');
  const generated=skewedEnd44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/skewed-ends/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'skewedEnds44',key,label:'下檐 44 族内收斜尾及承口 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 内收斜尾及承口',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
