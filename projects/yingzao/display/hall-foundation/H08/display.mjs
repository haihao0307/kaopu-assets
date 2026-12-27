import {openInsetBoundary} from './mother.mjs';
// Display domains share every attachment X event. No generated vertex/index
// array is retained; the native boundary contract remains30 rectangular domains.
export function insetDisplay(doc,footprint,stepDoc){
 const state=openInsetBoundary(doc,footprint,stepDoc),p=state.mother.parameters,{W,D,w,d,spacing:S,back:B,low,wall,upper}=p;
 if(!(B>0&&B<w&&S>w+B))throw Error('Unverified attachment event ordering');
 const cuts=[-W/2,-S-w/2,-S+w/2,-w/2,B-w/2,w/2,B+w/2,S-w/2,S+w/2,W/2],domains=[];
 const lerp=(a,b,t)=>t===0?a:t===1?b:a+(b-a)*t;
 const cap=(key,i,j,y0,y1,z)=>domains.push({id:key,position:(u,v)=>[lerp(cuts[i],cuts[j],u),lerp(y0,y1,v),z]});
 const edge=(key,A,B,z0,z1)=>domains.push({id:key,position:(u,v)=>[lerp(A[0],B[0],u),lerp(A[1],B[1],u),lerp(z0,z1,v)]});
 for(let i=0;i<9;i++)cap('lower-main/'+i,i,i+1,-D/2,D/2,low);
 for(const i of[1,3,4,7])cap('lower-front/'+i,i,i+1,-D/2-d,-D/2,low);
 for(const i of[4,5])cap('lower-back/'+i,i,i+1,D/2,D/2+d,low);
 edge('lower-left',[-W/2,D/2],[-W/2,-D/2],0,low);edge('lower-right',[W/2,-D/2],[W/2,D/2],0,low);
 for(const i of[0,2,5,6,8])edge('lower-front-gap/'+i,[cuts[i],-D/2],[cuts[i+1],-D/2],0,low);
 for(const i of[0,1,2,3,6,7,8])edge('lower-back-gap/'+i,[cuts[i+1],D/2],[cuts[i],D/2],0,low);
 for(const i of[1,3,4,7])edge('lower-front-outer/'+i,[cuts[i],-D/2-d],[cuts[i+1],-D/2-d],0,low);
 for(const i of[4,5])edge('lower-back-outer/'+i,[cuts[i+1],D/2+d],[cuts[i],D/2+d],0,low);
 for(const[a,b]of[[1,2],[3,5],[7,8]]){edge('lower-front-left/'+a,[cuts[a],-D/2],[cuts[a],-D/2-d],0,low);edge('lower-front-right/'+b,[cuts[b],-D/2-d],[cuts[b],-D/2],0,low);}
 edge('lower-back-left',[cuts[4],D/2+d],[cuts[4],D/2],0,low);edge('lower-back-right',[cuts[6],D/2],[cuts[6],D/2+d],0,low);
 edge('middle-left',[-W/2,D/2],[-W/2,-D/2],low,wall);edge('middle-right',[W/2,-D/2],[W/2,D/2],low,wall);
 for(let i=0;i<9;i++)edge('middle-front/'+i,[cuts[i],-D/2],[cuts[i+1],-D/2],low,wall);
 for(let i=0;i<9;i++)edge('middle-back/'+i,[cuts[i+1],D/2],[cuts[i],D/2],low,wall);
 cap('upper-plane',0,9,-D/2,D/2,upper);
 if(domains.length!==64)throw Error('Inset boundary display scope changed');
 return{...state,displayDomains:domains,cuts,displayMother:{...state.mother,domains:()=>domains},table:new Float32Array([W,D,w,d,S,B,low,wall,upper,0,0,0])};
}
