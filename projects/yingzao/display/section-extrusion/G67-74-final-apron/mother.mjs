const symmetry=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sections=[
  [[88.6,12.5,5.6],[88.74965,8.42863,4.41368],[88.88139,4.23984,3.74822],[88.99315,0,3.61414]],
  [[91.45717,12.5,5.71429],[91.4909,8.42863,4.52333],[91.50989,4.23984,3.85335],[91.51381,0,3.71496]],
];
const transitionStations=[
  [[43.6,34.30358,37.80001],[43.6,32.9,32.34417],[48.17143,32.64285,33.15445]],
  [[77.17146,32.64285,13.79036],[88.6,33.5,5.6],[91.45717,33.5,5.71429]],
  [[60.6,34.7,9.65329],[57.17143,35.85713,8.42746],[65.74286,35.22194,4.28574]],
];

export function finalApron74Charts(unit=1){
  const result=[];
  const add=q=>result.push(q,q.toReversed());
  const lateral=([x,w,z])=>[x,46-w,z];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const pose=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    for(const [a,b,c] of transitionStations)add([a,b,c,c].map(pose));
    for(let j=1;j<sections[0].length;j++){
      const [a,b]=sections[0].slice(j-1,j+1), [d,c]=sections[1].slice(j-1,j+1);
      add([a,b,c,d].map(lateral).map(pose));
    }
  }
  for(const [a,b] of [[41,42],[50,51]]){
    for(const x of [3,7])add([[x,a,15],[x,b,15],[x,b,21],[x,a,21]]);
    for(const [c,d] of [[0,3],[7,10]])add([[c,a,15],[d,a,15],[d,b,15],[c,b,15]]);
  }
  return result.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function finalApron74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 apron requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-final-apron74-source/1'||!proof.passed)throw Error('74 apron is unverified');
  const generated=finalApron74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/apron-crossing/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'finalApron74',key,label:'下檐 74 族腹面接合与内承口 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 腹面接合及内承口',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
