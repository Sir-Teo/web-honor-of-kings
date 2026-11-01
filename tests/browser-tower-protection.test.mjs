import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,BrowserStructureProtection,BROWSER_TOWER_PROTECTION_PROFILE:P,NATIVE_TOWER_PROFILES,sourceToSimulation}=await compileSimulation(
 "export{Game}from'./game';export*from'./browser-structure-protection';export{NATIVE_TOWER_PROFILES}from'./native-structure-profile';export{sourceToSimulation}from'./native-layout';");
const actor=(id,kind='hero',x=1000,extra={})=>({id,kind,team:'red',dead:false,position:{x,y:0,z:0},...extra});
function tracking(){const b=new BrowserStructureProtection();b.register(42,NATIVE_TOWER_PROFILES[0].id);
 const tower=actor(42,'tower',0,{team:'blue'}),hero=actor(1),minion=actor(2,'minion',8900,{nativeUnitKey:'166000:1'});
 return{b,tower,hero,minion,view:()=>b.inspect().structures[0]};}
function fixture(){
 const g=new Game('arthur'),p=g.player,t=g.units.find(u=>u.kind==='tower'&&u.team==='red'&&u.towerOrder===2);
 const profile=NATIVE_TOWER_PROFILES.find(r=>r.id===t.nativeStructureId);g.units=[p,t];
 const point=meters=>sourceToSimulation({x:profile.position.x+meters,z:profile.position.z});
 p.pos=point(1.5);p.nativeElevation=t.nativeElevation;
 g.updatePlayer=g.updateBot=g.updateStructure=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 const tick=count=>{for(let i=0;i<count;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}};
 const minion=()=>g.createUnit('minion','blue',point(1),{nativeUnitKey:'166000:1',nativeElevation:t.nativeElevation,hp:2000,maxHp:2000});
 const hit=(amount=100,source=p)=>{const hp=t.hp;g.applyDamageAmount(source,t,amount);return hp-t.hp;};
 return{g,p,t,profile,point,tick,minion,hit,view:()=>g.renderState().structureProtection.structures.find(r=>r.id===t.id)};
}

test('all18 configured tower rows bind exact protection terms and source range, excluding crystal-only terms',async()=>{
 const raw=await readFile('public'+P.source.proofUrl),proof=JSON.parse(raw);
 assert.equal(createHash('sha256').update(raw).digest('hex'),P.source.proofSha256);
 const rows=proof.structures.filter(r=>r.kind==='tower');assert.equal(rows.length,18);assert.equal(NATIVE_TOWER_PROFILES.length,18);
 for(const row of rows){const r=row.rawValues;assert.ok(NATIVE_TOWER_PROFILES.some(p=>p.id===row.placementId));
  assert.deepEqual(P.row,{blockAc:r.iBlockHeroAtkDamage,timeB0:r.iBlockHeroAtkDamageMSec,blockB4:r.iNoEnemyBlockHeroAtkDamage,timeB8:r.iNoEnemyBlockHeroAtkDamageMSec,
   reduceBc:r.iProtectReduceHurtPercent,reduceC0:r.iProtectNoEnemyReduceHurtPercent,noEnemyReduceD8:r.iNoEnemyReduceHurtPercent,reduceMaxDc:r.iReduceHurtPercentMax});
  assert.equal(r.iNoEnemyAddPhyDef,0);assert.equal(r.iNoEnemyAddMgcDef,0);assert.equal(r.iBlockHeroAtkDamageOutofRange,0);assert.equal(row.basicSkill.rawValues.iMaxAttackDistance,8900);
 }
});

test('hero damage uses5555 source reduction until the owner-ID scan admits an enemy lane minion',()=>{
 const {b,tower,hero,minion,view}=tracking();assert.equal(b.damage(42,0,1000,0),444);assert.equal(b.damage(42,1,1000,0),1000);
 b.advance(1,[tower,hero,minion]);assert.equal(view().counter,0);
 b.advance(2,[tower,hero,minion]);assert.equal(view().counter,1);assert.equal(b.damage(42,0,1000,132),1000);
 assert.equal(b.inspect().scans,1);assert.equal(view().tracked.length,2);
});

