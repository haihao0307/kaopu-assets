// The camera and assembly continue to run in the sealed viewer.
// Coordinates in the untrimmed page, normalized to 1300 units wide.
import {basis} from '../../display-bar.mjs';
const credit=document.createElement('details');
credit.innerHTML='<summary>图本与依据</summary><p></p>';
document.querySelector('main').after(credit);
const creditText=basis(credit,document.querySelector('.steps')).querySelector('p');
const book=[522,333,178,38,235], plan=[523,470,337,31,185],
 joint=[504,465,260,25,195], angle=[513,454,290,37,190],
 roof=[501,455,300,33,199], side=[525,463,264,38,350],
 note=[525,313,170,142,195,5], column=[497,450,198,38,128],
 beam=[509,460,281,33,163], tie=[512,467,287,30,144];
const cues=[side,book,plan,plan,column,joint,joint,joint,joint,joint,joint,note,angle,note,
 [498,439,380,32,55],roof,note,beam,side,tie,roof,[498,438,228,33,75],side];
const panel=document.querySelector('#cine'),bar=document.querySelector('#timeline'),slider=bar.querySelector('input');

const play=document.querySelector('#play');
function updatePlay(){
 if(play.textContent.startsWith('整殿演示'))play.textContent='播放 03:52';
}
new MutationObserver(updatePlay).observe(play,{childList:true});updatePlay();

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const block=document.createElement('section');
block.id='original-ink';
let last=-1,parts=[],frame;
const ns='http://www.w3.org/2000/svg';
function refresh(){
 if(panel.hidden)return;
 const chapters=bar.querySelector('select'),i=chapters.selectedIndex;
 if(i<0||!chapters.options[22])return;
 const sec=+slider.value-Number(chapters.value),cue=cues[i];
 if(i!==last){
  last=i;parts=[];block.replaceChildren();
  const changed=panel.classList.contains('horizontal')!==!cue;
  panel.classList.toggle('horizontal',!cue);
  // Re-fit a paused seek once the horizontal caption track has changed the viewport.
  if(changed)requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!panel.hidden&&document.querySelector('#play').getAttribute('aria-pressed')!=='true')
      slider.dispatchEvent(new Event('input'));
  }));
  const source=document.createElement('a');
  source.target='_blank';source.rel='noopener';
  if(cue){
   const [page,x,y,w,h,n=1]=cue;
   // Keep the five notes and the double-height title together in the closing shot.
   if(i===22){
    const group=document.createElementNS(ns,'svg');
    group.setAttribute('viewBox','313 170 188 444');
    group.setAttribute('aria-hidden','true');
    block.style.setProperty('--ink-width','290px');
    for(const [x0,y0,w0,h0] of [[463,264,38,350],...[4,3,2,1,0].map(k=>[313+k*28.4,170,28.4,195])]){
     const col=document.createElementNS(ns,'svg'),img=document.createElementNS(ns,'image');
     for(const [k,v] of Object.entries({x:x0,y:y0,width:w0,overflow:'hidden'}))col.setAttribute(k,v);
     for(const [k,v] of Object.entries({href:new URL('525.glyph.svg',import.meta.url),width:1300,height:1000,preserveAspectRatio:'xMinYMin meet',x:-x0,y:-y0}))img.setAttribute(k,v);
     col.append(img);group.append(col);parts.push(col);
    }
    block.append(group);
   }else{
   const svg=document.createElementNS(ns,'svg');
   svg.setAttribute('viewBox',[x,y,w,h].join(' '));
   svg.setAttribute('aria-hidden','true');
   for(let j=0;j<n;j++){
    const slice=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image');
    slice.setAttribute('x',x+w*(n-1-j)/n);slice.setAttribute('y',y);
    slice.setAttribute('width',w/n);slice.setAttribute('overflow','hidden');
    image.setAttribute('href',new URL(page+'.glyph.svg',import.meta.url));
    image.setAttribute('width',1300);image.setAttribute('height',1000);
    image.setAttribute('preserveAspectRatio','xMinYMin meet');
    image.setAttribute('x',-x-w*(n-1-j)/n);image.setAttribute('y',-y);
    slice.append(image);svg.append(slice);parts.push(slice);
   }
   block.style.setProperty('--ink-width',Math.max(54,Math.min(260,w*1.85))+'px');block.append(svg); }
   source.textContent='影宋朱絲欄鈔本\n第 '+page+' 頁\n李誡 編修\n書手未詳';

  }else{
   const line=document.createElement('div');
   for(const ch of '殿七副五 (七間) 廈兩頭造'){
    const tag=document.createElement('em');tag.textContent=ch;line.append(tag);parts.push(tag);
   }
   block.append(line);
   source.textContent='殿七副五';
  }
  creditText.replaceChildren(source);
 }
 if(block.parentNode!==panel)panel.append(block);
 const [,,,,h,n=1]=cue||[];
 const p=reduced.matches?1:Math.max(0,sec)/3.6;
 parts.forEach((el,j)=>{
  const a=Math.min(1,Math.max(0,p*parts.length-j));
  if(cue)el.setAttribute('height',(i===22&&j?195:h)*a);
  else el.style.opacity=a;
 });
 if(!panel.hidden&&p<1&&document.querySelector('#play').getAttribute('aria-pressed')==='true')frame=requestAnimationFrame(refresh);
}
function sync(){cancelAnimationFrame(frame);if(!panel.hidden)refresh()}
new MutationObserver(sync).observe(panel,{childList:true,attributes:true,attributeFilter:['hidden']});
new MutationObserver(sync).observe(document.querySelector('#play'),{attributes:true,attributeFilter:['aria-pressed']});
slider.addEventListener('input',()=>queueMicrotask(sync));
sync();

// The static view uses the same transcribed scan window as the last shot.
const still=document.createElement('aside');
still.id='still-title';
still.innerHTML='<svg viewBox="463 264 38 350"><svg x="463" y="264" width="38" height="350" overflow="hidden" viewBox="463 264 38 350"><image width="1300" height="1000" preserveAspectRatio="xMinYMin meet"/></svg></svg>';
still.querySelector('image').setAttribute('href',new URL('525.glyph.svg',import.meta.url));
document.querySelector('#stages').append(still);
