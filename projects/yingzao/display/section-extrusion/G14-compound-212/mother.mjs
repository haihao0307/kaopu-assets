import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.3937;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

function rails(){
 const bottom=[[0,9],[1.5,4.5],[4.5,1.5],[9,0],[36,0],[42.4,.9],[47.2,2.7],[50.4,5.4],[52,9]];
 const bend=[0,1,2,3].map(i=>{
  const a=i*Math.PI/6;return [3*(1-Math.cos(a)),15-3*Math.sin(a)];
 });
 const groove=bend.map(([x,z])=>[23+x,z]).concat(bend.toReversed().map(([x,z])=>[42-x,z]));
 const outer=bottom.concat([[52,15],...groove.toReversed(),[0,15]]);
 const core=bottom.concat([[52,15],[0,15]]);
 const quads=[];
 function produce(outline,range,{side=false,low=false,high=false}){
  const charts=profileExtrusion({axis:1,range,outline},identity);
  let e=0;
  for(const f of charts){
   const wall=f.kind==='side', lower=!wall&&(e++%2===0);
   if((wall&&!side)||(!wall&&(lower?!low:!high)))continue;
   const uv=(!wall&&lower)?[[0,0],[1,0],[0,1],[1,1]]:[[1,0],[0,0],[1,1],[0,1]];
   quads.push(uv.map(([s,t])=>f.position(s,t)));
  }
 }
 produce(outer,[0,1],{side:true,low:true});
 produce(core,[1,9],{side:true});
 produce(outer,[9,10],{side:true,high:true});
 produce(groove,[1,9],{low:true,high:true});
 return quads;
}

function saddle(){
 const q=[];
 const add=(a,b,c,d,n)=>{
  const orient=dot(cross(sub(b,a),sub(c,a)),n)+dot(cross(sub(d,b),sub(c,b)),n);
  if(Math.abs(orient)>1e-8)q.push(orient<0?[b,a,d,c]:[a,b,c,d]);
 };
 const taper=[[0,2],[1.5122,1.7399],[2.88459,1.05371],[4,0]];
 for(let i=1;i<taper.length;i++){
  const [z0,a]=taper[i-1],[z1,b]=taper[i];
  for(const [x0,x1,n] of [[a,b,-1],[16-a,16-b,1]])
   add([x0,a,z0],[x0,18-a,z0],[x1,b,z1],[x1,18-b,z1],[n,0,0]);
  for(const [y0,y1,n] of [[a,b,-1],[18-a,18-b,1]])
   add([a,y0,z0],[16-a,y0,z0],[b,y1,z1],[16-b,y1,z1],[0,n,0]);
 }
 add([2,2,0],[14,2,0],[2,16,0],[14,16,0],[0,0,-1]);
 const xs=[0,1.5,3,13,14.5,16],ys=[0,4,14,18];
 const height=(i,j)=>i<0||i>=5||j<0||j>=3?4:(i===2?6:j!==1?10:i===0||i===4?6:8);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
   const [x0,x1]=xs.slice(i,i+2),[y0,y1]=ys.slice(j,j+2),z=height(i,j);
   add([x0,y0,z],[x1,y0,z],[x0,y1,z],[x1,y1,z],[0,0,1]);
   for(const [x,k,s] of [[x0,i-1,-1],[x1,i+1,1]]){
    const low=height(k,j);
    if(z>low)add([x,y0,low],[x,y1,low],[x,y0,z],[x,y1,z],[s,0,0]);
   }
   for(const [y,k,s] of [[y0,j-1,-1],[y1,j+1,1]]){
    const low=height(i,k);
    if(z>low)add([x0,y,low],[x1,y,low],[x0,y,z],[x1,y,z],[0,s,0]);
   }
 }
 return q;
}
const diag=(x,y,z)=>[(x-y)/Math.sqrt(2),(x+y)/Math.sqrt(2),z];

export function compound212Parts(){
 const wing=rails();
 const x=wing.map(q=>q.map(([x,y,z])=>[x*u+38.7155,y*u+43.04620,z*u+2.362213]));
 const y=wing.map(q=>[q[1],q[0],q[3],q[2]].map(([x,y,z])=>[y*u+43.04620,x*u+38.7155,z*u+2.362213]));
 const t=diag(60.510812,-3.543313,0);
 const central=saddle().map(q=>q.map(([x,y,z])=>{
   const p=diag(x*u,y*u,z*u);return p.map((x,i)=>x+t[i]);
 }));
 const d=diag(1.968507,-1.968507,2.362213);
 const diagonal=diagonalWing().map(q=>q.map(([x,y,z])=>diag(x*u,y*u,z*u).map((v,i)=>v+d[i])));
 return [x,y,central,diagonal];
}

