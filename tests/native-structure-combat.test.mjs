import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-entities/structure-combat.json','utf8'));
const fixtures={1690:[7500,510,180],1693:[7500,510,180],1691:[8500,510,180],1694:[8500,510,180],1696:[9000,630,18],1697:[9000,630,18],1698:[9000,630,18],1699:[9000,630,18],16100:[9000,630,18],16101:[9000,630,18],92:[9000,420,18],95:[9000,420,18]};
test('selected PVP16 structure rows retain distinct tier stats and raw protection inputs',()=>{
 assert.equal(proof.structures.length,20);
 for(const s of proof.structures){const v=s.rawValues;assert.deepEqual([v.iBaseHP,v.iBaseATT,v.dwDynamicPropertyCfg],fixtures[s.cfgId]);assert.equal(v.iBaseDEF,200);assert.equal(v.iBaseRES,200);assert.equal(v.iNoEnemyReduceHurtPercent,s.kind==='base'?9000:5555);assert.equal(v.iProtectReduceHurtPercent,s.kind==='base'?5000:0);assert.equal(s.difficulty,1);assert.equal(s.basicSkill.rawValues.iCoolDown,s.kind==='base'?1200:900);assert.equal(s.basicSkill.rawValues.iMaxAttackDistance,s.kind==='base'?10100:8900);}
});
test('every exact root program preserves its source child and cooldown trigger at time0',()=>{
 for(const s of proof.structures){const root=proof.programs.find(p=>p.sourceKey===s.basicSkill.programKey);assert.ok(root);assert.equal(root.durationMs,300);for(const cls of ['AGE::SpawnBulletTick','AGE::SkillCDTriggerTick']){const track=root.tracks.find(t=>t.eventClass===cls);assert.ok(track);assert.equal(track.events[0].startMs,0);}assert.ok(proof.links.some(l=>l.from===root.sourceKey&&l.kind==='SpawnActionField'));}
 assert.ok(proof.programs.some(p=>p.tracks.some(t=>t.conditions.length>0)),'conditional child tracks must not be flattened into unconditional damage');
});
test('source payload protection branch is retained with exact body digests and explicit semantic gaps',()=>{
 const body=proof.boundedCode.find(c=>c.label==='OrganControler conditional hurt payload mutation');assert.ok(body);assert.equal(body.rva,'0x3dd1fc8');assert.ok(body.instructions.some(i=>i.rva==='0x3dd20b4'&&i.operands==='w8, [x8, #0xd8]'));assert.ok(body.instructions.some(i=>i.rva==='0x3dd20bc'&&i.operands==='w8, [x19, #0x18c]'));assert.ok(proof.protectionPayloadSubset.limits.some(s=>s.includes('Counter callers')));assert.ok(proof.limits.some(s=>s.includes('not final wall-clock')));
});
test('table identity and all per-program SHA256 values match retained source bytes',async()=>{
 const root='/Users/teodev/Developer/hok-reference/volume-0/';
 for(const p of [proof.provenance.organTable,...proof.programs.map(p=>({key:p.sourceKey,sha256:p.sha256}))])assert.equal(createHash('sha256').update(await readFile(root+p.key+'.bin')).digest('hex'),p.sha256);
});

test('pure reduction stage matches original ARM64 boundary and signed32 fixtures',async()=>{
 const {build}=await import('esbuild');const result=await build({entryPoints:['src/native-structure-combat.ts'],bundle:true,write:false,format:'esm',platform:'node'});const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
 for(const f of proof.protectionFold.originalArm64Fixtures)assert.equal(api.nativeStructurePayloadReductionStage(f.amountInt32,f.reductionInt32),f.outputInt32);
 assert.equal(api.nativeStructurePayloadReductionStage(1000,10000),1000,'source bypass must not become a guessed100% clamp');assert.equal(api.nativeStructurePayloadReductionStage(1000,5555),444);assert.equal(api.nativeStructurePayloadReductionStage(1000,9000),100);
 assert.throws(()=>api.nativeStructurePayloadReductionStage(1.1,5555),RangeError);assert.equal(createHash('sha256').update(await readFile('public/reference/native-entities/structure-combat.json')).digest('hex'),api.nativeStructureCombatSource.proofSha256);
});

