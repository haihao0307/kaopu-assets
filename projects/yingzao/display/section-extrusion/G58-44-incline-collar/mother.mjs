import {seatReturnCharts} from '../G46-74-seat-returns/mother.mjs';

const datum=-.0226;
const gradient=(27.10643-5.2631)/60;
const crown=x=>5.2631+x*gradient;
const lower=x=>-10.70002+x*gradient;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function inclineCollar44Charts(unit=1){
  const result=[];
  const both=q=>result.push(q,q.toReversed());
  const planar=(a,b,c,d,fn)=>both([[a,c,fn(a)],[b,c,fn(b)],[b,d,fn(b)],[a,d,fn(a)]]);
  const crossed=(a,b,fn)=>{
    planar(a,b,41,42,fn);
    planar(a,b,50,51,fn);
  };
  const zHead=21+datum,zDeck=36+datum,xHead=(zHead-crown(0))/gradient;
  for(const [a,b] of [[10,xHead],[xHead,60],[70,84.33303],[84.33303,84.3671]])
    planar(a,b,41,51,crown);
  crossed(60,70,crown);
  planar(0,10,42,50,crown);
  planar(-31,-17,43,49,crown);
  for(const [a,b] of [[41,43],[49,51]])planar(-31,-17,a,b,crown);
  const curvedLeft=[[-31,41],[-31.7836,42.9493],[-32.1804,44.9746],[-32.1804,47.0254],[-31.7836,49.0506],[-31,51]];
  for(let i=1;i<curvedLeft.length;i++){
    const [[a,y],[b,Y]]=curvedLeft.slice(i-1,i+1);
    both([[a,y,crown(a)],[-31,y,crown(-31)],[-31,Y,crown(-31)],[b,Y,crown(b)]]);
  }
  for(const [a,b] of [[0,10],[30,40],[60,70]])planar(a,b,42,50,lower);
  for(const [a,b] of [[40,60],[70,90]])planar(a,b,41,51,lower);
  const centre=5;
  for(const [y,Y] of [[13,38],[54,79]]){
    const ridge=13.44889,d=.19074;
    both([[0,y,12],[centre,y+d,ridge],[centre,Y-d,ridge],[0,Y,12]]);
    both([[10,y,12],[centre,y+d,ridge],[centre,Y-d,ridge],[10,Y,12]]);
  }
  for(const shoulder of seatReturnCharts()){
    if(shoulder.every(([x,y,z])=>x>=-33&&x<=-17&&z<=4))
      result.push(shoulder.map(([x,y,z])=>[x,y,z+datum]));
  }
  for(const [a,b] of [[-33,-31.5],[-18.5,-17]])planar(a,b,41,51,()=>datum);
  planar(-30,-20,37,55,()=>datum);
  planar(-30,-20,42,50,()=>15+datum);
  planar(0,10,42,50,()=>zDeck-10);
  for(const [a,b] of [[-25,-21],[-17,0],[10,xHead]]) planar(a,b,41,51,()=>zHead);
  for(const [a,b] of [[60,70],[70,84.3671]]) planar(a,b,42,50,()=>zDeck);
  return result.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function inclineCollar44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 incline collar requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-incline-collar44-source/1'||!proof.passed)throw Error('44 incline collar is unverified');
  const generated=inclineCollar44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/incline-collar/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'inclineCollar44',key,label:'下檐 44 族贯通斜跨与共用托底 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 贯通斜跨与共用托底',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
