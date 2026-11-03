import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=hex=>Buffer.from(hex,'hex');
const p=JSON.parse(read('public/reference/native-equipment/sparkforged-impact.json'));
const s=p.placement;

test('impact placement retains source revision and portable proof dependencies',()=>{
  assert.equal(p.sourceVersion,'12.1.1.6');assert.equal(s.schemaVersion,1);
  assert.equal(s.targetCalls,0);
  assert.equal(s.nativeImage.sourceSha256,'faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea');
  assert.equal(s.nativeImage.derivedSha256,'6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40');
  assert.equal(s.managedImage.sha256,'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86');
  assert.equal(s.selectedSource.sha256,sha(read('public/reference/native-equipment/sparkforged-visual.json')));
  assert.equal(s.dependencies.length,4);
  for(const d of s.dependencies)assert.equal(sha(read(d.path)),d.sha256,d.path);
  for(const key of ['originalTickDefaultHeightAdjustment','emptyContextConstructorAndClone'])assert.equal(p.fixtureContract[key],true);
  for(const key of ['nativeTargetOperations','actualNativeParticle','activeLod','actualNativeCamera','jointRendererAgeOrActorAttachment','actualGpuDraw'])assert.equal(p.fixtureContract[key],false);
});

test('81-property Tick schema authenticates twelve selected members and authored role1 offsets',()=>{
  const schema=s.typedSchema,track=s.selectedSource.track;
  assert.deepEqual([schema.className,schema.templateClass,schema.propertyCount],['AGE::TriggerParticleTick','AGETemplate::TriggerParticleTick',81]);
  assert.deepEqual([track.eventClass,track.typeHash,track.enabled],['AGE::TriggerParticleTick','0x66a7cf0d',true]);
  assert.deepEqual(track.events.map(e=>[e.startMs,e.durationMs]),[[0,0]]);
  assert.deepEqual(schema.fields.map(f=>[f.propertyIndex,f.name,f.nativeFieldOffset]),[
    [0,'targetId',0xdc],[1,'objectSpaceId',0xe0],[6,'resourceName',0x48],
    [12,'bindPosOffset',0xb8],[13,'bindRotOffset',0x68],[15,'scaling',0xc4],
    [52,'bAdjustPosOffsetY',0x177],[53,'bUseActorBulletHeightOffset',0x178],
    [61,'rootScale',0xd0],[62,'bRootScaleByNum',0x17d],[73,'bResetBornScale',0x17f],[77,'bIgnoreActorExtraScale',0x183],
  ]);
  for(const f of schema.fields){
    assert.equal(f.ownerDescriptorPointer,'0x7373db1990');
    assert.match(f.memberPointer,/^0x[0-9a-f]+$/);assert.match(f.nativeValueTypeDescriptorPointer,/^0x[0-9a-f]+$/);
  }
  const props=track.events[0].properties;
  assert.deepEqual(props.map(f=>[f.index,f.value]),[[0,1],[1,1],[6,'prefab_skill_effects/tongyong_effects/tongyong_hurt/zhuangbei_shandian_02'],[12,[0,1,0]]]);
  for(const f of props)assert.equal(f.nativeFieldOffset,schema.fields.find(m=>m.propertyIndex===f.index).nativeFieldOffset);
  assert.deepEqual(s.joins.bindPosOffset,{templateOffset:'0xb8',infoOffset:'0x90',wrapperOffset:'0x1e0'});
  assert.deepEqual(s.joins.bindRotOffset,{templateOffset:'0x68',infoOffset:'0x9c',wrapperOffset:'0x1ec'});
  assert.equal(s.joins.rootScale.effectiveValueAdmitted,false);
});

test('Tick constructor retains identity quaternion and flags without admitting effective zero rootScale',()=>{
  const c=s.constructor,raw=bytes(c.bytesHex);
  assert.deepEqual(c.bindRotation,[0,0,0,1]);assert.deepEqual(c.scaling,[1,1,1]);
  assert.deepEqual(c.rootScaleLiteralModel,[0,0,0]);
  assert.deepEqual(c.bools,{bAdjustPosOffsetY:true,bUseActorBulletHeightOffset:false,bRootScaleByNum:false,bResetBornScale:false,bIgnoreActorExtraScale:false});
  for(const f of s.typedSchema.fields.filter(f=>f.nativeValueTypeName==='bool'))assert.equal(raw[f.nativeFieldOffset],Number(c.bools[f.name]));
  assert.match(c.qualification,/Effective Tick rootScale is not admitted/);
  assert.match(s.limits.join(' '),/No final emitted\/effective Tick root scale or source actor root scale claimed/);
});

