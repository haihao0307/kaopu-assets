import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const datum=-.0226;
const zShoulder=15+datum,zHead=21+datum,zDeck=36+datum,zCut=15.00417;
const gradient=(27.10643-5.2631)/60;
const spanTop=x=>5.2631+x*gradient;
const spanBed=x=>-10.70002+x*gradient;
const crossingX=(zHead-spanTop(0))/gradient;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sh=shoulderRise().map(([u,z])=>[-19+u,z+zShoulder-21]);

export function raised44Charts(unit=1){
  const output=[];
  const faces=q=>output.push(q,q.toReversed());
  const zAt=(x0,x1,y0,y1,z)=>faces([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]);
  const xAt=(x,y0,y1,z0,z1)=>faces([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]]);
  const yAt=(p,y)=>faces(p.map(([x,z])=>[x,y,z]));
  const truncation=24.40476, notch=truncation+20;
  const leftCross=[
    [-20,2+datum],[-20,zShoulder],...sh,[-17,zHead],[-21,zHead],[-21,zDeck],[0,zDeck],
    [0,zHead],[10,zHead],[10,zShoulder],[0,zShoulder],[0,spanTop(0)],
    [(datum-spanTop(0))/gradient,datum],[-18.5,datum],[-18.5,datum+2],
  ];
  // Break at the crossing head. The interval above the raised arm is independent
  // of the alternating narrow and wide apertures in the lower inclined span.
  const risingCross=[
    [10,zHead],[truncation,zHead],[truncation,zDeck],[10,zDeck],
  ];
  const highCross=[
    [truncation,zDeck-5],[notch,zDeck-5],[notch,zDeck],[truncation,zDeck],
  ];
  const endCross=[[70,spanTop(70)],[70,zDeck-.0124],[84.33303,zDeck-.0124],
    [84.3671,zDeck],[84.3671,spanBed(90)],[70,spanBed(70)]];
  const capSources=[leftCross,risingCross,highCross,endCross];
  for(const shape of capSources){
    const outline=shape.map(p=>p.map(x=>Math.round(x*1e7)/1e7));
    const e=profileExtrusion({axis:1,range:[41,51],outline},identity);
    for(const d of e)faces(uv.map(v=>d.position(...v)));
  }
  for(const y of [41,51]){
    yAt([[10,spanTop(10)],[crossingX,zHead],[crossingX,zHead],[10,zHead]],y);
    yAt([[notch,zHead],[60,zHead],[60,zDeck],[notch,zDeck]],y);
    yAt([[60,zHead],[70,zHead],[70,spanTop(70)],[60,spanTop(60)]],y);
    for(const [a,b] of [[30,40],[60,70]])
      yAt([[a,spanBed(a)],[b,spanBed(b)],[b,zCut],[a,zCut]],y);
  }
  for(const y of [42,50]){
    yAt([[0,0],[10,0],[10,spanTop(10)],[0,spanTop(0)]],y);
    yAt([[0,spanBed(0)],[10,spanBed(10)],[10,-6],[0,-6]],y);
    yAt([[0,zDeck-10],[10,zDeck-10],[10,zDeck],[0,zDeck]],y);
    yAt([[60,spanTop(60)],[70,spanTop(70)],[70,zDeck],[60,zDeck]],y);
    for(const [a,b] of [[30,40],[60,70]])
      yAt([[a,spanBed(a)],[b,spanBed(b)],[b,zCut],[a,zCut]],y);
  }
  for(const [a,b] of [[-17,0],[10,crossingX]])zAt(a,b,41,51,zHead);
  for(const [a,b] of [[10,truncation],[notch,60],[70,84.3671]])zAt(a,b,41,51,zDeck);
  for(const [a,b] of [[41,42],[50,51]])for(const [lo,hi] of [[0,10],[60,70]])zAt(lo,hi,a,b,zDeck);
  for(const [x,range] of [[-21,[zHead,zDeck]],[0,[zHead,zDeck]],[10,[zHead,zDeck]],[91,[23.88524,zDeck-.0124]]])
    xAt(x,41,51,...range);
  for(const y of [41,51]){
    yAt([[30,spanBed(30)],[40,spanBed(40)],[40,5.2631],[30,5.2631]],y);
    yAt([[40,5.2631],[43.848,5.2631],[43.848,zCut-.2263],[40,zCut-.2263]],y);
    yAt([[43.848,5.2631],[60,spanBed(60)],[60,zCut-.2263],[43.848,zCut-.2263]],y);
  }
  return output.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function raisedCross44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 raised crossing requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-raised-cross44-source/1'||!proof.passed)throw Error('44 raised crossing is unverified');
  const generated=raised44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/raised-crossing/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'raisedCross44',key,label:'下檐 44 族上承接与斜跨 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 上承接与斜跨',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
