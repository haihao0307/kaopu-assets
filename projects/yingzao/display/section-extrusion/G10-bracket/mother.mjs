import {intermediateCarrierType} from '../G01-middle/mother.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const vector=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const toRect=(x0,x1,y0,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];

function circleOffsets(){
  // Lower quarter round rises from the planar underside to its tangent at 27.
  const lower=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),27-3*Math.cos(a)];
  });
  const cx=-5.24815843,cy=26.87589569,r=5.24962382;
  const alpha=Math.atan2(27-cy,-cx),omega=Math.atan2(31-cy,-2-cx);
  const upper=[[3,27],...[1,2].map(i=>{
    const a=alpha+(omega-alpha)*i/3;
    return [3+cx+r*Math.cos(a),cy+r*Math.sin(a)];
  }),[1,31]];
  return lower.concat(upper.slice(1),[[1,33]]);
}

export function sideWebMother(group){
  const s=group.parameters.slotWidth/10,upper=group.prototype===179,charts=[];
  const add=(quad,axis,sign)=>{
    const n=cross(vector(quad[1],quad[0]),vector(quad[3],quad[0]))[axis];
    if(!n) throw new Error('Invalid cross wing chart');
    charts.push((Math.sign(n)===sign?quad:[quad[1],quad[0],quad[3],quad[2]]).map(p=>p.map(x=>s*x)));
  };
  const offsets=circleOffsets();
  for(const side of [-1,1]){
    const x=5*side,z=4*side;
    // Five stations around the common rectangular center section.
    for(const [a,b,roof] of [[-16,-8,20],[-8,-4,24],[-4,4,17],[4,8,24],[8,16,20]]) {
      add([[x,12,a],[x,12,b],[x,roof,b],[x,roof,a]],0,side);
    }
    add(toRect(-5,5,17,27,z),2,side);
    const core=upper?2:5;
    add(toRect(-core,core,27,33,z),2,side);
    const shoulderTop=upper?27:33;
    add([[x,16,-5],[x,16,5],[x,17,5],[x,17,-5]],0,-side);
    for(const endZ of [-1,1]){
      add([[x,17,4*endZ],[x,17,5*endZ],[x,shoulderTop,5*endZ],[x,shoulderTop,4*endZ]],0,-side);
    }
    for(const outward of [-1,1]){
      const endX=8*side;
      add([[endX,12,-5],[endX,12,5],[endX,16,5],[endX,16,-5]],0,outward);
    }
    if(upper) {
      add(toRect(-2,2,27,33,z),2,-side);
      const p=5*side;
      add([[-5,27,4*side],[5,27,4*side],[5,27,p],[-5,27,p]],1,-1);
      add([[-2,27,p],[2,27,p],[2,27,21*side],[-2,27,21*side]],1,-1);
      for(const end of [-1,1]){
        const k=2*end;
        add([[k,27,z],[k,27,p],[k,33,p],[k,33,z]],0,-end);
      }
      add([[6,33,z],[8,33,z],[8,33,p],[6,33,p]],1,1);
      if(side<0){
        for(const end of [-1,1])for(let i=3;i+1<offsets.length;i++){
          const [a,y0]=offsets[i],[b,y1]=offsets[i+1];
          const near=(18+a)*end, far=(18+b)*end;
          add([[-2,y0,near],[2,y0,near],[2,y1,far],[-2,y1,far]],2,end);
        }
      }
    }
    for(const end of [-1,1]){
      // The positive 179 wing ends two source units earlier than its mate.
      const reach=upper&&end>0?22:24;
      const lower=9,high=reach-3;
      if(side<0){
        for(let i=3;i+1<offsets.length;i++){
          const [a,y0]=offsets[i],[b,y1]=offsets[i+1];
          const left=end*(high+a),right=end*(high+b);
          add([[left,y0,-4],[left,y0,4],[right,y1,4],[right,y1,-4]],0,end);
        }
      }
      for(let i=0;i+1<offsets.length;i++){
        const [a,y0]=offsets[i],[b,y1]=offsets[i+1];
        add([[end*(lower-a),y0,z],[end*(high+a),y0,z],
             [end*(high+b),y1,z],[end*(lower-b),y1,z]],2,side);
      }
      for(let i=0;i+1<4;i++){
        const [a,y0]=offsets[i],[b,y1]=offsets[i+1];
        const p=4*side;
        add([[p,y0,end*(8-a)],[p,y0,end*(18+a)],
             [p,y1,end*(18+b)],[p,y1,end*(8-b)]],0,side);
      }
      for(const [x0,x1,y0,y1] of [[8,16,12,16],[5,16,16,20],[5,9,20,24],[5,6,24,27]]) {
        add(toRect(end*x0,end*x1,y0,y1,5*side),2,side);
      }
      if(upper){
        for(let i=3;i+1<offsets.length;i++){
          const [a,y0]=offsets[i],[b,y1]=offsets[i+1];
          const p=5*side,k=2*side;
          add([[2*end,y0,p],[end*(9-a),y0,p],[end*(9-b),y1,p],[2*end,y1,p]],2,side);
          add([[k,y0,4*end],[k,y0,(18+a)*end],[k,y1,(18+b)*end],[k,y1,4*end]],0,side);
        }
      } else {
        const p=5*side;
        add([[5*end,27,p],[6*end,27,p],[5*end,33,p],[5*end,33,p]],2,side);
      }
    }
  }
  return {
    bounds:{min:[-24*s,12*s,-21*s],max:[24*s,33*s,21*s]},regions:null,
    position(){throw new Error('Partial bracket side boundary');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readSideWebBatch(doc){
  const b={key:'source001/bracket-side-web',kind:'bracketSideWeb',label:'柱头横翼侧面与圆弧外缘',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  const selectors=[],rows=[];
  for(const source of doc.groups){
    const name=`side-web/${source.prototype}`,mother=sideWebMother(source),offset=rows.length,quads=mother.domains().length;
    b.definitions.push({id:name,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key:name,label:`来源同形族 ${source.prototype}`,instances:source.instances.length});
    rows.push(...mother.rows);
    for(const {sourceGroup,transform} of source.instances){
      const id=`source001/${sourceGroup}/side-web`;
      b.placements.push(transform);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup,sourcePrototype:source.prototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.push(offset,quads);
    }
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function bracketSideWebBatch(){
  const source=await fetch(new URL('../E05/lower-shoulders.native.json',import.meta.url));
  if(!source.ok)throw new Error('未能读取柱头原位参考架');
  return readSideWebBatch(await source.json());
}

