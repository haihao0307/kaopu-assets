import {intermediateCarrierType} from '../G01-middle/mother.mjs';

const layouts={
  202:{crosses:[27,57,85],feet:[32,90],crown:[24,98],runs:[[38.5,57],[67,83.5]],centerCross:true,cap:[14,108]},
  222:{crosses:[27,57,85],feet:[32,90],crown:[24,98],runs:[[38.5,57],[67,83.5]],centerCross:true,cap:[14,108]},
  223:{crosses:[25,135],feet:[30,140],crown:[22,148],runs:[[36.5,133.5]],cap:[14,156]},
  231:{crosses:[20,178],feet:[25,183],runs:[[31,175]],firstInset:2},
};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const unit=.3937008;

function bandCrossingMother(p) {
  const charts=[];
  const plane=(axis,sign,at,u0,u1,v0,v1)=>{
    const u=(axis+1)%3,v=(axis+2)%3;
    const q=(a,b)=>{const x=[0,0,0];x[axis]=at;x[u]=a;x[v]=b;return x.map(a=>a*unit);};
    const p=[q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1)];
    charts.push(sign>0?p:[p[1],p[0],p[3],p[2]]);
  };
  const horizontal=(z,sign,x0,x1,y0,y1)=>plane(2,sign,z,x0,x1,y0,y1);
  const side=(y,sign,x0,x1,z0,z1)=>plane(1,sign,y,z0,z1,x0,x1);
  for(const [j,start] of p.crosses.entries()){
    const stop=start+10,inwardStop=stop-(j===0?(p.firstInset??0):0);
    horizontal(11,1,start,stop,-4,4);
    horizontal(11,-1,start,inwardStop,-4,4);
    for(const sign of [-1,1]){
      side(sign*4,sign,start,inwardStop,11,21);
      side(sign*4,-sign,start,stop,11,21);
      if(p.centerCross&&j===1){
        side(sign*4,sign,60,64,21,27);
        side(sign*4,-sign,60,64,21,27);
      }
    }
  }
  for(const center of p.feet)horizontal(0,-1,center-6,center+6,-7,7);
  if(p.crown){
    let from=p.crown[0];
    for(const [lo,hi] of p.runs){
      horizontal(27,1,from,lo,-5,5);
      from=hi;
    }
    horizontal(27,1,from,p.crown[1],-5,5);
    horizontal(27,1,p.cap[0],p.crown[0],-4,4);
    horizontal(27,1,p.crown[1],p.cap[1],-4,4);
    if(p.centerCross){
      for(const [a,b] of [[-34,-5],[5,34]])horizontal(27,1,60,64,a,b);
    }
  }
  const min=[0,1,2].map(i=>Math.min(...charts.flat().map(p=>p[i])));
  const max=[0,1,2].map(i=>Math.max(...charts.flat().map(p=>p[i])));
  return {bounds:{min,max},regions:null,
    position(){throw new Error('Partial crossing boundaries');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}

const originFrame=(m,start)=>m.map((x,i)=>i<12||i>14?x:
    x+unit*(-start*m[i-12]+5*m[i-8]-6*m[i-4]));
export function readBandsCrossingBatch(doc) {
  if (doc.schema!=='kaopu.001-axial-band-core/1')throw new Error('Invalid axial run provenance');
  const b={key:'source001/band-crossings',kind:'bandCrossings',label:'横梁交接及座口下缘',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],
    surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const selectors=[],rows=[],defs=new Map();
  for(const [prototype,layout] of Object.entries(layouts)){
    const p=Number(prototype),g=doc.groups.find(group=>group.prototype===p);
    const definitionKey=p===222?202:p;
    if(!defs.has(definitionKey)){
      const m=bandCrossingMother(layout),d={id:`band-crossings/${definitionKey}`,offset:rows.length,
        rows:m.rows,mother:m,bounds:m.bounds,quads:m.domains().length,regions:null};
      defs.set(definitionKey,d);
      rows.push(...m.rows);
      b.definitions.push(d);
    }
    const d=defs.get(definitionKey);
    b.uiEntries.push({first:b.placements.length,key:`${d.id}/${p}`,label:`来源同形族 ${p}`,instances:g.instances.length});
    for(const r of g.instances){
      const id=`source001/${r.sourceGroup}/band-crossings`;
      b.placements.push(originFrame(r.transform,layout.runs[0][0]));
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(r.sourceGroup);
      b.instanceBounds.push(d.bounds);
      b.surfaceQuads.push(d.quads);
      b.instanceRecords.push({id,sourceGroup:r.sourceGroup,sourcePrototype:p,sourceComplete:false,
        physicalConnections:null,materialVolume:null});
      selectors.push(d.offset,d.quads);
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

export async function bandCrossingBatch(){
  const response=await fetch(new URL('../F01-bands/band-core.native.json',import.meta.url));
  if(!response.ok)throw new Error('既有横梁原生位置不可读');
  return readBandsCrossingBatch(await response.json());
}
