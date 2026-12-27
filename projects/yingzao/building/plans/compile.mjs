import {compileFrame} from '../frames/compile.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,b)=>a.map((v,i)=>v*b[i]);
const norm=v=>Math.max(...v.map(Math.abs));
function requireState(condition,message) {if(!condition)throw Error(message);}
export function compilePlan(table,data){
  const parts=data.parts.map(row=>row.slice()),parents=[],grid=data.grid,registered=new Set();
  function place(id,xyz,kind,group,slot){
    const p=parts[id];
    requireState(!registered.has(id)&&p[2]===null&&p[3]===null&&xyz.every(Number.isFinite),'自定义位置与母件位置重叠');
    p.splice(2,3,...xyz);parents[id]={kind,group,slot};registered.add(id);
  }
  for(const [id,x,y,dx,dy]of grid.nodes){
    requireState(Math.max(Math.abs(dx),Math.abs(dy))<1.5,'柱轴偏离轴列');
    place(id,[grid.x[x]+dx,grid.y[y]+dy,parts[id][4]],'grid',y,x);
  }
  for(const {member,seat,foot,top,delta} of data.posts){
    const pos=parts[member].slice(2,5);
    requireState(norm(sub(foot.slice(0,2),pos))<.00001&&Math.abs((foot[2]+top[2])*.5-pos[2])<.00001,'柱中心离开柱轴');
    requireState(norm(delta)<1&&Math.abs(data.datum+delta[2]-foot[2])<.00001,'柱脚位置偏离台面');
    place(seat,sub(foot,delta),'seat',member,0);
  }
  for(const [g,c] of data.corners.entries()){
    const at=parts[c.anchor].slice(2,5),frame=c.sign.concat(1);
    requireState(c.members.length===table.corners.slots.length,'台角组数量不等');
    for(const [slot,id] of c.members.entries()){
      const [k,...target]=table.corners.slots[slot],error=c.residual[slot];
      requireState(parts[id][0]===k&&norm(error)<.0003,'台角组形态超差');
      const pos=add(at,mul(add(target,error),frame));
      if(id===c.anchor) {requireState(norm(sub(pos,at))<.00001,'台角中心不一致');parents[id]={kind:'corner',group:g,slot};}
      else place(id,pos,'corner',g,slot);
    }
  }
  const master=table.flights;
  for(const [g,f] of data.flights.entries()){
    const {rise:h,count:n,goingFactor:r,flankFromFirst:ret}=master;
    requireState(f.steps.length===n&&f.flanks.length===2&&Math.abs(f.sign)===1&&f.residual.every(v=>norm(v)<.00014),'踏道间距超差');
    for(const [j,id]of f.steps.entries()){
      const [width,going,rise]=table.stocks[parts[id][0]].stock.section;
      requireState(width===f.width&&Math.abs(going-h*r)<.0001&&Math.abs(rise-h)<.0001,'踏步尺寸与踏道不符');
      const m=add(f.origin,[0,f.sign*j*h*r,j*h]);place(id,add(m,f.residual[j]),'flight',g,j);
    }
    for(const [j,id]of f.flanks.entries()){
      const delta=mul(add(ret,[f.width/2,0,0]),[2*j-1,f.sign,1]);
      place(id,add(add(f.origin,delta),f.residual[j+n]),'flight',g,j+n);
    }
    requireState(Math.abs(data.datum-parts[f.steps[n-1]][4]-.5*h-f.remainingRise)<.0001,'最上踏与台面间差值不符');
  }
  requireState(parts.every(p=>p.slice(2,5).every(Number.isFinite)),'存在未生成的位置');
  // Roof arm groups in the frame compiler are independent of the plinth.
  const draw=compileFrame(table,{...data,parts,corners:[]});
  for(const m of draw.entries){
    const root=parents[m.id];
    if(root)Object.assign(m,{relation:root});
  }
  return {...draw,parts};
}

