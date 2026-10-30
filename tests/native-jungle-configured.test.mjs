import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const b=await build({stdin:{contents:"export*from'./src/native-jungle-configured';export*from'./src/native-jungle-configured-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:jungle-configured\n').toString('base64'));
const read=url=>readFileSync('public'+url),sha=b=>createHash('sha256').update(b).digest('hex');const p=JSON.parse(read(m.NATIVE_JUNGLE_CONFIGURED_SOURCE.url));
const statGuards={actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true};
const shapeGuards={chosenConfiguredSizeXSphereAndUnchangedShape:true,actualCurrentPhysicalPoseInCommonFrameZero:true};
test('jungle rows retain exact dependencies, raw byte identities and registered numeric fields',()=>{
 assert.equal(sha(read(m.NATIVE_JUNGLE_CONFIGURED_SOURCE.url)),m.NATIVE_JUNGLE_CONFIGURED_SOURCE.sha256);for(const d of Object.values(p.dependencies))assert.equal(sha(read(d.url)),d.sha256);
 assert.equal(Object.keys(p.profiles).length,26);
 for(const[key,r]of Object.entries(p.profiles)){
  const row=read(r.sourceRowUrl);assert.equal(row.length,624);assert.equal(sha(row),r.sourceRowSha256);assert.equal(row.readInt32LE(0),r.cfgId);assert.equal(row.readInt32LE(4),r.difficulty);assert.equal(key,`${r.cfgId}:${r.difficulty}`);
  for(const [name,value]of Object.entries(r.raw)){const o=p.monsterTable.fieldOffsets[name];assert.equal(name.startsWith('b')?row.readUInt8(o):name.startsWith('w')?row.readUInt16LE(o):name.startsWith('dw')?row.readUInt32LE(o):row.readInt32LE(o),value,`${key}/${name}`);}
 }
});
test('all25 resolved configured shapes reread source XML; the literal suffix identity stays unresolved',()=>{
 let count=0;for(const[key,r]of Object.entries(p.profiles)){
  const shape=r.configuredShape;if(!shape){assert.equal(key,'16410:1');continue;}count++;const xml=read(shape.actorInfoUrl);assert.equal(sha(xml),shape.actorInfoSha256);
  const str=xml.toString(),vector=tag=>{const s=str.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))[1];return ['x','y','z'].map(a=>Number(s.match(new RegExp(`<${a}>(-?\\d+)</${a}>`))[1]));};
  assert.deepEqual(vector('iCollisionCenter'),shape.centerRaw);assert.deepEqual(vector('iCollisionSize'),shape.sizeRaw);assert.equal(shape.browserRadiusRaw,shape.sizeRaw[0]);assert.equal(shape.effectiveCurrentNativeShapeAdmitted,false);
 }assert.equal(count,25);assert.equal(m.nativeJungleConfiguredSpherePrepared('16410:1',{x:0,y:0,z:0},shapeGuards),undefined);
});
test('difficulty0 consumes the supplied actual context and cannot silently select difficulty1',()=>{
 assert.equal(m.nativeJungleConfiguredActor(266010,0,1).raw.iBaseHP,6000);assert.equal(m.nativeJungleConfiguredActor(266010,0,5),undefined);
 assert.equal(m.nativeJungleConfiguredActor(266010,1,5).raw.iBaseHP,6000);assert.equal(m.nativeJungleConfiguredActor(999,1,1),undefined);
});
test('jungle dynamic getter selects the native predecessor at threshold equality and advances strictly after it',()=>{
 const rows=m.NATIVE_JUNGLE_CONFIGURED_GROWTH['17'],source=m.NATIVE_JUNGLE_CONFIGURED_ACTORS['266010:1'].raw;
 const first=m.nativeJungleConfiguredStatsPrepared('266010:1',0,statGuards),equality=m.nativeJungleConfiguredStatsPrepared('266010:1',rows[1].dwVarPara1,statGuards),after=m.nativeJungleConfiguredStatsPrepared('266010:1',rows[1].dwVarPara1+1,statGuards);
 assert.equal(first.maxHp,6300);assert.equal(first.sourceRowIndex,rows[0].sourceRowIndex);assert.equal(equality.sourceRowIndex,rows[0].sourceRowIndex);assert.equal(after.sourceRowIndex,rows[1].sourceRowIndex);assert.equal(after.maxHp,Math.trunc(source.iBaseHP*rows[1].iHP/10000));
 const late=m.nativeJungleConfiguredStatsPrepared('266010:1',2147483647,statGuards);assert.equal(late.maxHp,15000);assert.equal(late.attack,285);
});
test('each of the six actual jungle dynamic groups remains independent with its own terminal row',()=>{
 assert.deepEqual(Object.keys(m.NATIVE_JUNGLE_CONFIGURED_GROWTH).sort(),['17','171','23','66','70','79'].sort());let count=0;
 for(const[id,rows]of Object.entries(m.NATIVE_JUNGLE_CONFIGURED_GROWTH)){
  count+=rows.length;const key=Object.keys(m.NATIVE_JUNGLE_CONFIGURED_ACTORS).find(k=>m.NATIVE_JUNGLE_CONFIGURED_ACTORS[k].raw.dwDynamicPropertyCfg===Number(id));
  for(const r of rows){const v=m.nativeJungleConfiguredStatsPrepared(key,r.dwVarPara1+1,statGuards);assert.equal(v.sourceRowIndex,r.sourceRowIndex);}
 }assert.equal(count,212);
});
test('configured target sphere preserves physical elevation, asymmetric size.x and signed32 center addition',()=>{
 assert.deepEqual(m.nativeJungleConfiguredSpherePrepared('266010:1',{x:-24000,y:1200,z:500},shapeGuards).sphereCenterRaw,{x:-24000,y:1400,z:500});
 assert.equal(m.nativeJungleConfiguredSpherePrepared('1641:1',{x:0,y:0,z:0},shapeGuards).effectiveSphereRadiusRaw,600);
 assert.equal(m.nativeJungleConfiguredSpherePrepared('266010:1',{x:0,y:2147483647,z:0},shapeGuards).sphereCenterRaw.y,-2147483449);
 assert.throws(()=>m.nativeJungleConfiguredSpherePrepared('266010:1',{x:0,y:.5,z:0},shapeGuards),/signed32/);
 assert.throws(()=>m.nativeJungleConfiguredStatsPrepared('266010:1',1,{...statGuards,actualDynamicManagerClockMilliseconds:false}),/Actual ordinary/);
});
test('all212 original dynamic rows are retained and match every exported coefficient byte',()=>{
 const carrier=JSON.parse(read('/reference/native-jungle-config/dynamic-selected-source.json'));assert.equal(carrier.dependency.sha256,m.NATIVE_JUNGLE_CONFIGURED_SOURCE.sha256);
 const bytes=read(carrier.dump.url);assert.equal(sha(bytes),carrier.dump.sha256);assert.equal(bytes.length,212*76);assert.equal(carrier.entries.length,212);
 for(const entry of carrier.entries){
  const row=bytes.subarray(entry.selectedByteOffset,entry.selectedByteOffset+76);assert.equal(sha(row),entry.sha256);
  const original=p.dynamicTable.rows[entry.dynamicId].find(r=>r.sourceRowIndex===entry.sourceRowIndex);assert.equal(original.sourceRowSha256,entry.sha256);
  for(const name of ['dwID','dwVarPara1','dwVarPara2'])assert.equal(row.readUInt32LE(p.dynamicTable.fieldOffsets[name]),original[name]);
  for(const name of ['iHP','iAD','iAP','iDef','iRes','iMoveSpeed','iAtkSpdAdd','iSoulExp'])assert.equal(row.readInt32LE(p.dynamicTable.fieldOffsets[name]),original[name]);
  assert.equal(row.readUInt8(p.dynamicTable.fieldOffsets.bManualSet),0);assert.equal(row.readUInt8(p.dynamicTable.fieldOffsets.bVarType),1);
 }
});
test('all25 projectile target-height fields reread their exact ActorInfo without using HUD height',()=>{
 const target=JSON.parse(read('/reference/native-jungle-config/target-inputs.json'));assert.equal(target.dependencies.identities.sha256,m.NATIVE_JUNGLE_CONFIGURED_SOURCE.sha256);assert.equal(Object.keys(target.profiles).length,25);
 for(const d of Object.values(target.dependencies))assert.equal(sha(read(d.url)),d.sha256);
 for(const [key,row]of Object.entries(target.profiles)){const xml=read(row.actorInfo.url);assert.equal(sha(xml),row.actorInfo.sha256);assert.equal(Number(xml.toString().match(/<iBulletHeight>(-?\d+)<\/iBulletHeight>/)[1]),row.bulletHeightRaw);assert.equal(row.collisionSizeXRaw,p.profiles[key].configuredShape.sizeRaw[0]);}
 assert.equal(target.profiles['16410:1'],undefined);
});
test('configured body scale and normal HUD height retain source float32 and the missing-config default',()=>{
 const render=JSON.parse(read('/reference/native-jungle-config/render-inputs.json'));for(const d of Object.values(render.dependencies))assert.equal(sha(read(d.url)),d.sha256);assert.equal(Object.keys(render.profiles).length,25);
 for(const [key,r]of Object.entries(render.profiles)){const xml=read(r.actorInfo.url);assert.equal(sha(xml),r.actorInfo.sha256);const str=xml.toString(),section=str.match(/<TransConfigs[^>]*>([\s\S]*?)<\/TransConfigs>/)?.[1]??'',items=[...section.matchAll(/<Item[^>]*>([\s\S]*?)<\/Item>/g)];assert.equal(r.battleScaleNativeFloat32,items.length>1?Math.fround(Number(items[1][1].match(/<Scale>([^<]+)<\/Scale>/)[1])):1,key);assert.equal(r.hudHeightRaw,Number(str.match(/<hudHeight>([^<]+)<\/hudHeight>/)[1]));assert.equal(r.hudHeightWorld,Math.fround(Math.fround(r.hudHeightRaw)*Math.fround(.001)));assert.deepEqual(r.battleOffset,{x:0,y:0,z:0});}
 assert.equal(render.profiles['266010:1'].battleScaleNativeFloat32,Math.fround(1.1));assert.equal(render.profiles['1660221:1'].battleScaleNativeFloat32,Math.fround(.8));assert.equal(render.profiles['166027:1'].missingConfigFallbackOne,true);assert.equal(render.profiles['166027:1'].battleScaleNativeFloat32,1);
});
