const datum=-.0226;
const outer=[[-34.74279,0],[-40.5428,2],[-45.74279,15]];
const inward=[[-39.74279,0],[-45.5428,2],[-50,13.14303]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const section=(line,j,y)=>[line[j][0],y,line[j][1]+datum];

export function beveledNose44Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  for(const y of [41,51])for(let j=1;j<outer.length;j++){
    add([section(outer,j-1,y),section(outer,j,y),section(inward,j,46),section(inward,j-1,46)]);
  }
  for(const j of [0,2]){
    const a=section(outer,j,41),b=section(outer,j,51),c=section(inward,j,46);
    add([a,b,c,c]);
  }
  for(const y of [41,51]){
    const low=section(outer,0,y),middle=section(outer,1,y),high=section(outer,2,y);
    const contact=[-31.5,y,datum+2];
    add([low,middle,contact,[-31.5,y,datum]]);
    add([middle,high,[-30,y,datum+15],contact]);
    add([[-30,y,datum+15],[-30,y,datum+2],contact,contact]);
  }
  const base=-34.74279,cap=15+datum;
  add([[base,41,datum],[-31.5,41,datum],[-31.5,51,datum],[base,51,datum]]);
  add([[-45.74279,41,cap],[-30,41,cap],[-30,51,cap],[-45.74279,51,cap]]);
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function beveledNose44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 beveled nose requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-beveled-nose44-source/1'||!proof.passed)throw Error('44 beveled nose is unverified');
  const generated=beveledNose44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/beveled-nose/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'beveledNose44',key,label:'下檐 44 族斜端鼻部 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 斜端鼻部',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
