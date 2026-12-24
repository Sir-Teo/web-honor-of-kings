import {pendingFlashSkill,flashSearchRange,turnFlashSkill} from './flash-combo.js'
import {crimsonSlow,burnTick} from './crimson.js'
import {awardXP,highestLevel} from './experience.js'
import {advanceTime,matchSecond,tickRate} from './match-clock.js'
import {healthRegen} from './progression.js'
import {survivingLastHit} from './lane-impact.js'
import {midOrder,midSpacing} from './bot-mid.js'
import {laneRally,canHealBetweenWaves,escortCarry,peelTarget,resumeLaneTime,laneDew,lanePlan,regroup,regroupShelter,towerFarm,farmCamp,jungleWave,jungleEscort,holdTowerShare,holdWaveShare} from './bot-lane.js'
import {bossMultiplier,reignSpeed,recordPitDamage,awardSteal} from './river-rewards.js'
import {heroWalkSpeed,walkTime,movementScale,bladeRested,sprintSpeed} from './movement.js'
import {directionTarget,skillIndicator,lockRange,matchesAttackMode,auxiliaryMode,allowsSwing,targetable,enemyDistance} from './targeting.js'
import {attackRate,attackInterval,unitAttackInterval,nextAttackAt,basicDeadline,attackBuffer,basicReady,fortifyStructure} from './attack-speed.js'
import {dewOffsets} from './assets/terrain/dew.js'
import {firstDew,collectDew} from './dew.js'
import {respawnDelay} from './respawn.js'
import {spawnSlot,fasterToRecall,springRecovery,springGuard,defendFountain,guardDuration,fountainSpeed,fountainCrossing,onSpeedPlatform} from './fountain.js'
import {beginPractice,practiceSpawn,refreshPractice,recordPracticeHit} from './practice.js'
import {comboAction} from './skill-combos.js'
import {defenseMultiplier} from './mitigation.js'
import {recastMode} from './recast.js'
import {difficulty} from './difficulty.js'
import {directionalDash} from './dash.js'
import {recoverSwing,swingWalkTime,cancelBasicWindup,striking} from './attack-motion.js'
import {beginCastMotion,recoverCast} from './cast-motion.js'
import {controlLock,expirePursuit} from './control.js'
import {motionBlocksSkill,advanceSkill} from './skill-buffer.js'
import {acoustics,contact,basicSound,skillContact} from './impact-audio.js'
import {heroVoice} from './voices.js'
import {recordLoss} from './health-loss.js'
import {recordHurt} from './hurt.js'
import {secureObjective,reserveSmite,stealSpeed,escapeFlash,rescueTeam,combatSpell,purifyBot} from './bot-common.js'
import {retreatPoint,pursuitHeading,kite,kiteCamp,campApproach,helpFirstBuff,primedAttack,rotation,unsafeEngage,unsafeCharge,inPosition,jungleThreat,openingGank,trackGank,observeMovement,leadAim,barrageTarget,alignBarrage,evadeSpell,evadeCinders,evadeProjectile} from './bot-combat.js'
import {coverFire,farmSpacing} from './bot-marksman.js'
import {breakStealth,traceTick,tempestBonus,damageTaken,gearHit} from './item-effects.js'
import {defensiveActiveTick} from './defensive-actives.js'
import {finishDome,maim,useActive} from './active-items.js'
import {controlDuration,bootScale,windSpeed} from './boots.js'
import {focusBonus} from './score-signals.js'
import {moonguard,moonTick,moonSpeed} from './moonguard.js'
import {manaShield,magicHit,augurTick} from './magic-items.js'
import {attackDrain,magicDrain,skillDrain,weaponRoll,basicContact,curtainReady,darkCurtain,curtainSpeed,masterSpeed,armSword,punisher,weaponTick} from './weapons.js'
import {beginSanctuary,finishSanctuary} from './sanctuary.js'
import {defenseHit,defenseTick,resetDefense,refreshVeil,veilBeforeHit,fearless,armorSlow} from './defense-items.js'
import {walkGround} from './locomotion.js'
import {advanceRangedFlight,rangedShot,releaseRanged,rangedTiming,icicles} from './ranged.js'
import {prepareMelee,meleeReady,meleeContacts} from './melee.js'
import {campAction,monsterStrike,campShot,inSwipe} from './monster-motion.js'
import {skillCooldown,azureActive,azureMana} from './skill-cooldown.js'
import {basePower,strike,adjustedDamage} from './strikes.js'
import {advanceVote,considerSurrender} from './surrender.js'
import {organizeRiver,riverOrder,riverTarget,evadeSlam} from './river-team.js'
import {autoSkills,skillDeadline,maxLevel,maxRank,skillOrder,botOrder,defaultOrder,nextSkill,xpNeeded,passiveXP} from './skill-order.js'
import {recallDuration} from './recall.js'
import {combatNumber} from './combat-text.js'
import {castGaruda,advanceFeathers,wingSpeed,scatter,keenFeathers,clearDread,flee} from './garuda.js'
import {castDevara,advanceJudgment,advanceThunder,thunderAttack,advanceThunderAttack,advanceThunderWaves,landThunder,inPunchRange,punchInterval} from './devara.js'
import {beamAim,evadeBeam} from './bot-beam.js'
import {expireBeam} from './beam.js'
import {castAngela,advanceFire,burnPerStack} from './angela.js'
import {castDian,advanceDian,leapTarget,leapFacing,chargeRange as dianReach,beginCleave,outburstHeal} from './dian-wei.js'
import {castKaizer,beginTempest,advanceTempest,advanceBlade,armorBlock,kaizerFlatMove,tempestReach} from './kaizer.js'
import {leaveSweep} from './kaizer-motion.js'
import {castGao,advanceGao,shadowCooldown,shadowRadius,shadowRemaining} from './gao.js'
import {advanceMech,castMech,mechSpeed,slamMech} from './liu-shan.js'
import {advanceHammer,hammerSlow,hammerImpact,updateEarth,spinSpeed,clearQuake,hammerReach,hurricaneHammer} from './wuyan.js'
import {advanceFan,castQiao,breezeSpeed} from './xiao-qiao.js'
import {advanceDaji,castDaji,charmTarget,heartTargets} from './daji.js'
import {towerCharge,towerSpeed,acePush,crystalPush,towerHealth,towerAttack,towerHitScale,shotMultiplier,covered,unsupportedDamage,plateWindow,engageCrystal,repairCrystal,siege,towerPenalty,towerGold} from './structures.js'
import {fightDefeat,settleFights} from './teamfight.js'
import {contribute,awardDefeat,support,disable} from './rewards.js'
import {castSong,triggerHymn,hymnSpeed,advanceNotes,supportTeam} from './cai-yan.js'
import {castTime,advanceTimeShots,timeSpeed} from './sun-bin.js'
import {activeCall,signalTarget,trackCall,waitingForFarm} from './signals.js'
import {organizeDefense,defenseOrder,guardWave,recallToDefend} from './base-defense.js'
import {attacker,incoming,sampleControl,shotLabel} from './recap.js'
import {pageFor,bonuses} from './arcana.js'
import {advanceHalberd,basicRecovery,liftHalberd} from './lu-bu.js'
import {advanceIce,iciclesReady,iceShield,iceDamage,chill,frostPenalty,iceCapacity,iceRecharge,burstIce} from './zhaojun.js'
import {battlefieldActions} from './assets/battlefield-actions.js'
import {firstWave,waveInterval,deployWave,beginLaneSwing,marchSpeed,vanguardSpeed,provokeWave,moveMinion,windup,releaseShot} from './waves.js'
import {sampleEconomy,passiveGold,creditGold} from './economy.js'
import {recordFight} from './fight-stats.js'
import {strikeContact} from './contact.js'
import {laneShareRadius,rewardMinion,rememberCampHit} from './farming.js'
import {roamTeam,roamTick,botRoam,nearbyGold} from './roaming.js'
import {shareHunt,startHunt,huntTick} from './hunting.js'
import {recordDefeat} from './announcements.js'
import {advanceNimbus,endRecall,rideNimbus,nimbusTime,nimbusDelay,advanceLeap,advanceStaff,blockSkill,castWukong,staffAttack,staffReach} from './wukong.js'
import {vaultTarget,castYu,advanceYu} from './consort-yu.js'
import {rememberVault} from './vault-shot.js'
import {pursuit,chaseBonus,clearSlows,campPenalty,slowFromCamp,dryadAttack,dryadHit} from './traits.js'
import {advanceLianPo,castLianPo,heavyStrike,heavyImpact,spiritRecovery,spiritReduction,gainSpirit} from './lian-po.js'
import {chargeReach,chargeStrike,advanceCharge,chargeImpact,markedHit,markedSpeed,holyVanguard,excaliburTarget,advanceExcalibur,castArthur} from './arthur.js'
import {expireBarrage,resetBarrage} from './luban-chain.js'
import {advanceLuban,advanceGrenade,castLuban,suppress,strafeDuration,barrageReady,barrageShape,interruptBarrage} from './luban.js'
import {advanceAfterglow,advanceSun,bowAttack,bowHit,castBow} from './hou-yi.js'
import {advanceSweep} from './dash-sweep.js'
import {sampleCharge} from './charge-path.js'
import {ultimateShape,sweepOrigin,chase,trackCharge} from './ying-timing.js'
import {advanceStar} from './starburn.js'
import {castYing,spearAttack,spearForms,spearCount,chargeLevel,cloudReach,beginCharge} from './ying.js'
import {alertFalcon,advanceGust} from './falcon.js'
import {setupPortal,claimSide,sideTick,portalTick,cancelPortal,botPortal,returnToLane,beginTeleport,cancelTeleport,botTeleport} from './portal.js'
import {reach,shape,indicatorSlot,targetedLeap} from './aim.js'
import {golemBuffDuration,leashRemaining,drawAggro,passAggro,setupJungle,awakenCamp,payCamp,claimWild,jungleTarget,firstCamp,wouldReset} from './jungle.js'
import {brush,concealed,exposeAttack} from './vision.js'
import {setupRiver,riverPhase,riverTick,stormTick,claimBoss,lightning,bossName} from './river.js'
import {clearControl,castKit,restore,dist,applyImperil} from './kits.js'
export {dist}
import {shieldTotal,canUseCommon,commonCooldown,executeDamage,frozenBonus,commonSkills,recommended,selectedSpell,flashLanding,areaTargets,disruptTarget,disruptDuration,healTargets,smiteDamage,smiteTarget,smiteThreshold} from './common.js'
import {matchBuild} from './loadouts.js'
import {bindRoamGear,purchase,autoBuy,advancePurchase,buildFor,validBuild,refreshGear,spentSanctuary} from './equipment.js'
import {groundRoute,attackEdge} from './ground-route.js'
import {castPoint as shift,open,nearGround,waypoint,clearLine} from './nav.js'
import {heroes,matchTeams,action,basicAttacks,nextSwing,criticalClips} from './heroes.js'

import {setupSpirits,tickSpirits,tendSpirit} from './vision-spirit.js'
import {waveStart,marchTarget} from './lane-routes.js'
import {lanes,onPath,advanceFlight,deployNearest} from './shadow.js'
export {lanes}
export {recallDuration} from './recall.js'
export const recoveryCooldown=60
export function unit(x,y){
  const d=Math.hypot(x,y)||1
  return {x:x/d,y:y/d}
}
const dir=(a,b)=>unit(b.x-a.x,b.y-a.y)
const clamp=n=>Math.min(98,Math.max(2,n))
const pos=u=>({x:u.x,y:u.y})
const alive=u=>u.hp>0
const home=t=>lanes[1][8*t]
const buildings=u=>u.kind==='tower'||u.kind==='base'
function attackRange(u,t){
  if(u.hero?.id===112&&barrageReady(u,t))return barrageShape.reach
  if(u.charge>t)return chargeReach
  if(u.hero?.id===538)return spearForms[spearCount(u,t)]?.reach??u.range
  if(u.empowered>t){
    if(u.hero.id===129)return dianReach(u)
    if(u.hero.id===193)return tempestReach
    return staffReach
  }
  return u.range+(u.daybreakUntil>t&&u.hero.range>4?1.25:0)
}
const laneFor={'Clash Lane':0,'Mid Lane':1,'Farm Lane':2,Roaming:2,Jungle:0}
function makeUnit(team,kind,p,hp,atk,range){
  return {...pos(p),team,kind,hp,max:hp,atk,range,next:0,interval:1,speed:4.1,
    face:unit(team?-1:1,team?1:-1),stun:0,slow:0,silence:0,step:team?7:1,life:1}
}
// Soldiers, monsters and heroes can all be slowed. Preserve the order
// of the multipliers, including the strongest of each shared group.
function movementPenalty(u,t){
  const ordnance=Math.max(u.grenadeSlow>t?u.grenadeRate:0,u.bombSlow>t?u.bombRate:0)
  return (u.smiteSlow>t?.7:1)*(u.scarSlow>t?1-u.scarRate:1)*(u.impactSlow>t?1-u.impactRate:1)*
    (u.maimSlow>t?1-u.maimRate:1)*(u.freezeSlow>t?1-u.freezeRate:1)*(1-armorSlow(u,t))*(u.cinderSlow>t?1-u.cinderRate:1)*(u.dianSlow>t?1-u.dianRate:1)*
    (u.brandSlow>t?1-u.brandPenalty:1)*(u.daggerSlow>t?1-.45*(u.daggerSlow-t):1)*(u.mechSlow>t?1-u.mechRate:1)*
    (u.hammerSlow>t?1-u.hammerRate:1)*(u.lapseSlow>t?.1:u.timeSlow>t?1-u.timeRate:1)*(u.halberdSlow>t?1-u.halberdRate:1)*
    (1-frostPenalty(u,t))*(1-ordnance)*(u.mirrorUntil>t?1-u.mirrorRate:1)*(u.vaultSlow>t?.1:1)*(u.dryadSlow>t?1-u.dryadRate:1)*
    (u.slamSlow>t?1-u.slamRate:1)*(u.sunSlow>t?1-u.sunRate:1)*(u.featherSlow>t?1-u.featherRate:1)*(u.siegeSlow>t?u.siegeSpeed:1)*
    (u.chill>t+1e-8?1-crimsonSlow(u):1)*(1-campPenalty(u,t))*(u.slow>t?.55:1)
}

// Stable compaction keeps projectile and effect order. In the common
// case where nothing expires this does no writes or array allocation.
function retain(list,keep,t){
  let n=0
  for(let i=0;i<list.length;i++){
    const item=list[i]
    if(!keep(item,t))continue
    if(n!==i)list[n]=item
    n++
  }
  if(n!==list.length)list.length=n
}
const activeShot=s=>!s.done
const activeEffect=(f,t)=>f.start+f.duration>t
const futureWarning=(w,t)=>w.at>t
const activeScout=(s,t)=>s.until>t

