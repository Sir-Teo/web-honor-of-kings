import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const p=JSON.parse(read('public/reference/native-equipment/sparkforged-beam-presentation.json'));
const s=p.service;
const bytes=hex=>Buffer.from(hex,'hex');
const untag=value=>value&0x00ffffffffffffffn;
const captured=name=>s.currentBindingCapture.captures.find(c=>c.name===name);
const commands=control=>control.calls.filter(c=>c.endpoint.startsWith('command journal'));

test('beam presentation retains its visual dependency and qualified source authority',()=>{
  assert.equal(p.schemaVersion,1);assert.equal(p.sourceVersion,'12.1.1.6');
  assert.equal(sha(read(p.dependency.path)),p.dependency.sha256);
  assert.equal(s.nativeImage.sourceSha256,'faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea');
  assert.equal(s.nativeImage.derivedSha256,'6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40');
  assert.equal(s.managedImage.sha256,'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86');
  assert.deepEqual(p.fixtureContract,{
    targetHelperCalls:0,freshPassiveMetadata:true,originalRecipientAndCommandBodies:true,
    originalNativeGeometry:true,activeCommandJournalAcceptance:false,
    actualNativeBeamRender:false,actualLiveCameraSelection:false,
  });
});

test('typed descriptor registry index2082 registration joins the concrete recipient to commands452 and453',()=>{
  const r=s.typedRegistration;
  assert.deepEqual([r.typeIndex,r.stride,r.flag,r.identityLiteral],[2082,24,0,'MoveBeamDuration_filter']);
  assert.equal(r.registryIndex,2082);assert.equal(r.descriptorAttributeKey,57);
  assert.deepEqual([s.joins.registryIndex,s.joins.descriptorAttributeKey],[2082,57]);
  const descriptor=r.retainedDescriptor,rawDescriptor=bytes(descriptor.bytesHex);
  assert.equal(rawDescriptor.length,0x168);
  assert.equal(descriptor.pageSha256,'141a037b68989fb74f1de87c49c022a9594cdff8c180abbef85a2c5993532c0c');
  assert.equal(descriptor.receipt.sha256,descriptor.pageSha256);
  assert.equal(descriptor.receipt.length,65536);assert.equal(descriptor.receipt.pid,3236);
  assert.equal(BigInt(descriptor.receipt.address)+BigInt(descriptor.sliceOffset),BigInt(descriptor.address));
  assert.equal(rawDescriptor.readUInt32LE(0x18),0x97a84c8a);
  assert.equal(rawDescriptor.readUInt32LE(0x1c),2082);
  assert.equal(descriptor.registryIndexOffset,'0x1c');assert.equal(descriptor.registryIndex,2082);
  assert.notEqual(r.registryIndex,r.descriptorAttributeKey);
  assert.equal(bytes(r.entryBytesHex).length,24);assert.equal(bytes(r.entryBytesHex)[16],0);
  assert.equal(r.descriptorEndpoint,'2AFCAF4 via4AB59A0');
  assert.equal(r.factoryEndpoint,'3910388 via4B59D30');
  assert.deepEqual([s.joins.registration,s.joins.registryWriter,s.joins.factoryFinalVtable,s.joins.virtual48],
    ['0x3910b0c','0x3cdc2fc','0x48fe518','0x3910b00→0x39104a0']);
  assert.deepEqual([s.joins.eventType,s.joins.enterCommand,s.joins.leaveCommand],[2082,452,453]);
  const rel=new Map(s.relocations.map(r=>[r.slot,r.target]));
  for(const [slot,target] of [['0x4b59d30','0x3910388'],['0x4baaf68','0x3cdc2fc'],
    ['0x4b59d78','0x39104a0'],['0x4bc0e80','0x3ed2ed8'],['0x4bc0e88','0x3ed2fdc']])assert.equal(rel.get(slot),target);
});

