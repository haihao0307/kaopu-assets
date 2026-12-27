export const items=['02-1-1','20-2','14-1','14-2','14-3','key-2','key-3','key-4','02-1-2','02-1-3','02-2','02-3','02-4','02-5','02-6','03-1-1','03-1-2','03-2-1','03-2-2','03-2-3','03-2-4','03-3-1','03-4','04-1','04-2','11','19-0','20-1-1','20-1-2','20-3','21','22-1','22-2','22-3','23','24-1','24-2','24-3','25-1','25-3','01-1','01-2','05-1','05-2','05-3','05-4','05-5','05-6','06-1','06-2','07-1','07-2','08-1','08-2','09-1','09-2','10-1','10-2','10-3','10-4','10-5','12-1','12-2','13-1','13-2','13-3','15-1','15-2','16-1','16-2','17-1','18-1'];
export const keyTitles={'key-2':'兩段合','key-3':'三段合','key-4':'四段合'};
export function study({grid,tools,button,node,link,reader,data,people}){
 grid.className='folio';
 if(people){
  const studio=node(grid,'div',null,'woodStudio');
  const frame=node(studio,'iframe');frame.title='梁思成圖樣 · 靠譜木構 · Timber details · 2,596 B';

  const tabs=node(studio,'div',null,'tools');
  const mark=id=>{for(const tab of tabs.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab.dataset.plate===id))};
  const jump=link(tabs,'獨立查看 · Open · 2,596 B','../details/wood.html?plate=02-1-1');
  const family=id=>/^(0[1-4])-/.test(id)?'details':/^(0[5-9]|1[0-8])(-|$)/.test(id)?'brackets':'joinery';
  function reflect(initial=false){
   const id=(initial!==true&&frame.contentDocument?.querySelector('#plate')?.value)||new URL(frame.src).searchParams.get('plate');
   if(!id)return;mark(id);
   const slot=frame.contentDocument?.querySelector('#scope')?.value?.match(/^joint-(\d+)$/);
   const edition=frame.contentDocument?.querySelector('.ink-choice')?.value;
   jump.href='../'+family(id)+'/wood.html?plate='+encodeURIComponent(id)+(slot?'&joint='+(1+Number(slot[1])):'');
   const bytes=family(id)==='details'?'2,596':family(id)==='brackets'?'2,774':'2,373';
   jump.textContent='獨立查看 · Open · '+bytes+' B';
   frame.title='靠譜木構 · Timber details · '+bytes+' B';
  }
  const wanted=new URLSearchParams(location.search).get('plate'),first=items.includes(wanted)?wanted:'02-1-1';
  frame.src='../'+family(first)+'/wood.html?plate='+encodeURIComponent(first)+'&study=1';
  for(const id of items){
   const r=data.digital.find(a=>a[0]===id)||[id,keyTitles[id]];
   const tab=button(tabs,'',()=>{
    const select=frame.contentDocument?.querySelector('#plate');
    if(!select||![...select.options].some(o=>o.value===id)){
     frame.src='../'+family(id)+'/wood.html?plate='+encodeURIComponent(id)+'&study=1';return;
    }
    select.value=id;select.dispatchEvent(new Event('change'));reflect();
   });
   tab.dataset.plate=id;tab.title=id+' · '+r[1];
   const img=node(tab,'img');img.onerror=function(){this.onerror=null;this.src='./views/'+id+'.webp'};img.src='./wood/'+id+'.webp';img.alt=r[1];
   node(tab,'span',({'14-1':'絞割栱昂','14-2':'五鋪作卯口','14-3':'鋪作合樣','03-1-1':'方櫨枓','03-1-2':'角柱櫨枓','03-2-1':'十字口','03-2-2':'順身口','03-2-3':'交栿枓','03-2-4':'騎昂枓','03-3-1':'齊心枓','02-1-2':'騎槽檐栱','02-1-3':'丁頭栱','19-0':'梁栿','20-1-1':'闌額','20-1-2':'柱側腳','20-2':'卯口','20-3':'殺梭柱'})[id]||(id.match(/^(0[5-9]|1[023578])-/)&&r[1].length>8?id+' '+r[1].slice(0,6)+'…':r[1].split('(')[0]));
  }
  tabs.append(jump);mark(first);
  if(wanted)requestAnimationFrame(()=>tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'}));
  const gallery=node(grid,'details');node(gallery,'summary','榫卯與木作 · 72 組圖覽 · Joint & timber studies');
  const all=node(gallery,'div');
  all.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(144px,1fr));gap:7px;padding:12px';
  for(const b of tabs.querySelectorAll('button')){
   const item=b.cloneNode(true);item.querySelector('img').onerror=b.querySelector('img').onerror;item.removeAttribute('aria-pressed');
   item.style.cssText='display:grid;gap:4px;padding:6px;text-align:left;color:#f3e7cf;background:#292d30;border:1px solid #414749;cursor:pointer';
   item.querySelector('img').style.cssText='width:100%;height:105px;object-fit:contain;background:#25272a';
   item.onclick=()=>{b.click();gallery.open=false;b.scrollIntoView({block:'nearest',inline:'center'});document.scrollingElement.scrollTop=0};
   all.append(item);
  }
  frame.onload=()=>{
   const doc=frame.contentDocument;
   if(!doc)return;
   
   reflect(true);
   const css=doc.createElement('style');
   css.textContent='body{margin:0}body>header,body>footer,#fact,body>details,#mast,#telemetry,#library,#guide{display:none!important}body>nav{gap:5px;padding:4px 8px;display:flex;flex-wrap:wrap}body>nav :is(select,button){font-size:12px;padding:5px;max-width:21vw}#draw{height:calc(100svh - var(--controls,70px))!important;min-height:280px}#woodNotes{padding:7px 10px;font-size:13px}';
   doc.head.append(css);
   const bar=doc.querySelector('nav');
   if(bar)doc.querySelector('#draw')?.after(bar);
   if(bar)new ResizeObserver(()=>doc.documentElement.style.setProperty('--controls',Math.ceil(bar.getBoundingClientRect().height+4)+'px')).observe(bar);
   doc.addEventListener('change',e=>{if(e.target.matches('#scope,.ink-choice'))reflect()});
   doc.querySelector('#reset')?.addEventListener('click',()=>queueMicrotask(()=>reflect()));
   doc.querySelector('#plate')?.addEventListener('change',()=>setTimeout(()=>reflect(),250));


  };
  const open=document.createElement('button');
  open.className='open-grid';open.textContent='▦  72 圖 · All';open.onclick=()=>{gallery.open=true;gallery.scrollTop=0};
  studio.append(open);
  tabs.addEventListener('wheel',e=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){tabs.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
  gallery.querySelector('summary').textContent='×　榫卯與木作 · 72 組圖覽 · Close';
  gallery.addEventListener('keydown',e=>{if(e.key==='Escape')gallery.open=false});
 }
}