export class Match{
  constructor(pick,settings={},onSound=null,pool=heroes,botSpells,level=settings.difficulty,botLoadouts,practiceOpponent){
    this.springs=[springGuard(0),springGuard(1)]
    this.laneTargets=[[],[]]
    this.defenseTargets=[[],[]]
    this.laneCount=-1
    this.warnings=[]
    this.notes=[]
    this.noteTails=[]
    this.timeShots=[];this.timeFields=[]
    this.strafes=[];this.rockets=[];this.airships=[];this.bombs=[]
    this.roaming=[roamTeam(),roamTeam()]
    this.combatLog=[];this.firstBlood=false
    this.onSound=onSound
    this.settings=settings
    this.difficulty=difficulty(level)
    this.seed=12345
    this.time=0;this.units=[];this.defenses=[];this.scouts=[];this.fx=[];this.shots=[];this.sunArrows=[];this.oakBolts=[];this.judgments=[];this.thunderWaves=[];this.feathers=[];this.fireballs=[];this.cinders=[];this.daggers=[];this.dajiShots=[];this.queue=[];this.score=[0,0];this.objectives=[];this.wave=firstWave;this.winner=null
    this.input={move:{x:0,y:0},attack:false}
    const teams=practiceOpponent?[[pick],[practiceOpponent]]:matchTeams(pick,pool)
    for(const team of [0,1]){
      this.add(team,'base',home(team),11000,430,11)
      lanes.forEach((path,lane)=>{
        for(let tier=1;tier<=3;tier++){
          const site=path[team?8-tier:tier]
          Object.assign(this.add(team,'tower',site,towerHealth(tier),towerAttack(tier,0),890/movementScale),{lane,tier,yaw:site.yaw,shield:0,plates:0})
        }
      })
      teams[team].forEach((hero,i)=>{
        const u=this.makeHero(hero,team,i,botSpells,botLoadouts)
        this.units.push(u)
        if(!team&&!i)this.player=u
      })
    }
    this.heroes=this.units.filter(u=>u.hero)
    bindRoamGear(this)
    this.trend=[]
    sampleEconomy(this)
    setupJungle(this)
    setupRiver(this)
    setupPortal(this)
    setupSpirits(this)
    this.dew=this.defenses.filter(d=>d.tier===3).map(tower=>{
      const {dx,dy,yaw}=dewOffsets[tower.team][tower.lane]
      return {x:tower.x+dx,y:tower.y+dy,yaw,tower,ready:firstDew}
    })
    this.bases=this.units.filter(u=>u.kind==='base')
    if(practiceOpponent)beginPractice(this)
    else this.notice(pick.lane+' · '+(pick.lane==='Jungle'?'Camps at 0:30':pick.lane==='Roaming'?'Support Farm Lane':'Destroy the enemy crystal'))
  }
  add(team,kind,p,hp,atk,range){
    const u=makeUnit(team,kind,p,hp,atk,range)
    this.units.push(u)
    if(buildings(u))this.defenses.push(u)
    return u
  }
  makeHero(hero,team,i,botSpells,botLoadouts){
    const {settings}=this
    const lane=laneFor[hero.lane]
    const spawn=spawnSlot(team,i)
    const u=makeUnit(team,'hero',spawn,hero.hp,hero.atk,hero.range)
    u.fights={damage:[],taken:[],healing:[]}
    u.fixedSpell=!!botSpells?.[hero.id]
    Object.assign(u,{hero,lane,spawn,spawnedAt:0,common:team||i?selectedSpell(hero,botSpells):recommended(hero),commonReady:0,
      mana:hero.mana,maxMana:hero.mana,spirit:0,combatUntil:0,
      ranks:[1,0,0],points:0,autoAt:0,gold:300,level:1,xp:0,kills:0,deaths:0,assists:0,damage:0,damageTo:{},taken:0,healing:0,structureDamage:0,attackers:new Map(),helpers:new Map(),bag:[],buildLog:[],cd:[0,0,0],cdDuration:[0,0,0],drain:0,haste:1,
      shield:0,shieldUntil:0,ult:0,recall:0,recoveryReady:0,recoverUntil:0,action:'Idle',busy:0,retreat:false})
    if(hero.id===112||hero.id===152)u.hits=0
    if((team||i)&&validBuild(botLoadouts?.builds?.[hero.id])){
      u.botBuild=buildFor(hero,botLoadouts.builds,u.common)
    }
    if(settings.arcana){
      u.arcana=pageFor(hero,!team&&!i?settings.arcana:botLoadouts?.arcana)
      u.arcanaStats=bonuses(u.arcana)
    }
    u.skillOrder=team||i?botOrder(hero,botLoadouts):skillOrder(hero,settings)
    if(u.skillOrder[0]===1)u.ranks=[0,1,0]
    refreshGear(u)
    if(hero.id===152)iceShield(u)
    return u
  }
  spawnWave(){
    if(this.firstDeployment==null)this.firstDeployment=this.time
    const growth=Math.floor(this.time/30)
    for(const team of [0,1])for(let lane=0;lane<3;lane++){
      if(this.vanguards[team]){
        const dragon=this.add(team,'minion',waveStart(team,lane),5000+growth*250,380+growth*25,8)
        Object.assign(dragon,{lane,spawnedAt:this.time,speed:vanguardSpeed,skin:'vanguard',vanguard:true,siege:true,tempest:this.tempestWaves[team]})
        dragon.interval=battlefieldActions.vanguard.duration/1000
        if(dragon.tempest){dragon.skin='tempest';dragon.hp=dragon.max=Math.round(dragon.max*1.25)}
        continue
      }
      deployWave(this,team,lane)
    }
    for(const team of [0,1])if(this.vanguards[team]&&!--this.vanguards[team])this.tempestWaves[team]=false
    this.wave+=waveInterval
  }
  notice(text){this.message=text;this.until=this.time+2.4}
  buy(u,i){return purchase(u,i)}
  locked(u){
    // Structure target checks run on every combat tick near a tower.
    // Stop at the first blocking tier without allocating a tower list.
    let covered=0
    for(const t of this.defenses){
      if(t.team!==u.team||t.kind!=='tower'||!alive(t))continue
      if(u.kind==='tower'&&t.lane===u.lane&&t.tier>u.tier)return true
      if(u.kind==='base')covered|=1<<t.lane
    }
    return u.kind==='base'&&covered===(1<<lanes.length)-1
  }
  enemies(u,r,p=u){
    const result=[]
    for(const v of this.units)if(enemyDistance(u,v,p,r,this.time)>=0)result.push(v)
    return result
  }
  shadow(u){
    const t=this.time
    if(u.moonUntil>t||u.hero.id!==153||!alive(u)||u.shadowReady>t||u.stun>t||u.silence>t)return false
    this.cue(u,'153-3')
    u.shadowDuration=shadowCooldown(u)
    u.shadowReady=advanceTime(t,u.shadowDuration);u.fade=t+1.5;endRecall(u)
    if(u===this.player)this.onCooldown?.(3)
    if(this.practice)comboAction(this,u,'4')
    return true
  }
  reveal(u){
    u.fade=0
    if(u.hiddenUntil){
      u.hiddenUntil=0;u.shadowSpeed=this.time+5;u.detected=0
    }
  }
  concealed(u,team,view,observer){return concealed(this,u,team,view,observer)}
  scout(u,p,range,duration){
    this.scouts.push({...pos(p),team:u.team,range,until:this.time+duration})
  }
  canRecall(u){
    const t=this.time
    return !(this.winner!==null||!alive(u)||u.volley||u.moonUntil>t||u.stun>t||u.silence>t||u.beam>t||u.shotReady>t||
      u.mechSpin||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.mechJump||u.claw||u.hurricane||u.hammerDash||u.quake||u.halberd||u.halberdSlash||u.vault||u.oak||u.tremor||u.magma||u.star?.returnAt>t||u.rising>t||u.chargingAt!=null||u.teleport||this.portal.channel?.u===u)
  }
  toggleRecall(u){
    const t=this.time
    if(u.recall){
      if(u.hero.id===167&&!u.nimbus&&u.hp&&!(u.stun>t||u.silence>t)&&rideNimbus(u,t))return true
      endRecall(u)
      return false
    }
    if(!this.canRecall(u))return false
    if(u.hero.id===112)interruptBarrage(this,u)
    if(u===this.player)this.input.order=null
    u.route=null
    u.landedAt=null
    u.recall=advanceTime(t,recallDuration)
    return true
  }
  canRecover(u){
    const t=this.time
    return !(this.winner!==null||!alive(u)||u.moonUntil>t||u.stun>t||u.silence>t||u.beam>t||
      u.star?.returnAt>t||u.recoveryReady>t||u.teleport||this.portal.channel?.u===u)
  }
  recover(u){
    const t=this.time
    if(!this.canRecover(u))return false
    if(u.hp>=u.max&&u.mana>=u.maxMana){
      if(u===this.player)this.notice('Health and mana are full')
      return false
    }
    endRecall(u)
    u.recoveryReady=advanceTime(t,recoveryCooldown)
    // Compare against the same tick-aligned deadline after each delay.
    // Adding five seconds again can differ by one floating-point step.
    const until=advanceTime(t,5)
    u.recoverUntil=until
    this.cue(u,'recovery')
    for(let i=0;i<5;i++)this.later(u,i,()=>{
      if(u.recoverUntil!==until)return
      restore(this,u,u.max*.03)
      u.mana=Math.min(u.maxMana,u.mana+u.maxMana*.03)
      this.healingPulse(u,'recovery',1.6)
    })
    return true
  }
  healingPulse(u,source,radius,channel=source==='recovery'?'recoverUntil':null){
    const fx=this.effect('healing',u,u,'#8effac',.8,radius)
    Object.assign(fx,{source,target:u,life:u.life,channel,until:u[channel]})
  }
  collectDew(){collectDew(this)}
  breakTowerShield(d){
    d.shieldLostAt=this.time
    this.cue(d,d.team?'tower-break-red':'tower-break-blue')
  }
  // Keep live references in spawn order. Towers and minions can ignore
  // allied units and jungle camps, but still test range and HP at attack
  // time because earlier actions in this step may have changed both.
  prepareLaneTargets(){
    const [blue,red]=this.laneTargets
    const [blueDefense,redDefense]=this.defenseTargets
    let kept=0,b=0,r=0,bd=0,rd=0
    for(const v of this.units){
      if(v.kind==='minion'&&!alive(v))continue
      if(this.units[kept]!==v)this.units[kept]=v
      kept++
      if(v.buff)continue
      if(v.team!==0)blue[b++]=v
      if(v.team!==1)red[r++]=v
      // A tower never attacks another structure. Build its shorter list
      // here while the units are already in spawn order.
      if(v.kind!=='minion'&&!v.hero)continue
      if(v.team!==0)blueDefense[bd++]=v
      if(v.team!==1)redDefense[rd++]=v
    }
    this.units.length=this.laneCount=kept
    blue.length=b
    red.length=r
    blueDefense.length=bd
    redDefense.length=rd
  }
  laneEnemies(team,lists=this.laneTargets){
    // A summoned Vanguard can join during the step. Fall back to the
    // current roster then, and for commands outside the unit update.
    return this.laneCount===this.units.length&&lists[team]||this.units
  }
  defend(d){
    if(d.kind==='tower')d.atk=towerAttack(d.tier,this.time)
    if(d.shield&&matchSecond(this.time-d.decayAt)>=0){
      const ticks=1+matchSecond(this.time-d.decayAt)
      d.shield=Math.max(0,d.shield-ticks*d.max*.05)
      if(!d.shield)this.breakTowerShield(d)
      d.decayAt+=ticks
    }
    if(d.focus&&(!targetable(d.focus,this.time)||dist(d,d.focus)>d.range)){
      d.focus=null;d.focusAt=null;d.chain=0
    }
    // Acquire on the cooldown tick even if the previous animation is
    // still playing. attack() checks the animation lock before firing.
    if(this.time+1e-8<Math.max(d.next,d.stun))return
    if(!d.focus){
      // A strict comparison keeps the first spawned unit on equal scores.
      let best,priority=Infinity
      const {team,range}=d
      for(const v of this.laneEnemies(team,this.defenseTargets)){
        const distance=enemyDistance(d,v,d,range,this.time)
        if(distance<0||!v.hero&&v.kind!=='minion')continue
        const score=(v.hero?100:0)+distance
        if(score<priority){best=v;priority=score}
      }
      d.focus=best
      if(d.focus)d.focusAt=this.time
      d.chain=0
    }
    if(d.focus)this.attack(d,d.focus)
  }
  order(point,target=null,append=false,attackMove=false){
    const u=this.player
    if(!alive(u)||u.moonUntil>this.time)return
    const current=append&&!target&&this.input.order?.goal?this.input.order:null
    if(!current){
      this.input.autoTarget=null
      this.input.order=null
      u.route=null
    }
    if(target){
      if(!this.canFocus(target))return
      this.lockHero(null)
      this.input.autoStopped=false
      this.input.order={target,life:target.life}
    }else{
      // A click just inside a bank belongs to the nearest edge, even when
      // approaching from the other side. Deeper clicks prefer the near side.
      const goal=nearGround(point.x,point.y,.5)||{x:clamp(point.x),y:clamp(point.y)}
      const from=current?.queue.at(-1)?.goal||current?.goal||u
      const back=dir(goal,from)
      for(let i=0;i<20&&!open(goal.x,goal.y);i++)Object.assign(goal,shift(goal,back,.25))
      if(!open(goal.x,goal.y))return
      const path=groundRoute(from,goal)
      if(!path.length&&dist(from,goal)>1)return
      if(current){
        current.queue.push({goal,path,attackMove})
        return
      }
      u.route=path
      this.input.order={goal,queue:[],attackMove}
    }
    endRecall(u)
  }
  // Drawing can reuse the fog pass for this frame. Commands and simulation
  // steps omit the set so a change of vision takes effect between frames.
  canFocus(e,hidden){
    return targetable(e,this.time)&&e.team!==this.player.team&&!e.returning&&
      !(hidden?hidden.has(e):this.concealed(e,this.player.team))&&!(buildings(e)&&this.locked(e))
  }
  lockable(e,hidden){
    return !!this.player.hp&&!!e&&dist(this.player,e)<=lockRange&&this.canFocus(e,hidden)
  }
  portraitVisible(e,hidden){
    return this.settings.portraits!==false&&!!e?.hero&&this.lockable(e,hidden)
  }
  preciseTarget(offset){
    if(offset.fan)return directionTarget(this,offset)
    const x=this.player.x+offset.x,y=this.player.y+offset.y
    let best=null,distance=Infinity
    for(const e of this.units){
      if(e.team===this.player.team||!e.hp)continue
      const dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy
      if(d>distance||d>(buildings(e)||e.boss?9:2.2**2)||!this.lockable(e))continue
      if(d===distance&&best?.hero)continue
      best=e;distance=d
    }
    return best
  }
  lockHero(e){return this.lockTarget(e,'portrait')}
  // The avatar tutorial distinguishes a tap (one basic attack) from a
  // skill drag. A cycle or a precision lock alone is not a new attack.
  tapPortrait(target){return this.tapHero(target,'portrait')}
  tapHero(target,source){
    if(!target?.hero||source==='bar'&&!this.settings.tapHealthBars)return false
    if(this.lockedHero()===target){
      this.lockHero(null)
      return false
    }
    if(!this.lockTarget(target,source))return false
    const {player:u,input,time:t}=this
    if(input.preview||input.precision||input.bufferedSkill||u.recall||u.teleport||
       dist(u,target)>this.attackReach()||basicDeadline(u)>t+attackBuffer)return false
    // Reserve this exact hero and life for the next eligible simulation
    // step. A generic Attack press could select someone else in the gap.
    input.order=null
    this.reserveAttack(target,'basic',1/tickRate)
    return true
  }
  reserveAttack(target,mode,dt){
    const input=this.input
    input.bufferedAttack={target,life:target.life,lock:input.lock,mode,until:this.time+attackBuffer+dt}
  }
  canLock(e,source,hidden){
    if(source==='portrait')return this.portraitVisible(e,hidden)
    if(source==='bar'&&(!this.settings.tapHealthBars||!e?.hero))return false
    return this.lockable(e,hidden)
  }
  lockTarget(e,source='precise'){
    if(e&&!this.canLock(e,source))return false
    this.input.autoTarget=null
    if(e||this.input.lock)this.input.bufferedAttack=null
    this.input.lock=e?{target:e,life:e.life,source}:null
    if(e&&this.input.order?.target)this.input.order=null
    return true
  }
  lockedTarget(hidden){
    const lock=this.input.lock
    if(!lock)return null
    const {target}=lock
    if(lock.life===target.life&&this.canLock(target,lock.source,hidden))return target
    this.input.lock=null
    return null
  }
  lockedHero(){
    const target=this.lockedTarget()
    return target?.hero?target:null
  }
  attackReach(u=this.player,t=this.time){return attackRange(u,t)}
  attackMoveScan(){
    // The Ctrl preview and the next attack-move step must agree. An
    // out-of-range lock stays saved while we fight a closer enemy.
    const u=this.player,range=this.attackReach(),lock=this.lockedTarget()
    const target=lock&&dist(u,lock)<=range&&(!lock.buff||lock.aggro===u)
      ?lock:this.target(u,range,true)
    return {range,target}
  }
  followOrder(dt){
    const u=this.player,order=this.input.order,e=order.target
    if(e&&(e.life!==order.life||!this.canFocus(e))){this.input.order=null;return}
    if(order.attackMove&&!this.input.aiming&&!this.input.preview){
      // Scan only within attack range. Keep the original path and never
      // pursue a departing target or pull an unengaged camp along the way.
      const {target}=this.attackMoveScan()
      if(target){
        order.stuck=0
        this.input.focus=target
        this.attack(u,target)
        return
      }
    }
    const {skill}=order
    const reach=skill!=null?shape(u.hero,skill).reach:e&&this.attackReach()
    if(skill!=null){
      const distance=dist(u,e)
      if(distance>lockRange||e.invulnerable>this.time||u.cd[skill]>this.time||
         u.mana<u.hero.cost[skill]||u.recall||controlLock(u,this.time,'skill')){
        this.input.order=null
        return
      }
      if(distance<=reach){
        this.input.order=null
        this.cast(u,skill,null,null,order)
        return
      }
    }else if(e&&dist(u,e)<=reach){this.attack(u,e);return}
    const from=pos(u),budget=dt
    if(e)this.walkTo(u,e,dt,false,reach)
    else while(dt>1e-8){
      // A ground order has no attack radius. Reach the requested point
      // even for small corrections, then spend spare time on the next leg.
      if(dist(u,order.goal)>1e-7){
        dt=this.walkTo(u,order.goal,dt)
        if(dist(u,order.goal)>1e-7)break
      }
      if(!order.queue?.length){this.input.order=null;return}
      const next=order.queue.shift()
      order.goal=next.goal
      order.attackMove=next.attackMove
      order.stuck=0
      u.route=next.path
      // A fresh attack-move must scan before taking its first step.
      if(order.attackMove)return
    }
    order.stuck=dist(from,u)<.001?(order.stuck||0)+budget:0
    if(order.stuck>.5)this.input.order=null
  }
  stopAttacks(){
    this.input.bufferedSkill=null
    this.input.bufferedAttack=null
    this.input.autoTarget=null
    this.input.autoStopped=true
    this.player.lastStrike=null
    this.input.order=this.input.focus=null
    this.lockHero(null)
  }
  playerActions(dt,pressed,buffer){
    const u=this.player,input=this.input,t=this.time
    const moving=input.move.x||input.move.y
    if(input.autoTarget&&(pressed||moving||input.attack&&input.attackMode!=='basic'))input.autoTarget=null
    // Let a second finger use Last Hit or Tower while aiming. Keep its
    // reservation after release without enabling chase or idle attacks.
    if(input.precision&&!auxiliaryMode(input.attack?input.attackMode:buffer?.mode)){
      if(moving){input.order=null;this.walk(u,input.move,dt)}
      return
    }
    if(moving||input.attack)input.order=null
    if(input.order)return this.followOrder(dt)
    const range=attackRange(u,t)
    const gap=input.precision?0:this.settings.chase==='close'?2:this.settings.chase==='long'?5:0
    const emptyDash=pressed&&u.hero.id===193&&u.empowered>t&&input.attackMode==='basic'&&
      !input.lock&&!input.aiming&&!input.preview&&!u.recall
    // Resolve the stick and Attack before moving. Walking twice in a tick
    // cancels out opposite headings and doubles speed on aligned headings.
    if(moving&&input.attack&&this.settings.chaseWhenMove&&gap&&!input.aiming&&!input.preview&&
       !buffer&&basicReady(u,t)){
      const target=this.attackTarget(range)
      if(target){
        input.autoStopped=false
        input.focus=target
        return this.attack(u,target,null,input.attackMode??'basic')
      }
      if(!emptyDash){
        const next=this.attackTarget(range+gap)
        if(next){
          input.autoStopped=false
          input.focus=next
          return this.walkTo(u,next,dt,false,range)
        }
      }
    }
    if(moving)this.walk(u,input.move,dt)
    // Only a new press can reserve a swing. A held button continues to
    // use normal targeting, and releasing it never schedules another hit.
    if(buffer&&!pressed&&allowsSwing(input,buffer.mode)&&
       !input.aiming&&!input.preview&&!u.recall&&input.lock===buffer.lock&&
       buffer.until>=t&&(buffer.dash?u.empowered>t:buffer.life===buffer.target.life&&
       dist(u,buffer.target)<=range&&this.canFocus(buffer.target))){
      input.focus=buffer.target??null
      if(!basicReady(u,t))input.bufferedAttack=buffer
      else{
        input.autoStopped=false
        this.attack(u,input.focus,buffer.dash,buffer.mode??'basic')
      }
      return
    }
    if(input.attack){
      input.autoStopped=false
      input.focus=this.attackTarget(range)
      if(input.focus){
        const ready=basicDeadline(u)
        if(pressed&&!input.aiming&&!input.preview&&!basicReady(u,t)&&ready<=t+attackBuffer){
          this.reserveAttack(input.focus,input.attackMode,dt)
          return
        }
        return this.attack(u,input.focus,null,input.attackMode??'basic')
      }
      // An empty Blade Tempest attack follows the direction at the press.
      // A chase order, precision lock or specialized attack must not spend it.
      if(emptyDash){
        const {x,y}=moving?input.move:u.face
        const length=Math.hypot(x,y)
        if(length){
          const dash={x:x/length,y:y/length},ready=Math.max(u.next,u.busy)
          if(basicReady(u,t))return this.attack(u,null,dash)
          if(ready<=t+attackBuffer)input.bufferedAttack={dash,lock:input.lock,mode:input.attackMode,until:t+attackBuffer+dt}
        }
        return
      }
      // Without steering, hold Attack to approach even during recovery.
      if(!gap||moving||input.aiming||input.preview)return
      input.focus=this.attackTarget(range+gap)
      if(input.focus)this.walkTo(u,input.focus,dt,false,range)
      return
    }
    if(!this.settings.autoAttack||input.autoStopped||moving||input.aiming||input.preview||input.precision||u.recall||
       u.traceUntil>t||u.hiddenUntil>t||u.fade>t||brush(u)||!basicReady(u,t))return
    input.focus=this.attackTarget(range,true)
    if(input.focus)this.attack(u,input.focus)
  }
  auxiliaryTarget(mode,r=attackRange(this.player,this.time),lead=1,previews){
    const u=this.player,tower=mode==='tower'
    let best=null,distance=Infinity
    for(const v of tower?this.defenses:this.units){
      if(v.team===u.team||!v.hp||!matchesAttackMode(v,mode))continue
      const d=dist(u,v)
      if(d>r||!this.canFocus(v))continue
      if(v===this.input.hover)return v
      if(!best||(!tower&&v.hp<best.hp)||((tower||v.hp===best.hp)&&d<distance)){
        best=v;distance=d
      }
    }
    if(best?.kind==='minion'&&this.shots.length)return survivingLastHit(this,best,r,lead,previews)
    return best
  }
  attackTarget(r=attackRange(this.player,this.time),automatic=false){
    const u=this.player,{hover,attackMode}=this.input
    if(!automatic&&auxiliaryMode(attackMode))return this.auxiliaryTarget(attackMode,r,0)
    const heroesOnly=!automatic&&attackMode==='hero'
    const locked=heroesOnly?this.lockedHero():this.lockedTarget()
    if(locked){
      // Selecting a camp is not an attack command. Retaliate only once
      // the monster is fighting this hero, as with attack-move.
      if(automatic&&locked.buff&&locked.aggro!==u)return null
      return dist(u,locked)<=r?locked:null
    }
    const pinned=this.input.autoTarget
    if(pinned&&(automatic||attackMode==='basic')&&this.settings.autoAttack){
      const v=pinned.target
      if(pinned.life===v.life&&dist(u,v)<=r&&this.canFocus(v)&&(!automatic||!v.buff||v.aggro===u))return v
    }
    if(!automatic&&matchesAttackMode(hover,attackMode)&&dist(u,hover)<=r&&this.canFocus(hover))return hover
    return this.target(u,r,automatic,heroesOnly)
  }
  target(u,r,automatic=false,heroesOnly=false){
    // Unconfigured simulations can put a bot in the player slot. Keep
    // their lane and focus scoring separate from player preferences.
    if(u===this.player&&this.settings.target)return this.preferredEnemy(r,{attack:true,automatic,heroesOnly})
    let best=null,cost=Infinity
    // Bots can select their assigned camp and their lane's side objective.
    // Otherwise use the same spawn-ordered opponents as towers and minions.
    const neutral=u.hero&&!heroesOnly&&(u===this.player||u.camp||
      u.lane===0&&this.sprite.hp||u.lane===2&&this.falcon.hp)
    const candidates=neutral?this.units:this.laneEnemies(u.team)
    for(const v of candidates){
      if(heroesOnly&&!v.hero)continue
      if(automatic&&v.buff&&v.aggro!==u)continue
      const distance=enemyDistance(u,v,u,r,this.time)
      if(distance<0)continue
      if(v.buff&&u!==this.player&&u.camp!==v&&!(v.sideObjective&&u.hero&&u.lane===(v===this.sprite?0:2)))continue
      // A worse score cannot win, so avoid scanning every vision source
      // for it. Siege units still prefer any exposed structure in range.
      const structure=buildings(v)
      const siegeTarget=u.siege&&structure&&distance<=u.range
      const d=distance+(v.hero?(u.hero?-3-focusBonus(this,u,v):4):0)
      if(!siegeTarget&&d>=cost)continue
      if(structure&&this.locked(v)||this.concealed(v,u.team,null,u))continue
      if(siegeTarget)return v
      best=v;cost=d
    }
    return best
  }
  cue(u,key){
    this.recordSound?.(u,key)
    if(!this.onSound)return
    const mix=acoustics(this,u)
    if(mix)this.onSound(key,mix.volume*(u===this.player?1:.55),mix.pan)
  }
  sample(list){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
    return list[Math.floor(this.seed/4294967296*list.length)]
  }
  warn(u,p,radius,delay){
    const warning={...pos(p),radius,team:u.team,at:this.time+delay,seen:new Map()}
    this.warnings.push(warning)
    return warning
  }
  effect(kind,p,end,color,duration,r=1,text=''){
    const effect={kind,p:pos(p),end:pos(end),color,start:this.time,duration,r,text}
    this.fx.push(effect)
    return effect
  }
  // Pass null for an effect that has already detached from its caster.
  later(u,delay,fn){this.queue.push({u,life:u?.life,at:this.time+delay,fn})}
  damageBlocked(v,physical=true){
    return this.practice?.guard.has(v)||v.teleportGuards||v.invulnerable>this.time||physical&&v.immune>this.time
  }
  hurt(u,v,damage,magic=false,pure=false,secondary=false,cause='Basic attack',critical=false,shot,basic=cause==='Basic attack'||!!shot?.hammer){
    if(u.retired)return
    if(v.buff){
      if(!u.hero||v.returning)return
      drawAggro(v,u,this.time)
      if(v.wild)for(const mate of v.wild.pack)if(mate!==v&&mate.hp&&!mate.returning)drawAggro(mate,u,this.time)
      damage*=bossMultiplier(u,v,this.time)
    }
    if(u.hero?.id===123&&u.enchant>this.time&&!secondary&&!magic&&!buildings(v))pure=true
    if(!alive(v)||this.winner!==null)return
    const showHit=u===this.player||v===this.player
    if(this.damageBlocked(v,!pure&&!magic)){
      if(showHit&&damage>0)combatNumber(this,v,damage,'immune')
      return
    }
    if(u.buff&&v.jungle&&!pure)damage*=.75
    if(u.hero&&v.hero&&u.team!==v.team)u.heroCombat=v.heroCombat=this.time
    if(u.hero)u.lastFight=this.time
    if(v.hero)v.lastFight=this.time
    if(!pure)damage=adjustedDamage(this,u,v,damage)
    if(buildings(v)){
      if(this.locked(v))return
      if(damage>0)v.underAttackUntil=this.time+2
      if(onPath(this,u))damage*=1.1
      if(u.tempest&&v.kind==='tower'&&u.disrupted!==v){
        u.disrupted=v;v.stun=Math.max(v.stun,this.time+5)
        this.effect('ring',v,v,'#96e7ff',.7,3)
      }
      if(!covered(this,v))damage*=unsupportedDamage
      if(v.kind==='tower')damage*=1-towerPenalty(this,u,v)
      if(v.shield){
        const block=Math.min(v.shield,damage)
        v.shield-=block;damage-=block
        if(showHit)combatNumber(this,v,block,'plate')
        if(!v.shield)this.breakTowerShield(v)
      }
    }
    if(v.hero&&u.hero&&targetable(u,this.time)){
      for(const d of this.defenses)if(d.team===v.team&&alive(d)&&dist(d,v)<=d.range&&dist(d,u)<=d.range&&!d.focus?.hero){
        d.focus=u;d.focusAt=this.time;d.chain=0
      }
    }
    if(u.kind==='tower')damage*=towerHitScale(v)
    const t=this.time
    if(u.hero?.id===117&&!buildings(v)&&!(v.stoneUntil>t||v.indomitable>t)&&this.sample([true,false])){
      v.petrifiedUntil=t+.75*controlDuration(v,t);disable(this,u,v,v.petrifiedUntil);v.stoneUntil=t+8
    }
    if(v.dagger?.owner===u&&v.dagger.life===u.life&&v.dagger.until>t&&!v.dagger.triggered){
      v.dagger.triggered=true
      if(!(v.indomitable>t))disable(this,u,v,t+controlDuration(v,t))
      if(alive(u))restore(this,u,v.dagger.heal)
    }
    if(u.hero?.id===152){
      u.combatUntil=t+iceRecharge
      damage+=frozenBonus(u,v,t)
    }
    if(!pure&&u.hero&&v.hero&&u.team!==v.team)damage*=1-towerPenalty(this,u)
    if(v.boots===1421&&!magic&&!pure)damage*=1-.06*bootScale(v)
    if(v.armorUntil>t&&!pure)damage=Math.max(0,damage-armorBlock(v))
    if(!pure&&!buildings(u)&&(v.baseDefense||v.bonus||v.auraDefense||v.wardEnd>t||v.arena?.until>t))
      damage*=defenseMultiplier(u,v,t,magic,secondary)
    if(u.hero?.id===105&&alive(u)){
      gainSpirit(u,8,t)
      u.combatUntil=this.time+5
    }
    if(v.hero?.id===105){
      v.combatUntil=this.time+5
      if(!pure)damage*=1-spiritReduction(v)
    }
    if(u.stormUntil>t)u.refreshStorm=t+5
    if(v.hero){
      if(magic&&!pure&&v.defenseItems){
        refreshVeil(v,t)
        if(v.veil){
          const absorbed=Math.min(v.veil,damage)
          v.veil-=absorbed;damage-=absorbed
        }
      }
      if(u===this.storm)v.wounded=t+5
      if(v.stormUntil>t){
        v.refreshStorm=t+5
        const absorbed=Math.min(v.stormShield,damage)
        v.stormShield-=absorbed;damage-=absorbed
      }
      cancelPortal(this,v)
      endRecall(v);v.recoverUntil=0
      if(v.rescue&&v.rescueUntil>t){
        const saved=Math.min(v.rescue,damage)
        damage-=saved;v.rescue-=saved
        support(this,v.rescuer,v,saved,'shield')
      }
      if(v.lightUntil>t&&v.lightShield){
        const saved=Math.min(v.lightShield,damage)
        v.lightShield-=saved;damage-=saved
        support(this,v.lightSource,v,saved,'shield')
      }
      if(v.bloodUntil>t){
        const absorbed=Math.min(v.furyShield,damage)
        damage-=absorbed;v.furyShield-=absorbed
      }
      if(v.iceUntil>t){
        const absorbed=Math.min(v.iceBarrier,damage)
        damage-=absorbed;v.iceBarrier-=absorbed
      }
      if(v.manaShieldUntil>t){
        const absorbed=Math.min(v.manaShield,damage)
        damage-=absorbed;v.manaShield-=absorbed
      }
      const block=Math.min(v.shield,damage)
      v.shield-=block;damage-=block
      if(v.spinBarrier)v.spinBarrier=Math.max(0,v.spinBarrier-block)
      if(block&&!v.shield&&v.hero.id===142&&v.indomitable===v.shieldUntil)
        v.indomitable=Math.max(v.preBeamImmunity||0,v.purifyUntil||0)
      if(v.hero.id===152){
        v.combatUntil=t+iceRecharge
        if(block&&!magic&&!pure&&!buildings(u))chill(v,u,t)
        if(block&&!v.shield)burstIce(this,v)
      }
      if(damage>=v.hp&&curtainReady(v,t)){
        darkCurtain(v,t)
        damage=Math.max(0,v.hp-1)
      }
      // Only actual HP loss to enemy heroes or defenses interrupts the
      // pickup. The roaming equipment grant has its own duration.
      if(damage>0&&u.team!==v.team&&(u.hero||buildings(u)))v.dewUntil=0
      if(u.hero&&damage>0){
        const hit=Math.min(v.hp,damage)
        u.damage+=hit
        recordFight(u,'damage',t)
        // Hero IDs are unique within each team. Count HP lost after absorption,
        // excluding overkill, exactly as in the team damage totals.
        const split=u.damageTo[v.hero.id]??=[0,0,0]
        const type=pure?2:magic?1:0
        split[type]+=hit
        if(this.practice)recordPracticeHit(this,u,v,hit,type)
        contribute(this,u,v,hit)
      }
    }
    if(u.hero?.id===193)u.combatUntil=t+5
    if(v.hero?.id===193)v.combatUntil=t+5
    if(v.hero?.id===184&&damage>0)triggerHymn(this,v)
    const dealt=Math.min(v.hp,damage)
    if(v.kind==='base'&&dealt>0)engageCrystal(v,t)
    if(v.boss&&dealt>0){
      recordPitDamage(v,u.team,dealt)
      if(u===this.player)v.playerHit=t
    }
    if(v===this.player&&dealt>0)incoming(this,u,dealt,pure?'true':magic?'magic':'physical',shotLabel(shot)??cause,critical)
    if(v.flux?.until>t+1e-8)v.flux.damage+=dealt
    if(u.hero&&buildings(v))u.structureDamage+=dealt
    if(v.hero&&u.hero&&dealt>0){
      v.taken+=dealt
      recordFight(v,'taken',t)
    }
    v.hp=Math.max(0,v.hp-damage)
    if(dealt>0&&v.hp)recordHurt(v,t)
    if(dealt>0&&v.hp&&v.buff){
      rememberCampHit(this,u,v)
      if(v===this.falcon)alertFalcon(v,t)
    }
    // Keep flinches visual. A rapid multi-hit should finish one reaction.
    if(dealt>0&&v.hp&&(v.skin||v.buff)&&!(v.stun>t)&&!(v.recoilAt+.38>t)){
      v.recoilAt=t
      v.recoilPower=u.hero?1:.5
    }
    if(v.hero&&dealt>0){
      recordLoss(v,t,dealt)
      damageTaken(this,v,u,dealt,cause)
    }
    if((u.weapons||u.defenseItems)&&!secondary&&dealt>0)gearHit(this,u,v,cause)
    if(u.weapons&&!secondary&&dealt>0)maim(u,v,t,cause)
    if(u.magicItems&&dealt>0&&!secondary&&!buildings(v))magicHit(this,u,v,cause)
    if(v.hero&&dealt>0&&v.hp){
      if(manaShield(v,t)){
        clearDread(v);clearSlows(v);clearControl(v)
      }
      defenseHit(this,v,u,dealt)
      punisher(v,t)
      if(u.weapons?.has(11210)&&!secondary)applyImperil(v,t,11210)
    }
    if(v.kind==='tower'&&damage>0&&v.hp)this.cue(v,'tower-damage')
    if(v.tier===3&&matchSecond(this.time)<plateWindow&&v.hp){
      const plates=Math.floor(4*(v.max-v.hp)/v.max)
      if(plates>v.plates){
        this.cue(v,v.team?'tower-generate-red':'tower-generate-blue')
        v.shield=(plates-v.plates)*v.max*.25;v.shieldAt=this.time;v.decayAt=this.time+1;v.plates=plates
      }
    }
    if(showHit){
      const type=pure?'true':magic?'magic':v.kind==='tower'?'tower':'physical'
      combatNumber(this,v,damage,type,critical&&type!=='tower')
    }
    if(u.hero&&(!secondary||shot?.arrows&&!shot.secondary)&&!pure&&dealt>0&&alive(u)&&!buildings(v)){
      const leech=magic?magicDrain(u,t):basic?attackDrain(u,t):skillDrain(u)
      if(leech&&shot?.drainGroup)shot.drainGroup.min=Math.min(shot.drainGroup.min,dealt*leech)
      else if(leech)restore(this,u,dealt*leech)
    }
    if(u.vanguard&&!buildings(v)&&!(v.indomitable>t))v.slow=t+controlDuration(v,t)
    if(!secondary&&u.reign>t+1e-8&&u.boltReady<=t)this.later(u,.01,()=>lightning(this,u,v))
    if(alive(v)){
      if(u.jungle&&!pure&&!secondary&&damage>0)startHunt(this,u,v)
      if(u.fury>t&&!pure&&!secondary&&!buildings(v))this.hurt(u,v,v.max*.02,false,true,false,'Fury')
      return dealt
    }
    if(v.hero){
      v.skyUntil=v.daybreakUntil=v.maimSlow=0
      v.maimed=null
      finishDome(v,t)
      v.manaShield=v.manaShieldUntil=v.excaliburUntil=0
      v.moonRise=v.rewardLeft=v.purgeUntil=0
      resetDefense(v)
      v.master=v.punisherHeal=null
      v.sparks=v.masterSpeedUntil=v.curtainUntil=0
    }
    v.hunters=null;v.rescue=v.rallyUntil=0;v.link=null;v.rallyEnd=0
    if(v===this.player||v===this.input.order?.target)this.input.order=null
    // Keep the visible form for its final animation, independent of combat buffs.
    if(v.hero||v.buff||v.skin)v.defeat={at:t,x:v.x,y:v.y,armored:v.armorUntil>t,legacy:v.legacyUntil>t,visible:!this.concealed(v,this.player.team)}
    if(v.monsterStrike)v.monsterStrike=null
    v.purifyUntil=v.rageUntil=v.guardUntil=v.weakenedUntil=v.sprintUntil=0
    v.pitSunder=v.pitWeakness=0
    if(v===this.player||v===this.input.lock?.target)this.input.lock=null
    clearDread(v)
    clearSlows(v)
    v.wingSpeed=0
    if(v.hero?.id===142)v.beam=v.busy=0
    if(v.hero?.id===129){
      v.dianMotion=null;v.rageEnd=v.rage=v.rush=v.outburst=v.fury=v.empowered=0
      v.range=v.hero.range
    }
    v.excalibur=v.chargeDash=v.sweepDash=null
    v.halberdSlash=v.halberd=v.arena=null;v.enchant=0
    v.oak=v.vault=null;v.vaultSpeed=v.stormStrike=0
    v.magma=v.tremor=null;v.ramHits=v.nextBolt=v.winds=0
    clearControl(v)
    v.songEnd=v.tuneEnd=v.wardEnd=v.healPulse=v.hymn=0;v.recipient=null
    v.charge=v.valiantUntil=v.whirlUntil=0
    v.holyMark=null
    v.hourglass=0
    if(v.hero?.id===112)resetBarrage(v)
    v.baseGuardUntil=v.smiteSpeed=0;v.chastiseUntil=0;v.multi=v.shotReady=0
    v.star=null;v.chargingAt=null;v.willUntil=0;v.stacks=0
    v.lightningDash=v.thunderWindup=null;v.thunderUntil=v.thunderHit=0
    if(v.hero?.id===537)v.range=v.hero.range
    v.volley=null;v.wingFinish=null;v.resolve=0;v.legacyUntil=0;v.rising=0
    // The remaining pulses stop with Garuda, and so does their warning.
    if(v.hero?.id===110)for(const f of this.fx)if(f.kind==='formation'&&f.owner===v)f.duration=0
    v.flux=null;v.bomb?.explode()
    if(v.armorHealth){v.max-=v.armorHealth;v.armorHealth=0;v.armorUntil=0}
    if(v.hero?.id===167){v.double=v.leap=v.staffDash=null;v.shroud=v.leapSpeed=v.shroudSpeed=v.empowered=0}
    v.mechSpin=v.mechJump=v.claw=null
    v.overcharge=0
    if(v.hero?.id===114)v.slam=0
    clearQuake(this,v)
    v.hurricane=v.hammerDash=null
    v.earth=v.spinBarrier=v.hammer=0
    if(v.hero?.id===193)v.empowered=0
    v.blade=v.tempestDash=null;v.summoning=v.brand=0;v.fan=null;v.meteorUntil=v.breeze=0
    cancelTeleport(v)
    v.dewUntil=v.sharedDewUntil=0
    v.life++;this.reveal(v);v.shadowSpeed=v.fadeSpeed=0;v.dagger=null;v.double=v.strike=null;v.captivated=0;v.burningUntil=0;v.blazeUntil=0;v.mark=null;v.burn=null
    if(v.boss||buildings(v)){
      const name=v.boss?bossName(v):v.kind==='base'?'Crystal':['','High ground tower','Inner tower','Outer tower'][v.tier]
      const event={time:this.time,team:u.team,name,lane:v.lane,by:attacker(u)}
      if(v.boss)awardSteal(this,u,v,event)
      this.objectives.push(event)
    }
    if(v.buff){
      shareHunt(this,u,v)
      if(v.sideObjective)return claimSide(this,u,v)
      if(v.wild)return claimWild(this,u,v)
      this.cue(v,v.buff+"-dead")
      if(v.boss)return claimBoss(this,u,v)
      v.deadUntil=this.time+v.respawn
      v.aggro=null
      const earned=payCamp(this,u,v)
      if(alive(u)){
        restore(this,u,225)
        u[v.buff]=this.time+golemBuffDuration
        if(u===this.player)this.notice((v.buff==='azure'?'Azure':'Crimson')+' Golem · +'+earned+' gold')
      }
      return
    }
    if(v.kind==='base'){this.winner=u.team;return}
    if(v.hero){
      if(beginSanctuary(v,t)){
        if(v.revives===2)spentSanctuary(v)
        return dealt
      }
      if(v.summonUntil)deployNearest(this,v)
      v.spirit=0;v.deaths++
      v.deadUntil=t+(this.practice?6+v.level:respawnDelay(t))
      const {killer,contributors,payouts}=awardDefeat(this,v,u)
      if(killer?.dome&&killer.skyUntil>t)killer.skyUntil=advanceTime(t,3)
      if(killer||!u.buff)this.score[killer?.team??u.team]++
      for(const buff of ['azure','crimson']){
        if(killer&&alive(killer)&&v[buff]>this.time)killer[buff]=this.time+golemBuffDuration
        v[buff]=0
      }
      const event=recordDefeat(this,killer,v,u,contributors,payouts)
      fightDefeat(this,killer,v,event,contributors)
      if(event.aceTeam===v.team)considerSurrender(this,v.team)
      for(const h of this.heroes)if(h.team===killer?.team&&(h===killer||h.hp&&dist(v,h)<17))awardXP(this,h,160)
      return
    }else if(v.kind==='tower'){
      v.destroyedAt=t
      this.cue(v,'tower-dead')
      for(const m of this.enemies(v,v.range))if(m.kind==='minion'){
        m.siegeSlow=this.time+3;m.siegeSpeed=1-.3*(4-v.tier)
      }
    }
    if(v.kind==='minion')return rewardMinion(this,u,v)
    if(v.kind==='tower')for(const a of this.heroes)if(a.team===u.team){
      if(a===this.player)this.cue(a,'large')
      a.gold+=towerGold(v.tier,a===u)
      awardXP(this,a,65)
    }
    if(v.kind==='tower'&&v.tier===1)considerSurrender(this,v.team)
  }
  attack(u,v,emptyDash,manualMode){
    if(u.teleport||u.mechSpin&&!(u.slam>this.time)||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.mechJump||u.claw)return
    if(u.hurricane||u.hammerDash||u.quake||u.halberd||!basicReady(u,this.time))return
    const t=this.time
    if(emptyDash){
      if(v||u!==this.player||u.hero.id!==193||!(u.empowered>t))return
    }else if(!v||!targetable(v,t))return
    if(u.traceUntil>t)breakStealth(u,t)
    if(u.kind==='base')engageCrystal(u,t)
    if(u.hero)exposeAttack(this,u,v)
    u.leap=null
    // Two units on the same spot have no direction between them.
    const facing=emptyDash||dir(u,v)
    if(facing.x||facing.y)u.face=facing
    endRecall(u)
    if(u.hero?.id===153)this.reveal(u)
    const rate=u.hero?attackRate(u,t):null
    const punch=u.hero?.id===537&&inPunchRange(u,v,t)
    const barrage=u.hero?.id===112&&barrageReady(u,t)
    if(u.skin)beginLaneSwing(u,t)
    if(u.buff||u.skin){
      if(!u.skin){
        u.swing=u.attackAt!=null&&(t-u.attackAt<3||t<=u.next+1/30)?u.swing+1:0
        if(u.kind==='golem'||u.kind==='wild')u.interval=campAction(u.buff,u.swing).duration/1000
      }
      u.attackAt=t
    }
    const interval=barrage?strafeDuration(rate):u.hero?attackInterval(u.hero.id,rate):unitAttackInterval(u,t)
    u.next=nextAttackAt(this,u,v,punch?punchInterval(interval):interval)
    u.action='Atk1'
    // Preserve each clip's contact frame as the attack speeds up or slows
    // down. Dashes and Luban's barrage have their own movement or pulse clock.
    const timed=u.empowered>t||u.charge>t
    const recovery=rangedTiming[u.hero?.id]?.recovery??500
    const duration=u.hero&&!timed ? recovery/(1000*rate) : .5
    u.busy=barrage?u.next:u.hero?Math.min(t+duration,u.next):t+duration
    if(emptyDash){
      u.attackAt=t
      u.swing=-1
      u.lastStrike=null
      return beginTempest(u)
    }
    if(u.hero){
      provokeWave(this,u,v)
      if(this.practice)comboAction(this,u,'A')
      const sequence=basicAttacks(u.hero.id)
      u.swing=nextSwing(u,t,sequence)
      u.attackAt=t
      if(u===this.player){
        u.lastStrike={target:v,life:v.life,until:t+.35,lock:this.input.lock,mode:manualMode??this.input.attackMode}
        // Carry an intentional basic attack past the end of the windup.
        // Idle attacks, auxiliary buttons and attack-move never set a pin.
        if(manualMode==='basic'&&this.settings.autoAttack)this.input.autoTarget=u.lastStrike
      }
      u.weaponRoll=weaponRoll(u,t)
      u.action=sequence[u.swing]
      if(u.hero.id===538){
        u.yingAim=Math.atan2(u.face.x,u.face.y)
        u.yingMoving=!!u.moving
      }
    }
    if(u.hero?.id===538&&spearCount(u,t))return spearAttack(this,u,v,rate)
    if(buildings(u))u.attackAt=t
    if(u.kind==='tower')this.cue(u,'tower-attack')
    if((u.hero&&u.hero.id!==537)||u.buff&&!u.wild)this.cue(u,(u.buff||u.hero.id)+'-attack')
    if(u.hero?.id===174)dryadAttack(this,u,v)
    if(u.hero?.id===114&&u.slam>t)return slamMech(this,u)
    if(u.hero?.id===112&&suppress(this,u,rate))return
    let power=basePower(u,t)
    if(u.hero?.id===110)return keenFeathers(this,u,power)
    if(u.hero?.id===537)return thunderAttack(this,u,v,power,rate)
    if(buildings(u)&&v.hero){
      power*=shotMultiplier(u)
      u.chain=(u.chain||0)+1
    }
    if(u.hero?.id===152&&iciclesReady(u)){
      u.action='Atk3'
      for(const n of icicles.keys())this.shots.push(rangedShot({u,v,life:v.life,roll:u.weaponRoll,
        ...pos(u),damage:iceDamage(u,60,.12),ice:true,offset:n-1}))
      return
    }
    const cleave=u.hero?.id===129&&u.empowered>t,valiant=u.charge>t
    const empowered=u.empowered>t
    let hammer,staffMark,ramHits,swingPower,critical=false
    if(u.hero){
      const result=strike(this,u,v,power)
      swingPower=result.swingPower
      power=result.power;critical=result.critical;u.critCharge=result.charge
      if(u.hero.id===169)return bowAttack(this,u,v,result)
      if(result.hammer)u.action='Atk3'
      else if(critical&&criticalClips.has(u.hero.id))u.action='Atk4'
      if(u.hero.id===105)ramHits=heavyStrike(u,v,critical)
      if(cleave)u.empowered=0
      if(result.hammer){
        u.hammer=0
        hammer={damage:result.hammer,slow:hammerSlow(u)}
      }
      if(u.hero.id===167)staffMark=staffAttack(u,v,t)
    }
    if(u.boss||u.kind==='golem'||u.kind==='wild'){
      u.monsterStrike=monsterStrike(u,v,power)
      return
    }
    const shot={u,v,life:v.life,roll:u.weaponRoll,hammer,staffMark,ramHits,swingPower,valiant,empowered,critical,sourceLife:u.life,...pos(u),damage:power,speed:u.range>4?30:55}
    if(u.kind==='tower'){
      // Keep the release tier after a retarget or the tower's destruction.
      shot.towerStage=v.hero?Math.min(2,u.chain-1):0
      shot.towerAt=t
      shot.flyAt=t+towerCharge
      shot.speed=towerSpeed
      shot.height=3
      shot.towerPath=[]
    }
    if(u.skin&&u.kind==='minion')windup(shot)
    if(cleave)beginCleave(this,u,v,shot)
    else if(u.hero?.id===193&&empowered)beginTempest(u,shot)
    else{
      if(u.hero&&u.hero.range>4)rangedShot(shot)
      else if(u.hero){
        prepareMelee(shot,rate)
        if(valiant)chargeStrike(this,shot)
      }
      this.shots.push(shot)
    }
  }
  canUpgrade(u,i){
    if(u.points<1||!Number.isInteger(i)||i<0||i>2)return false
    return u.ranks[i]<maxRank(u.level,i)
  }
  upgrade(u,i,automatic=false){
    if(!this.canUpgrade(u,i))return false
    u.points--;u.ranks[i]++
    if(u.points&&!automatic)u.autoAt=skillDeadline(this.time)
    if(u===this.player)this.notice(u.hero.skills[i][0]+' · Rank '+u.ranks[i])
    return true
  }
  suggestedSkill(u){
    if(u.points)return nextSkill(u.ranks,u.level,u.skillOrder||defaultOrder)
  }
  autoUpgrade(u){
    while(u.points>0){
      const i=this.suggestedSkill(u)
      if(i===undefined)break
      this.upgrade(u,i,true)
    }
  }
  canRecast(u,i){
    return !!recastMode(u,i,this.time)
  }
  cooldown(u,i){return skillCooldown(u,i,this.time)}
  flashAim(u,aim){
    if(aim&&(aim.x||aim.y))return aim
    if(u!==this.player)return u.face
    const mode=this.settings.flashAim
    const facing=u.claw?.face||u.halberdSlash?.dir||u.hurricane?.face||
      (u.volley?.end>this.time?u.volley.direction:u.face)
    const slot=mode==='smart'?pendingFlashSkill(this,u):null
    if(slot!=null){
      const radius=flashSearchRange(u,slot)
      const lock=this.lockedHero()
      const target=lock&&!(lock.invulnerable>this.time)&&dist(u,lock)<=radius?lock:
        this.preferredEnemy(radius,{heroesOnly:true})
      if(target&&dist(u,target)>0)return dir(u,target)
    }
    const move=this.input.move
    if(mode==='move'&&(move.x||move.y))return unit(move.x,move.y)
    return facing
  }
  useCommon(u,aim){
    const t=this.time,key=u.common
    if(!canUseCommon(this,u))return false
    const skill=commonSkills[key]
    if(!skill)return false
    let cooldown=commonCooldown(u,t)
    switch(key){
      case 'teleport':
        if(!beginTeleport(this,u,aim?.destination,commonCooldown(u,t,true)))return false
        break
      case 'flash':{
        const dest=flashLanding(u,this.flashAim(u,aim))
        if(!dest){
          if(u===this.player)this.notice('No room to Flash')
          return false
        }
        const slot=pendingFlashSkill(this,u)
        this.effect('flash',u,u,'#ffe196',10/30)
        Object.assign(u,dest)
        turnFlashSkill(this,u,slot)
        this.effect('flash',u,u,'#ffe196',10/30).arrival=true
        break
      }
      case 'smite':{
        const target=smiteTarget(this,u,aim)
        if(!target){
          if(u===this.player)this.notice(aim?.smiteUnit?'Target unavailable':u.jungle?'No target in range':'No monster or minion in range')
          return false
        }
        this.effect('smite',target,target,'#fff199',51/60,2)
        exposeAttack(this,u,target)
        this.hurt(u,target,smiteDamage(u,target),false,true,false,u.jungle?'Smite Aura':'Smite')
        if(target.hero){
          u.smiteSpeed=advanceTime(t,skill.duration)
          if(alive(target)&&!(target.indomitable>t))target.smiteSlow=advanceTime(t,skill.duration*controlDuration(target,t))
        }else if(alive(target)&&!target.boss)disable(this,u,target,advanceTime(t,1))
        break
      }
      case 'heal':
        for(const v of healTargets(this,u)){
          restore(this,v,.15*v.max,u)
          v.healSpeed=advanceTime(t,2)
          this.healingPulse(v,'heal',2)
        }
        break
      case 'execute':{
        const refund=commonCooldown(u,t,true)
        const targets=areaTargets(this,u)
        if(!targets.length){
          if(u===this.player)this.notice('No injured enemy hero in range')
          return false
        }
        this.effect('ring',u,u,'#ff9950',14/30,skill.radius).areaSpell=key
        for(const v of targets){
          exposeAttack(this,u,v)
          this.hurt(u,v,executeDamage(v),false,true,false,'Execute')
          if(!alive(v)&&!v.sanctuary)cooldown=refund
        }
        break
      }
      case 'sprint':
        clearSlows(u)
        u.sprintUntil=advanceTime(t,skill.duration)
        this.effect('ring',u,u,'#ffbf68',.35,2).buffSpell=key
        break
      case 'stun':{
        const cast=areaTargets(this,u)
        for(const v of cast){
          exposeAttack(this,u,v)
          const duration=controlDuration(v,t)
          disable(this,u,v,advanceTime(t,.75*duration),'stun',cast)
          v.slow=Math.max(v.slow,advanceTime(t,duration))
          endRecall(v)
          cancelPortal(this,v)
        }
        this.effect('ring',u,u,'#7acaff',.35,skill.radius).areaSpell=key
        break
      }
      case 'frenzy':
        u.rageUntil=advanceTime(t,skill.duration)
        this.effect('ring',u,u,'#ff7653',.35,2).buffSpell=key
        break
      case 'intimidate':
        u.guardUntil=advanceTime(t,4)
        for(const v of areaTargets(this,u)){
          exposeAttack(this,u,v)
          v.weakness=v.intimidatedUntil>t?.125:.25
          v.intimidatedUntil=advanceTime(t,5)
          v.weakenedUntil=advanceTime(t,4)
        }
        this.effect('ring',u,u,'#acaaff',26/30,skill.radius).areaSpell=key
        break
      case 'disrupt':{
        const d=disruptTarget(this,u)
        if(!d){
          if(u===this.player)this.notice('No structure in range')
          return false
        }
        const duration=disruptDuration(this,u,d)
        d.disruptUntil=advanceTime(t,90)
        if(d.team===u.team){
          fortifyStructure(d,t,duration)
        }else{
          exposeAttack(this,u,d)
          d.stun=advanceTime(Math.max(d.stun,t),duration)
          d.disabledBySpellUntil=d.stun
        }
        break
      }
      case 'cleanse':{
        const until=advanceTime(t,skill.duration)
        clearDread(u)
        u.bomb?.explode()
        clearSlows(u)
        clearControl(u)
        Object.assign(u,{weakenedUntil:0,pitWeakness:0,pitSunder:0,dagger:null,burn:null,hunters:null,holyMark:null,mark:null,captivated:0,burningUntil:0,
          imperil:0,imperilItem:null,wounded:0,
          purifyUntil:until,indomitable:Math.max(u.indomitable||0,until)})
        this.effect('ring',u,u,'#abedff',.5,3).buffSpell=key
        break
      }
      default:return false
    }
    endRecall(u)
    u.commonDuration=cooldown
    u.commonReady=advanceTime(t,cooldown)
    if(skill.audio)this.cue(u,key)
    return true
  }
  tapTarget(i,spec,direct,origin){
    const u=this.player,id=u.hero.id
    const sunArrow=id===169&&i===2
    const heroesOnly=sunArrow||direct&&(id===166||id===174)
    // A ground circle can clip a unit beyond its center's travel limit.
    // Free dashes keep their heading assistance even across a gap.
    const radius=sunArrow?30:directionalDash(u,i,this.time)?16:
      Math.min(16,spec.reach+(!direct&&spec.kind==='area'?spec.width:spec.front??0))
    return this.preferredEnemy(radius,{heroesOnly,direct,allowBuildings:id===114,origin})
  }
  // Health priorities compare heroes first. Use distance to break a tie
  // (especially two full HP bars) and for the non-hero fallback.
  preferredEnemy(radius,{attack=false,automatic=false,heroesOnly=false,direct=false,allowBuildings=attack,origin=this.player}){
    const u=this.player,mode=this.settings.target
    const preferHero=direct||mode!=='near'
    let best=null,cost=Infinity,nearest=Infinity
    for(const v of this.units){
      if(!v.hero&&(heroesOnly||preferHero&&best?.hero))continue
      if(!attack&&v.invulnerable>this.time||automatic&&v.buff&&v.aggro!==u)continue
      const distance=enemyDistance(u,v,origin,radius,this.time)
      if(distance<0)continue
      const score=v.hero&&mode==='weak'?v.hp/v.max:v.hero&&mode==='absolute'?v.hp:distance
      // Only check sight and tower eligibility if this unit could win.
      const promote=preferHero&&v.hero&&!best?.hero
      if(!promote&&(score>cost||score===cost&&distance>=nearest))continue
      if(buildings(v)&&(!allowBuildings||this.locked(v))||this.concealed(v,u.team))continue
      best=v;cost=score;nearest=distance
    }
    return best
  }
  // Resolve from the original gesture. A stationary hold has no explicit
  // aim, even while its indicator follows a moving enemy.
  resolveCast(u,i,aim=null,portrait=null,selection=null,move=this.input.move){
    const t=this.time,id=u.hero.id
    if(portrait&&(u!==this.player||!this.portraitVisible(portrait)))return {error:'Target unavailable'}
    if(u===this.player&&!aim&&!portrait&&this.settings.dashAim==='move'&&directionalDash(u,i,t)){
      if(move.x||move.y)aim=unit(move.x,move.y)
    }
    const chosen=u===this.player?(portrait||this.lockedHero()):null
    const switchable=indicatorSlot(id)===i
    const leap=targetedLeap(id,i),direct=switchable||leap
    const useLock=chosen&&direct&&(portrait||!aim||!leap)
    if(useLock&&(dist(u,chosen)>shape(u.hero,i).reach||chosen.invulnerable>t)){
      return {error:'Target unavailable'}
    }
    const origin=sweepOrigin(u,i)??u
    // Both sources are already validated. Hiding portrait buttons must
    // not disable a hero lock acquired with the precision wheel.
    const lockedAim=chosen&&(portrait||!aim||useLock)
    if(lockedAim)aim={...dir(origin,chosen),distance:dist(origin,chosen)}
    // Daji's ultimate samples a fresh eligible target for every heart.
    const hearts=id===109&&i===2
    let target,indicator
    const spec=id===538&&i===2?ultimateShape(u,t):shape(u.hero,i)
    // A highlighted drag, its queued cast and the subsequent approach
    // refer to one enemy life. A new occupant cannot inherit the cast.
    if(selection&&(!direct||u!==this.player||i!==selection.skill||useLock||
        !selection.target||selection.life!==selection.target.life))return {error:'Target unavailable'}
    // A leap follows its marked victim within reach. Only the original
    // pick or a fresh gesture should rank enemies by distance to the cursor.
    if(selection&&(!aim||leap)){
      target=selection.target
      if(!this.canFocus(target)||target.invulnerable>t||dist(u,target)>spec.reach||
         buildings(target)||(id===166||id===174)&&!target.hero)return {error:'Target unavailable'}
      aim=dir(u,target)
    }
    else if(lockedAim&&!hearts)target=chosen
    // A bare direction (e.g. a scripted cast) carries no cursor position.
    // Only a fan can use it without a distance or wheel displacement.
    else if(switchable&&u===this.player&&aim&&
        (aim.distance!=null||aim.fraction!=null||this.settings.skillIndicator==='fan')){
      indicator=skillIndicator(this.settings.skillIndicator,aim,spec.reach)
      target=directionTarget(this,indicator,true,selection?.target)
      if(!target)return {indicator,error:id===174?'No enemy hero in range':'No enemy in range'}
      if(dist(u,target)>spec.reach){
        indicator.approach=i
        return {indicator,target,aim,v:dir(u,target)}
      }
    }
    else if(u===this.player&&!aim&&!hearts)target=this.tapTarget(i,spec,direct,origin)
    else if(id===129&&i===2)target=leapTarget(this,u,aim)
    else if(id===174&&i===2)target=vaultTarget(this,u,aim)
    else if(id===166&&i===2)target=excaliburTarget(this,u,aim)
    else if(!aim&&id===169&&i===2)target=this.enemies(u,30).filter(e=>e.hero&&!this.concealed(e,u.team))
      .sort((a,b)=>dist(a,u)-dist(b,u))[0]
    else if(id===109&&i===1)target=charmTarget(this,u,aim)
    else if(hearts)target=heartTargets(this,u,i)[0]
    // An explicit line or ground placement has no implicit victim.
    // Interception previews use the actual ray in the renderer.
    else if(!aim)target=this.target(u,16)
    if((id===166||id===174||id===129)&&i===2){
      if(!target){
        return {error:id===129?'No enemy in range':'No enemy hero in range'}
      }
      aim=id===129?leapFacing(u,target):dir(u,target)
    }
    if(id===109&&i&&!target){
      return {error:'No enemy in range'}
    }
    if(u===this.player&&spec.snap&&!aim&&!target){
      if(this.settings.noTarget==='cancel')return {error:'No enemy in range'}
      const {x,y}=move
      if(x||y)aim=unit(x,y)
    }
    const v=aim||(target?dir(origin,target):u.face)
    const limit=spec.kind==='area'?spec.reach:9
    const range=spec.fixed?spec.reach:aim&&spec.kind==='area'?reach(spec,aim):!aim&&target?Math.min(limit,dist(origin,target)):limit
    return {aim,target,v,range,indicator}
  }
  cast(u,i,aim=null,portrait=null,selection=null,move=this.input.move){
    const t=this.time
    const id=u.hero.id
    if(u.teleport||u.moonUntil>t)return false
    if(id===142&&alive(u)&&this.canRecast(u,i)){
      u.beam=0;u.busy=0;u.beamEnd=t
      return true
    }
    if(!alive(u)||controlLock(u,t,'skill')||u.beam>t||!u.ranks[i])return false
    if(motionBlocksSkill(u,i,t))return false
    if(id===110&&i===2&&u.volley){
      const released=scatter(this,u)
      if(released&&this.practice)comboAction(this,u,'3')
      if(released){
        endRecall(u)
        if(u.traceUntil>t)breakStealth(u,t)
        heroVoice(this,u,'burst')
      }
      return released
    }
    const bonusCast=this.canRecast(u,i)
    if(u.cd[i]>t&&!bonusCast)return false
    const result=this.resolveCast(u,i,aim,portrait,selection,move)
    if(result.error){
      if(u===this.player)this.notice(result.error)
      return false
    }
    aim=result.aim
    const {target,v,range}=result
    const facing=id===109&&i===1?dir(u,target):v
    const start=pos(u),color=u.team?'#ff8e62':'#7beaff'
    const cost=bonusCast?0:u.hero.cost[i]
    if(u.mana<cost){
      if(u===this.player)this.notice('Not enough mana')
      return false
    }
    if(u===this.player){
      this.input.autoTarget=null
      if(this.input.order?.skill!=null)this.input.order=null
      if(result.indicator?.approach!=null){
        // Walking is reversible. Pay the cost and begin the cooldown
        // only when the original target is reached and still eligible.
        endRecall(u)
        this.input.order={target,life:target.life,skill:i}
        u.route=null
        return true
      }
    }
    cancelBasicWindup(this,u)
    if(id===153)this.reveal(u)
    if(id===112)interruptBarrage(this,u)
    if(u.traceUntil>t)breakStealth(u,t)
    armSword(u,t)
    u.mana-=cost
    this.cue(u,id===537&&i<2&&u.legacyUntil>t?'537-legacy-'+i:id+'-'+(id===538&&bonusCast?3:i))
    endRecall(u)
    const rush=id===129&&i===0
    if(!rush){
      if(facing.x||facing.y)u.face=facing
      u.action=action(u.hero,i)
      if(id!==166)u.busy=t+.65
    }
    if(bonusCast){if(id===537)u.resolve=0}
    else{
      // Keep the original duration when a refund moves the ready time forward.
      u.cdDuration[i]=this.cooldown(u,i)
      u.cd[i]=advanceTime(t,u.cdDuration[i])
      if(u===this.player)this.onCooldown?.(i)
    }
    const scaling=u.hero.role==='Mage'?u.atk-(u.bonus?.attack||0)+(u.magic||0)*.3:u.atk
    const power=(scaling+u.level*13)*(1+.09*(u.ranks[i]-1))
    const castLife=u.life
    const burnPower=id===142?burnPerStack(u):0
    const hit=(e,m,stun,slow,pure=false,damage=power*m,magic=false,secondary=false)=>{
      if(buildings(e)||e.invulnerable>this.time)return
      if(blockSkill(this,e))return
      exposeAttack(this,u,e,castLife)
      if(stun&&!(e.indomitable>this.time)){
        const end=this.time+stun*controlDuration(e,this.time)
        disable(this,u,e,end,'stun',hit)
      }
      if(slow&&!(e.indomitable>this.time))e.slow=Math.max(e.slow,this.time+slow*controlDuration(e,this.time))
      if(id===142){
        const stacks=e.burningUntil>this.time?e.burning:0
        damage+=stacks*burnPower
        e.burning=Math.min(10,stacks+1)
        e.burningUntil=advanceTime(this.time,3)
        if(u.life===castLife&&u.hp){
          u.blaze=u.blazeUntil>this.time?Math.min(10,u.blaze+1):1
          u.blazeUntil=e.burningUntil
        }
      }
      if((id===152||id===112)&&!i)e.revealed=Math.max(e.revealed||0,this.time+2)
      // Apply chill after spell blocking and before damage can trigger Mana Shield.
      if(id===152)chill(u,e,this.time)
      if(damage>0){
        const spell=magic||u.hero.role==='Mage'||u.hero.role==='Support'||id===537||(id===169&&i===1)
        const hp=e.hp,shield=shieldTotal(e,this.time),veil=spell&&!pure&&veilBeforeHit(e,this.time)
        this.hurt(u,e,damage,spell,pure,secondary,u.hero.skills[i][0])
        if((this.onSound||this.recordSound)&&(e.hp<hp||shieldTotal(e,this.time)<shield||veil>e.veil))
          contact(this,e,skillContact(id,i,bonusCast,stun))
      }
      if(id===106&&u.hp&&u.life===castLife)u.breeze=Math.max(u.breeze||0,advanceTime(this.time,2))
      return true
    }
    const shield=(amount,duration)=>{u.shield=amount;u.shieldUntil=t+duration}
    switch(id){
      case 184:
        castSong(this,u,i,{start,v,hit})
        break
      case 118:
        castTime(this,u,i,{start,v,hit,color})
        break
      case 110:
        castGaruda(this,u,i,{start,v,range,shift,hit,shield,color})
        break
      default:
        castKit(this,u,i,{start,v,range,shift,hit,shield,color})
        break
      case 129:
        castDian(this,u,i,{start,target,hit,color})
        break
      case 537:
        castDevara(this,u,i,{start,v,shift,hit,shield,color})
        break
      case 193:
        castKaizer(this,u,i,{start,v,shift,hit,color,restore})
        break
      case 153:
        castGao(this,u,i,{start,v,shift,hit})
        break
      case 114:
        castMech(this,u,i,v)
        break
      case 109:
        castDaji(this,u,i,{start,v:facing,target,hit})
        break
      case 106:
        castQiao(this,u,i,{v,range,shift,hit})
        break
      case 167:
        castWukong(this,u,i,v,hit)
        break
      case 166:
        castArthur(this,u,i,{aim,target,v,hit})
        break
      case 142:
        castAngela(this,u,i,{start,v,aim,range,shift,hit,shield})
        break
      case 112:
        castLuban(this,u,i,{start,v,range,shift,hit,color})
        break
      case 169:
        castBow(this,u,i,{start,v,range,hit,shift})
        break
      case 105:
        castLianPo(this,u,i,{start,v,range,hit,shift})
        break
      case 538:
        castYing(this,u,i,{start,v,hit,repeat:bonusCast})
        break
      case 174:
        castYu(this,u,i,{target,v,hit})
        break
    }
    if(!rush)beginCastMotion(u,i,t,facing)
    if(this.practice)comboAction(this,u,String(i+1))
    if(u.hp&&!(id===538&&bonusCast)){
      const legacy=id===537&&u.legacyUntil>t&&i<2
      heroVoice(this,u,(legacy?'legacy-':'')+'qer'[i])
    }
    return true
  }
  walkTo(u,goal,dt,pursue=false,reach=0){
    // A bend costs distance, never a full simulation tick. Preserve time
    // across corners, rechecking directional speed and tower cover each leg.
    while(dt>1e-8){
      // Basic attacks can cross a bank. Test only the path to the
      // near edge of attack range before planning a detour to the target.
      let next
      if(reach){
        next=attackEdge(u,goal,reach)
        if(next===u)return dt
        if(next)u.route=null
      }
      next??=waypoint(u,goal,u.hero?groundRoute:undefined)
      const x=next.x-u.x,y=next.y-u.y,limit=Math.hypot(x,y)
      if(limit<1e-9)return 0
      const heading={x:x/limit,y:y/limit}
      const direction=pursue&&u.hero?pursuitHeading(this,u,heading,dt,limit):heading
      dt=this.walk(u,direction,dt,limit)||0
      if(!dt||direction!==heading||dist(u,next)>1e-7)return 0
      if(dist(u,goal)<=reach+1e-7)return dt
    }
    return 0
  }
  walkSpeed(u,v=u.face,t=this.time,homeSpeed=fountainSpeed(u,t)){
    if(!u.hero)return u.speed*movementPenalty(u,t)
    if(u.rising>t)return heroWalkSpeed(u,0,.3,1)
    const slow=movementPenalty(u,t)
    const haste=sprintSpeed(u,t)
    const charge=u.chargingAt!=null?(.2+.05*u.ranks[1])*chargeLevel(u,t):0
    const rush=u.hero.id===153?pursuit(this,u,v)-1+(u.fadeSpeed>t?chaseBonus(u):0):0
    const winds=u.winds>t?.16+.04*u.ranks[1]:0
    const monkeySpeed=(u.shroudSpeed>t?.4:0)+(u.leapSpeed>t?.9*(u.leapSpeed-t):0)
    const rally=u.rallyUntil>t?(u.heroCombat>=u.rallyFrom?.2:u.rallyRate):0
    const flat=timeSpeed(u,t)+wingSpeed(u,t)+windSpeed(u,t)+(u.hero.id===193?kaizerFlatMove(u,t):0)
    const speed=mechSpeed(u,t)+spinSpeed(u)+rally+monkeySpeed+rush+winds+haste+charge+
      (u.hero.id===193&&u.brand>t?u.brandRate:0)+(u.stormStrike>t?.05:0)+(markedSpeed(this,u)-1)+
      (u.valiantUntil>t?.3:0)+(u.blazeUntil>t?.02*u.blaze:0)+(u.volley?.end>t?.2:0)
    const activeSpeed=homeSpeed+reignSpeed(u,t)+(u.smiteSpeed>t?.3:0)+tempestBonus(u,t)+(u.traceUntil>t?.3:0)+(u.dome&&u.skyUntil>t?.3:0)+(u.daybreakUntil>t?(u.sunpool?.4:.2):0)
    const boost=speed+activeSpeed+fearless(u,t)+curtainSpeed(u,t)+masterSpeed(u,t)+moonSpeed(u,t)+
      (u.manaShieldUntil>t?.3:0)+(u.rush>t?.2*(u.rush-t):0)+(hymnSpeed(u,t)-1)+
      (u.healSpeed>t?.15:0)+(u.breeze>t?breezeSpeed-1:0)
    const penalty=haste?(1+slow)/2:slow
    return heroWalkSpeed(u,flat,boost,penalty)
  }
  walk(u,v,dt,limit=Infinity){
    if(!v||(!v.x&&!v.y))return
    if(u.hero){
      if(u.moonUntil>this.time||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||
        u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.leap)return
      const budget=dt
      dt=walkTime(u,this.time,dt)
      if(u.swingMotion)dt=swingWalkTime(u,this.time,dt)
      if(dt<=1e-8)return
      // A route can turn several times. Only the first leg sets the
      // timestamp used to interpolate the transition out of a lock.
      if(dt<budget&&!u.moving)u.strideStart=this.time-dt
    }
    u.face=v;endRecall(u)
    const t=this.time
    if(u.rising>t){
      u.moving=true
      Object.assign(u,shift(u,v,Math.min(limit,dt*this.walkSpeed(u,v))))
      if(open(u.x,u.y))u.landing=pos(u)
      return
    }
    const speed=this.walkSpeed(u,v)
    let distance=Math.min(dt*speed,limit),remaining=distance===limit?dt-limit/speed:0
    if(u.hero&&distance>0){
      const edge=fountainCrossing(u,v,distance)
      if(edge!=null){
        const after=fountainSpeed(u,t,!onSpeedPlatform(u))
        const nextSpeed=this.walkSpeed(u,v,t,after)
        distance=Math.min(limit,edge+(dt-edge/speed)*nextSpeed)
        remaining=distance===limit?dt-edge/speed-(limit-edge)/nextSpeed:0
      }
    }
    walkGround(u,v,distance)
    // An attack begun while the stick is already held can release its first
    // shot. A new step from rest cancels even during the opening windup.
    const burst=u.swingMotion
    if(u.moving&&burst?.strafe!=null&&(!burst.startedMoving||burst.pulse>=0))interruptBarrage(this,u)
    if(u===this.player&&u.moving&&!this.firstMove){
      this.firstMove=true
      this.onVoice?.('firstmove')
    }
    return remaining
  }
  golem(u,dt){
    const t=this.time
    if(!alive(u)){
      if(t<u.deadUntil)return
      awakenCamp(u,t)
      if(!u.wild)this.cue(u,u.buff+'-born')
    }
    if(leashRemaining(u)<0&&!passAggro(u,t)){
      u.aggro=u.threat=null;u.returning=true;u.burn=null
    }
    const enemy=u.aggro
    if(u.monsterStrike){
      const s=u.monsterStrike,{v,life,damage,at}=s
      // Commit to the original target even if another hero draws aggro.
      if(u.returning||t<u.stun||!targetable(v,t,life)){
        u.monsterStrike=null
        u.action='Idle'
      }else{
        // Wild swipes commit their facing when the box is placed. A
        // strafe can dodge the first sample and still cross the active area.
        if(!s.locked){
          const facing=dir(u,v)
          u.face=facing.x||facing.y?facing:u.homeFace
          if(s.aim!=null&&t+1e-8>=s.aim)s.locked=true
        }
        if(t+1e-8<at)return
        u.monsterStrike=null
        if(s.until!=null){
          if(s.checked&&t+1e-8>=s.until)return
          if(!inSwipe(u,v)){
            s.checked=true
            if(t+1e-8<s.until)u.monsterStrike=s
            return
          }
        }else if(dist(u,v)>u.range)return
        const shot=campShot(u,v,damage,at,t)
        if(shot)this.shots.push(shot)
        else this.monsterHit(u,v,damage)
        return
      }
    }
    if(u.returning){
      u.hp=Math.min(u.max,u.hp+dt*u.max*.7)
      if(dist(u,u.spawn)<.5)Object.assign(u,u.spawn,{returning:false,hp:u.max,face:{...u.homeFace},action:'Idle',attackAt:null})
      else this.walkTo(u,u.spawn,dt)
    }else if(enemy&&targetable(enemy,t)&&t>=u.stun){
      if(dist(u,enemy)<=u.range)this.attack(u,enemy)
      else this.walkTo(u,enemy,dt)
    }
  }
  monsterHit(u,v,damage,skill){
    const hp=v.hp,shield=shieldTotal(v,this.time)
    this.hurt(u,v,damage,false,false,false,skill||'Basic attack')
    if(!(v.hp<hp||shieldTotal(v,this.time)<shield))return false
    if(u.wild){
      slowFromCamp(u,v,this.time)
      strikeContact(this,v,u.buff)
    }
    if(u.buff==='azure'||u.buff==='crimson'||u.buff==='tyrant'||u.buff==='overlord')
      contact(this,v,u.buff+(skill?'-smash':'-impact'))
    return true
  }
  chargeCamp(u,dt,start){
    const camp=u.camp,t=this.time
    if(!camp?.hp||camp.boss||u.busy>t)return false
    // Start about one full charge before entering dash range.
    const d=dist(u,camp)
    if(d>chase.full+7||(d<=chase.distance&&start==null)||!clearLine(u,camp))return false
    beginCharge(this,u,start)
    if(u.chargingAt==null)return false
    if(d>cloudReach(u,t)&&t+1e-8<u.chargingAt+chase.hold){
      this.walkTo(u,camp,dt)
      return true
    }
    const aim={...dir(u,camp),distance:d}
    if(!unsafeEngage(this,u,1,aim,camp)&&this.cast(u,1,aim))return true
    u.chargingAt=null
    return false
  }
  bot(u,dt){
    if(u.kind==='minion')return moveMinion(this,u,dt)
    this.heroBot(u,dt)
  }
  // Two decisions can each lead a bot past the other's threshold, such as
  // losing sight of a camp on the only way around its wall. After a second
  // immediate turn back, commit to one goal, longer each time. Keep a copy
  // of the position, so a target that disappears is not tracked.
  steer(u,goal,dt,pursue=false,reach=0){
    const t=this.time
    let s=u.steering
    if(!s||s.life!==u.life||t-s.at>.25)s=u.steering={life:u.life,at:t,x:0,y:0,flips:0,since:t,until:0}
    if(s.until>t){
      if(dist(u,s.goal)<=s.reach+.1){s.at=t;return 0}
      ;({goal,pursue,reach}=s)
    }
    const from=pos(u),left=this.walkTo(u,goal,dt,pursue,reach)
    const v=unit(u.x-from.x,u.y-from.y)
    if(s.until<=t&&v.x*s.x+v.y*s.y<-.5){
      if(t-s.since>4)s.flips=0
      s.since=t
      if(++s.flips>1){
        s.until=t+Math.min(4,.25*2**(s.flips-1))
        Object.assign(s,{goal:pos(goal),pursue,reach})
      }
    }
    s.x=v.x;s.y=v.y;s.at=t
    return left
  }
  heroBot(u,dt){
    // A camp charge lasts only while the bot keeps pursuing that pack.
    // Early returns for retreat, evasion and other orders cancel the hold.
    const chargeStart=u.chargingAt,chargeTarget=u.camp
    if(chargeStart!=null)u.chargingAt=null
    if(u.hero.id===129&&(u.stun>this.time||u.silence>this.time)){
      // Prefer the stomp in melee to preserve the charge for a chase.
      const near=this.enemies(u,4).some(e=>!buildings(e)&&!this.concealed(e,u.team))
      let used=false
      for(const i of near?[1,0,2]:[0,2,1])if(used=this.cast(u,i))break
      if(used||u.stun>this.time)return
    }
    const t=this.time
    // The shop works during retreat and recall. Check for affordable
    // recipe parts on a timer rather than walking the tree every frame.
    if(!(u.nextShop>t)){
      autoBuy(u)
      u.nextShop=t+.5
    }
    if(u.common==='smite'&&secureObjective(this,u))return
    if(u.common==='heal')rescueTeam(this,u,home(u.team))
    if(evadeBeam(this,u,dt))return
    if(u.common==='flash'&&escapeFlash(this,u,home(u.team)))return
    if(!['smite','heal','flash','cleanse','teleport'].includes(u.common)&&combatSpell(this,u))return
    if(evadeSlam(this,u,dt)||evadeSpell(this,u,dt)||evadeCinders(this,u,dt)||evadeProjectile(this,u,dt))return
    if(u.retreat){
      const resume=resumeLaneTime(this,u)
      const dew=!resume&&laneDew(this,u)
      if(resume||dew&&u.dewUntil>t&&u.hp>=u.max*.55){
        endRecall(u)
        u.retreat=false
        u.regroupUntil=t+(resume||3)
      }else if(dew){
        endRecall(u)
        if(dist(u,dew)>.5)this.walkTo(u,dew,dt)
        return
      }
    }
    if(u.recall){
      if(u.hero.id===167&&!u.nimbus&&u.recall-t<recallDuration-nimbusDelay)this.toggleRecall(u)
      return
    }
    const safe=!(u.lastFight>t-3)&&dist(u,home(u.team))>10
    if(u.hp<u.max*.17||u.mana<u.maxMana*.06)u.retreat=true
    if(u.hp>u.max*.8&&u.mana>=u.maxMana*.75)u.retreat=false
    const low=safe&&(u.hp<u.max*.65||u.mana<u.maxMana*.25)
    const drop=(u.retreat||low)&&this.dew.find(d=>d.tower.hp&&d.tower.team===u.team&&d.ready<=t&&
      dist(u,d)<(u.retreat?12:6)&&dist(d,home(u.team))<=dist(u,home(u.team))+1&&
      (u.retreat||clearLine(u,d)))
    // The camp route below times Recovery for a safe crossing. Three
    // quiet seconds can also mean the next monster is about to hit us.
    const clearing=u.hero.lane==='Jungle'&&u.camp&&!u.retreat&&!this.practice
    if(low&&!clearing&&!drop&&!(u.dewUntil>t||u.sharedDewUntil>t))this.recover(u)
    if(drop||u.retreat){
      if(u.retreat)stealSpeed(this,u)
      if(!drop&&!safe&&holdTowerShare(this,u))return
      if(!drop&&safe){
        const duration=u.hero.id===167?Math.min(recallDuration,nimbusDelay+nimbusTime(dist(u,u.spawn))):recallDuration
        if(fasterToRecall(u,this.walkSpeed(u,dir(u,u.spawn)),duration)&&
          !this.heroes.some(v=>v.team!==u.team&&v.hp&&dist(u,v)<=Math.max(8,v.range+1)&&!this.concealed(v,u.team))&&
          !this.units.some(m=>m.kind==='minion'&&m.team!==u.team&&m.hp&&dist(u,m)<=12&&!this.concealed(m,u.team))&&
          !this.bosses.some(b=>b.hp&&b.aggro===u&&dist(b,u)<=14)&&
          this.toggleRecall(u))return
      }
      this.walkTo(u,retreatPoint(this,u,drop||u.spawn),dt,true)
      return
    }
    if(u.hero.id===184&&t>u.busy&&supportTeam(this,u))return
    if(u.roam?.skill)botRoam(this,u)
    let invader,wave,escort
    const defense=defenseOrder(this,u)
    const assist=!defense&&riverOrder(this,u)
    const call=defense||assist||activeCall(this,u)
    if((u.hero.id===169||u.hero.id===112)&&coverFire(this,u,call))return
    if(!assist&&this.portal.open&&botPortal(this,u,dt,call))return
    if(u.common==='teleport'&&!assist&&botTeleport(this,u,call))return
    const push=!call&&(acePush(this,u)||crystalPush(this,u))
    const trip=midOrder(this,u,call||push)
    if(call||push||trip){
      u.gank=null
      u.camp=null
      if(defense&&recallToDefend(this,u))return
      if(call?.type==='retreat'||call?.type==='caution'){
        this.walkTo(u,home(u.team),dt)
        return
      }
    }else if(helpFirstBuff(this,u,dt))return
    else if(!this.practice&&u.hero.lane==='Jungle'){
      if(t<30&&!u.camp&&!this.target(u,8)){
        const camp=firstCamp(this,u)
        if(camp&&!camp.hp){
          if(dist(u,camp.spawn)>2)this.steer(u,camp.spawn,dt)
          return
        }
      }
      const choosingCamp=!u.camp?.hp||u.camp.returning
      if(choosingCamp){
        invader=openingGank(this,u)
        u.camp=invader?null:jungleTarget(this,u)
      }
      invader??=jungleThreat(this,u)
      // A laner can step into vision after the last camp dies. Recheck
      // during the crossing, before beginning a pull at the next pack.
      if(!choosingCamp&&!invader&&u.level===4&&!u.ganked&&t<90&&!u.camp.boss&&
        !(u.nextGankLook>t+1e-8)&&dist(u,u.camp)>Math.max(6,attackRange(u,t))){
        u.nextGankLook=t+.2
        invader=openingGank(this,u)
        if(invader)u.camp=null
      }
      if(!invader){
        wave=jungleWave(this,u)
        if(!wave)escort=jungleEscort(this,u)
        if(wave||escort)u.camp=null
      }
      if(u.hero.id===538&&!invader&&this.chargeCamp(u,dt,chargeTarget===u.camp?chargeStart:null))return
      // Ranged junglers can start a safe pull as soon as a shot will
      // reach. The leash check below still brings them around banks.
      if(!invader&&u.camp&&dist(u,u.camp)>Math.max(6,attackRange(u,t))){
        // Spend the safe travel time between packs on Recovery. Waiting
        // three seconds after the last hit wastes most of a short crossing.
        if(!u.camp.boss&&u.hp<u.max*.65&&t>=u.recoveryReady&&dist(u,u.camp)>12&&
          !this.camps.some(c=>c.hp&&c.aggro===u)&&!this.heroes.some(v=>v.hp&&v.team!==u.team&&
            dist(v,u)<=12&&!this.concealed(v,u.team)))this.recover(u)
        this.steer(u,campApproach(this,u,u.camp),dt)
        return
      }
    }
    const hunt=u.camp
    if(hunt&&!hunt.boss&&u.common==='smite'&&hunt.hp<=smiteThreshold(u,hunt,t)){
      if(dist(u,hunt)<=commonSkills.smite.radius&&!reserveSmite(this,u)&&this.useCommon(u,{smiteUnit:hunt}))return
    }
    let holding=false
    // Hold the outer tower until the first wave catches up. Still defend close dives.
    if(!call&&!push&&!trip&&!u.camp&&u.step===4&&t<firstWave+20&&!u.joinedWave){
      u.joinedWave=this.units.some(m=>m.kind==='minion'&&m.team===u.team&&m.lane===u.lane&&m.hp&&m.step===4)
      holding=!u.joinedWave
    }
    let v=trip?trip.target:assist?riverTarget(this,u,assist):call?signalTarget(this,u,call):
      push||invader||wave||u.camp||u.volley&&barrageTarget(this,u)||
      this.target(u,holding?Math.max(5,u.range):14)
    const laning=!trip&&!call&&!push&&!holding&&!invader&&!wave&&!u.camp
    if(laning&&u.roam)v=peelTarget(this,u,v)??v
    if(laning&&canHealBetweenWaves(this,u)){
      u.retreat=true
      u.regroupUntil=0
      this.steer(u,u.spawn,dt,true)
      return
    }
    const fallback=laning&&regroup(this,u,v)
    if(fallback){
      if(holdWaveShare(this,u,fallback))return
      const minion=towerFarm(this,u,fallback)
      if(minion){
        if(dist(u,minion)>laneShareRadius-.25)this.steer(u,minion,dt)
      }else{
        const cover=regroupShelter(this,u,fallback)
        const goal=cover||fallback
        if(dist(u,goal)>(cover?.5:2))this.steer(u,retreatPoint(this,u,goal),dt,true)
      }
      return
    }
    const sideCamp=laning&&!v&&farmCamp(this,u)
    if(sideCamp)v=sideCamp
    const plan=laning&&lanePlan(this,u,v)
    if(plan)v=plan.target
    let holdLine=false
    if((!call||call.objective||call.heroTarget||call.waveTarget)&&(!u.camp||invader)){
      const order=siege(this,u,v)
      if(order==='leave'){
        u.steering=null
        this.walkTo(u,home(u.team),dt)
        return
      }
      // Keep collecting through the narrow wait zone outside an
      // unsupported tower. Turning back at its edge would cause oscillation.
      if(!call&&!push&&!holding&&u.roam&&(!v||buildings(v)&&!covered(this,v)&&dist(u,v)>v.range)){
        const coin=nearbyGold(this,u)
        if(coin){this.steer(u,coin,dt);return}
      }
      const rally=laning&&!plan&&(!order||order==='wait')&&
        (u.roam?escortCarry(this,u,v):laneRally(this,u,v))
      if(rally){
        if(!v&&tendSpirit(this,u,dt))return
        if(rally!==u)this.steer(u,rally,dt,true)
        return
      }
      // The firing ring forbids stepping in. A Vanguard can already
      // be shooting across it. Cast from here or draw it out of cover.
      if(order==='wait'){
        // Return fire from outside the ring. Only use a stationary ranged
        // attack here, so a retreating defender cannot draw us into a dive.
        if(v?.hero&&u.hero.range>5&&dist(u,v)<=attackRange(u,t)){
          this.attack(u,v)
          return
        }
        if(v?.kind!=='minion'||dist(u,v)>Math.max(u.range,v.range))return
        if(u.range<=5){
          u.drawUntil=t+1
          this.steer(u,home(u.team),dt)
          return
        }
        holdLine=true
      }else if(order)v=order
    }
    // At high attack speed the next attack can be ready before pulse three.
    // Leave emergency evasions, retreat calls and tower exits above this.
    if(u.swingMotion?.strafe!=null&&t<u.swingMotion.contact)return
    if(trip&&!v){this.steer(u,trip.goal,dt,true);return}
    if(call&&!v){
      if(defense&&guardWave(this,u,defense.objective,dt))return
      if(dist(u,call)>2.5)this.steer(u,call,dt)
      return
    }
    if(holding&&!v)return
    if(!call&&v?.kind==='minion'&&waitingForFarm(this,u,v)){
      this.call.waiting.set(u,t)
      return
    }
    if(laning&&!holdLine&&v&&farmSpacing(this,u,v,dt))return
    if(u.charge>t&&v&&unsafeCharge(this,u,v))return
    if(plan&&v===plan.target&&!holdLine){
      if(plan.wait)return
      if(plan.finish){this.attack(u,v);return}
      if(plan.collect){this.steer(u,plan.collect,dt,true);return}
    }
    if(v){
      const d=dist(u,v)
      if(!holdLine&&u.drawUntil>t&&v.kind==='minion'&&d>u.range&&d<=v.range+.5){
        this.steer(u,home(u.team),dt)
        return
      }
      if(d>2.5&&wouldReset(v,u)){
        this.steer(u,v,dt,true)
        return
      }
      if(u.hurricane&&!buildings(v)){
        // Keep the target inside the high-damage annulus. A full dash at
        // point-blank range would leave the target behind the next rotation.
        const {inner,reach}=hurricaneHammer
        if(v.hero&&d>=hammerReach+inner+.3&&d<=hammerReach+reach-.5&&u.cd[0]<=t){
          const aim=dir(u,v)
          if(!unsafeEngage(this,u,0,aim,v)&&this.cast(u,0,aim))return
        }
        if(d>reach-.5)this.steer(u,v,dt,true)
        else if(d<inner+.4)this.walk(u,d?dir(v,u):dir(u,home(u.team)),dt)
        return
      }
      if(u.hero.id===153&&v.hero){
        if(d>8&&!u.hiddenUntil&&!u.fade)this.shadow(u)
        if(u.fade>t&&d>u.range){
          this.steer(u,v,dt,true)
          return
        }
      }
      if(u.hero.id===538&&spearCount(u,t)===3&&d<=spearForms[3].reach){this.attack(u,v);return}
      const reach=attackRange(u,t)
      if(basicReady(u,t)&&primedAttack(u,t)&&d<=reach){
        this.attack(u,v)
        return
      }
      // On a camp, weave ranged spells into the gap after a shot has
      // left the hand. This keeps the attack clock running during the cast.
      const weave=(u.camp===v||sideCamp===v)&&v.sector&&u.range>5&&!v.boss
      if(weave&&d<=reach&&basicReady(u,t)){
        this.attack(u,v)
        return
      }
      const swing=u.swingMotion
      const released=weave&&swing?.released!=null&&swing.released>=swing.contact&&u.action===swing.action
      // The dash releases the next skill at 400 ms, before basic attacks recover.
      const ramCombo=u.hero.id===105&&u.action==='Spell1'&&u.walkFrom!=null&&!u.sweepDash
      if((!buildings(v)||u.hero.id===114||u.hero.id===169)&&(t>u.busy||released||ramCombo)&&d<(u.range>5?12:7)){
        if(u.hero.id===114&&u.slam>t){
          if(d<=u.range)this.attack(u,v)
          else this.steer(u,v,dt,true)
          return
        }
        for(const i of rotation(this,u,v,d)){
          if(holdLine&&directionalDash(u,i,t))continue
          if(!u.ranks[i]||u.cd[i]>t&&!this.canRecast(u,i)||!inPosition(u,v,d,i,reach,t))continue
          const aim=leadAim(this,u,v,i,d)||{...dir(u,v),distance:d}
          if(!unsafeEngage(this,u,i,aim,v)&&this.cast(u,i,aim))return
        }
      }
      if(u.volley&&!holdLine&&alignBarrage(this,u,v,dt))return
      if(laning&&v.hero&&midSpacing(this,u,v,d,dt))return
      if(d<=reach){
        if(v.hero&&!basicReady(u,t))kite(this,u,v,d,dt)
        else if(weave&&!basicReady(u,t))kiteCamp(this,u,v,d,dt)
        else this.attack(u,v)
      }else{
        if(holdLine){
          u.drawUntil=t+1
          this.steer(u,home(u.team),dt)
          return
        }
        if(v.hero)stealSpeed(this,u,v)
        this.steer(u,v,dt,true,reach)
      }
      return
    }
    if(escort){
      this.steer(u,escort,dt,true,u.range)
      return
    }
    if(!push&&!call&&tendSpirit(this,u,dt))return
    this.steer(u,marchTarget(u),dt)
  }
  respawn(u){
    const t=this.time
    u.exposed=u.revealed=0
    u.levelAt=undefined
    if(u.sanctuary)finishSanctuary(u,t)
    else{
      Object.assign(u,u.spawn,{hp:u.max,mana:u.maxMana,defeat:null,step:u.team?7:1,leg:null,retreat:false,regroupUntil:0,spawnedAt:t})
      if(this.practice)practiceSpawn(u)
      else u.baseGuardUntil=t+guardDuration(t)
    }
    if(u===this.player)this.cue(u,'revive')
    else this.recordSound?.(u,'revive')
    heroVoice(this,u,'revive')
  }
  landShot(s){
    if(s.thunder)return landThunder(this,s)
    if(s.venom||s.quill)return this.monsterHit(s.u,s.v,s.damage)
    const t=this.time
    const v=s.v
    const before=v.hp
    const shield=shieldTotal(v,t),veil=s.ice&&veilBeforeHit(v,t)
    if(s.hammer)hammerImpact(this,s)
    if(s.ramHits!=null)heavyImpact(this,s.u,v,s.ramHits)
    let critical=s.critical
    if(s.arrows){
      // One projectile, one set of item effects. Resolve each shaft against
      // remaining shields and health, stopping immediately on defeat.
      critical=false
      for(const [i,arrow] of s.arrows.entries()){
        if(!v.hp||v.life!==s.life)break
        const hp=v.hp,barrier=shieldTotal(v,t)
        this.hurt(s.u,v,arrow.damage,false,false,s.secondary||i>0,undefined,arrow.critical,s)
        if(arrow.critical&&(hp>v.hp||barrier>shieldTotal(v,t)))critical=true
      }
    }else this.hurt(s.u,v,s.damage,!!s.ice,false,s.secondary,s.hammer?s.u.hero.skills[0][0]:s.yuBolt?s.u.hero.skills[2][0]:undefined,s.critical,s)
    const landed=before>v.hp||shield>shieldTotal(v,t)||s.ice&&veil>v.veil
    const contactKey=s.valiant?'valiant':s.u.hero?.id??(s.laneType==='archer'?'lane2':s.laneType==='wizard'?'lane3':null)
    const impact=landed&&contactKey&&!s.yuBolt&&strikeContact(this,v,contactKey)
    if(landed&&s.u.hero)contact(this,v,s.yuBolt?'174-impact':basicSound(s.u.hero.id))
    if(landed&&s.staffMark&&v.mark===s.staffMark&&s.staffMark.left)s.staffMark.left--
    if(landed&&!s.secondary&&s.u.hero)basicContact(this,s.u,v,s.roll)
    if((s.meleeAt!=null||s.arcHit)&&landed&&!this.concealed(v,this.player.team)){
      const flash=this.effect('melee',v,s.u,null,s.critical?.23:.16,s.critical?2.3:1.4)
      flash.critical=s.critical
      flash.contactKey=impact
      if(s.sweep&&s.u.hero.id===193)leaveSweep(this,s.u,v,s.sweep)
      else if(s.sweep)flash.sweep=s.sweep
      if(s.u.hero?.id===153)flash.gao='swipe'
      if(s.u.hero?.id===129)flash.dian='swing'
      if(s.u.hero?.id===167){
        flash.monkey='swing'
        flash.empowered=s.empowered
      }
    }
    if(s.u.hero?.id===166&&landed){
      markedHit(this,s.u,v)
      if(s.valiant)chargeImpact(this,s.u,v)
    }
    if(critical&&s.u.ripper&&s.u.hp&&s.sourceLife===s.u.life&&landed)
      s.u.stormStrike=t+3.5
    if(s.u.hero?.id===174&&landed&&(s.yuBolt||impact)){
      if(s.yuBolt){
        const fx=this.effect('yuHit',v,{x:s.bowX,y:s.bowY},'#aaffa0',.7,1.6)
        fx.bowHeight=s.bowHeight
        fx.release=s.release
        fx.vaultTrail=s.vaultTrail
      }else this.effect('yuHit',v,v,'#aaffa0',.18,1).contactKey=impact
    }
    if(s.dryad&&landed)dryadHit(this,s.u,v)
    if(s.bow&&landed)bowHit(this,s)
    if((buildings(s.u)||s.u.kind==='fountain')&&landed&&!this.concealed(v,this.player.team)){
      const impact=this.effect('defenseImpact',v,v,null,.2,v.hero?3.8:2.6)
      impact.team=s.u.team
      impact.tower=s.u.kind==='tower'
    }
    if((s.u.kind==='tower'||s.u.kind==='fountain')&&before>v.hp)this.cue(v,'tower-hit')
    if(s.u.outburst>t&&s.u.hp&&before>v.hp&&!buildings(v))
      restore(this,s.u,outburstHeal(s.u,before-v.hp))
    if(s.ice&&landed&&!buildings(v))chill(s.u,v,t)
    if(s.u.enchant>t&&alive(s.u)&&!buildings(v)&&landed)restore(this,s.u,basicRecovery(s.u))
  }
  tick(dt){
    // A tick skipped due to death, crowd control or a channel drops the request.
    const {attackPressed,bufferedAttack}=this.input
    this.input.attackPressed=false
    this.input.bufferedAttack=null
    this.input.focus=null
    const recent=this.player.lastStrike
    if(recent&&(recent.until<=this.time&&!striking(this.player,this.time)||!this.player.hp||recent.life!==recent.target.life||
      !this.canFocus(recent.target)))this.player.lastStrike=null
    const pin=this.input.autoTarget
    if(pin){
      const u=this.player,v=pin.target
      if(!this.settings.autoAttack||!u.hp||u.recall||u.teleport||this.input.preview||this.input.aiming||
         pin.life!==v.life||dist(u,v)>this.attackReach()||!this.canFocus(v))this.input.autoTarget=null
    }
    if(this.input.lock)this.lockedTarget()
    if(this.winner!==null)return
    if(this.practice)refreshPractice(this)
    // Count five-second boundaries once, even after a long frame or replay step.
    const end=advanceTime(this.time,dt)
    const regenTicks=Math.floor(matchSecond(end)/5)-Math.floor(matchSecond(this.time)/5)
    const income=this.practice?dt*3:passiveGold(this.time,end)
    const experience=this.practice?dt*4:passiveXP(this.time,end)
    const xpLeader=experience&&highestLevel(this)
    sampleControl(this,dt)
    this.tickStart=this.time
    this.time=end
    expirePursuit(this)
    if(this.vote){
      advanceVote(this)
      if(this.winner!==null)return
    }
    const t=this.time
    riverPhase(this)
    // Expire defenses before movement contacts, scheduled hits or a new
    // shield can use the previous amount. Wuyan refreshes both parts together.
    for(const u of this.heroes){
      if(u.hero.id===142)expireBeam(u,t)
      if(u.hero.id===112)expireBarrage(u,t)
      if(u.shield&&u.hero.id!==117&&t+1e-8>=u.shieldUntil)u.shield=0
    }
    for(const u of this.heroes)if(u.halberd)liftHalberd(u,t)
    for(const u of this.heroes)if(u.hp&&(u.bloodConversion||u.impactField))defensiveActiveTick(this,u)
    for(const u of this.heroes)if(u.dread&&u.dread<=t)clearDread(u)
    for(const u of this.heroes)if(u.star)advanceStar(this,u)
    advanceGao(this,dt)
    for(const u of this.heroes){
      if(u.thunderWindup)advanceThunderAttack(this,u)
      if(u.lightningDash)advanceThunder(this,u)
      if(u.dianMotion)advanceDian(this,u)
      if(u.excalibur)advanceExcalibur(this,u)
      if(u.chargeDash)advanceCharge(this,u)
      if(u.sweepDash)advanceSweep(this,u)
      if(u.blade)advanceBlade(this,u,dt)
      if(u.tempestDash)advanceTempest(this,u)
      if(u.staffDash)advanceStaff(u,t)
    }
    roamTick(this,dt)
    trackCall(this)
    organizeDefense(this)
    organizeRiver(this)
    this.collectDew()
    for(const path of this.paths)if(path&&path.until<=t)this.paths[path.team]=null
    if(this.scouts.length)retain(this.scouts,activeScout,t)
    if(t+1e-8>=this.wave)this.spawnWave()
    for(const guard of this.springs)defendFountain(this,guard)
    for(const u of this.heroes)if(u.hp&&(u.mechJump||u.claw||u.mechSpin))advanceMech(this,u)
    for(const u of this.heroes)if(u.hp&&(u.hammerDash||u.quake||u.hurricane))advanceHammer(this,u,dt)
    for(const u of this.heroes)if(u.hp&&(u.magma||u.tremor))advanceLianPo(this,u,dt)
    for(const u of this.heroes)if(u.hp&&u.hero.id===123){
      if(u.halberd||u.halberdSlash)advanceHalberd(u,t)
      if(u.arena?.until>t)u.arena.check()
      else u.arena=null
    }
    for(const u of this.heroes){
      if(u.iceCast)advanceIce(this,u)
      if(u.afterglow)advanceAfterglow(this,u,dt)
      if(u.grenadeCast)advanceGrenade(this,u,dt)
    }
    if(this.queue.length){
      // New callbacks always wait for the next simulation step.
      const work=this.queue;this.queue=[]
      for(const job of work)if(!job.u||job.u.life===job.life){
        if(job.at<=t+1e-8)job.fn();else this.queue.push(job)
      }
    }
    for(const u of this.heroes)if(u.fan)advanceFan(this,u,dt)
    advanceThunderWaves(this)
    advanceJudgment(this,dt)
    advanceFeathers(this,dt)
    advanceFire(this,dt)
    advanceDaji(this,dt)
    advanceNotes(this,dt)
    advanceTimeShots(this,dt)
    advanceLuban(this,dt)
    advanceYu(this)
    if(this.sunArrows.length)this.sunArrows=this.sunArrows.filter(a=>advanceSun(this,a,dt))
    for(const s of this.shots){
      // An aimed strike needs team vision until contact or release. Each
      // bolt has its own release time, including Consort Yu's second hand.
      if(s.expires!=null&&t>s.expires+1e-8){s.done=true;continue}
      if(!targetable(s.v,t,s.life)||(s.meleeAt!=null||s.launch)&&this.concealed(s.v,s.u.team)){
        if(s.u.windup===s){s.u.windup=null;s.u.interrupted=true}
        s.done=true
        continue
      }
      if(s.meleeAt!=null&&!meleeReady(s,t))continue
      // Yu’s second arrow detaches from her hand before its motion starts.
      const flight=s.launch?releaseRanged(s,t,dt):s.laneType?releaseShot(this,s,dt):
        s.yuBolt?Math.min(dt,t-s.release):s.flyAt>t-dt?Math.max(0,t-s.flyAt):dt
      if(s.done||s.launch||s.u.windup===s||s.flyAt>t+1e-8)continue
      const remaining=dist(s,s.v)-(s.hitRadius||0)
      if(s.meleeAt!=null||remaining<=s.speed*flight+1e-8){
        const extra=s.arcYaw!=null&&meleeContacts(this,s)
        this.landShot(s)
        if(extra){
          for(const hit of extra)if(targetable(hit.v,t,hit.life)){
            if(!s.v.hero&&hit.v.hero)provokeWave(this,s.u,hit.v)
            this.landShot(hit)
          }
          if(Number.isFinite(s.drainGroup.min))restore(this,s.u,s.drainGroup.min)
        }
        s.done=true
      }
      else{
        // Projectiles can start outside the grid at a spring or hit a hero
        // beyond the usual two-unit terrain margin. Never clamp their flight.
        const heading=dir(s,s.v)
        if(s.towerPath&&flight>1e-8){
          // Record the bend before each homing step, including the launch
          // point. No tower ribbon in the APK lasts longer than 800 ms.
          s.towerPath.push({t:t-flight,x:s.x,y:s.height,z:s.y})
          while(s.towerPath.length>1&&s.towerPath[1].t<t-.8)s.towerPath.shift()
          s.height+=(1-s.height)*s.speed*flight/remaining
        }
        if(s.distance!=null)advanceRangedFlight(s,s.speed*flight,remaining)
        s.x+=heading.x*s.speed*flight
        s.y+=heading.y*s.speed*flight
        if(s.yuBolt)rememberVault(s,t)
      }
    }
    if(this.shots.length)retain(this.shots,activeShot,t)
    if(this.input.bufferedSkill)advanceSkill(this)
    if(this.fx.length)retain(this.fx,activeEffect,t)
    if(this.warnings.length)retain(this.warnings,futureWarning,t)
    this.prepareLaneTargets()
    for(const u of this.units){
      u.moving=false
      if(u.squad)u.speed=marchSpeed(u.lane,t)
      if(u.hunters)huntTick(this,u)
      if(u.burn)burnTick(this,u)
      if(u.sideObjective){sideTick(this,u,dt);continue}
      if(u.boss){riverTick(this,u,dt);continue}
      if(u.buff){this.golem(u,dt);continue}
      if(u.kind==='minion'){
        if(!alive(u)||u.windup)continue
        if(u.flight){advanceFlight(this,u,dt);continue}
        if(u.fearUntil>t)flee(this,u,dt)
        if(t<u.stun)continue
        this.bot(u,dt)
        continue
      }
      if(u.hero){
        if(u.summonUntil&&(!u.hp&&!u.sanctuary||t>=u.summonUntil||u!==this.player&&t>=u.summonUntil-57))deployNearest(this,u)
        if(income)creditGold(u,income)
        if(experience)awardXP(this,u,experience,xpLeader)
        if(u===this.player){
          if(u.autoPurchase&&(!u.hp||t-u.autoPurchase.start>=1))u.autoPurchase=null
          if(this.settings.autoBuy){
            const bought=advancePurchase(u,matchBuild(u,this.settings),t)
            if(bought){
              if(u.hp)u.autoPurchase={start:t,icon:bought.icon}
              if(!(this.until>t))this.notice('Purchased · '+bought.name)
            }
          }else if(u.autoOrder)u.autoOrder=null
        }
        while(u.level<maxLevel&&u.xp>=xpNeeded(u.level)){
          u.xp-=xpNeeded(u.level);u.level++
          if(u.hp)u.levelAt=t
          refreshGear(u)
          if(u.hp)augurTick(this,u,0,true)
          if(!u.points)u.autoAt=skillDeadline(t)
          u.points++
          if(u===this.player)this.notice('Level '+u.level+' · Upgrade a skill')
        }
        if(u.points&&(u!==this.player||t>=u.autoAt&&autoSkills(this.settings,u.hero.id)))this.autoUpgrade(u)
        if(u.portalRotation)returnToLane(this,u)
        if(!alive(u)&&t+1e-8>=u.deadUntil)this.respawn(u)
        if(!alive(u))continue
        if(u.skyLanding)finishDome(u,t)
        if(u.traceUntil)traceTick(this,u,dt)
        if(u.moonRise)moonTick(this,u,dt)
        if(u.magicItems)augurTick(this,u,dt)
        if(u.weapons)weaponTick(this,u,dt)
        if(u.defenseItems)defenseTick(this,u,dt)
        if(u.leap)advanceLeap(u,t)
        stormTick(this,u)
        if(u.hero.id===537)u.range=u.hero.range+(u.legacyUntil>t&&u.thunderHit>t?3:0)
        if(u.hero.id===129&&!(u.rageEnd>t))u.range=u.hero.range
        if(u.hero.id===193){
          if(u.armorHealth&&t>=u.armorUntil){
            u.max-=u.armorHealth;u.armorHealth=0;u.hp=Math.min(u.max,u.hp)
          }
          if(bladeRested(u,t)){
            restore(this,u,dt*u.max*.01)
            u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*.01)
          }
        }
        if(u.hero.id===117)updateEarth(u,t)
        if(u.hero.id===152&&u.combatUntil<=t&&u.shield<iceCapacity(u))iceShield(u)
        if(u.hero.id===153){
          if(u.fade&&t>=u.fade){u.fade=0;u.hiddenUntil=t+30;u.fadeSpeed=t+5}
          if(u.hiddenUntil){
            const near=this.enemies(u,shadowRadius).some(e=>e.hero)
            u.detected=near?(u.detected||t):0
            if(!shadowRemaining(u,t))this.reveal(u)
          }
        }
        if(u.recall&&(u.stun>t||u.silence>t||u===this.player&&
          (this.input.move.x||this.input.move.y||this.input.attack)))endRecall(u)
        if(u.nimbus)advanceNimbus(u,t)
        if(u.recall&&t>=u.recall){
          if(u.nimbus)u.landedAt=t
          else u.returnedAt=t
          endRecall(u)
          Object.assign(u,u.spawn)
          returnToLane(this,u,true)
          u.step=u.team?7:1;u.route=u.leg=null
          if(u.landedAt===t)this.effect('ring',u,u,'#75eaff',.5,2.5)
        }
        if(regenTicks&&u.hp<u.max)restore(this,u,healthRegen(u)*regenTicks,null,false)
        if(u.magicItems?.has(1226)){
          restore(this,u,u.max*dt*(u.mana>=u.maxMana?.01:.005),null,false)
          u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*.015)
        }
        if(u.maxMana){
          const rate=.005+(azureActive(u,t)?azureMana:0)
          u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*rate+(u.boots===1424?dt*2:0))
        }
        if(u.hero.id===105){
          if(t<u.combatUntil)gainSpirit(u,dt*8,t)
          else if(u.spirit>0&&!(u.decay>t)){
            restore(this,u,spiritRecovery(u))
            u.spirit=Math.max(0,u.spirit-10);u.decay=t+.5
          }
        }
        springRecovery(u,t,dt)
        if(u.hero.id===166)holyVanguard(this,u)
      }
      if(!alive(u))continue
      if(buildings(u)){
        this.defend(u)
        if(u.kind==='base')repairCrystal(u,t,dt)
        continue
      }
      if(u.moonUntil>t||u.teleport)continue
      if(u!==this.player&&u.activeItem&&u.heroCombat>t-1){
        const low=u.hp<u.max*.45&&[11311,1157,1328,1350,1161,1327].includes(u.activeItem)
        const close=[1341,1351].includes(u.activeItem)&&this.enemies(u,u.activeItem===1351?6:4.5).some(e=>e.hero&&!this.concealed(e,u.team))
        if(low||close||[1141,1156].includes(u.activeItem))useActive(this,u)
      }
      if(u!==this.player&&u.magicItems&&u.hp<u.max*.25&&u.heroCombat>t-1&&moonguard(this,u))continue
      if(u.windup)continue
      // Her shield blocks control. Once it breaks, a stun ends the channel.
      if(u.beam>t&&u.stun>t&&u.hero?.id===142){u.beam=u.busy=0;u.beamEnd=t}
      if(t<u.beam){
        let aim
        if(u===this.player)aim=this.input.beamAim||this.input.move
        else aim=beamAim(this,u)
        if(aim&&(aim.x||aim.y)){
          const from=Math.atan2(u.face.y,u.face.x),angle=Math.atan2(aim.y,aim.x)-from
          const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
          const heading=from+Math.sign(turn)*Math.min(Math.abs(turn),dt*Math.PI)
          u.face={x:Math.cos(heading),y:Math.sin(heading)}
        }
      }
      // Allow short attack taps to buffer as a directional dash ends.
      if((u.chargeDash||u.sweepDash)&&u!==this.player)continue
      if(u.lightningDash||u.dianMotion||u.excalibur||u.tempestDash||u.staffDash||u.strike||u.mechJump||u.quake||u.hammerDash||u.halberd||u.vault||u.oak||u.shotReady>t||u.tremor||u.magma||t<u.beam||u.star?.returnAt>t||this.portal.channel?.u===u)continue
      if(this.practice&&!this.practice.ai&&u.hero&&u!==this.player)continue
      if(u!==this.player&&u.common==='cleanse')purifyBot(this,u)
      if(u.fearUntil>t)flee(this,u,dt)
      if(u!==this.player&&u.chargingAt!=null&&(u.stun>t||u.silence>t||u.fearUntil>t))u.chargingAt=null
      if(t<u.stun&&(u===this.player||u.hero?.id!==129))continue
      if(u===this.player)this.playerActions(dt,attackPressed,bufferedAttack)
      else this.bot(u,dt)
    }
    this.laneCount=-1
    advanceGust(this)
    portalTick(this)
    tickSpirits(this)
    for(const hero of this.heroes){
      if(hero.swingMotion?.strafe!=null&&(!hero.hp||hero.stun>t||hero.moonUntil>t||hero.teleport))
        interruptBarrage(this,hero)
      if(hero.cloudStep){trackCharge(hero,t);sampleCharge(this,hero)}
      recoverSwing(hero,t)
      recoverCast(hero,t,hero.teleport?hero:this.portal.channel?.u)
    }
    trackCall(this)
    for(const u of this.heroes)if(u.gank)trackGank(this,u)
    observeMovement(this,dt)
    settleFights(this)
    sampleEconomy(this)
  }
}
