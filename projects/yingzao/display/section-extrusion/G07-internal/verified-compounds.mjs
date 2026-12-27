export const commonCrossingKinds=[
  'commonCrossingBeds','commonCrossingSlots','commonCrossingArms','commonCrossingSpan',
  'commonCrossingCaps','commonCrossingSlopes','commonCrossingTransverseSlopes',
  'commonCrossingWingClosure','commonCrossingMiddleWing','commonCrossingFourthWing',
  'commonCrossingCrownSlots','commonCrossingLongitudinalEnds','commonCrossingLongitudinalSlopes',
  'commonCrossingReturnCheeks','commonCrossingMainRoundover','commonCrossingSleeves',
  'commonCrossingInterlayerInsert','commonCrossingThroatWall',
];
export const cradleKinds=['miteredSeats24','pairedSeat24Assembly','pairedSeat24MouthReturns'];
export const seat213Kinds=['diagonalSeatReturn','steppedSeat213Assembly','seat213Finish'];
export const lowerUpper74Kinds=['lower74Reuse','combinedUpper74','apronShoulder74'];
export const requiredCompoundKinds=[...cradleKinds,...lowerUpper74Kinds,...seat213Kinds,...commonCrossingKinds,
  'lowerEaveWing','tipReturn105','steppedCrown105','crossing233Reuse'];

export async function verifiedCompoundParents(){
  async function load(path){
    const res=await fetch(new URL(path,import.meta.url));
    if(!res.ok)throw Error('总成完整边界证据不可读');
    return res.json();
  }
  const [cradle,wing,cross,diagonal]=await Promise.all([
    load('../G71-mitered-seat-interfaces-24/VERIFICATION.json'),
    load('../G71-74-closing-joints/ASSEMBLY_VERIFICATION.json'),
    load('../G69-cross-105-compound-audit/COMPOUND_DIRECTED_CHECK.json'),
    load('../G76-213-compound-directed-audit/COMPOUND_DIRECTED.json'),
  ]);
  if(cradle.schema!=='kaopu.001-miter-24-closures/1'||cradle.records.length!==4||
     cradle.interfaceGeometricEvidenceOnly!==true||
     wing.schema!=='kaopu.001-whole74-source-verification/1'||wing.sourceComplete!==true||
     wing.verifiedGroups.length!==26||wing.rows.length!==26||
     cross.schema!=='kaopu.001-crossing-compound-directed-audit/1'||cross.records.length!==52)
    throw Error('总成完整边界证据范围不一致');
  const groups=new Map();
  function add(id,kind){
    if(!Number.isInteger(id)||groups.has(id))throw Error('完整总成来源身份重复 '+id);
    groups.set(id,kind);
  }
  for(const row of cradle.records){
    if(row.sourcePrototype!==24||row.unresolvedOuterBoundaries.length||
       !(row.renderedOutsideError<cradle.precision)||row.oppositeInterfaceEvents.length!==40||
       row.oppositeInterfaceEvents.some(r=>!(r.oppositeWidth<cradle.precision)||!r.sharedBoundaries.length))
      throw Error('24 族来源边界证据不一致 '+row.sourceGroup);
    add(row.sourceGroup,24);
  }
  for(const row of wing.rows){
    if(!wing.verifiedGroups.includes(row.sourceGroup)||[row.upper,row.lower].some(r=>r.reverseRemainingRecords!==0||r.forwardRejectedDomains!==0||
       !(r.forwardMaxAreaPerPerimeter<wing.sourceTolerance)))
      throw Error('74 族来源边界证据不一致 '+row.sourceGroup);
    add(row.sourceGroup,74);
  }
  if(diagonal.schema!=='kaopu.001-diagonal-213-compound-directed/1'||!diagonal.directedSourceCoverageComplete||diagonal.records.length!==8)
    throw Error('213 族来源定向复核范围不一致');
  for(const row of diagonal.records){
    if(row.unresolved.length||row.sourceRecords!==row.degenerate+row.sameDirected+row.alreadyDrawnOpposing+row.exactSourceInterface.length)
      throw Error('213 族来源定向核验不完整 '+row.sourceGroup);
    add(row.sourceGroup,213);
  }
  let count105=0;
  for(const row of cross.records){
    if(![105,233].includes(row.sourcePrototype)||row.unresolved.length||
       row.degenerate+row.sameDirected+row.drawnOppositeInterface+row.sourceOppositeInterface!==row.sourceRecords||
       row.sourceOppositeInterface!==row.interfaces.length||
       !(row.maximumLocalSupportDistance<cross.localTolerance))
      throw Error('交叉总成边界证据不一致 '+row.sourceGroup);
    if(row.sourcePrototype===105)count105++;
    add(row.sourceGroup,row.sourcePrototype);
  }
  if(count105!==50)throw Error('交叉总成 105／233 来源归属不一致');
  return groups;
}

export function verifyCompoundRuntime(batches,verified){
  for(const [id,group] of verified){
    let expected=group===24 ? cradleKinds : group===74 ? lowerUpper74Kinds : group===213 ? seat213Kinds : commonCrossingKinds;
    if(group===105)expected=[...expected,'lowerEaveWing','tipReturn105','steppedCrown105'];
    if(group===233)expected=[...expected,'crossing233Reuse'];
    for(const kind of expected){
      if(!batches.some(b=>b.kind===kind&&b.parentSourceGroups?.includes(id)))
        throw Error('总成运行态边界不一致 '+id+'/'+kind);
    }
  }
}
