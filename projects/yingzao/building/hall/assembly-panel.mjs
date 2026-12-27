// One subassembly at a time. The main view and the archive share the exact
// visibility list. A build step reveals a superset, never a displaced part.
const get=id=>document.getElementById(id);
export function assemblyPanel({choose,display}) {
  const shell=get('assembly-panel'), instance=get('instance-picker'), layers=get('assembly-layers');
  const mode=get('assembly-mode'), status=get('assembly-status');
  let active=null;
  function clear() {
    shell.hidden=true;
    active=null;
    instance.replaceChildren();layers.replaceChildren();mode.replaceChildren();
  }
  function reveal(entry) {
    clear();
    if(!entry.layers&&!entry.modes?.length&&!entry.instances?.length)return;
    active=entry;
    shell.hidden=false;
    const steps=entry.layers??[];
    for(const [i,id] of (entry.instances??[]).entries()){
      const option=new Option((entry.instanceLabel??'首座')+' '+id+' · '+(i+1)+'/'+entry.instances.length,String(id));
      instance.add(option);option.selected=entry.current===id;
    }
    instance.hidden=instance.length<=1;
    mode.add(new Option(entry.defaultLabel??'本套构件','-1'));
    for(const [i,o] of (entry.modes??[]).entries())mode.add(new Option(o.title,String(i)));
    mode.hidden=mode.length<2;
    const upTo=steps.map((_,i)=>new Set(steps.slice(0,i+1).flat()));
    const mark=(n)=>{
      for(const [i,b] of Array.from(layers.children).entries()){
        b.setAttribute('aria-pressed',String(n===i));
        b.classList.toggle('revealed',i<n);
      }
    };
    for(const [i,row] of steps.entries()){
      const name=entry.layerNames?.[i]??(i===0?'座':i===steps.length-1?'整套':String(i+1));
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.title='读至第 '+(i+1)+' 级，新增 '+row.length+' 组，累计 '+upTo[i].size+' 组';
      b.setAttribute('aria-label',b.title);
      b.onclick=()=>{
        mode.value='-1';mark(i);
        status.textContent=entry.layerNames?'本层累计 '+upTo[i].size+' 组':'从座向上 · 第 '+(i+1)+' / '+steps.length+' 级';
        display(upTo[i],'step'+i,row[0],false);
      };
      layers.append(b);
    }
    mark(steps.length-1);
    status.textContent=steps.length?(entry.layerNames?'按原位逐层查看':'从座向上 · '+steps.length+' 级'):entry.name;
  }
  instance.onchange=()=>choose(Number(instance.value));
  mode.onchange=()=>{
    const i=Number(mode.value);
    const ids=i<0?active.ids:active.modes[i].get();
    if(!ids.size||[...ids].some(g=>!Number.isInteger(g)||g<0||g>=10488))throw Error('没有可显示的来源构件');
    for(const [k,b] of Array.from(layers.children).entries()){
      b.setAttribute('aria-pressed',String(i<0&&k===layers.children.length-1));
      b.classList.toggle('revealed',i<0&&k<layers.children.length-1);
    }
    status.textContent=i<0?'当前原位 · 共 '+ids.size+' 组':active.modes[i].title;
    display(ids,'mode'+i,i<0?active.current:ids.values().next().value,true);
  };
  return {clear,reveal,get active(){return active;}};
}
