import {frameMother} from '../frames/mother.mjs';
const blend=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
// Fixed template recovered from 45-1, member starting at record 22206.
// The two cheeks have slightly different gauges. The carrier is governed
// by its full span. Only the middle varies among the seven observed spans.
function raisedEnds(length){
  if(!(Number.isFinite(length)&&length>54.574))throw Error('挤压跨距过短');
  const strips=[];
  const add=(a,b,c,d,flip=false)=>strips.push(flip?[b,d,a,c]:[a,b,c,d]);
  const hi=[
    [0,-1.965148,1.971860,0,-1.965148,1.971860,0],
    [1.57481,-3.38247,3.38918,2.07011,-3.02642,3.01970,3.30710],
    [4.72441,-4.44546,4.45217,3.62268,-3.97552,3.96880,5.78741],
    [9.44882,-5.15412,5.16084,4.65775,-4.60825,4.60154,7.44095],
    [15.74803,-5.50846,5.51517,5.17526,-4.92462,4.91790,8.26772]
  ];
  // Independent longitudinal shapes of the five bottom rails on each
  // cheek. h is the centre-line height, i is the inwards distance.
  const lo=[
    [11.41732,1.968505,-8.26772,1.968505,-8.26772],
    [12.99213,3.52756,-6.08427,3.149605,-7.48032,14.57134,-7.61743],
    [16.14173,4.519685,-4.44669,4.035435,-6.88976,16.99692,-7.20439,16.48931,2.430795,-7.07091,16.82915,.818435,-7.18286],
    [20.86614,5.181105,-3.35497,4.625985,-6.49606,21.28419,-6.86978,21.01714,2.996775,-6.69359,21.16478,1.360390,-6.82156],
    [27.16536,5.511815,-2.80910,4.921260,-6.29921,27.28675,-6.69290,27.20677,3.286915,-6.50017,27.24726,1.645505,-6.63148]
  ];
  const ends=[];
  for(const side of [-1,1]){
    const pt=(x,y,z)=>[side*(length/2-x),y,z];
    const top=hi.map(([x,L,R,h,l,r,H])=>[pt(x,L,h),pt(x,l,H),pt(x,r,H),pt(x,R,h)]);
    const bottom=lo.map(([x,w,t,W,T,i,h,b,s,H,c,j,z],index)=>{
      const half=sign=>{
        const dx=(u,v,k)=>pt(u,sign*v-.003355,k);
        const lane=[dx(x,w,t),dx(x,W,T)];
        if(index>1)lane.push(dx(b,s,H),dx(c,j,z));
        return lane;
      };
      return [...half(-1),...(index?[pt(i,-.003355,h)]:[]),...half(1).reverse()];
    });
    const lead=bottom[0];
    add(top[0][0],top[0][3],lead[0],lead[3]);
    for(let i=1;i<5;i++){
      const a=top[i-1],b=top[i],c=bottom[i-1],d=bottom[i];
      for(let j=0;j<3;j++)add(a[j],a[j+1],b[j],b[j+1],i>1&&j<2);
      add(a[0],c[0],b[0],d[0]);
      add(a[3],c.at(-1),b[3],d.at(-1),true);
      if(i===1){
        for(let j=0;j<2;j++){
          const x=j?3:0,y=j?3:1,r=c[x];
          add(r,r,d[x],d[x+1]);add(r,r,d[y],d[2]);
        }
        add(c[0],c[3],d[2],d[2]);
      }else if(i===2){
        for(let j=0;j<2;j++){
          const k=j?3:0,n=j?7:0;
          add(c[k],c[k+1],d[n],d[n+1],!!j);
          add(c[j?3:1],c[2],d[j?7:1],d[j?7:1]);
        }
        for(let j=1;j<7;j++)add(c[2],c[2],d[j],d[j+1]);
      }else{
        for(let j=0;j<8;j++){
          if(i===3&&j===5){
            // A short return between the heel and the next cheek station.
            const u=blend(c[6],c[5],.953399),v=blend(c[5],d[5],.040371);
            add(c[5],v,u,u);add(u,v,d[6],d[5],true);add(u,c[6],d[6],d[6]);
          }else add(c[j],c[j+1],d[j],d[j+1],j!==0&&!(i===3&&j===4));
        }
      }
    }
    ends.push([...top[4],...bottom[4].reverse()]);
  }
  const [a,b]=ends;
  for(let j=0;j<a.length;j++){const h=(j+1)%a.length;add(a[j],a[h],b[j],b[h]);}
  return {domains:strips.length,
    position(i,[u,v]){
      if(!(u>=0&&u<=1&&v>=0&&v<=1))throw Error('参数超界');
      const [a,b,c,d]=strips[i];
      return a.map((x,h)=>x*(1-Math.max(u,v))+d[h]*Math.min(u,v)+b[h]*Math.max(0,u-v)+c[h]*Math.max(0,v-u));
    },
    skin:strips.map(q=>[0,...[0,1,2].flatMap(i=>q.map(p=>p[i]))])};
}
export function sectionMother(s,review=false){
  if(s.mother==='raisedEnds')return raisedEnds(s.length);
  return frameMother(s,review);
}
