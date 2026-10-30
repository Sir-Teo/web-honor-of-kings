import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const raw=await readFile('public/reference/native-hud-overhead/monster-sprite-template-current.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const records=Object.fromEntries(p.capture.receipts.map(r=>[r.name,r])),bytes=name=>Buffer.from(records[name].bytesHex,'hex'),pointer=(b,o=0)=>'0x'+(b.readBigUInt64LE(o)&0x00ffffffffffffffn).toString(16);

test('typed current Sprite3D existing static array positively matches the prepared six-index geometry template',async()=>{
 assert.equal(p.template.classInfo.name,'Sprite3D');assert.equal(p.template.classInfo.namespace,'');
 assert.equal(p.template.arrayClass.name,'Int32[]');assert.equal(p.template.arrayClass.namespace,'System');
 assert.equal(p.template.arrayClassMatchesCtorTypeInfo,true);assert.equal(p.template.arrayLength,6);
 assert.equal(pointer(bytes('Sprite3D-class-cellF1B2DF8')),p.template.classInfo.pointer);
 assert.equal(pointer(bytes('Sprite3D-static-fieldsB8')),p.template.staticFields);
 assert.equal(pointer(bytes('Sprite3D-static-template-array38')),p.template.array);
 assert.equal(pointer(bytes('Sprite3D-template-array-header')),p.template.arrayClass.pointer);
 assert.equal(pointer(bytes('Sprite3D-cctor-array-TypeInfoED59DA8')),p.template.arrayClass.pointer);
 assert.equal(bytes('Sprite3D-template-array-header').readUInt32LE(16),6);
 const data=bytes('Sprite3D-template-array-int-data');assert.deepEqual(Array.from({length:6},(_,i)=>data.readInt32LE(i*4)),[0,1,2,3,2,1]);
 const geometry=JSON.parse(await readFile(p.dependency.path));assert.deepEqual(p.template.values,geometry.triangleTemplate.values);
 assert.equal(p.admission.preparedGeometryTemplateMatchesCurrent,true);
});

test('current template addendum binds paired receipts and exact original code without replacing geometry proof',async()=>{
 assert.equal(sha(raw),'b6cc0c1f61bb4a86de5c268576c04d781581240b957aca7f5fd4eebca5b4443e');
 assert.equal(sha(await readFile(p.dependency.path)),p.dependency.sha256);assert.equal(p.dependency.sha256,'13f21c3538b81eaa7d2e7d1770cc8ff65e45136832830b5d3a993998a34456cd');
 assert.equal(p.capture.receipts.length,39);
 for(const r of p.capture.receipts){const b=Buffer.from(r.bytesHex,'hex');assert.equal(b.length,r.length);assert.equal(sha(b),r.sha256);assert.equal(r.endReceipt.sha256,r.sha256);assert.equal(r.endReceipt.address,r.address);assert.equal(r.endReceipt.length,r.length);}
 assert.equal(p.capture.stableUsedBytes,true);assert.equal(p.capture.usedMappingsEqual,true);assert.equal(p.capture.frameRunning,false);assert.equal(p.capture.frame,273465);
 const geometry=JSON.parse(await readFile(p.dependency.path));
 for(const r of p.capture.receipts.filter(r=>r.name.startsWith('Sprite3D-IL-source-0x50'))){
  const addr=Number.parseInt(r.name.split('source-')[1],16),source=geometry.source.find(s=>Number.parseInt(s.rva,16)<=addr&&addr+r.length<=Number.parseInt(s.rva,16)+s.length);
  assert.ok(source);const offset=addr-Number.parseInt(source.rva,16);assert.deepEqual(Buffer.from(r.bytesHex,'hex'),Buffer.from(source.bytesHex,'hex').subarray(offset,offset+r.length));
 }
 for(const m of p.capture.ptLoad.moduleReceipts){const start=Number.parseInt(m.segment.vaddr,16),rva=Number.parseInt(m.rva,16);assert.ok(start<=rva&&rva+m.length<=start+m.segment.memsz);}
});

test('metadata identity and current observation remain separate from historical initializer and active monster rendering',()=>{
 assert.equal(p.metadata.typeDefinitionIndex,30311);assert.equal(p.metadata.typeName,'Sprite3D');
 assert.equal(p.metadata.fieldIndex,249290);assert.equal(p.metadata.fieldName,'s_quadVertexIndices');
 assert.equal(p.metadata.fieldToken,'0x04003616');assert.equal(Buffer.from(p.metadata.fieldRecordHex,'hex').readUInt32LE(8),0x04003616);
 assert.equal(Buffer.from(p.metadata.methodRecordHex,'hex').readUInt32LE(4),30311);
 assert.equal(p.admission.targetCalls,0);assert.equal(p.admission.targetWrites,0);
 assert.equal(p.admission.historicalInitializerExecutionObserved,false);assert.equal(p.admission.originalFieldInitializerBlobRecovered,false);
 assert.equal(p.admission.actualMonsterHudRenderedObserved,false);assert.equal(p.admission.activeHudModeSelected,false);
});
