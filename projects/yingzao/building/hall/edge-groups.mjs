// The recording groups sometimes include both the closing member and several
// short projecting members. The identity belongs to the group; the station
// refers to a subrange of its records. Never draw that subrange a second time.
const unique=xs=>[...new Set(xs)];
const name=row=>(row.tier==='upper'?'上檐':'下檐')+' · '+row.side;
const select=row=>row.flies.find(id=>!row.trim.includes(id));
const fail=(ok,id)=>{if(!ok)throw Error('檐边排布与原件不符 '+id);};
export function edgeGroups({seq,observed,edge:doc},roof){
  fail(doc.schema==='kaopu.001.edgework/1'&&doc.source===seq.sourceSha256&&doc.unit===null&&
    doc.physicalJoint===null&&doc.loads===null&&doc.sha256['sequence.json']===observed.seq,'001');
  const items=new Map(doc.items.map(x=>[x.id,x])),locations=new Map(),families=new Map();
  const rows=doc.rows, mirrors=new Map(),wings=new Map();
  let count=0,embedded=0,paired=0,hits=0;
  for(const item of items.values()){
    const {id,role,stage,links,exact,pose}=item;
    fail(seq.role[id]===role&&seq.stage[id]===stage&&[17,20,21].includes(role)&&
      items.get(exact)?.role===role&&doc.d4[pose[0]]&&pose.length===4&&pose.every(Number.isFinite),id);
    fail(links.length&&links.every(j=>observed.pairs[j].slice(0,2).includes(id)),id);
    fail(item.rows.length&&item.rows.every(k=>[...rows[k].hips,...rows[k].flies,...rows[k].trim].includes(id)),id);
    if(!families.has(exact))families.set(exact,[]);
    families.get(exact).push(id);
  }
  for(const mirror of doc.mirrors)for(const i of mirror.rows)mirrors.set(i,mirror);
  for(const fan of doc.fans)for(const [index,end] of fan.rows){
    const row=rows[index];
    const stations=end?row.slots.slice(-fan.width).reverse():row.slots.slice(0,fan.width);
    const starts=wings.get(row.id)??[];
    starts[end]=stations;
    wings.set(row.id,starts);
  }
  for(const [k,r] of rows.entries()) {
    fail(k===r.id&&r.flies.length===r.slots.length&&r.witnesses.length===r.slots.length&&
      r.outer.every(id=>roof.courses.has(id))&&r.trim.every(id=>seq.role[id]===21)&&r.hips.every(id=>seq.role[id]===17),k);
    for(const [i,[id,start,master,outer]] of r.slots.entries()){
      const item=items.get(id);
      const evidence=r.witnesses[i];
      fail(item?.rows.includes(k)&&id===r.flies[i]&&Number.isInteger(start)&&Number.isInteger(master)&&
        (outer===-1||r.outer.includes(outer))&&evidence.length&&evidence.every(([adj])=>Number.isInteger(seq.role[adj])),id);
      if(!locations.has(id))locations.set(id,[]);
      locations.get(id).push({row:r,i,start,master,outer,evidence});
      count++;
      if(item.role!==20)embedded++;
      if(outer!==-1)paired++;
      hits+=evidence.length;
    }
  }
  fail(items.size===1096&&families.size===53&&rows.length===10&&count===1092&&paired===940&&
    embedded===53&&hits===doc.summary.subrangeWitnesses,'组数');
  function assembly(id){
    const it=items.get(id);if(!it)return null;
    const use=it.rows.map(k=>rows[k]),r=use[0],all=k=>unique(use.flatMap(row=>row[k]));
    const root=unique([...all('outer'),...all('hips')]);
    const flies=all('flies').filter(id=>items.get(id).role===20);
    const trim=all('trim');
    const layers=[root,flies,trim];
    const ids=new Set(layers.flat());
    const local=locations.get(id)??[];
    const onStage=use.reduce((n,r)=>n+r.slots.length,0);
    const overlap=onStage-flies.length;
    const mirror=mirrors.get(r.id),peers=families.get(it.exact), fan=doc.fans.find(v=>v.tier===r.tier);
    const title=use.map(name).join(' / ');
    const modes=[{title:'只看檐边收口',get:()=>new Set(trim)},
      {title:'只看单列短挑件',get:()=>new Set(flies)},
      {title:'同形构件 × '+peers.length,get:()=>new Set(peers)}];
    if(local.length)modes.unshift({title:'所选构件与邻件',get:()=>new Set([id,...local.flatMap(s=>s.evidence.map(x=>x[0]))])});
    if(mirror)modes.push({title:'两边同看',get:()=>new Set(mirror.rows.flatMap(j=>[...rows[j].outer,...rows[j].flies,...rows[j].trim,...rows[j].hips]))});
    if(wings.has(r.id))modes.push({title:'看八处转角的短挑件',get:()=>new Set(fan.rows.flatMap(([j,end])=>wings.get(j)[end].map(t=>t[0])))});
    modes.push({title:'本层四面檐口',get:()=>new Set(rows.filter(x=>x.tier===r.tier).flatMap(x=>[...x.outer,...x.hips,...x.flies,...x.trim]))});
    const instances=rows.map(select);
    const exception=mirror?.exceptions.length?'两排比对中有 '+mirror.exceptions.length+' 档不严格镜像，按各自原位显示。':'';
    const loc=local.map(({row,i,start,master,outer,evidence})=>
      name(row)+' 第 '+(i+1)+' 档，母组 '+master+'，来源记录始于 '+start+'。'+
      (outer<0?'未对到本排外椽。':'本排外椽 '+outer+'。')+'实测邻件 '+unique(evidence.map(x=>x[0])).join('、')+'。');
    return {ids,button:'看檐口',name:title+' · 飞子与收口',
      caption:title+' · '+onStage+' 处短挑件'+(overlap?'，其中 '+overlap+' 处与檐边合组':'')+' · '+trim.length+' 组收口',
      detail:[title+'。按原组读取，合组的短挑件随收口一起显示。',seq.roles[it.role].label+' '+id+'，同形母组 '+it.exact+'，共 '+peers.length+' 个原组。',
        ...loc,exception,wings.has(r.id)?'每端 '+fan.width+' 档。两两换向，共用八处排布。':'后部独立排，沿用原档檐边。',
        '相邻记录用于识别位置，未确认实物接头。'].filter(Boolean).join('\n'),
      direction:[r.side==='左山'?-1:r.side==='右山'?1:.28,.93,r.side.startsWith('后')?-1:r.side.endsWith('山')?.23:1],
      layers,layerNames:['外椽与角材','单列飞子','檐边合组'],modes,instances,current:select(r),instanceLabel:'檐排起点'};
  }
  const choices=add=>add('飞子与檐边 · 十排',rows.map(r=>[name(r)+' · '+r.slots.length+' 档',select(r)]));
  return {choices,assembly,items,families,locations};
}
