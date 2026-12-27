import {sectionMother} from '../sections/mother.mjs';
const unpack=v=>Array.from({length:4},(_,i)=>[v[1+i],v[5+i],v[9+i]]);
const pack=P=>[0,...[0,1,2].flatMap(j=>P.map(v=>v[j]))];
function halfRaised(s){
  // Cut through the middle of the level reach; 19-0 gives the end
  // study beside the whole beam and includes a real section at midspan.
  const whole=sectionMother({mother:'raisedEnds',length:2*s.reach});
  const skin=[];
  for (const v of whole.skin) {
    const Q=unpack(v);
    if(Q.every(p=>p[0]>0))continue;
    skin.push(pack(Q.map(([x,y,z])=>[Math.min(x,0),y,z])));
  }
  if(skin.length!==67)throw Error('曲梁半身的收口已变');
  const cap=sectionMother({mother:'return',returns:[s.cut]});
  skin.push(...cap.skin);
  return {skin,domains:skin.length,position(i,[u,v]){
    if(![u,v].every(t=>t>=0&&t<=1))throw Error('曲梁参数域外');
    const [a,b,c,d]=unpack(skin[i]);
    return a.map((x,j)=>x*(1-Math.max(u,v))+d[j]*Math.min(u,v)+b[j]*Math.max(0,u-v)+c[j]*Math.max(0,v-u));
  }};
}
export function joineryMother(s,review=false){
  if(s.mother==='crossedStudy')return crossStudy(s);
  if(s.mother==='halfRaised')return halfRaised(s);
  if(s.mother==='transport'&&s.returns){
    const t=sectionMother(s,review),r=sectionMother({mother:'return',returns:s.returns},review);
    return {skin:t.skin.concat(r.skin),domains:t.domains+r.domains,
      position(i,p){return i<t.domains?t.position(i,p):r.position(i-t.domains,p)}};
  }
  return sectionMother(s,review);
}
// Sectional sweeps only. End cuts on the small dowels are skew. The right
// lip has an interrupted outer arris and a second return at the offset seam.
function crossStudy({rail:B,wall:W,sockets}){
  const skin=[],children=[];
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const write=(a,b,c,d)=>skin.push(pack([a,b,d,c]));
  const stop=(fiber)=>children.push({fiber,start:children.at(-1)?.end||0,end:skin.length});
  const sweep=(a,b,skip=[])=>{
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      if(!skip.includes(j))write(a[j],a[k],b[k],b[j]);
    }
  };
  const start=B.datum,far=add(start,[...B.travel,0]);
  function board(p,q){const h=[0,0,B.depth];return [p,q,add(q,h),add(p,h)]}
  const a=board(start,add(start,[B.width,0,0])),b=board(far,add(far,[...B.bevel,0]));
  write(...a);write(...b);sweep(a,b);stop(1);
  const t=W.thickness;
  const [heel,joint,head]=W.stations.map(([x,y,z,width,fall,shift])=>[
    [x,y,z],[x+width,y,z+fall],[x+width,y+t,z+fall+shift],[x,y+t,z+shift]
  ]);
  write(...heel);write(...head);sweep(heel,joint,[1]);sweep(joint,head,[1]);
  const foot=[W.shoulder,add(W.shoulder,[W.toeShift,t,0])];
  const knee=add(foot[0],W.rise),step=[knee,add(knee,W.stepShift)];
  write(heel[1],heel[2],foot[1],foot[0]);
  write(step[0],step[1],joint[2],joint[1]);write(joint[1],joint[2],head[2],head[1]);
  const [cx,cz,r,startAngle,dt,oy,sy]=W.arc;
  const section=(outer,j)=>{
    const post=[foot[j],joint[j+1],top[j]];
    const u=outer[2]<post[1][2]?0:1;
    const A=post[u],B=post[u+1],f=(outer[2]-A[2])/(B[2]-A[2]);
    return A.map((v,i)=>v+f*(B[i]-v));
  };
  const top=W.openEnds.map((dz,j)=>{
    const z=head[1][2]-dz,x=head[1][0]+dz*(joint[1][0]-head[1][0])/(head[1][2]-joint[1][2]);
    return [x,oy+sy*x+t*j,z];
  });
  let prior=null;
  for(let i=0;i<=10;i++){
    const angle=startAngle+i*dt,x=cx+r*Math.cos(angle),z=cz+r*Math.sin(angle);
    const F=[x,oy+sy*x,z], [first,last]=i===10?top:[F,add(F,W.lipShift)];
    const now=[section(first,0),first,last,section(last,1)];
    if(prior)sweep(prior,now,i===10?[1,3]:[3]);
    else write(...now);
    prior=now;
  }
  const shoulder=head[1].map((v,j)=>v-(j===0?W.notch:0));
  write(foot[0],foot[1],step[1],step[0]);write(step[0],step[1],add(shoulder,[W.stepShift[0],t,0]),shoulder);
  stop(2);
  for(const {fiber,crosscuts}of sockets){
    let prev=null;
    for(const [ix,[x,y,z,radius,other,rake]] of crosscuts.entries()){
      const site=[x,y,z];
      const edge=Array.from({length:12},(_,j)=>{
        const a=j*Math.PI/6,c=Math.cos(a),p=[x+radius*c,y,z];
        p[fiber]+=c*rake;p[3-fiber]+=other*Math.sin(a);return p;
      });
      if(prev)sweep(prev,edge);
      if(!prev||ix+1===crosscuts.length)for(let j=0;j<12;j++)write(edge[j],edge[(j+1)%12],site,site);
      prev=edge;
    }
    stop(fiber);
  }
  return {skin,domains:skin.length,children,position(i,[u,v]){
    if(![u,v].every(t=>t>=0&&t<=1))throw Error('截面参数域外');
    const [a,b,c,d]=unpack(skin[i]);
    return a.map((x,j)=>x*(1-Math.max(u,v))+d[j]*Math.min(u,v)+b[j]*Math.max(0,u-v)+c[j]*Math.max(0,v-u));
  }};
}
