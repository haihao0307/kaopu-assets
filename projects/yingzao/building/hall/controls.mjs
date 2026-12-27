import {director} from './director.mjs';
import {relationshipIndex} from './relationships.mjs';
import {assemblyPanel} from './assembly-panel.mjs';
const el=id=>document.getElementById(id);
const number=n=>n.toLocaleString('en-US');
const swatches=['#606763','#909188','#787871','#bc673b','#8c4229','#c5b396','#975f38','#a94724',
 '#7a4a32','#d4a767','#bf793a','#b05538','#583725','#834727','#be8f50','#ac7237',
 '#c4834e','#6b3e25','#bd6b36','#a65e2a','#deab75','#7e3f26'];
const stateKeys=['stage','role','single','part'];
export function initAssembly(search) {
  const selected=search.has('stage')?Number(search.get('stage')):9;
  return {stage:Number.isInteger(selected)&&selected>=0&&selected<=9?selected:9,role:-1,single:false,
    picked:-1,part:-1,context:-1,cluster:null,variant:0,picking:false,allParts:true};
}
export function referenceState(ui,groups) {
  const info={};
  for (const key of stateKeys) info[key]=ui[key];
  if(!ui.allParts||ui.cluster) info.groups=groups;
  return info;
}
export function buildPanel({camera,orbit,Vector3,Box3,clip,state,data,members,refresh,fit,schedule,sync,pick,focus}) {
  const {seq,duplicate}=data;
  const start=el('play'), selector=el('role'), only=el('single'), stages=el('ladder'), current=el('stage-label'),
        note=el('stage-note'), mode=el('mode'),kind=el('kind'), inspect=el('hall-inspection'),color=el('hall-color'),
        panel=el('readout'), button=el('inspect-picked'), solo=el('solo'), roll=el('seed'), reset=el('reset');
  const all=new Set(Array.from({length:seq.role.length},(_,i)=>i)), groups=Array.from(all);
  let movie, drawKey='', frameSelection=null;
  const axis=el('axis-view'),joint=el('joint'),links=relationshipIndex(data,axis);
  const sub=assemblyPanel({choose:subassembly,display(ids,key,choice,refit){
    if(!(state.context>=2*total))return;
    const set=new Set([...ids].map(links.trace.canonical));
    state.cluster=set;state.scope=key;
    const selected=choice??state.context%total;
    update();showPick(selected);
    if(refit||state.focusGroup!==sub.active.ids){
      state.focusGroup=refit?set:sub.active.ids;
      focus(state.focusGroup,true);
    }
    sync();schedule();
  }});
  const trace=el('trace'),routePanel=el('route-panel'),routeItems=el('route-groups');
  function resetContext(){
    state.context=-1;state.cluster=null;state.scope='';state.focusGroup=null;axis.value='';sub.clear();
    routePanel.hidden=true;routeItems.replaceChildren();
    for(const o of axis.querySelectorAll('[data-span]'))o.remove();
  }
  function localView(key) {
    stop();restoreKinds();
    if(key<0){fit();update();sync();schedule();return;}
    const measure=links.describe(key);
    if(!measure)return;
    state.role=-1;state.single=false;state.stage=9;
    state.context=measure.key;state.cluster=links.related(measure.key);
    if(!Array.from(axis.options).some(o=>o.value===String(measure.key))) {
      const extra=new Option(measure.title,String(measure.key));extra.dataset.span='true';axis.add(extra);
    }
    axis.value=String(measure.key);
    inspect.value='orbit';
    update();showPick(measure.key);
    focus(state.cluster,true);sync();schedule();
  }
  const total=seq.stage.length;
  function subassembly(id) {
    const entry=links.assembly(id);
    if(!entry){localView(id);return;}
    stop();restoreKinds();
    state.role=-1;state.single=false;state.stage=9;
    state.context=2*total+id;state.cluster=entry.ids;state.focusGroup=entry.ids;
    inspect.value='orbit';
    if(!Array.from(axis.options).some(o=>o.value==='set'+id)){
      const extra=new Option(entry.name,'set'+id);
      extra.dataset.span='true';axis.add(extra);
    }
    axis.value='set'+id;
    sub.reveal(entry);
    update();showPick(id);focus(state.cluster,true,entry.direction);sync();schedule();
  }
  axis.onchange=()=>axis.value.startsWith('set')?subassembly(Number(axis.value.slice(3))):localView(axis.value===''?-1:Number(axis.value));
  function follow(id) {
    id=links.trace.canonical(id);
    const gap=links.roof.separated.get(id);
    const list=gap?[id,...gap.route]:links.trace.path(id);
    if(!list||list.length<2){localView(id);return;}
    stop();restoreKinds();
    state.role=-1;state.stage=9;state.single=false;
    // Keep the full path, including both the ground and the raised platform,
    // registered even when the user focuses on one of the bearings.
    state.context=seq.stage.length+id;
    state.cluster=new Set(list);
    inspect.value='orbit';
    const option=new Option(gap?'同档换向 · '+id+' 参照 '+gap.peer:'追溯 · '+id+' 至地盘',String(state.context));
    option.dataset.span='true';axis.add(option);axis.value=option.value;
    routePanel.toggleAttribute('data-peer',!!gap);
    routePanel.querySelector('span').textContent=gap?'首段仅同档换向，原位有缝':'同点与重叠关系，仅供读图，受力待证';
    for(const k of list) {
      const b=document.createElement('button');
      b.textContent=links.trace.label(k)+' '+k;
      if(gap?.peer===k)b.dataset.peer='true';
      b.dataset.group=String(k);
      b.title=links.trace.description(k);
      b.onclick=()=>{showPick(k);focus(k,false);};
      routeItems.append(b);
    }
    routePanel.hidden=false;
    update();showPick(id);focus(state.cluster,true);
    const local=new Set(list.filter(n=>n!==0&&n!==165));
    if(local.size>0)focus(local,false);
    sync();schedule();
  }
  const lookUp=(id,toGround=false,wholeSet=false)=>{
    if(!Number.isInteger(id)||id<0||id>=seq.stage.length)return;
    if(toGround)follow(id);else if(wholeSet)subassembly(id);else localView(id);
    window.scrollTo(0,0);
  };
  el('group-form').onsubmit=e=>{
    e.preventDefault();
    lookUp(el('group-id').valueAsNumber,e.submitter?.value==='route',e.submitter?.value==='set');
  };
  const controls=[];
  const labels=Array.from(seq.roles,r=>r.label);
  document.querySelector('h1').textContent=document.title;
  document.querySelector('header p').textContent='保留原作形体和摆放。组号沿用来源索引。木纹为 Wood Mother V26 显示配方，木种、原涂装及实物榫接待证。';
  document.querySelectorAll('.toolbar a[download]').forEach(a=>a.remove());
  el('hall-color-label').hidden=false;
  for(const s of seq.stages) {
    const b=document.createElement('button');
    b.type='button';b.title=s.label;b.textContent=(s.id+1)+' '+['台基','柱网','联系','副阶铺作','下架','下檐','殿身铺作','梁架','上檐','收檐'][s.id];
    b.setAttribute('aria-label','第 '+(1+s.id)+' 步，'+s.label);
    b.onclick=()=>{stop();change(s.id);};
    controls.push(b);stages.append(b);
  }
  const roleEntries=[];
  for (const role of seq.roles) {
    const option=new Option(role.label,String(role.id));
    selector.add(option);
    roleEntries.push(option);
    const b=document.createElement('button');
    b.type='button';b.textContent=role.label;b.style.setProperty('--swatch',swatches[role.id]);
    b.onclick=()=>{stop();roleSelect(state.role===role.id?-1:role.id);};
    b.dataset.role=String(role.id);el('palette').append(b);
  }
  function stop(){
    movie?.close();
    start.textContent=state.stage===9?'整殿演示':'从本步演示';
    start.setAttribute('aria-pressed','false');
  }
  function clearPick(){
    state.part=state.picked=-1;
    resetContext();
    panel.hidden=true;
  }
  function restoreKinds(){
    const was=kind.value!=='all'||mode.value!=='all'||state.part>=0||!!state.cluster;
    clearPick();state.allParts=true;
    if(was){kind.value='all';mode.value='all';mode.disabled=false;refresh();fit();}
  }
  function change(id){
    const prior=state.role, sc=state.single;
    restoreKinds();
    state.stage=Math.max(0,Math.min(seq.stages.length-1,id));
    if (prior>=0&&!groups.some(i=>seq.role[i]===prior&&(sc?seq.stage[i]===state.stage:seq.stage[i]<=state.stage))) state.role=-1;
    update(); schedule();sync();
  }
  function roleSelect(id){
    restoreKinds();state.role=id;
    if (id>=0) {
      const active=groups.filter(i=>seq.role[i]===id);
      if (!active.some(i=>state.single?seq.stage[i]===state.stage:seq.stage[i]<=state.stage)) {
        state.single=false;state.stage=9;
      }
    }
    update();schedule();sync();
  }
  function update() {
    const item=seq.stages[state.stage];
    current.textContent=String(1+item.id).padStart(2,'0')+'　'+item.label;
    note.textContent=item.detail;
    if(state.context>=2*total){
      current.textContent=sub.active?.name??links.assembly(state.context%total).name;
      note.textContent='按原位查看。可切换装配阶段，或按“整殿”返回。';
    }else if(state.context>=total){
      current.textContent='从构件读到地盘';
      note.textContent=routePanel.querySelector('span').textContent;
    }
    el('back').disabled=state.stage===0;
    el('next').disabled=state.stage===9;
    if(!movie?.active()) start.textContent=state.stage===9?'整殿演示':'从本步演示';
    for(let i=0;i<controls.length;i++) {
      controls[i].setAttribute('aria-pressed',String(!state.cluster&&i===state.stage));
      controls[i].classList.toggle('placed',!state.cluster&&!state.single&&i<state.stage);
    }
    selector.value=String(state.role);
    el('swatch').style.background=state.role<0?'linear-gradient(90deg,#8b4325 0 33%,#ce9254 33% 67%,#ded1ae 67%)':swatches[state.role];
    for(const b of el('palette').children)b.setAttribute('aria-pressed',String(Number(b.dataset.role)===state.role));
    only.checked=state.single;
    const mode=color.value.startsWith('wood-');
    el('hall-grain-scale').disabled=roll.disabled=!mode;
    el('palette').hidden=!mode;
    el('material-caption').textContent=mode?'按用途分色。换木纹只换种子。木种与工艺待证。':color.value==='gray'?'统一灰度检查轮廓。':'原站对整件使用一种橙红色。';
    const link=new URL(location.href);
    if(state.stage<9||state.single)link.searchParams.set('stage',String(state.stage));else link.searchParams.delete('stage');
    const trace=state.context>=total&&state.context<2*total,set=state.context>=2*total,group=state.context<0?null:state.context%total;
    if(group!==null)link.searchParams.set('group',String(group));else link.searchParams.delete('group');
    if(trace)link.searchParams.set('trace','1');else link.searchParams.delete('trace');
    if(set)link.searchParams.set('set','1');else link.searchParams.delete('set');
    if(link.href!==location.href)history.replaceState(null,'',link.href);
    if(window.parent!==window)window.parent.postMessage({type:'building-stage',stage:state.stage,group,trace,set},location.origin);
  }
  function viewInfo(batches) {
    const key=[state.stage,state.single,state.part,state.role,state.context,state.scope,kind.value,mode.value,el('family').value,state.roundColumns].join('/');
    if(drawKey===key)return frameSelection;
    drawKey=key;
    state.allParts=kind.value==='all'&&mode.value==='all';
    const ids=new Set();
    if (!state.allParts) {
      for(const b of batches) {
        const rs=mode.value==='all'?b.bindingRecords:[b.bindingRecords[b.start]];
        for(const r of rs) ids.add(r.id);
      }
    } else for(const id of groups) {
      if(state.cluster?!state.cluster.has(duplicate.get(id)??id):state.part>=0? (duplicate.get(id)??id)!==state.part :
       (state.single?seq.stage[id]!==state.stage:seq.stage[id]>state.stage)||(state.role>=0&&seq.role[id]!==state.role)) continue;
      ids.add(id);
    }
    const distinct=new Set(Array.from(ids,id=>duplicate.get(id)??id));
    // Show one copy even when checking a subset that omits its normal representative.
    state.subset=state.allParts?null:ids;
    state.maskKey=key;
    const summary=state.allParts?
      (state.cluster?(state.context>=2*total?'整组':routePanel.hidden?'关联构件':routePanel.hasAttribute('data-peer')?'同档参照':'追至地盘'):state.part>=0?'选中来源组 '+state.part:state.role>=0?labels[state.role]:state.single?'仅本步':'累计'):'形体检查';
    el('stats').textContent=summary+'　'+number(ids.size)+' 组'+(ids.size!==distinct.size?' · 同位合显 '+number(ids.size-distinct.size)+' 组':'');
    frameSelection={groups:ids.size,distinct:distinct.size,filter:referenceState(state,state.allParts&&!state.cluster?null:Array.from(ids))};
    return frameSelection;
  }
  function showPick(id) {
    if(!members.byGroup.has(id)){
      if(state.cluster){state.picked=-1;panel.hidden=true;}else clearPick();
      schedule();return;
    }
    stop();state.picked=id;
    const row=members.byGroup.get(id)[0], role=seq.roles[row.role], at=seq.stages[row.stage], pos=row.origin;
    el('picked-name').textContent=role.label+' · 来源组 '+id;
    el('picked-text').textContent='第 '+(at.id+1)+' 步 '+at.label+'　'+members.byGroup.get(id).length+' 个函数域'+
      (role.material==='wood'?'　纹理种子 '+row.seed:'')+'　来源定位约 ('+[pos[0],-pos[2],pos[1]].map(x=>x.toFixed(2)).join(', ')+')';
    const canonical=links.trace.canonical(id);
    const assembly=links.assembly(canonical),gap=links.roof.separated.get(canonical);
    const setButton=el('set-view');
    setButton.hidden=!assembly||state.context>=2*total;
    if(assembly) {
      setButton.textContent=assembly.button;setButton.onclick=()=>subassembly(canonical);
    }
    el('group-id').value=id;
    el('picked-detail').textContent=[
      '来源组 '+id+' · 第 '+(at.id+1)+' 步 '+at.label+' · '+role.label+(role.material==='wood'?' · 木纹种子 '+row.seed:''),
      (id!==canonical?'与 '+canonical+' 同位合显':''),
      assembly?.detail,links.trace.description(id),links.trace.row(id),links.trace.allConnections(id),
      ...new Set(members.byGroup.get(id).map(r=>r.logical))
    ].filter(Boolean).join('\n');
    const relation=links.describe(id);
    joint.hidden=!relation&&!state.cluster;
    if(relation && (relation.key===id||state.cluster)){
      el('picked-text').textContent=relation.caption;
    }
    if(assembly&&(!links.trace.short.has(id)||state.context>=2*total))el('picked-text').textContent=assembly.caption;
    if(!routePanel.hidden){
      el('picked-text').textContent=gap?assembly.caption:links.trace.description(id);
      for(const b of routeItems.children){
        const active=Number(b.dataset.group)===canonical;
        b.setAttribute('aria-current',String(active));
        if(active)b.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }
    trace.hidden=!routePanel.hidden||canonical===0||(!links.trace.path(id)&&!gap);
    trace.textContent=gap?'借同档回看':'追到地盘';
    trace.onclick=()=>follow(id);
    joint.textContent=state.cluster?'还原整殿':links.trace.short.has(id)?'看同榀':!links.trace.path(id)?'看间隙':'看相邻件';
    joint.onclick=()=>localView(state.cluster?-1:relation.key);
    const matching=Array.from(el('column-contacts').querySelectorAll('option')).find(o=>Number(o.value)===id);
    const contact=el('picked-seat');
    contact.hidden=!matching;
    contact.onclick=()=>{
      const sel=matching.parentElement;sel.value=String(id);
      sel.dispatchEvent(new Event('change'));el('column-contacts').open=true;
      el('column-contacts').scrollIntoView({block:'nearest'});
    };
    panel.hidden=false;
    button.textContent='近看';
    button.onclick=()=>focus(id,false);
    solo.textContent=state.part<0?'单看':'放回整殿';
    solo.onclick=()=>{
      if(state.part<0){
        restoreKinds();state.picked=id;
        state.part=duplicate.get(id)??id;focus(id,true);showPick(id);
        update();
      } else {clearPick();fit();update();}
      sync();schedule();
    };
    schedule();
  }
  let down=null;
  el('canvas').addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;});
  el('canvas').addEventListener('pointerup',e=>{
    const from=down;down=null;if(movie?.active())return;
    if(from&&Math.hypot(e.clientX-from[0],e.clientY-from[1])<3) {
      const id=pick(e.clientX,e.clientY);
      if(id>=0||(state.part<0&&!state.cluster)) showPick(id);
    }
  });
  el('picked-close').onclick=()=>{if(state.part>=0||state.cluster){clearPick();fit();sync();}else clearPick();update();schedule();};
  el('back').onclick=()=>{stop();change(state.stage-1);};
  el('next').onclick=()=>{stop();change(state.stage+1);};
  movie=director({camera,orbit,Vector3,Box3,clip,state,data,members,fit,schedule,update,restoreKinds,start,inspect,stop});
  start.onclick=movie.toggle;
  reset.onclick=()=>{
    stop();state.single=false;state.role=-1;
    inspect.value='orbit';change(9);fit();sync();
  };
  only.onchange=()=>{stop();state.single=only.checked;change(state.stage);};
  selector.onchange=()=>{stop();roleSelect(Number(selector.value));};
  color.addEventListener('change',update);
  roll.onclick=()=>{state.variant=(state.variant+1)>>>0;roll.title='当前变化序号 '+state.variant;schedule();};
  el('seed-home').onclick=()=>{state.variant=0;schedule();};
  for(const e of [kind,mode,el('family')]) e.addEventListener('change',()=>{
    stop();state.role=-1;state.single=false;state.stage=9;clearPick();update();schedule();sync();
  });
  inspect.addEventListener('change',()=>{
    stop();if(state.part>=0||state.cluster)clearPick();
    if (!['front','rear','orbit','side','top'].includes(inspect.value)) {state.stage=9;state.single=false;state.role=-1;}
    update();fit();sync();
  });
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==parent)return;
    const d=e.data;
    if (d?.type==='building-stage-set'&&Number.isInteger(d.stage)&&d.stage>=0&&d.stage<=9) {
      stop();state.role=-1;state.single=false;change(d.stage);
    }
    if(d?.type==='building-group-set')lookUp(d.group,d.trace===true,d.set===true);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)movie.pause();});
  window.addEventListener('pagehide',stop);
  el('options-toggle').onclick=()=>{
    const p=el('display-options');
    p.hidden=!p.hidden;el('options-toggle').setAttribute('aria-expanded',String(!p.hidden));
    if(!p.hidden)p.scrollIntoView({block:'nearest'});
  };
  update();
  return {viewInfo,change,showPick,lookUp,links,movie};
}
