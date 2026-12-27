// Fig. 37. One oblique bearing axis common to the two overlapping stocks.
// Input lengths are local multiples of the measured one-tenth width g.
// Only terminal width/height events are retained. No source faces in the law.
export function corner({unit:g,course:a,span:b,splay:d,tail:e,rake:m,ridge:x0,layer,...s},audit=false){
  const edge=[],high=x=>21-(x-x0)*m,end=x0+21/m,toe=x0+17/m;
  const lip=[[-2,15],[-1.73988,16.51219],[-1.05369,17.88460],[0,19],[0,21]];
  const put=(a,b,c,d)=>edge.push([a,b,c,d]);
  const y=(v,[x,z])=>[x,v,z];
  const loft=(v,w,q)=>q(v).slice(1).forEach((_,j)=>{
    const p=q(v),r=q(w);
    put(y(v,p[j]),y(v,p[j+1]),y(w,r[j]),y(w,r[j+1]));
  });
  const cap=(v,q,z)=>q.slice(1).forEach(([x1,t1],j)=>{
    const [x0,t0]=q[j],b=typeof z==='function'?z:()=>z;
    put([x0,v,b(x0)],[x1,v,b(x1)],[x0,v,t0],[x1,v,t1]);
  });
  const sweep=(w,v,q)=>loft(w,v,()=>q);
  const closed=(w,v,q)=>loft(w,v,t=>{const r=q(Math.abs(t));return r.concat([r[0]]);});
  const u=-8-5*Math.SQRT2,v=-8+5*Math.SQRT2;
  // The three oblique cuts have equal transverse setback |y|. The first
  // two have depth 10g. The cut at the sloping end only rises by 4g.
  if(layer===0)for(const sign of [-1,1]){
    const head=w=>[[-43+w*(4.257225/5),13.14302+w*(1.85698/5)],[-38.54274+w,2],[-32.74274+w,0]];
    const tip=w=>[[e+w,0],[e+w,high(e+w)],[end,0]];
    closed(0,4*sign,w=>[...head(w),[u-w,0],[u-w,10],[v+w,10],[v+w,0],
      [a-w,0],[a-w,10],[b+w,10],[b+w,0],[d-w,0],[d-w,4],[toe,4],[x0,21],...lip.slice().reverse(),[-38.74274,15]]);
    closed(4*sign,5*sign,w=>[...head(w),[u-w,0],[u-w,15],[-38.74274,15]]);
    closed(4*sign,5*sign,w=>[[v+w,0],[a-w,0],[a-w,21],...lip.slice().reverse(),[v+w,15]]);
    closed(4*sign,5*sign,w=>[[b+w,0],[d-w,0],[d-w,high(d-w)],[b+w,high(b+w)]]);
    closed(0,5*sign,tip);
    // Half-width side returns set the open notch width; no seam across
    // the uncut part of the wood.
    const yy=sign*4, side=sign*5;
    cap(yy,[[u-4,15],[v+4,15]],10);
    cap(yy,[[a-4,21],[x0,21],[b+4,high(b+4)]],10);
    cap(yy,[[d-4,high(d-4)],[toe,4]],4);
    cap(side,[[-38.74274,15],[-33.54274,15],[-27.74274,15],[u-5,15]],x=>x<-36?15:x<-30?2:0);
    cap(side,lip.slice(0,4),15);
    cap(side,[[0,21],[v+5,21]],15);
    cap(side,[[v+5,21],[a-5,21]],0);
    cap(side,[[b+5,high(b+5)],[d-5,high(d-5)]],0);
    cap(side,[[e+5,high(e+5)],[end,0]],0);
    if(audit){
      if(sign>0)cap(yy,[[d-4,high(d-4)],[toe,4]],4);
      loft(0,side,t=>[[e+Math.abs(t),0],[end,0]]);
    }
  }
  const cos=1/Math.hypot(1,m),sin=m*cos;
  if(layer===1){
    const knee=s.socket,head=s.landing,base=s.terminal,upper=x=>high(x)+15/cos;
    const face=knee-5,neck=upper(knee);
    // Tapering tongue. Its two shanks have independent offsets from the
    // centre line, 1.5g each at the shoulder and 2g each at the far end.
    for(const sign of [-1,1]){
      const middle=4*sign,side=5*sign,wing=1.5*sign;
      const run=(p,q,h,t,z0,z1)=>{
        put([p,0,z0(p)],[p,h,z0(p)],[q,0,z0(q)],[q,t,z0(q)]);
        if(z1)put([p,0,z1(p)],[p,h,z1(p)],[q,0,z1(q)],[q,t,z1(q)]);
      };
      // Interfaces touching the lower arm are carried once by that arm
      // in the display, and separately by both in the source-side test.
      run(x0,b+4,middle,middle,()=>21,audit?high:null);
      // The innermost part of the tongue has no transverse return on
      // this side of the notch. Keep the opening between both cheeks.
      if(audit)run(b+4,knee,middle,side,high);
      put([b+4,middle,high(b+4)],[b+4,middle,21],[knee,side,high(knee)],[knee,side,21]);
      cap(middle,[[x0,21],[b+4,21]],high);
      const cheek=(x,z)=>[x,sign*(1.5+(knee-x)/10),z];
      put(cheek(b+4,21),[b+4,middle,21],cheek(knee,21),[knee,side,21]);
      put(cheek(knee,21),cheek(knee,neck),cheek(face,21),cheek(face,neck));
      run(face,knee,sign*2,wing,()=>neck);
      sweep(0,sign*2,[[face,21],[face,neck]]);
      sweep(0,side,[[knee,high(knee)],[knee,neck]]);
      if(audit){
        sweep(wing,side,[[knee,high(knee)],[knee,neck]]);
        if(sign<0)sweep(wing,side,[[knee,high(knee)],[knee,21]]);
        for(let j=0;j<2;j++){
          sweep(0,middle,[[knee,high(knee)],[toe,4]]);
          loft(middle,side,t=>[[knee,high(knee)],[d-Math.abs(t),high(d-Math.abs(t))]]);
        }
      }
      // Splay notches on both sides of the shaft. The low cheek is
      // 0.00564g below the opposite datum in Fig.37.
      const z0=sign<0?14.99436:15;
      const bevel=(p,x)=>loft(middle,side,t=>{
        const h=p+x*Math.abs(t);
        return [[h,high(h)],[h,x>0?15:z0]];
      });
      bevel(d,-1);bevel(e,1);
      loft(middle,side,t=>[[d-Math.abs(t),z0],[e+Math.abs(t),15]]);
      loft(0,middle,t=>[[toe,4],[e+Math.abs(t),4],[e+Math.abs(t),high(e+Math.abs(t))],[e+4,high(e+4)]]);
      loft(middle,side,t=>[[e+Math.abs(t),high(e+Math.abs(t))],[base,high(base)]]);
      sweep(0,middle,[[e+4,high(e+4)],[base,high(base)]]);
      for(let j=0;j<(audit?2:1);j++)sweep(0,middle,[[e+4,high(e+4)],[e+4,high(e+4)+.54775]]);
      cap(middle,[[d-4,z0],[toe,z0],[e+4,15]],x=>Math.max(4,high(x)));
      const tops=xs=>xs.map(x=>[x,upper(x)]);
      cap(side,tops([knee,d-5]),high);
      cap(side,tops([d-5,e+5]),x=>x<e?z0:15);
      cap(side,tops([e+5,head]),high);
      sweep(0,side,tops([knee,head]));
      sweep(0,middle,tops([head,head+14]));
      // Same cheek step as the first arm, turned and displaced onto
      // each one-gauge shoulder near the external tip.
      const step=lip.slice(0,4).reverse().map(([x,z])=>[head-x,z-13.2]);
      step.push([head+14,1.8]);
      sweep(middle,side,[[head,upper(head)],...step]);
      cap(middle,step,upper);
      cap(side,step,high);
    }
    // Crown swept through the same angle about one centre. Six stations
    // share a reflected transverse arch, clipped by the two end gauges.
    const {crown:[cx,cz,a0,dt],radii}=s;
    const arc=([w,r,x,tip])=>{
      const path=[[x,w,upper(x)]];
      for(let i=1;i<=4;i++)path.push([cx+r*Math.cos(a0+i*dt),w,cz+r*Math.sin(a0+i*dt)]);
      path.push([tip,w,high(base)+(tip-base)/m]);
      return path;
    };
    const rings=[...radii.map(([w,...a])=>[-w,...a]).reverse(),...radii].map(arc);
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let k=1;k<a.length;k++)put(a[k-1],a[k],b[k-1],b[k]);
      put(a[0],[head+14,a[0][1],upper(head+14)],b[0],[head+14,b[0][1],upper(head+14)]);
      put(a[5],[base,a[5][1],high(base)],b[5],[base,b[5][1],high(base)]);
    }
    for(const arc of [rings[0],rings.at(-1)]){
      const w=arc[0][1];
      cap(w,arc.slice(0,5).map(([x,_,z])=>[x,z]),high);
      put(arc[4],arc[5],[arc[4][0],w,high(arc[4][0])],[base,w,high(base)]);
    }
  }
  return edge.map(p=>p.map(([x,y,z])=>layer===0?[g*x,g*y,g*z]:[g*(cos*x-sin*z),g*y,g*(sin*x+cos*z)]));
}

