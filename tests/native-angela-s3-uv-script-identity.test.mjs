import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';
const p=JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-uv-script-identity.json','utf8'));
test('S3 script reference is virtual context, not ordinary absent hashed file',()=>{
 assert.equal(p.component.classId,114);assert.equal(p.component.typeId,3);assert.equal(p.component.scriptTypeIndex,0);assert.equal(p.component.scriptId,'b21f733056b4e86ed75f89870cf21257');
 assert.equal(p.virtualExternal.path,'unity_buildin_payload/resourcesvolumecontext.asset');assert.equal(p.virtualExternal.guidHex,'00000000000000000001000000000000');assert.equal(p.virtualExternal.fileId,1);
 assert.equal(p.virtualExternal.scriptTypesEntry.localIdentifierInFile,p.component.scriptPPtr.m_PathID);assert.equal(p.component.scriptPPtr.m_PathID,'-4742906455831237235');assert.equal(p.virtualExternal.engineVirtualContextRoutingProved,false);
});
test('same APK retained MonoScript is unique by pathID AND full properties hash with assembly identity',()=>{
 const s=p.retainedScript;assert.equal(s.catalogMonoScriptCount,5419);assert.equal(s.catalogSamePathIdMatches,1);assert.equal(s.samePropertiesHashMatches.length,1);assert.equal(s.samePropertiesHashUnique,true);
 assert.deepEqual(s.identity,{fileKey:'852a4b0a375f5cbc',pathId:'-4742906455831237235',className:'NcUvAnimation',namespace:'',assemblyName:'Scripts.Plugins.dll'});
 const h=Buffer.from(Array.from({length:16},(_,i)=>s.data.m_PropertiesHash[`bytes[${i}]`])).toString('hex');assert.equal(h,p.component.oldTypeHash);assert.equal(h,'997888da25f51c48c3bc3f0980c151fa');assert.notEqual(h,p.component.scriptId);
 assert.equal(p.metadataClass.name,s.data.m_ClassName);assert.equal(p.metadataClass.namespace,s.data.m_Namespace);assert.equal(p.metadataClass.owningImages[0].name,s.data.m_AssemblyName);assert.equal(p.metadataClass.typeDefinitionIndex,12519);
 assert.equal(p.admission.retainedSourceScriptAssociationProved,true);assert.equal(p.admission.nativeVirtualContextRemapProved,false);assert.equal(p.admission.actualLiveEffectComponentProved,false);assert.equal(p.admission.crossVersionSubstitution,false);
 assert.equal(p.passiveLiveObligation.liveComponentPointer,null);assert.equal(p.passiveLiveObligation.knownRequiredNativeWrapperFieldOffset,null);
});
