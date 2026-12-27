import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function centerShape({width,bands,risers,coveredDomains}){
  if(!Number.isFinite(width)||width<=0||bands.length!==9||risers.length!==7||
     bands.some(r=>r.length!==5||!r.every(Number.isFinite)||r[0]>=r[1]||r[2]>r[3]||r[2]>r[4])||
     risers.some(r=>r.length!==4||!r.every(Number.isFinite)||r[1]>=r[2]||![-1,1].includes(r[3]))) {
    throw new Error('Invalid 105 center crown parameters');
  }
  const faces=[];
  const add=(q,n)=>{
    const [a,b,c,d]=q;
    faces.push(dot(cross(sub(b,a),sub(c,a)),n)>0?q:[b,a,d,c]);
  };
  for(const [a,b,l,z,w] of bands){
    for(const [y,n] of [[0,-1],[width,1]])add([[a,y,l],[b,y,l],[b,y,w],[a,y,z]],[0,n,0]);
    for(const [u,v,n] of [[z,w,1],[l,l,-1]])add([[a,0,u],[b,0,v],[b,width,v],[a,width,u]],[0,0,n]);
  }
  for(const [x,l,h,n] of risers)add([[x,0,l],[x,width,l],[x,width,h],[x,0,h]],[n,0,0]);
  if(!coveredDomains.length||coveredDomains.some((v,i)=>!Number.isInteger(v)||!faces[v]||(i&&v<=coveredDomains[i-1]))) {
    throw new Error('Invalid stepped crown domain manifest');
  }
  const kept=coveredDomains.map(i=>faces[i]), pts=kept.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])))};
  const rows=[[longBeamCarrierType,0,0,0],...kept.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>kept.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Stepped crown boundary does not complete the whole 105 parent');}};
}

export function readCrown105Batch(doc){
  if(doc.schema!=='kaopu.001-105-stepped-crown/1'||doc.sourceComplete!==false||doc.instances.length!==50) {
    throw new Error('Invalid 105 stepped crown source document');
  }
  const mother=centerShape(doc),{rows,bounds}=mother,quads=mother.domains().length, id='source001/105-stepped-crown';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*doc.instances.length);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
    if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
        !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516))throw new Error('Invalid 105 crown pose');
    seen.add(sourceGroup);
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup+'/stepped-crown',sourceGroup,sourceComplete:false,
      physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(r=>r.transform);
  return {key:id,kind:'steppedCrown105',label:'105 族中部长肩',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 105',instances:50}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function crown105Batch(){
  const r=await fetch(new URL('./crown.native.json',import.meta.url));
  if(!r.ok)throw new Error('105 族中部长肩原生参数读取失败');
  return readCrown105Batch(await r.json());
}
