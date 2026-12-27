// Conservative depth ownership only. A touching envelope is NOT a joint.
export function assignOwners({members,stocks}){
 const bounds=new Map();
 for(const [k,{skin}]of stocks){
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  function grow(p){for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  for(const r of skin){
   if(r[0]===2){const d=Math.max(r[2],r[4]);grow([-d,-d,r[1]]);grow([d,d,r[3]]);continue}
   for(let j=1;j<=4;j++)grow(r[0]?[r[j+8],r[j],r[j+4]]:[r[j],r[j+4],r[j+8]]);
  }
  bounds.set(k,{lo,hi});
 }
 const graph=members.map(()=>[]),list=members.map(({id,stock,axes,origin})=>{
  const {lo,hi}=bounds.get(stock),a=origin.slice(),b=origin.slice();
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const x=axes[j][i]*lo[j],y=axes[j][i]*hi[j];a[i]+=Math.min(x,y)-.0005;b[i]+=Math.max(x,y)+.0005;
  }
  return {a,b,id};
 }).sort((u,v)=>u.a[0]-v.a[0]);
 let pairs=0,conflicts=0;
 for(let i=0;i<list.length;i++){
  const {id,a,b}=list[i];
  for(let j=i+1;j<list.length&&list[j].a[0]<=b[0];j++){
   const v=list[j];
   if(v.b[1]<a[1]||v.a[1]>b[1]||v.b[2]<a[2]||v.a[2]>b[2])continue;
   graph[id].push(v.id);graph[v.id].push(id);pairs++;
   if((members[id].stock&7)===(members[v.id].stock&7))conflicts++;
  }
 }
 const colors=new Int16Array(members.length).fill(-1);
 let max=0;
 for(const {id} of list.sort((u,v)=>graph[v.id].length-graph[u.id].length)){
  const used=new Set(graph[id].map(j=>colors[j]));
  let c=0;while(used.has(c))c++;
  max=Math.max(max,c);colors[id]=c;
 }
 if(max>=16)throw Error('构件深度序号超限');
 for(const m of members){
  if(graph[m.id].some(j=>colors[j]===colors[m.id]))throw Error('相邻深度序号重复');
  m.depthClass=colors[m.id];
 }
 return {pairs,conflicts,classes:max+1};
}