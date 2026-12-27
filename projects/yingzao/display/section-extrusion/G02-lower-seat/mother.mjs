import {SlottedShoulderMother,multiply} from '../../../r55/mother.mjs';
import {CrossSlotBoundary} from '../E06-cross/cross-slot.mjs';

export const lowerSeatCarrierType=50;
export const lowerSeatGLSL=`
vec3 lowerSeatSurface(int base,int face,vec2 uv){
  return longBeamSurface(base,face,uv);
}`;
const uv=[[0,0],[1,0],[1,1],[0,1]];
const mix=(a,b,t)=>a+(b-a)*t;

export function LowerSeatMother(unit){
  // Transverse width, slot landmarks and the radius law are in source units.
  const circle={center:[22.496949*unit,-.248481*unit],radius:10.499887*unit,
    start:3.117925579043377,sweep:-.8799611554331781,segments:3};
  const parameters={width:32*unit,depth:32*unit,height:20*unit,slotFloor:12*unit,slotWidth:10*unit,
    bottomInset:4*unit,shoulderHeight:8*unit,circle,profileMode:'source-chord-contract'};
  const base=SlottedShoulderMother(parameters);
  const skirt=base.boundaries().slice(0,12);
  const underside=base.boundaries()[16];
  const crown=CrossSlotBoundary(parameters);
  const charts=skirt.map((face,i)=>uv.map(([u,v])=>face.position(i%4===1||i%4===2?1-u:u,v)));
  charts.push(...[underside,...crown.domains()].map(face=>uv.map(q=>face.position(...q))));
  return {id:'source001/lower-cross-slot-seat', regions:null,
    bounds:{min:[-16*unit,0,-16*unit],max:[16*unit,20*unit,16*unit]},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    charts,
    rows:[[lowerSeatCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function lowerSeatBatch(wings){
  const src=wings.find(b=>b.definitions[0]?.id==='lower-eave-wing/74');
  if(!src||src.placements.length!==26)throw Error('Missing verified 001 lower wing frames');
  const unit=src.definitions[0].bounds.max[0]/10;
  // Wing x/y/z casts into seat x/z/negative-y with no change of handedness.
  const seatToWing=[1,0,0,0,0,0,1,0,0,-1,0,0,5*unit,46*unit,-33*unit,1];
  const mother=LowerSeatMother(unit), {rows,bounds,charts}=mother;
  const id='lower-cross-slot-seat/74', quads=charts.length;
  const b={
    key:id,kind:'lowerCrossSeat',label:'下檐柱头座 · 局部',
    carrier:true,definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:src.placements.map(m=>multiply(m,seatToWing)),parentSourceGroups:src.parentSourceGroups,
    sourceGroups:[],instanceBounds:[],surfaceQuads:[],instanceRecords:[],
    uiEntries:[{first:0,key:id,label:'来源同形族 74 · 下檐柱头座',instances:src.placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
    selectors:new Float32Array(src.placements.length*2),carrierRows:new Float32Array(4096),
  };
  b.carrierRows.set(rows.flat());
  for(const [i,sourceGroup] of b.parentSourceGroups.entries()){
    const id='source001/'+sourceGroup+'/lower-cross-seat';
    b.sourceGroups.push(id);
    b.instanceRecords.push({id,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null});
    b.instanceBounds.push(bounds);
    b.surfaceQuads.push(quads);
    b.selectors.set([0,quads],i*2);
  }
  return b;
}
