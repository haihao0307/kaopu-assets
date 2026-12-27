import {longBeamCarrierType} from '../F01-long/mother.mjs';

const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const lerp=(a,b,t)=>a+(b-a)*t;

export function MiteredRoofSeat({width,length,height,transition,tipHeight,toe,setback,topCut}) {
  const [c,m]=[width/2,length/2];
  const outerZ=[0,transition,height];
  const outerY=[toe+c,setback+c,topCut];
  const midZ=[0,transition,tipHeight];
  const midY=[toe,setback,0];
  const front=(x,i)=>x===c?[x,midY[i],midZ[i]]:[x,outerY[i],outerZ[i]];
  const rear=(x,i)=>{const p=front(x,i);return [x,length-p[1],p[2]]};
  const quads=[];
  const add=(a,b,c,d)=>{
    const normal=cross(sub(b,a),sub(c,a));
    if(dot(normal,sub(a,[width/2,length/2,height/2]))<0)quads.push([b,a,d,c]);else quads.push([a,b,c,d]);
  };
  for(const [x0,x1] of [[0,c],[c,width]]){
    for(const end of [front,rear])for(let i=0;i<2;i++)add(end(x0,i),end(x1,i),end(x0,i+1),end(x1,i+1));
    add(front(x0,0),front(x1,0),rear(x0,0),rear(x1,0));
  }
  for(const x of [0,width])for(let i=0;i<2;i++)add(front(x,i),rear(x,i),front(x,i+1),rear(x,i+1));
  add(front(0,2),front(width,2),rear(0,2),rear(width,2));
  for(const end of [front,rear])add(end(0,2),end(width,2),end(c,2),end(c,2));
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  return {quads,rows,bounds:{min:[0,0,0],max:[width,length,height]},
    regions:null,position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

async function fetchRoofBatch(file,create,kind,label){
  const response=await fetch(new URL(file,import.meta.url));
  if(!response.ok)throw new Error('双斜接檐座参数读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001.mitered-roof-seat/1')throw new Error('Invalid roof seat document');
  const mother=create(doc.parameters),{rows,bounds}=mother;
  const quads=mother.quads.length,id='source001/'+kind+'/'+doc.sourcePrototype;
  const batch={
    key:id,kind,label,carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label:'来源同形族 '+doc.sourcePrototype,instances:doc.instances.length}],
    instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
    vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
    if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Mitered roof seat outside source tolerance');
    batch.placements.push(transform);
    batch.sourceGroups.push(sourceGroup);
    batch.parentSourceGroups.push(sourceGroup);
    batch.instanceBounds.push(bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:doc.sourcePrototype,
      sourceComplete:true,physicalConnections:null,materialVolume:null});
    batch.selectors.set([0,quads],i*2);
  }
  return [batch];
}

export function CrownedRoofPost({radius,stations}) {
  const point=(i,[z,r])=>[radius+Math.cos(i*Math.PI/4)*r,radius+Math.sin(i*Math.PI/4)*r,z];
  const quads=[];
  for(let j=1;j<stations.length;j++)for(let i=0;i<8;i++)
    quads.push([point(i,stations[j-1]),point(i+1,stations[j-1]),point(i,stations[j]),point(i+1,stations[j])]);
  for(const [index,order] of [[0,-1],[stations.length-1,1]])for(let i=0;i<8;i++){
    const ring=stations[index],a=point(i,ring),b=point(i+1,ring),c=[radius,radius,ring[0]];
    quads.push(order===1?[a,b,c,c]:[b,a,c,c]);
  }
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  return {quads,rows,bounds:{min:[0,0,0],max:[2*radius,2*radius,stations.at(-1)[0]]},
    regions:null,position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

export function roofSeatBatches(){
  return fetchRoofBatch('./roof-seat.native.json',MiteredRoofSeat,'miteredRoofSeat','双斜接檐座');
}

export function roofPostBatches(){
  return fetchRoofBatch('./roof-post.native.json',CrownedRoofPost,'crownedRoofPost','八边收顶檐间柱形');
}
