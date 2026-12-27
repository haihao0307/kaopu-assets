const symmetry=119.89008;
const section=[[0,4],[4.23984,4.13844],[8.42863,4.80863],[12.5,6]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sideFans=[
  [[36.74286,33.92858,31.1287],[31.6,34.7,29.50813],[57.17143,35.85713,8.42746]],
  [[43.6,32.9,32.34417],[60.6,34.7,9.65329],[65.74286,33.92858,11.49197]],
];

export function outerBellyCharts(unit=1){
  const q=[];
  const both=p=>q.push(p,p.toReversed());
  const connect=([half,z],outer)=>{
    const innerX=108.6+(6-z)/120;
    const outerX=91.45717+(6-z)*.028319;
    return outer?[outerX,46-half,z-(innerX-outerX)/60]:[innerX,46-half,z];
  };
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const convert=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    for(let i=1;i<section.length;i++){
      const prev=section[i-1],next=section[i];
      both([connect(prev,false),connect(next,false),connect(next,true),connect(prev,true)].map(convert));
    }
    for(const [a,b,c] of sideFans)both([a,b,c,c].map(convert));
    if(sy===-1)both([[19.6,41,21],[22.45714,38.6658,27],[22.45714,53.3342,27],[19.6,51,21]].map(convert));
  }
  const xFace=(x,y0,y1,z0,z1)=>both([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]]);
  for(const x of [0,10]){
    xFace(x,41,51,0,5);
    xFace(x,41,42,5,15);
    xFace(x,50,51,5,15);
  }
  const yFace=(y,x0,x1,z0,z1)=>both([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]]);
  for(const y of [41,51]){
    for(const x of [-33,-20]){
      yFace(y,x,x+3,2,4);
      const side=x===-33?x:x+1.5;
      yFace(y,side,side+1.5,0,2);
    }
    yFace(y,191.18016,207.18016,2,4);
    yFace(y,191.18016,204.18016,0,2);
    yFace(y,205.68016,207.18016,0,2);
  }
  return q.map(q=>q.map(p=>p.map(x=>x*unit)));
}

export async function outerBelly74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 outer bellies require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-outer-belly74-source/1'||!proof.passed)throw Error('74 outer bellies are unverified');
  const generated=outerBellyCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-outer-bellies/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'outerBelly74',key,label:'下檐 74 族外段弧腹与槽口 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 外段弧腹与槽口',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
