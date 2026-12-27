export function bindHallWood(batch, doc, objectSeed) {
  const parameters = new Map(doc.parameterGroups.map(group => [group.id, group.parameters]));
  const templates = new Map(doc.profileTemplates.map(template => [template.id, template]));
  const timberOffsets = new Set();
  for (const definition of batch.definitions) {
    const p = parameters.get(definition.id);
    if (!p) continue;
    const base = p.baseProfileRef && templates.get(p.baseProfileRef);
    if (p.baseProfileRef && !base) throw Error('Missing source plinth profile');
    const shaftStart = definition.sourceShape.profile[(base?.profile.length ?? 1) - 1][1];
    definition.rows[1][2] = shaftStart;
    batch.carrierRows[4 * (definition.offset + 1) + 2] = shaftStart;
    timberOffsets.add(definition.offset);
  }
  batch.woodAxes = [1, 0, 0, 0, 0, 1, 0, -1, 0];
  batch.woodBaseScale = 25;
  batch.woodSeeds = new Uint32Array(batch.placements.length);
  batch.sourceTimberMask = new Uint8Array(batch.placements.length);
  const ids = [];
  batch.sourceGroups.forEach((id, index) => {
    if (!timberOffsets.has(batch.selectors[2 * index])) return;
    batch.woodSeeds[index] = objectSeed('source-001/' + id + '/shaft');
    batch.sourceTimberMask[index] = 1;
    ids.push(id);
  });
  if (ids.length !== 96 || timberOffsets.size !== 10) throw Error('001 shaft material scope changed');
  batch.hallTimber = true;
  return ids;
}

export function hallWoodVertex(source) {
  return source.replace('flat out uint vSourceTimber;', 'flat out uint vSourceTimber; flat out float vShaftStart;')
    .replace('float woodScale=', 'vShaftStart=valueAt(base+1).z;float woodScale=');
}

export function hallWoodFragment(source) {
  return source.replace('flat in uint vSourceTimber;', 'flat in uint vSourceTimber; flat in float vShaftStart; uniform float uShaftScale;')
    .replace('if(vSourceTimber==0u||!uSourceTimberEnabled)', 'if(vSourceTimber==0u||!uSourceTimberEnabled||vWoodP.y*uShaftScale<vShaftStart-0.0001)');
}
