export function orientLowerShoulders(batch){
  for(const def of batch.definitions){
    const domains=def.mother.domains();
    def.mother.domains=()=>domains.map((d,i)=>{
      const side=i%4;
      if(i===domains.length-1||(side!==1&&side!==2))return d;
      return {...d,position:(u,v)=>d.position(1-u,v)};
    });
  }
  return batch;
}
