// Check the derived row law against the actual native mothers, not meshes.
import {readFile} from 'node:fs/promises';
import {openAffineAxialStudy} from '../../r82/mother.mjs';
import {openEndSlopedStudy} from '../../r91/mother.mjs';
import {locate,exchange} from './layout.mjs';
const content=async path=>JSON.parse(await readFile(new URL(path,import.meta.url)));
const a=openAffineAxialStudy(await content('../../r83/affine.native.json'));
const b=openEndSlopedStudy(await content('../../r91/end-sloped-axial.native.json'));
const native=new Map([...a.instances(),...b.instances()].map(item=>[item.sourceGroup,item]));
const raw=[];for await(const part of process.stdin)raw.push(part);
const doc=JSON.parse(Buffer.concat(raw));
const reply=[];
for(const row of doc.rows)for(const id of row.groups){
 const x=locate(doc,id),source=native.get(id),d=source.mother,p=d.parameters;
 const {transform:m}=source;
 const world=q=>[0,1,2].map(i=>m[i]*q[0]+m[i+4]*q[1]+m[i+8]*q[2]+m[i+12]);
 const [aft,tip]=[0,1].map(t=>Array.from({length:p.angularCount},(_,k)=>d.position([1,0,t],k)));
 if(p.angularCount!==8||Math.abs(x.length-p.length)>1e-12)throw Error('Native binding mismatch '+id);
 const ring=[...aft,...tip];
 const response={group:id,row:x.row,family:x.family,station:x.station,nativeId:source.id,parameter:source.parameterGroup,low:x.low,high:x.high,generated:ring.map(x.toWorld),native:ring.map(world)};
 if(doc.gaps.some(e=>e.group===id)){response.crossed=exchange(doc,id,[0,0,0]);response.control=exchange(doc,id,[1,1,1]);}
 reply.push(response);
}
process.stdout.write(JSON.stringify(reply));
