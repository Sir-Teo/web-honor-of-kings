import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const json=await readFile('public/reference/native-camera/tutorial-state.json','utf8'),proof=JSON.parse(json),hash=s=>createHash('sha256').update(s).digest('hex');
const bundled=await build({entryPoints:['src/native-camera-follow-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_HERO_FOLLOW_SOURCE:source,NATIVE_HERO_FOLLOW_FIELDS:heroes,nativeHeroFollowTargetHeight:height}=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const bytes=name=>Buffer.from(proof.captures[name].bytesHex,'hex');
test('tutorial camera evidence retains receipt-checked non-atomic capture identity and source hashes',async()=>{
 assert.equal(hash(json),source.proofSha256);assert.equal(proof.context.pid,3236);assert.equal(proof.context.mode,'onboarding tutorial');assert.equal(proof.context.capturesAtomic,false);
 for(const c of Object.values(proof.captures)){assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);assert.equal(c.receipt.pid,3236);assert.equal(c.receipt.length,c.bytesHex.length/2);}
 for(const code of proof.sourceCode){assert.equal(code.bytesHex.length/2,code.length);assert.equal(hash(Buffer.from(code.bytesHex,'hex')),code.bytesSha256);assert.match(code.binarySha256,/^[a-f0-9]{64}$/);}
});
test('registered native getters decode actual lens fields and full viewport, with XR global null',()=>{
 const lens=bytes('native-camera-lens-fields');assert.equal(bytes('native-camera-field-of-view').readFloatLE(0),30);assert.equal(lens.readFloatLE(0x44),proof.lens.near);assert.equal(lens.readFloatLE(0x48),1000);assert.equal(lens.readFloatLE(0xd0),proof.lens.aspect);
 assert.deepEqual([0,4,8,12].map(i=>lens.readFloatLE(0xc+i)),[0,0,1,1]);assert.deepEqual(bytes('unity-camera-XR-global'),Buffer.alloc(8));assert.deepEqual(proof.lens.cachedRenderSize,[1278,718]);assert.ok(Math.abs(proof.lens.aspect-1278/718)<2e-8);
 const getter=proof.sourceCode.find(c=>c.name==='nativeCameraRectGetter');assert.ok(getter.assembly.includes('945fd8: add x8, x8, #0x42c'));
});
test('camera transform chain preserves observed pitch, follow lift and non-identical zoom/offset length',()=>{
 const rows=proof.transform.chainChildToRoot;assert.deepEqual(rows.map(r=>r.index),[1513,1512,1511,0]);
 for(const r of rows){assert.equal(bytes(`camera-transform-record-${r.index}`).toString('hex'),r.rawHex);assert.equal(bytes(`camera-transform-end-${r.index}`).toString('hex'),r.rawHex);assert.equal(bytes(`camera-transform-parent-${r.index}`).readInt32LE(),r.parent);}
 assert.ok(Math.abs(proof.transform.derivedPitchDegrees-42)<.00001);assert.equal(proof.controller.currentZoomAmount,18);assert.equal(proof.transform.pivotOffsetLength,Math.hypot(...rows[1].position));assert.notEqual(proof.transform.pivotOffsetLength,18);assert.equal(rows[2].position[1],proof.controller.targetHeight);assert.equal(proof.controller.targetOffsetHeight,0);
});
test('normal target writer links non-third-person CharInfo.iBulletHeight to targetHeight with float32 arithmetic',()=>{
 const writer=proof.targetHeightWriter;assert.equal(writer.watchInterface.name,'get_IsThirdPersonWatching');assert.equal(writer.watchInterface.slot,7);assert.equal(writer.targetInterface.name,'get_CharInfo');assert.equal(writer.targetInterface.slot,4);
 assert.equal(proof.registeredSchemas['CActorInfo-fields'].fields.find(f=>f.name==='iBulletHeight').offset,0xe8);assert.equal(bytes('locktarget-charinfo-height-window').readInt32LE(0x18),1200);
 const a=proof.sourceCode.find(c=>c.name==='normalTargetSetter').assembly;for(const row of ['48128a0: ldr s0, [x0, #0xe8]','48128ac: scvtf s0, s0','48128b4: fmul s0, s0, s1','48128b8: str s0, [x22, #0x20]'])assert.ok(a.includes(row));assert.equal(height(1200,false,0),proof.controller.targetHeight);
});
test('retained three hero XML values and guarded helper preserve height per hero and unchanged-setting branches',async()=>{
 for(const [hero,row]of Object.entries(heroes)){const xml=await readFile('public'+row.actorInfoXmlUrl,'utf8');assert.equal(hash(xml),row.xmlSha256);assert.match(xml,new RegExp(`<iBulletHeight>${row.iBulletHeight}</iBulletHeight>`));assert.equal(height(row.iBulletHeight,false,0),row.normalFollowTargetHeight);}
 assert.equal(heroes.angela.normalFollowTargetHeight,1);assert.equal(heroes.arthur.normalFollowTargetHeight,Math.fround(1.2));assert.equal(heroes['hou-yi'].normalFollowTargetHeight,Math.fround(1.2));
 assert.equal(height(1200,true,2.25),2.25);assert.equal(height(null,false,2.25),2.25);assert.throws(()=>height(1.5,false,0),/Signed32/);assert.throws(()=>height(2147483648,false,0),/Signed32/);assert.throws(()=>height(1200,false,NaN),/Finite previous/);
});
