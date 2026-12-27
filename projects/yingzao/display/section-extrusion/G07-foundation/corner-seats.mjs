import {openInsetBoundary} from '../../hall-foundation/H08/mother.mjs';
import {plinthCarrierType} from '../G01-feet/plinth.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
function face(min,max,axis,at,sign){
  const u=(axis+1)%3,v=(axis+2)%3;
  const p=(a,b)=>{const q=[...min];q[axis]=at;q[u]=a?max[u]:min[u];q[v]=b?max[v]:min[v];return q;};
  return sign>0?[p(0,0),p(1,0),p(1,1),p(0,1)]:[p(1,0),p(0,0),p(0,1),p(1,1)];
}

export function readCornerSeats(footprint,steps,inset,settings){
  const L=footprint.layout,{W,D,low,upper}=openInsetBoundary(inset,footprint,steps).mother.parameters;
  const {cornerPitch:p,lowerSeatWidth:w}=settings;
  const cap=[4*p,4*p,upper-1.6*p-low],seat=[w,w,cap[2]],rise=.4*p;
  const b={key:'source001/corner-seats',kind:'foundationCornerSeats',label:'台基角座内侧',carrier:true,definitions:[],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const rows=[],selectors=[];
  for (const sx of [-1,1]) for(const sy of [-1,1]){
    const min=[0,0,0], inside=[sx<0?w:cap[0]-w,sy<0?w:cap[1]-w];
    const seatMin=[sx<0?0:cap[0]-w,sy<0?0:cap[1]-w,0];
    const seatMax=[seatMin[0]+w,seatMin[1]+w,seat[2]];
    const capMax=[cap[0],cap[1],cap[2]+rise];
    const upperMin=[0,0,cap[2]];
    const charts=[
      face(seatMin,seatMax,0,inside[0],-sx),face(seatMin,seatMax,1,inside[1],-sy),
      face(seatMin,seatMax,2,0,-1),face(min,cap,2,cap[2],1),
      face(upperMin,capMax,0,sx<0?cap[0]:0,sx),face(upperMin,capMax,1,sy<0?cap[1]:0,sy),
    ];
    if(sx>0 || sy>0){
      charts.push(face(seatMin,seatMax,0,inside[0],sx),face(seatMin,seatMax,1,inside[1],sy));
    }
    const mother={bounds:{min,max:capMax},regions:null,
      position(){throw new Error('Partial corner seat boundary');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
      rows:[[plinthCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
        [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
      ])]};
    const key=`corner-seat/${sx}/${sy}`,id=`source001/165/${key}`, offset=rows.length,quads=charts.length;
    b.definitions.push({id:key,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key,label:key,instances:1});
    rows.push(...mother.rows);
    b.placements.push([1,0,0,0,0,1,0,0,0,0,1,0,
      L.origin[0]+sx*W/2-(sx>0?cap[0]:0),L.origin[1]+sy*D/2-(sy>0?cap[1]:0),L.origin[2]+low,1]);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(165);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup:165,sourceComplete:false,physicalConnections:null,materialVolume:null});
    selectors.push(offset,quads);
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function foundationCornerSeatBatch(){
  const paths=['../../hall-footprint/H05/footprint.native.json','../../hall-foundation/H07/steps.native.json',
    '../../hall-foundation/H08/envelope.native.json','./returns.native.json'];
  const docs=await Promise.all(paths.map(async path=>{
    const resp=await fetch(new URL(path,import.meta.url));
    if(!resp.ok)throw new Error('台基角座依赖不可读 '+path);
    return resp.json();
  }));
  return readCornerSeats(...docs);
}
