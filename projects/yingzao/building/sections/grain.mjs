// Material frame only. Native sections, world transforms and IDs are immutable.
export function grainPath(skin,member){
 const {role,fiber}=member;
 if(![7,8,9,10,11,13,15,16].includes(role)||skin.some(r=>r[0]!==0))return null;
 const pts=skin.flatMap(r=>[1,2,3,4].map(j=>[r[j],r[j+4],r[j+8]]));
 const extent=[0,1,2].map(k=>Math.max(...pts.map(v=>v[k]))-Math.min(...pts.map(v=>v[k])));
 if(role===16&&fiber===1){
   // Each change in pitch has a pair of section rings in the same station.
   const rings=[];
   for(const [,y,z] of pts.sort((a,b)=>a[1]-b[1])){
     if(!rings.length||y-rings.at(-1)[1]>5)rings.push([y,y,z,z]);
     const r=rings.at(-1);r[1]=y;r[2]=Math.min(r[2],z);r[3]=Math.max(r[3],z);
   }
   if(rings.length<2||rings.length>16)throw Error('椽身分段待查 '+member.stock);
   const path=rings.map(([a,b,c,d])=>[(a+b)/2,(c+d)/2,0,0]);
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],dy=b[0]-a[0],dz=b[1]-a[1];
     if(dy<=0)throw Error('椽轴次序异常');
     a[3]=Math.atan2(dz,dy);b[2]=a[2]+Math.hypot(dy,dz);b[3]=a[3];
   }
   return {path};
 }
 // A broad seat cannot use its short vertical extrusion as its longitudinal axis.
 if((role===8||role===9)&&extent[fiber]<.8*Math.max(...extent))return {fiber:extent.indexOf(Math.max(...extent))};
 // Use the dominant parallel edges of straight diagonal braces, not world axes.
 if(role!==15)return null;
 const edges=[];
 for(const r of skin)for(const [i,j]of [[1,2],[3,4],[1,3],[2,4]]){
   const d=[0,4,8].map(k=>r[k+j]-r[k+i]),l=Math.hypot(...d);
   if(Math.abs(d[fiber])<.025*extent[fiber]||l===0)continue;
   const v=d.map(x=>x*Math.sign(d[fiber])/l);
   let g=edges.find(e=>e.v.reduce((s,x,k)=>s+x*v[k],0)>.99995);
   if(!g){g={v,weight:0};edges.push(g)}
   g.weight+=l;
 }
 const best=edges.sort((a,b)=>b.weight-a.weight)[0];
 if(!best||best.v[fiber]>.99995||best.v[fiber]<.70)return null;
 return {dir:best.v};
}