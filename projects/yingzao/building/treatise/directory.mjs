import {study} from './studies.mjs';
import {gallery} from './gallery.mjs';
import '../KAOPU-HK-EN-ui.js';
const data=await fetch('./register.json').then(r=>r.json());
const $=s=>document.querySelector(s);
const style=document.createElement('style');
style.textContent=`
body{max-width:1440px;padding:12px clamp(10px,2vw,32px);margin:auto}
body>header{display:none}
#libraryHome{font:14px/1.55 "Microsoft YaHei",sans-serif;color:#ecece7}
#libraryHome nav,#libraryHome .tools{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:10px 0}
#libraryHome :is(a,button,select,input){background:#262c30;color:#e9ebe9;padding:6px 10px;border:1px solid #465057;border-radius:5px;text-decoration:none;font:inherit;cursor:pointer;max-width:100%;box-sizing:border-box}
#libraryHome :is(button,a):hover,#libraryHome [aria-pressed=true]{background:#443927;color:#f8d79d;border-color:#bd985f}
#libraryHome .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(236px,100%),1fr));gap:8px}
#libraryHome .grid>*{text-align:left;min-width:0;padding:12px}
#libraryHome small{display:block;color:#b7c1c5;font-size:12px;margin-top:6px}
#libraryHome .row{background:#21272b;border-radius:6px}
#libraryHome .row a{display:inline-block;margin:8px 6px 0 0;font-size:12px}
#libraryHome img{display:block;max-width:100%;max-height:68vh;margin:auto}
#libraryHome .sheet{overflow:auto;max-height:72vh}
#libraryHome .large img{max-width:none;max-height:none}
#libraryHome [hidden]{display:none!important}
#libraryHome h2{font-size:17px;margin:0;padding:0;border:0}
#libraryHome input{width:10em}
#libraryHome input[type=number]{width:5.5em}
#libraryHome #notice{color:#bac5cb}
`;
style.textContent+=`#libraryHome .woodStudio iframe{display:block;width:100%;height:max(410px,calc(100svh - 198px));border:0;background:#25272a}
#libraryHome .woodStudio .tools{margin:4px 0;flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding-bottom:5px}
#libraryHome .woodStudio button{flex:0 0 auto;white-space:nowrap;display:flex;align-items:center;gap:6px;font-size:13px;padding:3px 9px 3px 3px}
#libraryHome .woodStudio img{width:60px;height:38px;object-fit:contain}
#libraryHome .woodStudio a{font-size:12px;padding:5px;margin-left:auto}
#libraryHome .folio summary{color:#e4cb9e;cursor:pointer}
#libraryHome .folio h2{font:600 16px system-ui;color:#efcd92;margin:14px 0 10px}
#libraryHome .folio article{display:inline-block;width:calc(50% - 12px);margin:6px;vertical-align:top;border-radius:8px}
#libraryHome .ledger{display:flex;justify-content:space-between;border-bottom:1px solid #475055;padding:6px}
#libraryHome .folio a{display:inline-block;margin:10px 0}
#libraryHome .desk{display:grid;grid-template-columns:minmax(0,1fr) minmax(165px,21%);gap:18px}
#libraryHome .desk img{margin:0 auto}
#libraryHome .desk .sheet{max-height:65vh}
@media(max-width:670px){#libraryHome .desk{display:block}#libraryHome .folio article{width:100%;margin:4px 0}}
#libraryHome .pictures section{display:block}
#libraryHome .pictures article{padding:0}
#libraryHome .pictures h2{font-family:inherit;letter-spacing:.025em}
#libraryHome nav button{font-size:13px;padding:5px 8px}
#libraryHome .pictures .triplet:not(:has([data-match]:not([hidden]))){display:none}
#libraryHome .filters{display:flex;flex-wrap:wrap;gap:5px}
#libraryHome .filters button{font-size:12px;padding:4px 9px}
#libraryHome .tools:has(.filters){gap:6px}
#libraryHome .tools input[type=search]{width:145px;padding:4px 8px;font-size:13px}
#libraryHome output{font:12px system-ui;color:#b2bfca}
#libraryHome .pictures h2{padding:10px 0 8px;font-size:14px;color:#efd19f;font-weight:500}
#libraryHome .tiles,#libraryHome .triplet{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(205px,100%),1fr));gap:10px}
#libraryHome .tiles.studies{grid-template-columns:repeat(5,minmax(0,1fr))}#libraryHome .studies img{height:120px}#libraryHome .tiles.films{grid-template-columns:repeat(2,minmax(0,1fr))}
#libraryHome .tiles.compare{grid-template-columns:1fr}
#libraryHome .triplet{grid-template-columns:repeat(3,minmax(0,1fr))}
#libraryHome .tiles article,#libraryHome .films a{background:#303438;border-radius:8px;border:1px solid #454b4f;overflow:hidden;min-width:0}
#libraryHome .tiles article:hover,#libraryHome .films a:hover{border-color:#d6ae75}
#libraryHome .tiles a.picture{display:block;padding:0;background:#303438}
#libraryHome article a.picture{border:0}
#libraryHome .picture:focus-visible{outline:2px solid #ffdc94;outline-offset:-3px}
#libraryHome .picture img{width:100%;height:clamp(125px,12vw,175px);object-fit:contain;background:#25272a}
#libraryHome .films img{height:clamp(100px,16vw,228px)}
#libraryHome .picture div,#libraryHome .caption{display:flex;gap:9px;align-items:baseline;padding:7px 11px}
#libraryHome .picture b,#libraryHome .films span{color:#ffce87;font:600 13px system-ui;white-space:nowrap}
#libraryHome .films div,#libraryHome .caption{justify-content:space-between}
#libraryHome .films strong{font-size:17px}
#libraryHome .caption{padding-top:0;color:#b2bec5;font-size:12px;flex-wrap:wrap}
#libraryHome .caption a{background:none;color:#ddd0b1;border:0;padding:3px 0}
#libraryHome article small{padding:0 10px 6px}
#libraryHome .tiles.scans{grid-template-columns:repeat(auto-fill,minmax(145px,1fr))}
#libraryHome .scans img{width:100%;height:170px;object-fit:contain}
#libraryHome .pictures[data-empty=yes]::before{content:"沒有符合的圖樣 · No matches"}
@media(max-width:660px){#libraryHome .triplet{grid-template-columns:1fr}#libraryHome .films div{flex-wrap:wrap}#libraryHome .tiles:not(.compare,.films){grid-template-columns:repeat(2,minmax(0,1fr))}}`;
style.textContent+=`
body{padding:0;max-width:none;background:#25272a}
#libraryHome nav{position:sticky;bottom:0;z-index:4;flex-wrap:nowrap;white-space:nowrap;overflow-x:auto;margin:0;background:#202529;padding:5px 8px;gap:4px}
#libraryHome nav button{border:0;padding:5px 8px;font-size:12px}
#libraryHome .woodStudio iframe{height:max(405px,calc(100svh - 120px))}
#libraryHome .woodStudio .tools{padding:3px 9px;margin:0}
#libraryHome .woodStudio button{border-color:transparent}
#libraryHome .woodStudio button[aria-pressed=true]{border-color:#c9a765}
#libraryHome .folio>details{margin:4px 12px}
#libraryHome .folio>details:not([open]){font-size:12px}
#libraryHome #notice:empty,#libraryHome .tools:empty{display:none}
`;
style.textContent+=`
#libraryHome:has(.woodStudio) nav{margin:0;padding:3px 8px;min-height:34px;box-sizing:border-box;scrollbar-width:thin}
#libraryHome:has(.woodStudio) nav button{font-size:12px;white-space:nowrap;flex-shrink:0}
#libraryHome .woodStudio{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) 62px;height:calc(100svh - var(--book-nav,38px));background:#22282e}
#libraryHome .woodStudio iframe{grid-column:1/-1;height:100%;min-height:0}
#libraryHome .woodStudio .tools{margin:0;gap:5px;min-width:0;scrollbar-width:thin;scrollbar-color:#657077 #242a2e;padding:3px 8px}
#libraryHome .woodStudio .tools button{border-radius:4px;border:1px solid #424a50;padding:3px 8px 3px 3px;background:#262c30;gap:4px;font-size:13px}
#libraryHome .woodStudio .tools button[aria-pressed=true]{border-color:#e4b55f;background:#41382b}
#libraryHome .woodStudio .tools img{width:67px;height:41px;object-fit:contain;flex:none;margin:0}
#libraryHome .woodStudio .tools a{margin:0}
#libraryHome .woodStudio .open-grid{margin:6px 8px 8px 4px;border:1px solid #5a6269;color:#f9db9e;padding:6px 12px}
#libraryHome .woodStudio~details{margin:0;position:absolute;width:100%;background:#242a2e}
#libraryHome .woodStudio~details:not([open]){height:0;overflow:hidden}
#libraryHome .woodStudio~details[open]{position:fixed;inset:0 0 35px;z-index:6;overflow:auto}
#libraryHome .woodStudio~details summary{position:sticky;top:0;padding:12px;background:#252b31;z-index:2}
#libraryHome:has(.woodStudio) #notice{display:none}
`;
document.head.append(style);
const host=document.createElement('div');host.id='libraryHome';document.body.prepend(host);
const node=(p,tag,text,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;p.append(e);return e};
function button(p,text,fn){const b=node(p,'button',text);b.onclick=fn;return b}
function link(p,text,href,target='_top'){const l=node(p,'a',text);l.href=href;l.target=target;l.rel='noopener';return l}
const nav=node(host,'nav'),tools=node(host,'div',null,'tools'),content=node(host,'div'),notice=node(host,'p',null);
new ResizeObserver(()=>host.style.setProperty('--book-nav',Math.ceil(nav.getBoundingClientRect().height)+'px')).observe(nav);
notice.id='notice';
const base='../index.html#';
const index=t=>base+t.split('#').at(-1);
const entries={6:'圖覽 · Gallery',9:'榫卯與圖註 · Joints',3:'構件目錄 · Members'};
function show(tab){
 host.append(nav);document.body.append(host);
 tools.hidden=false;tools.replaceChildren();content.replaceChildren();notice.textContent='';
 document.querySelector('main').hidden=tab!==5;
 if(tab===5)document.querySelector('main').after(host);
 Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab));
 const grid=node(content,'div',null,'grid');
 function search(){
  const input=node(tools,'input');input.type='search';input.placeholder='圖號或名稱 · Find';input.setAttribute('aria-label',input.placeholder);
  input.oninput=()=>{for(const item of grid.children)item.hidden=!item.textContent.toLowerCase().includes(window.yzDisplayHK(input.value.trim()).toLowerCase())};
 }
 if(tab===9)study({grid,tools,button,node,link,data,people:true});
 else if(tab===6)gallery({host,tools,grid,data,node,link,button,index,base});
 else if(tab===3){
  search();
  for(const [id,name,cat,source,model,,memo]of data.digital){
   const row=node(grid,'div',id+'　'+name,'row');node(row,'small',cat+(memo?' · '+memo:''));
   link(row,'裝配 · Assembly',index(model));
  }

 }
}
[6,9,3].forEach(i=>button(nav,entries[i],()=>show(i)).dataset.tab=i);
show(new URLSearchParams(location.search).get('tab')==='people'?9:6);
