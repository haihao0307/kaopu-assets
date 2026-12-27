// 001. The same rule locates each end within the tolerance of the signed
// instance transforms. The transforms retain the observed small deviations.
// Rows are references, never new bodies. A mirrored station is NOT a joint.
import {locate,exchange} from '../eaves/layout.mjs';
const xyz=([x,y,z])=>[x,z,-y];
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const fmt=x=>Number(x).toFixed(5);
export function roofRows(data) {
  const {eaves:doc,gaps,seq,observed,course}=data;
  if (doc.source!==seq.sourceSha256||doc.schema!=='kaopu.001.upper-rafter-rows/1'||
      doc.physicalJoint!==null||doc.unit!==null||doc.rows.length!==8||doc.gaps.length!==38)
      throw Error('椽档来源不符');
  const map=new Map(),separated=new Map(doc.gaps.map(j=>[j.group,j]));
  const pairs=new Map(doc.corners.map(c=>[c.corner,c]));
  const outer=new Map(course.gaps.map(j=>[j.group,j]));
  if(course.source!==doc.source||course.schema!=='kaopu.001.roof-courses/1'||
      course.rows.length!==4||course.unit!==null||course.physicalJoint!==null)
    throw Error('两檐分排来源不符');
  // A single ridge identity can appear on two opposed slopes. Index both
  // memberships. The visibility mask uses a Set so it is still drawn once.
  const courses=new Map(),lists=[];
  let offsets=0;
  const register=(side,level,rank,ids,previous,shift)=>{
    const cell={side,level,rank,ids,previous,shift,name:side+' · '+level+'第 '+rank+' 排'};
    lists.push(cell);
    if(previous&&previous.length!==ids.length+2*shift+1)throw Error('椽档数量变化');
    ids.forEach((id,i)=>{
      if(seq.role[id]!== (level==='上檐'?19:18))throw Error('两檐椽列归属异常 '+id);
      if(!courses.has(id))courses.set(id,[]);
      const outside=previous?previous.slice(i+shift,i+shift+2):[];
      if(outside.length)offsets++;
      courses.get(id).push({cell,index:i,outside});
    });
  };
  for(const r of course.rows)for(const key of ['upper','lower']){
    r[key].forEach((ids,i)=>register(r.side,key==='upper'?'上檐':'下檐',i+1,ids,r[key][i-1],course[key+'Offsets'][i-1]));
  }
  course.rearLower.forEach((ids,i)=>register('后部另列 '+(i+1),'下檐',1,ids,null,0));
  const shared=Array.from(courses.values()).filter(c=>c.length===2);
  if(courses.size!==2172||offsets!==1264||shared.length!==72||
     shared.some(v=>v[0].cell.side!=='前坡'||v[1].cell.side!=='后坡'||v[0].cell.rank!==4||v[1].cell.rank!==4))
     throw Error('两檐共用分档有误');
  const summary={placements:0,rows:doc.rows.length,parameters:doc.law.families.length,
    courses:lists.length,courseGroups:courses.size,sharedRidge:shared.length,offsets,
    corners:doc.corners.length,mirrorPairs:separated.size/2,separated:separated.size,
    maxOriginError:0,maxSlopeError:0,maxNeighbourError:0,physicalJoint:null};
  const near=(n,tag)=>{if(!(n>=0&&n<doc.summary.originalTolerance))throw Error(tag+' 误差超界 '+n);return n;};
  const verifyPair=(index,a,b)=>{
    const p=observed.pairs[index];
    if(!p||!((p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)))throw Error('椽档与邻接证据不符 '+a+'/'+b);
  };
  for(const r of doc.rows){
    const c=pairs.get(r.corner);
    if(!c||r.id!==(r.axis===0?c.row:c.crossRow))throw Error('四角分档错误');
    for(const group of r.groups) {
      const p=locate(doc,group);
      if(!p||map.has(group)||seq.stage[group]!==8||seq.role[group]!==19)throw Error('椽列身份不符 '+group);
      map.set(group,{r,c,p,axis:xyz(p.forward),low:xyz(p.low),gap:separated.get(group)});
    }
  }
  if(map.size!==350||outer.size!==38||separated.size!==38||pairs.size!==4)throw Error('上檐椽列不完整');
  for(const s of gaps.separatedInOriginal){
    const item=map.get(s.group), g=item.gap,o=outer.get(s.group);
    if(!g||g.lowerBound!==s.lowerBound||g.row!==item.r.id||g.physicalJoint!==null||
       separated.get(g.mirror)?.mirror!==s.group||!o||!o.outer.includes(o.guide))throw Error('缺少相对档位 '+s.group);
    const opp=map.get(g.peer);
    if(!opp||opp.r.id!==item.c.crossRow||opp.p.station!==item.p.station||item.p.family!==opp.p.family)
      throw Error('转向椽不属于同档 '+s.group);
    const q=length(exchange(doc,s.group,opp.p.low),item.p.low);
    summary.maxNeighbourError=Math.max(summary.maxNeighbourError,near(q,'同角低端'));
    const tip=o.fly[o.outer.indexOf(o.guide)];
    verifyPair(o.evidence[0],o.guide,tip);verifyPair(o.evidence[1],o.guide,o.trim);
    verifyPair(o.evidence[2],tip,o.trim);
    item.outer=o;
  }
  for(const c of pairs.values()) {
    verifyPair(c.hipObservation,c.hipBase,c.hip);
    verifyPair(c.purlinObservation,c.purlinBase,c.purlin);
  }
  function mount(group,m,kind) {
    const item=map.get(group);
    if(!item)return;
    const {axis,low,p}=item;
    if((p.section==='squareEnd'?'affineAxial':'endSloped')!==kind||item.bound)throw Error('共用椽材重复或错用 '+group);
    const eps=near(length(low,m.slice(12,15)),'椽档原点 '+group);
    const slope=near(length(axis,m.slice(8,11).map(x=>x/Math.hypot(...m.slice(8,11)))),'椽档方向 '+group);
    item.bound=true;
    summary.maxOriginError=Math.max(eps,summary.maxOriginError);
    summary.maxSlopeError=Math.max(slope,summary.maxSlopeError);
    summary.placements++;
  }
  function label(id){
    const item=map.get(id);
    if(!item)return courses.get(id)?.map(v=>v.cell.name+' · 位 '+(v.index+1)).join(' / ')||'';
    const {r,p}=item;
    return r.id+' · 第 '+p.station+' 档';
  }
  function caption(id) {
    const item=map.get(id);
    if(!item){
      const entries=courses.get(id);
      if(!entries)return '';
      const pair=entries[0].outside;
      return label(id)+(entries.length>1?' · 两坡共用一个来源组':pair.length?' · 外一排在 '+pair.join(' 与 ')+' 之间':'');
    }
    const {gap:g,c}=item;
    return label(id)+(g?
      ' · 原件留缝 ≥ '+fmt(g.lowerBound)+' · 同角换向 '+g.peer+'（同档参照）':
      ' · 同角斜材 '+c.hip+' · 槫 '+c.purlin+' · 原位排布');
  }
  function detail(id) {
    const item=map.get(id);
    if(!courses.has(id))return '';
    const lines=courses.get(id).map(({cell,index,outside})=>cell.name+' · 沿原档横坐标递增，第 '+(index+1)+'/'+cell.ids.length+' 位。'+
      (outside.length?'在外排 '+outside.join(' 与 ')+' 之间，只表示横向分档。':''));
    if(courses.get(id).length>1)lines.push('一组来源记录跨前后两坡，合显一次。');
    if(course.exceptions.includes(id))lines.push('中央档距有别于通常半档，保留原位。');
    if(!item)return lines.join('\n');
    const {r,p,gap:g,c,outer:o}=item;
    return [caption(id),...lines,'从角向内数，半排共 '+r.groups.length+' 档。轴向长度 '+fmt(p.length)+'，原档单位待证。',
      '同角山面第 1 档 '+c.hipBase+' 与角梁 '+c.hip+'，第 15 档 '+c.purlinBase+' 与槫 '+c.purlin+' 有相邻证据。',
      g?'同坡两侧参照 '+g.bracket.join('、')+'，左右镜位 '+g.mirror+'。转向同档的 16 个端点复算最大差 '+g.error.toExponential(3)+'。':'',
      o?'外排 '+o.outer.join('、')+' 对应飞子 '+o.fly.join('、')+'。其中 '+o.guide+' 与对应飞子及檐边 '+o.trim+' 有三方相邻记录。':'',
      g?'并排关系只说明定位。原档未见本段与其他组实接，间隔数字是原坐标下限。':''
    ].filter(Boolean).join('\n');
  }
  function nearby(id,also) {
    const {gap:g,outer:o,c}=map.get(id);
    return [...new Set([id,also,g.peer,...g.bracket,c.hip,c.hipBase,c.purlin,c.purlinBase,...o.outer,...o.fly,o.trim])];
  }
  function members(id) {
    if(!map.has(id)){
      const ids=new Set();
      for(const {cell} of courses.get(id))for(const i of [...cell.ids,...(cell.previous??[])])ids.add(i);
      return ids;
    }
    const {c}=map.get(id);
    const both=doc.rows.filter(r=>r.corner===c.corner);
    const result=new Set([c.hip,c.purlin]);
    for(const row of both)for(const k of row.groups){
      result.add(k);
      const o=outer.get(k);
      if(o)for(const i of [...o.outer,...o.fly,o.trim])result.add(i);
    }
    return result;
  }
  function assembly(id) {
    if(!courses.has(id))return null;
    const local=map.get(id);
    const side=local?.c.corner??courses.get(id)[0].cell.side;
    const direction=[side.startsWith('左')?-.7:side.startsWith('右')?.7:.24,1.32,side.includes('后')?-.9:.9];
    return {ids:members(id),direction,name:local?local.c.corner+'转角椽列':courses.get(id).map(u=>u.cell.name).join(' / '),
      button:local?'看同角':'看同排',detail:detail(id),caption:caption(id)};
  }
  return {map,summary,mount,separated,label,caption,detail,nearby,members,assembly,courses,lists};
}
