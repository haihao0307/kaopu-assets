const interpolate=(a,b,t)=>a+(b-a)*t;
const differ=(a,b)=>a.map((v,i)=>v-b[i]);
const normal=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const lowerWingCarrierType=45;
// Reuse the same quadrilateral chart evaluation as the long member batch.
export const lowerWingGLSL=`
vec3 lowerWingSurface(int base,int face,vec2 uv){
  return longBeamSurface(base,face,uv);
}`;

const lower=[[0,9],[1.2,5.4],[3.6,2.7],[7.2,.9],[12,0],[41,0]];
const round=[0,1,2,3].map(i=>[13-3*Math.cos(i*Math.PI/6),15-3*Math.sin(i*Math.PI/6)]);
const upper=[[0,15],...round,...[...round].reverse().map(([y,z])=>[51-y,z])];
const yStations=[...new Set([...lower,...upper].map(([y])=>Math.round(y*1e10)/1e10))]
  .sort((a,b)=>a-b);

function heightAt(section,y){
  const i=section.findIndex(([x])=>x>=y);
  if(i<0)return section.at(-1)[1];
  if(i===0)return section[0][1];
  const [x0,z0]=section[i-1], [x1,z1]=section[i];
  return interpolate(z0,z1,(y-x0)/(x1-x0));
}

export function LowerWingBoundary(unit, scope){
  if(!Number.isFinite(unit)||unit<=0||!Array.isArray(scope))throw RangeError('Invalid wing dimensions');
  const charts=[];
  for(const side of [0,1]){
    const emit=(coords,out)=>{
      let q=coords.map(([x,y,z])=>[unit*x,unit*(side===0?y:92-y),unit*z]);
      const [a,b,c,d]=q,ab=differ(b,a);
      if(dot(normal(ab,differ(c,a)),out)+dot(normal(differ(c,a),differ(d,a)),out)<0)q=[b,a,d,c];
      charts.push(q);
    };
    for(let i=1;i<yStations.length;i++){
      const [y,Y]=yStations.slice(i-1,i+1);
      const z=heightAt(lower,y),Z=heightAt(lower,Y),h=heightAt(upper,y),H=heightAt(upper,Y);
      for(const [x,direction] of [[0,-1],[10,1]])emit([[x,y,z],[x,Y,Z],[x,Y,H],[x,y,h]],[direction,0,0]);
    }
    for(const [section,sign] of [[lower,-1],[upper,1]]){
      for(let i=1;i<section.length;i++){
        const [[y,z],[Y,Z]]=section.slice(i-1,i+1);
        emit([[0,y,z],[10,y,z],[10,Y,Z],[0,Y,Z]],[0,0,sign]);
      }
    }
    emit([[0,0,9],[10,0,9],[10,0,15],[0,0,15]],[0,2*side-1,0]);
  }
  if(charts.length!==76||scope.some(i=>!Number.isInteger(i)||!charts[i]))throw Error('Unknown verified wing chart');
  const verified=scope.map(i=>charts[i]);
  return {
    regions:null, bounds:{min:[0,0,0],max:[10*unit,92*unit,15*unit]},
    domains:()=>verified.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>interpolate(interpolate(x,b[i],u),interpolate(d[i],c[i],u),v))})),
    rows:[[lowerWingCarrierType,0,0,0],...verified.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readLowerWingBatches(doc){
  if(doc.schema!=='kaopu.001-transverse-lower-eave-wings/1')throw Error('Invalid lower wing native parameters');
  const placed=new Set();
  return doc.definitions.map(def=>{
    const mother=LowerWingBoundary(def.unit,def.charts),{rows,bounds}=mother;
    const quads=mother.domains().length,id='lower-eave-wing/'+def.sourcePrototype;
    const b={key:id,kind:'lowerEaveWing',label:'下檐横向两翼 · 局部',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
      uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
      instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
      vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2)};
    b.carrierRows.set(rows.flat());
    for(const [i,{sourceGroup,transform}] of def.instances.entries()){
      if(placed.has(sourceGroup))throw Error('Duplicated lower wing source group');
      placed.add(sourceGroup);
      const fragment='source001/'+sourceGroup+'/lower-eave-wings';
      b.placements.push(transform);
      b.sourceGroups.push(fragment);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id:fragment,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null});
      b.selectors.set([0,quads],i*2);
    }
    return b;
  });
}

export async function lowerWingBatches(){
  const response=await fetch(new URL('./lower-wings.native.json',import.meta.url));
  if(!response.ok)throw Error('Cannot load verified lower eave wing parameters');
  return readLowerWingBatches(await response.json());
}
