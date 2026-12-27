import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function RolledRail(p){
  const {lead,length:L,width:W,height:H,inset:d,returnStation:r,sideLag:lag,sill:S,crown:C}=p;
  if(![L,W,H,d,r,lag,S,C].every(v=>Number.isFinite(v)&&v>0)||!(d*2<W&&S<C&&C<H&&r+lag<L)||
      lead.length!==6||lead.some(q=>q.length!==2||!q.every(Number.isFinite)))throw new Error('Invalid rolled rail parameters');
  let faces=[];
  const add=(points,n)=>{
    const [a,b,c,e=c]=points;
    faces.push(dot(cross(sub(b,a),sub(c,a)),n)>0?[a,b,c,e]:[b,a,e,c]);
  };
  const trace=[...lead,[r,d],[L,d]];
  for(const [z,n] of [[0,-1],[H,1]])for(let i=1;i<trace.length;i++){
    const [[x,a],[y,b]]=trace.slice(i-1,i+1);
    add([[x,a,z],[y,b,z],[y,W-b,z],[x,W-a,z]],[0,0,n]);
  }
  for(let i=1;i<lead.length;i++){
    const [[x,a],[y,b]]=lead.slice(i-1,i+1);
    for(const [v,w,n] of [[a,b,-1],[W-a,W-b,1]]){
      add([[x,v,0],[y,w,0],[y,w,H],[x,v,H]],[0,n,0]);
    }
  }
  const edge=lead[0][1],bulk=lead.at(-1)[0];
  add([[0,edge,0],[0,W-edge,0],[0,W-edge,H],[0,edge,H]],[-1,0,0]);
  for(const [y,u,n,side] of [[0,d,-1,0],[W,W-d,1,lag]]){
    for(const [z,v,zn,cut] of [[0,S,-1,r+side],[H,C,1,r]]){
      add([[bulk,y,z],[cut,y,v],[r,u,z]],[0,n,zn]);
      add([[bulk,y,z],[bulk,y,v],[cut,y,v]],[0,n,0]);
      add([[cut,y,v],[L,y,v],[L,u,z],[r,u,z]],[0,n,zn]);
    }
    add([[bulk,y,S],[L,y,S],[L,y,C],[bulk,y,C]],[0,n,0]);
  }
  const bands=[[d,0],[0,S],[0,C],[d,H]];
  for(let i=1;i<bands.length;i++){
    const [[a,z],[b,w]]=bands.slice(i-1,i+1);
    add([[L,a,z],[L,W-a,z],[L,W-b,w],[L,b,w]],[1,0,0]);
  }
  return {bounds:{min:[0,0,0],max:[L,W,H]},
    rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Historical material volume is not registered');}};
}

export function readRolledRailBatch(doc){
  if(doc.schema!=='kaopu.001-rolled-rail/1'||doc.sourceComplete!==true||doc.instances.length!==12)
    throw new Error('Invalid rolled rail source data');
  const accepted=new Set([2754,2755,3775,3776]);
  const instances=doc.instances.filter(r=>accepted.has(r.sourceGroup));
  if(instances.length!==4||new Set(instances.map(r=>r.sourceGroup)).size!==4)throw new Error('Invalid published rolled rail scope');
  const mother=RolledRail(doc.parameters),{bounds,rows}=mother,quads=mother.domains().length;
  const id='source001/rolled-rail182';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*instances.length);
  carrierRows.set(rows.flat());
  const records=instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
    if(transform.length!==16||!transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)) {
      throw new Error('Invalid rolled rail pose');
    }
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'rolledRail182',label:'带回坡的纵向长条',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements:instances.map(p=>p.transform),
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 182',instances:4}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function rolledRailBatch(){
  const r=await fetch(new URL('./rails.native.json',import.meta.url));
  if(!r.ok)throw new Error('带回坡长条原生参数读取失败');
  return readRolledRailBatch(await r.json());
}
