import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const unit=.3937008;
const shoulderStations=[6.69540,21.16732,35.08269];
const channelStart=9.83910;
const shoulderBottom=12*unit;

export function seat213EdgeCollarDomains(outline){
  if(outline.length!==16||!outline.flat().every(Number.isFinite))throw Error('共用承口截面无效');
  return shoulderStations.flatMap((origin,level)=>{
    const z=shoulderBottom+level*21*unit;
    return [[-1,0],[8,9]].flatMap(([lo,hi])=>{
      const a=channelStart+lo*unit,b=channelStart+hi*unit;
      return outline.map(([x,h],i)=>{
        const [X,H]=outline[(i+1)%outline.length];
        return [[origin+x,a,z+h],[origin+x,b,z+h],[origin+X,b,z+H],[origin+X,a,z+H]];
      });
    });
  });
}
export function readSeat213EdgeCollars(stock,proof){
  const source=stock.definitions[0].instances;
  if(proof.schema!=='kaopu.001-diagonal-213-stepped-collars/1'||stock.schema!=='kaopu.001-diagonal-seat-returns/1'||
     source.length!==8||proof.sourceGroups.length!==8||proof.sourceComplete!==false||
     !(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶承座侧缘来源证据不一致');
  const charts=seat213EdgeCollarDomains(stock.definitions[0].outline);
  const faces=proof.domains.map(([i,k])=>charts[i].slice(k).concat(charts[i].slice(0,k)));
  const key='source001/stepped-seat-edge-collars/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup},i)=>{
    if(proof.sourceGroups[i]!==sourceGroup)throw Error('三阶承座侧缘原位不一致');
    return {id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'seat213EdgeCollars',label:'三阶共用承口侧缘 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function seat213EdgeCollarsBatch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶承座侧缘数据不可读');
    return r.json();
  }
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readSeat213EdgeCollars(stock,proof);
}


