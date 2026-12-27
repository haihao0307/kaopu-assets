import {openRepeatedSteps} from '../../hall-foundation/H07/mother.mjs';
import {openInsetBoundary} from '../../hall-foundation/H08/mother.mjs';
import {plinthCarrierType} from '../G01-feet/plinth.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const face=(shape,axis,at,direction)=>{
  const u=(axis+1)%3,v=(axis+2)%3;
  const p=(a,b)=>{const q=[0,0,0];q[axis]=at;q[u]=a*shape[u];q[v]=b*shape[v];return q;};
  return direction===1?[p(0,0),p(1,0),p(1,1),p(0,1)]:[p(1,0),p(0,0),p(0,1),p(1,1)];
};

function restrictedBoundary(chartList,size) {
  return {
    bounds:{min:[0,0,0],max:size},regions:null,
    position(){throw new Error('Partial foundation source boundary');},
    domains:()=>chartList.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[plinthCarrierType,0,0,0],...chartList.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

const translate=point=>[1,0,0,0,0,1,0,0,0,0,1,0,...point,1];
const documents=[
  '../../hall-footprint/H05/footprint.native.json',
  '../../hall-foundation/H07/steps.native.json',
  '../../hall-foundation/H08/envelope.native.json',
  './returns.native.json',
];

export function readFoundationReturns(footprint,steps,inset,settings) {
  if(settings.schema!=='kaopu.001-foundation-inward-returns/1' || !Number.isFinite(settings.cornerPitch)) {
    throw new Error('台基回贴面形参有误');
  }
  const stepsState=openRepeatedSteps(steps,footprint);
  const {width,going,rise}=stepsState.mother.parameters;
  const rectangle=[[-width/2,going/2,-rise/2],[width/2,going/2,-rise/2],
    [width/2,going/2,rise/2],[-width/2,going/2,rise/2]];
  const stair=restrictedBoundary([rectangle],[width/2,going/2,rise/2]);
  stair.bounds.min=[-width/2,going/2,-rise/2];
  const groups=[{key:'stair',mother:stair,placements:stepsState.children.filter(p=>p.step<steps.parameters.count-1).map(p=>({
    key:p.flight+'/'+p.step,transform:p.transform,adjacentSourceBoundary:p.id
  }))}];

  const {W,D,upper}=openInsetBoundary(inset,footprint,steps).mother.parameters;
  const {origin}=footprint.layout,{cornerPitch:p}=settings;
  for (const sx of [-1,1]) for (const sy of [-1,1]) for (const axis of [0,1]){
    const dim=(axis===0?[24,4,1.2]:[4,24,1.2]).map(v=>v*p);
    const signs=[sx,sy],other=1-axis;
    const chartList=[
      face(dim,axis,signs[axis]<0?dim[axis]:0,signs[axis]),
      face(dim,other,signs[other]<0?dim[other]:0,signs[other]),
      face(dim,2,0,1),
    ];
    const min=[
      origin[0]+sx*(W/2-(axis===0?4*p:0))-(sx>0?dim[0]:0),
      origin[1]+sy*(D/2-(axis===1?4*p:0))-(sy>0?dim[1]:0),
      origin[2]+upper-dim[2],
    ];
    groups.push({key:`course/${sx}/${sy}/${axis}`,mother:restrictedBoundary(chartList,dim),
      placements:[{key:'course-end-and-inner-edge',transform:translate(min),adjacentSourceBoundary:null}]});
  }
  const b={key:'source001/foundation-returns',kind:'foundationReturns',label:'台阶回贴面与台基转角内缘',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],
    surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const selectors=[],rows=[];
  for(const {key,mother,placements} of groups) {
    const quads=mother.domains().length,offset=rows.length;
    b.definitions.push({id:key,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key,label:key,instances:placements.length});
    rows.push(...mother.rows);
    for(const {key:childKey,transform,adjacentSourceBoundary} of placements){
      const id=`source001/165/returns/${key}/${childKey}`;
      b.placements.push(transform);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(165);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup:165,sourceComplete:false,physicalConnections:null,
        materialVolume:null,adjacentSourceBoundary});
      selectors.push(offset,quads);
    }
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function foundationReturnsBatch() {
  const data=await Promise.all(documents.map(async path=>{
    const resp=await fetch(new URL(path,import.meta.url));
    if(!resp.ok)throw new Error('台基回贴面依赖不可读 '+path);
    return resp.json();
  }));
  return readFoundationReturns(...data);
}
