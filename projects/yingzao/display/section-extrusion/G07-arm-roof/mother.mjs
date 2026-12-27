import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const lerp=(path,y)=>{
  const i=path.findIndex(([a])=>a>=y-1e-12);
  if(i<=0) return path[0][1];
  const [[a,u],[b,v]]=path.slice(i-1,i+1);
  return mix(u,v,(y-a)/(b-a));
};

export function ReturnPocketArm(params,coveredSpans) {
  const {length:L,height:H,width:W,radius:R,rebates,toe,inset:D,toeElevations}=params;
  if(![L,H,W,R,toe,D].every(x=>Number.isFinite(x)&&x>0)||2*D>=W||toe>=L||R>=H||
    ![2,3].includes(rebates.length)||toeElevations.length!==5||!toeElevations.every(Number.isFinite)){
    throw new Error('Invalid return-pocket arms');
  }
  const top=[[0,H]];
  for(const [a,b] of rebates){
    if(!(Number.isFinite(a)&&Number.isFinite(b)&&b-a>2*R&&a>top.at(-1)[0]&&b<L)) throw new Error('Invalid pocket');
    for(let i=0;i<4;i++){
      const t=i*Math.PI/6;
      top.push([a+R*(1-Math.cos(t)),H-R*Math.sin(t)]);
    }
    for(let i=3;i>=0;i--){
      const t=i*Math.PI/6;
      top.push([b-R*(1-Math.cos(t)),H-R*Math.sin(t)]);
    }
  }
  top.push([L,H]);
  const low=[[0,0],...[1,.6,.3,.1,0].map((f,i)=>[L-toe*f,toeElevations[i]])];
  const ys=[...new Set([...top,...low].map(q=>q[0]))].sort((a,b)=>a-b);
  const quads=[];
  const addPair=(x,q,sign)=>{
    const p=q.map(([y,z])=>[x,y,z]);
    quads.push(sign>0?p:[p[1],p[0],p[3],p[2]]);
  };
  for(let i=1;i<ys.length;i++){
    const a=ys[i-1],b=ys[i];
    const q=[[a,lerp(low,a)],[b,lerp(low,b)],[b,lerp(top,b)],[a,lerp(top,a)]];
    addPair(0,q,-1);
    addPair(W,q,1);
  }
  const [a,b]=rebates[0];
  const fill=[[a,H],...top.filter(([s])=>s>a+1e-10&&s<b-1e-10),[b,H]];
  for(let i=1;i<fill.length;i++){
    const [[a,u],[b,v]]=fill.slice(i-1,i+1);
    const q=[[a,u],[b,v],[b,H],[a,H]];
    addPair(D,q,-1);
    addPair(W-D,q,1);
  }
  const sweep=[];
  for(const [path,sign] of [[top,1],[low,-1]]) for(let i=1;i<path.length;i++){
    const [[a,u],[b,v]]=path.slice(i-1,i+1);
    for(const [lo,hi] of [[0,D],[D,W-D],[W-D,W]]){
      const q=[[lo,a,u],[hi,a,u],[hi,b,v],[lo,b,v]];
      sweep.push(sign>0?q:[q[1],q[0],q[3],q[2]]);
    }
  }
  if(!coveredSpans.every((i,k)=>Number.isInteger(i)&&i>=0&&i<sweep.length&&(k===0||i>coveredSpans[k-1]))) {
    throw new Error('Invalid source-supported swept spans');
  }
  quads.push(...coveredSpans.map(i=>sweep[i]));
  return {
    bounds:{min:[0,0,0],max:[W,L,H]},
    rows:[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Source-supported arm surfaces are not a closed volume');},
  };
}
export function readReturnPocketBatches(doc) {
  if(doc.schema!=='kaopu.001-return-pocket-arm/1'||doc.sourceComplete!==false) throw new Error('Invalid arm source document');
  const seen=new Set();
  return doc.definitions.map(({sourcePrototype,parameters,instances,coveredSpans,maximumUnsupportedWidth})=>{
    if(!(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)) throw new Error('Arm verification failed');
    const mother=ReturnPocketArm(parameters,coveredSpans),{rows,bounds}=mother;
    const id='returnPocketArm/'+sourcePrototype,quads=mother.domains().length;
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    const selectors=new Float32Array(instances.length*2);
    const instanceRecords=instances.map(({sourceGroup,transform},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)){
        throw new Error('Invalid arm placement');
      }
      seen.add(sourceGroup);
      selectors.set([0,quads],i*2);
      return {id:'source001/'+sourceGroup+'/return-pocket-arm',sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'returnPocketArm',label:'带回弧的长臂件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:instances.map(r=>r.transform),sourceGroups:instanceRecords.map(r=>r.id),
      parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:instances.length}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
    };
  });
}
export async function returnPocketArmBatches(){
  const r=await fetch(new URL('./arms.native.json',import.meta.url));
  if(!r.ok)throw new Error('带回弧的长臂件参数读取失败');
  return readReturnPocketBatches(await r.json());
}
