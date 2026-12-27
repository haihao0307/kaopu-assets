// Independent read of the two complete frames, on the registered source roster.
// Run "node building/structure/readback.mjs" to inspect the bindings. Under
// build.py, --centers adds the comparison with the source envelope centers.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {at,transfer,lookup} from './layout.mjs';
const input=async path=>readFile(new URL(path,import.meta.url));
const data=async path=>JSON.parse(await input(path));
const digest=async path=>createHash('sha256').update(await input(path)).digest('hex');
const doc=await data('frames.json'),seq=await data('../sequence/sequence.json');
const base=await data('../sequence/frame-check.json');
const traces=await data('../sequence/support-traces.json');
const {axes,ties}=await data('../construction/supports.json');
const {pairs}=await data('../sequence/adjacencies.json');
const {roster}=await data('../hall/qa/initial-bindings.json');
const source=base.sources['../hall/qa/initial-bindings.json'];
assert.equal(await digest('../hall/qa/initial-bindings.json'),source.sha256);
assert.equal(doc.source,seq.sourceSha256);
assert.equal(doc.sequenceSHA256,await digest('../sequence/sequence.json'));
assert.equal(doc.evidenceSHA256,await digest('../sequence/adjacencies.json'));
assert.equal(doc.physicalJoint,null);
assert.equal(doc.loads,null);
const expected=seq.stage.map((s,i)=>s===7||s===4?i:-1).filter(g=>g>=0);
const rosterMap=new Map(),occupied=new Set();
for(const r of roster)for(const g of r.actual){
  if(!rosterMap.has(g))rosterMap.set(g,[]);
  rosterMap.get(g).push([r.kind,r.key]);
}
const aliases=new Map(seq.seedPairs.map(([a,b])=>[b,a]));
const canonical=g=>aliases.get(g)??g;
const edge=(g,h)=>[canonical(g),canonical(h)].sort((x,y)=>x-y).join('/');
const registered=new Set(pairs.map(q=>edge(...q)));
const test=(g,h)=>assert(registered.has(edge(g,h)),g+'/'+h);
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const eps=doc.summary.tolerance;
const columnErrors=[];
let vacant=0,aliasesChecked=0;
for(let i=0;i<10;i++)for(let j=0;j<7;j++){
  const c=at(doc,i,j);
  if(!c){assert(j===3&&i>=2&&i<=7);vacant++;continue;}
  const a=axes.find(x=>x.columns[0]===c.group);
  assert(a&&a.tier===c.tier);
  columnErrors.push(distance(c.head,[...a.xy,a.headZ]),distance(c.foot,[...a.xy,a.footZ]));
  for(const g of a.columns){
    const entry=lookup(doc,g);
    assert(entry.kind==='column'&&entry.group===c.group);
    aliasesChecked++;
  }
}
assert(vacant===6&&aliasesChecked===96&&Math.max(...columnErrors)<eps);
for(const t of ties)for(const g of t.columns)test(t.id,g);
const claims=[];
let centers=null;
if(process.argv.includes('--centers')){
  const chunks=[];
  for await(const chunk of process.stdin)chunks.push(chunk);
  centers=JSON.parse(Buffer.concat(chunks));
}
const place=g=>{
  assert(!occupied.has(g)&&rosterMap.has(g));
  occupied.add(g);
};
function inspectPath(p){
  assert.deepEqual(p.slice(-2),[165,0]);
  for(let i=1;i<p.length;i++)test(p[i-1],p[i]);
}
let postCount=0,bridgeCount=0,internal=0,templateTests=0,roundtrip=0;
for(const tier of ['upper','lower']){
  const items=doc[tier],master=items[0],spec=doc.templates[tier];
  assert.equal(spec.master,master.id);
  for(const [i,t] of items.entries()){
    assert.equal(t.columns[0],at(doc,...t.cell).group);
    assert.equal(t.paths.length,t.columns.length);
    for(const [j,path] of t.paths.entries()){
      inspectPath(path);
      assert(path.includes(t.columns[j]));
      assert.equal(path[0],t.beams[0]);
    }
    if(tier==='upper'){
      assert.deepEqual(base.frames[i].sourceGroups,t.beams);
      assert.deepEqual(traces.summary.shortPostRows[i],t.posts);
      for(const post of t.posts){
        const p=traces.shortPosts.find(x=>x.id===post);
        for(const e of [...p.low,...p.high])test(post,e[0]);
        postCount++;
      }
    }
    for(const [i,j] of spec.edges){test(t.groups[i],t.groups[j]);internal++;}
    for(const id of t.earlier)assert(pairs[id].slice(0,2).some(g=>t.groups.includes(g)));
    for(const [slot,g] of t.groups.entries()){
      place(g);
      const found=lookup(doc,g),p=master.groups[slot];
      assert(found.slot===slot&&found.frame.id===t.id&&found.peers.length===items.length);
      assert.deepEqual(rosterMap.get(p),rosterMap.get(g));
      templateTests++;
      if(centers){
        const q=transfer(doc,master.id,t.id,centers[p]);
        claims.push(distance(q,centers[g]));
        const back=transfer(doc,t.id,master.id,q);
        roundtrip=Math.max(roundtrip,distance(back,centers[p]));
      }
    }
  }
}
if(centers)assert(Math.max(...claims)<eps&&roundtrip<1e-9);
assert.throws(()=>transfer(doc,'U1','L1',[1,2,3]),RangeError);
for(const corner of doc.corners){
  corner.paths.forEach(inspectPath);
  assert.equal(corner.links.length,3);
  for(const k of corner.links){
    const [a,b]=pairs[k];
    assert.deepEqual([lookup(doc,a).frame.id,lookup(doc,b).frame.id].sort(),corner.frames);
  }
}
for(const s of doc.shared){
  place(s.group);
  const obj=lookup(doc,s.group);
  assert(obj.kind==='shared'&&obj.shared===s);
  const seen=new Set();
  for(const k of s.links){
    const [a,b]=pairs[k];assert(a===s.group||b===s.group);
    const next=lookup(doc,a===s.group?b:a);
    if(next.kind==='member')seen.add(next.frame.id);
  }
  assert.deepEqual([...seen].sort(),s.frames);
  for(const v of s.via){
    test(s.group,v);
    const relay=lookup(doc,v).shared;
    assert(relay.frames.length);
    for(const id of relay.frames)seen.add(id);
    bridgeCount++;
  }
  assert.deepEqual([...seen].sort(),s.reaches);assert(seen.size>0);
}
assert.deepEqual([...occupied].sort((x,y)=>x-y),expected);
const readback={identityCount:occupied.size,rosterBindings:expected.reduce((n,g)=>n+rosterMap.get(g).length,0),
  axes:axes.length,columns:aliasesChecked,ties:ties.length,internal,templateTests,postCount,bridgeCount,
  maximumColumnError:Math.max(...columnErrors),maximumCenterError:centers?Math.max(...claims):null,roundtrip:centers?roundtrip:null};
console.log(JSON.stringify(readback));

