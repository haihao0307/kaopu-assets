import {bracketMother} from './mother.mjs';
const I=[[1,0,0],[0,1,0],[0,0,1]],mul=([x,y,z],[a,b,c])=>a.map((v,j)=>x*v+y*b[j]+z*c[j]);
export function compileSection(table,doc){
  const members=[],stocks=new Map(),entries=[],roots=new Map(),runs=[];
  const place=(id,root,slot,type,base)=>{
    if(roots.has(id))throw Error('同一实例分属两个排布');
    const adjust=base.map((v,i)=>doc.parts[id][2+i]-v);
    if(Math.max(...adjust.map(Math.abs))>.0011)throw Error('原件排布残差超限');
    roots.set(id,{root,slot,type,adjust,center:base.map((v,i)=>v+adjust[i])});
  };
  // A measured arm supports the centres of the two terminal bearings.
  // Their original offsets stay explicit even below reference precision.
  for(const [id,long,height,sign,gauge,contacts]of doc.armSets){
    const c=doc.parts[id].slice(2,5),w=3-long-height;
    if(contacts.length!==2||Math.abs(gauge[w]-3.937008)>.0003)throw Error('承托宽度数据异常');
    place(id,id,0,'arm',c);
    for(const [j,[target,armRecord,blockRecord,error]] of contacts.entries()){
      const expected=c.slice();
      expected[long]+=(j?1:-1)*.5*(gauge[long]-gauge[w]);
      expected[height]+=sign*.5*(gauge[height]+gauge[w]);
      if(doc.parts[target][0]!==0||error>.0005)throw Error('两端斗形规格或位置异常');
      place(target,id,j+1,'arm',expected);
    }
  }
  let first=0;
  for(const [id,row]of doc.parts.entries()){
    const [k,count,x,y,z,index,s,role,stage,owner]=row;
    const ref=table.stocks[k],stock=ref?.stock,b=doc.frames[index];
    if(!stock||s<=0||count!==ref.reference[2]||b.length!==9)throw Error('母函数及姿态不相符');
    if(!stocks.has(k))stocks.set(k,bracketMother(stock));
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
    const tag=(Math.imul(74211+id+(doc.archiveOf?doc.index-1:doc.index)*1200,0x79b1)&65535);
    if(!Number.isInteger(doc.priority[id])||doc.priority[id]<0||doc.priority[id]>31)throw Error('表面归属越界');
    const seed=((tag&65280)<<8)|((128+doc.priority[id])<<8)|(tag&255);
    const stone=-1e7;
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
