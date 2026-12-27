import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {lowerBandReuseBatches} from '../G14-lower-reuse/mother.mjs';

const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const stations=[0,.1,.3,.6,1];
const z=[15,11.4,8.7,6.9,6];

function commonUnderside(){
  const charts=[];
  const add=(q,sign)=>charts.push((sign>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(v=>v*unit)));
  const horizontal=(y,sign,x0,x1,a,b)=>add([[x0,a,y],[x1,a,y],[x1,b,y],[x0,b,y]],sign);
  const yFace=(y,sign,x0,x1,z0,z1)=>add([[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],sign);
  const xFace=(x,sign,y0,y1,z0,z1)=>add([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],sign);

  for(const start of [27,57,85]){
    const main=start===57,half=main?46:31,run=main?12:16;
    for(const side of [-1,1]){
      for(let i=0;i<stations.length-1;i++){
        const a=side*(half-run*stations[i]),b=side*(half-run*stations[i+1]);
        add([[start,a,z[i]],[start+10,a,z[i]],[start+10,b,z[i+1]],[start,b,z[i+1]]],side);
      }
      yFace(side*half,side,start,start+10,15,21);
    }
  }
  for(const orientation of [-1,1]){
    const xOuter=orientation<0?0:122;
    for(let i=0;i<stations.length-1;i++){
      const a=xOuter-orientation*16*stations[i],b=xOuter-orientation*16*stations[i+1];
      add([[a,-5,z[i]],[b,-5,z[i+1]],[b,5,z[i+1]],[a,5,z[i]]],orientation);
    }
    xFace(xOuter,orientation,-5,5,15,21);
  }
  for(const c of [32,90])for(const side of [-1,1]){
    const slot=c+5*side,end=c+8*side;
    xFace(slot,-side,-9,9,6,10);
    xFace(slot,-side,-5,5,10,11);
    for(const [a,b] of [[-5,-4],[4,5]])xFace(slot,-side,a,b,11,21);
    xFace(end,side,-5,5,4,6);
    for(const [a,b] of [[-9,-5],[5,9]])xFace(end,side,a,b,4,10);
    yFace(9*side,side,c-5,c+5,4,6);
    for(const [a,b] of [[c-8,c-5],[c+5,c+8]])yFace(9*side,side,a,b,4,10);
    const a=Math.min(slot,end),b=Math.max(slot,end);
    for(const [lo,hi] of [[-9,-5],[5,9]])horizontal(10,1,a,b,lo,hi);
    horizontal(8,1,Math.min(slot,slot+1.5*side),Math.max(slot,slot+1.5*side),-5,5);
  }
  for(const [at,sign] of [[24,-1],[98,1]]){
    for(const [a,b] of [[-5,-4],[4,5]])xFace(at,sign,a,b,25,27);
  }
  return {
    bounds:{min:[0,-46*unit,4*unit],max:[122*unit,46*unit,27*unit]},regions:null,
    position(){throw new Error('Verified underside boundary scope only');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readUndersideBatch(sources){
  const mother=commonUnderside(),id='band-common-underside',quads=mother.domains().length;
  const b={key:'source001/band-underside',kind:'bandUnderside',label:'共用下部横翼及座口承底',carrier:true,
    definitions:[{id,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  for(const source of sources){
    for(const [i,r] of source.instanceRecords.entries()){
      const {sourcePrototype,sourceGroup}=r;
      if(![157,158,202,222].includes(sourcePrototype))continue;
      const id=`source001/${sourceGroup}/band-underside`;
      b.placements.push(source.placements[i]);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,
        physicalConnections:null,materialVolume:null});
    }
  }
  if(b.placements.length!==92||new Set(b.parentSourceGroups).size!==92)throw Error('Invalid transitive alignment scope');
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

export async function bandUndersideBatch(){
  const [canonical,reuse]=await Promise.all([bandCrossingBatch(),lowerBandReuseBatches()]);
  return readUndersideBatch([canonical,reuse.find(b=>b.key==='lower-reuse/bandCrossings/0')]);
}
