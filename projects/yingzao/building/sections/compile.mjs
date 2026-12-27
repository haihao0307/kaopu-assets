import {sectionMother} from './mother.mjs';
const I=[[1,0,0],[0,1,0],[0,0,1]],mul=([x,y,z],[a,b,c])=>a.map((v,j)=>x*v+y*b[j]+z*c[j]);
function footHeight(stock,pose,origin){
  // The straight shaft can have an extra station. Splitting it into two
  // equal-radius bands does not turn the first band into part of the plinth.
  const z=stock.profile.map(([v])=>v*pose[2][2]),h=Math.max(...z)-Math.min(...z);
  const diameterCut=.25*Math.max(...stock.profile.map(v=>v[1]));
  const straight=stock.bands.filter(([a,b])=>stock.profile[a][1]>diameterCut&&Math.abs(z[a]-z[b])>.04*h&&Math.abs(stock.profile[a][1]-stock.profile[b][1])<.0002);
  if(!straight.length)throw Error('未实测柱身起点');
  return origin[2]+Math.min(...straight.flatMap(([a,b])=>[z[a],z[b]]));
}
export function compileSection(table,doc){
  const members=[],stocks=new Map(),entries=[],roots=new Map(),runs=[];
  const place=(id,root,slot,type,base)=>{
    if(roots.has(id))throw Error('同一实例分属两个排布');
    const adjust=base.map((v,i)=>doc.parts[id][2+i]-v);
    if(Math.max(...adjust.map(Math.abs))>.0011)throw Error('原件排布残差超限');
    roots.set(id,{root,slot,type,adjust,center:base.map((v,i)=>v+adjust[i])});
  };
  for(const [ids,err]of doc.crosses){
    if(err>.001||ids.length!==table.crossProfile.length)throw Error('横组槽位异常');
    const root=ids[0],p=doc.parts[root],s=table.spacing*p[6];
    for(const [j,id]of ids.entries()){
      const [k,y,z]=table.crossProfile[j];
      if(doc.parts[id][0]!==k)throw Error('横组部件错置');
      place(id,root,j,'cross',[p[2],p[3]+y*s,p[4]+z*s]);
    }
  }
  for(const [ids,ticks,pitch,err]of doc.courses){
    if(err>.001||pitch<=0||ticks.length!==ids.length)throw Error('椽列位置异常');
    const root=ids[0],p=doc.parts[root];
    for(const [j,id]of ids.entries()){
      if(doc.parts[id][0]!==p[0])throw Error('椽列截面错置');
      place(id,root,ticks[j],'course',[p[2],p[3]+ticks[j]*pitch,p[4]]);
    }
  }
  let first=0;
  for(const [id,row]of doc.parts.entries()){
    const [k,count,x,y,z,index,s,role,stage,owner]=row;
    const ref=table.stocks[k],stock=ref?.stock,b=doc.frames[index];
    if(!stock||s<=0||count!==ref.reference[2]||b.length!==9)throw Error('母函数及姿态不相符');
    if(!stocks.has(k))stocks.set(k,sectionMother(stock));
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
    const stone=role===3||role===4?footHeight(stock,axes,origin):-1e7;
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