function diagonalWing(){
 const q=[];
 const add=(a,b,c,d,n)=>{
  const orient=dot(cross(sub(b,a),sub(c,a)),n)+dot(cross(sub(d,b),sub(c,b)),n);
  if(Math.abs(orient)>1e-8)q.push(orient<0?[b,a,d,c]:[a,b,c,d]);
 };
 const flat=(a,b,y0,y1,z,n)=>add([a,y0,z],[b,y0,z],[a,y1,z],[b,y1,z],[0,0,n]);
 const sideWidth=(a,b,n)=>add([a[0],0,a[1]],[b[0],0,b[1]],[a[0],10,a[1]],[b[0],10,b[1]],n);
 const tri=(a,b,c,n)=>add(a,b,c,c,n);
 const turn=78.3732,peak=134.3541,brow=148.69775,knee=150.69775;
 const lowEnd=176.44059,midEnd=182.24059,highEnd=187.44059;
 const bevel=[[brow,19],[brow+1.05371,17.88459],[brow+1.73991,16.5122],[knee,15]];
 const outer=[[0,0],[lowEnd,0],[midEnd,2],[highEnd,15],...bevel.toReversed(),
   [brow,21],[peak,21],[peak,36]];
 const charts=profileExtrusion({axis:1,range:[0,10],outline:outer},identity);
 let e=0;
 for(const f of charts){
  if(f.kind==='side')continue;
  const low=e++%2===0;
  const points=[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>f.position(u,v));
  add(...points,[0,low?-1:1,0]);
 }
 sideWidth([0,0],[turn,21],[0,0,1]);
 sideWidth([turn,21],[peak,36],[0,0,1]);
 sideWidth([peak,21],[peak,36],[1,0,0]);
 flat(turn,peak,0,10,21,-1);
 flat(turn,brow,0,10,21,1);
 flat(0,lowEnd,0,10,0,-1);
 tri([lowEnd,0,0],[lowEnd+5,5,0],[lowEnd,10,0],[0,0,-1]);
 sideWidth([brow,19],[brow,21],[1,0,0]);
 for(let i=1;i<bevel.length;i++)sideWidth(bevel[i-1],bevel[i],[0,0,1]);
 flat(knee,highEnd,0,10,15,1);
 const left=145.62667,right=167.76886;
 for(const yh of [1,9]){
  add([left,yh,15],[knee,yh,15],[left+4,5,15],[knee,5,15],[0,0,1]);
  add([left,yh,10],[right,yh,10],[left+4,5,10],[right-4,5,10],[0,0,-1]);
  add([left,yh,10],[left+4,5,10],[left,yh,15],[left+4,5,15],[-1,yh===1?1:-1,0]);
 }
 const mid=[midEnd+5,5,2], top=[191.69786,5,13.14302];
 for(const yy of [0,10]){
  add([lowEnd,yy,0],[midEnd,yy,2],[lowEnd+5,5,0],mid,[0,0,-1]);
  add([midEnd,yy,2],[highEnd,yy,15],mid,top,[1,yy===0?-1:1,-1]);
 }
 tri([highEnd,0,15],[highEnd,10,15],top,[0,0,1]);
 return q;
}

function carrier(points){
 const quads=points;
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
   [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 const range=(i)=>quads.flat().map(p=>p[i]);
 const bounds={min:[0,1,2].map(i=>Math.min(...range(i))),max:[0,1,2].map(i=>Math.max(...range(i)))};
 return {quads,rows,bounds,regions:null,
   position(){throw new RangeError('No material-domain map')},
   domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}

export async function compound212Batches(){
 const response=await fetch(new URL('./compound212.native.json',import.meta.url));
 if(!response.ok)throw new Error('复合转角檐架参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.compound-212/1')throw new Error('Invalid compound corner document');
 const names=['横向槽臂','纵向槽臂','收分方座','斜向上跨'];
 return compound212Parts().map((part,segment)=>{
  const mother=carrier(part),{rows,bounds}=mother;
  const quads=mother.quads.length,id='source001/compound212/'+doc.sourcePrototype+'/'+segment;
  const batch={
    key:id,kind:'compound212',label:names[segment],carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label:names[segment],instances:doc.instances.length}],
    instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
    vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
    if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Compound corner outside source tolerance');
    batch.placements.push(transform);
    batch.sourceGroups.push(sourceGroup);
    batch.parentSourceGroups.push(sourceGroup);
    batch.instanceBounds.push(bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({id:'source001/'+sourceGroup+'/part/'+segment,sourceGroup,sourcePrototype:doc.sourcePrototype,
      sourceComplete:true,physicalConnections:null,materialVolume:null});
    batch.selectors.set([0,quads],i*2);
  }
  return batch;
 });
}
