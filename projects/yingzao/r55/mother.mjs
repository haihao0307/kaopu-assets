// Parametric solid with a source-chord circular shoulder and one open through slot.
// Local X is width, Y is vertical, Z is depth. Regions compose one material object.
export function SlottedShoulderMother(parameters){
 const p=structuredClone(parameters),{width:W,depth:D,height:H,shoulderHeight:Q,slotFloor:P,slotWidth:S,circle:C}=p;
 if(![W,D,H,Q,P,S].every(x=>Number.isFinite(x)&&x>0)||!(Q<P&&P<H&&S<D)||p.profileMode!=='source-chord-contract'||!C||!Array.isArray(C.center)||C.center.length!==2||!C.center.every(Number.isFinite)||!Number.isFinite(C.radius)||C.radius<=0||!Number.isFinite(C.start)||!Number.isFinite(C.sweep)||!Number.isInteger(C.segments)||C.segments<1||C.segments>64||!Number.isFinite(p.bottomInset)||p.bottomInset<=0||2*p.bottomInset>=Math.min(W,D))throw RangeError('unsupported slotted shoulder parameters');
 const profile=Array.from({length:C.segments+1},(_,i)=>{const a=C.start+C.sweep*i/C.segments;return[C.center[0]+C.radius*Math.cos(a),C.center[1]+C.radius*Math.sin(a)]});profile[0]=[W/2-p.bottomInset,0];profile.at(-1)[0]=W/2;profile.at(-1)[1]=Q;
 if(profile.some((x,i)=>x[0]<=0||x[0]>W/2+1e-8||(i&&x[1]<=profile[i-1][1])))throw RangeError('non-monotone shoulder');
 const checked=q=>{if(!Array.isArray(q)||q.length!==3||q.some(v=>!Number.isFinite(v)||v<0||v>1))throw RangeError('material domain must be [0,1]^3')};
 function halfWidth(y){if(y>=Q)return W/2;let i=1;while(profile[i][1]<y)i++;const a=profile[i-1],b=profile[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}
 function position(q,region='body'){checked(q);const [u,v,t]=q;if(region==='body'){const y=P*t,a=halfWidth(y),b=D/2+a-W/2;return[(2*u-1)*a,y,(2*v-1)*b]}if(region==='ear-negative'||region==='ear-positive'){const sign=region==='ear-negative'?-1:1;return[(u-.5)*W,P+(H-P)*t,sign*(S/2+(D-S)/2*v)]}throw RangeError('unknown material subdomain')}
 function boundaries(){const out=[],patch=fn=>out.push({kind:'parametric-patch',position:fn}),plane=(o,U,V)=>patch((u,v)=>o.map((x,i)=>x+U[i]*u+V[i]*v));
  const spans=[...profile.map(p=>p[1]),P];for(let k=0;k<spans.length-1;k++){const y0=spans[k],y1=spans[k+1];for(const sign of [-1,1]){patch((u,v)=>{const y=y0+(y1-y0)*v,a=halfWidth(y),b=D/2+a-W/2;return[sign*a,y,(2*u-1)*b]});patch((u,v)=>{const y=y0+(y1-y0)*v,a=halfWidth(y),b=D/2+a-W/2;return[(2*u-1)*a,y,sign*b]});}}
  const a=W/2-p.bottomInset,b=D/2-p.bottomInset;plane([-a,0,-b],[2*a,0,0],[0,0,2*b]);plane([-W/2,P,-S/2],[W,0,0],[0,0,S]);
  for(const sign of [-1,1]){const lo=sign<0?-D/2:S/2,hi=sign<0?-S/2:D/2;plane([-W/2,H,lo],[W,0,0],[0,0,hi-lo]);for(const x of [-W/2,W/2])plane([x,P,lo],[0,H-P,0],[0,0,hi-lo]);for(const z of [lo,hi])plane([-W/2,P,z],[W,0,0],[0,H-P,0]);}return out;}
 return {id:'shouldered-slot-solid/1',parameters:p,contract:'piecewise material-domain to local vec3; body and two ears form an explicit union',regions:['body','ear-negative','ear-positive'],profile,position,boundaries};
}
export function multiply(a,b){const out=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out}
export function openShoulderStudy(doc){if(doc.schema!=='kaopu.parametric-slotted-shoulder/1')throw Error('unsupported document');const mother=SlottedShoulderMother(doc.parameters);return {mother,*instances(){for(const v of doc.variants){const basis=multiply(v.motherToVariant,doc.motherToSourcePrototype);for(const x of v.instances)yield{sourceGroup:x.sourceGroup,transform:multiply(x.transform,basis),variant:v.prototype}}}};}
