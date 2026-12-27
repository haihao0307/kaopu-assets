import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;
function WingShape(profiles){
  if(profiles.length!==1)throw new Error('Invalid wing profile');
  const faces=[];
  for(const {profile,start,end,spans,domains} of profiles){
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||
        profile.length<3||profile.some(pt=>pt.length!==2||!pt.every(Number.isFinite))){
      throw new Error('Invalid diagonal cut section');
    }
    for(const d of domains.filter(d=>d.side!==undefined)){
      const [a,b]=spans[d.band];
      const head=profile[d.side],foot=profile[(d.side+1)%profile.length];
      if(!head||!foot||!(b>a))throw new Error('Invalid diagonal sweep span');
      const [[x,z],[u,v]]=[head,foot];
      faces.push([[x,a,z],[u,a,v],[u,b,v],[x,b,z]]);
    }
    const caps=new Set(domains.filter(d=>d.cap!==undefined).map(d=>d.cap));
    for(const c of profileExtrusion({axis:1,range:[start,end],outline:profile},I).filter(d=>d.kind==='cap')){
      const [a,b,p,q]=[[0,0],[1,0],[1,1],[0,1]].map(uv=>c.position(...uv));
      const i=a[1]===start?0:1;
      if(!caps.has(i))continue;
      const normal=(b[2]-a[2])*(p[0]-a[0])-(b[0]-a[0])*(p[2]-a[2])+
                   (p[2]-a[2])*(q[0]-a[0])-(p[0]-a[0])*(q[2]-a[2]);
      faces.push(normal*(2*i-1)>0?[a,b,p,q]:[b,a,q,p]);
    }
  }
  const vertices=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...vertices.map(q=>q[i]))),
    max:[0,1,2].map(i=>Math.max(...vertices.map(q=>q[i])))};
  return {bounds,rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Source lobe join and material volume remain unresolved');}};
}

export function readWings78Batches(doc){
  if(doc.schema!=='kaopu.001-78-crossed-wings/1'||doc.sourceComplete!==false||doc.definitions.length!==4) {
    throw new Error('Invalid 78 source wing document');
  }
  const seen=new Set();
  return doc.definitions.map(({component,axis,outline,stops,domains,instances})=>{
    if(![574,740].includes(component)||!['x','y'].includes(axis)||instances.length!==4||stops.length!==4) {
      throw new Error('Invalid wing parameters');
    }
    const profile={profile:outline,start:stops[0],end:stops.at(-1),spans:stops.slice(0,-1).map((v,i)=>[v,stops[i+1]]),
      domains:domains.map(d=>d.edge===undefined?d:{band:d.band,side:d.edge})};
    const mother=WingShape([profile]),{rows,bounds}=mother,quads=mother.domains().length;
    const id='source001/78-cross-wing/'+component+'/'+axis;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*instances.length);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
      const instanceId='source001/'+sourceGroup+'/cross-wing/'+component+'/'+axis;
      if(![648,651,9851,9854].includes(sourceGroup)||seen.has(instanceId)||transform.length!==16||
       !transform.every(Number.isFinite)||!(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)){
        throw new Error('Invalid source wing pose');
      }
      seen.add(instanceId);
      selectors.set([0,quads],2*i);
      return {id:instanceId,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    const placements=instances.map(r=>r.transform);
    return {key:id,kind:'crossWings78',label:'78 族两层交叠翼段',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
      instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 78',instances:4}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function wings78Batches(){
  const response=await fetch(new URL('./wings.native.json',import.meta.url));
  if(!response.ok)throw new Error('78 族两层翼段参数读取失败');
  return readWings78Batches(await response.json());
}
