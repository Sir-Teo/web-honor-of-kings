import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({entryPoints:['src/native-actor-collision-config-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const read=url=>readFileSync('public'+url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read(m.NATIVE_ACTOR_COLLISION_CONFIG_SOURCE.url));
const profiles=m.NATIVE_ACTOR_COLLISION_CONFIG_PROFILES;
test('configured profile pins proof and all original identity/consumer dependencies',()=>{
 assert.equal(sha(read(m.NATIVE_ACTOR_COLLISION_CONFIG_SOURCE.url)),m.NATIVE_ACTOR_COLLISION_CONFIG_SOURCE.sha256);
 for(const d of Object.values(proof.dependencies))assert.equal(sha(read(d.url)),d.sha256);
 assert.equal(proof.nativeBridge.selectedActorInfoToInstalledShapeClosed,false);
 assert.equal(m.NATIVE_ACTOR_COLLISION_CONFIG_SOURCE.effectiveCurrentNativeShapeAdmitted,false);
 assert.equal(proof.browserPolicy.explicitChoice,true);
});
test('all 3 hero and31 cfg:difficulty XML records match exact exported fields',()=>{
 assert.equal(Object.keys(profiles.heroes).length,3);assert.equal(Object.keys(profiles.minions).length,31);
 for(const family of ['heroes','minions'])for(const [key,p]of Object.entries(profiles[family])){
  const f=proof.profiles[family][key];const bytes=read(f.actorInfo.url);assert.equal(sha(bytes),p.actorInfoSha256);
  const xml=bytes.toString('utf8');const val=tag=>Number(xml.match(new RegExp(`<${tag}>(-?\\d+)</${tag}>`))[1]);
  const vec=tag=>{const part=xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))[1];return ['x','y','z'].map(a=>Number(part.match(new RegExp(`<${a}>(-?\\d+)</${a}>`))[1]));};
  assert.equal(val('collisionType'),p.typeRaw);assert.equal(p.typeRaw,2);
  assert.deepEqual(vec('iCollisionCenter'),p.centerRaw);assert.deepEqual(vec('iCollisionSize'),p.sizeRaw);
  assert.equal(p.browserRadiusRaw,p.sizeRaw[0]);assert.equal(f.explicitRadiusFieldRaw,null);
  assert.equal(f.browserChoice.effectiveCurrentNativeShapeAdmitted,false);
 }
});
test('reachable lane identities join cfg and difficulty without shared-model fallback',()=>{
 const wave=JSON.parse(read(proof.dependencies.wave.url)).units;
 const nonhero=JSON.parse(read(proof.dependencies.nonhero.url)).units;
 assert.deepEqual(Object.keys(profiles.minions).sort(),Object.keys(wave).sort());
 for(const [key,p]of Object.entries(profiles.minions)){
  assert.equal(key,`${p.identity.cfgId}:${p.identity.difficulty}`);
  assert.equal(p.identity.actorInfoKey,wave[key].actorInfoKey);
  assert.equal(proof.profiles.minions[key].actorInfo.sha256,nonhero[key].overhead.xmlSha256);
 }
 assert.equal(profiles.minions['166000'],undefined);
 assert.equal(profiles.minions['166000:999'],undefined);
 assert.equal(profiles.heroes['999'],undefined);
});
test('configured radius choice retains asymmetric source size and separate tutorial status',()=>{
 assert.equal(profiles.heroes['142'].browserRadiusRaw,400);
 assert.equal(profiles.heroes['166'].browserRadiusRaw,400);
 assert.equal(profiles.heroes['169'].browserRadiusRaw,500);
 assert.deepEqual(profiles.heroes['142'].centerRaw,[0,0,0]);
 assert.deepEqual(profiles.heroes['169'].centerRaw,[0,200,0]);
 assert.ok(Object.values(profiles.minions).some(p=>p.sizeRaw[0]===400&&p.sizeRaw[1]===600));
 assert.ok(Object.values(profiles.minions).some(p=>p.sizeRaw[0]===500&&p.sizeRaw[1]===400));
 assert.equal(proof.browserPolicy.effectiveCurrentNativeShapeAdmitted,false);
});
