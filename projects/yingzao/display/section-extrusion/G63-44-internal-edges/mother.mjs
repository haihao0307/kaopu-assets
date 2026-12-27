import {wide44Charts} from '../G56-44-wide-wing/mother.mjs';
import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';

const datum=-.0226,zDeck=36+datum;
const slope=(27.10643-5.2631)/60;
const top=x=>5.2631+x*slope;
const bed=x=>-10.70002+x*slope;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function internalEdge44Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const xAt=(x,a,b,c,d)=>add([[x,a,c],[x,b,c],[x,b,d],[x,a,d]]);
  const zAt=(a,b,c,d,z)=>add([[a,c,z],[b,c,z],[b,d,z],[a,d,z]]);
  const yAt=(y,a,b,c,d)=>add([[a,y,c],[b,y,c],[b,y,d],[a,y,d]]);
  add([[60,42,top(60)],[70,42,top(70)],[70,50,top(70)],[60,50,top(60)]]);
  for(const [a,b] of [[41,42],[50,51]])for(const x of [60,70])xAt(x,a,b,top(x),zDeck);
  for(const [a,b] of [[37,41],[51,55]])xAt(-17,a,b,datum-2,datum+4);
  for(const [a,b] of [[41,43],[49,51]])xAt(-17,a,b,datum-2,datum);
  xAt(-17,43,49,top(-17),datum);
  zAt(-31.5,-30,41,51,datum+2);
  for(const y of [41,51])for(const [a,b] of [[-33,-31.5],[-18.5,-17]]){
    yAt(y,a,b,datum,datum+2);
    const sign=a===-33?1:-1;
    const x=sign>0?a:b;
    yAt(y,Math.min(x,x+3*sign),Math.max(x,x+3*sign),datum+2,datum+4);
  }
  const corner=shoulderRise().map(([r,z])=>[-19+r,39-r,z-27+datum]);
  for(const end of [43,49]){
    const ySide=end===43?y=>y:y=>92-y;
    for(let j=1;j<corner.length;j++){
      const [a,b]=corner.slice(j-1,j+1);
      add([[a[0],ySide(a[1]),a[2]],[b[0],ySide(b[1]),b[2]],[b[0],end,b[2]],[a[0],end,a[2]]]);
    }
  }
  for(const [a,b] of [[41,42],[50,51]])xAt(0,a,b,bed(0),-6);
  for(const y of [41,51]){
    add([[70,y,bed(70)],[90,y,bed(90)],[90,y,23.88524],[70,y,23.88524]]);
    const a=[70,y,top(70)],b=[90,y,23.88524],c=[91,y,zDeck-.0124];
    add([a,b,c,c]);
  }
  for(const source of wide44Charts()){
    if(Math.max(...source.map(p=>p[0]))-Math.min(...source.map(p=>p[0]))<4.999)continue;
    for(const [a,b,offset] of [[20,23,-10],[38,41,0],[51,54,0],[69,72,10]]){
      if(source.every(([,y,z])=>a-1e-6<=y&&y<=b+1e-6&&z>11.97))
        charts.push(source.map(([x,y,z])=>[x+30,y+offset,z-datum]));
    }
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function internalEdges44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 internal edges require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-internal-edges44-source/1'||!proof.passed)throw Error('44 internal edges are unverified');
  const generated=internalEdge44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/internal-edges/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'internalEdges44',key,label:'下檐 44 族内棱与窄翼 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 内棱与窄翼',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
