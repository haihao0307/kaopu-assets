import './KAOPU-HK-EN-ui.js';
import {fileSizes} from './file-sizes.mjs';
const $=s=>document.querySelector(s);
const css=document.createElement('style');
css.textContent=`
#mast{display:flex;align-items:center;gap:14px;padding:6px 14px;background:#20252b;color:white;min-height:39px;font:13px/1.4 "Microsoft YaHei",system-ui,sans-serif;flex-wrap:wrap;font-variant-numeric:tabular-nums}
#mast strong{font-size:18px;letter-spacing:.09em}
#mast b{font-size:14px}#telemetry small{font-size:12px;color:#d0d7dc}
#telemetry output{margin-left:auto;white-space:nowrap;color:#f1cb89}
#telemetry output::before{content:'●';margin-right:6px;font-size:10px}
#telemetry output.live{color:#90dfbf}
@media(max-width:770px){#mast{gap:4px 9px;padding:5px 9px}#telemetry small{font-size:10px}#mast strong{font-size:15px}#mast b{font-size:12px}}
#draw{height:max(340px,calc(100svh - var(--dock,155px)))!important;border:0;gap:0}
#ink32{background:transparent!important;pointer-events:none;position:absolute;inset:0 0 0 auto;width:clamp(84px,15vw,250px);text-shadow:0 1px 3px black}
#ink32>svg{filter:grayscale(1) invert(1) brightness(1.12) !important}
#basis{margin-left:auto;background:transparent;border:0;color:#e6c89e;padding:0 6px;font-size:12px}
#basis-info{padding:10px 16px;line-height:1.7;background:#191d20;color:#dfe3e6;font-size:13px}
#basis-info p{margin:.5em 0}#basis-info a{color:#e7c18a}#ink32 #heading{height:70%!important}
body>nav,#film32,body>footer{padding:6px 12px;gap:6px;font-size:13px}
body>nav select{max-width:48vw}
body:not(:has(#reference:not([hidden]))) #caption{display:none}
#mast+main:has(#stages){height:calc(100svh - var(--dock,65px))}
#stages.compare:after{display:none}
#label,#caption{color:#d5c6ac}
#draw~details{padding:6px 12px}
#stage{border:none;border-radius:0;height:max(350px,calc(100svh - var(--dock,110px)))!important}
body:has(#stage) main{padding:0}.view-bar,.handoff{padding-inline:12px}
.view-bar h2{display:none}#project{max-width:65vw}
.handoff details{border:0}
#mast{gap:10px;min-height:40px}
#mast strong{font-size:16px;letter-spacing:.04em}
#mast span{color:#c4cbd0;font-size:12px}
#mast b{color:#f2d29a}
#telemetry{padding:4px 12px;display:flex;flex-wrap:wrap;gap:4px 13px;align-items:center;font:12px/1.4 system-ui;color:#c7cfd2;background:#191d21;font-variant-numeric:tabular-nums}
#telemetry output{margin:0}
#telemetry small{font-size:11px}
#halls{display:flex;gap:5px}
#halls button{white-space:nowrap}
#halls button[aria-pressed=true],#run{color:#ffdb9d;background:#42372a;border-color:#ae8853}
.view-bar{gap:6px 10px;min-height:41px}
.view-bar select{font-size:12px;max-width:45vw}
.view-bar label{display:none}
#views[hidden]{display:none}
#basis-info #ink32{position:static;width:100%;height:320px}
#basis-info #ink32 #heading{height:100%!important}
body.showtime #stages,body.showtime #stages:has(.horizontal){grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}
#basis-info #cine{position:static;width:100%;padding:10px 0}
#basis-info #cine[hidden]{display:none}
#basis-info #original-ink>svg{height:270px}
@media(max-width:540px){#mast{gap:5px;padding-inline:8px}#mast strong{font-size:14px}#mast b{font-size:11px}#mast span{font-size:10px}#telemetry{gap:3px 8px;padding:3px 7px}#telemetry small{font-size:10px}.view-bar{padding:4px 7px;gap:4px}#project{max-width:43vw}.view-bar button{padding:4px 6px}}
`;
css.textContent+=`
#mast{--brand:clamp(17px,2.8vw,32px);display:flex;flex-wrap:nowrap;gap:clamp(6px,1.15vw,20px);padding:10px 1.5vw;white-space:nowrap}
#mast img{height:var(--brand);width:auto;display:block}
#mast strong,#mast span{color:#fff;line-height:1.16;font-size:var(--brand);letter-spacing:0;font-weight:700}
#mast b{margin-left:auto;font-size:clamp(13px,1.75vw,22px);text-overflow:ellipsis;overflow:hidden}
#ink32{display:flex;right:1%;width:clamp(65px,14vw,220px)}
#ink32>svg{animation:ink-reveal 1.7s ease both}
@keyframes ink-reveal{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}
@media(prefers-reduced-motion:reduce){#ink32>svg{animation:none}}
#mast+main:has(#stages){height:calc(100svh - var(--dock,85px))}
#library{color:#f5d297;text-decoration:none;font-size:13px;white-space:nowrap}
#library:hover{text-decoration:underline}
`;
css.textContent+=`#mast{--brand:clamp(22px,2vw,30px);min-height:48px;box-sizing:border-box;gap:14px;padding:4px 14px;background:#1e252b;border-bottom:1px solid #39434a}
#mast strong{font:700 22px/1.1 "Microsoft JhengHei",system-ui;letter-spacing:.05em;border-left:1px solid #586169;padding-left:14px}
#mast span{color:#c6d0d7;font:500 14px/1.2 system-ui}
#mast b{font-size:14px;margin:0}
#mast a#library{margin:0;padding:10px 8px 7px;border-bottom:3px solid #f6c264;color:#f8f9fa;font-weight:600;font-size:14px}
#mast #telemetry{display:flex;align-items:center;flex-wrap:nowrap;margin-left:auto;background:none;gap:12px;padding:0;font-size:12px}
#mast #telemetry output{color:#cce4dd;background:#2a3b3e;border:1px solid #496865;padding:3px 10px;border-radius:4px}
#mast #telemetry small{font-size:12px}
#mast #telemetry output:before{display:none}
#mast #telemetry output.live{color:#92efd3}
#mast .projects{border:1px solid #49575c;border-radius:4px;padding:5px 9px;background:#2b333b;color:#f2e0bd;font-size:12px}
body.inBook .view-bar{display:none}
body.inBook.showProjects .view-bar{display:flex;position:fixed;inset:48px 0 auto;z-index:7;background:#23292e;padding:12px;border-bottom:1px solid #43525b}
body.inBook .view-bar button[data-view=film]{display:none}
@media(max-width:1160px){#mast{gap:9px}#mast #telemetry small{font-size:11px}#mast #telemetry{gap:6px}#mast b{display:none}}
@media(max-width:975px){#mast #telemetry small{display:none}}
@media(max-width:720px){#mast span,#mast #telemetry{display:none}#mast strong{font-size:17px}#mast{gap:6px;padding:4px 6px}#mast a#library{font-size:12px;margin-left:auto}#mast .projects{font-size:11px}}
@media(max-width:480px){#mast a#library{max-width:6.1em;overflow:hidden}#mast strong{padding-left:6px}#mast .projects{padding:4px}}
`;
css.textContent+='#telemetry small{display:none!important}';document.head.append(css);
const shell=document.querySelector('#view-title')&&$('#stage'),inner=parent!==window&&parent.document.querySelector('#stage');
const mast=document.createElement('div');mast.id='mast';
mast.innerHTML='<img alt="靠譜 · KAOPU"><strong>營造法式</strong><span>Building Standards</span><b></b>';
mast.firstChild.src=new URL('./KAOPULOGO-vector.svg',import.meta.url);
const telemetry=document.createElement('div');telemetry.id='telemetry';
telemetry.innerHTML='<output></output><small></small><small></small>';
const [entry,pack]=telemetry.querySelectorAll('small'),meter=telemetry.querySelector('output');
const zip=fileSizes.archiveBytes;
if(zip)pack.textContent='完整離線包 · ZIP '+(zip/1024).toFixed(3)+' KB';
else if(fileSizes.offlineBytes)pack.textContent='解壓後 · Unpacked '+(fileSizes.offlineBytes/1024).toFixed(3)+' KB';
if(!inner){
 document.body.prepend(mast);
 if(!shell){
  const back=document.createElement('a');back.id='library';back.href=new URL('./index.html#mainHall/book',import.meta.url);back.textContent='← 木建筑总台';
  ($('#draw')?$('footer'):$('.quick-actions')).append(back);
 }
}
function update({name,size,fps,active}){
 mast.querySelector('b').textContent=name.replace(/^[营營]造法式 · /,'');entry.textContent=size;
 meter.textContent=(active?'播放中':'静止')+'　'+(fps||'—')+' FPS';
 meter.classList.toggle('live',active);
}
function fit(...nodes){
 const measure=()=>document.documentElement.style.setProperty('--dock',Math.ceil(nodes.reduce((s,n)=>s+(n?.getBoundingClientRect().height||0),0))+'px');
 const observer=new ResizeObserver(()=>requestAnimationFrame(measure));for(const n of nodes)if(n)observer.observe(n);measure();
}
if(shell){
 const controls=$('.view-bar');
 const library=document.createElement('a');library.id='library';library.href='#mainHall/book';library.textContent='木建築總台 · Timber';
 const projects=document.createElement('button');projects.className='projects';projects.textContent='項目 · Projects';
 function menu(open){document.body.classList.toggle('showProjects',open);projects.setAttribute('aria-expanded',String(open))}
 function markLibrary(){
  const book=location.hash.startsWith('#mainHall/book');
  document.body.classList.toggle('inBook',book);menu(false);projects.hidden=!book;
  if(book)update({name:'',size:'入口 · Entry '+fileSizes[location.pathname.endsWith('index.HK-EN.html')?'index.HK-EN.html':'index.html'].toLocaleString('en-US')+' B'});
 }
 mast.querySelector('span').after(library);
 mast.append(telemetry,projects);
 projects.onclick=()=>menu(!document.body.classList.contains('showProjects'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
 window.addEventListener('blur',()=>{if(document.activeElement?.tagName==='IFRAME')menu(false)});
 library.onclick=()=>{const d=shell.querySelector('iframe')?.contentDocument;if(location.hash==='#mainHall/book')d?.querySelector('button[data-tab="6"]')?.click()};
 addEventListener('hashchange',markLibrary);markLibrary();
 controls.prepend($('.bar label'));$('.bar').remove();shell.after(controls);
 $('.handoff details summary').after($('#scope'));
 shell.addEventListener('load',e=>{
  if(e.target.tagName!=='IFRAME')return;
  const doc=e.target.contentDocument,main=doc?.querySelector('main#draw');
  if(!main||doc.getElementById('mast')||doc.getElementById('ink32')||doc.querySelector('script[src*="grain-view"]'))return;
  const nav=doc.querySelector('body>nav'),head=doc.querySelector('body>header');
  if(nav&&nav.parentNode===main.parentNode){main.after(nav);if(head)nav.after(head)}
 },true);
 const reset=()=>update({name:location.hash.startsWith('#mainHall/book')?'':$('#view-title').textContent,size:'工作台入口 · '+fileSizes[location.pathname.endsWith('index.HK-EN.html')?'index.HK-EN.html':'index.html'].toLocaleString('en-US')+' B'});
 new MutationObserver(reset).observe($('#view-title'),{childList:true});reset();
 addEventListener('message',e=>{if(e.source===shell.querySelector('iframe')?.contentWindow&&e.origin===location.origin&&e.data?.kind==='yz-meter')update({...e.data,size:'入口 '+fileSizes[location.pathname.endsWith('index.HK-EN.html')?'index.HK-EN.html':'index.html'].toLocaleString('en-US')+' B　'+e.data.size})});
 addEventListener('message',e=>{
   if(e.origin!==location.origin||e.data?.kind!=='yz-fit-meter')return;
   const f=shell.querySelector('iframe');
   if(e.source!==f?.contentWindow&&e.source!==f?.contentDocument?.querySelector('.woodStudio iframe')?.contentWindow)return;
   meter.textContent=(e.data.active?'播放中':'静止')+'　'+(e.data.fps||'—')+' FPS';
   meter.classList.toggle('live',!!e.data.active);
 });
 fit(mast,controls);
}else{
 const draw=$('#draw'),foot=$('footer');
 if(draw){
  const nav=$('nav');nav.prepend($('#plate'));$('header').hidden=true;$('header').style.display='none';nav.before(draw);
  foot.prepend($('#label'),$('#caption'));$('#checks').prepend($('#fact'),$('#facts'));
  if($('#guide'))$('#checks').append($('#guide'));$('#checks summary').after($('#facts'),$('#fact'));$('#checks summary').textContent='侧样柱距与承件记录';
  if($('#ink32')){
   const info=$('details');info.querySelector('summary').textContent='图本与依据';
   $('#ink32').replaceChildren($('#heading'),$('#notes'));
   const p=document.createElement('p');p.textContent='影宋朱絲欄鈔本 · 图 32 为单榀侧样。整架以图 30 七间双槽地盘、图 31-1 四阿剖架配合图 32 推演，西端镜像，副阶柱距按剖架取值，转角收椽和接头待核。图 31-1 柱 5995 及镜像的柱头标高差约 0.267，单位待考。';info.querySelector('summary').after(p);
   basis(info,foot);
  }
  if(!inner)mast.append(telemetry);
  fit(mast,nav,$('#film32'),foot);
 }else if(!inner){
  mast.append(telemetry);
  fit(mast);
 }
 let last=performance.now(),prev=0;
 function sample(){
  const s=globalThis.__section, now=performance.now(),count=s?.frame||globalThis.yzFrames||0;
  const active=draw?$('#run')?.textContent?.match(/^(暂停|暫停)/)!=null:$('#play')?.getAttribute('aria-pressed')==='true';
  const msg={kind:'yz-meter',active,fps:count-prev>1&&now-last>200?Math.round((count-prev)*1000/(now-last)):0,
   name:!$('#ink32')&&s?.plate?$('#plate').selectedOptions[0]?.textContent:s?.whole?'殿八副六':s?.plate==='32'?'殿八副六 · 草架侧样':s?.plate?$('#plate').selectedOptions[0]?.textContent:'殿七副五',
   size:(s?.whole?'七间整架推演　':'')+'演示入口 · '+document.title.split(' · ').at(-1)};
  last=now;prev=count;
  if(inner)parent.postMessage(msg,location.origin);else update(msg);
 }
 sample();setInterval(sample,650);
}

export function basis(info,dock){
 const button=document.createElement('button');
 button.id='basis';button.textContent='图本与依据';button.setAttribute('aria-expanded','false');
 const body=document.createElement('div');body.id='basis-info';body.hidden=true;
 info.querySelector('summary').remove();body.append(...info.childNodes);info.replaceWith(body);
 const attribution=document.createElement('p');
 attribution.textContent='画面题字取自国家图书馆藏影宋朱丝栏钞本。李诫编修，书手未详。';
 body.append(attribution);
 dock.append(button);button.setAttribute('aria-controls',body.id);
 button.onclick=()=>{
  body.hidden=!body.hidden;button.setAttribute('aria-expanded',String(!body.hidden));
  if(!body.hidden)body.scrollIntoView({block:'nearest'});
  else document.scrollingElement.scrollTop=0;
 };
 return body;
}