test('historical initialized constants and display-unit pointer chain retain receipt hashes',()=>{
  assert.equal(s.initializedDefaultCaptures.length,4);assert.equal(s.unitCaptures.length,2);
  for(const c of [...s.initializedDefaultCaptures,...s.unitCaptures]){
    const raw=bytes(c.bytesHex);
    assert.equal(sha(raw),c.sha256);assert.equal(c.receipt.sha256,c.sha256);
    assert.equal(raw.length,c.receipt.length);assert.equal(c.receipt.pid,3236);
    assert.match(c.receipt.limits.join(' '),/specific to this process lifetime/);
  }
  const [q,slot,holder,value]=s.initializedDefaultCaptures;
  assert.deepEqual([0,4,8,12].map(o=>bytes(q.bytesHex).readFloatLE(o)),[0,0,0,1]);
  assert.equal(bytes(slot.bytesHex).readBigUInt64LE(),BigInt(holder.receipt.address));
  assert.equal(bytes(holder.bytesHex).readBigUInt64LE(),BigInt(value.receipt.address));
  assert.equal(value.bytesHex,'00000000000000000000000000000000');
  const [unitSlot,unitValue]=s.unitCaptures;
  assert.equal(bytes(unitSlot.bytesHex).readBigUInt64LE(),BigInt(unitValue.receipt.address));
  assert.equal(bytes(unitValue.bytesHex).readFloatLE(),Math.fround(.001));
  assert.equal(BigInt(unitSlot.receipt.address)-BigInt(s.nativeImage.loadBias),0x4bf8168n);
});

test('actual selected role1 binds both target and object-space while role0 is a separate control',()=>{
  assert.equal(s.roleControls.length,2);
  for(const [i,c] of s.roleControls.entries()){
    assert.deepEqual([c.targetId,c.objectSpaceId,c.info68TargetVirtualID,c.info6cObjectSpaceVirtualID],[1,1-i,101,i?201:101]);
    assert.deepEqual(c.calls,[{kind:'object',index:1},{kind:'actor',index:1},{kind:'object',index:1-i},{kind:'actor',index:1-i}]);
  }
  assert.equal(s.joins.targetId.objectGetter,'0x4ad0400→0x2d27310');
  assert.equal(s.joins.targetId.virtualIdGetter,'0x4ae9590→0x2fa2dc8');
  assert.equal(s.joins.targetId.infoOffset,'0x68');assert.equal(s.joins.objectSpaceId.infoOffset,'0x6c');
});

test('SkillUseContext descriptor factory offset160 and empty F0 constructor/clone remain distinct from current map state',()=>{
  const b=s.contextFactoryBinding,raw=bytes(b.descriptorBytesHex);
  assert.equal(b.className,'SGSkill::SkillUseContext');assert.equal(raw.length,0x168);
  assert.equal(b.pageSha256,'7d6ae41f26b2e73438696dc1da2131067b76994fab0b29f3b79b31c107525b93');
  assert.equal(b.receipt.sha256,b.pageSha256);assert.equal(b.receipt.length,65536);
  assert.equal(BigInt(b.receipt.address)+BigInt(b.sliceOffset),BigInt(b.descriptorAddress));
  assert.equal(raw.readUInt32LE(0x18),0xc0069666);
  assert.equal(raw.readBigUInt64LE(0x160)-BigInt(s.nativeImage.loadBias),BigInt(b.factoryRva));
  assert.deepEqual([b.factoryRva,b.poolFactoryRva,b.placementRva,b.constructorRva,b.mapOffset,b.cloneSourceRva,b.cloneMapCallRva],
    ['0x39c1d6c','0x39c1cb4','0x3a6ca48','0x2f8e6c0','0xf0','0x2f8f288','0x2f8f410']);
  const header=bytes(s.emptyContextClone.constructorMapHeaderHex);
  assert.equal(header.length,32);assert.equal(header.readBigUInt64LE(0),0n);assert.equal(header.readBigUInt64LE(8),0n);
  assert.equal(header.readBigUInt64LE(16),0x6000000000000000n);
  assert.equal(header.readUInt32LE(24),0);assert.equal(header.readUInt32LE(28),0);assert.equal(s.emptyContextClone.cloneCount,0);
  assert.match(s.emptyContextClone.qualification,/Fresh\/empty-parent case, not a current map observation/);
});

