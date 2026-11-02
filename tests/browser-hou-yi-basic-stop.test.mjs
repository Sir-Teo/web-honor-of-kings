import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,nativeBasicAttackAcceptReplacement,prepareBrowserHouYiS1Action}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{nativeBasicAttackAcceptReplacement}from'./native-basic-attack-cycle';export{prepareBrowserHouYiS1Action}from'./browser-hou-yi-s1';");
const modes=['strong16900','strong16901','s1','s1-strong'],point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(mode='strong16900'){
 const g=new Game('hou-yi'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.attack=333;p.power=100;p.hp=p.maxHp=10000;p.armor=0;p.skillRanks[0]=3;g.preparedHeroAttackSpeedRaw=()=>0;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:10000,maxHp:10000});incoming.skillRanks[2]=1;
 if(mode.includes('strong'))for(let i=0;i<3;i++)g.applyHouYiPassiveHit(p,'ordinary-main',16);
 if(mode==='strong16901')g.basicReplacements.set(p,nativeBasicAttackAcceptReplacement(16900,{ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,noDynamicChangeFieldOverridesOrAlternateSkillMapping:true,selectedChangeEventAccepted:true,slotChangeUnitEnabledAndNewConfigAvailable:true}));
 if(mode.startsWith('s1'))g.enterHouYiVolley(p);
 return{g,p,victim,incoming};
}
const frame=(f,ms)=>f.g.updateProjectiles(ms/1000,ms);
const basic=f=>{f.g.basicAttack(f.p,f.victim);const owner=f.g.heroBasicOwners.get(f.p);assert.ok(owner);return owner.root;};
function stop(f,kind='knock'){
 if(kind==='spin')f.g.enterArthurSpinControl(f.p,66);
 else if(kind==='cinder')f.g.enterCinderControl(f.incoming,f.p,66);
 else if(kind==='sun')f.g.houYiUltimate.requestReceiver({sourceId:f.incoming.id,targetId:f.p.id,combineId:169390,currentFrameDeltaMs:66},f.g.houYiUltimateHost(66));
 else{const actionId=f.g.arthurKnockups.request(f.incoming.id,f.p.id,true);f.g.arthurKnockupRequests.set(f.p,{actionId,unavailableReported:false});f.g.registerArthurUltimateAction('knockup',actionId,0);frame(f,7);}
}

test('source association pins actual16900/16901/16903 rows, shared ordinary locks and independent release selection',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-combat/hou-yi-basic-interruption.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 assert.deepEqual(p.rows.map(r=>r.skillId),[16900,16901,16903]);for(const row of p.rows){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),row.sha256);assert.equal(b.readInt32LE(),row.skillId);assert.equal(b[0x60],0);assert.equal(row.rootDeclaredMs,1300);assert.equal(row.forbidEvent.durationMs,350);assert.equal(row.forbidEvent.properties.delaySkillAbort,undefined);}
 const s1=prepareBrowserHouYiS1Action(0,false);assert.equal(s1.rootDeclaredMs,1300);assert.deepEqual(s1.forbidMove,{startMs:0,durationMs:350});assert.equal(p.s1ForbidTrack.index,3);
});

test('ordinary strengthening selects the release-time113 map in both directions without replacing the root',()=>{
 const strong=fixture(),a=basic(strong);const animation=strong.p.basicAnimation;strong.g.houYiPassives.get(strong.p).advance(3001);strong.g.houYiPassives.get(strong.p).drain();strong.g.syncHouYiPassive(strong.p);frame(strong,201);
 assert.equal(strong.g.projectiles.length,1);assert.ok(strong.g.projectiles[0].nativeBasicPending);assert.equal(strong.g.houYiStrengthenedFanouts.length,0);assert.equal(strong.p.basicAnimation,animation);assert.equal(strong.g.heroBasicOwners.get(strong.p).root,a);
 const plain=fixture('plain'),b=basic(plain);for(let i=0;i<3;i++)plain.g.applyHouYiPassiveHit(plain.p,'ordinary-main',16);frame(plain,201);assert.equal(plain.g.projectiles.length,0);assert.equal(plain.g.houYiStrengthenedFanouts.length,1);assert.equal(plain.g.heroBasicOwners.get(plain.p).root,b);frame(plain,16);assert.equal(plain.g.projectiles.length,3);
});

test('four supported attack modes stop before release for immediate and three delayed reactions, preserving cooldown and buffs',()=>{
 for(const mode of modes)for(const reaction of ['spin','knock','cinder','sun']){const f=fixture(mode),root=basic(f);frame(f,100);const cd={...f.g.basicCooldowns.get(f.p)},replacement=f.g.basicReplacements.get(f.p),volley=f.g.houYiVolleys.get(f.p),passive=f.g.houYiPassives.get(f.p);
  stop(f,reaction);assert.equal(root.ended,true,mode+'/'+reaction);assert.equal(f.g.heroBasicOwners.has(f.p),false);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
  assert.deepEqual(f.g.basicCooldowns.get(f.p),cd);assert.equal(f.g.basicReplacements.get(f.p),replacement);assert.equal(f.g.houYiVolleys.get(f.p),volley);assert.equal(f.g.houYiPassives.get(f.p),passive);
  for(let i=0;i<30;i++)frame(f,66);assert.equal(f.victim.hp,10000);assert.equal(f.g.projectiles.length,0);assert.equal(f.g.houYiStrengthenedFanouts.length,0);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
 }
});

