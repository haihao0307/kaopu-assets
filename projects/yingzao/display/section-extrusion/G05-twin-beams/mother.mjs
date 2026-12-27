import {TabbedLongBeam,longBeamCarrierType} from '../F01-long/mother.mjs';

const uv=[[0,0],[1,0],[1,1],[0,1]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function twinHalf(parameters, half) {
  const full=TabbedLongBeam(parameters), cut=parameters.length/2;
  const charts=[];
  for(const domain of full.domains()) {
    const q=uv.map(pair=>domain.position(...pair));
    const inside=q.map(([x])=>half===0?x<=cut:x>=cut);
    if(inside.every(Boolean)) charts.push(q);
    else if(inside.some(Boolean)) {
      if(inside[0]!==inside[3]||inside[1]!==inside[2]||inside[0]===inside[1]) throw new Error('Unexpected tabbed beam cut');
      for(const [a,b] of [[0,1],[3,2]]) {
        const u=(cut-q[a][0])/(q[b][0]-q[a][0]);
        q[inside[a]?b:a]=mix(q[a],q[b],u);
      }
      charts.push(q);
    }
  }
  const {width:w,height:h,returns:[a,b]}=parameters;
  const stations=[[.05*w,0,.95*w,0],[0,a.low,w,b.low],[0,a.high,w,b.high],[.05*w,h,.95*w,h]];
  for (let i=1;i<stations.length;i++) {
    const [yl,zl,yr,zr]=stations[i-1],[yL,zL,yR,zR]=stations[i];
    const cap=[[cut,yl,zl],[cut,yr,zr],[cut,yR,zR],[cut,yL,zL]];
    charts.push(half===0?cap:cap.reverse());
  }
  const rows=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const bounds={min:[half===0?0:cut,0,0],max:[half===0?cut:parameters.length,w,h]};
  return {rows,bounds,regions:null,domains:()=>charts.map(([a,b,c,d])=>({
    position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v),
  }))};
}

export function readTwins(doc) {
  if(doc.schema!=='kaopu.001-twin-tabbed/1'||doc.definitions.length!==4) {
    throw new Error('Invalid paired tabbed beam datagram');
  }
  return doc.definitions.flatMap(({sourcePrototype,parameters,instances})=>[0,1].map(half=>{
    const mother=twinHalf(parameters,half),{rows,bounds}=mother;
    const quads=mother.domains().length,id=`source001/twin-tabbed/${sourcePrototype}/${half}`;
    const carrierRows=new Float32Array(4096), selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const sourceGroups=instances.map(x=>x.sourceGroup);
    for(let i=0;i<instances.length;i++) selectors.set([0,quads],2*i);
    return {key:id,kind:'twinTabbed',label:'双收头镜合梁',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:instances.map(x=>x.transform),sourceGroups,parentSourceGroups:sourceGroups,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
      uiEntries:[{first:0,key:id,label:`来源同形族 ${sourcePrototype} · ${half+1}`,instances:instances.length}],
      instanceRecords:sourceGroups.map(sourceGroup=>({id:`source001/${sourceGroup}/half/${half}`,sourceGroup,sourcePrototype,
        sourceComplete:true,physicalConnections:null,materialVolume:null})),
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  }));
}
export async function twinDocument() {
  const response=await fetch(new URL('./twins.native.json',import.meta.url));
  if(!response.ok) throw new Error('双收头镜合梁参数读取失败');
  return response.json();
}
export async function twinBatches() {return readTwins(await twinDocument());}
