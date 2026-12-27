import {at,lookup,transfer} from '../structure/layout.mjs';
const number=v=>v.toFixed(3);
const world=(p,z)=>[...p,z];
const norm=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const copyIds=list=>new Set(list);
const union=(...arrays)=>new Set(arrays.flatMap(a=>[...a]));
const withoutBase=list=>list.filter(i=>i!==165&&i!==0);
const heading=f=>f.label+' · '+f.id;
export function frameGroups({seq,structure:doc,graph,duplicate,observed},stack,trace) {
  if(doc.source!==seq.sourceSha256||doc.schema!=='kaopu.001.structure/1'||
      doc.physicalJoint!==null||doc.loads!==null||doc.unit!==null||doc.sequenceSHA256!==observed.seq)
    throw Error('柱网与架组不属于此档');
  const slots=new Map(), frameById=new Map(), tiered=new Map(),all=[...doc.upper,...doc.lower];
  const axes=new Map(),foot=new Map(),ties=new Map(graph.ties.map(t=>[t.id,t]));
  const asMain=i=>duplicate.get(i)??i;
  const assert=(ok,id)=>{if(!ok)throw Error('梁架关系不符 '+id);};
  const assigned=new Set();
  const claim=(id)=>{assert(!assigned.has(id)&&Number.isInteger(id),id);assigned.add(id);};
  let maxGridError=0,checkedSites=0;
  for(let j=0;j<7;j++)for(let i=0;i<10;i++) {
    const q=at(doc,i,j);if(!q)continue;
    const a=graph.axes.find(u=>u.columns[0]===q.group);
    assert(a&&a.tier===q.tier&&a.columns.every(id=>asMain(id)===q.group),q.group);
    maxGridError=Math.max(maxGridError,norm(world(a.xy,a.footZ),q.foot),norm(world(a.xy,a.headZ),q.head));
    for(const k of a.below)if(k!==165)foot.set(asMain(k),q.group);
    axes.set(q.group,{...q,...a});
  }
  assert(axes.size===64&&maxGridError<doc.summary.tolerance,'柱网');
  const bundleFor=groups=>{
    const ids=new Set();
    for(const g of groups) {
      const member=stack.members.get(g);
      if(member?.s)for(const k of member.s.layers.flat())ids.add(k);
      else if(member)ids.add(g);
    }
    return ids;
  };
  for(const f of all){
    const upper=f.tier==='upper',master=doc[f.tier][0];
    assert(f.groups.length===(upper?71:11)&&f.columns.length===(upper?4:2)&&f.columns.every(k=>axes.has(k)),f.id);
    const origin=at(doc,...master.cell),start=at(doc,...f.cell);
    assert(norm(transfer(doc,master.id,f.id,origin.head),start.head)<1e-7,f.id);
    f.groups.forEach((k,i)=>{
      assert(seq.stage[k]===(upper?7:4),k);
      claim(k);slots.set(k,{f,i});checkedSites++;
    });
    const literal=withoutBase(f.paths.flat());
    // Reachable paths are evidence in the archival model. A column reference
    // on a common grid alone never creates an observed contact.
    for(const p of f.paths){
      assert(p.at(-1)===0&&p.at(-2)===165&&p.slice(1).every((k,i)=>trace.neighbours(p[i]).includes(asMain(k))),f.id);
    }
    const posts=union(f.columns,withoutBase(f.columns.flatMap(k=>axes.get(k).below)).map(asMain));
    const seating=bundleFor(literal);
    const supporting=union(posts,seating,literal.filter(i=>!f.groups.includes(i)).map(asMain));
    tiered.set(f.id,{posts,seating,supporting});
    frameById.set(f.id,f);
  }
  for(const s of doc.shared){
    claim(s.group);
    assert(s.reaches.every(i=>frameById.has(i))&&seq.stage[s.group]===s.stage,s.group);
    slots.set(s.group,{shared:s});
  }
  assert(checkedSites===712&&assigned.size===775,'架数');
  for(let g=0;g<seq.stage.length;g++){
    if(seq.stage[g]<3)claim(g);
    else if(seq.stage[g]===4||seq.stage[g]===7)assert(assigned.has(g),g);
  }
  assert(assigned.size===1014,'地盘柱架');
  const beamSet=(f)=>union(f.groups,tiered.get(f.id).supporting);
  const connect=(id)=>stack.byAxis.get(id)?.map(x=>x.seat)??[];
  const colSet=(k)=>{
    const a=axes.get(k);
    return union([k],withoutBase(a.below).map(asMain),[a.above],a.ties);
  };
  function beam(id,entry) {
    const {f,i}=entry,list=doc[f.tier],record=lookup(doc,id);
    assert(record.kind==='member'&&record.frame===f&&record.slot===i,id);
    const {supporting,posts,seating}=tiered.get(f.id);
    const repeated=record.peers,upper=f.tier==='upper',full=beamSet(f);
    const linkage=f.upperTieObserved===false?' · 内侧一处横材未见直连':'';
    const name=heading(f),variants=[
      {title:'只看本榀木架',get:()=>copyIds(f.groups)},
      {title:'本榀与通长件',get:()=>union(full,f.rails)},
      {title:'对照同位件 × '+list.length,get:()=>copyIds(repeated)},
      {title:'全部 '+list.length+' 榀',get:()=>union(...list.map(beamSet),list.flatMap(q=>q.rails))}
    ];
    const levels=[posts,seating,copyIds(f.groups)].map(a=>[...a]);
    // A lateral member can sit outside the extractable contiguous stack.
    for(const k of supporting)if(!posts.has(k)&&!seating.has(k))levels[1].push(k);
    return {ids:full,button:'看整榀',name,caption:name+' · 母架 '+list[0].id+' · '+f.groups.length+
      ' 个架内组 · 对应柱 '+f.columns.join('、')+linkage,
      detail:[name+'，同形 '+list.length+' 榀。架内对应位置 '+(i+1)+'，其余榀与本榀依次为 '+repeated.join('、')+'。',
        '本榀横梁 '+f.beams.join('、')+(f.posts.length?'。短柱 '+f.posts.join('、'):'')+'。',
        '按原档相邻记录向下追溯，数字为来源组号。',...f.paths.map(p=>p.join(' → ')),
        '跨架件 '+f.rails.join('、')+'。'+(f.upperTieObserved===false?'内侧 114 族横材与柱之间未见直接相邻。':'')].join('\n'),
      modes:variants,layers:levels,layerNames:['柱位','铺作','本榀'],defaultLabel:'本榀与下联',
      instances:repeated,current:id,instanceLabel:'同位件',direction:upper?[1,.20,.37]:(Math.abs(f.map[0])===1?[.46,.27,1]:[1,.27,.46])};
  }
  function shared(id,s) {
    const frames=s.reaches.map(j=>frameById.get(j));
    const ids=union([id],s.via,frames.flatMap(f=>f.groups));
    const desc=s.frames.length?'直接相邻 '+s.frames.join('、'):'经 '+s.via.join('、')+' 关联 '+s.reaches.join('、');
    const modes=[{title:'连同柱与铺作',get:()=>union(ids,...frames.map(beamSet))}];
    return {ids,button:'看跨架',name:'跨架共用件 '+id,
      caption:seq.roles[seq.role[id]].label+' · '+desc,detail:'跨架共用件 '+id+'。'+desc+'。保留每榀单独的基准。',modes};
  }
  function column(id) {
    const main=foot.get(id)??id,axis=axes.get(main),q=lookup(doc,main);
    assert(q?.kind==='column',main);
    const x=axis.cell[0]+1,y=axis.cell[1]+1;
    const ids=union(...q.frames.map(beamSet),[id,main]);
    if(q.corner)for(const k of [...q.corner.groups,...withoutBase(q.corner.paths.flat())])ids.add(k);
    const matches=q.frames.map(f=>f.id).join('、');
    const name=(axis.tier==='lower'?'副阶低柱':'殿身高柱')+' '+main;
    const lowerCap=axis.below.includes(165)?'台面':'独立柱脚 '+axis.below.join('、');
    const head='承座 '+axis.above+'（'+axis.aboveEvidence+'）';
    const modes=[
      {title:'柱、联系与承座',get:()=>colSet(main)},
      {title:'同一纵列',get:()=>union(...[...axes.values()].filter(a=>a.cell[0]+1===x).map(a=>colSet(a.group)))},
      {title:'同一横排',get:()=>union(...[...axes.values()].filter(a=>a.cell[1]+1===y).map(a=>colSet(a.group)))},
      {title:'全殿柱网与台基',get:()=>union([0,165],axes.keys(),foot.keys())}
    ];
    const caption='第 '+x+' 列 · 第 '+y+' 排 · '+lowerCap+' → 柱 '+main+' → '+head;
    const extra=q.corner?'转角斜件 '+q.corner.groups.join('、')+'。':'';
    return {ids,name,button:'看柱架',caption,modes,
      detail:[caption,'标高 '+number(axis.footZ)+' 至 '+number(axis.headZ)+'。柱顶与承座高差 '+number(axis.deltaZ)+'。',extra+
        '对应架号 '+matches+'。横向联系 '+axis.ties.join('、')+'。下联以相邻记录单列，轴线对应不表示榫接。'].join('\n')};
  }
  function foundation(id){
    const base=seq.role[id]<2;
    const extra=trace.neighbours(id);
    const whole=union([0,165],axes.keys(),foot.keys());
    return {ids:base?whole:union(extra,[1571,9259]),name:base?'台基与全柱网':'围合与邻件',button:base?'看柱网':'看围合',
      caption:base?'台面与柱网 · 外圈 30 轴，内侧 34 轴':'两侧围合 · 按原档显示两组独立形体',
      detail:base?'十列七排的柱网在正中留六个空位。两处独立柱脚纳入对应柱位。':'两组围合均保留原档开口，没有材料成分和做法记录。',
      modes:[{title:'台面、柱列与联系材',get:()=>union(whole,ties.keys(),[1571,9259])}]};
  }
  function tie(id) {
    const t=ties.get(id),near=connect(id);
    const ids=union([id],...t.columns.map(k=>colSet(asMain(k))),bundleFor([...near,...t.seats]));
    const caption=t.axis+' 向 · 柱 '+t.columns.join(' 与 ')+' · '+t.evidence;
    return {ids,button:'看联系',name:'横向联系 '+id,caption,detail:caption+'。补间首座 '+(near.join('、')||'未见')+'。'};
  }
  function assembly(g) {
    const id=asMain(g);if(!assigned.has(id))return null;
    const item=slots.get(id);
    if(item)return item.f?beam(id,item):shared(id,item.shared);
    if(axes.has(id)||foot.has(id))return column(id);
    if(ties.has(id))return tie(id);
    return foundation(id);
  }
  const choices=add=>{
    for(const tier of ['upper','lower'])add(tier==='upper'?'正身 · 六榀横架':'副阶 · 二十六处连架',
      doc[tier].map(f=>[heading(f)+' · '+f.groups[0],f.groups[0]]));
  };
  return {assembly,choices,axes,assigned,slots,summary:{...doc.summary,axisReadback:maxGridError}};
}
