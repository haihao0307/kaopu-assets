import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const unit=.3937008;

function centerBoundary(){
  const rows=[];
  const push=(x,sy,sx,a,b,lower,upper)=>{
    const quad=[[x,sy*a[0],lower(a)],[x,sy*b[0],lower(b)],
                [x,sy*b[0],upper(b)],[x,sy*a[0],upper(a)]];
    rows.push((sy*sx>0?quad:[quad[1],quad[0],quad[3],quad[2]]).map(q=>q.map(i=>i*unit)));
  };
  const upperC=-5.24815843,cy=20.87589569,r=5.24962382;
  const a0=Math.atan2(21-cy,-upperC),a1=Math.atan2(25-cy,-2-upperC);
  const crown=[[36,21],...[1,2].map(i=>{
    const a=a0+(a1-a0)*i/3;
    return [36+upperC+r*Math.cos(a),cy+r*Math.sin(a)];
  }),[34,25]];
  const lowArc=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),21-3*Math.cos(a)];
  });
  const lining=[...lowArc.slice().reverse().map(([x,z])=>[8-x,z]),...lowArc.map(([x,z])=>[33+x,z])];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const outer=62+sx*2,inner=62+sx*4;
    push(outer,sy,sx,[4,27],[34,27],()=>21,e=>e[1]);
    for(let i=0;i+1<crown.length;i++)push(outer,sy,sx,crown[i+1],crown[i],()=>21,e=>e[1]);
    for(let i=0;i+1<lining.length;i++)push(inner,sy,sx,lining[i],lining[i+1],e=>e[1],()=>21);
  }
  const horizontal=(z,x0,x1,side,near0,near1,far0,far1)=>{
    const q=[[x0,side*near0,z],[x1,side*near1,z],[x1,side*far1,z],[x0,side*far0,z]];
    rows.push((side>0?q:[q[1],q[0],q[3],q[2]]).map(q=>q.map(x=>x*unit)));
  };
  for(const ySide of [-1,1]){
    for(const [a,b] of [[0,12],[110,122]])horizontal(21,a,b,ySide,0,0,5,5);
    for(const center of [32,90]){
      for(const xSide of [-1,1]){
        const a=center+(xSide<0?-5:0),b=center+(xSide<0?0:5);
        const ta=xSide<0?21:19.5,tb=xSide<0?19.5:21;
        horizontal(21,a,b,ySide,ta,tb,31,31);
        horizontal(21,a,b,ySide,4,4,26-ta,26-tb);
      }
    }
    for(const [a,b,near,far] of [[57,67,4,5],[58,66,5,36],[57,67,36,46]]){
      horizontal(21,a,b,ySide,near,near,far,far);
    }
    for(const [a,b,near,far] of [[57,58,8,33],[66,67,8,33],[15,23,4,5],[99,107,4,5]]){
      horizontal(18,a,b,ySide,near,near,far,far);
    }
  }
  return {bounds:{min:[0,-46*unit,18*unit],max:[122*unit,46*unit,27*unit]},regions:null,
    position(){throw new Error('Partial central transverse band');},
    domains:()=>rows.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...rows.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}

export async function bandCenterReturnBatch(prior){
  prior??=await bandCrossingBatch();
  const mother=centerBoundary(),id='band-centered-shoulder/202-222',quads=mother.domains().length;
  const b={key:'source001/band-shoulder',kind:'bandShoulderReturns',label:'横条中央短横冠和反贴',carrier:true,
    definitions:[{id,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  for(const [i,r] of prior.instanceRecords.entries()){
    const {sourcePrototype,sourceGroup}=r;
    if(![202,222].includes(sourcePrototype))continue;
    const id=`source001/${sourceGroup}/center-return`;
    b.placements.push(prior.placements[i]);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(sourceGroup);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
  }
  b.uiEntries.push({first:0,key:id,label:b.label,instances:b.placements.length});
  b.selectors=new Float32Array(b.placements.length*2);
  for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(mother.rows.flat());
  b.usedDefinitionRows=mother.rows.length;
  b.definitionVariableBytes=mother.rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}

