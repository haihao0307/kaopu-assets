// A source observation gives one *possible reading path* at every group.
// The interface distinguishes a point at a boundary from one in an overlap.
// No direction of force or joint type is inferred from the order of reading.
export function traces({seq,duplicate,observed:source,route:book,gaps}) {
  const n=seq.stage.length,canonical=i=>duplicate.get(i)??i;
  if(book.source!==seq.sourceSha256||source.source!==book.source||
      book.schema!=='kaopu.001.observed-route/1'||source.seq!==gaps.sequenceSha256||
      source.pairs.length!==book.summary.observedPairs||book.previousPair.length!==n||book.shortPosts.length!==36)
    throw Error('装配关联索引与原档不一致');
  const label=i=>seq.roles[seq.role[i]].label;
  const short=new Map(book.shortPosts.map(p=>[p.id,p]));
  const adjacent=Array.from({length:n},()=>new Map());
  const lost=new Set(gaps.separatedInOriginal.map(s=>s.group));
  const prev=new Int32Array(n);
  const rows=source.pairs;
  for(let index=0; index<rows.length; index++) {
    const [a,b,,,surface]=rows[index],from=canonical(a),to=canonical(b);
    if(from===to)continue;
    const old=adjacent[from].get(to);
    if(old!==undefined&&!(rows[old][4]<0&&surface>=0))continue;
    adjacent[from].set(to,index);adjacent[to].set(from,index);
  }
  let reached=0;
  for(let id=0;id<n;id++) {
    const idx=book.previousPair[id],start=canonical(id);
    if(idx<0) {
      if(!(idx===-1&&id===0||idx===-2&&lost.has(id)&&!adjacent[id].size))throw Error('缺少来源父记录 '+id);
      prev[id]=idx;
    } else {
      const [a,b]=rows[idx],other=canonical(a)===start?canonical(b):canonical(a);
      if(adjacent[start].get(other)!==idx || seq.stage[other]>seq.stage[id])throw Error('无效的邻接次序 '+id);
      prev[id]=other;
    }
    if(id===start&&idx!==-2)reached++;
  }
  function path(id) {
    id=canonical(id);
    if(prev[id]===-2)return null;
    const list=[];
    while(id>=0) {
      list.push(id);
      if(list.length>book.summary.maxRouteGroups)throw Error('读图链未回地盘');
      id=prev[id];
    }
    if(id!==-1||list.at(-1)!==0)throw Error('缺少地盘');
    return list;
  }
  if(reached!==book.summary.pathsToGround||reached!==10417)throw Error('可追溯的摆放数变化');
  for(let id=0;id<n;id++)path(id);
  function description(i){
    const id=canonical(i),count=adjacent[id].size,p=prev[id];
    const intro='相邻 '+count+' 组';
    if(p===-2)return '原档中与其余构件留缝';
    if(p===-1)return '地盘 · 本次读图起点';
    const r=rows[book.previousPair[id]];
    return intro+' · '+(r[4]<0?'与 '+label(p)+' '+p+' 的范围重叠':'与 '+label(p)+' '+p+' 有边界同点');
  }
  function row(i){
    const id=canonical(i),p=prev[id];
    if(p<0)return '';
    const [a,b,k,site,other]=rows[book.previousPair[id]];
    return '来源组 '+a+' 原始记录 '+k+'（取位码 '+site+'）'+(other>=0?
      '，在组 '+b+' 的记录 '+other+' 边界容差内':'，在组 '+b+' 中有绕数重叠证据');
  }
  function neighbours(i) {
    const id=canonical(i);
    return [id,...adjacent[id].keys()];
  }
  function allConnections(id) {
    const terms=neighbours(id).slice(1).sort((a,b)=>seq.role[a]-seq.role[b]||a-b);
    const parts=new Map();
    for(const k of terms){
      const kind=label(k),rec=rows[adjacent[canonical(id)].get(k)];
      const name=kind+' · '+(rec[4]<0?'范围重叠':'边界同点');
      if(!parts.has(name))parts.set(name,[]);
      parts.get(name).push(k);
    }
    return Array.from(parts,([name,ids])=>name+'　'+ids.join('、')).join('\n');
  }
  const observation=a=>a.map(([id,boundary,volume])=>id+'（'+[boundary?'边界 '+boundary:'',volume?'重叠 '+volume:''].filter(Boolean).join('，')+'/16）').join('、');
  function upright(id){
    const s=short.get(id);
    return s?{key:id,title:'第 '+(s.row+1)+' 榀 · 短柱 '+id,caption:
      '底 '+s.base.toFixed(3)+' 对应 '+observation(s.low)+'　顶 '+s.top.toFixed(3)+' 对应 '+observation(s.high)}:null;
  }
  return {canonical,path,description,row,short,neighbours,allConnections,upright,
    sequences:book.summary.shortPostRows,label,tolerance:source.tolerance};
}
