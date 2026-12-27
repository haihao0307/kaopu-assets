import {heading,lettering,reading} from './clear.mjs';
export function standaloneLayout(){
 const bar=document.querySelector('body>nav'),draw=document.querySelector('#draw'),head=document.querySelector('body>header');
 if(window!==top||!bar||!draw||!head||bar.dataset.inkLayout)return;
 bar.dataset.inkLayout='1';
 draw.after(bar);
 const resize=new ResizeObserver(()=>{
  draw.style.height='calc(100svh - '+Math.ceil(head.offsetHeight+bar.offsetHeight+2)+'px)';
 });
 resize.observe(bar);resize.observe(head);
 if(!document.querySelector('script[src*="KAOPU-HK-EN-ui"]')){
  const labels=document.createElement('script');
  labels.src=new URL('../KAOPU-HK-EN-ui.js',import.meta.url).href;document.head.append(labels);
 }
}
export function insertInk(note,id,n){
 standaloneLayout();
 const clear=!!heading(id);
 if(clear)lettering();
 if(!clear)return;
 const original=id==='20-2',mode='clear';
 let dialog;
 const field=document.createElement('div');
 field.className='ink-field';field.setAttribute('role','button');field.tabIndex=0;
 field.title='放大註字 · Enlarge lettering';field.style.cssText='cursor:zoom-in;margin:auto';
 note.querySelector('.drawing-note').append(field);
 const chosen=()=>Number(document.getElementById('scope')?.value.match(/^joint-(\d+)$/)?.[1]??-1);
 const build=(host,choice,zoom=false)=>reading(host,id,zoom,chosen());
 const fit=()=>{field.style.maxWidth='none'};

 const bar=document.querySelector('nav');
 const pen=document.createElement('select');pen.className='pen-choice';
 pen.title='書風研究 · Handwriting studies';
 pen.setAttribute('aria-label',pen.title);
 for(const [key,label] of Object.entries({Reading:'圖版體 · Plate',Grid:'梁思成書風研究 · Liang',Letter:'林徽因書風研究 · Lin',Appendix:'饒星舫書風研究 · Rao'}))pen.add(new Option(label,key));
 try{pen.value=localStorage.getItem('yz.plate.pen')||'Reading'}catch{}
 if(pen.selectedIndex<0)pen.value='Reading';
 const applyPen=()=>{
  document.documentElement.style.setProperty('--yz-pen','Plate'+pen.value);
  document.fonts.ready.then(()=>{if(field.isConnected)fit()});
 };
 pen.onchange=()=>{
  try{localStorage.setItem('yz.plate.pen',pen.value)}catch{}
  applyPen();refresh();document.dispatchEvent(new Event('plate-writing'));
 };
 if(bar){bar.querySelector('.pen-choice')?.remove();bar.insertBefore(pen,bar.querySelector('.fit-study'))}
 applyPen();
 const refresh=()=>{
  build(field,mode);
  const label=note.querySelector('.ink-author')||document.createElement('small');
  label.className='ink-author';
  label.textContent=n?'據梁思成圖樣 · 圖 '+n+' · 節錄重寫 / Redrawn':'卷三十 · 節錄重寫 / Redrawn';
  label.title=label.textContent;
  if(pen.value!=='Reading')label.textContent=(n?'圖 '+n:'卷三十')+' · '+pen.selectedOptions[0].textContent.split(' · ')[0]+' · Style study';
  label.style.cssText='display:block;margin:8px 0;text-align:center;font:12px/1.5 system-ui;color:#c1c7ca';
  field.after(label);
 };
 note._joint&&note.removeEventListener('joint-change',note._joint);
 note._joint=()=>{if(field.isConnected&&original)refresh()};
 note.addEventListener('joint-change',note._joint);
 refresh();
 field.onclick=()=>{
  dialog=document.createElement('dialog');dialog.className='yz-sheet';
  dialog.style.cssText='border:0;overflow:hidden;flex-direction:column';
  const bar=document.createElement('div'),scroller=document.createElement('article'),holder=document.createElement('section');
  scroller.style.cssText='overflow:auto;min-height:0;flex:1';
  holder.className='drawing-note';holder.style.cssText='margin:auto;display:flow-root;position:relative';
  const tools=(txt,fn)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=fn;bar.append(b);return b};
  const caption=document.createElement('small'),choices={};
  let choice=mode,size=1;
  const display=()=>{
   build(holder,choice,true);
   holder.style.width='min('+90*size+'%,'+Math.round(size*840)+'px)';
   caption.textContent=pen.value==='Reading'?'節錄重寫 · Redrawn':pen.selectedOptions[0].textContent.split(' · ')[0]+' · Style study';
  };
  tools('−',()=>{size=Math.max(.5,size-.25);display()});tools('＋',()=>{size=Math.min(4,size+.25);display()});
  tools('關閉 · Close',()=>dialog.close());
  scroller.append(holder);dialog.append(scroller,bar);bar.append(caption);
  bar.style.cssText='background:#25272a;padding:10px;margin:0';
  document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();dialog.style.display='flex';display();
 };
 field.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();field.click()}};
}
