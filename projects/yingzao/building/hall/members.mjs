// Only observation / assembly metadata. The sealed carrier functions still own geometry.
import {roofRows} from './rafter-rows.mjs';
const n=10488;
const axisOrder={axial:2, upperAxial:2, crownedRoofPost:2, affineAxial:2, obliqueAxial:2,
  diagonalRoof:2, miter:1, twinSweep60:1, diagonalArray219:1, openOblique40:1, contraction:0,
  groove:0, block:0, crossSlot:0, lowerShoulder:0};
// A source group may also contain complete short branches at right angles
// to its rail. Each has its own local axis and wood identity, including the
// 53 members filed inside the closing-edge source records.
const branches=new Set(['eaveBranchReuse','coupledEaveBranch']);
const split=new Set(['miter','diagonalArray219','twinSweep60',...branches]);
function unit(vec) {
  const d=Math.hypot(...vec);
  if (!(d>1e-10)) throw Error('木作轴无长度');
  return vec.map(x=>x/d);
}
function frameOf(b,i) {
  const m=b.placements[i].elements, bb=b.instanceBounds?.[i]||b.bounds;
  const columns=[m.slice(0,3),m.slice(4,7),m.slice(8,11)];
  const length=columns.map((c,k)=>Math.hypot(...c)*(bb.max[k]-bb.min[k]));
  const origin=m.slice(12,15);
  for(let j=0;j<3;j++) for(let k=0;k<3;k++) origin[j]+=columns[k][j]*(bb.min[k]+bb.max[k])/2;
  let a=axisOrder[b.kind];
  if (a===undefined && b.woodAxes) a=b.woodAxes.slice(3,6).findIndex(c=>Math.abs(c)>.999);
  const named=Number.isInteger(a) && a>=0;
  if(!named) a=length.indexOf(Math.max(...length));
  const rank=(b.woodAxes?100:0)+(named?30:0)+Math.min(25,length[a]/Math.max(.0001,...length.filter((_,k)=>k!==a)));
  let axis=unit(columns[a]);
  // TaperedRoofBand stores its pitch in the run from upper station 9
  // to the common heel 8, not in the plane of the placement matrix.
  const inclined=b.kind==='roofBand'||branches.has(b.kind);
  if(inclined){
    const rows=b.carrierRows,base=4*Math.floor(b.selectors[2*i]);
    if(rows[base]!==42)throw Error('檐前短挑母函数改变');
    const dx=rows[base+36]-rows[base+40], dz=rows[base+38]-rows[base+42];
    axis=unit(columns[0].map((x,k)=>x*dx+columns[2][k]*dz));
  }
  return {axis,origin,rank,inclined,scale:b.woodBaseScale?b.woodBaseScale*Math.hypot(...columns[a]):null};
}
export async function readData() {
  const read=async f=>{
    const r=await fetch(new URL(f,import.meta.url));
    if(!r.ok) throw Error('无法读取 001 构架身份 '+f);
    return await r.json();
  };
  const [seq,check,aux,graph,gaps,ownership,observed,route,eaves,course,stacks,structure,edge]=await Promise.all([read('../sequence/sequence.json'),read('./display-map.json'),read('./directions.json'),
    read('../construction/supports.json'),read('../sequence/contact-summary.json'),read('./ownership.json'),
    read('../sequence/adjacencies.json'),read('../sequence/support-traces.json'),
    read('../eaves/frames.json'),read('../eaves/courses.json'),
    read('../stack/stacks.json'),read('../structure/frames.json'),read('../edgework/edge.json')]);
  if (seq.sourceSha256!=='962c7befa6dab5f644366e8190138bd5d642e79c58d298140b933eb10d9b7aa6'
      ||seq.stage.length!==n||seq.role.length!==n||seq.stages.length!==10||seq.roles.length!==22) throw Error('001 组表与原件不符');
  const duplicate=new Map(check.pairs);
  if(duplicate.size!==33 || seq.seedPairs.length!==33 ||
      !seq.seedPairs.every(([a,b])=>duplicate.get(b)===a && seq.role[a]===seq.role[b]&&seq.stage[a]===seq.stage[b]))
    throw Error('位置复核与绘制组不符');
  if(graph.sourceSha256!==seq.sourceSha256||graph.axes.length!==64||graph.ties.length!==136||
     gaps.sha256!==seq.sourceSha256||gaps.separatedInOriginal.length!==38)throw Error('构架实测数据与原件不一致');
  if(ownership.source!==seq.sourceSha256||ownership.rankCount!==17||ownership.groups.some(([i,x])=>!Number.isInteger(i)||!Number.isInteger(x)||x<1||x>=17))throw Error('同面显色表与当前形体不符');
  const roof=roofRows({seq,gaps,observed,eaves,course});
  return {seq,duplicate,aux,graph,gaps,observed,route,roof,stacks,structure,edge,rank:new Map(ownership.groups)};
}
export function prepareMembers(gl,batches,{seq,duplicate,aux,rank,roof,edge},hash) {
  const parentFrames=new Map(), byGroup=new Map(), entries=[], active=new Map();
  for(const b of batches) {
    const groups=b.parentSourceGroups||b.sourceGroups;
    if(groups.length!==b.placements.length) throw Error('缺位姿 '+b.key);
    b.buildingGroups=groups;
    b.bindingRecords=[];
    for(let i=0;i<groups.length;i++) {
      const id=groups[i];
      if(!Number.isInteger(id)||id<0||id>=n) throw Error('未知组 '+id);
      const role=seq.role[id],stage=seq.stage[id],frame=frameOf(b,i);
      roof.mount(id,b.placements[i].elements,b.kind);
      const logical=b.instanceRecords?.[i]?.id??('source001/'+id+'/'+b.key);
      const group=duplicate.get(id)??id;
      const key=split.has(b.kind)?logical:'source001/'+group;
      const record={b,i,id,group,logical,role,stage,key,frame};
      entries.push(record);
      b.bindingRecords.push(record);
      if (!byGroup.has(id)) byGroup.set(id,[]);
      byGroup.get(id).push(record);
      const prev=parentFrames.get(key);
      if(!prev||frame.rank>prev.rank) parentFrames.set(key,frame);
    }
  }
  if(byGroup.size!==n||entries.length!==17575) throw Error('来源清单不完整');
  const usedSeeds=new Map();
  if(roof.summary.placements!==350)throw Error('上檐转角至中线分档未核齐');
  const report={sourceGroups:n,domains:entries.length,coincident:duplicate.size,eaves:roof.summary,
    displayGroups:n-duplicate.size,byRole:seq.roles.map(x=>({id:x.id,key:x.key,groups:x.count,domains:0})),
    separateGrain:0,woodInstances:0,woodFields:0,stoneInstances:0,walls:0,shaftSeams:0,bytes:0,axisSources:{},
    unknown:{species:null,originalPaint:null,units:null,historicalOrder:null,physicalJoint:null}};
  const fieldMap=new Map();
  for (const [key,f] of parentFrames) {
    const p=key.split('/');
    const id=p.length===2 ? Number(p[1]) : null;
    let axis=f.axis,source='host';
    if(f.inclined)source='projecting-run';
    else if(id!==null && aux.directions[id]!==undefined) {
      const [x,y,z]=aux.axes[aux.directions[id]];
      axis=unit([x,z,-y]);source='source-axis';
    }
    if(id!==null && [3,4,14].includes(seq.role[id])) {
      axis=[0,1,0];source='upright';
    }
    if(id!==null&&roof.map.has(id)){
      axis=roof.map.get(id).axis;source='rafter-station';
    }
    report.axisSources[source]=(report.axisSources[source]||0)+1;
    const identity=id!==null&&[3,4].includes(seq.role[id])?'source-001/'+id+'/shaft':key+'/wood';
    let seed=hash(identity);
    if(usedSeeds.has(seed)) throw Error('木纹身份冲突 '+identity);
    usedSeeds.set(seed,identity);
    fieldMap.set(key,{seed,axis,origin:f.origin});
  }
  const stride=40;
  const materialFields=new Set();
  const subsidiary=new Map();
  for(const b of batches) {
    const raw=new ArrayBuffer(b.placements.length*stride), floats=new Float32Array(raw), ints=new Uint32Array(raw);
    const roles=new Set();
    for (const rec of b.bindingRecords) {
      const {id,i,key,role,group}=rec;
      const {origin,axis,seed}=fieldMap.get(key);
      const material=seq.roles[role].material;
      const scale=role===3||role===4||role===14?25:role===8||role===9?11.5:15;
      let stoneTop=-1.e7;
      if(role===3||role===4) {
        if(!b.hallTimber||!b.sourceTimberMask[i]) throw Error('柱身与础分界不可读 '+id);
        const z=b.carrierRows[4*(Math.floor(b.selectors[i*2])+1)+2];
        const m=b.placements[i].elements;
        stoneTop=m[13]+m[9]*z;
        if(!Number.isFinite(stoneTop)||m[9]<=0)throw Error('柱向与分界不匹配 '+id);
        report.shaftSeams++;
      }
      if(split.has(b.kind)) report.separateGrain++;
      if(material==='wood') {report.woodInstances++;materialFields.add(key);}
      else if(material==='stone') report.stoneInstances++;
      else report.walls++;
      report.byRole[role].domains++;
      floats.set([...origin,scale,...axis,stoneTop],10*i);
      ints[10*i+8]=seed;
      const colorRole=branches.has(b.kind)?20:role;
      if(branches.has(b.kind)){
        if(role!==21||!b.woodAxes||b.woodAxes[3]!==1||byGroup.get(id).length<2)throw Error('檐边短挑件缺少自身参考架 '+id);
        subsidiary.set(id,(subsidiary.get(id)??0)+1);
      }
      ints[10*i+9]=colorRole+(id<<8)+((rank.get(id)??0)<<24);
      Object.assign(rec,{seed,origin,axis,scale,stoneTop,colorRole,canonical:group===id});
      roles.add(role);
      active.set(id,true);
    }
    b.hallBuffer=gl.createBuffer();
    b.roleSet=roles;
    gl.bindVertexArray(b.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,b.hallBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,raw,gl.STATIC_DRAW);
    for(const index of [9,10,11]){
      gl.enableVertexAttribArray(index);gl.vertexAttribDivisor(index,1);
    }
    bindMembers(gl,b,0);
    report.bytes+=raw.byteLength;
  }
  gl.bindVertexArray(null);
  report.woodFields=materialFields.size;
  for(const r of edge.rows)for(const [id] of r.slots)if(seq.role[id]===21)subsidiary.set(id,(subsidiary.get(id)??0)-1);
  if([...subsidiary.values()].some(n=>n!==0)||edge.summary.embedded!==53)throw Error('合组短挑件未分到对应檐边');
  report.independentBranches=edge.summary.embedded;
  if(report.shaftSeams!==96||active.size!==n||report.axisSources['projecting-run']!==221)throw Error('未覆盖全部柱头、飞子或来源组');
  return {report,byGroup};
}
export function bindMembers(gl,b,first) {
  gl.bindBuffer(gl.ARRAY_BUFFER,b.hallBuffer);
  gl.vertexAttribPointer(9,4,gl.FLOAT,false,40,first*40);
  gl.vertexAttribPointer(10,4,gl.FLOAT,false,40,first*40+16);
  gl.vertexAttribIPointer(11,2,gl.UNSIGNED_INT,40,first*40+32);
}
export function maskFor(b,ui,one) {
  if(one) return null;
  const tag=ui.maskKey;
  if (b.hallMask?.tag===tag) return b.hallMask;
  const mask=new Uint8Array(b.placements.length);let count=0;
  for (const r of b.bindingRecords) {
    if(ui.subset) {
      if(r.canonical||!ui.subset.has(r.group)){mask[r.i]=1;count++;}
      continue;
    }
    if(!r.canonical||(ui.cluster ? !ui.cluster.has(r.group) : ui.part>=0 ? r.group!==ui.part :
       (ui.single?r.stage!==ui.stage:r.stage>ui.stage)||(ui.role>=0 && r.role!==ui.role))) continue;
    mask[r.i]=1;count++;
  }
  return b.hallMask={tag,mask,count};
}
export function keepRuns(b,plan,mask) {
  if(!mask||mask.count===b.placements.length) return plan;
  const runs=[];
  for(const r of plan.runs) {
    const end=r.first+r.count;
    for(let i=r.first;i<end;) {
      if(!mask.mask[i]) {i++;continue;}
      const start=i++;
      while(i<end&&mask.mask[i])i++;
      runs.push({first:start,count:i-start});
    }
  }
  return {runs,skipped:plan.skipped};
}
