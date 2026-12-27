import {joineryMother} from './mother.mjs';
const I=[[1,0,0],[0,1,0],[0,0,1]],mul=([x,y,z],[a,b,c])=>a.map((v,j)=>x*v+y*b[j]+z*c[j]);
export function specification(table,k){
  const ref=table.stocks[k],s=ref.stock;
  if(s.mother!=='fanLength')return s;
  const {stock,fanLength}=table.stocks[s.first];
  if(stock.mother!=='sectionSweep')throw Error('缺少扇列首档');
  return {...stock,gauge:stock.gauge.map(v=>v<-14?v+fanLength-ref.fanLength:v)};
}
function footHeight(s,pose){
  if(s.mother!=='joinedLathe'||s.profile.length<23)return -1e7;
  const z=s.profile.map(([u])=>u),bottom=Math.min(...z),height=Math.max(...z)-bottom;
  if(s.profile[0][1]<10)return -1e7;
  const cut=s.bands.filter(([a,b])=>Math.abs(z[a]-z[b])>.04*height&&Math.abs(s.profile[a][1]-s.profile[b][1])<.0002&&s.profile[a][1]>1);
  return Math.min(...cut.flatMap(([a,b])=>[z[a],z[b]]))*Math.hypot(...pose[2])/16.535434;
}
export function compileJoinery(table,doc){
  const members=[],stocks=new Map(),entries=[],roots=new Map(),runs=[];
  const place=(id,root,slot,type,base)=>{
    if(roots.has(id))throw Error('同一实例分属两个排布');
    const adjust=base.map((v,i)=>doc.parts[id][2+i]-v);
    if(Math.max(...adjust.map(Math.abs))>.0011)throw Error('原件排布残差超限');
    roots.set(id,{root,slot,type,adjust,center:base.map((v,i)=>v+adjust[i])});
  };
  for(const cell of doc.ties){
    const layout=table.layouts[cell.plate];
    const transform=cell.orientation;
    if(new Set(transform.map(Math.abs)).size!==3)throw Error('排架变换无效');
    for(const [index,id,err] of cell.slots){
      const [k,...center]=layout[index];
      if(k!==doc.parts[id][0]||err>.0005)throw Error('排架位置与规格不符');
      place(id,cell.anchor,index,cell.plate,transform.map((axis,i)=>Math.sign(axis)*center[Math.abs(axis)-1]+cell.offset[i]));
    }
  }
  let first=0;
  for(const [id,row]of doc.parts.entries()){
    const [k,count,x,y,z,index,s,role,stage,owner]=row;
    const ref=table.stocks[k],stock=specification(table,k),b=doc.frames[index];
    if(!stock||s<=0||count!==ref.reference[2]||b.length!==9)throw Error('母函数及姿态不相符');
    if(!stocks.has(k))stocks.set(k,joineryMother(stock));
    const basis=[b.slice(0,3),b.slice(3,6),b.slice(6,9)];
    const axes=(ref.matrix||I).map(a=>mul(a,basis).map(v=>v*s));
    const parent=roots.get(id),center=parent?.center||[x,y,z];
    const origin=mul(ref.offset||[0,0,0],basis).map((v,i)=>center[i]+s*v);
    if(!origin.every(Number.isFinite)||!axes.flat().every(Number.isFinite))throw Error('构件姿态越界');
    const ranges=doc.positions[id]||[[first,first+count]];
    if(ranges.reduce((sum,[a,b])=>sum+b-a,0)!==count)throw Error('来源区间长度有误');
    first+=count;runs.push(...ranges);
    // The shared renderer reads bits 8–15 as the depth priority. Reserve
    // these bits independently from the unique, stable 16-bit stock key.
    const tag=(Math.imul(74211+id+doc.index*1200,0x79b1)&65535);
    if(!Number.isInteger(doc.priority[id])||doc.priority[id]<0||doc.priority[id]>7)throw Error('表面归属越界');
    const seed=((tag&65280)<<8)|((128+doc.priority[id])<<8)|(tag&255);
    const stone=role===3||role===4?footHeight(stock,axes):-1e7;
    const m={id,stock:k,role,seed,stage,owner,ranges,axes,origin,stone,fiber:stock.fiber??0,
        parent:parent?.root??null,slot:parent?.slot??null,kind:parent?.type??null};
    entries.push(m);
    if(owner===undefined)members.push(m);
    else if(owner>=id||entries[owner]?.stock!==k||entries[owner]?.owner!==undefined)throw Error('重合表面登记有误');
  }
  let previous=0;
  for(const [a,b]of runs.sort((a,b)=>a[0]-b[0])){
    if(a!==previous||a>=b)throw Error('来源区间交叠或遗漏');
    previous=b;
  }
  if(first!==doc.summary.records||members.length+doc.summary.repeated!==doc.summary.members||previous!==first)throw Error('原件区间与身份数不相符');
  return {stocks,entries,members};
}

export function drawTable(table,compiled){
  // A labelled parent can contain multiple timber blanks. Keep their parent
  // selectable as one original record group, but carry separate material frames.
  const members=[],stocks=new Map(compiled.stocks),refs={...table.stocks};
  for(const item of compiled.members){
    const stock=stocks.get(item.stock);
    if(!stock.children){members.push(item);continue;}
    for(const [index,child] of stock.children.entries()){
      const key=item.stock+'.'+index;
      refs[key]=refs[item.stock];
      stocks.set(key,{skin:stock.skin.slice(child.start,child.end)});
      const band=(item.seed>>8)&7,tag=Math.imul(50000+index,0x79b1)&65535;
      const seed=((tag&65280)<<8)|((128+((band+index)%8))<<8)|(tag&255);
      members.push({...item,fiber:child.fiber,seed,stock:key});
    }
  }
  return [{stocks:refs},{stocks,members}];
}

