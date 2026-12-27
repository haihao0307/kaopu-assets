// A walk follows measured axial and transverse endpoints. It is a read-only
// view of those source identities. It never infers a joint or moves a member.
const z=n=>Number(n).toFixed(3);
const axisName=a=>(a.tier==='lower'?'低柱 ':'高柱 ')+a.columns.join(' / ');
function opt(parent,label,value) {parent.append(new Option(label,value));}
import {traces} from './traces.mjs';
import {stackGroups} from './stack-groups.mjs';
import {frameGroups} from './frame-groups.mjs';
import {edgeGroups} from './edge-groups.mjs';
export function relationshipIndex(data,picker) {
  const {graph,gaps,duplicate,seq,roof}=data;
  const trace=traces(data);
  const stack=stackGroups(data),frames=frameGroups(data,stack,trace);
  const axes=new Map(),above=new Map(),ties=new Map(),flying=new Map(),extra=new Map();
  const main=n=>duplicate.get(n)??n;
  const label=k=>seq.roles[seq.role[k]].label;
  const folder=label=>{const p=document.createElement('optgroup');p.label=label;picker.append(p);return p;};
  const addExamples=(caption,entries)=>{
    const group=folder(caption);
    for(const [label,key] of entries)opt(group,label,'set'+key);
  };
  stack.choices(addExamples);
  frames.choices(addExamples);
  const edge=edgeGroups(data,roof);
  edge.choices(addExamples);
  const list=[...graph.axes].sort((a,b)=>a.xy[1]-b.xy[1]||a.xy[0]-b.xy[0]);
  for(const level of ['lower','upper']){
    const f=folder(level==='lower'?'副阶 · 外圈低柱':'殿身 · 内侧高柱');
    for(const a of list.filter(v=>v.tier===level)){
      for(const id of a.columns)axes.set(id,a);
      above.set(a.above,a);
      for(const id of a.below)if(id!==165)above.set(id,a);
      opt(f,axisName(a)+' · '+a.aboveEvidence,String(a.columns[0]));
    }
  }
  for(const t of graph.ties){
    ties.set(t.id,t);
    for(const id of t.seats)extra.set(id,t);
  }
  for(const [n,posts] of trace.sequences.entries()) {
    const f=folder('梁架 · 第 '+(n+1)+' 榀短柱');
    for(const id of posts)opt(f,'短柱 '+id+' · 标高 '+z(trace.short.get(id).top),String(id));
  }
  const separation=folder('原件留缝 · 上檐椽段');
  for(const s of gaps.separatedInOriginal){
    const g=roof.separated.get(s.group);
    if(trace.path(s.group)!==null||trace.path(g.peer)?.join()!==g.route.join())throw Error('椽档读图链有误 '+s.group);
    flying.set(s.group,s);opt(separation,roof.label(s.group)+' · 椽段 '+s.group,String(s.group));
  }
  const indexed=folder('转角与同排 · 从檐边向脊');
  for(const row of roof.lists) {
    if(row.level==='上檐'&&row.rank===2){
      if(row.axis===1||row.side.endsWith('坡'))continue;
      for(const k of [row.ids[0],row.ids.at(-1)])
        indexed.append(new Option(roof.assembly(k).name,'set'+k));
      continue;
    }
    const chosen=row.ids.find(id=>roof.courses.get(id).length===1)??row.ids[0];
    const option=new Option(row.name+' · '+row.ids.length+' 位','set'+chosen);
    indexed.append(option);
  }
  if(axes.size!==96||ties.size!==136)throw Error('构架索引数量有误');
  const column=id=>axes.get(id)||axes.get(main(id));
  const span=id=>ties.get(id)||extra.get(id);
  function describe(id){
    const a=column(id)||above.get(id),t=span(id),s=flying.get(id);
    if(a) {
      const delta=Math.abs(a.deltaZ)<1e-5?'':('，高差 '+z(a.deltaZ));
      return {key:a.columns[0],title:axisName(a),caption:
        '下接 '+a.below.join('、')+'（'+a.belowEvidence+'） · 柱底 '+z(a.footZ)+' → 柱顶 '+z(a.headZ)+
        ' · 上方承座 '+a.above+'（'+a.aboveEvidence+delta+'） · 联系材 '+a.ties.join('、')};
    }
    if(t) return {key:t.id,title:label(t.id)+' '+t.id,caption:
      t.axis+' 向 · 柱 '+t.columns[0]+' 与柱 '+t.columns[1]+' · '+t.evidence+(t.seats.length?' · 补间承座 '+t.seats.join('、'):'')};
    if(roof.map.has(id)) return {key:id,title:roof.label(id),caption:roof.caption(id)};
    if(trace.short.has(id))return trace.upright(id);
    if(Number.isInteger(id)&&id>=0&&id<seq.stage.length)
      return {key:id,title:label(id)+' '+id,caption:trace.description(id)};
    return null;
  }
  function related(key) {
    const ids=new Set(),a=column(key),t=span(key),s=flying.get(key);
    const add=n=>ids.add(main(n));
    const post=p=>{
      p.columns.forEach(add);add(p.above);
      for(const below of p.below)if(below!==165)add(below);
    };
    const rail=v=>{add(v.id);v.columns.forEach(i=>post(column(i)));v.seats.forEach(add);};
    if(a){post(a);a.ties.forEach(i=>rail(ties.get(i)));}
    else if(t)rail(t);
    else if(s)roof.nearby(key,s.closestBoundAgainst).forEach(add);
    else if(trace.short.has(key)) {
      const group=trace.short.get(key);
      for(const id of trace.sequences[group.row])trace.neighbours(id).forEach(add);
    }
    else trace.neighbours(key).forEach(add);
    if(!ids.size||Array.from(ids).some(i=>!Number.isInteger(i)||seq.role[i]==null))throw Error('原件关系索引有误 '+key);
    return ids;
  }
  for(const a of graph.axes)related(a.columns[0]);
  for(const t of graph.ties)related(t.id);
  for(const k of flying.keys())related(k);
  return {related,describe,trace,roof,stack,frames,edge,
    assembly:id=>stack.assembly(id)??frames.assembly(id)??roof.assembly(id)??edge.assembly(id)};
}
