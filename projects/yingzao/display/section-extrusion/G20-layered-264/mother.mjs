import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.3937;
const lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

export function Layered264(){
 const cut0=20.9916,cut1=30.9916,step0=46.9916,step1=56.9917;
 const slit=[83.02853,83.0612,83.41951];
 const ceiling=22.00824,sill=7.00819,base=.10821;
 const xend=97.99175,tail0=106.27119,tail1=117.99177,tailRoof=10.54721;
 const far=155.94868,raised=17.00822;
 const capLow=11.09889,railLow=21.09889,slotTop=6.12142,slotBottom=.12146;
 const quads=[];
 function add(a,b,c,d,n){
  const orient=dot(cross(sub(b,a),sub(c,a)),n)+dot(cross(sub(d,b),sub(c,b)),n);
  if(Math.abs(orient)>1e-8)quads.push((orient<0?[b,a,d,c]:[a,b,c,d]).map(p=>p.map(x=>x*u)));
 }
 const flat=(a,b,y0,y1,z,n)=>add([a,y0,z],[b,y0,z],[a,y1,z],[b,y1,z],[0,0,n]);
 const end=(x,y0,y1,z0,z1,n)=>add([x,y0,z0],[x,y1,z0],[x,y0,z1],[x,y1,z1],[n,0,0]);
 const side=(y,x0,x1,z0,z1,w0,w1,n)=>add([x0,y,z0],[x1,y,z1],[x0,y,w0],[x1,y,w1],[0,n,0]);
 function nose(lo,hi,left,right){
  for(const [a,b,n] of [[3,3.5,-1],[7,6.5,1]])add([0,a,lo],[4,b,lo],[0,a,hi],[4,b,hi],[0,n,0]);
  for(const [z,n] of [[lo,-1],[hi,1]])add([0,3,z],[4,3.5,z],[0,7,z],[4,6.5,z],[0,0,n]);
  end(0,3,7,lo,hi,-1);
  end(4,left,3.5,lo,hi,-1);end(4,6.5,right,lo,hi,-1);
 }
 nose(sill,ceiling,0,10);
 flat(4,xend,0,10,ceiling,1);
 flat(4,cut0,0,10,sill,-1);flat(cut1,xend,0,10,sill,-1);
 for(const [a,b,z] of [[0,1,railLow],[1,9,capLow],[9,10,railLow]]){
  flat(cut0,cut1,a,b,z,-1);
  end(cut0,a,b,sill,z,1);
  end(cut1,a,b,sill,z,-1);
 }
 for(const [y,n] of [[1,-1],[9,1]])side(y,cut0,cut1,capLow,capLow,railLow,railLow,n);
 for(const [y,n] of [[0,-1],[10,1]]){
  side(y,4,cut0,sill,sill,ceiling,ceiling,n);
  side(y,cut0,cut1,railLow,railLow,ceiling,ceiling,n);
  side(y,cut1,xend,sill,sill,ceiling,ceiling,n);
 }
 end(xend,0,1,sill,ceiling,1);end(xend,1,9,raised,ceiling,1);end(xend,9,10,sill,ceiling,1);
 const upper=quads.splice(0);
 nose(base,sill,1,9);
 const knots=[4,cut0,cut1,step0,step1,...slit,xend,tail1];
 for(let i=1;i<knots.length;i++){
  const a=knots[i-1],b=knots[i],mid=(a+b)/2;
  const floor=mid>=cut0&&mid<=cut1?slotBottom:mid>=step0&&mid<=step1?2.12142:base;
  const lo=x=>x===slit[1]?0:floor;
  const cap=mid>=xend?raised:mid>=cut0&&mid<=cut1?slotTop:sill;
  add([a,1,lo(a)],[b,1,lo(b)],[a,9,lo(a)],[b,9,lo(b)],[0,0,-1]);
  flat(a,b,1,9,cap,1);
  // Right ramp has an independent lower contact at the same sill plane.
  for(const [y,n] of [[1,-1],[9,1]])side(y,a,b,lo(a),lo(b),cap,cap,n);
 }
 for(const [x,n,z0,z1] of [[cut0,1,base,slotBottom],[cut1,-1,base,slotBottom],[cut0,1,slotTop,sill],[cut1,-1,slotTop,sill],
  [step0,1,base,2.12142],[step1,-1,base,2.12142]])end(x,1,9,z0,z1,n);
 end(tail1,1,9,base,tailRoof,1);
 end(tail1,9,10,sill,tailRoof,1);
 flat(tail0,tail1,1,10,sill,-1);
 add([tail0,1,sill],[tail1,1,tailRoof],[tail0,9,sill],[tail1,9,tailRoof],[0,0,1]);
 // Corner wedge continues as a second independent coat of source boundaries.
 flat(xend,tail0,1,9,sill,-1);
 flat(xend,tail1,1,9,sill,1);
 end(tail1,0,1,tailRoof,ceiling,-1);
 end(tail1,1,9,raised,ceiling,-1);
 flat(tail1,far,0,9,ceiling,1);
 side(0,tail1,far,tailRoof,ceiling,ceiling,ceiling,-1);
 side(9,tail0,tail1,sill,tailRoof,sill,tailRoof,1);
 side(1,tail0,tail1,sill,sill,sill,tailRoof,-1);
 add([tail0,9,sill],[tail1,9,raised],[far,9,ceiling],[far,9,ceiling],[0,1,0]);
 add([tail1,9,raised],[tail1,9,ceiling],[far,9,ceiling],[far,9,ceiling],[0,1,0]);
 add([tail0,1,sill],[tail1,1,tailRoof],[tail0,9,sill],[tail1,9,tailRoof],[0,0,-1]);
 add([tail1,0,tailRoof],[far,0,ceiling],[tail1,9,tailRoof],[far,9,ceiling],[0,0,-1]);
 end(tail1,1,9,sill,tailRoof,1);
 return [upper,quads];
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

export async function layered264Batches(){
 const response=await fetch(new URL('./layered264.native.json',import.meta.url));
 if(!response.ok)throw new Error('层叠承件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.layered264/1')throw new Error('Invalid compound corner document');
 const names=['上层槽件','下层承件'];
 return Layered264().map((part,segment)=>{
  const mother=carrier(part),{rows,bounds}=mother;
  const quads=mother.quads.length,id='source001/layered264/'+doc.sourcePrototype+'/'+segment;
  const batch={
    key:id,kind:'layered264',label:names[segment],carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label:names[segment],instances:doc.instances.length}],
    instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
    vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
    if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Layered piece outside source tolerance');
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
