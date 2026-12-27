import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

import {longitudinal249} from './longitudinal.mjs';
const u=.3937008,cx=18.110246,c=[16.14176,20.07874],inner=[16.53546,19.68504];
const pitch=.30194795;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const sample=[[0,0],[1,0],[1,1],[0,1]];
const reverse=q=>q.slice().reverse();
const quarter=Array.from({length:4},(_,i)=>{
  const a=i*Math.PI/6;
  return [3*Math.sin(a),3*(1-Math.cos(a))];
});

export function stock249(){
  const stock=[];
  const add=(label,p,sign)=>stock.push({label,points:sign>0?p:reverse(p)});
  function cap(label,axis,value,outline,sign){
    const faces=profileExtrusion({axis,range:[value,value+1],outline},identity).filter(d=>d.kind==='cap');
    for(const d of faces){
      const q=sample.map(p=>d.position(...p));
      if(q[0][axis]!==value)continue;
      const a=q[1].map((x,i)=>x-q[0][i]),b=q[3].map((x,i)=>x-q[0][i]);
      const c=q[2].map((x,i)=>x-q[3][i]),d2=q[2].map((x,i)=>x-q[1][i]);
      const det=(p,q)=>p[(axis+1)%3]*q[(axis+2)%3]-p[(axis+2)%3]*q[(axis+1)%3];
      const n=det(a,b)+det(c,d2);
      if(Math.abs(n)>1e-9)add(label,q,n*sign);
    }
  }
  const box=(label,axis,value,a,b,l,h,sign)=>cap(label,axis,value,[[a,l],[b,l],[b,h],[a,h]],sign);
  const deck=(label,a,b,y0,y1,lo,hi,sign)=>add(label,[[a,y0,lo],[b,y0,lo],[b,y1,hi],[a,y1,hi]],sign);
  const span=(label,x,y0,y1,z0,z1,w0,w1,sign)=>add(label,[[x,y0,z0],[x,y1,z1],[x,y1,w1],[x,y0,w0]],sign);
  const flat=(label,x,y0,y1,l,h,sign)=>span(label,x,y0,y1,l,l,h,h,sign);
  const lowerRise=[[0,9],[.1,5.4],[.3,2.7],[.6,.9],[1,0]];
  function wingSection(width,outerRun,floor,top){
    const topOuter=quarter.map(([x,z])=>[width-13+x,top-3+z]);
    const topInner=quarter.slice().reverse().map(([x,z])=>[8-x,top-3+z]);
    return {
      roof:[[4,top],...topInner,...topOuter,[width,top]],
      underside:width===36?[[36,9],[34.6666667,6],[32,3.6],[28,1.8],[22.6666667,.6],[16,0]].map(([x,z])=>[x,floor+z]):lowerRise.map(([phase,z])=>[width-phase*outerRun,floor+z]),
    };
  }
  function wingBand(y0,y1,width,outerRun,floor,top,cavity){
    const {roof,underside}=wingSection(width,outerRun,floor,top);
    for(const side of [-1,1]){
      const map=([x,z])=>[cx+side*x*u,z*u];
      const outline=[...roof,...underside,[4,floor]].map(map);
      for(const [y,dir] of [[y0,-1],[y1,1]])cap('横向共用收分翼端',1,y,outline,dir);
      const [left,right]=side<0?[cx-(width-outerRun)*u,cx-4*u]:[cx+4*u,cx+(width-outerRun)*u];
      deck('横向共用翼底',left,right,y0,y1,floor*u,floor*u,-1);
      for(const [j,a] of underside.slice(0,-1).entries()){
        const b=underside[j+1],p=map(a),q=map(b);
        add('横翼底四站收肩',[[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]],side);
      }
      for(const [j,a] of roof.slice(0,-1).entries()){
        const b=roof[j+1],p=map(a),q=map(b);
        add('横翼顶对称圆肩与床',[[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]],side);
      }
      const innerX=side<0?inner[0]:inner[1];
      for(const [y,s] of [[y0,-1],[y1,1]]){
        const edge=side<0?c[0]:c[1];
        box('横翼根部窄承',1,y,Math.min(edge,innerX),Math.max(edge,innerX),floor*u,top*u,s);
      }
    }
    deck('横翼贯联承槽底',...inner,y0,y1,cavity*u,cavity*u,-1);
  }
  const b0=[7.874017,11.811032],b1=[18.106934,22.043942],b2=[28.343146,32.280148],b3=[38.579343,42.516364];
  for(const [band,w,r,low,top,cavity] of [
    [b0,36,20,60.986756,75.986756,65.986756],
    [b1,46,12,67,82,77],[b1,31,16,46,61,51],
    [b2,46,12,48,63,55.318],[b2,31,16,27,42,32],
    [b3,46,12,27,42,32],
  ])wingBand(...band,w,r,low,top,cavity);
  const grade={
    foot:y=>4.584436+pitch*y,
    inner:y=>10.753283+pitch*y,
    bed:y=>13.220791+pitch*y,
    upper:y=>19.389578+pitch*y,
  };
  const bed=(z,a,b,y0,y1,s)=>deck('同轴斜床与贯口',a,b,y0,y1,z(y0),z(y1),s);
  for(const [z,s,intervals] of [
    [grade.foot,-1,[[11.0203,28.343146],[32.280148,38.579343],[39.5797,50.3904],[54.3274,61.4141],[65.351,71.6502],[75.5872,110.2461]]],
    [grade.foot,1,[[23.7771,28.343146],[32.280148,38.579343],[39.5797,50.3904],[54.3274,76.7683]]],
    [grade.bed,1,[[23.2288,31.8394],[32.280148,38.579343],[42.516364,107.8562]]],
    [grade.bed,-1,[[.7429,18.106934],[22.043942,28.343146],[32.280148,65.74]]],
    [grade.upper,1,[[12.9921,28.343146],[32.280148,45.3098]]],
    [grade.upper,-1,[[15.3035,42.516364]]],
  ])for(const [a,b] of intervals)bed(z,...(z===grade.bed&&s>0?inner:c),a,b,s);
  for(const [z,y0,y1,s] of [[10.62991,32.8707,38.579343,-1],[10.62991,42.516364,50.3904,-1],
    [10.62991,54.3274,57.542633,-1],[18.897628,47.4029,50.3904,-1],[18.897628,54.3274,76.7683,-1],
    [32.2783,12.9921,18.106934,1],[32.2783,22.043942,42.6848,1],[33.07089,45.3098,65.74,1]]){
    deck('轴向水平托口',...c,y0,y1,z,z,s);
  }
  for(const [a,b,low,high] of [[7.874017,11.811032,25.97899,29.91599],
    [18.106934,22.043942,20.07874,24.01574],[18.106934,22.043942,26.37796,30.31496],
    [28.343146,32.280148,12.59843,16.53543],[38.579343,42.516364,12.59843,16.53543],
    [50.3904,54.3274,12.59843,16.53543]]){
    for(const x of inner)for(const sign of [-1,1])flat('相向窄承槽四壁',x,a,b,low,high,sign);
  }
  function sectionOpenings(outline,openings,x,sign,label){
    const paths=[outline,...openings], heights=Array.from(new Set(paths.flatMap(p=>p.map(q=>q[1])))).sort((a,b)=>a-b);
    for(let j=1;j<heights.length;j++){
      const low=heights[j-1],high=heights[j],mid=(high+low)/2;
      const active=paths.flatMap(p=>p.flatMap((a,i)=>{
        const b=p[(i+1)%p.length];
        if(!((a[1]<mid&&b[1]>mid)||(b[1]<mid&&a[1]>mid)))return [];
        return [z=>a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])];
      })).sort((a,b)=>a(mid)-b(mid));
      if(active.length%2!==0)throw Error('Invalid 249 longitudinal section');
      for(let i=1;i<active.length;i+=2){
        const [a,b]=active.slice(i-1,i+1);
        if(b(mid)-a(mid)>1e-6)add(label,[[x,a(low),low],[x,b(low),low],[x,b(high),high],[x,a(high),high]],sign);
      }
    }
  }
  const edgeBands=[[c[0],inner[0]],[inner[1],c[1]]];
  for(const section of edgeBands){
    for(const [a,b] of [[23.2256,28.343146],[32.280148,38.579343],[42.516364,61.4141],
      [65.351,71.6502],[73.9120,108.5391]])bed(grade.inner,...section,a,b,1);
    for(const [a,b] of [[28.343146,32.280148],[38.579343,42.516364]])
      deck('槽外双带露承',...section,a,b,18.897628,18.897628,1);
  }
  deck('轴向补连续水准面',...c,47.4029,57.542633,18.897628,18.897628,1);
  const frontCrest=29.91599;
  for(const [a,b,section] of [[1.6761,7.874017,c],[7.874017,11.811032,edgeBands[0]],
    [7.874017,11.811032,edgeBands[1]],[11.811032,12.2047,c]])deck('近端承平面',...section,a,b,frontCrest,frontCrest,1);
  for(const [a,b,section,z] of [[7.874017,11.811032,inner,24.01047],[12.4016,15.3035,c,24.01047],
    [27.162,27.7526,c,10.62991],[32.8707,33.4612,c,10.62991]]){
    for(const sign of [-1,1])deck('近端上下承面',...section,a,b,z,z,sign);
  }
  deck('横向联合腹板内承',14.5669,21.6536,...b2,10.62991,10.62991,1);
  box('斜床末端止口',1,76.7683,...c,18.897628,27.76452,1);
  box('斜床末端止口',1,57.542633,...c,10.62991,18.897628,1);
  for(const [y0,y1,z] of [[...b1,79*u],[...b2,60*u],[...b3,39*u]]){
    const mid=(y0+y1)/2,top=z+.289735*(mid-y0);
    for(const side of [-1,1]){
      const left=side<0?cx-33*u:cx+8*u,right=side<0?cx-8*u:cx+33*u;
      for(const [y,sign] of [[y0,1],[y1,-1]]){
        add('横向圆肩轴向驰坡',[[left,y,z],[right,y,z],[right-.07505,mid,top],[left+.07505,mid,top]],sign);
      }
    }
  }
  for(const [x,z,sgn] of [[7.874017,29.91599,1],[16.14176,29.91599,-1],
    [20.07874,29.91599,1],[28.34647,29.91599,-1]]){
    const q=[[x,b0[0],z],[x+sgn*.59055,(b0[0]+b0[1])/2,z],[x,b0[1],z]];
    add('横向圆肩端部刃缘',[...q,q[2]],sgn);
  }
  for(const [span,z,half] of [[b0,29.91599,36],[b1,32.28347,46],[b1,24.01574,31],
    [b2,24.80316,46],[b2,16.53544,31],[b3,16.53544,46]]){
    const [a,b]=span,mid=(a+b)/2;
    for(const side of [-1,1]){
      const actual=cx+side*half*u;
      flat('横承外端短封',actual,a,b,z-6*u,z,side);
      const left=side<0?cx-(half-13)*u:cx+8*u,right=side<0?cx-8*u:cx+(half-13)*u;
      for(const [y,sign] of [[a,1],[b,-1]])add('横向各翼复用驰坡',[[left,y,z-3*u],[right,y,z-3*u],
        [right-.07505,mid,z-3*u+.57031],[left+.07505,mid,z-3*u+.57031]],sign);
      for(const [x,dir] of [[cx+side*(half-10)*u,-side],[cx+side*5*u,side]]){
        const q=[[x,a,z],[x+dir*.59055,mid,z],[x,b,z]];
        add('圆肩露承短刃',[...q,q[2]],dir);
      }
    }
    for(const sign of [-1,1])deck('圆肩中央通口承面',...inner,a,b,z,z,sign);
  }
  for(const [a,b,z] of [[...b0,24.01053],[...b1,18.11023],[...b2,10.62991]]){
    const width=9*u,floor=15*u;
    const opening=[[a-3*u,z-2*u],[a-3*u,z+4*u],[a,z+4*u],[a,z],[b,z],
      [b,z+4*u],[b+3*u,z+4*u],[b+3*u,z-2*u]];
    for(const side of [-1,1])cap('贯接翼座工字限位',0,cx+side*width,opening,side);
    for(const sign of [-1,1]){
      deck('贯接翼座内承肩',cx-width,cx+width,a,b,z,z,sign);
      deck('横跨窄条承接',cx-floor,cx+floor,a,b,z,z,sign);
    }
  }
  for(const [a,b,z0,z1] of [[...b2,10.62991,12.59843],[...b3,10.62991,12.59843],
    [50.3904,54.3274,12.59843,16.53543],[...b1,18.11023,20.07874]]){
    deck('窄槽底顶连续界',...inner,a,b,z0,z0,-1);
    deck('窄槽底顶连续界',...inner,a,b,z1,z1,1);
  }
  deck('近轴纵承前段支底',cx-7*u,cx+7*u,27.94943,32.67384,8.26773,8.26773,-1);
  const narrow=[cx-3*u,cx+3*u];
  for(const sign of [-1,1]){
    bed(grade.upper,...narrow,7.48032,12.99213,sign);
    deck('轴端弧臂短平承',...narrow,17.7132,22.4376,15.74803,15.74803,sign);
  }
  for(const [a,b,fn,sign] of [[...b2,grade.upper,1],[...b2,grade.foot,1],[...b2,grade.foot,-1],
    [...b3,grade.bed,1],[61.4141,65.351,grade.foot,-1]]){
    bed(fn,...(a===61.4141?[cx-3*u,inner[1]]:inner),a,b,sign);
  }
  const loftEnd=[
    [c[0],37.87302],[c[1],37.87302],[c[1],43.52643],[inner[1],43.52643],[inner[1],45.78781],
    [inner[0],45.78781],[inner[0],43.52643],[c[0],43.52643],
  ];
  const generated=profileExtrusion({axis:1,range:[0,1],outline:loftEnd},identity).filter(d=>d.kind==='cap');
  for(const domain of generated){
    const q=sample.map(p=>domain.position(...p));
    if(q[0][1]===0){
      const tip=(x,z)=>[x,110.24611-(z-37.87302)*pitch,z];
      add('斜臂末端按同斜率封合',q.map(([x,,z])=>tip(x,z)),-1);
    }
  }
  const end71=[[c[0],26.21907],[c[1],26.21907],[c[1],32.38787],[inner[1],32.38787],[inner[1],29.13386],
    [inner[0],29.13386],[inner[0],32.38787],[c[0],32.38787]];
  cap('斜臂狭槽前端',1,71.6502,end71,1);
  for(const [a,b,top] of [[...b2,24.80316],[50.3904,54.3274,24.80316],[...b3,16.53544],[...b2,16.53544],
    [50.3904,54.3274,16.53544],[61.4141,65.351,24.80316]]){
    deck('槽外收分水平带',...edgeBands[0],a,b,top,top,-1);
    deck('槽外收分水平带',...edgeBands[1],a,b,top,top,-1);
  }
  deck('跨槽底层水平承壁',...inner,50.3904,53.9223,20.86615,20.86615,-1);
  deck('整截面贯接罩底',...c,...b2,24.80316,24.80316,-1);
  for(const [x,sign] of [[inner[0],-1],[inner[1],1]]){
    span('斜床被贯口中断的颊壁',x,50.3904,53.9223,20.86615,20.86615,24.80316,24.80316,sign);
    span('斜床被贯口中断的颊壁',x,53.9223,54.3274,20.86615,20.98846,24.80316,24.80316,sign);
    span('斜床被贯口中断的颊壁',x,28.343146,32.280148,27.94780,29.13660,27.16536,27.16536,-sign);
    span('斜床内侧跨过槽边',x,28.343146,31.8394,18.89763,18.89763,21.77896,22.83465,-sign);
    flat('斜床内侧跨过槽边',x,31.8394,32.280148,18.89763,22.83465,-sign);
  }
  for(const [x0,x1] of [[cx-9*u,inner[0]],[inner[1],cx+9*u]]){
    deck('近端贯接翼座承面',x0,x1,...b0,24.01053,24.01053,1);
    for(const [a,b,z] of [[...b1,19.68504],[...b2,12.20473]]){
      const outside=x0<cx?[x0,c[0]]:[c[1],x1];
      for(const [s,t] of [[a-3*u,a],[b,b+3*u]])deck('贯接翼座外短承',...outside,s,t,z,z,1);
    }
  }
  const toeTop=[[3.93701,27.55378],[4.46195,26.37268],[5.51182,25.42788],[7.08662,24.71922],
    [9.18639,24.24678],[11.81102,24.01053]];
  for(const side of [-1,1]){
    const profile=toeTop.map(([x,z])=>[side<0?x:2*cx-x,z]);
    for(let j=1;j<profile.length;j++){
      const [[a,z],[b,w]]=profile.slice(j-1,j+1);
      add('近端翼底部六站共用收分',[[a,b0[0],z],[b,b0[0],w],[b,b0[1],w],[a,b0[1],z]],side);
    }
  }
  const pentagon=[[c[0],6.0068],[cx,4.0383],[c[1],6.0068],[c[1],7.2835],[c[0],7.2835]];
  cap('近端小翼座底边',2,24.01053,pentagon,-1);
  for(const [a,b,z] of [[6.6929,7.2835,24.01053],[12.4016,12.9921,24.01053],
    [27.7526,28.343146,11.41731],[32.280148,32.8707,11.41731]]){
    for(const sign of [-1,1])deck('轴向台阶短平口',...c,a,b,z,z,sign);
  }
  for(const [ab,z] of [[b0,24.01053],[b1,18.11023],[b2,10.62991],[b3,10.62991]]){
    box('横臂承口短端',1,ab[0],...inner,z,z+5*u,-1);
    box('横臂承口短端',1,ab[1],...inner,z,z+5*u,1);
  }
  for(const [y,sign,z0,z1] of [[75.5872,-1,27.4078,29.13386],[61.4141,-1,23.1283,24.80316],
    [65.351,1,24.317,24.80316],[57.542633,-1,10.62991,18.89763]]){
    box('斜臂连通端壁',1,y,...inner,z0,z1,sign);
  }
  for(const [a,b,fn,s] of [[28.343146,31.8394,grade.bed,-1],[38.579343,39.5797,grade.foot,1],
    [38.579343,39.5797,grade.foot,-1],[53.9223,54.3274,grade.foot,-1]]){
    bed(fn,...inner,a,b,s);
  }
  for(const [i,[x0,x1]] of edgeBands.entries()){
    deck('相扣侧肩平面',x0,x1,...b2,27.16536,27.16536,1);
    deck('相扣侧肩平面',x0,x1,...b1,24.01574,24.01574,-1);
    const section=i===0?[cx-3*u,x1]:[x0,x1];
    bed(grade.inner,...section,61.4141,65.351,1);
  }
  for(const [x,sign] of [[cx-3*u,-1],[inner[1],1]])span('斜床中段承槽形状',x,61.4141,65.351,
    grade.foot(61.4141),grade.foot(65.351),24.80316,24.80316,sign);
  const ribs=[[[.51531,14.19891],[2.4098,15.1254],[4.1053,16.3796],[5.5456,17.92],[6.6832,19.6959],[7.4803,21.64831]],
    [[10.79268,8.6658],[12.6642,9.5066],[14.3464,10.6813],[15.7803,12.1488],[16.9158,13.8576],[17.7132,15.74803]]];
  for(const row of ribs)for(let j=1;j<row.length;j++){
    const [[a,z],[b,w]]=row.slice(j-1,j+1);
    deck('纵向弧头共用承底',...c,a,b,z,w,-1);
  }
  for(const [y,z,dir] of [[22.4376,15.74803,1],[27.94943,8.26773,-1],[32.67384,8.26773,1]]){
    const run=[0,.1024,.37256,.7874],rise=[0,.5954,1.13569,1.5748];
    for(let i=1;i<run.length;i++){
      const a=y+dir*run[i-1],b=y+dir*run[i],z0=z+rise[i-1],z1=z+rise[i];
      const w0=7*u+run[i-1],w1=7*u+run[i];
      add('小翼座同圆弧短端',[[cx-w0,a,z0],[cx+w0,a,z0],[cx+w1,b,z1],[cx-w1,b,z1]],-dir);
    }
  }
  const rollRun=[0,.1024,.37256,.7874],rollRise=[0,.59534,1.13565,1.57480];
  for(const [first,last,z] of [[17.71321,22.43761,15.74805],[27.94943,32.67384,8.26773]]){
    for(let i=1;i<rollRun.length;i++){
      const q=rollRun[i-1],w=rollRun[i],lo=z+rollRise[i-1],hi=z+rollRise[i];
      for(const side of [-1,1]){
        const x0=cx+side*(7*u+q),x1=cx+side*(7*u+w);
        add('小翼座纵向同圆弧侧肩',[[x0,first-q,lo],[x0,last+q,lo],[x1,last+w,hi],[x1,first-w,hi]],side);
        const end=side<0?first:last;
        const y0=end+side*q,y1=end+side*w;
        add('小翼座横向同圆弧端肩',[[cx-7*u-q,y0,lo],[cx+7*u+q,y0,lo],
          [cx+7*u+w,y1,hi],[cx-7*u-w,y1,hi]],-side);
      }
    }
  }
  for(const [x,sign] of [[c[0],-1],[c[1],1]]){
    sectionOpenings([[1.67607,29.91605],[7.87402,29.91605],[7.87402,24.79794],
      [7.28346,24.79794],[7.28346,24.01053],[6.00677,24.01053],[3.7233,24.79794]],[],x,sign,'近端侧颊起步斜口');
  }
  const undersideNear=[[c[1],6.00677],[cx,4.03828],[c[0],6.00677]];
  cap('近端翼座斜齿边底',2,24.01053,undersideNear,-1);
  for(const [x,sign] of [[c[0],1],[c[1],-1]]){
    for(const [y,dir] of [[27.16203,1],[33.46124,-1]]){
      const profile=[[0,0],[0,1.5748],[1.1811,1.5748],[1.1811,.7874],[.59055,.7874],[.59055,0]];
      cap('窄槽限位扣侧壁',0,x,profile.map(([a,z])=>[y+dir*a,z+10.62991]),sign);
    }
  }
  for(const [x,sign] of [[c[0],-1],[c[1],1]]){
    cap('近端上弧头三角回颊',0,x,[[.7429,13.44507],[.51531,14.19891],[3.2390,14.19891]],sign);
  }
  for(const [x0,x1,sign] of [[c[0],cx-3*u,1],[inner[1],c[1],-1]]){
    box('内承斜床短止挡',1,61.4141,x0,x1,grade.foot(61.4141),24.80316,sign);
  }
  bed(grade.inner,c[0],inner[0],61.4141,65.351,1);
  deck('内承斜床短槽帽',inner[0],cx-3*u,61.4141,65.351,24.80316,24.80316,-1);
  // Transverse groove lips share the same three-chord rounded section.
  // The midspan section narrows and rises while the crest stays level.
  for(const [band,top,width] of [[b0,29.91605,36],[b1,32.28347,46],[b1,24.01574,31],
    [b2,24.80316,46],[b2,16.53544,31],[b3,16.53544,46]]){
    const [near,far]=band,mid=(near+far)/2;
    for(const side of [-1,1])for(const [edge,turn] of [[5,1],[width-10,-1]]){
      const rim=(k,y,core)=>{
        const angle=k*Math.PI/6;
        const r=3*(1-Math.cos(angle)),z=3-3*Math.sin(angle);
        const inset=core?1.5+r/2+(k===3?.1907:0):r;
        const rise=core?((z-3)/2-(k===3?.05119:0)):(z-3);
        // The quarter stations run from the crest to the floor.
        return [cx+side*(edge+turn*inset)*u,y,top+rise*u];
      };
      for(const [end,sign] of [[near,1],[far,-1]]){
        for(let k=1;k<quarter.length;k++){
          const q=[rim(k-1,end,false),rim(k,end,false),rim(k,mid,true),rim(k-1,mid,true)];
          add('横翼圆肩两端到中央的圆弧双段',q,side*turn*sign);
        }
      }
    }
  }
  for(const [x,sign] of [[c[0],1],[c[1],-1]]){
    for(const [a,b,lo,hi] of [[16.9258,18.106934,18.89763,19.68504],[6.6929,7.28346,24.79794,25.58534],
      [12.4016,12.99213,24.79794,25.58534]]){
      flat('相向间槽短侧',x,a,b,lo,hi,sign);
    }
  }
  for(const [a,b] of edgeBands)box('通口窄挡端面',1,32.280148,a,b,27.16536,29.1366,-1);
  box('近跨窄槽后双边止面',1,65.350998,c[0],cx-3*u,24.317047,24.803162,-1);
  box('近跨窄槽后双边止面',1,65.350998,inner[1],c[1],24.317047,24.803162,-1);
  box('近跨窄槽前侧止面',1,61.414001,inner[1],c[1],23.128265,24.803162,1);
  for(const [a,b] of edgeBands)box('上臂两侧槽口止面',1,28.343124,a,b,27.165344,27.947815,1);
  bed(grade.upper,...c,42.516364,42.684784,-1);
  const side=longitudinal249();
  for(const [x,sign] of [[c[0],-1],[c[1],1]]){
    sectionOpenings(side.lower,side.lowerOpen,x,sign,'纵斜下臂外颊与承口');
    sectionOpenings(side.upper,side.upperOpen,x,sign,'纵斜上臂外颊与承口');
  }
  for(const [x,sign] of [[inner[0],-1],[inner[1],1]]){
    sectionOpenings(side.inner,[],x,sign,'斜臂内颊与承口');
  }
  return stock;
}








