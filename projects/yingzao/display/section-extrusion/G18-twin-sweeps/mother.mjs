import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;

function SweptSection(profile,length,drift){
  if(![8,9].includes(profile.length)||profile.some(p=>p.length!==2||!p.every(Number.isFinite))||
     !(Number.isFinite(length)&&length>0)||drift.length!==2||!drift.every(Number.isFinite)){
    throw new Error('Invalid paired sweep section');
  }
  const near=profile.map(([x,z])=>[x,0,z]);
  const far=profile.map(([x,z])=>[x+drift[0],length,z+drift[1]]);
  const faces=near.map((a,i)=>{
    const j=(i+1)%near.length;
    return [a,near[j],far[j],far[i]];
  });
  const caps=profileExtrusion({axis:1,range:[0,length],outline:profile},identity).filter(d=>d.kind==='cap');
  for(const cap of caps){
    const isFar=cap.position(0,0)[1]===length;
    const [a,b,c,d]=[[0,0],[1,0],[1,1],[0,1]].map(uv=>{
      const p=cap.position(...uv);
      return isFar?[p[0]+drift[0],p[1],p[2]+drift[1]]:p;
    });
    const sign=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])+
      (c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    faces.push(sign*(isFar?1:-1)>0?[a,b,c,d]:[b,a,d,c]);
  }
  const pts=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])))};
  const rows=[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Historical material volume is not registered');}};
}

export function readTwinSweep60Batches(doc){
  if(doc.schema!=='kaopu.001-twin-sweeps60/1'||doc.sourceComplete!==true||doc.definitions.length!==2){
    throw new Error('Invalid family 60 paired sweep manifest');
  }
  const seen=new Set();
  return doc.definitions.map(({sourceFacesInRepresentative,profile,length,drift,instances})=>{
    if(![54,60].includes(sourceFacesInRepresentative)||instances.length!==8)throw new Error('Invalid paired sweep definition');
    const mother=SweptSection(profile,length,drift),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/twin-sweeps60/'+sourceFacesInRepresentative;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,segment,transform,sourceFaceResidual},i)=>{
      const instanceId='source001/'+sourceGroup+'/twin-sweep/'+segment;
      if(![418,419,10083,10084].includes(sourceGroup)||![0,1,2,3].includes(segment)||
         seen.has(instanceId)||transform.length!==16||!transform.every(Number.isFinite)||
         !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516))throw new Error('Invalid paired sweep source placement');
      seen.add(instanceId);
      selectors.set([0,quads],2*i);
      return {id:instanceId,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
    });
    const placements=instances.map(r=>r.transform);
    return {key:id,kind:'twinSweep60',label:'60 族两对斜向构件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 60',instances:8}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function twinSweep60Batches(){
  const r=await fetch(new URL('./rails.native.json',import.meta.url));
  if(!r.ok)throw new Error('60 族两对斜向构件参数读取失败');
  return readTwinSweep60Batches(await r.json());
}
