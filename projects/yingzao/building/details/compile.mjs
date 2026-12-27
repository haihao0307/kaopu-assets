import {frameMother} from './mother.mjs';
const I=[[1,0,0],[0,1,0],[0,0,1]],mul=([x,y,z],[a,b,c])=>a.map((v,j)=>x*v+y*b[j]+z*c[j]);
function require(ok){if(!ok)throw Error('图号、位姿或关联范围不成立')}
export function compileDetail(table,doc){
  const members=[],stocks=new Map(),roots=new Map(),runs=[],seeds=new Set();
  const set=(id,parent,slot,relative,tolerance,kind)=>{
    const base=doc.parts[parent].slice(2,5),obs=doc.parts[id].slice(2,5);
    const predict=relative.map((v,j)=>base[j]+v*table.spacing);
    const residual=predict.map((v,j)=>obs[j]-v);
    require(Math.max(...residual.map(Math.abs))<tolerance);
    const center=predict.map((v,j)=>v+residual[j]);
    if(roots.has(id)){
      const c=roots.get(id).center;
      require(center.every((x,j)=>Math.abs(x-c[j])<1e-8));
    }else roots.set(id,{parent,slot,kind,center});
    return residual;
  };
  if(doc.cross.length){
    require(doc.cross.length===table.crossProfile.length);
    for(const [j,id]of doc.cross.entries()){
      const [k,y,z]=table.crossProfile[j];require(k===doc.parts[id][0]);
      set(id,doc.cross[0],j,[0,y,z],.00008,'cross');
    }
  }
  for(const [j,a,b,offsets]of doc.groups){
    const distance=table.stations[doc.parts[j][0]];require(distance>0);
    set(j,j,0,[0,0,0],.00008,'end');
    for(const [n,id]of [a,b].entries()){
      require(doc.parts[id][0]===2);
      const delta=set(id,j,n+1,[0,(2*n-1)*distance,12.5],.03,'end');
      require(delta.every((x,k)=>Math.abs(x-offsets[n][k])<1e-8));
    }
  }
  let first=0;
  for(const [id,row]of doc.parts.entries()){
    const [k,count,x,y,z,index,s,role]=row;
    const ref=table.stocks[k],stock=ref?.stock,b=doc.frames[index];
    require(stock&&s>0&&count===ref.reference[2]&&b.length===9);
    if(!stocks.has(k))stocks.set(k,frameMother(stock));
    const basis=[b.slice(0,3),b.slice(3,6),b.slice(6,9)];
    const axes=(ref.matrix||I).map(a=>mul(a,basis).map(v=>v*s));
    const rel=roots.get(id),center=rel?.center||[x,y,z];
    const origin=mul(ref.offset||[0,0,0],basis).map((v,i)=>center[i]+s*v);
    require(origin.every(Number.isFinite)&&axes.flat().every(Number.isFinite));
    const ranges=doc.positions[id]||[[first,first+count]];
    require(ranges.reduce((sum,[a,b])=>sum+b-a,0)===count);
    first+=count;runs.push(...ranges);
    // Depth ownership uses only bits 8–10. A separate stable 16-bit
    // hash key belongs to the physical placement, independent of filters.
    const tag=Math.imul(603+id+doc.index*128,0x79b1)&65535;
    require(Number.isInteger(doc.priority[id])&&doc.priority[id]>=0&&doc.priority[id]<8);
    const seed=((tag&65280)<<8)|((128+doc.priority[id])<<8)|(tag&255);
    require(!seeds.has(seed));seeds.add(seed);
    const member={id,stock:k,role,seed,stage:0,ranges,axes,origin,stone:-1e7,fiber:stock.fiber??0,
      parent:rel?.parent??null,slot:rel?.slot??null,kind:rel?.kind??null};
    members.push(member);
  }
  let previous=0;
  for(const [a,b]of runs.sort((a,b)=>a[0]-b[0])){require(a===previous&&a<b);previous=b}
  require(first===doc.summary.records&&members.length===doc.summary.members&&previous===first);
  return {stocks,entries:members,members};
}

