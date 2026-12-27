import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {compileFrame} from './frames/compile.mjs';
import {compilePlan} from './plans/compile.mjs';
import {compileDetail} from './details/compile.mjs';
import {compileSection} from './sections/compile.mjs';
import {compileSection as brackets} from './brackets/compile.mjs';
import {compileJoinery} from './joinery/compile.mjs';
import {compileRoof} from './roofstudy/compile.mjs';
import {compilePavilion} from './pavilion27/mother.mjs';
import {keyed} from './treatise/keyed-column.mjs';
import {whole} from './sections/whole.mjs';
const path=s=>new URL(s,import.meta.url);
const read=s=>JSON.parse(readFileSync(path(s)));
const results={};
const allowed=new Set('rail sectionSweep joinedLathe lippedEnd slottedShoulder turnedShaft return bearingSeat ang gong squareSeat rollGauge timberGauge openHalfShaft transport shoulder beveled182 croppedSpans tabBeam crossedThree miteredArm fanLength raisedEnds halfRaised crossedStudy skewBrace bentSole'.split(' '));
function audit(name,{members,stocks}){
 if(Array.isArray(stocks))stocks=new Map(stocks.entries());
 let samples=0;
 assert(members.length>0,name);
 for(const m of members){
   const stock=stocks.get(m.stock);
   assert(stock?.skin?.length,name+' missing function '+m.stock);
   assert(m.origin.length===3&&m.axes.length===3&&[...m.origin,...m.axes.flat()].every(Number.isFinite),name+' transform');
 }
 for(const s of stocks.values()){
   assert(s.skin.every(row=>row.every(Number.isFinite)),name+' boundary');
   samples+=s.skin.length;
 }
 results[name]={instances:members.length,shared:stocks.size,domains:samples};
}
const recipes={};
for(const [dir,compile] of Object.entries({frames:compileFrame,plans:compilePlan,details:compileDetail,sections:compileSection,brackets,joinery:compileJoinery,pavilion27:compilePavilion,roofstudy:compileRoof})){
 const base=({frames:'masters',plans:'masters',pavilion27:'pavilion',roofstudy:'roof'})[dir]||dir;
 const master=read(dir+'/'+base+'.native.json');
 recipes[dir]=master;
 for(const q of Object.values(master.stocks)){
  const stock=q.stock||q;
  assert(allowed.has(stock.mother),dir+' unknown '+stock.mother);
  for(const k of ['triangles','indices','positions','vertices','skin','faces','mesh'])assert(!(k in stock),k);
 }
 if(dir==='pavilion27')audit('pavilion',compile(master));
 else if(dir==='roofstudy')for(const id of ['26','27-1','27-2','27-3','27-4'])audit(id,compile(master,recipes.pavilion27,id));
 else for(const file of readdirSync(path(dir)).filter(n=>/^\d.*\.native\.json$/.test(n))){
  const doc=read(dir+'/'+file),id=file.split('.')[0];
  const model=compile(master,doc);
  audit(id,model);
  if(id==='32'){
   const full=await whole(model,doc,file=>Promise.resolve(read('sections/'+file)),master);
   audit('hall8',full.compiled||full);
  }
 }
}
for(const n of [2,3,4])audit('key-'+n,keyed(n,recipes.joinery).compiled);
const wanted=read('treatise/register.json').digital.map(r=>r[0]);
assert.equal(wanted.length,111);
for(const id of wanted)assert(results[id],'missing '+id);
console.log(JSON.stringify(results));