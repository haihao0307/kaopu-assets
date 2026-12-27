const datum=-.0226;
const outerRadius=31.65477,innerRadius=30.70285;
const angleStep=10.05842*Math.PI/180,firstAngle=-66.24473*Math.PI/180;
const centre=[-61.43572,2.67746];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function noseRoll44Charts(unit=1){
  const section=(y,r)=>{
    const inset=(outerRadius-r)/(outerRadius-innerRadius);
    const narrow=([x,z])=>[x,y,z];
    const start=narrow(mix([-48.6842,-26.29534],[-49.01244,-25.39373],inset));
    const end=narrow(mix([-31,datum-6],[-32.18041,-6.45235],inset));
    const arcs=Array.from({length:4},(_,i)=>{
      const a=firstAngle+(i+1)*angleStep;
      return narrow([centre[0]+Math.cos(a)*r,centre[1]+Math.sin(a)*r]);
    });
    return [start,...arcs,end];
  };
  const stock=[[41,outerRadius],[42.9493,31.02280],[44.9746,innerRadius]];
  const sections=[...stock,...stock.toReversed().map(([y,r])=>[92-y,r])].map(([y,r])=>section(y,r));
  const charts=[];
  for(let i=1;i<sections.length;i++){
    const [a,b]=sections.slice(i-1,i+1);
    for(let j=1;j<a.length;j++){
      const q=[a[j-1],b[j-1],b[j],a[j]];
      charts.push(q,q.toReversed());
    }
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function noseRoll44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 roll requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-nose-roll44-source/1'||!proof.passed)throw Error('44 roll is unverified');
  const generated=noseRoll44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/nose-roll/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'noseRoll44',key,label:'下檐 44 族斜跨圆卷侧边 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 斜跨圆卷侧边',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
