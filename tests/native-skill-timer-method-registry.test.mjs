import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(read('public/reference/native-combat/skill-timer-method-registry.json')),b=h=>Buffer.from(h,'hex'),r=name=>b(p.capture.receipts.find(r=>r.name===name).bytesHex),ptr=(name,o=0)=>r(name).readBigUInt64LE(o)&0x00ffffffffffffffn;
test('Method registry embeds exact new collector, guarded capture and source receipts',()=>{
 assert.equal(sha(read(p.generator.path)),p.generator.sha256);assert.equal(sha(read(p.collector.path)),p.collector.sha256);assert.equal(sha(b(p.capture.summaryBytesHex)),p.capture.summarySha256);
 const original=JSON.parse(b(p.capture.summaryBytesHex));for(const k of ['stableUsedBytes','pidEqual','usedMappingsEqual'])assert.equal(original[k],true);assert.equal(original.mapsEqual,false);assert.equal(original.pid,original.endPid);
 assert.equal(p.capture.receipts.length,118);for(const e of p.capture.receipts){const raw=b(e.bytesHex);assert.equal(sha(raw),e.sha256);assert.equal(sha(raw),e.receipt.sha256);assert.equal(raw.length,e.receipt.length);if(!e.name.endsWith('-end.bin'))assert.deepEqual(raw,r(e.name.replace(/\.bin$/,'-end.bin')));}
 for(const m of p.capture.maps){const raw=gunzipSync(Buffer.from(m.gzipBase64,'base64'));assert.equal(raw.length,m.length);assert.equal(sha(raw),m.sha256);}
 for(const c of [...p.code,p.resolverJump,p.metadata.header])assert.equal(sha(b(c.bytesHex)),c.sha256);
});
test('Exact1219 initializer array index joins captured MethodInfo and registered metadata method',()=>{
 const reg=p.registration,s=p.capture.summary,bias=BigInt(s.bias);assert.equal(reg.arrayStoreOffset,reg.arrayObjectHeader+reg.messageId*reg.arrayElementBytes);assert.equal(reg.messageId,1219);
 assert.equal(ptr('packet1219-slot.bin'),BigInt(s.slots.find(v=>v.name==='packet1219').pointer));for(const off of [0,8])assert.equal(ptr('packet1219-methodinfo.bin',off),bias+0x5da6c08n);
 const block=p.code.find(c=>c.rva==='0x5dabc28').instructions;assert.ok(block.includes('5dabc4c: ldr x2, [x8, #0xc08]'));assert.ok(block.includes('5dabc60: cmp w8, #0x4c3'));assert.ok(block.includes('5dabc68: str x19, [x23, #0x2630]'));
 const a=b(p.registeredMethodArray.bytesHex);assert.equal(sha(a),p.registeredMethodArray.sha256);assert.equal(sha(a),p.registeredMethodArray.receipt.sha256);
 for(const m of p.methods){const d=m.declaration,row=b(m.metadataMethod.bytesHex),type=b(m.metadataType.bytesHex);assert.equal(sha(row),m.metadataMethod.sha256);assert.equal(sha(type),m.metadataType.sha256);assert.equal(row.readUInt32LE(20),d.token);assert.equal(row.readUInt32LE(4),m.metadataTypeIndex);assert.equal(a.readBigUInt64LE(m.registeredArrayByteOffset),BigInt(d.runtime_address));for(const s of m.strings)assert.equal(sha(b(s.bytesHex)),s.sha256);assert.equal(m.strings[0].text,d.name);assert.equal(m.strings[1].text,d.type_name);}
 const m=p.methods.find(v=>v.declaration.method_index===209865);assert.equal(m.declaration.name,'OnSkillChangeLeftTimeChanged');assert.equal(m.declaration.rva,0x5da6c08);
});
test('Initialized callbacks and encoded Watch/Death references remain distinct; all GOTs observed',()=>{
 const s=p.capture.summary;for(const name of ['packet1219','fight54','skillButtonTimer']){const v=s.slots.find(v=>v.name===name);assert.equal(v.method0.retainedSourceEqual,true);assert.equal(v.method8.retainedSourceEqual,true);assert.equal(v.method0.rva,v.expectedMethodRva);}
 for(const[name,index,value]of[['watch54',224104,0x6006d6d1],['death54',223883,0x6006d517]]){const v=s.slots.find(v=>v.name===name);assert.equal(v.unresolvedMethodInfo,true);assert.equal(Number(ptr(name+'-slot.bin')),value);assert.equal(value>>>29,3);assert.equal((value>>>1)&0xfffffff,index);assert.equal(v.encodedUsage.methodIndex,index);assert.ok(p.methods.some(m=>m.declaration.method_index===index));}
 assert.equal(b(p.resolverJump.bytesHex)[2],0);assert.ok(p.code.find(c=>c.rva==='0xe6fe8dc').instructions.includes('e6fe8f4: b.eq #0xe6fe92c'));
 assert.equal(s.gots.length,21);for(const v of s.gots){assert.equal(v.target.retainedSourceEqual,true);assert.equal(ptr('got-'+v.slotRva+'.bin'),BigInt(s.bias)+BigInt(v.target.rva));}
 assert.equal(s.gots.find(v=>v.slotRva==='0xe979f80').target.rva,'0x4f49c48');assert.match(p.limits.join(' '),/does not read frame\/root/);
});
