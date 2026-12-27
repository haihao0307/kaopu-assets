// Coordinates follow 001: Z up. Signed component numbers select a local
// axis in source space. A reflection is retained explicitly in a half-frame.
export function at(doc,i,j) {
  const l=doc.grid, group=l.rows[j]?.[i];
  if(!Number.isInteger(group))return null;
  const u=Math.abs(i-4.5),v=Math.abs(j-3), d=Math.max(4.5-u,3-v);
  const high=u<4.5&&v<3;
  const x=l.cx+(i<5?-1:1)*(Math.min(u,3.5)*l.spacing+
    (u>=3.5?l.sideExtra:0)+(u===4.5?l.outer:0));
  const y=l.cy+(j<3?-1:1)*(Math.min(v,2)*l.spacing+(v===3?l.outer:0))+
    (j===6&&u===4.5?l.backOffset:0);
  const z=l.crown-d*l.step+(d===4?l.tip:0)+(high?l.rise:0);
  return {group,cell:[i,j],tier:high?'upper':'lower',head:[x,y,z],
    foot:[x,y,high&&v===0?l.raisedBase:l.lowBase],physicalJoint:null};
}
const frames=doc=>[...doc.upper,...doc.lower];
function identify(doc,id) {
  const f=frames(doc).find(a=>a.id===id);
  if(!f)throw RangeError('Unknown 001 frame '+id);
  return f;
}
export function transfer(doc,from,to,point) {
  const a=identify(doc,from),b=identify(doc,to);
  if(a.tier!==b.tier)throw RangeError('Different 001 frame families');
  const start=at(doc,...a.cell).head,end=at(doc,...b.cell).head;
  for(let k=0;k<3;k++){
    const i=Math.abs(a.map[k])-1,j=Math.abs(b.map[k])-1;
    end[j]+=Math.sign(a.map[k]*b.map[k])*(point[i]-start[i]);
  }
  return end;
}
// For a direct member use frame.groups[slot] on every same-tier frame.
// Association via an intervening member is distinct from direct observation.
export function lookup(doc,group) {
  const all=frames(doc),g=doc.aliases.find(p=>p[1]===group)?.[0]??group;
  const frame=all.find(f=>f.groups.includes(g));
  if(frame) {
    const slot=frame.groups.indexOf(g), peers=doc[frame.tier].map(f=>f.groups[slot]);
    return {kind:'member',group:g,frame,slot,peers};
  }
  const shared=doc.shared.find(v=>v.group===g);
  if(shared)return {kind:'shared',group:g,shared,frames:all.filter(f=>shared.frames.includes(f.id))};
  const columns=all.filter(f=>f.columns.includes(g));
  const corner=doc.corners.find(c=>c.column===g);
  if(columns.length||corner)return {kind:'column',group:g,frames:columns,corner:corner??null};
  return null;
}

