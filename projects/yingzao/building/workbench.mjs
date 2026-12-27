import { projects } from './catalog.mjs';
import { fileSizes, hall001Coverage } from './file-sizes.mjs';

const projectSelect = document.querySelector('#project');
const viewNav = document.querySelector('#views');
const title = document.querySelector('#view-title');
const stage = document.querySelector('#stage');
const scope = document.querySelector('#scope');
const resources = document.querySelector('#resources');
const expand = document.querySelector('#expand');

const formatBytes = bytes => bytes.toLocaleString('en-US') + ' B';
const sizeOf = path => fileSizes[path.split(/[?#]/,1)[0]];
const sizeLabel = path => Number.isInteger(sizeOf(path)) ? ' · ' + formatBytes(sizeOf(path)) : '';
const headingSize = document.createElement('span');
headingSize.textContent = sizeLabel(location.pathname.endsWith('index.HK-EN.html')?'index.HK-EN.html':'index.html');
document.querySelector('.bar h1').append(headingSize);
document.title += sizeLabel(location.pathname.endsWith('index.HK-EN.html')?'index.HK-EN.html':'index.html');
// The portable release has its own inventory. Local study history and older
// variants remain accessible from the project entry only.
for (const link of document.querySelectorAll('.records a')){
  if(!sizeOf(link.getAttribute('href')))link.remove();
  else link.textContent+=sizeLabel(link.getAttribute('href'));
}
for(const [name,href] of [['工作台说明','./README.md'],['本次同步清单','./LATEST.json'],['建築本體 · Content','./Yingzao_Content.tar.xz'],['解压文件清单','../FILES.json']]){
  if(!sizeOf(href)||!href.endsWith('LATEST.json'))continue;
  const link=document.createElement('a');
  link.href=href;link.textContent=name+sizeLabel(href);
  if(href.endsWith('.xz'))link.download='';
  document.querySelector('.records').append(link);
}
// Keep reference and generated geometry separate. Resolve the other reader
// from the live plate ID, including the original's aliases and extra sheets.
const series={frames:'building-frame',sections:'building-section',plans:'building-plan',
  pavilion27:'building-roofstudy',details:'building-detail',brackets:'building-bracket',joinery:'building-joinery'};
const matches=new Map();
for(const id of Object.keys(series)){
  if(!projects[id])continue;
  const {views,groups}=projects[id];
  for(const [view,[,path]] of Object.entries(views)){
    const plate=new URL(path,location.href).searchParams.get('plate');
    if(!plate)continue;
    for(const code of new Set([plate,...(groups?.[view]??[])])){
      if(matches.has(code))throw new Error('重复的图号 '+code);
      matches.set(code,id);
    }
  }
}
let active;
function showView(view){
  for(const b of viewNav.children)b.setAttribute('aria-pressed',String(b.dataset.view===view));
}
function reflectRoute(event){
  const {source,origin,data}=event;
  if(origin!==location.origin||!data||source!==stage.firstElementChild?.contentWindow||!active)return;
  if(active.id==='mainHall'&&active.view==='model'&&data.type==='building-stage'&&
     Number.isInteger(data.stage)&&data.stage>=0&&data.stage<10){
    const url=new URL(active.url);
    if(data.stage===9) url.searchParams.delete('stage');else url.searchParams.set('stage',data.stage);
    const group=Number.isInteger(data.group)&&data.group>=0&&data.group<10488?data.group:null;
    const trace=group!==null&&data.trace===true, set=group!==null&&!trace&&data.set===true;
    if(group===null)url.searchParams.delete('group');else url.searchParams.set('group',group);
    if(trace)url.searchParams.set('trace','1');else url.searchParams.delete('trace');
    if(set)url.searchParams.set('set','1');else url.searchParams.delete('set');
    expand.href=url.href;Object.assign(active,{step:data.stage,group,trace,set,url});
    const hash=group!==null?'#mainHall/'+(trace?'trace':set?'set':'group')+group:data.stage===9?'#mainHall':'#mainHall/stage'+data.stage;
    if(location.hash!==hash)history.replaceState(null,'',hash);
  }
  if(series[active.id]===data.type&&data.type&&validPlate.test(data.plate)){
    const key='plate'+data.plate, url=new URL(data.href,location.href);
    const id=active.id,project=projects[id],groupView=Object.hasOwn(project.views,key)?key:
      Object.keys(project.views).find(k=>project.groups?.[k]?.includes(data.plate));
    if(!groupView||url.origin!==location.origin||url.pathname!==active.url.pathname||url.searchParams.get('plate')!==String(data.plate))return;
    active.url=url;active.view=groupView;
    expand.href=url.href;
    showView(groupView);
    scope.textContent=project.views[groupView][2];
    const hash='#'+id+'/'+key;
    if(location.hash!==hash)history.replaceState(null,'',hash);
  }
}
const validPlate=/^(?:\d{1,3}(?:-\d{1,2}){0,3}|04-[123]n|11_old)$/;
window.addEventListener('message',reflectRoute);

for (const [id, project] of Object.entries(projects)) {
  projectSelect.add(new Option(project.title, id));
}

const halls=document.createElement('nav');
halls.id='halls';halls.setAttribute('aria-label','整殿演示');
for(const [name,route] of [['殿七副五','#mainHall'],['殿八副六','#sections/eight']]){
  const button=document.createElement('button');button.textContent=name;
  button.onclick=()=>{location.hash=route};
  halls.append(button);
}
viewNav.before(halls);
function showRoute() {
  const [requestedProject, route] = location.hash.slice(1).split('/');
  const requestedView=requestedProject==='sections'&&route==='plate32'?'eight':requestedProject==='pavilion27'&&route==='section'?'plate27-3':route;
  if(requestedProject==='atlas'){const code=route?.slice(5),to=matches.get(code);location.replace(to?'#'+to+'/plate'+code:'#mainHall/book');return}
  const id = Object.hasOwn(projects, requestedProject) ? requestedProject : 'mainHall';
  const project = projects[id];
  const sub=series[id]&&requestedView?.startsWith('plate')?requestedView.slice(5):null;
  const subset=sub&&Object.keys(project.views).find(k=>project.groups?.[k]?.includes(sub));
  const view = Object.hasOwn(project.views, requestedView) ? requestedView : subset||Object.keys(project.views)[0];
  const [name, path, note] = project.views[view];
  const url = new URL(path, location.href);
  if(/\/(frames|plans|brackets|joinery|details|roofstudy)\/index\.html$/.test(url.pathname))url.pathname=url.pathname.replace('index.html','wood.html');
  if(route==='plate32')url.searchParams.set('side','1');
  const target=location.hash.match(/^#mainHall\/book\/people\/(key-[234]|[0-9-]+)$/);
  if(target){url.searchParams.set('tab','people');url.searchParams.set('plate',target[1])}
  if(id==='mainHall'&&view==='book'&&/\/(credits|studies|people)$/.test(location.hash))url.searchParams.set('tab',location.hash.split('/').at(-1));
  const isHall=id==='mainHall'&&view==='model';
  const step=isHall&&/^stage[0-9]$/.test(requestedView)?Number(requestedView.slice(5)):9;
  const member=isHall&&/^(group|trace|set)(\d{1,5})$/.exec(requestedView);
  const group=member&&Number(member[2])<10488?Number(member[2]):null,trace=group!==null&&member[1]==='trace';
  const set=group!==null&&member[1]==='set';
  if(set)url.searchParams.set('set','1');
  if(group!==null)url.searchParams.set('group',group);
  if(trace)url.searchParams.set('trace','1');
  if(subset)url.searchParams.set('plate',sub);
  if(step<9)url.searchParams.set('stage',step);
  if(id==='atlas'&&requestedView?.startsWith('plate')&&validPlate.test(requestedView.slice(5)))url.searchParams.set('plate',requestedView.slice(5));
  let frame = stage.querySelector('iframe');
  const sameModel=isHall&&active?.id===id&&active.view===view&&frame&&!!frame.contentWindow?.__materialView?.ready;
  const reuse = sameModel||frame?.src===url.href;
  if(sameModel&&(step!==active.step||group!==active.group||trace!==active.trace||set!==active.set||requestedView==='model'))
    frame.contentWindow.postMessage(group===null?{type:'building-stage-set',stage:step}:{type:'building-group-set',group,trace,set},location.origin);
  active={id,view,url,step,group,trace,set};
  if (!reuse) {
    frame = document.createElement('iframe');
    frame.src = url.href;
    stage.replaceChildren(frame);
  }
  frame.title = `${project.title} · ${name}` + sizeLabel(path);
  projectSelect.value = id;
  title.textContent = project.title;
  scope.textContent = note;
  if (id === 'mainHall') {
    const {total, strict, missing, unresolved, roundoff} = hall001Coverage;
    const number = value => value.toLocaleString('en-US');
    scope.append(document.createElement('br'),
      `来源 001 · ${number(total)} 组 · 严格核验 ${number(strict)} 组 · 整组缺失 ${number(missing)} · 待核形体 ${number(unresolved)} · 来源精度余项 ${number(roundoff)}`);
  }
  expand.href = url.href;
  expand.textContent = '单独打开' + sizeLabel(path) + ' ↗';
  viewNav.replaceChildren();
  const seven=id==='mainHall'&&['model','film'].includes(view),eight=id==='sections'&&view==='eight';
  halls.children[0].setAttribute('aria-pressed',String(seven));
  halls.children[1].setAttribute('aria-pressed',String(eight));
  halls.after(projectSelect);
  if(seven||eight){
    const more=document.createElement('select');more.setAttribute('aria-label','其他视图');
    more.add(new Option('其他视图',''));
    for(const [k,[text]] of Object.entries(project.views)){
      if(!['model','film','eight'].includes(k))more.add(new Option(text,k));
    }
    more.onchange=()=>{if(more.value)location.hash='#'+id+'/'+more.value};
    viewNav.append(more);
  }
  for (const [key, [label]] of Object.entries(project.views)) {
    if(seven||eight)continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.view = key;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(key === view));
    button.onclick = () => {
      const next='#'+id+'/'+key;
      if(location.hash!==next)location.hash=next;
      else if(id==='atlas')showRoute();
    };
    viewNav.append(button);
  }

  resources.replaceChildren();
  for (const [label, href] of project.files ?? []) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = label + sizeLabel(href);
    link.href = href;
    if (/\.(?:KaoPu|bat|zip)$/i.test(href)) link.download = '';
    item.append(link);
    resources.append(item);
  }
}

projectSelect.onchange = () => { location.hash = projectSelect.value; };
window.addEventListener('hashchange', showRoute);
showRoute();
import('./display-bar.mjs');
