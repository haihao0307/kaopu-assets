import {mother as pavilion} from '../pavilion27/mother.mjs';
import {BeveledAxial182} from '../../display/section-extrusion/G13-beveled-182/mother.mjs';
import {TabbedLongBeam} from '../../display/section-extrusion/F01-long/mother.mjs';
import {shaped} from './shoulder.mjs';
import {corner} from './corner.mjs';

function domain(q){
  if(q.length!==3||!q.every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('材料坐标超出范围');
}
const mix=(a,b,u)=>u===0?a:u===1?b:a+(b-a)*u;
function lathe(s){
  const {chords:n,profile,bands}=s;
  if(!Number.isInteger(n)||n<3||!Array.isArray(bands)||bands.length<1||
     !profile.every(([h,r])=>Number.isFinite(h+r)&&r>=0))throw Error('回转轮廓无效');
  const skin=bands.map(([i,j])=>[2,...profile[i],...profile[j],n]);
  function position(i,q){
    domain(q);
    const [u,v,w]=q,[,z0,r0,z1,r1]=skin[i];
    const a=2*Math.PI/n,k=v*n,j=Math.floor(k);
    const r=w*mix(r0,r1,u);
    return [Math.cos,Math.sin].map(f=>r*mix(f(j*a),f((j+1)*a),k-j)).concat(mix(z0,z1,u));
  }
  return {position,skin,domains:skin.length};
}
// Measured terminals where the source brush stops on an interface have no
// end closure. A stepped return is a sweep of the recorded *width interval*,
// not inferred stock occupying the clearance. There is no positive thickness
// for an isolated return, and it can never be used as a bearing volume.
function returnLaw({axes,track,levels}){
  const [i,j,k]=axes,[a,b,c]=track;
  function position(number,q){
    domain(q);
    const [u,v]=q,[x,X,l,L,h,H]=levels[number];
    const t=mix(x,X,u),w=mix(mix(l,L,u),mix(h,H,u),v);
    const p=[];
    p[i]=t;p[j]=w;p[k]=a*t+b*w+c;
    return p;
  }
  const skin=levels.map((row,n)=>{
    const p=[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>position(n,[u,v,0]));
    return [0,...[0,1,2].flatMap(d=>p.map(pt=>pt[d]))];
  });
  return {position,skin,domains:levels.length};
}
const channels=quad=>[0,...[0,1,2].flatMap(d=>quad.map(p=>p[d]))];
function inherited(source) {
  const patches=source.domains();
  const position=(i,q)=>{domain(q);return patches[i].position(q[0],q[1]);};
  const skin=patches.map((p,i)=>channels([[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>position(i,[u,v,0]))));
  return {skin,position,domains:patches.length};
}
// One carried section along all of the measured stations. Side parameter
// charts interpolate the section width and the changing transport frame.
function transport({profile,frames,ruling}){
  const n=profile.length;
  if(![4,5].includes(n)||frames.length!==ruling.length+1)throw Error('长跨截面不连续');
  const rings=frames.map(f=>profile.map(([y,z])=>[0,1,2].map(i=>f[i]+y*f[i+3]+z*f[i+6])));
  const edges=[];
  for(let j=0;j<ruling.length;j++){
    const a=rings[j],b=rings[j+1];
    for(let i=0;i<n;i++){
      const l=(i+1)%n;
      edges.push(ruling[j]&(1<<i)?[a[i],a[l],b[i],b[l]]:[a[l],b[l],a[i],b[i]]);
    }
  }
  for(const t of [rings[0],rings.at(-1)]){
    if(n===4)edges.push([t[0],t[1],t[3],t[2]]);
    else edges.push([t[0],t[1],t[4],t[2]],[t[4],t[2],t[4],t[3]]);
  }
  function position(i,q) {
    domain(q);
    const [u,v]=q,[a,b,c,d]=edges[i];
    return a.map((x,j)=>mix(mix(x,b[j],u),mix(c[j],d[j],u),v));
  }
  return {skin:edges.map(channels),domains:edges.length,position};
}
// The ruling may be a physical crease. A single continuous material-domain
// function preserves its two one-sided derivatives without a GPU mesh.
function ruled(s){
  const base=shaped(s),diagonal=new Set(s.diagonal),chosen=s.parts||base.map((q,i)=>i);
  const paths=chosen.map(i=>{
    const [a,b,c,d]=base[i];return diagonal.has(i)?[b,c,d,a]:[a,b,c,d];
  });
  if(s.toeLength!==undefined){
    const x=3.550049,X=7.48703,h=8.2677175,y=-s.toeLength,Y=11.41732;
    const lo=[[x,y,0],[X,y,0],[X,Y,0],[x,Y,0]],hi=[[x,y,h],[X,y,h],[X,0,h],[x,0,h]];
    paths.push(lo,hi);
    for(let i=0;i<4;i++){const j=(i+1)%4;paths.push([lo[i],lo[j],hi[j],hi[i]]);}
  }
  function position(i,q){
    domain(q);const [x,y]=q,[a,b,c,d]=paths[i];
    return a.map((v,j)=>v*(1-Math.max(x,y))+c[j]*Math.min(x,y)+b[j]*Math.max(0,x-y)+d[j]*Math.max(0,y-x));
  }
  return {skin:paths.map(([a,b,c,d])=>channels([a,b,d,c])),position,domains:paths.length};
}
function croppedSpans({sections,runs},reviewCoincident){
  // Each end has separate bottom/top X and Z gauges. Its centre and
  // transverse width are measured in the same source frame for both rails.
  const rings=sections.map(([a,z,b,t,c,w,skew])=>[
    [a-skew,c-w,z],[a+skew,c+w,z],[b+skew,c+w,t],[b-skew,c-w,t]]);
  const edges=[];
  for(const {path,open=[],partial=[],shared=[],capStep}of runs){
    const start=rings[path[0]],end=rings[path.at(-1)],boundaries=[start,end];
    for(let j=1;j<path.length;j++){
      const a=rings[path[j-1]],b=rings[path[j]];
      for(let i=0;i<4;i++){
        const h=(i+1)%4;
        boundaries.push([a[i],a[h],b[h],b[i]]);
      }
    }
    partial.forEach(([i,p,q])=>{
      const [a,b,c,d]=boundaries[i],m=([x,y,z],[u,v,w],t)=>[mix(x,u,t),mix(y,v,t),mix(z,w,t)];
      boundaries[i]=[m(a,d,p),m(b,c,p),m(b,c,q),m(a,d,q)];
    });
    if(capStep){
      const [dx,dz,inset]=capStep,[a,b,c,d]=start;
      const step=[c[0],c[1]-inset,c[2]],lip=[d[0]+dx,d[1],d[2]+dz];
      boundaries[0]=[a,b,c,step];boundaries.push([a,step,lip,d]);
    }
    for(const [i,[a,b,c,d]]of boundaries.entries())if(!open.includes(i)&&(reviewCoincident||!shared.includes(i))){
      edges.push([a,b,d,c]);
    }
  }
  return {skin:edges.map(channels),position(i,q){
    domain(q);const [x,y]=q,[a,b,c,d]=edges[i];return a.map((v,j)=>mix(mix(v,b[j],x),mix(c[j],d[j],x),y));
  },domains:edges.length};
}
function sixWay({gauge:g,offset,part}){
  // Two orthogonal carriers and a through diagonal. The same heel, slot
  // and neck act in six opposed directions with a shorter retreat on two.
  const l=Math.SQRT1_2,paths=[];
  for(const [i,[x,y]]of [[1,0],[0,1],[l,l],[-1,0],[0,-1],[-l,-l]].entries()){
    const reach=i===3||i===4?14:16,advance=i===2||i===5?offset:0;
    const toe=reach+4+advance,inner=9+advance,outer=toe+1;
    const heel=[0,.4,.7,.9,1,1].map((v,i)=>[toe+reach*v,[-10.5,-9.6,-7.8,-5.1,-1.5,4.5][i]]);
    // Quarter-circle at the mouth. The upper shoulder follows independent
    // measured stations and a straight terminal, with no imposed symmetry.
    const lip=[0,1,2,3].map(t=>[3*Math.sin(t*Math.PI/6),4.5-3*Math.cos(t*Math.PI/6)]);
    lip.push([1.078702/g,2.367013/g],[.80855/g,2.907326/g],[1,8.5],[1,10.5]);
    const rel=(a,b)=>lip.map(([d,h])=>[a+b*d,h]);
    const draw=(curve,start)=>{
      for(let j=0;j<curve.length-1;j++){
        // The original author stored four interior returns in the later
        // component block, sharing the same profile, grain and frame.
        const residual=(i===2&&((start===0&&j===3)||(start===2&&(j===3||j===6))))||
          (i===5&&start===0&&j===4);
        if((part===1)!==residual)continue;
        let bands=start===0?[[-5,5]]:start===2&&j>=3?[[-4,4]]:[[-5,-4],[4,5]];
        const fn=([t,h],w)=>[(t*x-w*y)*g,(t*y+w*x)*g,h*g];
        for(const [s,e]of bands)paths.push([fn(curve[j],s),fn(curve[j],e),fn(curve[j+1],s),fn(curve[j+1],e)]);
      }
    };
    draw(heel,0);draw(rel(inner,-1),1);draw(rel(outer,1),2);
  }
  return {skin:paths.map(channels),domains:paths.length,position(i,q){
    domain(q);const [x,y]=q,[a,b,c,d]=paths[i];return a.map((v,j)=>mix(mix(v,b[j],x),mix(c[j],d[j],x),y));
  }};
}
export function frameMother(s,reviewCoincident=false){
  let base;
  switch(s.mother){
    case 'miteredArm': {
      const paths=corner(s,reviewCoincident);
      return {skin:paths.map(channels),domains:paths.length,position(i,q){
        domain(q);const [x,y]=q,[a,b,c,d]=paths[i];
        return a.map((v,j)=>mix(mix(v,b[j],x),mix(c[j],d[j],x),y));
      }};
    }
    case 'joinedLathe':return lathe(s);
    case 'crossedThree':base=sixWay(s);break;
    case 'croppedSpans':return croppedSpans(s,reviewCoincident);
    case 'shoulder':return ruled(s);
    case 'transport':{
      const span=transport(s);
      if(reviewCoincident&&s.repeated!==undefined)span.skin.push(span.skin[s.repeated]);
      return span;
    }
    case 'beveled182':return inherited(BeveledAxial182(s.parameters));
    case 'tabBeam':return inherited(TabbedLongBeam(s.parameters));
    case 'return':base={skin:[],domains:0};break;
    default:base=pavilion(s);
  }
  if(s.ports){
    const opening=new Set(s.ports);
    if(opening.size!==s.ports.length||!s.ports.every(i=>base.skin[i]))throw Error('开口超出边界');
    base.skin=base.skin.filter((_,i)=>!opening.has(i));
  }
  if(reviewCoincident&&s.repeatReturns)base.skin=base.skin.concat(s.repeatReturns.flatMap(r=>returnLaw(r).skin));
  if(!s.returns)return base;
  const child=[base,...s.returns.map(returnLaw)];
  if(reviewCoincident)for(const [i,r]of s.returns.entries()){
    for(let j=1;j<(r.identities||1);j++)child.push(child[i+1]);
  }
  function position(i,q){
    for(const atom of child){
      if(i<atom.domains)return atom.position(i,q);
      i-=atom.domains;
    }
    throw Error('范围外的截段');
  }
  return {skin:child.flatMap(c=>c.skin),domains:child.reduce((n,x)=>n+x.domains,0),position};
}

