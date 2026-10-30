import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const rawProof=await readFile('public/reference/native-jungle-config/passive-table126-source-join.json');
const p=JSON.parse(rawProof);
const sha=b=>createHash('sha256').update(b).digest('hex');
const get=r=>readFile('public'+r.url);
const u64=(b,o=0)=>Number(b.readBigUInt64LE(o)&0x00ffffffffffffffn);
const compiled=await build({entryPoints:['src/native-jungle-passive-table126-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));

test('table126 whole paired resident bytes and seven bounded chunks reproduce the exact packaged table',async()=>{
 const start=await get(p.table.wholeStart),end=await get(p.table.wholeEnd);
 assert.deepEqual(start,end);assert.equal(start.length,441820);assert.equal(sha(start),p.table.sha256);
 assert.equal(start.toString('ascii',0,4),'stdr');assert.equal(start.readUInt32LE(20),184);assert.equal(start.readUInt32LE(24),1657);
 let offset=0;const chunks=[];
 for(const c of p.table.chunks){const b=await get(c);assert.equal(c.offset,offset);assert.ok(b.length<=65536);assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.deepEqual(b,start.subarray(offset,offset+b.length));chunks.push(b);offset+=b.length;}
 assert.equal(chunks.length,7);assert.deepEqual(Buffer.concat(chunks),start);
});

test('retained public wrapper/header select table126 without conflating it with an actor-owned context',async()=>{
 const a=p.captures.resident.artifacts,s=JSON.parse(await get(a['summary.json']));
 const desk=await get(a['game-desk-static-members.bin']),wrapper=await get(a['passive-data-wrapper.bin']),header=await get(a['table126-header.bin']);
 assert.equal(u64(desk,40),Number(s.table126.wrapper));assert.equal(u64(wrapper,8),Number(s.table126.selectedFallback8));
 assert.equal(u64(wrapper,16),0);assert.equal(wrapper[24],0);assert.equal(header.readUInt32LE(24),184);assert.equal(header.readUInt32LE(32),126);
 assert.equal(u64(header,48),Number(s.table126.raw));assert.equal(header.readUInt32LE(56),441820);
 assert.equal(api.NATIVE_JUNGLE_PASSIVE_TABLE126_SOURCE.currentMonsterInstallationAdmitted,false);
});

test('all24 actual registered offsets match metadata order, including the leading constant and final188',async()=>{
 const a=p.captures.registration.artifacts;
 const registered=await get(a['ResSkillPassiveCfgInfo-field-offsets24.bin']);
 const s=JSON.parse(await get(a['summary.json'])),il=Number(s.registration.ilBias);
 assert.equal(u64(await get(a['il-codegen-callback-slot.bin'])),il+0x3cbd264);
 assert.equal(u64(await get(a['il-code-registration-installed.bin'])),il+0xefd0c40);
 for(const name of ['il-metadata-registration-installed.bin','il-secondary-metadata-registration.bin'])assert.equal(u64(await get(a[name])),il+0xefd0cc8);
 const reg=await get(a['il-registration-fields-c0-f8.bin']),pointer=await get(a['il-field-offset-pointer-index13302.bin']);
 assert.equal(u64(reg,24),58029);assert.equal(u64(reg,40),58029);
 const fieldPointerReceipt=s.receipts.find(r=>r.name==='il-field-offset-pointer-index13302');
 assert.equal(Number(fieldPointerReceipt.address),u64(reg,32)+13302*8);
 assert.equal(u64(pointer),Number(s.receipts.find(r=>r.name==='ResSkillPassiveCfgInfo-field-offsets24').address));
 const td=await get(p.metadata.parts.typedef13302),defs=await get(p.metadata.parts['fields69854-69877']);
 assert.equal(td.readInt32LE(32),69854);assert.equal(td.readUInt16LE(68),24);assert.equal(registered.length,96);assert.equal(defs.length,288);
 for(let i=0;i<24;i++){
  const f=p.metadata.fields[i];assert.equal(f.metadataFieldIndex,69854+i);assert.equal(f.registeredOffset,registered.readInt32LE(i*4));
  assert.equal(defs.readUInt32LE(i*12),f.nameStringIndex);assert.equal(defs.readUInt32LE(i*12+4),f.metadataTypeIndex);assert.equal(defs.readUInt32LE(i*12+8),Number(f.token));
  const name=Buffer.from(f.nameBytesHex,'hex');assert.equal(sha(name),f.nameSha256);assert.equal(name.toString('utf8').slice(0,-1),f.name);
  if(i)assert.equal(f.registeredOffset-f.serializedOffset,8);else assert.equal(f.name,'astPassiveConditon_length');
 }
 assert.equal(p.metadata.fields.at(-1).name,'dwTogetherUpdateGroupID');assert.equal(registered.readInt32LE(92),188);
 const loader=await get(a['il-source-0x53f97f8.bin']);assert.equal(sha(loader),p.namedLoader.sha256);assert.equal(loader.toString('hex'),p.namedLoader.bytesHex);
 assert.equal(p.namedLoader.nativeTableId,126);assert.equal(p.namedLoader.copyBytes,184);
});

test('row50028 decodes its exact R0 string, independent immediate/exposing flags and empty conditions',async()=>{
 const all=await get(p.table.wholeStart),row=all.subarray(p.passive50028.rowOffset,p.passive50028.rowOffset+184);
 assert.equal(sha(row),p.passive50028.rowSha256);assert.equal(row.readInt32LE(0),50028);assert.equal(row.readInt32LE(4),0);
 assert.equal(row.readUInt32LE(40),1);assert.deepEqual(Array.from({length:7},(_,i)=>row.readInt32LE(44+i*4)),[0,1,0,0,0,0,0]);
 assert.equal(row[164],1);assert.equal(row[165],0);assert.equal(row[166],0);assert.equal(row.readUInt32LE(180),0);assert.ok(row.subarray(72,164).every(b=>b===0));
 const off=Number(row.readBigUInt64LE(32)>>40n)*4;assert.equal(off,327860);assert.equal(all.toString('utf8',off+8,all.indexOf(0,off+8)),p.passive50028.actionPath);
 assert.equal(Array.from({length:1657},(_,i)=>all.readInt32LE(152+i*184)).filter(id=>id===50028).length,1);
 assert.deepEqual(api.NATIVE_JUNGLE_PASSIVE50028,p.passive50028);
});

test('every retained receipt and paired guard is reproducible and the new source addendum is pinned',async()=>{
 for(const capture of Object.values(p.captures)){
  for(const r of Object.values(capture.artifacts)){const b=await get(r);assert.equal(b.length,r.length,r.url);assert.equal(sha(b),r.sha256,r.url);}
  const s=JSON.parse(await get(capture.summary));assert.equal(s.stableUsedBytes,true);assert.equal(s.usedMappingsEqual,true);assert.deepEqual(s.changedRanges,[]);assert.equal(s.frameRunning48,false);
  for(const r of s.receipts){const a=capture.artifacts[r.name+'.bin'];assert.equal(a.length,r.length);assert.equal(a.sha256,r.sha256);if(!r.name.endsWith('-end'))assert.equal(capture.artifacts[r.name+'-end.bin'].sha256,r.sha256);}
 }
 assert.equal(sha(rawProof),api.NATIVE_JUNGLE_PASSIVE_TABLE126_SOURCE.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(await get(d)),d.sha256);
});
