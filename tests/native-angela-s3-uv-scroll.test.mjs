import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s3-uv-scroll.json'),p=JSON.parse(bytes);
const built=await build({entryPoints:['src/native-angela-s3-uv-scroll.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
test('unique structural match retains direct missing-script and live-instance gaps',()=>{
 assert.equal(api.NATIVE_ANGELA_S3_UV_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 assert.deepEqual(p.structuralMatch.orderedMatchTypeIndices,[12519]);assert.ok(p.structuralMatch.scannedTypeCount>49000);
 assert.deepEqual(p.structuralMatch.inheritance.map(x=>[x.namespace,x.name]),[['','NcUvAnimation'],['','NcEffectAniBehaviour'],['','NcEffectBehaviour'],['UnityEngine','MonoBehaviour']]);
 assert.equal(p.source.missingMonoScriptIdentity,'d4365a58860092e5:-4742906455831237235');assert.equal(p.source.missingMonoScriptFileRetained,false);
 assert.equal(p.structuralMatch.directAssetTypeIdentityProved,false);assert.equal(p.structuralMatch.liveInstanceIdentityProved,false);
 const f=p.structuralMatch.registeredFields;assert.equal(f.find(x=>x.name==='m_fScrollSpeedX').offset,0x5c);assert.equal(f.find(x=>x.name==='m_fOffsetX').offset,0x6c);assert.equal(f.find(x=>x.name==='m_bRepeat').offset,0x76);
 assert.deepEqual(p.structuralMatch.inheritance[0].fields.slice(1,11).map(x=>x.typeIndex),[...Array(6).fill(88615),...Array(4).fill(39353)]);
});
test('source code joins fmodf and exact MainTex field, preserving initialization qualifications',async()=>{
 assert.equal(p.code.repeatImport.symbol,'fmodf');assert.equal(p.code.textureProperty.fieldName,'_MainTex');assert.equal(p.code.textureProperty.staticOffset,'0x3e4');
 for(const r of p.code.ranges){const b=await readFile(r.capturePath);assert.equal(b.length,r.length);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256);assert.equal(r.sourceEqualsCaptured,true);}
 assert.equal(p.conditionalScalarBranch.lifecycleComplete,false);assert.ok(p.conditionalScalarBranch.initialization.includes('does not assign current offset'));
 assert.deepEqual(api.NATIVE_ANGELA_S3_UV_SOURCE.authoredOffset,[.2220458984375,0]);
});
test('conditional scalar helper preserves signed fmodf and float32 operation boundaries',()=>{
 const step=api.stepNativeAngelaS3UvOffset;
 assert.deepEqual(step([.2220458984375,0],.25),[.4720458984375,0]);
 assert.deepEqual(step([.9,-.4],.25),[Math.fround(Math.fround(Math.fround(.9)+Math.fround(.25))%1),Math.fround(-.4)]);
 assert.equal(step([-.75,0],.25)[0],-.5,'negative remainder is not wrapped positive');
 assert.equal(step([-.5,-0],-.5)[0],-0,'signed fmodf zero retained');
 assert.deepEqual(step([.2220458984375,0],0),[.2220458984375,0],'zero native delta preserves initial source offsets');
 assert.throws(()=>step([0,NaN],0),/finite/);assert.throws(()=>step([0,0],Infinity),/finite/);assert.throws(()=>step([0,0],Number.MAX_VALUE),/float32/);
});
