// The stack identity is its measured base, not its position in a draw batch.
// Keep the stack-template membership, lateral rails and column contacts separate.
const fail=(msg,key)=>{throw Error('铺作组 · '+msg+' '+key);};
export function stackGroups({seq,observed,stacks:doc}) {
  if(doc.source!==seq.sourceSha256||doc.schema!=='kaopu.001.stacks/1'||
      doc.physicalJoint!==null||doc.unit!==null||doc.loads!==null)fail('来源不符','001');
  const members=new Map(),families=new Map(),ties=new Map(),aux=new Map();
  let size=0,base=0,seatCount=0,unwitnessed=0,crosses=0;
  function register(id,record,stage){
    if(seq.stage[id]!==stage||members.has(id))fail('重号或跨层',id);
    members.set(id,record);
  }
  for(const [i,s] of doc.items.entries()){
    const t=doc.types[s.type],rep=doc.items[s.exact];
    const ids=s.layers.flat();
    const pose=s.pose;
    if(i!==s.id||s.seat!==ids[0]||!rep||!t||!t.exact.includes(s.exact)||rep.exact!==s.exact||
       rep.type!==s.type||!doc.d4[pose[0]]||pose.length!==4||!pose.every(Number.isFinite)||
       s.layers[0].join()!==s.base.join()||s.baseRefs.length!==s.base.length||
       s.stage!==t.stage||t.size!==ids.length||ids.length!==s.links.length+s.base.length)
      fail('母组、位姿或数量不匹配',i);
    if(!families.has(s.exact))families.set(s.exact,[]);
    families.get(s.exact).push(s);
    ties.set(i,new Set());
    let offset=0;
    for(const [layer,list] of s.layers.entries()){
      for(const id of list){
        if(layer){
          const pair=observed.pairs[s.links[offset++]];
          const other=members.get(pair[0]===id?pair[1]:pair[0]);
          if(!pair.slice(0,2).includes(id)||other?.s!==s||other.layer>=layer)fail('未有前级实证',id);
        }
        register(id,{s,layer},s.stage);
      }
    }
    s.baseRefs.forEach(([k,p],j)=>{
      if(p===-1)unwitnessed++;
      else {
        const pair=observed.pairs[p]?.slice(0,2);
        if(!pair?.includes(k)||!pair.includes(s.base[j]))fail('首座下联证据错误',k);
      }
    });
    for(const [k,,slots] of s.crosses){
      if(!s.base.includes(k)||slots.length!==11||!slots.every(g=>members.get(g)?.s===s))fail('横件错配',k);
    }
    crosses+=s.crosses.length;base+=s.base.length;seatCount+=s.seats.length;size+=ids.length;
  }
  for(const sh of doc.shared) {
    for(const [j,id] of sh.rails.entries()){
      for(const team of sh.owners[j])ties.get(team).add(id);
      register(id,{rail:id,teams:sh.owners[j]},sh.stage);
      aux.set(id,[]);
    }
    for(const [j,id] of sh.extras.entries()){
      const rails=sh.anchors[j];for(const r of rails)aux.get(r).push(id);
      register(id,{rails},sh.stage);
    }
  }
  if(seq.stage.some((v,i)=>(v===3||v===6)!==members.has(i))||
      size!==5998||members.size!==6206||families.size!==13||doc.items.length!==138||
      crosses!==176||base!==184||seatCount!==232||unwitnessed!==24)fail('身份计数不符',members.size);
  const familyName=i=>doc.types[doc.items[i].type].label;
  const byAxis=new Map();
  for(const s of doc.items)for(const [j,[id,p]] of s.baseRefs.entries()){
    if(!byAxis.has(id))byAxis.set(id,[]);
    byAxis.get(id).push({stack:s,seat:s.base[j],pair:p});
  }
  const title=s=>familyName(s.id)+' · 座 '+s.seat;
  function choices(add) {
    for(const stage of [3,6]){
      const selected=[...families.entries()].filter(([k])=>doc.items[k].stage===stage);
      const children=selected.map(([k,list])=>[title(doc.items[k])+' × '+list.length,doc.items[k].seat]);
      add((stage===3?'下檐':'上檐')+' · 铺作母组',children);
    }
  }
  function assembly(id) {
    const item=members.get(id);
    if(!item)return null;
    const {s,layer}=item;
    if(!s) {
      const rails=item.rails??[id],ids=new Set([id]),teams=new Set();
      for(const k of rails){
        ids.add(k);for(const e of aux.get(k))ids.add(e);
        for(const j of members.get(k).teams)teams.add(j);
      }
      const linked=Array.from(teams,j=>doc.items[j]);
      for(const q of linked) for(const n of q.layers.flat())ids.add(n);
      return {ids,name:'铺作与通长横件',button:'看连架',caption:'通长横件 '+rails.join('、')+' · 涉及 '+teams.size+' 套铺作',
        detail:'通长横件 '+rails.join('、')+'，对应首座 '+linked.map(x=>x.seat).join('、')+'。共享横件不重复计入各套。'};
    }
    const family=families.get(s.exact),count=s.layers.length,stem=doc.items[s.exact].seat;
    const name=title(s),ids=new Set(s.layers.flat()),modes=[];
    const baseNames=s.baseRefs.map(([n,p],j)=>'座 '+s.base[j]+' → '+n+'（'+
      (p===-1?'轴位对应，未见直接相邻':observed.pairs[p][4]<0?'体域重叠':'边界同点')+'）');
    const baseText=baseNames.join('，');
    const details=[name+'。本套 '+ids.size+' 组，按标高和相邻证据分 '+count+' 级。当前件在第 '+(layer+1)+' 级。',
      '同形基准座 '+stem+'，整殿共用 '+family.length+' 套。保留各件原档位姿。',baseText,
      '通长横件 '+([...ties.get(s.id)].join('、')||'暂无相邻记录')+'。',
      ...s.crosses.map(([k,,slots])=>'座 '+k+' 的十一处横向构造对应组号 '+slots.join('、')+'。同号保留为同一来源组。')];
    const caption=familyName(s.id)+' · 第 '+(layer+1)+' / '+count+' 级 · 同形 '+family.length+' 套'+
      (s.base.includes(id)?' · '+baseNames[s.base.indexOf(id)]:'');
    modes.push({title:'本套与下联',get:()=>new Set([...ids,...s.baseRefs.map(r=>r[0]),...ties.get(s.id)])});
    if(family.length>1)modes.push({title:'同形 '+family.length+' 套',get:()=>new Set(family.flatMap(r=>r.layers.flat()))});
    for(const [seat,,slots] of s.crosses){
      modes.push({title:'座 '+seat+' · 十一处横构',get:()=>new Set(slots)});
    }
    const instances=family.map(q=>q.seat);
    return {name,ids,button:'看整套',caption,detail:details.join('\n'),layers:s.layers,
      instances,current:s.seat,modes,direction:[.68,.38,1]};
  }
  return {assembly,choices,members,families,byAxis,summary:doc.summary};
}
