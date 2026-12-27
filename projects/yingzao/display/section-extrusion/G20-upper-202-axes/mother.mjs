import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008;
const slope=.30194795;
const levels=[33.08020219,48.74908471,55.01663373,70.68551689];
const height=(tier,x)=>levels[tier]+slope*x;
const atHeight=(tier,z)=>(z-levels[tier])/slope;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function upperAxisMother(){
  const charts=[];
  const add=(q,sign)=>charts.push((sign>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(v=>v*unit)));
  const span=(tier,sign,x0,x1,y0=-5,y1=5)=>{
    const z=typeof tier==='number'?x=>height(tier,x):tier;
    add([[x0,y0,z(x0)],[x1,y0,z(x1)],[x1,y1,z(x1)],[x0,y1,z(x0)]],sign);
  };
  const at=(tier,z)=>atHeight(tier,z);
  const socketEnd=at(0,42),end69=at(0,69);
  for(const sign of [-1,1]){
    span(0,sign,sign===1?at(0,29.88017):-43,1);
    span(0,sign,1,11,-4,4);
    span(0,sign,11,27);
    span(0,sign,27,socketEnd,-4,4);
    span(0,sign,socketEnd,57);
    span(0,sign,67,85);
    span(0,sign,85,95,-4,3);
    span(0,sign,95,end69);
  }
  span(0,-1,at(0,53),67,-4,4);
  for(const [y0,y1] of [[-5,-4],[4,5]]){
    span(0,-1,121,137,y0,y1);
    for(const [x0,x1] of [[-11.9985,1],[11,27],[37,111],[at(1,84),142]])span(1,1,x0,x1,y0,y1);
  }
  for(const [x0,x1] of [[-69.1046,-25],[-15,1],[11,at(2,103.886756)]])span(2,-1,x0,x1);
  span(2,-1,1,9.8804,-4,4);
  span(2,1,-11.9903,9.8804,-4,4);
  span(2,1,11,142,-4,4);
  const startUpper=-51.991575,endUpper=-37.991575,crown=at(3,103.886756),edge=at(2,103.886756),
    inside=at(3,88.886756),firstMid=at(3,81.986756),beginFoot=at(3,60.986756);
  for(const [a,b,half] of [[startUpper,endUpper,3],[endUpper,1,5],[1,11,4],[11,inside,5],[inside,72,4],[72,crown,5]])
    span(3,1,a,b,-half,half);
  for(const [a,b,y0,y1] of [[startUpper,endUpper,-3,3],[beginFoot,1,-5,5],[1,11,-4,4],[11,firstMid,-5,5],
    [firstMid,at(2,73.109126),-4,4],[inside,72,-4,4],[72,crown,-4,5]])span(3,-1,a,b,y0,y1);
  const level=(x0,x1,y0,y1)=>span(()=>103.886756,1,x0,x1,y0,y1);
  level(-41.991575,52,-5,5);
  level(72,crown,-4,5);
  level(crown,edge,-5,5);
  // Side surfaces of the two straight runs. Each stepped shoulder is a
  // change in the shared lower section. Above it the sloping profile stays continuous.
  const sideSpan=(sy,x0,x1,bottom,top)=>{
    const curve=value=>typeof value==='function'?value:()=>value;
    const lo=curve(bottom),hi=curve(top),y=5*sy;
    add([[x0,y,lo(x0)],[x0,y,hi(x0)],[x1,y,hi(x1)],[x1,y,lo(x1)]],sy);
  };
  for(const sy of [-1,1]){
    const top=x=>height(1,x);
    // Stop at each joint contact. Higher socket masks are separate intervals.
    for(const [a,b,z] of [[-12,-2,40],[-2,-.5,27],[-.5,1,29],[1,11,42],[11,12.5,29],[12.5,27,27],
      [27,37,42],[37,57,27],[57,67,42],[67,85,27],[85,95,42],[95,109.5,27],[109.5,111,29]]){
      const seatB=Math.min(b,at(0,48));
      const lowerStop=Math.max(a,at(0,z));
      if(lowerStop<b)sideSpan(sy,lowerStop,b,z,x=>Math.min(48,height(0,x)));
      if(seatB>a&&Math.max(z,height(0,seatB))<=42)sideSpan(sy,a,seatB,x=>Math.max(42,height(0,x)),48);
    }
    for(const [a,b,z] of [[-12,1,48],[1,11,48],[11,27,48],[27,37,48],[37,57,48],[67,85,48],[95,111,48]]){
      const foot=x=>Math.max(z,height(0,x));
      const lo=Math.max(a,at(1,z));
      if(lo<b)sideSpan(sy,lo,b,foot,top);
    }
    // Upper run: slope rising to the horizontal crown, cut at transverse seats.
    const upperBottom=x=>height(2,x),upperTop=x=>height(3,x);
    for(const [a,b,low,high] of [[endUpper,-25,upperBottom,upperTop],[-25,-15,61,67],[-15,1,upperBottom,81.986756],
      [1,11,63,69],[11,inside,upperBottom,upperTop],[inside,72,upperBottom,88.886756],
      [72,crown,upperBottom,103.886756],[crown,edge,upperBottom,103.886756]]){
      sideSpan(sy,a,b,low,high);
    }
  }
  return charts;
}

export function readUpper202Axis(prior,indices){
  const stock=upperAxisMother(),charts=indices.map(i=>stock[i]),positions=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...positions.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...positions.map(p=>p[i])))};
  const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper longitudinal axis boundaries');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const quads=charts.length,kind='upper202LongitudinalAxes',key='source001/upper-202-axes';
  const b={key,kind,label:'上段共用斜贯材与横向座口',carrier:true,definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  for(const [i,{sourceGroup,sourcePrototype}] of prior.instanceRecords.entries()){
    if(sourcePrototype!==202)continue;
    const id='source001/'+sourceGroup+'/upper-202-axes';
    b.placements.push(prior.placements[i]);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(sourceGroup);
    b.instanceBounds.push(bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
  }
  b.uiEntries.push({first:0,key,label:b.label,instances:b.placements.length});
  b.selectors=new Float32Array(b.placements.length*2);
  for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}

export async function upper202AxisBatch(){
  const response=await fetch(new URL('./AXIS_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 longitudinal source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-axis-support/1')throw new Error('Unexpected upper axis verification');
  return readUpper202Axis(await bandWingBatch(),chartIndices);
}
