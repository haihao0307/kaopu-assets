// 卷三十 合柱鼓卯第七. The visible section is a short slice at a key,
// not a claim about the unseen depth of a stopped groove or a complete column.
import {sets} from './interfaces.mjs';
export const leaf='cd0b4d42ea8f946c771268231a100b8ba0e5f2055fa5881c287ef6a8cc2260b0';
const rot=t=>[[Math.cos(t),Math.sin(t),0],[-Math.sin(t),Math.cos(t),0],[0,0,1]];
// PDF 65, normalised reading width 555: centre 131, radius 41,
// key centres 110 and 151. Waist and flare are estimates from the plan.
export function profile(n,r=20.5){
 if(![2,3,4].includes(n)||!(r>0))throw Error('合柱分段');
 const unit=r/41,half=Math.PI/n;
 return {n,r,half,c:20.5*unit,run:(n===4?11:12)*unit,waist:5.1*unit,wide:8.8*unit,h:18*unit};
}
export function surfaces(p){
 const {r,half,c,run,waist,wide,h}=p;
 if(run/Math.tan(half)>=c-wide||Math.hypot(c+wide,run)>=r)throw Error('鍵槽越過分瓣邊界');
 const body=[],lock=[];
 function patch(out,...v){out.push([0,...[0,1,2].flatMap(i=>v.map(a=>a[i]))])}
 const wall=(out,a,b)=>patch(out,[...a,0],[...b,0],[...a,h],[...b,h]);
 function face(out,a,b,d,e){
  patch(out,[...a,h],[...b,h],[...d,h],[...e,h]);
  patch(out,[...d,0],[...e,0],[...a,0],[...b,0]);
 }
 const contour=t=>[c-waist-(wide-waist)*t,c+waist+(wide-waist)*t];
 for(const sign of [1,-1]){
  // Cut both radial faces from the same key contour. Share all seam stations.
  const local=(x,y)=>[x*Math.cos(half)+y*Math.sin(half),sign*(x*Math.sin(half)-y*Math.cos(half))];
  const key=(x,y)=>[x,sign*y];
  const stations=[0,Math.asin(run/r),half];
  for(let part=0;part<2;part++){
   const steps=part?56:16;
   const sample=i=>{
    const theta=stations[part]+(stations[part+1]-stations[part])*i/steps;
    const y=r*Math.sin(theta),x=r*Math.cos(theta);
    const a=y/Math.tan(half);
    const [l,u]=contour(Math.min(1,y/run));
    return {a:local(a,y),b:local(x,y),l:local(l,y),u:local(u,y),k:key(l,y),j:key(u,y)};
   };
   for(let i=0;i<steps;i++){
    const A=sample(i),B=sample(i+1);
    wall(body,A.b,B.b);
    if(!part){
     face(body,A.a,A.l,B.a,B.l);face(body,A.u,A.b,B.u,B.b);
     wall(body,A.l,B.l);wall(body,A.u,B.u);
     face(lock,A.k,A.j,B.k,B.j);wall(lock,A.k,B.k);wall(lock,A.j,B.j);
     if(!i){wall(body,A.a,A.l);wall(body,A.u,A.b)}
     if(i===steps-1){wall(body,B.l,B.u);wall(lock,B.k,B.j)}
    }else{
     // Divide the uncut region at the same shoulder stations as the return.
     const a0=run/Math.tan(half),x0=Math.sqrt(r*r-run*run);
     const split=(P,k)=>P.a.map((v,j)=>v+(P.b[j]-v)*(k-a0)/(x0-a0));
     const line=P=>[P.a,split(P,c-wide),split(P,c+wide),P.b],L=line(A),U=line(B);
     for(let j=0;j<3;j++)face(body,L[j],L[j+1],U[j],U[j+1]);
    }
   }
  }
 }
 return [body,lock];
}
export function keyed(n,table){
 const id='key-'+n,p=profile(n),skins=surfaces(p),stocks=new Map(),members=[],move=[],ports=[];
 const entries=['sector','key'];
 for(const [i,key] of entries.entries()){
  table.stocks[key]={stock:{mother:i?'waistedKey':'splitColumn',chords:1}};
  stocks.set(key,{skin:skins[i]});
 }
 for(let j=0;j<n;j++){
  const theta=2*j*p.half;
  for(let k=0;k<2;k++){
   const member=2*j+k,axes=rot(theta+(k?0:p.half));
   const origin=k?[0,0,15]:axes[0].map(x=>x*5);
   members.push({id:member,origin,axes,role:k?10:3,stock:entries[k],stage:1,
    parent:k?2*j:null,kind:k?'鼓卯':null,slot:k?j:null,stone:-1e7,seed:((17+n*12+member)<<16)|(128<<8)|member,fiber:k?1:2,ranges:[]});
   move.push([[member],origin.map(x=>-x),[0,0,0],!!k]);
  }
  ports.push({slot:j,faces:[2*((j+n-1)%n),2*j],key:2*j+1,axis:[0,0,1],contact:null});
 }
 const title=['','','兩段合','三段合','四段合'][n];
 sets[id]=[{title:title+' · Section',parts:members.map(m=>m.id),move,ports,unit:null,contact:null,sequence:null,
 cut:'合柱鼓卯 · '+title+'。先合柱瓣，再沿柱軸試放木鍵。窄腰跨縫，兩端放寬。只顯示柱底一段，槽深待考。',
 evidence:n===2?'依柱底正樣估讀 · Section study':'分瓣依圖題，鍵位類推 · Inferred seats'}];
 const recipe={id,title:'合柱鼓卯 · '+title,sha256:leaf,parts:members,posts:[],ties:[],bounds:[[-26,-26,0],[26,26,24]],angle:[18,61],
 summary:{members:n*2,families:2,records:0},parameters:p};
 return {compiled:{members,entries:members,stocks},recipe};
}