import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const unit=.3579097;
const turn=127*unit;
const uv=[[0,0],[1,0],[1,1],[0,1]];

function railProfile(arc,station){
  const zTop=27*unit;
  const slope=Math.tan(Math.PI/9);
  const end=31.82851-station*10*unit;
  const toe=14.84643,height=6*unit;
  const shoulder=arc.slice(0,4).map(([x,z])=>[37*unit+x*unit/.3937008,21*unit+(z-arc[0][1])*unit/.3937008]);
  return [[36*unit,21*unit],...shoulder,[39*unit,zTop],[end,zTop],[end,height+(end-toe)*slope],
    [toe,height],[37.5*unit,height],[37.5*unit,8*unit],[36*unit,8*unit]];
}

function cap(outline,y){
  return profileExtrusion({axis:1,range:[y-1,y],outline},I).filter(d=>d.kind==='cap')
    .map(d=>uv.map(q=>d.position(...q))).filter(q=>q[0][1]===y);
}

export function miter24UpperCandidates(arc){
  const stub=[[3.67118,21*unit],[26*unit,21*unit],[26*unit,8*unit],[24.5*unit,8*unit],
    [24.5*unit,6*unit],[7.60820,6*unit],[5.53230,8*unit]];
  const front=31*unit,back=41*unit;
  const profiles=[railProfile(arc,0),railProfile(arc,1)];
  const branches=[[...profiles],[stub,stub]];
  const direct=branches.flatMap(([near,far])=>{
    const boundaries=[...cap(near,front),...cap(far,back)];
    const rails=near.map(([x,z],i)=>{
      const j=(i+1)%near.length;
      const [u,v]=near[j],[s,t]=far[j],[p,q]=far[i];
      return [[x,front,z],[u,front,v],[s,back,t],[p,back,q]];
    });
    return [...boundaries,...rails];
  });
  const reversed=direct.map(q=>q.map(([x,y,z])=>[turn-y,turn-x,z]).reverse());
  return [...direct,...reversed].flatMap(q=>[q,q.slice().reverse()]);
}

export function packMiter24(doc,proof,{schema,candidates,id,kind,label}) {
  if(doc.schema!=='kaopu.001-paired-mitered-seat/1'||doc.instances.length!==4
    ||proof.schema!==schema||proof.sourceComplete!==false
    ||!(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<doc.tolerance))
    throw Error('正交上承带来源范围不一致');
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('正交上承带边界选择失败');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(8);
  carrierRows.set(rows.flat());
  const records=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('正交上承带原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:24,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind,label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:doc.instances.map(r=>r.pose),
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
    surfaceQuads:records.map(()=>quads),instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 24',instances:4}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export function readMiter24Upper(doc,arc,proof){
  return packMiter24(doc,proof,{schema:'kaopu.001-miter-24-upper-support/1',candidates:miter24UpperCandidates(arc),
    id:'source001/paired-mitered-seat-upper/24',kind:'miteredSeatUpper24',label:'正交上承带共用收肩 · 局部'});
}
export async function miteredSeatUpper24Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('正交上承带原生数据不可读');
    return r.json();
  };
  const [doc,arc,proof]=await Promise.all([read('../G25-mitered-seats-24/seats.native.json'),
    read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readMiter24Upper(doc,arc.definitions[0].outline,proof);
}
