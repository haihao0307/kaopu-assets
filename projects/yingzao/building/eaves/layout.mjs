// Layout only. This index never writes to the assembly or a source pose.
// The first site is the actual low end of the corner-family 224 member.
const metric=(vector,k)=>vector.map(x=>x*k);
const add=(...xs)=>xs.reduce((p,q)=>p.map((x,i)=>x+q[i]));
function local(law,row,n){
 const [first,second]=law.pitch;
 const y=Math.min(n,9)*first+Math.max(n-9,0)*second+
   Number(n>=52)*(first-second)+Number(n>=55)*(first-second)+
   (n===57?row.lastPitch-second:0);
 let x,z;
 if(n<9){
  [x,z]=law.corner[n===7?6:n===8?7:n];
 }else if(n<29){
  const [origin,height,step,dx,dz]=law.band;
  const level=n<=11?11-n:n<=15?15-n:[22,24,27].includes(n)?1:0;
  x=origin-dx*level;z=height-(n-11)*step-dz*level;
 }else if(n<48){
  const [origin,height,step,dx,dz]=law.middle;
  const level=n===38?-1:n===39?1:0;
  x=origin+level*dx;z=height-(n-29+Number(n===39))*step+level*dz;
 }else [x,z]=law.flat;
 return [x,y,z];
}
function normalSite(doc,row,n){
 const [along,across,h]=local(doc.law,row,n);
 const q=[0,0,h];q[row.axis]=row.sign*along;q[1-row.axis]=row.inward*across;
 return add(row.origin,q);
}
function site(doc,row,n){
 // One extra side site lies at the midpoint of its two actual neighbors.
 if(row.axis===0 && row.inward===1 && n===28){
  const back=doc.rows.find(r=>r.axis===0&&r.sign===row.sign&&r.inward===-1);
  return metric(add(normalSite(doc,row,27),normalSite(doc,back,29)),.5);
 }
 return normalSite(doc,row,n);
}
export function locate(doc,group){
 const row=doc.rows.find(r=>r.groups.includes(group));if(!row)return null;
 const n=row.groups.indexOf(group),type=Math.min(n,5),family=doc.law.families[type];
 const a=row.axis,b=1-row.axis,c=doc.law.cos,s=Math.sqrt(1-c*c);
 const forward=[0,0,s],across=[0,0,0],up=[0,0,c];
 forward[a]=c*row.sign;across[b]=row.inward;up[a]=-s*row.sign;
 const low=site(doc,row,n),length=doc.law.length[type],high=add(low,metric(forward,length));
 const toWorld=([u,v,w])=>add(low,metric(across,u),metric(up,v),metric(forward,w));
 return {group,family,row:row.id,station:n+1,low,high,forward,across,up,length,toWorld,section:type===5?'squareEnd':'rakedEnd',physicalJoint:null};
}
export function exchange(doc,group,p){
 const g=doc.gaps.find(x=>x.group===group);
 if(!g)throw RangeError('No documented cross-slope relationship');
 const source=doc.rows.find(r=>r.groups.includes(g.peer)),target=doc.rows.find(r=>r.groups.includes(group));
 // The two local axes are exchanged WITHOUT moving either assembly.
 const sign=target.sign*source.sign;
 return add(target.origin,[sign*(p[1]-source.origin[1]),sign*(p[0]-source.origin[0]),p[2]-source.origin[2]]);
}
