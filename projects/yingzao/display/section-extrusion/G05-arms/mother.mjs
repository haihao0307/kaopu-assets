import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);

export function TaperedArmTail(p) {
  if (p.kind==='rebatedRun') {
    const {start:a,end:b,low:l,top:h,width:w,rebate:s,belly}=p;
    if (![a,b,l,h,w,s].every(Number.isFinite)||!(a<b&&l<h&&0<s&&2*s<w)
        ||!belly.every(([lo,hi,z])=>lo>=a && hi<=b && lo<hi && Number.isFinite(z) && z<l)) {
      throw new Error('Invalid rebated arm run');
    }
    const faces=[];
    const add=(q,n)=>{
      const [a,b,c,d]=q;
      faces.push(dot(cross(sub(b,a),sub(c,a)),n)>0?q:[b,a,d,c]);
    };
    for (const [y,n] of [[0,-1],[w,1]]) add([[a,y,l],[a,y,h],[b,y,h],[b,y,l]],[0,n,0]);
    add([[a,0,h],[b,0,h],[b,w,h],[a,w,h]],[0,0,1]);
    for (const [u,v] of [[0,s],[w-s,w]]) add([[a,u,l],[b,u,l],[b,v,l],[a,v,l]],[0,0,-1]);
    for(const [lo,hi,z] of belly) {
      for(const [y,n] of [[s,-1],[w-s,1]]) add([[lo,y,z],[lo,y,l],[hi,y,l],[hi,y,z]],[0,n,0]);
      add([[lo,s,z],[hi,s,z],[hi,w-s,z],[lo,w-s,z]],[0,0,-1]);
    }
    return encode(faces,{min:[a,0,Math.min(...belly.map(span=>span[2]))],max:[b,w,h]});
  }

  const {start:a,knee:b,end:c,low,top,rise,width:w}=p;
  if (![a,b,c,low,top,rise,w].every(Number.isFinite) || !(a<b && b<c && w>0 && low<rise && rise<top)) {
    throw new Error('Invalid tapered arm parameters');
  }
  const faces=[];
  function add(q,normal) {
    const [a,b,c,d]=q;
    faces.push(dot(cross(sub(b,a),sub(c,a)),normal)>0 ? q : [b,a,d,c]);
  }
  // A cap-side triangle and quadrilateral meet at the upper break. A single
  // convex quad covers the same side domain, without a stored source diagonal.
  for (const [y,sign] of [[0,-1],[w,1]]) {
    add([[a,y,low],[a,y,rise],[b,y,top],[c,y,top]],[0,sign,0]);
  }
  for (const [x0,z0,x1,z1,sign] of [[a,rise,b,top,1],[b,top,c,top,1],[a,low,c,top,-1]]) {
    add([[x0,0,z0],[x1,0,z1],[x1,w,z1],[x0,w,z0]],[0,0,sign]);
  }
  return encode(faces,{min:[a,0,low],max:[c,w,top]});
}

function encode(faces,bounds) {
  return {
    bounds,
    rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position() { throw new Error('Open source interval has no registered material volume'); },
  };
}

export function readArmTailBatches(doc) {
  if(doc.schema!=='kaopu.001-tapered-arm-tail/1'||doc.shapeStatus!=='source-verified-partial') {
    throw new Error('Invalid tapered arm scope');
  }
  const seen=new Set();
  return doc.definitions.map(({sourcePrototype,parameters,instances})=>{
    const mother=TaperedArmTail(parameters), {rows,bounds}=mother;
    const quads=mother.domains().length,id='armTail/'+sourcePrototype;
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    const selectors=new Float32Array(instances.length*2);
    const instanceRecords=instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||
          !transform.every(Number.isFinite)||!(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<=doc.sourceTolerance)) {
        throw new Error('Invalid tapered arm source instance');
      }
      seen.add(sourceGroup);
      selectors.set([0,quads],i*2);
      return {id:'source001/'+sourceGroup+'/tapered-tail',sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'armTail',label:'斜向臂件 · 连续长段',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:instances.map(r=>r.transform),sourceGroups:instanceRecords.map(r=>r.id),
      parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:instances.length}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
    };
  });
}

export async function armTailBatches() {
  const response=await fetch(new URL('./arms.native.json',import.meta.url));
  if(!response.ok) throw new Error('斜向臂件原生参数读取失败');
  return readArmTailBatches(await response.json());
}
