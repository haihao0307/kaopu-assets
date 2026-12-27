import {longBeamCarrierType} from '../F01-long/mother.mjs';

const u = .35791;
const mix = (a,b,t) => a+(b-a)*t;
const sub = (a,b) => a.map((x,i)=>x-b[i]);
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);

export function shaped25Charts({unit=u,tail=102.47861,length=143.68108}={}) {
  const quads = [];
  function add(a,b,c,d,normal) {
    const signedArea = dot(cross(sub(b,a),sub(c,a)),normal)
      + dot(cross(sub(d,b),sub(c,b)),normal);
    if (Math.abs(signedArea)<1e-9) return;
    quads.push((signedArea<0?[b,a,d,c]:[a,b,c,d]).map(p=>p.map(x=>unit*x)));
  }

  const width = 10, top = 15, knee = 38.45118;
  const arcCenter = [-2.07088089,33.58692965], radius = 31.65474;
  const sideNose = Array.from({length:6},(_,i) => {
    const angle = (3.75101892+i*10.058411)*Math.PI/180;
    return [arcCenter[0]+radius*Math.sin(angle),arcCenter[1]-radius*Math.cos(angle)];
  });
  sideNose[0] = [0,2];
  sideNose[5][1] = top;
  const centerNose = [[0,2.95951],[5.25768,3.77159],[10.35235,5.50977],
    [15.06514,8.11105],[19.25117,11.49545],[22.29613,top]];
  const section = f => sideNose.map((a,i)=>a.map((x,k)=>mix(x,centerNose[i][k],f)));
  const stations = [[0,0],[1.94935,.6639],[3.97457,1],
    [width-3.97457,1],[width-1.94935,.6639],[width,0]];
  const slotStart = sideNose.at(-1)[0];
  const notch = [[slotStart,top],[34.8283,10.89492],[35.62532,12.26033],
    [36.7043,13.28176],[38.07598,13.96937],[knee,top]];
  const flat = (a,b,y0,y1,z,n=1) => add([a,y0,z],[b,y0,z],[a,y1,z],[b,y1,z],[0,0,n]);
  const at = ([x,z],y) => [x,y,z];

  for (let i=1;i<stations.length;i++) {
    const [y0,f0] = stations[i-1], [y1,f1] = stations[i];
    const p = section(f0), q = section(f1);
    for (let j=1;j<p.length;j++)
      add(at(p[j-1],y0),at(p[j],y0),at(q[j-1],y1),at(q[j],y1),[-1,0,1]);
    add([0,y0,0],[0,y1,0],at(p[0],y0),at(q[0],y1),[-1,0,0]);
    add(at(p.at(-1),y0),[slotStart,y0,top],at(q.at(-1),y1),[slotStart,y1,top],[0,0,1]);
  }

  flat(0,length,0,width,0,-1);
  flat(slotStart,knee,2,8,top);
  flat(knee,tail,0,width,top);
  add([tail,0,top],[length,0,0],[tail,width,top],[length,width,0],[0,0,1]);
  for (const [a,b,i0,i1] of [[0,2,1,6],[2,8,2,5],[8,width,1,6]]) {
    for (let i=i0;i<i1;i++)
      add(at(notch[i-1],a),at(notch[i],a),at(notch[i-1],b),at(notch[i],b),[0,0,1]);
  }
  for (const [y,n] of [[2,-1],[8,1]]) {
    for (let i=1;i<notch.length;i++) {
      const p = notch[i-1], q = notch[i];
      add(at(p,y),at(q,y),[p[0],y,top],[q[0],y,top],[0,n,0]);
    }
  }
  const outline = [...sideNose,...notch.slice(1),[tail,top],[length,0]];
  for (const [y,n] of [[0,-1],[width,1]]) {
    for (let i=1;i<outline.length;i++) {
      const a = outline[i-1], b = outline[i];
      add([a[0],y,0],[b[0],y,0],at(a,y),at(b,y),[0,n,0]);
    }
  }
  return quads;
}

export async function shaped25Batches() {
  const response = await fetch(new URL('./shaped25.native.json',import.meta.url));
  if (!response.ok) throw new Error('大殿斜趾承件读取失败');
  const doc = await response.json();
  if (doc.schema!=='kaopu.001.shaped25/1') throw new Error('Invalid shaped seat document');
  const charts = shaped25Charts();
  const id = 'source001/shaped25/25', label = '斜趾与两侧浅槽长件';
  const rows = [[longBeamCarrierType,charts.length,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  const extrema = axis=>charts.flat().map(p=>p[axis]);
  const bounds = {min:[0,1,2].map(i=>Math.min(...extrema(i))),max:[0,1,2].map(i=>Math.max(...extrema(i)))};
  const quads = charts.length;
  const mother = {quads:charts, rows, bounds, regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>charts.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>mix(mix(x,b[i],s),mix(c[i],d[i],s),t))})),
  };
  const batch = {key:id,kind:'shaped25',label,carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label,instances:doc.instances.length}],instanceRecords:[],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
    carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for (const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()) {
    if (!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance)) throw new Error('Shaped seat outside source tolerance');
    batch.placements.push(transform);
    batch.sourceGroups.push(sourceGroup);
    batch.parentSourceGroups.push(sourceGroup);
    batch.instanceBounds.push(bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:25,
      sourceComplete:true,physicalConnections:null,materialVolume:null});
    batch.selectors.set([0,quads],i*2);
  }
  return [batch];
}

