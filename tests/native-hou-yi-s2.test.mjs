import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const props=e=>Object.fromEntries(e.properties.map(p=>[p.name,p.value]));
test('original source pins and fresh dispatch prove bonus physical term, not total attack',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_PROOF.sha256);
 for(const [name,s]of Object.entries(p.dependencies))assert.equal(sha(await readFile('public'+s.url)),s.sha256,name);
 for(const c of p.nativeCode)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.ok(Object.values(p.freshDispatchEvidence).filter(x=>x.endRereadIdentical!==undefined).every(x=>x.endRereadIdentical));
 for(const f of p.hostBonusTermFixtures){
  assert.equal(api.nativeHouYiS2OrdinaryAmount(1,f.preparedEffectivePhysicalAttack,f.preparedBaselinePhysicalAttack),240+f.nativeTerm);
 }
 assert.equal(api.nativeHouYiS2OrdinaryAmount(1,385,385),240,'base attack must not become bonus attack');
 assert.equal(api.nativeHouYiS2OrdinaryAmount(1,500,385),303);
 assert.equal(api.nativeHouYiS2OrdinaryAmount(6,500,385),543);
 assert.equal(api.nativeHouYiS2OrdinaryAmount(1,384,385),240,'signed product division truncates toward zero');
 assert.throws(()=>api.nativeHouYiS2OrdinaryAmount(0,0,0));assert.throws(()=>api.nativeHouYiS2OrdinaryAmount(1,1.5,0));
});
test('outer and inner damage are distinct same-amount admitted requests with authored delayed windows',()=>{
 const profile=api.NATIVE_HOU_YI_S2_PROFILE,child=p.programs.find(p=>p.key===profile.childProgram),root=p.programs.find(p=>p.key===profile.rootProgram);
 const spawn=root.tracks.find(t=>t.index===14);assert.equal(spawn.eventClass,'AGE::SpawnBulletTick');assert.equal(spawn.events[0].startMs,250);
 for(const [i,id]of [[4,169200],[10,169210]]){
  const t=child.tracks.find(t=>t.index===i);assert.equal(t.enabled,true);assert.equal(t.kind,0);assert.deepEqual(t.conditions,[]);
  assert.equal(t.events[0].startMs,500);assert.equal(t.events[0].durationMs,200);assert.equal(props(t.events[0]).TargetSkillCombine_1,id);
 }
 assert.equal(profile.queryIntervalMs,66);assert.equal(profile.perTargetIntervalMs,300);assert.equal('triggerIntervalMs'in profile,false);
 assert.equal(profile.nominalRootHitStartMs,750);assert.equal(profile.nominalRootHitEndMs,950);
 const a=p.rows.find(r=>r.id===169200).rawRow,b=p.rows.find(r=>r.id===169210).rawRow;
 assert.deepEqual(a.astSkillFuncInfo_bytes,b.astSkillFuncInfo_bytes);
 assert.equal(a.bGrowthType,0);assert.equal(b.bGrowthType,0);
 assert.equal(p.hero169SkillSlot2.bIsUsableZeroLevel,0);
 assert.equal(p.authoredTimeline.interpretation.includes('not a fixed observed'),true);
});
test('configured sectors, pre-impact reveal and controls preserve source boundaries',()=>{
 const child=p.programs.find(p=>p.key==='59820797ab9fa604');
 const outer=props(child.tracks[3].events[0]),inner=props(child.tracks[9].events[0]);
 assert.equal(outer.SectorRadius,3000);assert.equal(inner.SectorRadius,1500);assert.equal(outer.Degree,360);assert.equal(inner.Degree,360);
 for(const c of [outer,inner])assert.equal(c.Height,10000);
 assert.equal(p.configuredGeometry.intersectionNotYetAdmitted,true);assert.equal(p.controls.effectiveSlowPercentNotAdmitted,true);
 assert.equal(p.controls.rowDurationMs,2000);assert.equal(p.controls.ageProgramDeclaredMs,5000);
 const reveal=child.tracks[5];assert.equal(reveal.events[0].startMs,0);assert.equal(reveal.events[0].durationMs,700);assert.equal(props(reveal.events[0]).TargetSkillCombine_1,169220);
 assert.equal(api.NATIVE_HOU_YI_S2_PROFILE.control.effectiveSlowAdmitted,false);
});
