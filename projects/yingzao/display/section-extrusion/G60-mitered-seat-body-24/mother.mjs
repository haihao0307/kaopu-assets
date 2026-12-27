import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {doubleShoulderSection} from '../G59-diagonal-cross-213/section.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const u=.3579097;
const width=10*u;
const run=127*u;
const x0=26*u;
const uv=[[0,0],[1,0],[1,1],[0,1]];

function normalizedSection(cuts){
  const shoulder=([start,end])=>doubleShoulderSection({first:0,last:127,recessStart:start,recessEnd:end,radius:3,
    crest:21,footRise:9,firstRun:20,lastRun:16,firstSteps:5,lastSteps:4});
  const upper=[[0,21],...cuts.flatMap(c=>shoulder(c).slice(1,9)),[127,21]];
  const heel=shoulder(cuts[0]).slice(10).map(([x,z])=>[x,z+6]);
  return upper.concat(heel).map(([x,z])=>[x*u,z*u]);
}

export function miter24BodyCandidates(){
  const outline=normalizedSection([[10,31],[41,60],[70,91],[101,117]]);
  return [false,true].flatMap(reflected=>{
    const charts=profileExtrusion({axis:0,range:[x0,x0+width],outline},I).map(d=>
      uv.map(p=>d.position(...p)));
    const geometry=!reflected?charts:charts.map(q=>q.map(([x,y,z])=>[run-y,run-x,z]).reverse());
    return geometry.flatMap(q=>[q,q.slice().reverse()]);
  });
}

export function readMiter24Bodies(doc,proof) {
  if(doc.schema!=='kaopu.001-paired-mitered-seat/1'||doc.instances.length!==4
    ||proof.schema!=='kaopu.001-miter-24-body-support/1'||proof.sourceComplete!==false
    ||!(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<doc.tolerance))
    throw Error('正交承带来源范围不一致');
  const candidates=miter24BodyCandidates();
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('正交承带边界选择失败');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const id='source001/paired-mitered-seat-base/24';
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(8);
  carrierRows.set(rows.flat());
  const records=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('正交承带原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:24,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'miteredSeatBody24',label:'正交承带共用圆肩与弧脚 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:doc.instances.map(r=>r.pose),
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
    surfaceQuads:records.map(()=>quads),instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 24',instances:4}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function miteredSeatBody24Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交承带原生数据不可读');
    return r.json();
  };
  const [doc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Bodies(doc,proof);
}
