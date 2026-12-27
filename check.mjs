// Run on a full checkout before publication. Review rights and content separately.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {join} from 'node:path';
import {unpack} from './unpack.mjs';

const rows=JSON.parse(readFileSync('catalog.json'));
const groups=[...new Set(rows.map(row=>row.path.split('/')[2]))].sort();
const sorted=(dir,names)=>assert.deepEqual(readdirSync(dir).sort(),names.sort(),dir);
assert.equal(rows.length,new Set(rows.map(i=>i.id)).size);
assert.equal(rows.length,new Set(rows.map(i=>i.path)).size);
sorted('items',rows.map(i=>i.id+'.md'));
sorted('covers',rows.map(i=>i.id+'.webp'));
sorted('projects',groups);
for (const row of rows) {
  assert.deepEqual(Object.keys(row).sort(),['id','path','title','titleZh']);
  assert.match(row.id,/^[a-z0-9-]+$/);
  assert.match(row.path,/^\/games\/[a-z0-9-]+\/[\w-]*$/);
  const [, ,group,page]=row.path.split('/');
  const file='projects/'+group+'/'+(page||'index')+'.html';
  const summary=readFileSync('items/'+row.id+'.md','utf8');
  assert(lstatSync(file).isFile() && summary.includes('../'+file),file);
  assert(summary.includes('https://kaopu.to'+row.path+')'),row.id);
  assert.equal(readFileSync('covers/'+row.id+'.webp').toString('ascii',8,12),'WEBP');
}
for (const group of groups) {
  const dir=join('projects',group);
  let blocks=0;
  for (const name of readdirSync(dir,{recursive:true})) {
    const stat=lstatSync(join(dir,name));
    assert(!stat.isSymbolicLink() && !/(^|[\\/])\./.test(name),name);
    if(stat.isDirectory()) continue;
    assert(/\.(?:html?|[cm]?js|css|json|geojson|webmanifest|bin|webp|png|jpe?g|gif|avif|ico|svg|woff2?|[ot]tf|txt|md|glb|gltf|ktx2?|drc|obj|mtl|wasm|wgsl|glsl|vert|frag|mp3|ogg|opus|wav|m4a|aac|flac|mp4|webm|f32|u8|data|mesh|csv)$/i.test(name),name);
    assert(stat.size<=25*1024*1024,name);
    if (stat.size<=1024) assert(!/^version https?:\/\/(?:git-lfs|hawser)\.github\.com\/spec\//.test(readFileSync(join(dir,name),'utf8')),name);
    if (/^(kp-data|data)[\\/][a-f0-9]{64}\.bin$/.test(name)) blocks++;
  }
  if(blocks) {
    const result=unpack(group);
    assert.equal(blocks,result.blocks,group);
    console.log(group,result);
  }
}
console.log('Verified',rows.length,'entries in',groups.length,'collections.');
