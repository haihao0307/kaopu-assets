import {insertInk} from './ink.mjs';
export function folio(id){
 const k=parseInt(id,10);
 if(!id||id.includes('_')||id.endsWith('n')||id==='25-2')return;
 if(k<=11)return k+7;
 if(k===12||k===13)return k+7;
 if(k===14)return 23;
 if(k===15||k===16)return 21;
 if(k===17||k===18)return 22;
 if(k>=19&&k<=27)return k+5;
 return ({32:33,35:34,38:35,41:36})[k];
}
function el(p,tag,text){
 const a=document.createElement(tag);if(text)a.textContent=text;p.append(a);return a;
}
function style(){
 if(document.querySelector('#yz-plate-style'))return;
 const css=el(document.head,'style');css.id='yz-plate-style';
 css.textContent=`
 .drawing-note{margin-top:12px;font:13px/1.6 system-ui;color:#eddbb5}
 .drawing-note button,.yz-grid button{display:block;cursor:zoom-in;background:#25272a;border:0;color:inherit;padding:0;width:100%;text-align:left}
 .drawing-note .cut{position:relative;overflow:hidden;margin:6px 0}
 .drawing-note img{display:block;max-width:none;filter:invert(1);mix-blend-mode:screen}
 .drawing-note .cut img{position:absolute}
 .yz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(188px,100%),1fr));gap:9px}
 #libraryHome .yz-grid img{width:100%;height:164px;object-fit:contain;filter:invert(1);mix-blend-mode:screen}
 .yz-grid a{font-size:12px!important;padding:3px 6px!important;margin:4px 3px 0 0!important}
 .yz-sheet{color:white;background:#25272a;border:1px solid #6b7072;padding:10px;width:94vw;height:93vh;max-height:95vh;box-sizing:border-box}
 .yz-sheet::backdrop{background:#151719bb}
 .yz-sheet button[aria-pressed=true]{color:#ffdf99;border-color:#cead6f}.yz-sheet>div{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:8px}
 .yz-sheet button{color:#fff;background:#333b3e;padding:6px 12px;border:1px solid #7a8586;border-radius:4px;cursor:pointer}
 .yz-sheet figure{margin:0;overflow:auto;height:calc(100% - 60px)}
 .yz-sheet img{display:block;max-height:100%;max-width:100%;margin:auto}
 .yz-sheet .actual img{max-height:none;max-width:none}
 `;
}
export function attach(note,id){
 const prev=note.querySelector('.drawing-note');if(prev?.dataset.plate===id)return;
 note._fitInk?.disconnect();document.querySelector('nav .ink-choice')?.remove();prev?.remove();const n=folio(id);if(!n&&!id?.startsWith('key-'))return;
 style();const wrap=el(note,'div');wrap.className='drawing-note';wrap.dataset.plate=id;
 wrap.showPlate=()=>wrap.querySelector('.ink-field')?.click();
 insertInk(note,id,n);
}
