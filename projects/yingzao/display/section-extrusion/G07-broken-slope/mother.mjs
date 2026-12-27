import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const scale=4;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);

export function RuledRail({width,crossDrift,rails,coveredDomains}) {
  if(!(width>0&&Number.isFinite(width))||crossDrift.length<2||crossDrift.some(x=>!Number.isFinite(x))||
      rails.length!==2||rails.some(pair=>pair.length!==2||pair.some(r=>r.length!==crossDrift.length||
      r.some(p=>p.length!==2||!p.every(Number.isFinite))))) throw new Error('Invalid long rail parameters');
  const [top,low]=[0,1].map(side=>rails.map((pair,j)=>
    pair[side].map(([y,z],i)=>[(crossDrift[i]+j*width)/scale,y/scale,z/scale])));
  const faces=[];
  const add=(q,normal)=>{
    const [a,b,c,d]=q;
    faces.push(dot(cross(sub(b,a),sub(c,a)),normal)>0?q:[b,a,d,c]);
  };
  for(const [edge,n] of [[top,[0,0,1]],[low,[0,0,-1]]]) for(let i=0;i<crossDrift.length-1;i++){
    add([edge[0][i],edge[1][i],edge[1][i+1],edge[0][i+1]],n);
  }
  for(let j=0;j<2;j++) for(let i=0;i<crossDrift.length-1;i++){
    add([low[j][i],low[j][i+1],top[j][i+1],top[j][i]],[2*j-1,0,0]);
  }
  for(const [i,n] of [[0,-1],[crossDrift.length-1,1]]){
    add([low[0][i],low[1][i],top[1][i],top[0][i]],[0,n,0]);
  }
  if(!coveredDomains.length||coveredDomains.some((id,i)=>!Number.isInteger(id)||!faces[id]||(i&&id<=coveredDomains[i-1]))) {
    throw new Error('Invalid verified ruled spans');
  }
  const draws=coveredDomains.map(id=>faces[id]);
  const points=draws.flat();
  const bounds={min:[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))};
  return {bounds,rows:[[longBeamCarrierType,0,0,0],...draws.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>draws.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Rail material volume is not verified');},
  };
}

export function readBrokenSlopeBatches(doc){
  if(doc.schema!=='kaopu.001-broken-slope-rails/1'||doc.definitions.length!==2)throw new Error('Invalid railroad source schema');
  const seen=new Set();
  return doc.definitions.map(def=>{
    const {sourcePrototype,instances,sourceComplete,maximumUnsupportedWidth}=def;
    if(sourceComplete!==(sourcePrototype===194)||![194,204].includes(sourcePrototype)||instances.length!==2||
        !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)){
      throw new Error('Invalid source rail scope');
    }
    const mother=RuledRail(def),{bounds,rows}=mother,quads=mother.domains().length;
    const kind=sourceComplete?'brokenSlopeComplete':'brokenSlopePartial';
    const id='source001/broken-slope/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const instanceRecords=instances.map(({sourceGroup,transform},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)) {
        throw new Error('Invalid broken-slope installation');
      }
      seen.add(sourceGroup);
      selectors.set([0,quads],i*2);
      return {id:'source001/'+sourceGroup+(sourceComplete?'':'/rail'),sourceGroup,sourceComplete,materialVolume:null,physicalConnections:null};
    });
    const placements=instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
    return {key:id,kind,label:'折坡长条',carrier:true,definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements,sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:instances.length}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
    };
  });
}

export async function brokenSlopeBatches(){
  const r=await fetch(new URL('./rails.native.json',import.meta.url));
  if(!r.ok)throw new Error('折坡长条参数读取失败');
  return readBrokenSlopeBatches(await r.json());
}
