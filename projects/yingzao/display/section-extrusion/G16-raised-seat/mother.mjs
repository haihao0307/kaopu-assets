import {intermediateCarrierType} from '../G01-middle/mother.mjs';

const difference=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];

export function RaisedSeat({scale,length,height,bevelBottom:low,bevelTop:high,endHalfWidth,sideHalfWidth:wide,
    ridgeHalfWidth:core,shoulderRun:shoulder,bevelRun:land,lowNegativeRun:under,endRuns,endHalfWidths}) {
  const offset=endHalfWidth;
  const quads=[];
  const p=(x,y,z)=>[x,offset+y,z].map(value=>value*scale);
  const add=(points,outward)=>{
    const [a,b,c]=points,d=points[3]??a;
    const n=cross(difference(b,a),difference(c,a));
    quads.push(n.reduce((sum,value,i)=>sum+value*outward[i],0)>0?[b,c,d,a]:[d,c,b,a]);
  };
  const plane=(a,b,wa,wb,z,sign)=>add([p(a,-wa,z),p(b,-wb,z),p(b,wb,z),p(a,wa,z)],[0,0,sign]);
  for(const end of [false,true]){
    const along=x=>end?length-x:x;
    const x=along(0),w=endHalfWidth;
    add([p(x,-w,0),p(x,w,0),p(x,w,height),p(x,-w,height)],[end?1:-1,0,0]);
    for(let i=0;i<endRuns.length-1;i++){
      const a=along(endRuns[i]),b=along(endRuns[i+1]),wa=endHalfWidths[i],wb=endHalfWidths[i+1];
      plane(a,b,wa,wb,0,-1);
      plane(a,b,wa,wb,height,1);
      for(const side of [-1,1])add([p(a,side*wa,0),p(b,side*wb,0),p(b,side*wb,height),p(a,side*wa,height)],[0,side,0]);
    }
    const s=along(shoulder),l=along(land);
    plane(s,l,wide,core,0,-1);
    plane(s,l,wide,core,height,1);
    for(const side of [-1,1]){
      const u=along(side<0?under:land),v=side*wide,k=side*core;
      const normal=[0,side,0];
      add([p(s,v,height),p(l,k,height),p(l,v,high)],normal);
      add([p(s,v,height),p(l,v,high),p(s,v,high)],normal);
      add([p(s,v,0),p(u,v,low),p(l,k,0)],normal);
      add([p(s,v,0),p(s,v,low),p(u,v,low)],normal);
      add([p(s,v,low),p(u,v,low),p(l,v,high),p(s,v,high)],normal);
    }
  }
  plane(land,length-land,core,core,0,-1);
  plane(land,length-land,core,core,height,1);
  for(const side of [-1,1]){
    const u=side<0?under:land,v=side*wide,k=side*core;
    const normal=[0,side,0];
    add([p(land,k,height),p(length-land,k,height),p(length-land,v,high),p(land,v,high)],normal);
    add([p(land,k,0),p(length-land,k,0),p(length-u,v,low),p(u,v,low)],normal);
    add([p(u,v,low),p(length-u,v,low),p(length-land,v,high),p(land,v,high)],normal);
  }
  const bounds={min:p(0,-wide,0),max:p(length,wide,height)};
  const rows=[[intermediateCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>
    [[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>quads.map(([a,b,c,d])=>({
    position:(u,v)=>u+v<=1 ? a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v):
      c.map((x,i)=>x+(d[i]-x)*(1-u)+(b[i]-x)*(1-v)),
  }))};
}

export async function raisedSeatBatch(){
  const response=await fetch(new URL('./seat.native.json',import.meta.url));
  if(!response.ok)throw Error('高肩承件原生读取失败');
  const doc=await response.json();
  const {sourceGroup,sourcePrototype,pose,residual,parameters}=doc;
  if(doc.schema!=='kaopu.001-raised-seat/1'||doc.sourceComplete!==true||sourcePrototype!==175||sourceGroup!==1483||
    pose.length!==16||!pose.every(Number.isFinite)||!(residual>=0&&residual<.00145978516))throw Error('高肩承件与来源不一致');
  const mother=RaisedSeat(parameters),{bounds,rows}=mother,quads=mother.domains().length,id='source001/raisedSeat/175';
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  return {key:id,kind:'raisedSeat175',label:'宽肩收窄承件',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements:[pose],sourceGroups:[sourceGroup],parentSourceGroups:[sourceGroup],instanceBounds:[bounds],surfaceQuads:[quads],
    instanceRecords:[{id:'source001/'+sourceGroup,sourceGroup,sourcePrototype,sourceComplete:true,
      physicalConnections:null,materialVolume:null}],
    uiEntries:[{first:0,key:id,label:'来源同形族 175',instances:1}],
    carrierRows,selectors:Float32Array.of(0,quads),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