test('candidate range is inclusive3D center distance; dead, friendly and unconfigured minions do not lift protection',()=>{
 for(const change of [m=>m.dead=true,m=>m.team='blue',m=>m.position.y=1,m=>delete m.nativeUnitKey]){
  const {b,tower,minion,view}=tracking();change(minion);b.advance(2,[tower,minion]);assert.equal(view().counter,0);
 }
 const {b,tower,minion,view}=tracking();minion.position={x:0,y:8900,z:0};b.advance(2,[tower,minion]);assert.equal(view().counter,1);
});

test('departing non-minions consume the single stale-removal budget before protection returns',()=>{
 const {b,tower,hero,minion,view}=tracking();b.advance(2,[tower,hero,minion]);
 b.advance(7,[tower]);assert.equal(view().counter,1);assert.deepEqual(view().tracked.map(a=>a.actorId),[2]);assert.equal(b.damage(42,0,1000,462),1000);
 b.advance(12,[tower]);assert.equal(view().counter,0);assert.equal(b.damage(42,0,1000,792),444);
});

test('normal Game towers apply source reduction after the existing armor stage and full damage after minion admission',()=>{
 const f=fixture();assert.equal(f.hit(),44);let hp=f.t.hp;f.g.dealDamage(f.p,f.t,100);assert.equal(hp-f.t.hp,33);
 f.minion();f.tick(5);assert.equal(f.view().counter,1);assert.equal(f.hit(),100);
 hp=f.t.hp;f.g.dealDamage(f.p,f.t,100);assert.equal(hp-f.t.hp,75);
 assert.equal(f.g.renderState().structureProtection.latestDamage.reduction,0);
});

test('real Arthur attack input and delayed basic-hurt delivery observe the live siege counter',()=>{
 const f=fixture();f.g.updatePlayer=Game.prototype.updatePlayer;f.p.attack=100;
 const attack=()=>{const hp=f.t.hp;f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.t.pos},attack:true,targetMode:'structure'});
  f.tick(1);f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.t.pos},attack:false,targetMode:'structure'});f.tick(18);return hp-f.t.hp;};
 assert.equal(attack(),33);assert.equal(f.g.renderState().structureProtection.latestDamage.before,75);
 f.minion();f.tick(5);assert.equal(f.view().counter,1);assert.equal(attack(),75);
});

test('Game protection returns after the last tracked minion leaves, independently of renderer updates',()=>{
 const f=fixture(),m=f.minion();f.tick(5);assert.equal(f.view().counter,1);
 m.pos=f.point(15);f.tick(5);assert.equal(f.view().counter,0);assert.equal(f.hit(),44);
 const source=f.g.createUnit('minion','blue',f.point(20),{nativeUnitKey:'166000:1'});assert.equal(f.hit(100,source),100);
});

test('pause freezes scan progress and a dead minion leaves through the ordinary tracking lifecycle',()=>{
 const f=fixture(),m=f.minion();f.tick(5);m.dead=true;
 const before=f.g.renderState().structureProtection;f.g.setPaused(true);f.tick(120);assert.deepEqual(f.g.renderState().structureProtection,before);
 f.g.setPaused(false);f.tick(5);assert.equal(f.view().counter,0);assert.equal(f.hit(),44);
});

test('destroying a tower retires its protection controller and crystals use their own source row; unregistered fixtures retain their existing path',()=>{
 const f=fixture();f.hit(50000);assert.equal(f.t.dead,true);assert.equal(f.view(),undefined);
 const g=new Game('arthur'),p=g.player,base=g.units.find(u=>u.kind==='base'&&u.team==='red');g.units=[p,base];
 let hp=base.hp;g.applyDamageAmount(p,base,100);assert.equal(hp-base.hp,7);
 const custom=g.createUnit('tower','red',{...p.pos},{hp:1000,maxHp:1000});g.units=[p,custom];hp=custom.hp;g.applyDamageAmount(p,custom,100);assert.equal(hp-custom.hp,20);
});

test('registration rejects unknown profiles and duplicate live IDs; absent controllers never invent a reduction',()=>{
 const {b}=tracking();assert.throws(()=>b.register(42,NATIVE_TOWER_PROFILES[0].id),RangeError);assert.throws(()=>b.register(43,'unknown'),RangeError);
 assert.equal(b.damage(999,0,100,0),null);b.remove(42);assert.equal(b.damage(42,0,100,0),null);
});
