import {openInsetBoundary} from '../../hall-foundation/H08/mother.mjs';
import {plinthCarrierType} from '../G01-feet/plinth.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rect=(x0,x1,y0,y1,z0,z1)=>[[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]];
const upright=(x0,x1,y,z0,z1)=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]];

function flightCheeks(w,width,low,upper,rise,pitch){
  const charts=[];
  const yLow=-2*(upper-low), yRim=-2*(upper-rise-low);
  for(const sign of [-1,1]){
    const outer=sign*w/2, inner=sign*width/2, band=outer-sign*.4*rise;
    charts.push(
      [rect(outer,inner,yLow,yRim,low,low),[0,0,-1]],
      [rect(band,inner,yRim,0,low,low),[0,0,-1]],
      [upright(outer,inner,0,upper-rise,upper),[0,1,0]],
      [upright(band,inner,0,low,upper-rise),[0,1,0]],
      [rect(outer,band,yRim,0,low,upper-rise),[0,1,-2]],
    );
    const levels=[1,1.9,2.7];
    for(const [i,inset] of levels.entries()){
      const x0=band-sign*i*.4*rise,x1=x0-sign*.4*rise;
      const height=inset*pitch, zBottom=low+height,
        zTop=upper-rise-(.5+Math.sqrt(5)/2)*height;
      const yEnd=-height,yStart=yEnd-2*(zTop-zBottom);
      charts.push(
        [rect(x0,x1,yStart,yEnd,zBottom,zTop),[0,1,-2]],
        [rect(x0,x1,yStart,yEnd,zBottom,zBottom),[0,0,1]],
        [upright(x0,x1,yEnd,zBottom,zTop),[0,-1,0]],
      );
      const A=[x1,yStart,zBottom],B=[x1,yEnd,zBottom],C=[x1,yEnd,zTop];
      if(i===levels.length-1){
        charts.push([[A,B,C,C],[sign,0,0]]);
      }else{
        const next=levels[i+1]*pitch, lowNext=low+next,
          topNext=upper-rise-(.5+Math.sqrt(5)/2)*next;
        const a=[x1,-next-2*(topNext-lowNext),lowNext],b=[x1,-next,lowNext],c=[x1,-next,topNext];
        charts.push([[A,B,b,a],[sign,0,0]],
                    [[B,C,c,b],[sign,0,0]],[[C,A,a,c],[sign,0,0]]);
      }
    }
  }
  return charts.map(([quad,normal])=>{
    const [a,b,c,d]=quad;
    return dot(cross(sub(b,a),sub(c,a)),normal)>0?quad:[b,a,d,c];
  });
}

export function readFlightCheekReturns(footprint,steps,inset,settings){
  const L=footprint.layout;
  const {w,D,spacing,back,low,upper}=openInsetBoundary(inset,footprint,steps).mother.parameters;
  const {width,rise}=steps.parameters;
  const charts=flightCheeks(w,width,low,upper,rise,settings.cornerPitch),quads=charts.length;
  const mother={
    bounds:{min:[-w/2,-2*(upper-low),low],max:[w/2,0,upper]},regions:null,
    position(){throw new Error('Partial flight cheeks');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[plinthCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
  const b={key:'source001/flight-cheek-returns',kind:'foundationCheekReturns',label:'台阶斜边内侧与承底',carrier:true,
    definitions:[{id:'flight-cheek-returns',offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:'flight-cheek-returns',label:'台阶斜边内侧与承底',instances:4}],instanceRecords:[]};
  const selectors=[];
  const flights=[...[-1,0,1].map(i=>[i*spacing,-D/2,1]),[back,D/2,-1]];
  for(const [i,[x,y,sign]] of flights.entries()){
    const id=`source001/165/cheek-return/${i}`;
    b.placements.push([sign,0,0,0,0,sign,0,0,0,0,1,0,L.origin[0]+x,L.origin[1]+y,L.origin[2],1]);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(165);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup:165,sourceComplete:false,physicalConnections:null,materialVolume:null});
    selectors.push(0,quads);
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(mother.rows.flat());
  b.usedDefinitionRows=mother.rows.length;
  b.definitionVariableBytes=mother.rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}

export async function foundationCheekReturnBatch(){
  const paths=[
    '../../hall-footprint/H05/footprint.native.json','../../hall-foundation/H07/steps.native.json',
    '../../hall-foundation/H08/envelope.native.json','./returns.native.json',
  ];
  const docs=await Promise.all(paths.map(async path=>{
    const resp=await fetch(new URL(path,import.meta.url));
    if(!resp.ok)throw new Error('台阶斜边依赖不可读 '+path);
    return resp.json();
  }));
  return readFlightCheekReturns(...docs);
}
