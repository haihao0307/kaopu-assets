// Read the static manifests as data. No project JavaScript is executed.
import {readFileSync, readdirSync, mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('projects/', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');

export function unpack(group, visit) {
  assert(/^[a-z0-9-]+$/.test(group));
  const dir = join(root,group);
  const loaders = readdirSync(dir).filter(f=>/^(kaopu-load|workbench)-[a-f0-9]{16}\.js$/.test(f));
  const blocks = new Set();
  const output = new Map();
  if(!loaders.length) {
    assert(!readdirSync(dir).includes('kp-data'),'Missing data loader');
    console.log('No packed blocks. Use the files directly in projects/'+group+'/');
  }
  for (const file of loaders) {
    const script = readFileSync(join(dir,file),'utf8');
    assert(file.endsWith(sha(script).slice(0,16)+'.js'),file);
    const legacy = file.startsWith('workbench-');
    const rows = legacy
      ? Object.entries(JSON.parse(script.match(/\)\((\{"ex\.js":.+\})\);/)[1])).map(([name,parts])=>[name,null,null,parts])
      : JSON.parse(script.match(/^\{"version":2,.+\}(?=,\r?$)/m)[0]).files;
    for (const [name,,size,parts,hash] of rows) {
      assert(name.split('/').every(s=>s && !s.startsWith('.') && !/[\\:\0]/.test(s)), name);
      const compressed = parts.map(([key,len])=>{
        assert(/^[0-9a-f]{64}$/.test(key) && len<=192*1024);
        const bin = join(dir,legacy?'data':'kp-data', key+'.bin');
        const bytes = readFileSync(bin);
        assert(bytes.length===len && sha(bytes)===key,bin);
        blocks.add(bin);
        return bytes;
      });
      const raw = gunzipSync(Buffer.concat(compressed),{maxOutputLength:size || 256*1024*1024});
      const digest = sha(raw);
      if (!legacy) assert(raw.length===size && digest===hash,name);
      if (output.has(name)) { assert.equal(output.get(name),digest,name); continue; }
      output.set(name,digest);
      visit?.(name,raw);
    }
  }
  return {files:output.size, blocks:blocks.size};
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const [group,mode] = process.argv.slice(2);
  if (!group) throw Error('Usage: node unpack.mjs <group> [--check]');
  const out = join('unpacked',group);
  if (mode!=='--check') {
    assert(/^[a-z0-9-]+$/.test(group));
    mkdirSync('unpacked',{recursive:true});
    mkdirSync(out);
  }
  console.log(group,unpack(group,mode==='--check'?null:(name,raw)=>{
    const file = join(out,name);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,raw,{flag:'wx'});
  }));
}
