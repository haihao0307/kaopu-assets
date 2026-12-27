import {RuledRail} from '../G07-broken-slope/mother.mjs';

const scale=4;
const mix=(a,b,t)=>a+(b-a)*t;
export function readExactRail204Batch(doc){
  if(doc.schema!=='kaopu.001-ruled-rail-terminal/1'||doc.sourceComplete!==true||doc.instances.length!==2) {
    throw new Error('Invalid exact rail document');
  }
  const body=RuledRail({...doc,coveredDomains:[0,1,2,3,4]});
  const {width,crossDrift,rails,instances}=doc;
  const q=(side,i)=>[(crossDrift.at(-1)+width*side)/scale,...rails[side][i].at(-1).map(x=>x/scale)];
  const top0=q(0,0),top1=q(1,0),foot0=q(0,1),foot1=q(1,1);
  const tail=[foot1[0],foot0[1],foot0[2]];
  const terminal=[[top0,top1,foot1,foot1],[top0,foot1,foot0,foot0],[foot1,foot0,tail,tail]];
  const quads=body.domains().length+terminal.length;
  const rows=body.rows.concat(terminal.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]]));
  const mother={bounds:body.bounds,rows,
    domains:()=>body.domains().concat(terminal.map(([a,b,c,d])=>({
      position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v)),
    }))),
    position(){throw new Error('The source terminal boundary remains open');},
  };
  const id='source001/f204-exact-rail',carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const instanceRecords=instances.map(({sourceGroup,sourceFaceResidual,transform},i)=>{
    if(![1824,8666].includes(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
      !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)) {
      throw new Error('Invalid exact rail placement');
    }
    seen.add(sourceGroup);
    selectors.set([0,quads],i*2);
    return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,openSourceBoundary:true,
      materialVolume:null,physicalConnections:null};
  });
  const placements=instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
  return {key:id,kind:'exactRail204',label:'204 族斜端折坡长条',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds:body.bounds,mother,regions:null}],
    placements,sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
    surfaceQuads:instances.map(()=>quads),instanceBounds:instances.map(()=>body.bounds),
    instanceRecords,uiEntries:[{first:0,key:id,label:'来源同形族 204',instances:2}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function exactRail204Batch(){
  const response=await fetch(new URL('./rail.native.json',import.meta.url));
  if(!response.ok) throw new Error('斜端折坡长条参数读取失败');
  return readExactRail204Batch(await response.json());
}
