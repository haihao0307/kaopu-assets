import {SampledArcStrip} from '../../../r108/mother.mjs';

// Reuses the tower's sampled-circle mother. Wedge boundaries and placement are separate.
export function SharedArcWedge({radius,angleStart,angleStep,segments,center,bottom,depth}){
 if(!Array.isArray(center)||center.length!==2||!Array.isArray(bottom)||bottom.length!==2||![radius,angleStart,angleStep,depth,...center,...bottom].every(Number.isFinite)||radius<=0||depth<=0||!Number.isInteger(segments)||segments<4||segments%2!==0||segments>128||angleStep<=0)throw new RangeError('Invalid shared arc wedge variables');
 center=center.slice();bottom=bottom.slice();
 const strip=SampledArcStrip({radius,stepRadians:angleStep,halfSegments:segments/2,clipFraction:1,depth,winding:1});
 const domains=strip.domains(),mid=angleStart+angleStep*(segments/2),c=Math.cos(mid),s=Math.sin(mid),anchor=[center[0]+radius*c,center[1]+radius*s];
 const unit=(...x)=>{if(!x.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('Outside boundary');};
 const arc=i=>{if(!Number.isInteger(i)||i<0||i>segments)throw new RangeError('Invalid arc station');const p=i===segments?domains[i-1].position(1,.5):domains[i].position(0,.5);return[anchor[0]-s*p[0]-c*p[1],anchor[1]+c*p[0]-s*p[1]];};
 const lerp=(a,b,t)=>t===0?a.slice():t===1?b.slice():a.map((x,k)=>x+(b[k]-x)*t);
 const wedge=(i,t)=>{unit(t);return lerp(arc(i),arc(i+1),t);};
 const face=(i,t,u,side)=>{unit(t,u);if(side!==0&&side!==1)throw new RangeError('Invalid side');const q=lerp(bottom,wedge(i,t),u);return[q[0],q[1],side*depth];};
 const curvedWall=(i,t,u)=>{unit(t,u);const q=wedge(i,t);return[q[0],q[1],u*depth];};
 const straightWall=(end,t,u)=>{unit(t,u);if(end!==0&&end!==1)throw new RangeError('Invalid end');const q=lerp(bottom,arc(end?segments:0),t);return[q[0],q[1],u*depth];};
 return{id:'shared-arc-wedge/candidate-2',baseMother:strip.id,physicalName:null,physicalConnections:null,units:null,segments,arc,face,curvedWall,straightWall};
}
