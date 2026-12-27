import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;
function lowerCrossShape(profiles){
  if(profiles.length!==2)throw new Error('Invalid crossing profiles');
  const faces=[];
  for(const {profile,start,end,spans,domains} of profiles){
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||
        profile.length<3||profile.some(pt=>pt.length!==2||!pt.every(Number.isFinite))){
      throw new Error('Invalid cross arm section');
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
    position(){throw new Error('Crossing seat and material volume remain unresolved');}};
}

export function readLowerCross111178Batch(doc){
  if(doc.schema!=='kaopu.001-shared-111-178-cross-arm/1'||doc.sourceComplete!==false||
    doc.stops.length!==4||doc.instances.length!==8)throw new Error('Invalid shared 111/178 source manifest');
  const starts=doc.stops.slice(0,-1);
  const spans=starts.map((v,i)=>[v,doc.stops[i+1]]);
  const mother=lowerCrossShape(doc.sections.map(d=>({...d,start:doc.stops[0],end:doc.stops.at(-1),spans})));
  const {bounds,rows}=mother,quads=mother.domains().length,id='source001/cross-lower-111-178';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*doc.instances.length);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,sourcePrototype,transform,maximumUnsupportedWidth},i)=>{
    if(![111,178].includes(sourcePrototype)||!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||
      transform.length!==16||!transform.every(Number.isFinite)||
      !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516))throw new Error('Invalid cross-arm pose');
    seen.add(sourceGroup);
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup+'/lower-cross-arm',sourceGroup,sourcePrototype,sourceComplete:false,
      physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(r=>r.transform);
  return {key:id,kind:'lowerCross111178',label:'111、178 族共用斜下臂',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 111–178',instances:8}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function lowerCross111178Batch(){
  const response=await fetch(new URL('./arms.native.json',import.meta.url));
  if(!response.ok)throw new Error('111、178 族共用斜下臂参数读取失败');
  return readLowerCross111178Batch(await response.json());
}
