import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';
import {doubleShoulderSection} from './section.mjs';

const unit=.3937008;
const axes=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const root=[41.74760,11.41394,24.80314];
const uv=[[0,0],[1,0],[1,1],[0,1]];

export function diagonalCross213Domains(){
  const outline=doubleShoulderSection({first:-11,last:41,recessStart:12,recessEnd:31,radius:3,crest:15,
    footRise:9,firstRun:9,lastRun:16,firstSteps:3,lastSteps:4}).map(p=>p.map(v=>v*unit));
  const forward=profileExtrusion({axis:1,range:[0,10*unit],outline},axes).map(domain=>uv.map(p=>{
    const [u,v,z]=domain.position(...p);
    return [root[0]+(u+v)/Math.SQRT2,root[1]+(v-u)/Math.SQRT2,root[2]+z];
  }));
  const direct=forward.concat(forward.map(q=>q.map(([x,y,z])=>[x,2*root[1]-y,z]).reverse()));
  return direct.flatMap(q=>[q,q.slice().reverse()]);
}

export function readDiagonalCross213(stock,proof){
  if(stock.schema!=='kaopu.001-diagonal-seat-returns/1'||proof.schema!=='kaopu.001-diagonal-213-cross-support/1'
    ||proof.sourceComplete!==false||stock.definitions[0].instances.length!==8
    ||!(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶交臂原生范围不一致');
  const doc=stock.definitions[0],candidates=diagonalCross213Domains();
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('三阶交臂边界选择失败');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const id='source001/diagonal-cross-arms/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(16);
  carrierRows.set(rows.flat());
  const records=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('三阶交臂原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(r=>seat213Base(r.transform));
  return {key:id,kind:'diagonalCross213',label:'三阶承座交斜回肩 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
    surfaceQuads:records.map(()=>quads),instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 213',instances:8}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function diagonalCross213Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶交臂原生数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readDiagonalCross213(stock,proof);
}
