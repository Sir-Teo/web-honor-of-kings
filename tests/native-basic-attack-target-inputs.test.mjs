import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-basic-attack-target-profile.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=readFileSync('public'+m.NATIVE_BASIC_TARGET_SOURCE.url),proof=JSON.parse(bytes);
test('target inputs pin exact configured identities and original ActorInfo fields',()=>{
 assert.equal(sha(bytes),m.NATIVE_BASIC_TARGET_SOURCE.sha256);for(const d of Object.values(proof.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(Object.keys(proof.profiles.heroes).length,3);assert.equal(Object.keys(proof.profiles.minions).length,31);
 for(const[family,rows]of Object.entries(proof.profiles))for(const[key,row]of Object.entries(rows)){
  const raw=readFileSync('public'+row.actorInfo.url);assert.equal(sha(raw),row.actorInfo.sha256);const xml=raw.toString();
  const size=Number(xml.match(/<iCollisionSize(?:\s[^>]*)?>\s*<x>(-?\d+)<\/x>/)[1]),height=Number(xml.match(/<iBulletHeight>(-?\d+)<\/iBulletHeight>/)[1]);
  assert.deepEqual(m.NATIVE_BASIC_TARGET_INPUTS[family][key],{collisionSizeXRaw:size,bulletHeightRaw:height});
 }
 assert.equal(proof.browserPolicy.actualNativeCurrentFieldValuesObserved,false);assert.equal(proof.browserPolicy.targetActorRoot380Raw,0);
});
test('all20placed tower/crystal identities resolve to12exactcfgrecords withsourceparents andfull64ActorInfo keys',()=>{
 const structures=JSON.parse(readFileSync('public/reference/native-entities/structure-profile.json'));const placed=structures.profiles.filter(r=>r.kind==='tower'||r.kind==='base');assert.equal(placed.length,20);assert.equal(Object.keys(m.NATIVE_BASIC_TARGET_INPUTS.structures).length,12);assert.deepEqual(Object.keys(m.NATIVE_BASIC_TARGET_INPUTS.structures).map(Number).sort((a,b)=>a-b),[92,95,1690,1691,1693,1694,1696,1697,1698,1699,16100,16101]);
 const full64=path=>{const bytes=Buffer.from(path.toLowerCase().replaceAll('\\','/'));let a=0x5bd1e995,b=0xab9423a7;for(const v of bytes)a=(Math.imul(a,33)^v)>>>0;for(const v of Buffer.from(bytes).reverse())b=(Math.imul(b,33)^v)>>>0;const out=Buffer.alloc(8);out.writeUInt32LE(a);out.writeUInt32LE(b,4);return out.toString('hex');};
 const all=[];for(const[cfg,row]of Object.entries(proof.profiles.structures)){
  assert.equal(row.identity.family,'structure');assert.equal(row.identity.cfgId,Number(cfg));assert.equal(row.identity.difficulty,1);assert.equal(row.identity.nativeActorType,2);assert.equal(full64(row.identity.canonicalActorInfoPath),row.identity.actorInfoKey);assert.equal(row.identity.organSource.tableId,78);assert.equal(row.identity.organSource.actorInfoFieldOffset,16);assert.equal(row.identity.organSource.byteOffset,152+row.identity.organSource.row*280);assert.equal(row.actorInfo.rootType,'Assets.Scripts.GameLogic.CActorInfo');
  const expected=Number(cfg)===92||Number(cfg)===95?{collisionSizeXRaw:2400,bulletHeightRaw:400}:{collisionSizeXRaw:450,bulletHeightRaw:1140};assert.deepEqual(m.NATIVE_BASIC_TARGET_INPUTS.structures[cfg],expected);
  for(const p of row.placements){all.push(p.profileId);const actual=placed.find(a=>a.id===p.profileId);assert.ok(actual);assert.equal(actual.cfgId,Number(cfg));assert.equal(actual.camp,p.camp);assert.deepEqual(p.sourceActorConfig,{ActorType:2,ConfigID:Number(cfg),CmpType:p.camp});assert.equal(p.parentChain[0].transformPathId,p.transformPathId);assert.equal(p.parentChain[0].gameObjectPathId,p.gameObjectPathId);const detail=structures.sourceDetails.find(d=>d.profileId===p.profileId);assert.deepEqual(p.parentChain,detail.transformAncestry.map(c=>({transformPathId:c.transformPathId,gameObjectPathId:c.gameObjectPathId,name:c.name})));}
 }
 assert.equal(all.length,20);assert.equal(new Set(all).size,20);assert.deepEqual([...all].sort(),placed.map(r=>r.id).sort());assert.equal(proof.structureCoverage.jungleProxyMapped,false);assert.equal(m.NATIVE_BASIC_TARGET_INPUTS.jungle,undefined);assert.equal(m.NATIVE_BASIC_TARGET_INPUTS.structures['21'],undefined);assert.equal(m.NATIVE_BASIC_TARGET_INPUTS.structures['999999'],undefined);
});
test('native ActorInfo membertypes are positively bound separately fromcurrentbrowserfieldpolicy',()=>{
 const d=proof.dependencies.nativeMemberTypes,p=JSON.parse(readFileSync('public'+d.url));assert.deepEqual(p.members,[{field:'iCollisionSize',nativeFieldOffset:192,nativeValueTypeName:'VInt3'},{field:'iBulletHeight',nativeFieldOffset:216,nativeValueTypeName:'int32'}]);assert.ok(p.captures.some(c=>c.name==='iCollisionSize-typeinfo'));const start=p.captures.find(c=>c.name==='iCollisionSize-typeinfo');assert.equal(start.length,96);assert.ok(p.captures.some(c=>c.name.startsWith('end-')&&c.sha256===start.sha256&&c.length===start.length));assert.equal(proof.browserPolicy.actualNativeCurrentFieldValuesObserved,false);assert.equal(proof.browserPolicy.targetActorRoot380Raw,0);
});
