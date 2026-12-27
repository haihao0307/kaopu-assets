import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {readSeatBatches} from '../G05-seats/mother.mjs';

const unit=.7874;
const bottom=[[1,4.5],[1.75,2.25],[3.25,.75],[5.5,0],[16.5,0],[19.7,.45],[22.1,1.35],[23.7,2.7],[24.5,4.5]];
const top=[[1,7.5],[12.5,7.5],[12.701,6.75],[13.25,6.20095],[14,6],[18,6],[18.75,6.20095],[19.299,6.75],[19.5,7.5],[24.5,7.5]];
const interpolate=(p,x)=>{
  for(let i=1;i<p.length;i++)if(x<=p[i][0]){
    const [a,b]=p[i-1],[c,d]=p[i];
    return b+(d-b)*(x-a)/(c-a);
  }
  return p.at(-1)[1];
};
export function lowerSeat200(){
  const quads=[];
  const add=(a,b,c,d)=>quads.push([a,b,c,d].map(p=>p.map(x=>x*unit)));
  const stations=[...new Set([...bottom,...top].map(p=>p[0]))].sort((a,b)=>a-b);
  for(const [x0,x1,notch] of [[6,6.5,true],[6.5,10.5,false],[10.5,11,true]]){
    for(let i=1;i<stations.length;i++){
      const y0=stations[i-1], y1=stations[i], a=interpolate(bottom,y0),b=interpolate(bottom,y1);
      const u=notch?interpolate(top,y0):7.5,v=notch?interpolate(top,y1):7.5;
      add([x1,y0,a],[x0,y0,a],[x1,y1,b],[x0,y1,b]);
      add([x0,y0,u],[x1,y0,u],[x0,y1,v],[x1,y1,v]);
      for(const [x,flip] of [[x0,false],[x1,true]]){
        const outer=x===6||x===11;
        if(!outer&&!notch)continue;
        const za=outer?a:u,zb=outer?b:v,ha=outer?u:7.5,hb=outer?v:7.5;
        if(ha===za&&hb===zb)continue;
        const points=[[x,y1,zb],[x,y0,za],[x,y1,hb],[x,y0,ha]];
        if(outer===flip)add(points[1],points[0],points[3],points[2]);else add(...points);
      }
    }
    add([x0,1,4.5],[x1,1,4.5],[x0,1,7.5],[x1,1,7.5]);
    add([x1,24.5,4.5],[x0,24.5,4.5],[x1,24.5,7.5],[x0,24.5,7.5]);
  }
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  const lerp=(a,b,t)=>a+(b-a)*t;
  return {quads,rows,bounds:{min:[6*unit,unit,0],max:[11*unit,24.5*unit,7.5*unit]},
    regions:null,position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

export async function seat200UpperBatches(){
  const response=await fetch(new URL('./upper-seat.native.json',import.meta.url));
  if(!response.ok)throw new Error('200 族上座读取失败');
  const batches=readSeatBatches(await response.json());
  for(const b of batches)for(const row of b.instanceRecords)row.sourceComplete=false;
  return batches;
}

export async function seat200Batches(){
  const batches=await seat200UpperBatches();
  const base=lowerSeat200(),rise=7.5*unit;
  for(const b of batches){
    const def=b.definitions[0];
    const upper=def.mother;
    const lower=base.domains().map(d=>({position:(u,v)=>{
      const [x,y,z]=d.position(u,v);return [x,y,z-rise];
    }}));
    const rows=upper.rows.concat(base.quads.flatMap(q=>{
      const [a,b,c,d]=q.map(([x,y,z])=>[x,y,z-rise]);
      return [[...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c]];
    }));
    const bounds={min:[0,0,-rise],max:[upper.bounds.max[0],base.bounds.max[1],upper.bounds.max[2]]};
    const quads=upper.quads.length+base.quads.length;
    const mother={bounds,regions:null,position:upper.position,domains:()=>upper.domains().concat(lower)};
    Object.assign(def,{rows,quads,mother,bounds});
    b.kind='seat200Support';
    b.label='檐架收分座与双退口承件';
    b.carrierRows.set(rows.flat());
    b.usedDefinitionRows=rows.length;
    b.definitionVariableBytes=rows.length*16;
    b.vertexCapacity=quads*6;
    for(let i=0;i<b.placements.length;i++){
      b.selectors.set([0,quads],i*2);
      b.instanceBounds[i]=bounds;
      b.surfaceQuads[i]=quads;
      b.instanceRecords[i].sourceComplete=true;
    }
  }
  return batches;
}