test('default adjustment map miss retains authored Y and map hit replaces Y in display units',()=>{
  assert.equal(s.adjustmentControls.length,4);
  assert.deepEqual(s.adjustmentControls.map(c=>c.contextMapRows),[[],[[99,500]],[[42,1200]],[[42,-250]]]);
  assert.deepEqual(s.adjustmentControls.map(c=>c.outputBindPosOffset),[[0,1,0],[0,1,0],[0,Math.fround(1200*Math.fround(.001)),0],[0,-.25,0]]);
  for(const c of s.adjustmentControls){assert.equal(c.targetKey42,true);assert.match(c.branch,/overwritesY only on hit/);}
  assert.match(s.limits[0],/Do not substitute CharInfo.iBulletHeight/);
});

test('four managed pose controls execute current TransformPoint and record local setter endpoints',()=>{
  assert.equal(s.poseControls.length,4);
  assert.deepEqual(s.poseControls.map(c=>c.calculatedWorldPosition),[[10,21,30],[10,23,30],[7,20,30],[10,21.200000762939453,30]]);
  assert.deepEqual(s.poseControls[3].offset,s.adjustmentControls[2].outputBindPosOffset);
  for(const c of s.poseControls){
    const m=c.targetMatrixColumnMajor,o=c.offset;
    const expected=[0,1,2].map(i=>Math.fround(Math.fround(Math.fround(Math.fround(m[i]*o[0])+Math.fround(m[i+4]*o[1]))+Math.fround(m[i+8]*o[2]))+m[i+12]));
    assert.deepEqual(c.calculatedWorldPosition,expected,c.label);
    assert.deepEqual(c.calculatedWorldRotation,c.targetWorldRotation.map(Math.fround));
    assert.deepEqual(c.callbackWrites,[{kind:'localPosition',value:c.calculatedWorldPosition},{kind:'localRotation',value:c.calculatedWorldRotation}]);
  }
  assert.match(s.endpoints.pose,/getters/);assert.match(s.endpoints.pose,/Binding-name-empty\/target-root selection admitted separately/);
  assert.match(s.endpoints.callback,/hierarchy composition, staging\/target parenting and incoming pool history are not executed/);
  assert.match(s.limits[4],/localRotation before reparent\(true\); identity incoming parent is required/);
  assert.match(s.endpoints.browser,/scale1, fixed LOD and browser scheduler are explicit integration admissions/);
});

test('original code, literals and relocation routes authenticate the bounded execution only',()=>{
  assert.equal(s.nativeCode.length,22);assert.equal(s.managedCode.length,10);assert.equal(s.sourceLiterals.length,5);
  for(const c of [...s.nativeCode,...s.managedCode]){
    assert.equal(bytes(c.bytesHex).length,c.length,c.name);assert.equal(sha(bytes(c.bytesHex)),c.sha256,c.name);
  }
  for(const c of s.sourceLiterals){assert.equal(bytes(c.bytesHex).length,16);assert.equal(sha(bytes(c.bytesHex)),c.sha256);}
  const code=new Map([...s.nativeCode,...s.managedCode].map(c=>[c.rva,c.sha256]));
  for(const [rva,hash] of [
    ['0x2c3bc3c','e3a4709876708459c5b953737d3dbc6a2b72547907dfa514d608d9912967d40e'],
    ['0x2f8e6c0','1d0886a0fd84ac4457ba446fe04ff79c224fd6bab05859cd08baba44b18903e7'],
    ['0xbeb48e8','7e766639c1cd5a3f97d843c5f9bdf8fa5b231ccaac4df1f3c5bfe3331754af1a'],
    ['0xc329db4','aac53c6b037e3f41fbd8870bd2fbb44d69a05a0d6532f4a101fa768991ddacea'],
  ])assert.equal(code.get(rva),hash);
  const rel=new Map(s.relocations.native.map(r=>[r.slot,r.target]));
  assert.equal(rel.get('0x4ac53c8'),'0x2c359fc');assert.equal(rel.get('0x49fcac0'),'0x2f8e6c0');assert.equal(rel.get('0x49b03b0'),'0x4bf8168');
  assert.match(s.endpoints.nativeContext,/Typed map producer\/current contents not observed/);
  assert.match(s.endpoints.template,/Neutral string-parameter constructors exclude custom-number scaling/);
  assert.match(s.limits[5],/root localScale by Info.rootScale/);
});