test('whole recipient preserves authored offsets while patching separate actor positions',()=>{
  const raw=bytes(s.producer.full256BytesHex);
  assert.equal(raw.length,256);
  assert.deepEqual(s.producer.selectedSource.track.events.map(e=>[e.startMs,e.durationMs]),[[0,500]]);
  assert.deepEqual([s.joins.property6.nativeInfoOffset,s.joins.property6.wrapperOffset,s.joins.property6.managedName],['0x64','0x8c','bindPosOffset']);
  assert.deepEqual([s.joins.property7.nativeInfoOffset,s.joins.property7.wrapperOffset,s.joins.property7.managedName],['0x70','0x98','bindDestOffet']);
  assert.deepEqual(s.joins.selectedProperty14,{nativeInfoOffset:'0xe9',managedGetter:'0x4eba4bc',managedName:'bHideWhenTargetInvisible'});
  assert.deepEqual([raw[0xe8],raw[0xe9],raw[0xed]],[0,1,0]);
  const entry=commands(s.controls[0]);assert.equal(entry.length,1);
  assert.deepEqual([entry[0].command,entry[0].size],[452,256]);
  const info=bytes(entry[0].payloadHex);
  for(const offset of [0x64,0x70]){
    assert.deepEqual([raw.readInt32LE(offset),raw.readInt32LE(offset+4),raw.readInt32LE(offset+8)],[0,1500,0]);
    assert.deepEqual(info.subarray(offset,offset+12),raw.subarray(offset,offset+12));
  }
  assert.deepEqual([0,4,8].map(o=>info.readInt32LE(0x84+o)),[111,222,333]);
  assert.deepEqual([0,4,8].map(o=>info.readInt32LE(0x90+o)),[444,555,666]);
  assert.deepEqual([s.joins.sourcePosition.nativeInfoOffset,s.joins.targetPosition.nativeInfoOffset],['0x84','0x90']);
});

test('missing target, queue suppression and mode3 retain distinct native admission results',()=>{
  assert.equal(s.controls.length,6);
  assert.deepEqual(s.controls.map(c=>[c.mode,c.targetValid,c.queueSuppressed]),[
    [2,true,false],[1,true,false],[2,false,false],[2,true,true],[1,true,true],[3,true,false],
  ]);
  assert.equal(s.controls[1].queueHex,'c50100007b000000');
  assert.deepEqual(commands(s.controls[1]),[{endpoint:'command journal scalar',family:452,sequence:123}]);
  for(const c of s.controls.slice(2))assert.deepEqual(commands(c),[]);
  assert.equal(s.controls[0].calls.filter(c=>c.endpoint==='native graphics queue commit').length,1);
  assert.equal(s.controls[1].calls.filter(c=>c.endpoint==='native graphics queue commit').length,1);
});

