import {cradleCutDomains} from '../G68-mitered-seat-cradles-24/mother.mjs';
import {footingRoundoverDomains} from '../G69-mitered-seat-roundovers-24/mother.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const unit=.3937008;
export function seat213CradleDomains(){
  const center=[113.11,28.9914];
  const base=57;
  const footprint=([a,b,c,d],z)=>[[a,c,z],[b,c,z],[b,d,z],[a,d,z]].map(p=>p.map(v=>v*unit));
  const [x,y]=center;
  const foot=footprint([x-6,x+6,y-7,y+7],base);
  const rings=footingRoundoverDomains(center,base).map(q=>q.map(p=>p.map(v=>v*unit)));
  const seat=cradleCutDomains({center,base,scale:unit});
  const lowerRect=[
    footprint([x-6.5,x-5,y-5,y+5],base+8),footprint([x+5,x+6.5,y-5,y+5],base+8),
  ];
  const ledges=[20.006,56.765,92.11].flatMap((run,i)=>[[y-5,y-4],[y+4,y+5]].map(([a,b])=>footprint([run,run+12,a,b],12+21*i)));
  const tips=[];
  const raised=[143.853,y,78],lo=[143.653,y,65],nose=[148.11,y,76.143],baseTip=[137.853,y,63];
  const lift=([u,v,w])=>[u*unit,v*unit,w*unit];
  const corners=[-1,1].map(sign=>{
    const c=[raised[0],y+sign*5,raised[2]],d=[138.653,y+sign*5,65],e=[132.853,y+sign*5,63];
    tips.push([c,d,lo,nose],[lo,d,e,baseTip]);
    return {c,e};
  });
  tips.push([corners[0].c,nose,corners[1].c,corners[1].c],[corners[0].e,corners[1].e,baseTip,baseTip]);
  return [foot,...rings,...seat,...lowerRect,...ledges,...tips.map(q=>q.map(lift))].flatMap(q=>[q,q.slice().reverse()]);
}
export function readSeat213Cradle(stock,proof){
  const source=stock.definitions[0].instances;
  if(proof.schema!=='kaopu.001-diagonal-213-cradle-support/1'||stock.schema!=='kaopu.001-diagonal-seat-returns/1'||
     source.length!==8||proof.sourceGroups.length!==8||proof.sourceComplete!==false||
     !(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶承座圆足来源证据不一致');
  const charts=seat213CradleDomains();
  const faces=proof.domains.map(([i,k])=>charts[i].slice(k).concat(charts[i].slice(0,k)));
  const key='source001/cross-seat-cradle/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup},i)=>{
    if(proof.sourceGroups[i]!==sourceGroup)throw Error('三阶承座圆足原位不一致');
    return {id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'seat213Cradle',label:'三阶承座圆足与托颊 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function seat213CradleBatch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶承座圆足数据不可读');
    return r.json();
  }
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readSeat213Cradle(stock,proof);
}
