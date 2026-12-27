import {noseRoll44Charts} from '../G62-44-nose-roll/mother.mjs';

const datum=-.0226;
const slope=(27.10643-5.2631)/60;
const crown=x=>5.2631+slope*x;
const low=x=>-10.70002+slope*x;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function returnJoint44Charts(unit=1){
  const output=[];
  const add=q=>output.push(q,q.toReversed());
  const xAt=(x,a,b,c,d)=>add([[x,a,c],[x,b,c],[x,b,d],[x,a,d]]);
  const zAt=(a,b,c,d,z)=>add([[a,c,z],[b,c,z],[b,d,z],[a,d,z]]);
  for(const [a,b] of [[37,41],[51,55]])xAt(-17,a,b,datum-2,datum);
  for(const [a,b] of [[41,43],[49,51]])xAt(-17,a,b,datum-2,crown(-17));
  for(const [a,b] of [[41,42],[50,51]])xAt(10,a,b,low(10),-6);
  for(const x of [0,10])xAt(x,41,51,15+datum,15);
  zAt(84.33303,84.3671,41,51,35.965);
  for(const y of [41,51]){
    const x=84.3671,z=low(90),q0=[70,y,low(70)],q1=[90,y,z],q2=[x,y,z];
    add([q0,q1,q2,q2]);
    add([[x,y,z],[90,y,z],[90,y,23.88524],[x,y,23.88524]]);
    add([[x,y,23.88524],[91,y,23.88524],[91,y,35.965],[x,y,35.965]]);
  }
  const roll=noseRoll44Charts();
  for(let i=0;i<roll.length;i+=10){
    const [a,b]=roll[i];
    add([a,b,[-48,b[1],low(-48)],[-48,a[1],low(-48)]]);
  }
  const outerY=1.5,outerEnd=3;
  const innerY=.75,innerEnd=1.69074;
  for(const [origin,sign] of [[10,1],[41,-1],[51,1],[82,-1]])for(const x of [0,10]){
    const first=[x,origin+sign*outerY,12.4019238],end=[x,origin+sign*outerEnd,12];
    const other=[5,origin+sign*(1.5+innerY),13.7009619],ridge=[5,origin+sign*(1.5+innerEnd),13.44889];
    add([first,end,ridge,other]);
    add([first,end,other,other]);
    add([end,ridge,other,other]);
  }
  return output.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function returnJoints44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 return joints require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-return-joints44-source/1'||!proof.passed)throw Error('44 return joints are unverified');
  const generated=returnJoint44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/return-joints/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'returnJoints44',key,label:'下檐 44 族回口与斜尾接合 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 回口与斜尾接合',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
