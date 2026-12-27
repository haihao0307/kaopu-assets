/**
 * The scales below are dimensionless ratios recovered from the source files.
 * They say nothing about surveying units. X follows the arm, Y is up; the
 * chosen drawing frame (X,-Z,Y) is a proper rotation of the mother frame.
 * No vertex or tessellation record from the reference is stored here.
 */
import {SlottedShoulderMother} from '../../r55/mother.mjs';
export const recipes=Object.freeze({
  '02-2':{kind:'泥道栱',length:62,returnRun:14},
  '02-3':{kind:'瓜子栱',length:62,returnRun:16},
  '02-5':{kind:'慢栱',length:92,returnRun:12},
});
const lerp=(a,b,t)=>a+(b-a)*t;
function domain(q) {
  if(!Array.isArray(q)||q.length!==3||!q.every(t=>t>=0&&t<=1&&Number.isFinite(t)))throw Error('材料坐标越界。');
}
function boundary(position){return {kind:'ruled-boundary',position};}
function sample(events,x) {
  let k=1;
  while(k<events.length-1&&x>events[k][0])k++;
  const [a,y]=events[k-1],[b,z]=events[k];
  return lerp(y,z,(x-a)/(b-a));
}
export function FoldedGongMother({length:L,returnRun:R,depth:D=10,height:H=15,returnRise:A=9,
      throat:W=8,sill:F=5,rebate:B=1,rebateRadius:C=3,innerStart:I=5,endMargin:E=10}){
  // The lower roll is controlled by a single horizontal run and a rise.
  // Four decreasing horizontal and increasing vertical divisions were found
  // independently on 02-2, 02-3 and 02-5. Each short arm uses its own run.
  const X=L/2,Z=D/2,K=Z-B,T=W/2,O=X-E;
  if(![L,R,D,H,A,W,F,B,C,I,E].every(x=>Number.isFinite(x)&&x>0)
     ||!(K>0&&T<I&&I+2*C<O&&F<H-C&&T<X-R&&A<H-C))throw RangeError('栱参数不满足槽宽、卷杀或耳部约束。');
  const roll=[[0,0],[X-R,0]];
  for(let k=1;k<=4;k++)roll.push([X-R*(4-k)*(5-k)/20,A*k*(k+1)/20]);
  const edge=[[0,H]];
  // Three source chords per quarter turn. Both grooves have the same radius
  // and begin and end at the shoulders, leaving the middle of the top intact.
  for(let k=0;k<=3;k++)edge.push([I+C-C*Math.cos(k*Math.PI/6),H-C*Math.sin(k*Math.PI/6)]);
  for(let k=3;k>=0;k--)edge.push([O-C+C*Math.cos(k*Math.PI/6),H-C*Math.sin(k*Math.PI/6)]);
  edge.push([X,H]);
  const stations=[0,T,...roll.map(p=>p[0]),...edge.map(p=>p[0])].sort((a,b)=>a-b)
      .filter((x,k,v)=>!k||x-v[k-1]>1e-10);
  const depths=[-Z,-K,K,Z];
  const intervals=[];
  for(let i=1;i<stations.length;i++)intervals.push([stations[i-1],stations[i]]);
  const regions=[];
  // A single continuous body, evaluated in longitudinal, vertical and
  // transverse coordinates. A central open throat and the two outer
  // rebates are declared by domain bounds, not by surface subtraction.
  function position(q,region){
    domain(q);
    const [u,t,v]=q,{side,i,band}=region;
    const [l,r]=intervals[i],x=lerp(l,r,u);
    const low=sample(roll,x),high=i===0?F:band===1?H:sample(edge,x);
    return [side*x,lerp(low,high,t),lerp(depths[band],depths[band+1],v)];
  }
  for(const side of [-1,1])for(let i=0;i<intervals.length;i++)
    for(let band=0;band<3;band++)regions.push({side,i,band});
  function boundaries(){
    const patches=[],face=f=>patches.push(boundary(f));
    // A common split at the throat sill keeps the side edges paired.
    for(const r of regions){
      const {i,band,side}=r;
      for(const t of [0,1])face((u,v)=>position([u,t,v],r));
      if(band!==1){
        const edgeV=band===0?0:1;
        if(i===0)face((u,v)=>position([u,v,edgeV],r));
        else for(const [a,b] of [[0,F/H],[F/H,1]])face((u,v)=>position([u,lerp(a,b,v),edgeV],r));
        const [l,h]=intervals[i];
        if(l>=I-1e-9&&h<=O+1e-9){
          face((u,v)=>{
            const x=lerp(l,h,u);
            return [side*x,lerp(sample(edge,x),H,v),band===0?-K:K];
          });
        }
      }
      if(i===1)face((u,v)=>[side*T,lerp(F,H,v),lerp(depths[band],depths[band+1],u)]);
      if(i===intervals.length-1)for(const [a,b] of [[0,F/H],[F/H,1]])
        face((u,v)=>position([1,lerp(a,b,v),u],r));
    }
    return patches;
  }
  return {id:'kaopu.folded-gong/1',parameters:{length:L,returnRun:R,depth:D,height:H,returnRise:A,throat:W,
      sill:F,rebate:B,rebateRadius:C,innerStart:I,endMargin:E},roll,edge,regions,position,boundaries};
}
export function SquareSeatMother(shoulder,{width:W=32,height:H=20,slot:S=10,stepWidth:P=16,stepHeight:Y=16,half=false}={}){
  const {profile,parameters:base}=SlottedShoulderMother(shoulder);
  const X=W/2,U=S/2,V=P/2,scale=H/base.height,F=scale*base.slotFloor;
  if(![W,H,S,P,Y].every(x=>Number.isFinite(x)&&x>0)||!(U<V&&V<X&&F<Y&&Y<H&&X>scale*base.bottomInset))
    throw RangeError('方櫨枓的十字槽参数不成立。');
  const stations=profile.map(([x,y])=>[scale*y,X-scale*(base.width*.5-x)]);
  stations.push([F,X]);
  // A common material grid through the bottom and shoulder avoids seams
  // between the cross channel, the four ears and the two raised seats.
  const Xs=half?[0,U,X]:[-X,-U,U,X],Zs=[-X,-V,-U,U,V,X],nx=Xs.length-1;
  function roof(i,j){
    if(i!==(half?0:1))return j===2?F:H;
    return j===1||j===3?Y:F;
  }
  const regions=[];
  for(let k=0;k<stations.length-1;k++)regions.push({kind:'base',k});
  for(let i=0;i<nx;i++)for(let j=0;j<5;j++)if(roof(i,j)>F)regions.push({kind:'ear',i,j});
  function position(q,region) {
    domain(q);
    const [u,t,v]=q;
    if(region.kind==='base'){
      const a=stations[region.k],b=stations[region.k+1],r=lerp(a[1],b[1],t);
      return [(half?u:u*2-1)*r,lerp(a[0],b[0],t),(v*2-1)*r];
    }
    const {i,j}=region;
    return [lerp(Xs[i],Xs[i+1],u),lerp(F,roof(i,j),t),lerp(Zs[j],Zs[j+1],v)];
  }
  function boundaries(){
    const patches=[],face=f=>patches.push(boundary(f));
    // Vertical intervals are common across all cells. The external shell
    // emits a wall only where the neighbouring column is lower.
    const levels=[F,Y,H];
    for(let i=0;i<nx;i++)for(let j=0;j<5;j++){
      const x=u=>lerp(Xs[i],Xs[i+1],u),z=v=>lerp(Zs[j],Zs[j+1],v),height=roof(i,j);
      face((u,v)=>[x(u),height,z(v)]);
      face((u,v)=>[x(u)*stations[0][1]/X,0,z(v)*stations[0][1]/X]);
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const a=i+dx,b=j+dz,outside=a<0||a>=nx||b<0||b>4;
        const side=(u,y,r)=>[(dx?x((dx+1)/2):x(u))*r/X,y,(dz?z((dz+1)/2):z(u))*r/X];
        if(outside)for(let k=1;k<stations.length;k++){
          const [y0,r0]=stations[k-1],[y1,r1]=stations[k];
          face((u,v)=>side(u,lerp(y0,y1,v),lerp(r0,r1,v)));
        }
        const neighbor=outside?F:roof(a,b);
        for(let k=1;k<levels.length;k++)if(levels[k]<=height&&levels[k-1]>=neighbor){
          const lo=levels[k-1],hi=levels[k];
          face((u,v)=>side(u,lerp(lo,hi,v),X));
        }
      }
    }
    return patches;
  }
  return {id:'kaopu.square-seat/1',parameters:{width:W,height:H,slot:S,stepWidth:P,stepHeight:Y,half},
      stations,regions,position,boundaries};
}
// The same two pairs and two arms are used in each of the four frame studies.
// Origin is the centre of the square seat's base, not a surveyed post axis.
export function SeatArmAssembly({shoulder}){
  const mothers={seat:SquareSeatMother(shoulder),near:FoldedGongMother(recipes['02-2']),
    far:FoldedGongMother(recipes['02-5']),block:SlottedShoulderMother(shoulder)};
  const members=[{id:'seat',mother:'seat',x:0,height:0,source:'03-1-1'},
    {id:'near',mother:'near',x:0,height:12,source:'02-2'},
    {id:'far',mother:'far',x:0,height:33,source:'02-5'}];
  const contacts=[{lower:'seat',upper:'near',height:12,along:[-16,16],across:[-5,5]}];
  for(const [level,x,h,arm] of [['lower',26,27,'near'],['upper',41,48,'far']]){
    for(const sign of [-1,1]){
      const id=level+(sign<0?'-left':'-right');
      members.push({id,mother:'block',x:x*sign,height:h,source:'03-4'});
      contacts.push({lower:arm,upper:id,height:h,along:[sign*x-5,sign*x+5],across:[-5,5]});
      if(arm==='near')contacts.push({lower:id,upper:'far',height:h+6,
        along:[sign*x-7,sign*x+7],across:[-5,5]});
    }
  }
  return {id:'kaopu.seat-two-arms/1',mothers,members,contacts,physicalJoint:null,physicalUnit:null};
}