test('retained original code windows authenticate registration, command bodies and managed dispatch',()=>{
  assert.equal(s.code.length,13);assert.equal(s.managedCode.length,12);
  for(const c of [...s.code,...s.managedCode]){
    assert.equal(bytes(c.bytesHex).length,c.length,c.name);
    assert.equal(sha(bytes(c.bytesHex)),c.sha256,c.name);
    assert.ok(c.assembly.length>0,c.name);
  }
  const expected={
    '0x39104a0':'80bd449b40000f4ccabcb984bf0b20f580eadca8a3f475ab6da12e6b71e91c9a',
    '0x3910b0c':'1827d85416fdb509f258678e9af3a53d9d55e1fbfe09e6e17737cce3ef89550b',
    '0x3ed2ed8':'f24d6dcb8a97ad777be7739adbba8bea0fb01ddcc1cf47785009c117ffe2ea76',
    '0x3ed2fdc':'0e2b7672247fca5b4b03172930e113b6ad1ee02a0b256ed4b583af7317cbf813',
    '0x5cff36c':'422eba15b2a240b5ab2c73c1046f60012bd6a55bd1d50813e80bd487a1775f75',
  };
  for(const [rva,hash] of Object.entries(expected))assert.equal([...s.code,...s.managedCode].find(c=>c.rva===rva)?.sha256,hash);
  const dispatch=s.managedCode.find(c=>c.rva==='0x5cff36c').assembly.join('\n');
  assert.match(dispatch,/cmp w8, #0x1c4/);assert.match(dispatch,/str x19, \[x23, #0xe38\]/);
  assert.match(dispatch,/cmp w8, #0x1c5/);assert.match(dispatch,/str x19, \[x23, #0xe40\]/);
});

test('fresh cells and MethodInfo headers bind the two SGW callbacks through fresh ASLR',()=>{
  const b=s.currentBindingCapture,c=b.collection.value,base=BigInt(b.il2cppBase);
  assert.equal(c.result,'bound');assert.equal(c.pid,b.pid);assert.equal(c.versionName,'12.1.1.6');
  assert.equal(c.readonly,true);assert.equal(c.noSnapshotSave,true);assert.equal(c.uiInput,false);
  assert.equal(c.targetHelperCalls,0);assert.equal(c.emulatorExited,true);
  assert.equal(b.captures.length,14);
  for(const capture of b.captures){
    const raw=bytes(capture.bytesHex),r=capture.receipt;
    assert.equal(raw.length,r.length);assert.equal(sha(raw),r.sha256);
    assert.equal(r.pid,b.pid);assert.equal(r.serial,c.serial);assert.equal(r.package,c.package);
    assert.ok(c.startedUtc<=r.timeUtc&&r.timeUtc<=c.finishedUtc);
    assert.equal(capture.endMapsCover,true);
  }
  assert.equal(captured('cells-03').bytesHex,captured('cells-end').bytesHex);
  for(const [i,name,rva,token,index] of [[0,'MoveBeamDurationEnter','0x5d39a9c',100668138,208939],[1,'MoveBeamDurationLeave','0x5d39bac',100668139,208940]]){
    const method=b.methods[i],header=captured(`method-${i}-header`),raw=bytes(header.bytesHex);
    const cells=bytes(captured('cells-end').bytesHex);
    assert.equal(BigInt(captured('cells-end').receipt.address),base+0xf253c00n);
    assert.equal(untag(cells.readBigUInt64LE(i*8)),BigInt(header.receipt.address));
    assert.equal(untag(raw.readBigUInt64LE(0))-base,BigInt(rva));
    assert.equal(untag(raw.readBigUInt64LE(0x18)),BigInt(captured(`method-${i}-name`).receipt.address));
    assert.equal(raw.readUInt32LE(0x48),token);
    assert.equal(bytes(captured(`method-${i}-name`).bytesHex).toString().split('\0')[0],name);
    assert.equal(header.bytesHex,captured(`method-${i}-header-end`).bytesHex);
    assert.deepEqual([method.name,method.methodRva,method.token,method.headerRepeatedEqual],[name,rva,token,true]);
    assert.deepEqual([method.sourceMapRow.type_name,method.sourceMapRow.method_index,method.sourceMapRow.token],['SGWCore',index,token]);
    assert.equal(Number((BigInt(method.encodedUsage)&0x1fffffffn)>>1n),index);
  }
});

test('fresh code identity is limited to the three retained 64-byte prefixes',()=>{
  const b=s.currentBindingCapture,base=BigInt(b.il2cppBase);
  const prefixes=b.captures.filter(c=>c.name.startsWith('code-'));
  assert.deepEqual(prefixes.map(c=>c.name),['code-5d39a9c','code-5d39bac','code-5cff36c']);
  for(const prefix of prefixes){
    const rva='0x'+prefix.name.slice(5),source=s.managedCode.find(c=>c.rva===rva);
    assert.equal(prefix.receipt.length,64);assert.equal(BigInt(prefix.receipt.address),base+BigInt(rva));
    const sourcePrefixHashes={
      '0x5d39a9c':'652e28bf75b2b12f3c635d8a983030bf1de6e1ae3e6a1884122e17a8d6428db2',
      '0x5d39bac':'d796a773c368bc4ff4159c7590011395f70a475ba36b389c50646db8396c4af7',
      '0x5cff36c':'d31f31e49eb056df0d46a3e035b49dae12f072bf524a1ee06297397775155ce1',
    };
    assert.equal(sha(bytes(prefix.bytesHex)),sourcePrefixHashes[rva]);
    if(source)assert.deepEqual(bytes(prefix.bytesHex),bytes(source.bytesHex).subarray(0,64));
    else assert.equal(rva,'0x5d39bac'); // Only the selected Leave prefix is retained inline.
  }
  assert.match(b.limits.join(' '),/notfullcurrentmodule\/functionidentity/);
  assert.match(b.limits.join(' '),/Names\/codeprefixes single reads/);
  assert.match(p.limits.join(' '),/not an atomic\/full-image observation/);
});

test('source evidence keeps supplied service endpoints and active rendering outside the proof',()=>{
  assert.match(s.endpoints.genericAgeHeader,/record-only/);
  assert.match(s.endpoints.genericAgeHeader,/no role IDs\/header acceptance claimed/);
  assert.match(s.endpoints.metadataRefresh,/endpoint/);
  assert.match(s.endpoints.actorPosition,/Synthetic/);
  assert.match(s.endpoints.queue,/allocator, journal enqueue and commit are endpoints/);
  assert.match(s.endpoints.queue,/active command consumption\/GPU acceptance absent/);
  assert.match(s.currentBindingCapture.limits.join(' '),/No active journal dispatch/);
  assert.match(s.limits.join(' '),/actual scheduling, cancellation\/death\/visibility\/current LOD/);
  assert.match(p.limits.join(' '),/impact particles, material flashes and audio remain outside/);
});
