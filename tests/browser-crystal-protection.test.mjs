import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,BrowserStructureProtection,BROWSER_CRYSTAL_PROTECTION_PROFILE:P,NATIVE_BASE_PROFILES,sourceToSimulation,nativeOrganProtectionFlatBlockNoScaling:flat,NATIVE_STRUCTURE_FLAT_BLOCK_SOURCE:S}=await compileSimulation(
 "export{Game}from'./game';export*from'./browser-structure-protection';export{NATIVE_BASE_PROFILES}from'./native-structure-profile';export{sourceToSimulation}from'./native-layout';export*from'./native-organ-protection';");
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(hero='arthur'){
 const g=new Game(hero),p=g.player,t=g.units.find(u=>u.kind==='base'&&u.team==='red'),profile=NATIVE_BASE_PROFILES.find(r=>r.id===t.nativeStructureId);
 g.units=[p,t];const point=meters=>sourceToSimulation({x:profile.position.x+meters,z:profile.position.z});p.pos=point(1.5);p.nativeElevation=t.nativeElevation;
 g.updatePlayer=g.updateBot=g.updateStructure=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 const tick=count=>{for(let i=0;i<count;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}};
 const minion=()=>g.createUnit('minion','blue',point(1),{nativeUnitKey:'166000:1',nativeElevation:t.nativeElevation,hp:2000,maxHp:2000});
 const hit=(amount=100,slot=0,source=p)=>{const hp=t.hp;g.applyDamageAmount(source,t,amount,slot);return hp-t.hp;};
 return{g,p,t,point,tick,minion,hit,view:()=>g.renderState().structureProtection.structures.find(r=>r.id===t.id)};
}
test('crystal rows bind source flat30, early5000, no-minion9000 and10100 scan radius',async()=>{
 const raw=await readFile('public'+P.source.proofUrl);assert.equal(hash(raw),P.source.proofSha256);
 const rows=JSON.parse(raw).structures.filter(r=>r.kind==='base');assert.equal(rows.length,2);
 for(const row of rows){const r=row.rawValues;assert.ok(NATIVE_BASE_PROFILES.some(p=>p.id===row.placementId));
  assert.deepEqual(P.row,{blockAc:r.iBlockHeroAtkDamage,timeB0:r.iBlockHeroAtkDamageMSec,blockB4:r.iNoEnemyBlockHeroAtkDamage,timeB8:r.iNoEnemyBlockHeroAtkDamageMSec,reduceBc:r.iProtectReduceHurtPercent,reduceC0:r.iProtectNoEnemyReduceHurtPercent,noEnemyReduceD8:r.iNoEnemyReduceHurtPercent,reduceMaxDc:r.iReduceHurtPercentMax});
  assert.equal(row.basicSkill.rawValues.iMaxAttackDistance,10100);
  assert.equal(r.iNoEnemyAddPhyDef,0);assert.equal(r.iNoEnemyAddMgcDef,0);assert.equal(r.iBlockHeroAtkDamageOutofRange,0);
 }
 const b=new BrowserStructureProtection();b.register(42,NATIVE_BASE_PROFILES[0].id);
 const owner={id:42,kind:'base',team:'blue',dead:false,position:{x:0,y:0,z:0}},m={id:1,kind:'minion',team:'red',nativeUnitKey:'166000:1',dead:false,position:{x:0,y:10100,z:0}};
 b.advance(2,[owner,m]);assert.equal(b.inspect().structures[0].counter,1);
 m.position.y++;b.advance(7,[owner,m]);assert.equal(b.inspect().structures[0].counter,0);
});
test('flat-block helper matches complete original ARM64 fixtures including signed32 wrap; source joins remain explicit',async()=>{
 const raw=await readFile('public'+S.url),proof=JSON.parse(raw);assert.equal(hash(raw),S.sha256);
 for(const d of proof.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 for(const r of proof.sourceCode)assert.equal(hash(Buffer.from(r.bytesHex,'hex')),r.sha256);
 assert.equal(proof.fixtures.length,20);for(const f of proof.fixtures)assert.equal(flat(f.amount,f.block),f.after);
 assert.equal(proof.coupledFixtures.length,72);
 for(const f of proof.coupledFixtures){const b=new BrowserStructureProtection();b.register(42,NATIVE_BASE_PROFILES[0].id);
  if(f.counter)b.advance(2,[{id:42,kind:'base',team:'blue',dead:false,position:{x:0,y:0,z:0}},
   {id:1,kind:'minion',team:'red',nativeUnitKey:'166000:1',dead:false,position:{x:1,y:0,z:0}}]);
  assert.equal(b.damage(42,0,f.amount,f.logicalTimeMs,f.originatingSlot),f.after);
 }
 assert.equal(proof.payloadWriterFixtures.length,12);for(const f of proof.payloadWriterFixtures){assert.equal(f.payloadF8,f.contextSlotC8);assert.equal(f.payloadFC,f.configuredDamageType);}
 assert.throws(()=>flat(1.5,30),RangeError);assert.throws(()=>flat(100,2**31),RangeError);
});
test('normal crystal damage subtracts flat block before capped reduction; ordinary minion attacks bypass hero protection',()=>{
 const f=fixture();assert.equal(f.hit(),7);assert.equal(f.hit(30),0);assert.equal(f.hit(29),0);
 let hp=f.t.hp;f.g.dealDamage(f.p,f.t,100);assert.equal(hp-f.t.hp,4);
 assert.deepEqual(f.g.renderState().structureProtection.latestDamage,{structureId:f.t.id,attackerType:0,counter:0,originatingSlot:0,block:30,reduction:9000,before:75,after:4});
 const m=f.minion();assert.equal(f.hit(100,0,m),100);f.tick(5);assert.equal(f.view().counter,1);assert.equal(f.hit(),50);
 hp=f.t.hp;f.g.dealDamage(f.p,f.t,100);assert.equal(hp-f.t.hp,37);
});
test('early protection includes240000ms exactly and ends afterward; departing last minion restores flat/no-enemy terms',()=>{
 const f=fixture(),m=f.minion();f.tick(5);f.g.logicalElapsedMs=240000;assert.equal(f.hit(),50);
 f.g.logicalElapsedMs=240001;assert.equal(f.hit(),100);
 m.pos=f.point(20);f.tick(10);assert.equal(f.view().counter,0);assert.equal(f.hit(),7);
});
test('originating slot controls basic-only protection independently of physical/magical damage',()=>{
 const f=fixture();for(const damageType of [0,1]){
  const hp=f.t.hp;f.g.dealDamage(f.p,f.t,100,false,damageType);assert.equal(hp-f.t.hp,4);
 }
 assert.equal(f.hit(100,1),10);assert.equal(f.hit(100,2),10);assert.equal(f.hit(100,3),10);
 f.minion();f.tick(5);assert.equal(f.hit(100,0),50);assert.equal(f.hit(100,1),100);
 for(const damageType of [0,1]){const hp=f.t.hp;f.g.dealDamage(f.p,f.t,100,true,damageType);assert.equal(hp-f.t.hp,75);}
});
test('pause freezes crystal scans and clock; dead minion leaves after resume',()=>{
 const f=fixture(),m=f.minion();f.tick(5);m.dead=true;const before=f.g.renderState().structureProtection,time=f.g.logicalElapsedMs;
 f.g.setPaused(true);f.tick(120);assert.deepEqual(f.g.renderState().structureProtection,before);assert.equal(f.g.logicalElapsedMs,time);
 f.g.setPaused(false);f.tick(10);assert.equal(f.view().counter,0);assert.equal(f.hit(),7);
});
test('lane-chain invulnerability precedes siege protection; crystal death retires its controller and ends the match',()=>{
 const g=new Game('arthur'),p=g.player,t=g.units.find(u=>u.kind==='base'&&u.team==='red');
 assert.equal(g.renderState().structureProtection.structures.length,20);let hp=t.hp;g.applyDamageAmount(p,t,100);assert.equal(t.hp,hp);
 assert.equal(g.renderState().structureProtection.damageRequests,0);
 for(const u of g.units)if(u.kind==='tower'&&u.team==='red'&&u.lane==='mid')u.dead=true;
 g.applyDamageAmount(p,t,100);assert.equal(hp-t.hp,7);t.hp=1;g.applyDamageAmount(p,t,100);
 assert.equal(t.dead,true);assert.equal(g.renderState().structureProtection.structures.some(r=>r.id===t.id),false);assert.equal(g.result,'blue');
});
for(const hero of ['arthur','angela','hou-yi'])test(hero+' real attack input delivers basic-slot packets to an unlocked crystal',()=>{
 const f=fixture(hero);f.g.updatePlayer=Game.prototype.updatePlayer;f.p.attack=100;if(hero==='hou-yi')f.p.power=1000;
 let magicSeen=false;const packets=[],apply=f.g.applyDamageAmount.bind(f.g);f.g.applyDamageAmount=(...args)=>{apply(...args);if(args[1]===f.t){packets.push({...f.g.renderState().structureProtection.latestDamage});magicSeen||=f.g.projectiles.some(p=>p.nativeHouYiImpactRequests?.some(r=>r.damageType===1));}};
 f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.t.pos},attack:true,targetMode:'structure'});f.tick(hero==='hou-yi'?120:1);
 f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.t.pos},attack:false,targetMode:'structure'});f.tick(25);
 assert.ok(packets.length>0);for(const p of packets){assert.equal(p.originatingSlot,0);assert.equal(p.block,30);assert.equal(p.reduction,9000);}
 if(hero==='hou-yi')assert.equal(magicSeen,true,'ordinary attacks build the passive and deliver mixed strengthened packets');
 assert.ok(f.t.hp<f.t.maxHp);
});