test('conditional source-base stage keeps time0 inputs and the native previous-row exact-threshold rule',async()=>{
 const {build}=await import('esbuild');const result=await build({entryPoints:['src/native-structure-combat.ts'],bundle:true,write:false,format:'esm',platform:'node'});const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
 assert.deepEqual(api.nativeStructureSourceBaseAtClock('1690',0),{hpBase:7500,attackBase:510,defenseBase:200,resistanceBase:200,selectedThresholdMs:30000});
 assert.equal(api.nativeStructureSourceBaseAtClock('1690',60000).attackBase,510);assert.equal(api.nativeStructureSourceBaseAtClock('1690',60001).attackBase,513);
 assert.equal(api.nativeStructureSourceBaseAtClock('92',60001).attackBase,423);assert.equal(api.nativeStructureSourceBaseAtClock('92',6000000).attackBase,483);assert.throws(()=>api.nativeStructureSourceBaseAtClock('92',-1),RangeError);
 assert.equal(api.nativeStructureCooldownStage('1690',900,0,66),900);assert.equal(api.nativeStructureCooldownStage('1690',900,0,33),957);assert.equal(api.nativeStructureCooldownStage('92',1200,0,66),1200);assert.equal(api.nativeStructureCooldownStage('92',1200,0,33),1287);
});

test('fresh table78 capture closes full equality and registered fields while preserving accessor semantics',async()=>{
 const c=proof.nativeTable78Capture;assert.equal(c.allUsedAnchorsStable,true);assert.equal(c.sourceStaticTable.id,78);assert.equal(c.sourceStaticTable.bytes,138856);assert.equal(c.sourceStaticTable.sha256,proof.provenance.organTable.sha256);assert.equal(c.registeredOffsets.fieldCount,66);assert.equal(c.registeredOffsets.fields.length,65);
 for(const f of c.registeredOffsets.fields)assert.equal(f.registeredOffset,f.rawOffset+8);
 assert.deepEqual(c.currentWrapper,{baseEqualsSourceStaticTable:true,overridePointer:'0x0',suppressBase:0,ordinaryUnchangedBaseEligible:true});assert.ok(c.dtAccessorCorrection.includes('record-count'));
 for(const r of c.reads)assert.equal(createHash('sha256').update(await readFile(r.privatePath)).digest('hex'),r.sha256);
});

test('original actor-type gate excludes ordinary organ level growth without assigning a guessed level',()=>{
 const d=proof.ordinaryFreshOrganDefaults;assert.deepEqual(d.originalArm64ActorGateFixtures,[{actorType:0,skipsHeroPropertyCreation:false},{actorType:1,skipsHeroPropertyCreation:true},{actorType:2,skipsHeroPropertyCreation:true},{actorType:3,skipsHeroPropertyCreation:true},{actorType:4,skipsHeroPropertyCreation:false},{actorType:5,skipsHeroPropertyCreation:true}]);assert.equal(d.attackSpeedRaw,0);
 const ctor=proof.boundedCode.find(c=>c.label==='normal ValueProperty constructor and reset');assert.ok(ctor.instructions.some(i=>i.rva==='0x2fcb538'&&i.mnemonic==='str'&&i.operands==='xzr, [x22, #0x78]!'));
 const base=proof.boundedCode.find(c=>c.label==='ordinary base getter default level');assert.ok(base.instructions.some(i=>i.rva==='0x2fcf1c4'&&i.operands==='w22, wzr'));
});

test('guided match context remains a bracketed historical observation rather than mode or component admission',async()=>{
 const c=proof.guided5v5ContextObservation;
 assert.equal(c.allUsedAnchorsStable,true);
 assert.equal(c.organContext.difficultyInt32,1);
 assert.equal(c.organContext.overrideGateByte,1);
 assert.equal(c.organContext.alternateOverrideIdInt32,0);
 assert.equal(c.nativeGetter60.rva,'0x370ed0c');
 assert.ok(c.limits.some(s=>s.includes('read-only raw-file alias')));
 assert.ok(c.limits.some(s=>s.includes('Victory')));
 assert.ok(c.limits.some(s=>s.includes('predates this match')));
 for(const r of c.reads)assert.equal(createHash('sha256').update(await readFile(r.privatePath)).digest('hex'),r.sha256);
});

test('fresh solo source context preserves nonzero override branch and guarded frame interface separately',async()=>{
 const c=proof.soloPracticeContextObservation;assert.equal(c.allUsedAnchorsStable,true);
 assert.equal(c.organContext.alternateOverrideIdInt32,7);assert.equal(c.organContext.difficultyInt32,1);
 assert.equal(c.coreDomainBoundary.entries.frameStep88.rva,'0x26c5b04');
 assert.ok(c.sourceBranch.includes('nonzero7 falls'));assert.ok(c.sourceBranch.includes('Zero takes a separate'));
 const branch=proof.boundedCode.find(c=>c.label==='organ base override selection');
 assert.ok(branch.instructions.some(i=>i.rva==='0x2a1d0f4'&&i.mnemonic==='cbz'&&i.operands==='w8, #0x2a1d160'));
 assert.ok(branch.instructions.some(i=>i.rva==='0x2a1d0f8'&&i.mnemonic==='mov'&&i.operands==='w8, wzr'));
 for(const r of c.reads)assert.equal(createHash('sha256').update(await readFile(r.privatePath)).digest('hex'),r.sha256);
});
