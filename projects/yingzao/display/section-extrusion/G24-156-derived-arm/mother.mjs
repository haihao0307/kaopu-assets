import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {lobedArmBatches} from '../G12-lobed-arms/mother.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],mix=(a,b,t)=>a+(b-a)*t;
function collar(doc){
  const {collarProfile:p,innerProfiles,depth}=doc;
  if(p.length!==8||innerProfiles.length!==2||!(depth>0&&Number.isFinite(depth))||
    [p,...innerProfiles].some(v=>v.some(q=>q.length!==2||!q.every(Number.isFinite)))){
    throw new Error('Invalid 156 collar dimensions');
  }
  const faces=[];
  for(const i of [0,1,2,3,4,5,7]){
    const [a,b]=[p[i],p[(1+i)%p.length]];
    faces.push([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],depth,b[1]],[a[0],depth,a[1]]]);
  }
  for(const [outline,side] of [[p,-1],...innerProfiles.map(q=>[q,1])]){
    for(const c of profileExtrusion({axis:1,range:[0,depth],outline},I)){
      if(c.kind!=='cap'||c.position(0,0)[1]!== (side<0?0:depth))continue;
      const [a,b,c0,d]=[[0,0],[1,0],[1,1],[0,1]].map(q=>c.position(...q));
      const y=(b[2]-a[2])*(c0[0]-a[0])-(b[0]-a[0])*(c0[2]-a[2])+
        (c0[2]-a[2])*(d[0]-a[0])-(c0[0]-a[0])*(d[2]-a[2]);
      faces.push(y*side>0?[a,b,c0,d]:[b,a,d,c0]);
    }
  }
  const vertices=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...vertices.map(q=>q[i]))),
    max:[0,1,2].map(i=>Math.max(...vertices.map(q=>q[i])))};
  const rows=[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('The unverified collar cavity remains open');}};
}

function batch(name,mother,poseGroups){
  const {rows,bounds}=mother, quads=mother.domains().length,id='source001/156-derived-arm/'+name;
  const placements=[],records=[];
  for(const [segment,instances] of poseGroups.entries()){
    if(instances.length!==4||new Set(instances.map(r=>r.sourceGroup)).size!==4)throw new Error('Invalid 156 roster');
    for(const {sourceGroup,transform,sourceFaceResidual} of instances){
      if(![1179,1180,9315,9316].includes(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
        !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516))throw new Error('Invalid 156 source pose');
      placements.push(transform);
      records.push({id:'source001/'+sourceGroup+'/derived-arm156/'+name+'/'+segment,sourceGroup,
        sourceComplete:false,physicalConnections:null,materialVolume:null});
    }
  }
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*placements.length);
  carrierRows.set(rows.flat());
  for(let i=0;i<placements.length;i++)selectors.set([0,quads],2*i);
  return {key:id,kind:'derivedArm156',label:'156 族共用中臂及外抱座',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 156',instances:placements.length}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function derivedArm156Batches(){
  const [r,g12]=await Promise.all([fetch(new URL('./arms.native.json',import.meta.url)),lobedArmBatches()]);
  if(!r.ok)throw new Error('156 族共用中臂参数读取失败');
  const doc=await r.json();
  if(doc.schema!=='kaopu.001-derived-arm-156/1'||doc.sourceComplete!==false||doc.groups.length!==3){
    throw new Error('Invalid derived arm source document');
  }
  const [core,left,right]=doc.groups;
  const model=g12.find(b=>b.key==='source001/lobed-arm/187')?.definitions[0]?.mother;
  if(!model||core.part!=='core'||core.coveredDomains.length!==88||
    [left,right].some(d=>d.part!=='collar'||JSON.stringify(d.coveredDomains)!=='[0,1,2,3,4,5,7,8,9,10]')){
    throw new Error('156/187 shared arm proof changed');
  }
  return [batch('core',model,[core.instances]),batch('collar',collar(doc),[left.instances,right.instances])];
}
