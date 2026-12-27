import {items as studioPlates,keyTitles} from './studies.mjs';
// Thumbnail navigation. Source plate IDs are independent of manuscript page numbers.
export function gallery({host,tools,grid,data,node,link,button,index,base}){
 const groups=[
  ['雙槽 · Double trough','30','31-1','32'],
  ['金箱枓底槽與圖 35 雙槽側樣 · Compare layouts','33','34','35'],
  ['單槽 · Single trough','36','37','38'],
  ['九間分心槽 · Nine bays','39','40-1','41']
 ];
 const categories=new Map([['地盘','地盤 · Plans'],['构架','構架 · Frames'],['草架侧样','側樣 · Sections'],['屋架举折','舉折 · Roof pitch'],['材栱枓昂','材栱枓昂 · Members'],['铺作','鋪作 · Brackets'],['梁柱与接口','梁柱接口 · Joints']]);
 const rows=new Map(data.digital.map(r=>[r[0],r]));
 const thumb=(p,url,alt)=>{
  const img=node(p,'img');img.loading='lazy';img.decoding='async';img.alt=alt;img.src=url;
 };
 grid.className='pictures';
 const filters=node(tools,'div',null,'filters');
 const choices=new Map();
 function add(key,name){choices.set(key,button(filters,name,()=>render(key)))}
 const find=node(tools,'input');find.type='search';find.placeholder='圖號或名稱 · Find';find.setAttribute('aria-label',find.placeholder);
 const count=node(tools,'output');
 
 function search(){
  const q=window.yzDisplayHK(find.value.trim()).toLowerCase();
  let n=0;
  for(const a of grid.querySelectorAll('[data-match]')){
   a.hidden=!a.dataset.match.includes(q);if(!a.hidden)n++;
  }
  for(const block of grid.children)block.hidden=!block.querySelector('[data-match]:not([hidden])');
  count.textContent=n+' / '+(data.digital.length+2+Object.keys(keyTitles).length);
  grid.dataset.empty=n?'no':'yes';
 }
 find.oninput=search;
 const section=(title,kind='')=>{
  const block=node(grid,'section');node(block,'h2',title);
  return node(block,'div',null,'tiles '+kind);
 };
 function plate(box,[id,name,cat,source,model,sha]){
  const card=node(box,'article');
  const a=link(card,'',studioPlates.includes(id)?base+'mainHall/book/people/'+id:index(model));a.title='查看裝配 · Open assembly '+id;a.className='picture';
  thumb(a,'./wood/'+id+'.webp',name);
  const text=node(a,'div');node(text,'b',id);node(text,'span',name);
  const line=node(card,'div',null,'caption');
  node(line,'span',categories.get(cat));
  const other=data.digital.find(r=>r[0]!==id&&r[5]===sha);
  if(other)node(card,'small','同源 · Same data '+other[0]);
  card.dataset.match=window.yzDisplayHK(id+' '+name+' '+categories.get(cat)).toLowerCase();
 }
 function render(key){
  grid.replaceChildren();
  for(const [k,b]of choices)b.setAttribute('aria-pressed',k===key);
   const used=new Set();
   if(key==='all'){
    const box=section('整殿演示 · Assembly films','films');
    for(const [title,id,route,t]of [['殿七副五','hall7','mainHall','03:52'],['殿八副六','hall8','sections/eight','02:16']]){
     const a=link(box,'',base+route);a.className='picture';thumb(a,'./views/'+id+'.webp',title);
     const caption=node(a,'div');node(caption,'strong',title);node(caption,'span','▶ '+t);
     a.dataset.match=title+' '+id;
    }
    const comp=section('地盤 → 構架 → 側樣　·　Plans → Frames → Sections','compare');
    for(const [title,...ids]of groups){
     const group=node(comp,'div',null,'triplet');group.title=title;if(ids.includes('35'))node(group,'small','圖 33、34 為金箱枓底槽，圖 35 為雙槽側樣，僅供比較。 · Different layouts').style.gridColumn='1/-1';
     for(const id of ids){plate(group,rows.get(id));used.add(id)}
    }
   }
   if(key==='all'||key==='梁柱与接口'){
    const keys=section('合柱鼓卯 · Keyed columns');
    for(const [id,name] of Object.entries(keyTitles)){
     const a=link(keys,'',base+'mainHall/book/people/'+id);a.className='picture';
     thumb(a,'./wood/'+id+'.webp',name);
     const caption=node(a,'div');node(caption,'strong',name);node(caption,'span','▶ '+id.slice(-1)+' sectors');
     a.dataset.match=name+' 合柱鼓卯 '+id+' keyed columns';
    }
   }
   for(const [cat,title]of categories){
    if(key!=='all'&&key!==cat)continue;
    const matches=data.digital.filter(r=>r[2]===cat&&!used.has(r[0]));
    if(!matches.length)continue;
    const box=section(title);for(const r of matches)plate(box,r);
   }
  search();
 }
 {add('all','全部 · All');for(const [key,title]of categories)add(key,title);render('all')}
}
