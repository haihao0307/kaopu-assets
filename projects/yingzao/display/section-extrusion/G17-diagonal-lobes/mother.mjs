import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;
function diagonalShape(profiles){
  if(profiles.length!==3)throw new Error('Invalid diagonal profiles');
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

export function readDiagonalLobeBatches(doc){
  if(doc.schema!=='kaopu.001-diagonal-lobe-bands/1'||doc.definitions.length!==2)throw new Error('Invalid lobed arm document');
  const seen=new Set();
  return doc.definitions.map(def=>{
    const {sourcePrototype,instances}=def;
    if(![22,104].includes(sourcePrototype)||instances.length!==4)throw new Error('Invalid lobed arm family');
    const mother=diagonalShape(def.profiles),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/diagonal-lobe/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const instanceRecords=instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
         !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516))throw new Error('Invalid lobed arm pose');
      seen.add(sourceGroup);
      selectors.set([0,quads],2*i);
      return {id:'source001/'+sourceGroup+'/diagonal-lobe',sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'diagonalLobe',label:'斜向回瓣臂件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements:instances.map(r=>r.transform),
      sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),instanceRecords,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:4}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}

export async function diagonalLobeBatches(){
  const r=await fetch(new URL('./arms.native.json',import.meta.url));
  if(!r.ok)throw new Error('斜向回瓣臂件原生参数读取失败');
  return readDiagonalLobeBatches(await r.json());
}
