import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {doubleShoulderSection} from '../G59-diagonal-cross-213/section.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const unit=.3579097;
const axialOrigin=8.0376;
const transverseOrigin=39.7119/Math.SQRT2;
const centerY=10.376287;
const uv=[[0,0],[1,0],[1,1],[0,1]];

export function diagonal104Domains(){
  const outline=doubleShoulderSection({first:0,last:56,recessStart:32,recessEnd:46,radius:3,crest:15,footRise:9,
    firstRun:9,lastRun:16,firstSteps:3,lastSteps:4}).map(([x,z])=>[x*unit+axialOrigin,z*unit]);
  const local=profileExtrusion({axis:1,range:[0,10*unit],outline},I).map(d=>uv.map(p=>{
    const [u,y,z]=d.position(...p);
    const v=y+transverseOrigin;
    return [(u+v)/Math.SQRT2,(v-u)/Math.SQRT2,z];
  }));
  return local.concat(local.map(q=>q.map(([x,y,z])=>[x,2*centerY-y,z]).reverse()));
}

export function readDiagonal104Batches(stock,proof){
  const doc=stock.definitions.find(d=>d.sourcePrototype===104);
  if(!doc||doc.instances.length!==4||proof.schema!=='kaopu.001-diagonal-arm-104-crossed/1'||proof.sourceComplete!==false
    ||!(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('交斜臂截面来源范围不一致');
  const candidates=diagonal104Domains();
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('交斜臂截面域选择不一致');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const id='source001/crossed-diagonal/104';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(8);
  carrierRows.set(rows.flat());
  const records=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('交斜臂截面原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:104,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'crossedDiagonal104',label:'双斜臂共用收口 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements:doc.instances.map(r=>r.transform),sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 104',instances:4}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function crossedDiagonal104Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('交斜臂截面原生数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G17-diagonal-lobes/arms.native.json'),read('./COVERAGE.json')]);
  return readDiagonal104Batches(stock,proof);
}