test('a released ordinary fanout or volley main survives its parent stop and hits its original victim exactly once',()=>{
 for(const mode of modes){const f=fixture(mode),root=basic(f);frame(f,201);assert.equal(root.ended,false);stop(f);for(let i=0;i<40;i++)frame(f,33);
  assert.equal(root.ended,true);assert.equal(f.victim.hp,mode.startsWith('strong')?9589:mode==='s1'?9604:9526,mode);assert.equal(f.g.projectiles.length,0);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
 }
});

test('extra arrows accepted at200 survive a stop that prevents the later main release and future queries',()=>{
 for(const mode of ['s1','s1-strong']){const f=fixture(mode),side=f.g.createUnit('hero','red',point(2000,3500),{heroId:'arthur',hp:10000,maxHp:10000,armor:0,magicArmor:0}),root=basic(f);frame(f,200);
  assert.equal(root.mainReleased,false);assert.ok(f.g.projectiles.some(p=>p.nativeHouYiExtra||p.nativeHouYiExtraPending)||f.g.houYiExtraFanouts.length>0);stop(f,'spin');
  const later=f.g.createUnit('hero','red',point(2000,-3500),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});for(let i=0;i<40;i++)frame(f,33);assert.equal(root.ended,true);assert.equal(f.victim.hp,10000);assert.ok(side.hp<10000);assert.equal(later.hp,10000);assert.equal(f.g.projectiles.filter(p=>p.nativeHouYiS1||p.nativeHouYiS1Pending).length,0);
 }
});

test('all four parent modes retain1300 lifetime and authored350 movement endpoint after release',()=>{
 for(const mode of modes){const f=fixture(mode),root=basic(f);frame(f,350);assert.equal(f.g.moveSpeed(f.p),0);assert.equal(root.ended,false);frame(f,1);assert.ok(f.g.moveSpeed(f.p)>0);frame(f,949);assert.equal(root.rootMs,1300);assert.equal(root.ended,false);assert.equal(f.g.heroBasicOwners.get(f.p).root,root);frame(f,0);assert.equal(root.ended,false);frame(f,1);assert.equal(root.ended,true);assert.equal(f.g.heroBasicOwners.has(f.p),false);}
});

test('released volley parent survives victim loss while its cancelled query cannot resume on revival',()=>{
 const f=fixture('s1'),root=basic(f);frame(f,201);f.victim.dead=true;frame(f,1);assert.equal(root.ended,false);assert.equal(root.queryCancelled,true);assert.equal(f.g.moveSpeed(f.p),0);f.victim.dead=false;
 const later=f.g.createUnit('hero','red',point(2000,3500),{heroId:'arthur',hp:10000,maxHp:10000});frame(f,100);assert.equal(later.hp,10000);assert.equal(f.g.projectiles.some(p=>p.nativeHouYiExtra||p.nativeHouYiExtraPending),false);frame(f,100);assert.equal(root.query,undefined);assert.equal(f.g.heroBasicOwners.get(f.p).root,root);
});

test('volley expiry and older completion leave newer accepted ownership intact',()=>{
 const f=fixture('s1'),old=basic(f);frame(f,201);f.g.advanceHouYiVolley(f.p,4001);const next=basic(f);frame(f,100);frame(f,1000);assert.equal(old.ended,true);assert.equal(next.ended,false);assert.equal(f.g.heroBasicOwners.get(f.p).root,next);stop(f,'spin');assert.equal(next.ended,true);
});

test('immunity preserves the attack while death ends old parents before immediate revival',()=>{
 for(const mode of modes){const immune=fixture(mode),root=basic(immune);frame(immune,100);immune.p.immune=10;stop(immune);assert.equal(root.ended,false);assert.equal(immune.g.renderState().ordinaryHeroBasics.interruptedRoots,0);
  const dead=fixture(mode),old=basic(dead);dead.g.killUnit(dead.incoming,dead.p);assert.equal(old.ended,true);dead.p.dead=false;dead.p.hp=10000;frame(dead,300);assert.equal(dead.victim.hp,10000);assert.equal(dead.g.houYiStrengthenedFanouts.length,0);
 }
});

test('an actual incoming Arthur ultimate stops strengthened and volley wind-ups and installs normal flight',()=>{
 for(const mode of modes){const f=fixture(mode);assert.equal(f.g.castSkillFor(f.incoming,2,f.p.pos),true);const step=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<5;i++)step();basic(f);for(let i=0;i<3;i++)step();assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1,mode);assert.equal(Math.round(f.p.nativeElevation*1000),495);assert.equal(f.p.animationName,'Stun');for(let i=0;i<20;i++)step();assert.equal(f.victim.hp,10000,mode);}
});
