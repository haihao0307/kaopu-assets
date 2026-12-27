import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';

const unit=.3937008;
const layouts={223:[31,[25,135]],231:[36,[20,178]]};

// The middle return starts half a radius inward and uses a half-radius rounding.
export function pairedReturnStations(start,end,crest,radius,middle,advance,recess) {
  const r=middle?radius/2:radius;
  const entry=[0,Math.PI/6,Math.PI/3].map(angle=>[start+radius-r*Math.cos(angle),crest-r*Math.sin(angle)]);
  entry.push([start+radius+(middle?advance:0),crest-r-(middle?recess:0)]);
  return [...entry,...entry.slice().reverse().map(([s,z])=>[start+end-s,z])];
}

export function crownCharts([halfSpan,crosses]) {
  return crosses.flatMap(station=>[-1,1].flatMap(side=>{
    const begin=10,end=halfSpan-5,crest=21;
    const positions=[station,station+5,station+10].map((x,i)=>
      pairedReturnStations(begin,end,crest,3,i===1,.1907,.0511).map(([s,z])=>[x,side*(s-halfSpan),z]));
    const correct=q=>(side>0?q:q.reverse()).map(v=>v.map(k=>k*unit));
    const strips=positions.slice(1).flatMap((row,j)=>row.slice(1).map((_,i)=>correct([
      positions[j][i],row[i],row[i+1],positions[j][i+1],
    ])));
    const lips=[0,7].flatMap(i=>{
      const [a,b,c]=positions.map(row=>row[i]);
      const m=[b[0],a[1],crest];
      return [[a,m,b],[m,c,b]].map(t=>{
        if(i===7)t.reverse();
        const q=correct(t);
        return [...q,q[2]];
      });
    });
    return [...strips,...lips];
  }));
}

export function packWingBatches(stock,proof,definitions,kind,label){
  return Object.entries(definitions).map(([family,candidates])=>{
    const prototype=Number(family), id='source001/'+kind+'/'+family;
    const verified=proof?.families.find(r=>r.sourcePrototype===prototype);
    if(proof&&(!verified||!(verified.maximumUnsupportedWidth>=0&&verified.maximumUnsupportedWidth<.00145978516)
      ||!(verified.maximumPriorOverlapWidth>=0&&verified.maximumPriorOverlapWidth<.0001)))
      throw Error('双横翼弧肩与原站不一致 '+family);
    const faces=verified?verified.sections.map(([i,k])=>{
      const q=candidates[i];
      if(!q||![0,1].includes(k))throw Error('弧肩边界选择无效');
      return [...q.slice(k),...q.slice(0,k)];
    }):candidates;
    const mother=packSectionDomains(faces,faces.flat());
    const {rows,bounds}=mother,quads=faces.length;
    const placements=[],records=[];
    for(const [i,rec] of stock.instanceRecords.entries()){
      if(rec.sourcePrototype!==prototype)continue;
      placements.push(stock.placements[i]);
      records.push({id:id+'/'+rec.sourceGroup,sourceGroup:rec.sourceGroup,sourcePrototype:prototype,sourceComplete:false,
        physicalConnections:null,materialVolume:null});
    }
    if(placements.length!==24||records.some((r,i)=>verified&&r.sourceGroup!==verified.sourceGroups[i]))
      throw Error('双横翼弧肩原位不一致 '+family);
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(48);
    carrierRows.set(rows.flat());
    for(let i=0;i<24;i++)selectors.set([0,quads],i*2);
    return {key:id,kind,label,carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements,sourceGroups:records.map(r=>r.id),
      parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),
      instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 '+family,instances:24}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export function crownBatches(stock,proof=null){
  const definitions=Object.fromEntries(Object.entries(layouts).map(([family,layout])=>[family,crownCharts(layout)]));
  return packWingBatches(stock,proof,definitions,'doubleWingCrownReturns','双横翼圆冠收肩 · 局部');
}

export async function doubleWingCrownBatches(stock=null){
  const response=await fetch(new URL('./COVERAGE.json',import.meta.url));
  if(!response.ok)throw Error('双横翼圆冠来源不可读');
  const proof=await response.json();
  if(proof.schema!=='kaopu.001-double-wing-crown-support/1'||proof.families.length!==2||proof.sourceComplete!==false)
    throw Error('双横翼圆冠证据格式不一致');
  return crownBatches(stock??await bandCrossingBatch(),proof);
}
