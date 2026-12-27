import {frameMother} from './mother.mjs';
const I=[[1,0,0],[0,1,0],[0,0,1]];
const mul=([x,y,z],[a,b,c])=>[0,1,2].map(i=>x*a[i]+y*b[i]+z*c[i]);
const delta=(a,b)=>a.map((v,j)=>v-b[j]);
const add=(a,b)=>a.map((v,j)=>v+b[j]);
const unit=(a,x)=>a.map(v=>v*x);
const finite=a=>a.every(Number.isFinite);
function roleFoot(stock,axes,origin){
  // The straight shaft begins on the highest ring of the measured stepped
  // base. This is a display demarcation only, with no new geometric cut.
  const levels=stock.profile.map(([h])=>h),radius=Math.max(...stock.profile.map(([,r])=>r));
  const extent=Math.max(...levels)-Math.min(...levels);
  // Several copies include an inner axial line and two contiguous straight
  // outer bands. Use the lowest full-width straight band in placed Z.
  const stems=stock.bands.filter(([i,j])=>{
    const [h,r]=stock.profile[i],[k,s]=stock.profile[j];
    return Math.min(r,s)>.25*radius&&Math.abs(s-r)<.001&&Math.abs(k-h)>.12*extent;
  });
  if(!stems.length)throw Error('柱身缺少可证直段');
  const dz=axes[2][2];
  return origin[2]+Math.min(...stems.flatMap(([i,j])=>[levels[i]*dz,levels[j]*dz]));
}
export function compileFrame(table,data){
  const stocks=new Map(),members=[],entries=[],roots=new Map();
  const registry=data.frames.map(r=>[r.slice(0,3),r.slice(3,6),r.slice(6,9)]);
  // Absolute source coordinates are retained as metrology. Generate the
  // repeated cross children from one frame plus the measured residual.
  for(const [list,err]of data.crosses){
    if(list.length!==table.crossMaster.length||err>.001)throw Error('横组的槽位不完整');
    const parent=data.parts[list[0]],basis=registry[parent[5]],g=parent[6]*table.spacing;
    for(const [j,id]of list.entries()){
      const [k,y,z]=table.crossMaster[j],row=data.parts[id];
      if(row[0]!==k||roots.has(id))throw Error('横组身份重叠');
      const target=add(parent.slice(2,5),mul([0,y*g,-z*g],basis));
      const adjust=delta(row.slice(2,5),target);
      if(Math.max(...adjust.map(Math.abs))>.001)throw Error('横组的相对位置超差');
      roots.set(id,{parent:list[0],slot:j,adjust,center:add(target,adjust)});
    }
  }
  const shared=new Map((data.linked||[]).map(([a,b])=>[b,a]));
  const oblique=new Map((data.corners||[]).map(({arms:[i,j]})=>[j,i]));
  let first=0;
  for(const [id,row]of data.parts.entries()){
    const [k,count,x,y,z,index,s,role,stage,owner]=row;
    const member={id,first,count,stock:k,stage,role,owner},root=roots.get(id);
    entries.push(member);first+=count;
    if(row.length===2)continue;
    const item=table.stocks[k],stock=item?.stock;
    if(!stock||!(s>0)||count!==item.reference[2])throw Error('缺少可复算的母函数');
    if(!stocks.has(k))stocks.set(k,frameMother(stock));
    const shift=item.offset||[0,0,0],basis=registry[index],axes=(item.matrix||I).map(v=>unit(mul(v,basis),s));
    const origin=add(root?.center||[x,y,z],unit(mul(shift,basis),s));
    if(!finite(origin)||!axes.every(finite))throw Error('无效姿态');
    const stone=role===3||role===4?roleFoot(stock,axes,origin):-1.e7;
    const material=shared.get(id)??id,anchor=oblique.get(id);
    const seed=Math.imul(material+24027+data.index*10000,0x9e3779b1)>>>8;
    if(anchor!==undefined&&(entries[anchor].stock!==477||k!==485||Math.hypot(...delta(entries[anchor].origin,origin))>.00001))throw Error('斜件的承托基准被改动');
    if(material!==id&&(entries[material].stock!==413||k!==415||Math.hypot(...delta(entries[material].origin,origin))>.00005))throw Error('三向交件的木料参考架不一致');
    Object.assign(member,{axes,origin,stone,seed,material,anchor:anchor??null,fiber:stock.fiber??0,parent:root?.parent??null,slot:root?.slot??null});
    if(owner!==undefined){
      if(!(owner<id)||entries[owner].stock!==k||entries[owner].owner!==undefined)throw Error('共同表面归属错误');
    }else members.push(member);
  }
  if(first!==data.summary.original||members.length+data.summary.copied!==data.summary.generated)throw Error('区间与身份数量不一致');
  return {stocks,members,entries};
}

