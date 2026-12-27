const axis = [1,0,0,0,0,1,0,-1,0]; // local +Z -> WoodExposure +Y
const tones = {lower:0.99, upper:0.965};
const lengths = {lower:396, upper:168};
const parameterTier = new Map([
  ['affine-axial/parameters/51','lower'], ['affine-axial/parameters/52','lower'],
  ['affine-axial/parameters/53','upper'], ['affine-axial/parameters/54','upper'],
]);

function partition(batch, indices, key) {
  const fields = ['placements','sourceGroups','parentSourceGroups','instanceRecords','instanceBounds','surfaceQuads'];
  const rows = Object.fromEntries(fields.map(field=>[field,indices.map(i=>batch[field][i])]));
  const uiEntries = [];
  const entries = new Map(batch.uiEntries.map(entry=>[entry.key,entry]));
  for (const [i, row] of rows.instanceRecords.entries()) {
    const last = uiEntries.at(-1);
    if(last?.key===row.parameterGroup) last.instances++;
    else uiEntries.push({...entries.get(row.parameterGroup),first:i,instances:1});
  }
  const selectors = Float32Array.from(indices.flatMap(i=>[batch.selectors[i*2],batch.selectors[i*2+1]]));
  const activeParameters = new Set(uiEntries.map(entry=>entry.key));
  const definitions = batch.definitions.filter(def=>activeParameters.has(def.id));
  return {...batch,...rows,key,selectors,uiEntries,definitions};
}

export function bindRoofRankWood(batches, evidence, objectSeed) {
  if(evidence?.schema!=='kaopu.001-roof-rank-material-evidence/1'||evidence.members.length!==564||
     evidence.sourceMaterial!==null||evidence.species!==null||evidence.coating!==null)
    throw Error('Unexpected 001 roof-rank material evidence');
  const matches = batches.filter(batch=>batch.key==='source-hall/affine-axial');
  if(matches.length!==1) throw Error('Source 001 axial batch changed');
  const [original] = matches;
  if(original.hallMember||original.hallStone||original.sourceTimberMask||original.vao||
     original.placements.length!==original.instanceRecords.length||
     new Set(original.sourceGroups).size!==original.placements.length)
    throw Error('Source 001 axial coverage changed');
  const known = new Map(evidence.members.map(row=>[row.sourceGroup,row]));
  if(known.size!==564) throw Error('Duplicate 001 roof rank source group');

  const neutral = [], rows = {lower:[],upper:[]};
  for (const [i, group] of original.sourceGroups.entries()) {
    const source = known.get(group);
    if(!source) {neutral.push(i); continue;}
    const record = original.instanceRecords[i];
    if(record.sourceGroup!==group||source.parameterGroup!==record.parameterGroup||
       !Object.hasOwn(rows,source.level)||parameterTier.get(record.parameterGroup)!==source.level||
       original.placements[i].slice(8,11).some((v,j)=>Math.abs(v-source.longitudinalAxis[j])>1e-7))
      throw Error('Source 001 roof rank frame changed for '+group);
    rows[source.level].push(i);
  }

  const neutralBatch = partition(original,neutral,original.key);
  const wood = Object.entries(rows).map(([tier,indices])=>{
    if(indices.length!==lengths[tier])throw Error('Incomplete source 001 roof rank '+tier);
    const batch = partition(original,indices,original.key+'/timber-'+tier);
    const woodSeeds = Uint32Array.from(batch.instanceRecords,entry=>objectSeed(entry.id+'/roof-rank-wood'));
    if(new Set(woodSeeds).size!==indices.length) throw Error('Source 001 roof rank seed collision');
    return {...batch,hallMember:true,woodAxes:axis,woodBaseScale:15,hallTone:tones[tier],woodSeeds};
  });
  return batches.flatMap(batch=>batch===original?[neutralBatch,...wood]:[batch]);
}

