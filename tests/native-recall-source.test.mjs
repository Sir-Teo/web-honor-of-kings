import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {optionalReferenceInputAvailable as existsSync} from './helpers/optional-reference-input.mjs';
import {createHash} from 'node:crypto';
import {isAbsolute,resolve} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const source=JSON.parse(readFileSync('public/reference/native-combat/recall-source.json'));
const interruptions=JSON.parse(readFileSync('public/reference/native-combat/recall-interruptions.json'));
const program=source.programs.find(p=>p.key==='ba7030b748943cce');
const props=e=>Object.fromEntries(e.properties.filter(p=>p.name).map(p=>[p.name,p.value]));
const ref='/Users/teodev/Developer/hok-reference';
// Public proofs contain self-contained byte receipts. External capture files are
// checked additionally when this checkout has the original extraction corpus.
function receipt(r){
 const path=isAbsolute(r.path)?r.path:resolve(r.path);
 if(!isAbsolute(r.path)||existsSync(path))assert.equal(sha(readFileSync(path)),r.sha256,r.path);
}
test('Recall source and interruption generators and available capture dependencies remain current',()=>{
 for(const p of [source,interruptions])receipt(p.generator);
 for(const r of [...source.dependencies,...source.schemaSources,source.classNameSource,interruptions.source])receipt(r);
 for(const p of source.programs){
  const bytes=Buffer.from(p.bytesHex,'hex');assert.equal(sha(bytes),p.sourceSha256);
  const original=`${ref}/volume-0/${p.key}.bin`;
  if(existsSync(original))assert.deepEqual(readFileSync(original),bytes);
  for(const t of p.tracks)for(const e of t.events)for(const field of e.properties){
   const raw=Buffer.from(field.rawHex,'hex');
   assert.equal(bytes.readUInt8(field.sourceByteOffset),field.propertyIndex);
   assert.equal(bytes.readUInt32LE(field.sourceByteOffset+1),raw.length);
   assert.deepEqual(bytes.subarray(field.sourceByteOffset+5,field.sourceByteOffset+5+raw.length),raw);
  }
 }
 for(const row of [...source.roots,...source.combines]){
  const r=row.source;assert.equal(r.byteOffset,152+r.rowIndex*r.stride);
  const path=`${ref}/volume-0/${r.tableKey}.bin`;
  if(existsSync(path)){
   const b=readFileSync(path);assert.equal(sha(b),r.tableSha256);
   const raw=b.subarray(r.byteOffset,r.byteOffset+r.stride);assert.equal(sha(raw),r.rowSha256);
   assert.equal(raw.readInt32LE(0),row.skillId??row.combineId);
  }
 }
});
test('Recall90005 binds the exact Back action and separates nominal action, teleport and control windows',()=>{
 assert.equal(source.roots.length,1);const root=source.roots[0];
 assert.equal(root.skillId,90005);assert.equal(root.rootProgramKey,program.key);
 assert.equal(root.row.strIdPrefab.text,'Prefab_Characters/Prefab_Hero/commonresource/Back');
 assert.equal(root.configuredCooldownMs,0);assert.equal(root.row.iCoolDown,0);
 assert.equal(program.declaredMs,9000);assert.equal(program.tracks.length,15);
 const move=program.tracks.find(t=>t.eventClass==='AGE::MoveCityDuration');
 assert.deepEqual(move.events.map(e=>[e.startMs,e.durationMs]),[[7000,200]]);
 assert.equal(move.events[0].properties[0].namedValueDecoded,false);
 const speed=program.tracks.find(t=>t.eventClass==='AGE::ModifyActionPlaySpeedDuration');
 assert.deepEqual(speed.conditions,[{id:1,value:true}]);
 assert.equal(speed.events[0].properties[0].namedValueDecoded,false);
});
test('Recall child509169 joins source row and zero-track AGE without inventing healing behavior',()=>{
 const spawn=program.tracks.find(t=>t.eventClass==='AGE::SimpleSpawnBuffDuration');
 assert.deepEqual(props(spawn.events[0]),{originatorId:0,targetId:0,buffIds:[509169]});
 assert.deepEqual([spawn.events[0].startMs,spawn.events[0].durationMs],[0,7200]);
 assert.equal(source.combines.length,1);const child=source.combines[0];
 assert.equal(child.combineId,509169);assert.equal(child.configuredDurationMs,0);assert.deepEqual(child.functions,[]);
 const p=source.programs.find(p=>p.key===child.programKey);
 assert.equal(p.key,'c8791d03baa1eb5a');assert.equal(p.declaredMs,10000);assert.deepEqual(p.tracks,[]);
});
test('Recall authored positive abort filters match exact schema offsets and host fixture inputs',()=>{
 const forbid=program.tracks.find(t=>t.eventClass==='AGE::ForbidAbilityDuration');
 assert.deepEqual([forbid.events[0].startMs,forbid.events[0].durationMs],[0,7100]);
 const authored=props(forbid.events[0]);
 assert.deepEqual(authored,{attackerId:0,forbidSkillAbort:true,abortFilterSkill0:true,abortFilterSkill1:true,abortFilterSkill2:true,abortFilterSkill3:true,abortFilterSkillEX3:true,abortFilterSkill5:true,abortFilterSkill7:true,abortFilterSkill9:true,abortFilterSkill11:true,abortFilterMove:true,abortFilterDamage:true,forbidContinueCommonAttack:true});
 const schema=source.usedSchemas.find(s=>s.eventClass==='AGE::ForbidAbilityDuration');
 const fields=Object.fromEntries(schema.properties.map(p=>[p.name,p.nativeFieldOffset]));
 const inputs=Object.entries(authored).filter(([name,value])=>value===true&&name!=='forbidContinueCommonAttack').map(([name])=>'0x'+fields[name].toString(16));
 assert.deepEqual(interruptions.entryFixture.trueTemplateOffsets,inputs);
 for(const p of forbid.events[0].properties){assert.equal(schema.properties[p.propertyIndex].name,p.name);if(p.nativeType==='bool')assert.equal(p.rawHex,'0001');}
 assert.equal(interruptions.entryFixture.cachedHandlesValid,true);assert.equal(interruptions.entryFixture.dynamicOverrides,false);
});
test('native abort bytes and all54 original query fixtures preserve positive exceptions and movement suppression',()=>{
 const expected=[1,1,1,1,1,0,1,0,1,1,0,1,0,0,1,1];
 assert.deepEqual(interruptions.entryFixture.outputReasonBytes,expected);
 assert.equal(interruptions.contract.filterMapping.Skill7,8);
 assert.equal(interruptions.contract.filterMapping.Move,14);assert.equal(interruptions.contract.filterMapping.Damage,15);
 assert.equal(interruptions.queryFixtures.length,54);
 const combinations=new Set();
 for(const f of interruptions.queryFixtures){
  combinations.add(`${f.reason}:${f.moveSuppressionByte}`);
  assert.equal(f.allowed,f.reason<16&&Boolean(expected[f.reason])&&(f.reason!==14||f.moveSuppressionByte===0));
 }
 assert.equal(combinations.size,54);
 for(const suppression of [0,1,255])for(let reason=0;reason<18;reason++)assert.ok(combinations.has(`${reason}:${suppression}`));
});
test('native interruption code receipts retain consumer bindings and unresolved recast/death boundaries',()=>{
 for(const c of interruptions.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.ok(c.instructions.length>0);}
 assert.equal(interruptions.pointerFixups['0x4a49ea0'],'0x22c3084');
 assert.equal(interruptions.pointerFixups['0x4ae9e98'],'0x2fac28c');
 assert.equal(interruptions.pointerFixups['0x4ae9d68'],'0x2faa734');
 assert.equal(interruptions.pointerFixups['0x4b35b88'],'0x3686a00');
 const hurt=interruptions.code.find(c=>c.rva==='0x3595004').instructions;
 assert.ok(hurt.some(s=>s==='3595088: cmp w8, #3'));
 assert.ok(hurt.some(s=>s==='35950b0: mov w1, #0xf'));
 assert.match(interruptions.limits.join(' '),/no same-Recall reinput rule inferred/);
 assert.match(interruptions.limits.join(' '),/death route is not joined/);
 assert.match(source.limits.join(' '),/No live cast or production Game behavior/);
});
test('Recall return proof authenticates original code and pointer joins without extending the worker fixture',()=>{
 const p=JSON.parse(readFileSync('public/reference/native-combat/recall-return.json'));
 receipt(p.generator);receipt(p.source);for(const d of p.dependencies)receipt(d);
 assert.deepEqual(p.pointerFixups,{
  '0x4a04ee0':'0x2e62ca0','0x4756a90':'0x2e62430','0x4adbc50':'0x2e6230c',
  '0x4adbc90':'0x2e6253c','0x4b4ff70':'0x38781b0','0x4b525d8':'0x389b900',
  '0x4b2a750':'0x358e244','0x4b2a760':'0x358e2b0',
 });
 assert.deepEqual(p.code.map(c=>[c.rva,c.length]),[
  ['0x2e62ca0',104],['0x2e6230c',292],['0x2e6243c',128],['0x2e624c8',72],
  ['0x2e6253c',1352],['0x38781b0',132],['0x389b900',416],
 ]);
 for(const c of p.code){
  const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);
  assert.equal(c.instructions.length,c.length/4);
  assert.equal(c.instructions[0].split(':')[0],Number(c.rva).toString(16));
 }
 assert.deepEqual(p.fixture.stubbed,['logger','target handle lookup','return worker (call observed only)','inherited duration Enter']);
 assert.deepEqual(p.fixture.returnWorkerCalls,[{cachedActor:'0x203000',cachedGeneration:17,activeByte:1,contextArgument:'0x202000'}]);
 assert.match(p.contract.timeline,/position commit belongs to Enter/);
 assert.match(p.limits.join(' '),/not worker destination execution/);
 assert.match(p.limits.join(' '),/No binding of native spawn\/destination coordinates to the browser spawn/);
});
