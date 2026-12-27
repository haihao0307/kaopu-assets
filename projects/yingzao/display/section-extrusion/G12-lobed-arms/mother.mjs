import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;
function LobedArm({thickness:t,inset:s,body,insert,domains}){
  if(!(Number.isFinite(t)&&Number.isFinite(s)&&s>0&&2*s<t)||
      [body,insert].some(p=>p.length<4||p.some(q=>q.length!==2||!q.every(Number.isFinite)))) {
    throw new Error('Invalid section parameters for lobed arm');
  }
  const faces=[];
  const cases={body:{profile:body,stations:[0,s,t-s,t]},insert:{profile:insert,stations:[s,t-s]}};
  for(const name of ['body','insert']){
    const {profile,stations}=cases[name];
    for(const d of domains.filter(d=>d.part===name&&d.side!==undefined)){
      const [a,b]=stations.slice(d.band,d.band+2);
      const start=profile[d.side],end=profile[(d.side+1)%profile.length];
      if(!start||!end||!(b>a))throw new Error('Invalid sweep domain');
      const [[x,z],[u,v]]=[start,end];
      faces.push([[x,a,z],[u,a,v],[u,b,v],[x,b,z]]);
    }
    const caps=new Set(domains.filter(d=>d.part===name&&d.cap!==undefined).map(d=>d.cap));
    const capCharts=profileExtrusion({axis:1,range:[stations[0],stations.at(-1)],outline:profile},I).filter(d=>d.kind==='cap');
    for(const c of capCharts){
      const [a,b,c0,d]=[[0,0],[1,0],[1,1],[0,1]].map(uv=>c.position(...uv));
      const i=a[1]===stations[0]?0:1;
      if(!caps.has(i))continue;
      const normal=(b[2]-a[2])*(c0[0]-a[0])-(b[0]-a[0])*(c0[2]-a[2])+
                   (c0[2]-a[2])*(d[0]-a[0])-(c0[0]-a[0])*(d[2]-a[2]);
      faces.push(normal*(2*i-1)>0?[a,b,c0,d]:[b,a,d,c0]);
    }
  }
  const vertices=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...vertices.map(q=>q[i]))),
    max:[0,1,2].map(i=>Math.max(...vertices.map(q=>q[i])))};
  return {bounds,rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Source lobe join and material volume remain unresolved');}};
}

export function readLobedArmBatches(doc){
  if(doc.schema!=='kaopu.001-lobed-arm-boundary/1'||doc.sourceComplete!==false||doc.definitions.length!==2)throw new Error('Invalid lobed arm document');
  const seen=new Set();
  return doc.definitions.map(def=>{
    const {sourcePrototype,instances}=def;
    if(![100,187].includes(sourcePrototype)||instances.length!==4)throw new Error('Invalid lobed arm family');
    const mother=LobedArm(def),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/lobed-arm/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const instanceRecords=instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
         !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516))throw new Error('Invalid lobed arm pose');
      seen.add(sourceGroup);
      selectors.set([0,quads],2*i);
      return {id:'source001/'+sourceGroup+'/lobed-arm',sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'lobedArm',label:'带回瓣长臂件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements:instances.map(r=>r.transform),
      sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),instanceRecords,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:4}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}

export async function lobedArmBatches(){
  const r=await fetch(new URL('./arms.native.json',import.meta.url));
  if(!r.ok)throw new Error('带回瓣长臂件原生参数读取失败');
  return readLobedArmBatches(await r.json());
}
