/** 27-2 and 27-4. All object coordinates stay in the original SketchUp space.
 * Only registers for functions and assembly transforms are compiled. There is
 * no triangle array, source facet cache, raster substitution or intersection. */
import {SlottedShoulderMother} from '../../r55/mother.mjs';
const EPS=4.1e-5;
const mix=(a,b,s)=>a+s*(b-a);
const lerp=(q,t,u)=>mix(mix(q[0],q[1],t),mix(q[2],q[3],t),u);
const move=(v,m)=>m[0].map((_,i)=>v.reduce((n,x,j)=>n+x*m[j][i],0));
const mul=(a,b)=>a.map(row=>move(row,b));
const equal=(a,b)=>Math.abs(a-b)<EPS;
const check=(x,msg)=>{if(!x)throw Error(msg)};
const uv=(v)=>{check(v.length===3&&v.every(x=>x>=0&&x<=1),'Material domain outside [0,1]³')};

// One volume law for square stock, sloping cuts, drafted shoulders, grooves
// and interlocking arms. x is depth, y is run, z is filled between two gauges.
// Both x and y can drift across the run in the skewed three-piece apex.
function course(t0,t1,lanes){
  check(t0<t1,'thickness');
  for(const q of lanes){
    check(q.length===12&&q.every(Number.isFinite),'section layout');
    check(q[2]>=q[0]-EPS&&q[3]>=q[1]-EPS,'length');
    for(let j=4;j<8;j++)check(q[j+4]>=q[j]-EPS,'reversed level');
  }
  return [t0,t1,lanes];
}
function shoulder(s){
  const x=SlottedShoulderMother({...s,profileMode:'source-chord-contract'});
  const result=[],{height:h,depth:d,width:w,slotFloor:f,slotWidth:g}=s;
  const profile=x.profile.concat([[w/2,f]]);
  for(let j=1;j<profile.length;j++){
    const [a,t0]=profile[j-1],[b,t1]=profile[j],A=d/2+a-w/2,B=d/2+b-w/2;
    result.push(course(t0-h/2,t1-h/2,[[-A,-B,A,B,-a,-b,-a,-b,a,b,a,b]]));
  }
  const ear=(a,b)=>[a,a,b,b,-w/2,-w/2,-w/2,-w/2,w/2,w/2,w/2,w/2];
  result.push(course(f-h/2,h/2,[ear(-d/2,-g/2),ear(g/2,d/2)]));
  return result;
}
function straight(s){
  const [t,a,b]=s.section.map(x=>x/2);
  return [course(-t,t,[[-a,-a,a,a,-b,-b,-b,-b,b,b,b,b]])];
}
function bent(s){
  const first=s.sole[0],last=s.sole.at(-1);
  const top=y=>mix(first[1],last[1],(y-first[0])/(last[0]-first[0]));
  return [course(-s.width/2,s.width/2,s.sole.slice(1).map(([e,z],i)=>{
    const [b,h]=s.sole[i];return [b,b,e,e,h,h,z,z,top(b),top(b),top(e),top(e)];
  }))];
}
function skew(s){
  const [lo,hi]=s.heights,rows=[];
  check(hi>lo,'skew ends');
  for(let i=1;i<s.run.length;i++){
    const [left,right,a,b]=s.run[i-1],[L,R,c,d]=s.run[i],z=i===2?hi:lo;
    rows.push([[left,right,L,R],[a,b,c,d],[lo,lo,z,z],[hi,hi,hi,hi]]);
  }
  if(s.tongue){
    const [[x,y],[l,a],[r,b]]=s.tongue;
    rows.push([[x,x,l,r],[y,y,a,b],[lo,lo,lo,lo],[lo,lo,hi,hi]]);
  }
  return rows;
}
function intervals(s){
  switch(s.mother){
    case 'rail':return straight(s);
    case 'bentSole':return bent(s);
    case 'slottedShoulder':return shoulder(s);
    case 'sectionSweep':return s.courses.map(items=>{
      const [a,b,...q]=items.map(v=>s.gauge[v]),spans=[];
      check(q.length&&q.length%12===0,'bad course');
      for(let i=0;i<q.length;i+=12)spans.push(q.slice(i,i+12));
      return course(a,b,spans);
    });
    default:throw Error('Unknown pavilion mother '+s.mother);
  }
}
// Gauge transitions of continuous material. Cancel internal contact between
// adjoining intervals. No hidden end caps are planted across an opening.
function exposed(gauges,push){
  const lines=gauges.toSorted((a,b)=>a[0]+a[1]-b[0]-b[1]);
  check(lines.length%2===0,'open intervals');
  for(let i=0;i<lines.length;i+=2){
    const a=lines[i],b=lines[i+1];
    if(equal(a[0],b[0])&&equal(a[1],b[1]))continue;
    check(a[0]<=b[0]+EPS&&a[1]<=b[1]+EPS,'crossing gauges');
    push(a,b);
  }
}
function sectionSkin(data,permute){
  const out=[],planes=new Map();
  const emit=(axis,x,p,q)=>out.push([axis,...x,...p,...q]);
  for(const [a,b,lanes] of data){
    const x=[a,b,a,b],walls=[];
    for(const q of lanes){
      const run=q.slice(0,4);
      for(const off of [4,8])emit(permute,x,run,q.slice(off,off+4));
      for(const i of [0,1]){
        const level=i===0?a:b;
        if(!planes.has(level))planes.set(level,[]);
        if(q[2+i]-q[i]>EPS)planes.get(level).push([q[i],q[i+2],q[i+4],q[i+6],q[i+8],q[i+10]]);
        const j=i*2;
        let wall=walls.find(r=>equal(r.at[0],q[j])&&equal(r.at[1],q[j+1]));
        if(!wall)walls.push(wall={at:[q[j],q[j+1]],levels:[]});
        wall.levels.push(q.slice(j+4,j+6),q.slice(j+8,j+10));
      }
    }
    for(const {at,levels} of walls)exposed(levels,(l,h)=>emit(permute,x,[...at,...at],[...l,...h]));
  }
  for(const [t,runs] of planes){
    const knots=[...new Set(runs.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b);
    for(let i=1;i<knots.length;i++){
      const a=knots[i-1],b=knots[i];
      if(b-a<EPS)continue;
      const levels=[];
      for(const [x,y,l0,l1,h0,h1] of runs){
        if(x>a+EPS||b>y+EPS)continue;
        const along=(u,v)=>[a,b].map(e=>mix(u,v,(e-x)/(y-x)));
        levels.push(along(l0,l1),along(h0,h1));
      }
      exposed(levels,(l,h)=>emit(permute,[t,t,t,t],[a,b,a,b],[...l,...h]));
    }
  }
  return out;
}
function skewSkin(rows){
  const out=[];
  for(const [i,[x,y,z,Z]] of rows.entries()){
    for(const p of [z,Z])out.push([0,...x,...y,...p]);
    for(const e of [0,1]){
      const side=q=>[q[e],q[e+2],q[e],q[e+2]];
      out.push([0,...side(x),...side(y),z[e],z[e+2],Z[e],Z[e+2]]);
      const k=2*e;
      if((e===0&&i===0)||(e===1&&i===rows.length-1)){
        const end=q=>[q[k],q[k+1],q[k],q[k+1]];
        out.push([0,...end(x),...end(y),z[k],z[k+1],Z[k],Z[k+1]]);
      }
    }
  }
  return out;
}
export function mother(s){
  if(s.mother==='turnedShaft'){
    const {chords,gauges}=s;
    const position=(i,q)=>{
      uv(q);const [u,v,w]=q,[z0,r0]=gauges[i],[z1,r1]=gauges[i+1];
      const radius=w*mix(r0,r1,u),phase=v*chords,j=Math.floor(phase),a=2*Math.PI/chords;
      return [Math.cos,Math.sin].map(f=>radius*mix(f(j*a),f((j+1)*a),phase-j)).concat(mix(z0,z1,u));
    };
    const trace=[...gauges,[gauges.at(-1)[0],0]];
    if(s.lowerCap)trace.unshift([gauges[0][0],0]);
    const skin=trace.slice(1).map(([z,r],i)=>[2,...trace[i],z,r,chords]);
    return {position,skin};
  }
  const permute=s.mother==='slottedShoulder'?1:0;
  const data=s.mother==='skewBrace'?null:intervals(s);
  const rows=data?data.flatMap(([a,b,lanes])=>lanes.map(q=>[[a,b,a,b],q.slice(0,4),q.slice(4,8),q.slice(8,12)])):skew(s);
  const position=(i,q)=>{
    uv(q);const [t,u,v]=q,[gauge,length,low,high]=rows[i];
    const x=lerp(gauge,t,u),y=lerp(length,t,u),z=mix(lerp(low,t,u),lerp(high,t,u),v);
    return permute?[z,x,y]:[x,y,z];
  };
  const skin=data?sectionSkin(data,permute):skewSkin(rows);
  // Preserve unpaired seams recorded at the original join. They never count
  // as extra volume, and they use the bearing timber's axes and grain.
  if(s.return?.mode==='shoulderBridge'){
    const [low,high]=s.return.width.map(i=>s.gauge[i]);
    const path=s.return.stops.map(pair=>pair.map(i=>s.gauge[i]));
    for(let i=1;i<path.length;i++){
      const [a,y]=path[i-1],[b,Y]=path[i];
      skin.push([0,a,b,a,b,y,Y,y,Y,low,low,high,high]);
    }
  }else if(s.return?.mode==='splayedLane'){
    const [x,r,a,b]=s.return.parameters;
    for(const side of [-1,1])skin.push([0,x,x,x,x,a,a-r,b,b+r,0,side*r,0,side*r]);
  }
  return {position,skin,domains:rows.length};
}
export function compilePavilion(p){
  check(p.schema==='kaopu.yingzao.27/1','Pavilion format');
  const stocks=p.stocks.map((s,i)=>{try{return mother(s);}catch(e){throw Error('stock '+i+' '+e.message);}});
  const members=[];
  let record=0;
  for(const inst of p.instances){
    const {children}=p.assemblies[inst.assembly];
    check(inst.firstID===members.length&&inst.firstRecord===record,'identity mismatch');
    for(const [slot,child] of children.entries()){
      const id=members.length;
      const axes=mul(child.axes,inst.axes);
      const origin=move(child.offset,inst.axes).map((x,i)=>x+inst.origin[i]);
      const role=p.roles[child.role],stage=child.stage??inst.stage,stock=child.stock;
      check(Number.isInteger(role)&&role>=0&&role<=255,'material role');
      members.push({id,stage,slot,stock,role,origin,axes,fiber:p.stocks[stock].fiber,firstRecord:record});
      record+=child.records;
    }
  }
  check(members.length===541&&record===56112,'pavilion coverage');
  return {members,stocks};
}
