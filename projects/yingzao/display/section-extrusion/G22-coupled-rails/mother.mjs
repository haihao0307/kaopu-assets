import {readSpineBatches} from '../G19-five-sided-main/mother.mjs';
import {readRoofBranches} from '../G18-eave-branch-reuse/mother.mjs';

async function read(filename){
  const response=await fetch(new URL(filename,import.meta.url));
  if(!response.ok)throw Error('檐角斜梁与收尾件原生参数读取失败');
  return response.json();
}

export async function coupledRailBatches(roofBands){
  const [spines,branches]=await Promise.all([read('./spines.native.json'),read('./branches.native.json')]);
  const branchBatch=readRoofBranches(branches,roofBands);
  const spineBatches=readSpineBatches(spines);
  const ids=spineBatches.flatMap(b=>b.parentSourceGroups).sort((a,b)=>a-b);
  if(ids.join('/')!==branchBatch.parentSourceGroups.slice().sort((a,b)=>a-b).join('/'))
    throw Error('斜梁两层来源身份不一致');
  return [...spineBatches,branchBatch];
}
