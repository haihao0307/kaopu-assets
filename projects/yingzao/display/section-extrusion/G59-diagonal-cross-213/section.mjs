const rightAngles=[0,Math.PI/6,Math.PI/3,Math.PI/2];

/** A flat central bearing bounded by two equal circular returns and unequal end bevels. */
export function doubleShoulderSection({first,last,recessStart,recessEnd,radius,crest,footRise,firstRun,lastRun,firstSteps,lastSteps}){
  const shoulder=rightAngles.map(a=>[recessStart+radius*(1-Math.cos(a)),crest-radius*Math.sin(a)]);
  const upper=[[first,crest],...shoulder,
    ...shoulder.slice().reverse().map(([x,z])=>[recessStart+recessEnd-x,z]),[last,crest]];
  const bevel=(end,side,span,count)=>Array.from({length:count+1},(_,i)=>[
    end+side*span*i*(i+1)/(count*(count+1)),
    footRise*(count-i)*(count-i+1)/(count*(count+1)),
  ]);
  return [...upper,...bevel(last,-1,lastRun,lastSteps),...bevel(first,1,firstRun,firstSteps).reverse()];
}
