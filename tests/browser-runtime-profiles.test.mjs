import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,stat,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {compileSimulation} from '../scripts/simulation.mjs';
import {prepareRuntimeProfiles} from '../scripts/prepare-runtime-profiles.mjs';
const api=await compileSimulation("export*from'./native-equipment-runtime-profile';export*from'./native-equipment-profile';export*from'./native-monster-overhead-runtime-profile';export{resolveNativeMonsterOverhead}from'./native-monster-overhead';");
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const pick=(row,keys)=>Object.fromEntries(keys.map(key=>[key,row[key]]));

test('all117 runtime equipment rows preserve source prices, text, recipes, icon identity and every consumed raw field',async()=>{
  const full=api.nativeEquipmentProfile,rows=api.nativeEquipmentRuntimeProfile;
  assert.equal(rows.length,117);assert.deepEqual(rows.map(r=>r.id),full.map(r=>r.id));
  const fields=['id','name','buyPriceRaw','salePriceRaw','usageMaskRaw','prerequisiteIds','description','description2','additionalDescription','iconUrl'];
  const raw=['bType','bLevel','bShowID','wMaxOwnCount','bForbidInShop','dwPhyAttack','dwMagicAttack','dwHealthPoint','dwMagicPoint','dwPhyDefence','dwMagicDefence','dwCDReduce','dwMoveSpeed','dwAttackSpeed','dwCriticalHit','dwHealthSteal','dwMgcHemophagia'];
  for(let i=0;i<rows.length;i++){
    assert.deepEqual(pick(rows[i],fields),pick(full[i],fields));assert.deepEqual(rows[i].raw,pick(full[i].raw,raw));
    assert.deepEqual(Object.keys(rows[i]).sort(),[...fields,'raw'].sort());
  }
  assert.deepEqual(api.nativeEquipmentRuntimeCategories,api.nativeEquipmentCategories.map(c=>pick(c,['name','value'])));
  assert.equal(api.nativeEquipmentRuntimeSource.profileSha256,sha(await readFile('public/reference/native-equipment/profile.json')));
  assert.equal(api.nativeEquipmentRuntimeSource.iconManifestSha256,sha(await readFile('public/assets/native/equipment-icons/manifest.json')));
});
test('all53 HUD actor entries retain exact classification/height and explicit boss mode gates',async()=>{
  const proof=JSON.parse(await readFile('public/reference/native-hud-overhead/monster-policy.json','utf8'));
  assert.equal(api.NATIVE_MONSTER_OVERHEAD_ACTORS_SOURCE.sha256,sha(await readFile('public/reference/native-hud-overhead/monster-policy.json')));
  let count=0;
  for(const [namespace,full] of Object.entries(proof.actors)){
    const rows=api.NATIVE_MONSTER_OVERHEAD_ACTORS[namespace];assert.deepEqual(Object.keys(rows),Object.keys(full));
    for(const [key,row] of Object.entries(full)){
      count++;assert.deepEqual(rows[key],row.resolved?pick(row,['resolved','hudType','hudHeightWorld']):{resolved:false});
      if(!row.resolved){assert.equal(api.resolveNativeMonsterOverhead(key),undefined);continue;}
      assert.deepEqual(api.resolveNativeMonsterOverhead(key,{isMengJingZhouHuiMap:false,isSoulGrow:false}),{profile:String(row.hudType),hudHeightWorld:row.hudHeightWorld});
      assert.deepEqual(api.resolveNativeMonsterOverhead(key,{isMengJingZhouHuiMap:false,isSoulGrow:true}),{profile:row.hudType===4?'4:soulGrow':String(row.hudType),hudHeightWorld:row.hudHeightWorld});
      assert.deepEqual(api.resolveNativeMonsterOverhead(key,{isMengJingZhouHuiMap:true,isSoulGrow:false}),row.hudType===4?undefined:{profile:String(row.hudType),hudHeightWorld:row.hudHeightWorld});
      if(row.hudType===4)assert.equal(api.resolveNativeMonsterOverhead(key),undefined);
    }
  }
  assert.equal(count,53);
});
test('shipping JavaScript graph excludes full evidence profiles and retains the compact data',async()=>{
  const r=await build({entryPoints:['src/main.ts'],bundle:true,write:false,splitting:true,format:'esm',outdir:'/tmp/hok-graph-check',metafile:true,external:['*.css'],define:{'import.meta.env.BASE_URL':'"/"'}});
  const inputs=Object.keys(r.metafile.inputs);
  assert.ok(!inputs.some(name=>name.endsWith('native-minion-behavior/update-defaults.json')));
  for(const name of ['program','proc','amount','packets','bounce','chain-lifecycle','bounce-damage','bounce-event','chain-runtime','bounce-flight','visual','beam-presentation','impact'])assert.ok(!inputs.some(path=>path.endsWith(`native-equipment/sparkforged-${name}.json`)));
  for(const name of ['native-equipment-profile','native-monster-overhead-profile'])assert.ok(!inputs.includes(`src/${name}.ts`),name);
  for(const name of ['native-equipment-runtime-profile','native-monster-overhead-runtime-profile','native-minion-sight-runtime-profile','native-minion-line-runtime-profile','native-minion-update-runtime-profile','browser-sparkforged-profile','browser-sparkforged-chain-profile','native-sparkforged-visual-profile','native-sparkforged-beam-profile','native-sparkforged-impact-profile'])assert.ok(inputs.includes(`src/${name}.ts`),name);
});
test('preparation detects stale projections and reuses identical files without reload-triggering writes',async()=>{
  const outputRoot=await mkdtemp(join(tmpdir(),'hok-runtime-profiles-'));
  try{
    await mkdir(join(outputRoot,'src'));
    assert.equal((await prepareRuntimeProfiles({outputRoot})).written,18);
    const path=join(outputRoot,'src/native-equipment-runtime-profile.ts'),before=await stat(path);
    assert.equal((await prepareRuntimeProfiles({outputRoot})).written,0);assert.equal((await stat(path)).mtimeMs,before.mtimeMs);
    await prepareRuntimeProfiles({outputRoot,check:true});await writeFile(path,'stale');
    await assert.rejects(prepareRuntimeProfiles({outputRoot,check:true}),/Stale runtime projection/);
    assert.equal(await readFile(path,'utf8'),'stale');assert.equal((await prepareRuntimeProfiles({outputRoot})).written,1);
    for(const name of ['native-equipment-runtime-profile.ts','native-monster-overhead-runtime-profile.ts','native-minion-attack-profile.ts','native-minion-sight-runtime-profile.ts','native-minion-line-runtime-profile.ts','native-minion-update-runtime-profile.ts','native-hero-respawn-profile.ts','browser-arcane-boots-profile.ts','browser-resistance-boots-profile.ts','browser-fortitude-boots-profile.ts','browser-eternity-blade-profile.ts','browser-savant-wrath-profile.ts','browser-doomsday-profile.ts','browser-sparkforged-profile.ts','browser-sparkforged-chain-profile.ts','native-sparkforged-visual-profile.ts','native-sparkforged-beam-profile.ts','native-sparkforged-impact-profile.ts'])
      assert.equal(await readFile(join(outputRoot,'src',name),'utf8'),await readFile('src/'+name,'utf8'));
  }finally{await rm(outputRoot,{recursive:true,force:true});}
});
