import {createUnit} from './unit.js'
import {stationBolt} from './station-bolt.js'
import {echoSpeed} from './millennium-echo.js'
import {attackBoundary,weaponReach} from './attack-limits.js'
import {icicleReach} from './zhaojun-timing.js'
import {manaHint,skillCost} from './skill-mana.js'
import {towerDisruption} from './lane-data.js'
import {bufferedCast,attackScene} from './attack-landing.js'
import {flameHit} from './flame-hit.js'
import {queueReign} from './reign.js'
import {capeTick} from './blazing-cape.js'
import {pendingSpear} from './spear-preview.js'
import {piercingActive} from './pierce-preview.js'
import {swingPlan} from './swing-preview.js'
import {sunpoolContact} from './sunpool-preview.js'
import {daybreakBonus,daybreakSpeed,sunpoolActive,extraReach} from './daybreak.js'
import {unsafeCounter,unsafeDaybreak} from './counter-risk.js'
import {shieldDelay} from './awakening.js'
import {globalSkill,tapGlobal} from './global-motion.js'
import {tapTime,lapseReach} from './time-aim.js'
import {fanOrigin,tapFan} from './fan-aim.js'
import {isolateHearts} from './heart-step.js'
import {steerFan} from './fan-steering.js'
import {flameFlash} from './flame-preview.js'
import {flameMotion,flameLead,flameOrigin} from './flame-motion.js'
import {assistedBarrage} from './barrage-contacts.js'
import {assistedCinders,leadCinders} from './cinder-contacts.js'
import {evadeCinders} from './cinder-danger.js'
import {evadeSpin} from './spin-danger.js'
import {evadeField,skirtField} from './field-danger.js'
import {activeField} from './pulse-fields.js'
import {pendingFlashSkill,flashSearchRange,turnFlashSkill} from './flash-combo.js'
import {crimsonSlow,burnTick} from './crimson.js'
import {awardXP,highestLevel} from './experience.js'
import {skyDuration} from './sky.js'
import {advanceTime,tickRate} from './match-clock.js'
import {regenerate,regenCount} from './regeneration.js'
import {survivingLastHit} from './lane-impact.js'
import {midOrder,midSpacing} from './bot-mid.js'
import {breachRally,laneRally,canHealBetweenWaves,escortCarry,peelTarget,resumeLaneTime,laneDew,lanePlan,regroup,regroupShelter,towerFarm,farmCamp,jungleWave,jungleEscort,holdTowerShare,holdWaveShare} from './bot-lane.js'
import {bossMultiplier,reignSpeed,recordPitDamage,awardSteal} from './river-rewards.js'
import {heroWalkSpeed,walkTime,bladeRecovery,sprintSpeed} from './movement.js'
import {directionTarget,skillIndicator,lockRange,chaseGap,barTarget,matchesAttackMode,auxiliaryMode,allowsSwing,aimingSkill,queuedCastBlocksAttack,reservationLock,targetable,enemyDistance,defenseTarget} from './targeting.js'
import {attackRate,liveAttackInterval,unitAttackInterval,nextAttackAt,attackBuffer,attackTapWindow,basicReady,empoweredSwing,spearAtWindup,fortifyStructure,actionBlocked,swingBlocked} from './attack-speed.js'
import {dewOffsets} from './assets/terrain/dew.js'
import {startRecovery,recoveryDuration} from './recovery.js'
import {utilityThreats} from './team-aid.js'
import {firstDew,collectDew} from './dew.js'
import {respawnDelay,awaitingSpawn,routeOrder,routeOrigin} from './respawn.js'
import {checkAssist,checkObjectiveWalk,reachedObjective} from './objective-progress.js'
import {spawnSlot,fasterToRecall,springRecovery,springGuard,defendFountain,guardDuration,fountainSpeed,fountainCrossing,onSpeedPlatform} from './fountain.js'
import {beginPractice,practiceSpawn,walkTarget,refreshPractice,recordPracticeHit} from './practice.js'
import {tickEnemyCast} from './practice-cast.js'
import {comboAction} from './skill-combos.js'
import {comboContact,updateTiming} from './combo-timing.js'
import {defenseMultiplier} from './mitigation.js'
import {recastMode,recastOpening} from './recast.js'
import {difficulty,manualHero,needsRetreat} from './difficulty.js'
import {roaringOrigin,sweepRelease,dashRelease,tapAdvance,tapTempest,directionalDash,gaoOrigin,thunderOrigin,yingOrigin} from './dash.js'
import {tapThunder} from './thunder-assist.js'
import {tapStrike} from './gao-assist.js'
import {tapCloud} from './cloud-assist.js'
import {tapMoon,moonEntry} from './moon-assist.js'
import {recoverSwing,swingWalkTime,cancelBasicWindup,striking} from './attack-motion.js'
import {beginCastMotion,recoverCast} from './cast-motion.js'
import {controlLock,expirePursuit} from './control.js'
import {motionBlocksSkill,advanceSkill,checkSkillRequest,castOrigin,previewWait} from './skill-buffer.js'
import {acoustics,contact,basicSound,skillContact} from './impact-audio.js'
import {heroVoice} from './voices.js'
import {recordLoss} from './health-loss.js'
import {recordHurt} from './hurt.js'
import {closingForSmite} from './objective-smite.js'
import {campFinishes} from './hunt-forecast.js'
import {applyPurify} from './purify.js'
import {secureObjective,reserveSmite,stealSpeed,escapeFlash,rescueTeam,combatSpell,purifyBot} from './bot-common.js'
import {dispelEquipped,dispelPlan} from './dispel.js'
import {shroudThreat,windsThreat,moonEquipped,moonThreat} from './defensive-skills.js'
import {cutOffAtBase,evadeDefense} from './tower-escape.js'
import {drawsFire,losesCover} from './tower-risk.js'
import {retreatPoint,pursuitHeading,kite,waitOutCounter,kiteCamp,campApproach,helpFirstBuff,primedAttack,rotation,unsafeEngage,unsafeCharge,botCastRange,inPosition,jungleThreat,openingGank,trackGank,observeMovement,combatAim,throughWinds,openRival,timeMoonExit,barrageTarget,alignBarrage,evadeSpell,evadeProjectile} from './bot-combat.js'
import {coverFire,farmSpacing} from './bot-marksman.js'
import {breakStealth,traceTick,traceGrace} from './traceless.js'
import {tempestBonus,damageTaken,gearHit} from './item-effects.js'
import {defensiveActiveTick,impactRadius} from './defensive-actives.js'
import {finishDome,maim,useActive} from './active-items.js'
import {controlDuration,bootScale,windSpeed} from './boots.js'
import {observeScouting} from './scout-reports.js'
import {canWitness,focusBonus,witnessCast} from './score-signals.js'
import {moonguard,moonTick,moonSpeed} from './moonguard.js'
import {manaShield,magicHit,augurTick} from './magic-items.js'
import {attackDrain,magicDrain,skillDrain,weaponRoll,basicContact,landSpark,curtainReady,darkCurtain,curtainSpeed,masterSpeed,armSword,punisher,weaponTick} from './weapons.js'
import {beginSanctuary,finishSanctuary} from './sanctuary.js'
import {defenseHit,defenseTick,resetDefense,refreshVeil,veilBeforeHit,fearless,armorSlow} from './defense-items.js'
import {walkGround,flee} from './ground-motion.js'
import {advanceRangedFlight,rangedShot,releaseRanged,rangedTiming,icicles} from './ranged.js'
import {meleeTiming,prepareMelee,meleeReady,meleeContacts} from './melee.js'
import {beginMonsterSwing,finishMonsterSwing,monsterStrike,campShot,resolveSwipe,monsterFacing,lookingAround,burrowDuration} from './monster-motion.js'
import {skillCooldown} from './skill-cooldown.js'
import {basePower,strike,adjustedDamage,basicBlocked,magicSkill} from './strikes.js'
import {advanceVote,considerSurrender} from './surrender.js'
import {organizeRiver,riverOrder,riverTarget,evadeSlam} from './river-team.js'
import {autoSkills,skillDeadline,maxLevel,maxRank,skillOrder,botOrder,defaultOrder,nextSkill,xpNeeded,passiveXP} from './skill-order.js'
import {recallDuration} from './recall.js'
import {combatNumber} from './combat-text.js'
import {castGaruda,advanceFeathers,wingSpeed,volleySpeed,scatter,keenFeathers,clearDread} from './garuda.js'
import {tapJudgment} from './judgment-aim.js'
import {castDevara,thunderRange,advanceJudgment,advanceThunder,thunderAttack,advanceThunderAttack,advanceThunderWaves,landThunder,inPunchRange,punchInterval} from './devara.js'
import {tapVolley} from './volley-aim.js'
import {tapBeam} from './beam-aim.js'
import {beamAim,evadeBeam} from './bot-beam.js'
import {expireBeam,turnBeam,beamInterrupted} from './beam.js'
import {castAngela,advanceFire,burnPerStack,addBurning,blazeSpeed,burningLimit} from './angela.js'
import {castDian,advanceDian,leapTarget,leapFacing,chargeRange as dianReach,beginCleave,outburstHeal,furyDamage} from './dian-wei.js'
import {castKaizer,beginTempest,advanceTempest,advanceBlade,armorBlock,kaizerFlatMove,tempestReach} from './kaizer.js'
import {leaveSweep,brandReach} from './kaizer-motion.js'
import {tapRam,lianOrigin,lianTarget} from './lian-po-release.js'
import {tapBrand} from './brand-aim.js'
import {castGao,advanceGao,shadowCooldown,shadowFade,shadowBoost,advanceShadow,resetDetection,slingSlow,slingStun} from './gao.js'
import {advanceMech,castMech,mechSpeed,slamMech} from './liu-shan.js'
import {advanceHammer,stoneDuration,stoneLockout,hammerSlow,hammerImpact,updateEarth,spinSpeed,clearQuake,hammerReach,hurricaneHammer,hammerLanding,spinDuration,hammerDuration} from './wuyan.js'
import {advanceFan,castQiao,breezeSpeed,breezeEnd} from './xiao-qiao.js'
import {heartRadius} from './daji-timing.js'
import {advanceDaji,castDaji,charmTarget,heartTargets} from './daji.js'
import {towerCharge,towerSpeed,towerFlight,towerStage,acePush,crystalPush,crystalFinish,structureBlocked,placeDefense,defenseAttack,towerHitScale,shotMultiplier,covered,siegeDamage,decayPlate,earnPlate,engageCrystal,repairCrystal,siege,towerPenalty,towerRewards} from './structures.js'
import {fightDefeat,settleFights} from './teamfight.js'
import {contribute,awardDefeat,support,disable} from './rewards.js'
import {songPosition,starburstPosition} from './song-position.js'
import {earwormAim,tapNote} from './note-aim.js'
import {castSong,triggerHymn,hymnSpeed,advanceNotes,supportTeam} from './cai-yan.js'
import {evadeBomb} from './bomb-safety.js'
import {lapseRate,castTime,advanceTimeShots,timeSpeed} from './sun-bin.js'
import {activeCall,signalTarget,trackCall,waitingForFarm} from './signals.js'
import {organizeDefense,defenseOrder,guardWave,recallToDefend} from './base-defense.js'
import {attacker,incoming,protectedHit,protectionReason,sampleControl,shotLabel} from './recap.js'
import {pageFor,bonuses} from './arcana.js'
import {advanceHalberd,basicRecovery,liftHalberd} from './lu-bu.js'
import {advanceIce,clearIcicles,iciclesReady,iceShield,iciclePower,chill,frostPenalty,iceCapacity,iceRecharge,burstIce} from './zhaojun.js'
import {battlefieldActions} from './assets/battlefield-actions.js'
import {firstWave,waveInterval,deployWave,beginLaneSwing,marchSpeed,provokeWave,beginLaneMoves,moveMinion,finishLaneMoves,windup,releaseShot} from './waves.js'
import {startingGold} from './passive-income.js'
import {sampleEconomy,passiveGold,creditGold} from './economy.js'
import {recordFight} from './fight-stats.js'
import {strikeContact} from './contact.js'
import {laneShareRadius,rewardMinion,rememberCampHit} from './farming.js'
import {roamTeam,roamTick,nearbyGold,rallySpeed} from './roaming.js'
import {shareHunt,startHunt,huntTick} from './hunting.js'
import {recordDefeat} from './announcements.js'
import {cloudFade} from './nimbus.js'
import {advanceNimbus,endRecall,rideNimbus,nimbusTime,nimbusDelay,advanceLeap,advanceStaff,shroudHaste,vaultHaste,blockSkill,castWukong,staffAttack,staffMark,staffReach} from './wukong.js'
import {windsMove,vaultSlow} from './yu-timing.js'
import {vaultTarget,castYu,advanceYu} from './consort-yu.js'
import {rememberVault} from './vault-shot.js'
import {pursuit,chaseBonus,slowed,clearSlows,campPenalty,slowFromCamp,slowFromVanguard,vanguardPenalty,dryadAttack,dryadHit} from './traits.js'
import {advanceLianPo,castLianPo,heavyStrike,heavyImpact,spiritTick,spiritReduction,spiritContact} from './lian-po.js'
import {chargeReach,chargeStrike,advanceCharge,chargeImpact,markedHit,markedSpeed,holyVanguard,excaliburTarget,advanceExcalibur,castArthur} from './arthur.js'
import {expireBarrage,resetBarrage} from './luban-chain.js'
import {advanceLuban,advanceGrenade,castLuban,suppress,barrageReady,barrageShape,interruptBarrage} from './luban.js'
import {advanceAfterglow,advanceSun,bowAttack,bowHit,castBow,updateVolleys} from './hou-yi.js'
import {advanceSweep} from './dash-sweep.js'
import {sampleCharge} from './charge-path.js'
import {sweepShape,ultimateShape,chase,trackCharge} from './ying-timing.js'
import {advanceStar} from './starburn.js'
import {peaceMove,chargeSpeed,thrustSlow,wildfireMove,landWildfire} from './ying-stats.js'
import {castYing,spearAttack,spearForms,spearCount,cloudReach,beginCharge} from './ying.js'
import {alertFalcon,advanceGust} from './falcon.js'
import {reviewSiege,updateSiege} from './siege-teleport.js'
import {setupPortal,claimSide,sideSpawns,sideTick,portalTick,travelBreak,interruptTravel,botPortal,returnToLane,beginTeleport,cancelTeleport,botTeleport} from './portal.js'
import {canPetrify,slingMark} from './contact-control.js'
import {stunWindow,scanIntimidate} from './area-control.js'
import {groundSpell,tapArea,groundCast,blastOrigin,blastRelease,groundDelay,groundPoint} from './area-aim.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {tapSweep,sweepEntry,strikeArea,strikeAim,strikeFacing,soulFrame,strikeRelease,thrustFrame,smashFrame,tapThrust,tapSmash,smashFlash} from './strike-aim.js'
import {tapSling} from './sling-aim.js'
import {tapPiercing,piercingSkill,piercingFlash,piercingOrigin} from './piercing-aim.js'
import {reach,shape,instantBuff,indicatorSlot,targetedLeap} from './aim.js'
import {golemBuffDuration,campLocked,drawAggro,fighting,selectCampTarget,displacedFromHome,campHomeRadius,setupJungle,awakenCamp,payCamp,claimWild,jungleTarget,firstCamp,wouldReset,advanceCampHeals} from './jungle.js'
import {recordings} from './recording-session.js'
import {brush,concealed,exposeAttack} from './vision.js'
import {onPitHit} from './river-attacks.js'
import {setupRiver,riverPhase,riverSpawns,riverTick,stormTick,claimBoss,bossName} from './river.js'
import {clearControl,castKit,restore,dist,applyImperil} from './kits.js'
export {dist}
import {shieldTotal,canUseCommon,commonCooldown,executeDamage,frozenBonus,commonSkills,recommended,selectedSpell,flashLanding,areaTargets,disruptTarget,disruptDuration,healAmount,healTargets,smiteDamage,smiteTarget,smiteThreshold} from './common.js'
import {matchBuild} from './loadouts.js'
import {bindRoamGear,purchase,autoBuy,advancePurchase,buildFor,validBuild,refreshGear,spentSanctuary} from './equipment.js'
import {groundRoute,attackEdge,groundStop,pursuitPath} from './ground-route.js'
import {enemyRanges,towerWaypoint} from './tower-route.js'
import {castPoint as shift,open,waypoint,clearLine} from './nav.js'
import {heroes,matchTeams,action,basicAttacks,nextSwing,criticalClips} from './heroes.js'

import {setupSpirits,tickSpirits,tendSpirit} from './vision-spirit.js'
import {marchTarget} from './lane-routes.js'
import {lanes,advanceFlight,deployNearest,vanguardPlan,summon} from './shadow.js'
export {lanes}
export {recallDuration} from './recall.js'
export const recoveryCooldown=60
export function unit(x,y){
  const d=Math.hypot(x,y)||1
  return {x:x/d,y:y/d}
}
const dir=(a,b)=>unit(b.x-a.x,b.y-a.y)
const pos=u=>({x:u.x,y:u.y})
const alive=u=>u.hp>0
const home=t=>lanes[1][8*t]
const supportThrow=(id,i)=>id===118&&i!==1||id===184&&i===1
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
  // Sample at the projected attack time as well as the current tick.
  const reach=u.hero?.id===537?thunderRange(u,t):
    u.hero?.id===152&&iciclesReady(u,t)?icicleReach:u.hero?weaponReach(u,t):u.range
  return reach+daybreakBonus(u,t)
}
const laneFor={'Clash Lane':0,'Mid Lane':1,'Farm Lane':2,Roaming:2,Jungle:0}
function makeUnit(team,kind,p,hp,atk,range){
  return createUnit({...pos(p),team,kind,hp,max:hp,atk,range,next:0,interval:1,speed:4.1,
    face:unit(team?-1:1,team?1:-1),stun:0,slow:0,silence:0,step:team?7:1,life:1})
}
// Soldiers, monsters and heroes can all be slowed. Preserve the order
// of the multipliers, including the strongest of each shared group.
function movementPenalty(u,t){
  if(!slowed(u,t))return 1
  const ordnance=Math.max(u.grenadeSlow>t?u.grenadeRate:0,u.bombSlow>t?u.bombRate:0)
  return (u.smiteSlow>t?.7:1)*(u.scarSlow>t?1-u.scarRate:1)*(u.impactSlow>t?1-u.impactRate:1)*
    (u.maimSlow>t?1-u.maimRate:1)*(u.freezeSlow>t?1-u.freezeRate:1)*(1-armorSlow(u,t))*(u.cinderSlow>t?1-u.cinderRate:1)*(u.dianSlow>t?1-u.dianRate:1)*
    (u.brandSlow>t?1-u.brandPenalty:1)*(1-slingSlow(u,t))*(u.thrustUntil>t?1-thrustSlow:1)*(u.mechSlow>t?1-u.mechRate:1)*
    (u.hammerSlow>t?1-u.hammerRate:1)*(u.lapseSlow>t?1-lapseRate:u.timeSlow>t?1-u.timeRate:1)*(u.halberdSlow>t?1-u.halberdRate:1)*
    (1-frostPenalty(u,t))*(1-ordnance)*(u.mirrorUntil>t?1-u.mirrorRate:1)*(u.vaultSlow>t?1-vaultSlow:1)*(u.dryadSlow>t?1-u.dryadRate:1)*
    (u.slamSlow>t?1-u.slamRate:1)*(u.sunSlow>t?1-u.sunRate:1)*(u.featherSlow>t?1-u.featherRate:1)*(u.siegeSlow>t?u.siegeSpeed:1)*
    (u.chill>t+1e-8?1-crimsonSlow(u):1)*(1-campPenalty(u,t))*(u.slow>t?.55:u.vanguardSlow>t+1e-8?1-vanguardPenalty:1)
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
function keepWindup(s,g){
  if(s.meleeAt==null&&!s.launch)return true
  if(targetable(s.v,g.time,s.life)&&!g.concealed(s.v,s.u.team))return true
  s.done=true
  return false
}
const activeEffect=(f,t)=>f.start+f.duration>t
const futureWarning=(w,t)=>w.at>t+1e-8&&(w.strike?.life==null||w.strike.u.life===w.strike.life)
const activeScout=(s,t)=>s.until>t
// A lock can survive travel. A tap's attack request and automatic
// follow-up must not resume just because the channel was interrupted.
const traveling=(g,u)=>u.recall||u.teleport||g.portal.channel?.u===u
const overridesFollowUp=(input,pressed)=>pressed||input.move.x||input.move.y||input.attack&&input.attackMode!=='basic'

const nextSeed=seed=>(Math.imul(seed,1664525)+1013904223)>>>0

export class Match{
  constructor(pick,settings={},onSound=null,pool=heroes,botSpells,level=settings.difficulty,botLoadouts,practiceOpponent){
    this.springs=[springGuard(0),springGuard(1)]
    this.laneTargets=[[],[]]
    this.defenseTargets=[[],[]]
    this.teamLiving=[[],[]]
    this.laneCount=-1
    this.warnings=[]
    this.pulseFields=[]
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
    this.riverSeed=this.seed
    this.time=0;this.units=[];this.defenses=[];this.scouts=[];this.fx=[];this.shots=[];this.volleyDraws=[];this.sunArrows=[];this.oakBolts=[];this.judgments=[];this.thunderWaves=[];this.feathers=[];this.fireballs=[];this.cinders=[];this.daggers=[];this.dajiShots=[];this.queue=[];this.score=[0,0];this.objectives=[];this.wave=firstWave;this.winner=null
    this.input={move:{x:0,y:0},attack:false,preview:null}
    const teams=practiceOpponent?[[pick],[practiceOpponent]]:matchTeams(pick,pool)
    for(const team of [0,1]){
      placeDefense(this,team,home(team))
      lanes.forEach((path,lane)=>{
        for(let tier=1;tier<=3;tier++){
          const site=path[team?8-tier:tier]
          Object.assign(placeDefense(this,team,site,tier),{lane,tier,yaw:site.yaw,shield:0,plates:0})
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
    // The two early bosses leave the unit list at 20:00. Recordings
    // started later must still identify units in a fresh match.
    this.units.forEach((u,i)=>{u.replaySlot=i})
    this.dew=this.defenses.filter(d=>d.tier===3).map(tower=>{
      const {dx,dy,yaw}=dewOffsets[tower.team][tower.lane]
      return {x:tower.x+dx,y:tower.y+dy,yaw,tower,ready:firstDew}
    })
    this.bases=this.units.filter(u=>u.kind==='base')
    if(practiceOpponent)beginPractice(this,botSpells,botLoadouts)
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
      ranks:[1,0,0],points:0,autoAt:0,gold:startingGold,level:1,xp:0,kills:0,deaths:0,assists:0,damage:0,damageTo:{},taken:0,healing:0,structureDamage:0,attackers:new Map(),helpers:new Map(),bag:[],buildLog:[],cd:[0,0,0],cdDuration:[0,0,0],drain:0,haste:1,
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
    for(const team of [0,1])for(let lane=0;lane<3;lane++)deployWave(this,team,lane)
    for(const team of [0,1])if(this.vanguards[team]&&!--this.vanguards[team])this.tempestWaves[team]=false
    this.wave+=waveInterval
  }
  notice(text,engage=null){
    this.message=text
    this.until=this.time+2.4
    if(this.practice)this.practice.engage=engage
  }
  clearPitPrompt(boss){
    if(this.practice?.engage!==boss)return
    this.practice.engage=null
    this.until=this.time
  }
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
    u.shadowReady=advanceTime(t,u.shadowDuration);u.fade=advanceTime(t,shadowFade);endRecall(u)
    if(u===this.player){
      // A released tap or a continuing right-click pursuit must not
      // spend Shadow by attacking on the next step. Preserve steering,
      // the selected lock and the path through any queued waypoints.
      const {order}=this.input
      this.input.bufferedAttack=this.input.autoTarget=this.input.chase=null
      if(order?.target&&order.skill==null)this.endPursuit()
      if(order?.goal){
        order.attackMove=false
        for(const stop of order.queue)stop.attackMove=false
      }
      this.onCooldown?.(3)
    }
    if(this.practice)comboAction(this,u,'4')
    return true
  }
  reveal(u){
    u.fade=0
    if(u.hiddenUntil){
      u.hiddenUntil=0;u.shadowSpeed=advanceTime(this.time,shadowBoost);resetDetection(u)
    }
  }
  concealed(u,team,view,observer){return concealed(this,u,team,view,observer)}
  scout(u,p,range,duration){
    this.scouts.push({...pos(p),team:u.team,range,until:advanceTime(this.time,duration),u})
  }
  canRecall(u){
    const t=this.time
    return !(this.winner!==null||!alive(u)||u.volley||u.moonUntil>t||u.stun>t||u.silence>t||u.beam>t||u.shotReady>t||
      u.mechSpin||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.mechJump||u.claw||u.hurricane||u.hammerDash||u.quake||u.halberd||u.halberdSlash||u.vault||u.oak||u.tremor||u.magma||u.star?.returnAt>t||u.rising>t||u.chargingAt!=null||u.teleport||this.portal.channel?.u===u)
  }
  interruptRecall(u){
    if(!u.recall)return
    if(u===manualHero(this)){
      const reason=u.stun>this.time?'Stunned':u.silence>this.time?'Silenced':'Hit'
      const name=u.nimbus?'Flight':'Recall'
      this.recallHint={text:name+' interrupted · '+reason,life:u.life,until:this.time+1.25}
    }
    endRecall(u)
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
    if(u===this.player){
      this.input.order=null
      this.recallHint=null
      this.travelHint=null
    }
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
    this.cue(u,'recovery')
    startRecovery(this,u,'recoverUntil')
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
    const [blueLive,redLive]=this.teamLiving
    let kept=0,b=0,r=0,bd=0,rd=0,bl=0,rl=0
    for(const v of this.units){
      if(v.kind==='minion'&&!alive(v))continue
      if(this.units[kept]!==v)this.units[kept]=v
      kept++
      if(v.hero||v.hp>0){
        if(v.team===0)blueLive[bl++]=v
        else if(v.team===1)redLive[rl++]=v
      }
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
    blueLive.length=bl
    redLive.length=rl
  }
  laneEnemies(team,lists=this.laneTargets){
    // A summoned Vanguard can join during the step. Fall back to the
    // current roster then, and for commands outside the unit update.
    return this.laneCount===this.units.length&&lists[team]||this.units
  }
  defend(d){
    d.atk=defenseAttack(d,this.time)
    if(decayPlate(d,this.time))this.breakTowerShield(d)
    if(d.focus&&(!targetable(d.focus,this.time)||dist(d,d.focus)>d.range)){
      d.focus=null;d.focusAt=null;d.chain=0
    }
    // Acquire on the cooldown tick even if the previous animation is
    // still playing. attack() checks the animation lock before firing.
    if(this.time+1e-8<Math.max(d.next,d.stun))return
    if(!d.focus){
      d.focus=defenseTarget(d,this.laneEnemies(d.team,this.defenseTargets),this.time)
      if(d.focus)d.focusAt=this.time
      d.chain=0
    }
    if(d.focus)this.attack(d,d.focus)
  }
  order(point,target=null,append=false,attackMove=false){
    const u=this.player
    if(!alive(u)||u.moonUntil>this.time)return
    if(!target){
      const current=append&&this.input.order?.goal?this.input.order:null
      const from=current?.queue.at(-1)?.goal||current?.goal||u
      const stop=groundStop(from,point,attackMove)
      if(stop)this.orderStops([stop],append)
      return
    }
    if(!this.canFocus(target))return
    if(this.input.bufferedSkill)this.input.bufferedSkill.noApproach=true
    this.lockHero(null)
    this.input.autoStopped=false
    u.route=null
    this.input.order={target,life:target.life}
    this.input.autoTarget=this.input.bufferedAttack=null
    endRecall(u)
  }
  // Map and objective plans can start after defeat. Ordinary ground
  // clicks and attacks during spectating remain inert.
  mapOrder(stops,append){
    if(this.player.hp)return this.orderStops(stops,append)
    if(!awaitingSpawn(this)||!stops.length)return
    this.walkResult=null
    const current=routeOrder(this)
    if(append&&current)current.queue.push(...stops)
    else{
      const [first,...queue]=stops
      const {x,y}=routeOrigin(this)
      this.input.respawnRoute={...first,queue,life:this.player.life,x,y}
    }
  }
  // Commit the complete map plan at once, including any opening stops.
  orderStops(stops,append){
    const u=this.player
    if(!alive(u)||u.moonUntil>this.time||!stops.length)return
    if(this.input.bufferedSkill)this.input.bufferedSkill.noApproach=true
    // A respawn transfers the same next stop from the pending order.
    if(this.walkResult?.goal!==stops[0].goal)this.walkResult=null
    if(append&&this.input.order?.goal){
      this.input.order.queue.push(...stops)
      return
    }
    const [{path,...first},...queue]=stops
    u.route=path
    this.input.order={...first,queue}
    // Steering can take over before the next tick. A superseded tap
    // must not take that opportunity to swing or dash.
    this.input.autoTarget=this.input.bufferedAttack=null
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
    return !!target?.hero&&this.tapLock(target,source)
  }
  // Called for an already visible, lockable target. Selecting it is
  // independent of being able to start or queue a basic attack.
  canTapAttack(target){
    const {player:u,input,time:t}=this,press=advanceTime(t,1/tickRate)
    const landing=attackScene(this)
    if(landing!==this)return landing.canTapAttack(target)
    // The two short dashes can retain an attack through recovery.
    if(swingBlocked(u,press)&&!u.chargeDash&&!u.sweepDash)return false
    return allowsSwing(input,'basic')&&!input.aiming&&!input.preview&&!input.precision&&!queuedCastBlocksAttack(input)&&!traveling(this,u)&&
      !(u.stun>press||u.moonUntil>press||u.windup||u.chargingAt!=null||actionBlocked(this,u,press))&&
      basicReady(u,t+attackTapWindow)&&
      dist(u,target)<=attackBoundary(this.attackReach())
  }
  tapLock(target,source){
    if(!target||source==='bar'&&(!this.settings.tapHealthBars||!barTarget(target)))return false
    if(this.lockedTarget()===target){
      this.lockHero(null)
      return false
    }
    if(!this.lockTarget(target,source))return false
    if(!this.canTapAttack(target))return false
    // Reserve this exact target and life for the next eligible simulation
    // step. A generic Attack press could select someone else in the gap.
    this.input.order=null
    this.reserveAttack(target,'basic',1/tickRate,advanceTime(this.time,1/tickRate))
    return true
  }
  reserveAttack(target,mode,dt,press=this.time){
    const input=this.input
    this.pursuitHint=null
    input.bufferedAttack={target,life:target.life,lock:input.lock,mode,until:press+attackBuffer+dt}
    if(this.player.beam>this.time)input.bufferedAttack.beam=this.player.beam
  }
  canLock(e,source,hidden){
    if(source==='portrait')return this.portraitVisible(e,hidden)
    if(source==='bar'&&(!this.settings.tapHealthBars||!barTarget(e)))return false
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
  // Attack-move and idle attacks share these filters. A direct press
  // still allows an early swing, or a deliberate pull at a neutral camp.
  engaged(u,v){
    return !v.buff||v.aggro===u||!!(v.aggro||v.holdsGround)&&!v.sideObjective&&fighting(v,u,this.time)
  }
  canAutoAttack(u,v){
    return this.engaged(u,v)&&!basicBlocked(u,v,this.time)&&!unsafeCounter(this,u,v)&&!losesCover(this,u,v)
  }
  // Bots can still contest a protected hero with a ready spell in range.
  canPressure(u,v){
    const t=this.time
    if(!basicBlocked(u,v,t))return true
    if(v.invulnerable>t||!(v.immune>t)||controlLock(u,t,'skill'))return false
    return this.canReachWithSkill(u,v)
  }
  canReachWithSkill(u,v){
    const t=this.time,d=dist(u,v)
    for(const i of rotation(this,u,v,d)){
      if(u.ranks[i]&&u.cd[i]<=t&&u.mana>=skillCost(u,i)&&throughWinds(u,v,i,t)&&
        botCastRange(u,v,d,i)&&inPosition(u,v,d,i,this.attackReach(u),t))return true
    }
    return false
  }
  attackMoveScan(){
    // The Ctrl preview and the next attack-move step must agree. An
    // out-of-range lock stays saved while we fight a closer enemy.
    const u=this.player,range=this.attackReach(),lock=this.lockedTarget()
    const target=lock&&dist(u,lock)<=attackBoundary(range)&&this.canAutoAttack(u,lock)
      ?lock:this.target(u,attackBoundary(range),true)
    return {range,target}
  }
  endPursuit(reason){
    const {order}=this.input
    if(!order?.target)return
    this.input.order=null
    this.player.route=null
    if(reason){
      const action=order.skill==null?'Chase stopped':'Cast canceled'
      this.pursuitHint={text:reason+' · '+action,until:this.time+1.25}
    }
  }
  targetLost(action,reason='Target lost'){
    const {move}=this.input
    this.pursuitHint={text:reason+' · '+action,until:this.time+1.25,action,steering:!!(move.x||move.y)}
  }
  lostSwing(buffer,released=false){
    // A held button can acquire another target. Give feedback for a
    // released tap only, without revealing what happened in the fog.
    const {input,player:u}=this
    if(!u.hp||u.recall||input.attack&&!released||input.aiming||input.preview||buffer.until<this.time||
       input.lock&&input.lock!==buffer.lock)return
    const v=buffer.target
    const scene=attackScene(this)
    const tooFar=buffer.life===v.life&&this.canFocus(v)&&dist(scene.player,v)>attackBoundary(scene.attackReach())
    this.targetLost('Attack canceled',tooFar?'Out of range':'Target lost')
  }
  checkPursuit(){
    const {target,life,skill}=this.input.order
    // A defeat has its own announcement. Never describe an unseen target's
    // new position, current state or reason for leaving vision.
    if(!target.hp||target.life!==life)this.endPursuit()
    else if(!this.canFocus(target))this.endPursuit('Target lost')
    else if(skill!=null){
      if(dist(this.player,target)>lockRange)this.endPursuit('Out of range')
      else if(target.invulnerable>this.time)this.endPursuit('Target immune')
    }
    return !!this.input.order
  }
  pursuitAction(order){
    if(order.skill==null)this.attack(this.player,order.target)
    else{
      this.input.order=null
      this.cast(this.player,order.skill,null,null,order)
    }
  }
  followOrder(dt){
    const u=this.player,order=this.input.order,e=order.target
    if(order.objectiveWalk?.assist&&!checkAssist(this,order))return
    if(e&&!this.checkPursuit())return
    const engage=()=>{
      if(!order.attackMove||this.input.aiming||this.input.preview)return false
      // Scan only within attack range. Keep the original path and never
      // pursue a departing target or pull an unengaged camp along the way.
      const {target}=this.attackMoveScan()
      if(!target)return false
      order.stuck=0
      this.input.focus=target
      this.attack(u,target)
      return true
    }
    if(engage())return
    const {skill}=order
    const reach=skill!=null?shape(u.hero,skill).reach:e&&this.attackReach()
    if(skill!=null&&(u.cd[skill]>this.time||u.mana<skillCost(u,skill)||u.recall||controlLock(u,this.time,'skill'))){
      this.endPursuit(manaHint(u,skill))
      return
    }
    if(e&&dist(u,e)<=attackBoundary(reach))return this.pursuitAction(order)
    const from=pos(u),budget=dt
    if(e){
      const plan=order.walk=pursuitPath(u,e,reach,skill==null?Infinity:lockRange,order.walk)
      if(!plan)return this.endPursuit('No route')
      this.walkPursuit(plan,dt)
      // Act before a retreating enemy steps back out of range.
      if(dist(u,e)<=attackBoundary(reach)&&this.checkPursuit())return this.pursuitAction(order)
    }else while(dt>1e-8){
      // A ground order has no attack radius. Reach the requested point
      // even for small corrections, then spend spare time on the next leg.
      if(dist(u,order.goal)>1e-7){
        dt=this.walkTo(u,order.goal,dt,false,0,order.avoid&&enemyRanges(this))
        if(!this.input.order)return
        // A retreating enemy may only be in reach after our step and
        // before theirs, even when the route continues past this point.
        if(engage())return
        if(dist(u,order.goal)>1e-7)break
      }
      if(order.objectiveWalk?.assist){
        checkAssist(this,order,true)
        return
      }
      if(order.objectiveWalk)reachedObjective(this,order)
      if(!order.queue?.length){this.input.order=null;return}
      const next=order.queue.shift()
      order.goal=next.goal
      order.attackMove=next.attackMove
      if(next.avoid)order.avoid=true
      else delete order.avoid
      order.stuck=0
      u.route=next.path
      // The preceding walk may have just entered attack range.
      if(order.attackMove){engage();return}
    }
    order.stuck=dist(from,u)<.001?(order.stuck||0)+budget:0
    if(order.stuck>.5)this.input.order=null
  }
  // Orders and held attacks spend one movement budget across all bends.
  // A knockback, blink or moving victim invalidates the path next tick.
  walkPursuit(plan,dt){
    const u=this.player
    while(plan.path.length&&dt>1e-8){
      const next=plan.path.at(-1)
      dt=this.walkTo(u,next,dt)
      if(dist(u,next)>1e-7)break
      plan.path.pop()
    }
    plan.fromX=u.x
    plan.fromY=u.y
  }
  chaseAttack(target,reach,gap,dt,previous){
    const {player:u,input}=this,mode=input.attackMode??'basic'
    // Rank targets again each tick. Cache only the route, never a command
    // to follow a hero after release or outside the selected chase radius.
    const walk=pursuitPath(u,target,reach,reach+gap,previous?.walk,true)
    if(!walk)return
    input.chase={target,life:target.life,mode,walk}
    if(!walk.path.length){
      if(input.move.x||input.move.y)this.walk(u,input.move,dt)
      return
    }
    this.walkPursuit(walk,dt)
    if(dist(u,target)<=reach){
      input.chase=null
      this.attackOnArrival(target,reach,mode)
    }
  }
  // A retreating target can step out of range later in this same tick.
  // Recheck the chosen target from the new position before it moves.
  attackOnArrival(target,reach,mode){
    if(dist(this.player,target)<=attackBoundary(reach)&&this.canFocus(target))
      this.attack(this.player,target,null,mode)
  }
  stopAttacks(){
    this.walkResult=null
    this.pursuitHint=null
    this.input.respawnRoute=null
    this.input.bufferedSkill=null
    this.input.bufferedAttack=null
    this.input.autoTarget=null
    this.input.autoStopped=true
    this.player.lastStrike=null
    this.input.chase=this.input.order=this.input.focus=null
    this.lockHero(null)
  }
  // Capture a deliberate empty follow-up at the time of the press.
  // A lost target or specialized filter must never spend a free strike.
  openAttack(dt){
    const {input,player:u,time:t}=this
    const {x,y}=input.move.x||input.move.y?input.move:u.face
    const length=Math.hypot(x,y)
    if(!length)return
    const direction={x:x/length,y:y/length}
    if(basicReady(u,t))return this.attack(u,null,direction)
    if(!basicReady(u,t+attackBuffer))return
    const order={lock:input.lock,mode:input.attackMode,until:t+attackBuffer+dt}
    if(u.hero.id===538){
      const spear=spearAtWindup(u,t,dt)
      if(spear)input.bufferedAttack={...order,spear,direction}
    }else if(empoweredSwing(u,t,dt))input.bufferedAttack={...order,dash:direction}
  }
  queueCastAttack(dt,pressed,buffer,direct){
    const {input,time:t,player:u}=this
    if(queuedCastBlocksAttack(input)||aimingSkill(input)||u.stun>t||u.fearUntil>t)return
    const landing=attackScene(this)
    if(!basicReady(landing.player,t+attackBuffer))return
    const mode=pressed?input.attackMode:buffer?.mode
    if(input.precision&&!auxiliaryMode(mode))return
    if(!pressed){
      // The post-movement pass rechecks reach, visibility and target life.
      if(buffer&&buffer.until>=t&&allowsSwing(input,mode)&&(!buffer.dash||empoweredSwing(u,t,dt))&&
         (!buffer.spear||buffer.spear===spearAtWindup(landing.player,t,dt)))
        input.bufferedAttack=buffer
      return
    }
    if(!input.attack||direct&&(direct.life!==direct.target.life||direct.lock!==input.lock))return
    const target=landing.attackTarget(landing.attackReach(),false,direct)
    input.order=null
    if(target)this.reserveAttack(target,mode,dt)
    else if((u.tempestDash?.cast||u.hero.id===538&&spearCount(u,t))&&mode==='basic'&&
            !direct&&!input.lock&&!input.aiming&&!input.preview&&!u.recall)
      this.openAttack(dt)
  }
  playerActions(dt,pressed,buffer,direct){
    const u=this.player,input=this.input,t=this.time
    const moving=input.move.x||input.move.y
    // Require the original beam to finish, even when Stop was pressed
    // one frame before release. A held attack can issue a fresh command.
    if(buffer?.beam&&u.beamEnd!==buffer.beam)buffer=null
    const previous=input.chase
    input.chase=null
    // A neutral tick ends continuous steering. Moving again is a new
    // command and can interrupt the opening round of Suppressive Fire.
    if(!moving&&u.swingMotion?.strafe!=null)u.swingMotion.startedMoving=false
    if(input.autoTarget&&overridesFollowUp(input,pressed))input.autoTarget=null
    // Let a second finger use Last Hit or Tower while aiming. Keep its
    // reservation after release without enabling chase or idle attacks.
    if(input.precision&&!auxiliaryMode(input.attack?input.attackMode:buffer?.mode)){
      if(moving){input.order=null;this.walk(u,input.move,dt)}
      return
    }
    if(moving||input.attack)input.order=null
    if(input.order)return this.followOrder(dt)
    // An explicit field click or precision lift names one enemy. Damage
    // and visibility can change after input sampling, even in this step.
    if(direct){
      const lost=direct.life!==direct.target.life||!this.canFocus(direct.target)
      if(lost||input.lock!==direct.lock){
        if(moving)this.walk(u,input.move,dt)
        // An intentional unlock also drops the old tap, silently.
        if(lost)this.targetLost('Attack canceled')
        return
      }
    }
    const range=attackRange(u,t)
    const gap=input.precision?0:chaseGap(this.settings.chase)
    const open=pressed&&input.attackMode==='basic'&&!direct&&!input.lock&&!input.aiming&&!input.preview&&!u.recall&&
      (u.hero.id===193&&u.empowered>t||u.hero.id===538&&spearCount(u,t))
    const direction=buffer?.direction??buffer?.dash
    const reserved=buffer&&!pressed&&allowsSwing(input,buffer.mode)&&
      !aimingSkill(input)&&!u.recall&&reservationLock(buffer,input.lock)&&buffer.until>=t&&
      (buffer.spear?buffer.spear===spearAtWindup(u,t,dt):
        buffer.dash?u.empowered>t:buffer.life===buffer.target.life&&this.canFocus(buffer.target))
    const inReach=reserved&&(direction||dist(u,buffer.target)<=attackBoundary(range))
    // Resolve the stick and Attack before moving. Walking twice in a tick
    // cancels out opposite headings and doubles speed on aligned headings.
    const chasing=moving&&input.attack&&this.settings.chaseWhenMove&&gap&&!input.aiming&&!input.preview&&basicReady(u,t)
    if(chasing&&!inReach){
      const target=this.attackTarget(range,false,direct)
      if(target){
        input.autoStopped=false
        input.focus=target
        return this.attack(u,target,null,input.attackMode??'basic')
      }
      if(!open){
        const next=this.attackTarget(range+gap,false,direct)
        if(next){
          input.autoStopped=false
          input.focus=next
          return this.chaseAttack(next,range,gap,dt,previous)
        }
      }
    }
    // Sample a new tap before retreating. A safe step can still change
    // target priority, and a step during recovery can lose the reservation.
    const fresh=moving&&pressed&&input.attack&&!chasing&&!swingBlocked(u,t)&&
      basicReady(u,t+attackBuffer)&&this.attackTarget(range,false,direct)
    const selected=inReach?buffer.target:fresh
    let holdStep=false
    if(moving&&selected&&basicReady(u,t)){
      const next=pos(u)
      if(!chasing)walkGround(next,input.move,this.walkSpeed(u,input.move)*dt)
      holdStep=chasing||dist(next,selected)>attackBoundary(range)
    }
    if(moving&&!holdStep)this.walk(u,input.move,dt)
    // Only a new press can reserve a swing. A held button continues to
    // use normal targeting, and releasing it never schedules another hit.
    if(reserved&&(direction||dist(u,buffer.target)<=attackBoundary(range)&&this.canFocus(buffer.target))){
      input.focus=buffer.target??null
      if(!basicReady(u,t))input.bufferedAttack=buffer
      else{
        input.autoStopped=false
        this.attack(u,input.focus,direction,buffer.mode??'basic')
      }
      return
    }
    if(input.attack){
      input.autoStopped=false
      input.focus=fresh||this.attackTarget(range,false,direct)
      if(input.focus){
        if(pressed&&!queuedCastBlocksAttack(input)&&!aimingSkill(input)&&!basicReady(u,t)&&basicReady(u,t+attackBuffer)){
          this.reserveAttack(input.focus,input.attackMode,dt)
          return
        }
        if(fresh)return this.attackOnArrival(fresh,range,input.attackMode??'basic')
        return this.attack(u,input.focus,null,input.attackMode??'basic')
      }
      if(open&&!queuedCastBlocksAttack(input))return this.openAttack(dt)
      // Without steering, hold Attack to approach even during recovery.
      if(!gap||moving||input.aiming||input.preview)return
      input.focus=this.attackTarget(range+gap,false,direct)
      if(input.focus){
        this.chaseAttack(input.focus,range,gap,dt,previous)
      }
      return
    }
    if(buffer?.target&&!pressed)this.lostSwing(buffer)
    if(!this.settings.autoAttack||input.autoStopped||moving||aimingSkill(input)||input.precision||u.recall||
       u.traceUntil>t||u.hiddenUntil>t||u.fade>t||brush(u)||!basicReady(u,t))return
    // While the player holds an instant buff, only continue the enemy
    // they explicitly attacked. Do not pick a new target under the guide.
    const preview=input.aiming||input.preview,pin=input.autoTarget
    if(preview&&!pin)return
    const target=this.attackTarget(range,true)
    if(preview&&(target!==pin.target||target.life!==pin.life))return
    input.focus=target
    if(target)this.attack(u,target)
  }
  auxiliaryTarget(mode,r=attackRange(this.player,this.time),lead=1,previews){
    const u=this.player,tower=mode==='tower'
    let best=null,distance=Infinity,base,priority=Infinity
    for(const v of tower?this.defenses:this.units){
      if(v.team===u.team||!v.hp||!matchesAttackMode(v,mode))continue
      const d=dist(u,v)
      if(d>attackBoundary(r)||!this.canFocus(v))continue
      if(v===this.input.hover)return v
      // Prefer damageable structures and low-health troops. Distance
      // breaks ties and still permits an early swing into protection.
      const score=tower?Number(structureBlocked(this,u,v)):v.hp
      if(tower&&v.kind==='base'&&!score)base=v
      if(score<priority||score===priority&&d<distance){
        best=v;distance=d;priority=score
      }
    }
    // Preserve an explicit cursor choice above. A press without one can
    // finish the match even if a high ground tower is closer.
    if(base&&best!==base&&crystalFinish(this,u,attackBuffer,lead))return base
    if(best?.kind==='minion')return survivingLastHit(this,best,r,lead,previews)
    return best
  }
  attackTarget(r=attackRange(this.player,this.time),automatic=false,direct=null){
    const u=this.player,{hover,attackMode}=this.input
    if(direct)return dist(u,direct.target)<=attackBoundary(r)&&this.canFocus(direct.target)?direct.target:null
    if(!automatic&&auxiliaryMode(attackMode))return this.auxiliaryTarget(attackMode,r,0)
    r=attackBoundary(r)
    const heroesOnly=!automatic&&attackMode==='hero'
    const locked=heroesOnly?this.lockedHero():this.lockedTarget()
    if(locked){
      // Selecting a camp is not an attack command. Retaliate only once
      // the monster is fighting this hero, as with attack-move.
      if(automatic&&!this.canAutoAttack(u,locked))return null
      return dist(u,locked)<=r?locked:null
    }
    const pinned=this.input.autoTarget
    if(pinned&&(automatic||attackMode==='basic')&&this.settings.autoAttack){
      const v=pinned.target
      if(pinned.life===v.life&&dist(u,v)<=r&&this.canFocus(v)&&(!automatic||this.engaged(u,v))){
        // A temporary immunity pauses the follow-up without losing the tap.
        return automatic&&!this.canAutoAttack(u,v)?null:v
      }
    }
    if(!automatic&&matchesAttackMode(hover,attackMode)&&dist(u,hover)<=r&&this.canFocus(hover))return hover
    return this.target(u,r,automatic,heroesOnly)
  }
  target(u,r,automatic=false,heroesOnly=false){
    const human=manualHero(this)
    if(u===human&&this.settings.target)return this.preferredEnemy(r,{attack:true,automatic,heroesOnly})
    let best=null,cost=Infinity
    // Bots can select their assigned camp and their lane's side objective.
    // Otherwise use the same spawn-ordered opponents as towers and minions.
    const neutral=u.hero&&!heroesOnly&&(u===human||u.camp||
      u.lane===0&&this.sprite.hp||u.lane===2&&this.falcon.hp)
    const candidates=neutral?this.units:this.laneEnemies(u.team)
    for(const v of candidates){
      if(heroesOnly&&!v.hero)continue
      const distance=enemyDistance(u,v,u,r,this.time)
      if(distance<0)continue
      if(v.buff&&u!==human&&u.camp!==v&&!(v.sideObjective&&u.hero&&u.lane===(v===this.sprite?0:2)))continue
      // A worse score cannot win, so avoid scanning every vision source
      // for it. Siege units still prefer any exposed structure in range.
      const structure=buildings(v)
      const siegeTarget=u.siege&&structure&&distance<=u.range
      const d=distance+(v.hero?(u.hero?-3-focusBonus(this,u,v):4):0)
      if(!siegeTarget&&d>=cost)continue
      if(structure&&this.locked(v)||this.concealed(v,u.team,null,u))continue
      if(automatic&&!this.canAutoAttack(u,v))continue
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
  // A decision in the other team's pit must not advance a hero's next
  // proc or the match's Tempest site selection.
  riverRoll(size){
    this.riverSeed=nextSeed(this.riverSeed)
    return Math.floor(this.riverSeed/4294967296*size)
  }
  sample(list){
    this.seed=nextSeed(this.seed)
    return list[Math.floor(this.seed/4294967296*list.length)]
  }
  warn(u,p,radius,delay,kind){
    // A mobile warning has no fixed cast point. Flash and forced movement
    // can both change its center between simulation and drawing.
    const center=p?pos(p):{follow:u,get x(){return u.x},get y(){return u.y}}
    const warning=Object.assign(center,{radius,team:u.team,kind,start:this.time,at:this.time+delay,seen:new Map()})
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
  // A spell shield can consume a contact before it reaches hurt(). Use
  // the same label and protection log for both paths, once per contact.
  blockedHit(u,v,damage,cause,reason){
    if(!v.hp||!(damage>0))return
    if(u===this.player||v===this.player)combatNumber(this,v,damage,'immune')
    const guarded=this.practice?.guard.has(v)
    if(v===this.player&&!guarded)protectedHit(this,u,cause,reason)
    if(this.practice&&u.hero&&v.hero)
      recordPracticeHit(this,u,v,0,null,cause,false,null,guarded?'guard':reason??protectionReason(v,this.time))
  }
  hurt(u,v,damage,magic=false,pure=false,secondary=false,cause='Basic attack',critical=false,shot,basic=cause==='Basic attack'||!!shot?.hammer){
    if(u.retired||!alive(v)||this.winner!==null)return
    if(v.buff){
      if(!u.hero||v.returning)return
      drawAggro(v,u,this.time)
      if(v.wild)for(const mate of v.wild.pack)if(mate!==v&&mate.hp&&!mate.returning)drawAggro(mate,u,this.time)
      damage*=bossMultiplier(u,v,this.time)
    }
    if(u.hero?.id===123&&u.enchant>this.time&&!secondary&&!magic&&!buildings(v))pure=true
    const showHit=u===this.player||v===this.player
    if(this.damageBlocked(v,!pure&&!magic)){
      this.blockedHit(u,v,damage,shotLabel(shot)??cause)
      return
    }
    if(u.hero&&v.hero&&u.team!==v.team)u.heroCombat=v.heroCombat=this.time
    // A final quill or venom shot from the cleared pack still deals
    // damage. Only a new fight retires the next walking suggestion.
    if(showHit&&this.openingClear&&!(u.wild&&!u.hp&&u.side===this.player.team&&
       u.wild.pack[0].buff===this.openingClear.buff))this.openingClear=null
    if(u.hero)u.lastFight=this.time
    if(v.hero)v.lastFight=this.time
    if(!pure)damage=adjustedDamage(this,u,v,damage)
    if(buildings(v)){
      if(this.locked(v))return
      if(damage>0)v.underAttackUntil=this.time+2
      if(u.tempest&&shot?.laneType==='tempestHeavy'&&v.kind==='tower'&&!u.disrupted?.has(v)){
        u.disrupted??=new Set()
        u.disrupted.add(v)
        v.stun=Math.max(v.stun,advanceTime(this.time,towerDisruption))
        this.effect('ring',v,v,'#96e7ff',.7,3)
      }
      damage=siegeDamage(this,u,v,damage)
    }
    if(v.hero&&u.hero&&targetable(u,this.time)){
      for(const d of this.defenses)if(drawsFire(d,u,v)){
        d.focus=u;d.focusAt=this.time;d.chain=0
      }
    }
    if(u.kind==='tower')damage*=towerHitScale(v)
    const t=this.time
    if(canPetrify(u,v,t)&&this.sample([true,false])){
      v.petrifiedUntil=advanceTime(t,stoneDuration*controlDuration(v,t))
      disable(this,u,v,v.petrifiedUntil)
      v.stoneUntil=advanceTime(t,stoneLockout)
    }
    // Only Gao's weapon contacts carry effect 153210. Utility spells,
    // equipment and the dagger itself cannot spend the follow-up.
    const sling=v.dagger&&!secondary&&slingMark(u,v,t)
    if(sling&&(basic||cause===u.hero.skills[0][0]||cause===u.hero.skills[2][0])){
      sling.triggered=true
      if(!(v.indomitable>t))disable(this,u,v,advanceTime(t,slingStun*controlDuration(v,t)))
      if(alive(u))restore(this,u,sling.heal)
    }
    if(u.hero?.id===152){
      u.combatUntil=advanceTime(t,iceRecharge)
      damage+=frozenBonus(u,v,t)
    }
    if(!pure&&u.hero&&v.hero&&u.team!==v.team)damage*=1-towerPenalty(this,u)
    if(v.boots===1421&&!magic&&!pure)damage*=1-.06*bootScale(v)
    if(v.armorUntil>t&&!pure)damage=Math.max(0,damage-armorBlock(v))
    if(!pure&&!buildings(u)&&(v.baseDefense||v.bonus||v.auraDefense||v.wardEnd>t||v.arena?.until>t))
      damage*=defenseMultiplier(u,v,t,magic,secondary)
    // Plating and HP absorb the same post-defense damage.
    if(v.shield&&buildings(v)){
      const block=Math.min(v.shield,damage)
      v.shield-=block;damage-=block
      if(showHit)combatNumber(this,v,block,'plate')
      if(!v.shield)this.breakTowerShield(v)
    }
    if(u.hero?.id===105&&alive(u))spiritContact(u,t)
    if(v.hero?.id===105){
      v.combatUntil=advanceTime(t,5)
      if(!pure)damage*=1-spiritReduction(v)
    }
    if(u.stormUntil>t)u.refreshStorm=advanceTime(t,shieldDelay)
    let layers,savedByCurtain=false,triggeredManaShield=false
    if(v.hero){
      if(cause==='Countersiege'&&damage>0&&v.counterHitAt!==t&&!this.concealed(v,this.player.team)){
        v.counterHitAt=t
        this.effect('counterHit',v,v,null,.6)
      }
      const beforeShields=damage
      const trackLayers=v===this.player||this.practice&&u===this.player
      if(magic&&!pure&&v.defenseItems){
        refreshVeil(v,t)
        if(v.veil){
          const absorbed=Math.min(v.veil,damage)
          v.veil-=absorbed;damage-=absorbed
          if(trackLayers&&absorbed>0)(layers??={}).veil=absorbed
        }
      }
      if(v.stormUntil>t){
        v.refreshStorm=advanceTime(t,shieldDelay)
        const absorbed=Math.min(v.stormShield,damage)
        v.stormShield-=absorbed;damage-=absorbed
        if(trackLayers&&absorbed>0)(layers??={}).storm=absorbed
      }
      if(this.portal.channel?.u===v)interruptTravel(this,v,'Hit')
      this.interruptRecall(v);v.recoverUntil=0
      if(v.rescue&&v.rescueUntil>t){
        const saved=Math.min(v.rescue,damage)
        damage-=saved;v.rescue-=saved
        if(trackLayers&&saved>0)(layers??={}).rescue=saved
        support(this,v.rescuer,v,saved,'shield')
      }
      if(v.lightUntil>t&&v.lightShield){
        const saved=Math.min(v.lightShield,damage)
        v.lightShield-=saved;damage-=saved
        if(trackLayers&&saved>0)(layers??={}).light=saved
        support(this,v.lightSource,v,saved,'shield')
      }
      if(v.bloodUntil>t){
        const absorbed=Math.min(v.furyShield,damage)
        damage-=absorbed;v.furyShield-=absorbed
        if(trackLayers&&absorbed>0)(layers??={}).fury=absorbed
      }
      if(v.iceUntil>t){
        const absorbed=Math.min(v.iceBarrier,damage)
        damage-=absorbed;v.iceBarrier-=absorbed
        if(trackLayers&&absorbed>0)(layers??={}).ice=absorbed
      }
      if(v.manaShieldUntil>t){
        const absorbed=Math.min(v.manaShield,damage)
        damage-=absorbed;v.manaShield-=absorbed
        if(trackLayers&&absorbed>0)(layers??={}).mana=absorbed
      }
      const block=Math.min(v.shield,damage)
      v.shield-=block;damage-=block
      // Sum all shield pools after mitigation, before Destiny clamps
      // lethal damage or a broken shield triggers another attack.
      if(showHit&&damage<beforeShields)combatNumber(this,v,beforeShields-damage,'absorb')
      if(trackLayers&&block>0){
        // Hurricane Hammer spends its short-lived portion first.
        const spin=Math.min(v.spinBarrier||0,block)
        layers??={}
        if(spin)layers.spin=spin
        if(block>spin)layers.shield=block-spin
      }
      if(v.spinBarrier)v.spinBarrier=Math.max(0,v.spinBarrier-block)
      if(block&&!v.shield&&v.hero.id===142&&v.indomitable===v.shieldUntil)
        v.indomitable=Math.max(v.preBeamImmunity||0,v.purifyUntil||0)
      if(v.hero.id===152){
        v.combatUntil=advanceTime(t,iceRecharge)
        if(block&&!magic&&!pure&&!buildings(u))chill(v,u,t)
        if(block&&!v.shield)burstIce(this,v)
      }
      if(damage>=v.hp&&curtainReady(v,t)){
        darkCurtain(v,t)
        savedByCurtain=true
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
        contribute(this,u,v,hit)
      }
    }
    if(u.hero?.id===193)u.combatUntil=advanceTime(t,5)
    if(v.hero?.id===193)v.combatUntil=advanceTime(t,5)
    if(v.hero?.id===184&&damage>0)triggerHymn(this,v)
    const dealt=Math.min(v.hp,damage)
    if(this.practice&&u.hero&&v.hero&&(dealt>0||layers||savedByCurtain))
      recordPracticeHit(this,u,v,dealt,pure?2:magic?1:0,shotLabel(shot)??cause,critical,layers,savedByCurtain?'destiny':null)
    if(v.kind==='base'&&dealt>0)engageCrystal(v,t)
    if(v.boss&&dealt>0){
      // Skill damage can start a practice fight without a basic attack.
      this.clearPitPrompt(v)
      recordPitDamage(v,u.team,dealt)
      if(u.hero&&u.hp)onPitHit(this,v,u,dealt)
      if(u===manualHero(this))v.playerHit=t
    }
    if(v===this.player){
      const label=shotLabel(shot)??cause
      if(layers||savedByCurtain)protectedHit(this,u,label,savedByCurtain?'destiny':'shield',layers,dealt)
      if(dealt>0)incoming(this,u,dealt,pure?'true':magic?'magic':'physical',label,critical)
    }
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
        triggeredManaShield=true
        clearDread(v);clearSlows(v);clearControl(v)
      }
      defenseHit(this,v,u,dealt)
      punisher(v,t)
      if(u.weapons?.has(11210)&&!secondary)applyImperil(v,t,11210)
    }
    if((savedByCurtain||triggeredManaShield)&&canWitness(this,v)){
      // The newest suggestion is first. Prioritize the lethal save if both fire.
      if(triggeredManaShield)witnessCast(this,v,'manaShield')
      if(savedByCurtain)witnessCast(this,v,'curtain')
    }
    if(v.kind==='tower'&&damage>0&&v.hp)this.cue(v,'tower-damage')
    if(earnPlate(v,this.time))this.cue(v,v.team?'tower-generate-red':'tower-generate-blue')
    if(showHit){
      const type=pure?'true':magic?'magic':v.kind==='tower'?'tower':'physical'
      combatNumber(this,v,damage,type,critical&&type!=='tower')
    }
    if(u.hero&&(!secondary||shot?.arrows&&!shot.secondary)&&!pure&&dealt>0&&alive(u)&&!buildings(v)){
      const leech=magic?magicDrain(u,t):basic?attackDrain(u,t):skillDrain(u)
      if(leech&&shot?.drainGroup)shot.drainGroup.min=Math.min(shot.drainGroup.min,dealt*leech)
      else if(leech)restore(this,u,dealt*leech)
    }
    if(u.vanguard&&!pure)slowFromVanguard(v,t)
    if(!secondary&&u.reign>t+1e-8&&u.boltReady<=t&&!buildings(v))queueReign(this,u,v)
    if(alive(v)){
      if(u.jungle&&!pure&&!secondary&&damage>0)startHunt(this,u,v)
      if(u.fury>t&&!pure&&!secondary&&!buildings(v))this.hurt(u,v,furyDamage(v),false,true,false,'Fury')
      return dealt
    }
    if(v.hero){
      v.skyUntil=v.daybreakUntil=v.maimSlow=0
      v.maimed=null
      finishDome(v,t)
      v.manaShield=v.manaShieldUntil=v.excaliburUntil=0
      v.moonRise=v.rewardLeft=v.purgeUntil=0
      if(v.impactField)this.warnings=this.warnings.filter(w=>w!==v.impactField.zone)
      resetDefense(v)
      v.master=v.punisherHeal=null
      v.sparks=v.masterSpeedUntil=v.curtainUntil=0
    }
    v.hunters=null;v.rescue=v.rallyUntil=0;v.link=null;v.rallyEnd=0
    if(v===this.player||v===this.input.order?.target)this.input.order=null
    // Keep the visible form for its final animation, independent of combat buffs.
    if(v.hero||v.buff||v.skin){
      v.defeat={at:t,x:v.x,y:v.y,armored:v.armorUntil>t,legacy:v.legacyUntil>t,visible:!this.concealed(v,this.player.team)}
      // Capture each side before clearing stealth, even in full spectator view.
      if(this.botPlayer||recordings.has(this))v.defeat.redVisible=!this.concealed(v,1)
    }
    if(v.buff)this.recordObjective?.(u,v,shotLabel(shot)??cause)
    if(v.monsterStrike)v.monsterStrike=null
    v.purifyAt=v.purifyUntil=v.rageUntil=v.guardUntil=v.weakenedUntil=v.intimidatedUntil=v.sprintUntil=0
    if(v.guardContacts)v.guardContacts=null
    if(!v.boss)v.indomitable=0
    v.wounded=v.pitSunder=v.pitWeakness=0
    if(v===this.player||v===this.input.lock?.target)this.input.lock=null
    clearDread(v)
    clearSlows(v)
    v.wingSpeed=0
    if(v.hero?.id===142)v.beam=v.busy=0
    if(v.hero?.id===129){
      v.dianMotion=null;v.rageEnd=v.rage=v.rush=v.outburst=v.fury=v.empowered=0
      v.range=v.hero.range
    }
    v.excalibur=v.chargeDash=v.sweepDash=v.cloudStrike=null
    v.halberdSlash=v.halberd=v.arena=null;v.enchant=0
    v.skillRecoveryAt=null
    v.oak=v.vault=null;v.vaultSpeed=v.stormStrike=0
    v.magma=v.tremor=null;v.ramHits=v.nextBolt=v.winds=v.immune=0
    clearControl(v)
    v.songEnd=v.tuneEnd=v.wardEnd=v.healPulse=v.hymn=0;v.recipient=null
    v.whirls=null
    v.charge=v.valiantUntil=v.whirlUntil=0
    v.holyMark=null
    v.hourglass=0
    if(v.hero)v.comboUntil=0
    if(v.hero?.id===112)resetBarrage(v)
    if(v.hero?.id===152)clearIcicles(v)
    v.baseGuardUntil=v.smiteSpeed=0;v.chastiseUntil=0;v.multi=v.shotReady=0
    v.star=null;v.chargingAt=null;v.wildLanding=null;v.peaceUntil=v.wildUntil=v.willUntil=v.starGuard=0;v.stacks=0
    v.lightningDash=v.thunderWindup=null;v.thunderUntil=v.thunderHit=0
    if(v.hero?.id===537)v.range=v.hero.range
    v.volley=null;v.wingFinish=null;v.resolve=0;v.legacyUntil=0;v.rising=0
    // End the ground warning with the caster’s remaining pulses.
    if(v.hero?.id===110||v.hero?.id===152||v.hero?.id===166)for(const f of this.fx){
      if((f.kind==='formation'||f.arthur==='seal')&&f.owner===v||(f.kind==='winter'||f.kind==='prison')&&f.caster===v)f.duration=0
    }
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
    v.blade=v.tempestDash=v.warrior=null;v.summoning=v.brand=0;v.fan=null;v.meteorUntil=v.breeze=0
    cancelTeleport(v)
    v.dewUntil=v.sharedDewUntil=0
    if(v.hero)v.mirrorUntil=v.mirrorRevealedUntil=0
    if(v.reignQueued!=null)v.reignQueued=null
    v.life++;this.reveal(v);v.shadowSpeed=v.fadeSpeed=0;v.dagger=null;v.double=v.strike=null;v.captivated=0;v.burningUntil=0;v.blazeUntil=0;v.mark=null;v.burn=null
    let steal
    if(v.boss||buildings(v)){
      const name=v.boss?bossName(v):v.kind==='base'?'Crystal':['','High ground tower','Inner tower','Outer tower'][v.tier]
      const event={time:this.time,team:u.team,name,lane:v.lane,by:attacker(u)}
      if(v.boss)steal=awardSteal(this,u,v,event)
      this.objectives.push(event)
    }
    if(v.buff){
      shareHunt(this,u,v)
      if(v.sideObjective)return claimSide(this,u,v)
      if(v.wild)return claimWild(this,u,v)
      this.cue(v,v.buff+"-dead")
      if(v.boss)return claimBoss(this,u,v,steal)
      v.deadUntil=this.time+v.respawn
      v.aggro=v.search=null
      const earned=payCamp(this,u,v)
      if(alive(u)){
        u[v.buff]=advanceTime(this.time,golemBuffDuration)
        if(u===this.player)this.notice((v.buff==='azure'?'Azure':'Crimson')+' Golem · +'+earned+' gold')
      }
      return
    }
    if(v.kind==='base'){this.vote=null;this.winner=u.team;return}
    if(v.hero){
      // A boss already in combat can switch to a bot assigned to its
      // pit. Reconsider the route even after a Sanctuary revival.
      v.camp=v.gank=v.route=v.steering=null
      v.returningToCamp=false
      if(beginSanctuary(v,t)){
        if(v.revives===2)spentSanctuary(v)
        return dealt
      }
      if(v.summonUntil)deployNearest(this,v)
      v.spirit=0;v.deaths++
      v.deadUntil=advanceTime(t,this.practice?6+v.level:respawnDelay(t))
      const {killer,contributors,payouts}=awardDefeat(this,v,u)
      if(killer?.dome&&killer.skyUntil>t)killer.skyUntil=advanceTime(t,skyDuration)
      if(killer||!u.buff)this.score[killer?.team??u.team]++
      for(const buff of ['azure','crimson']){
        if(killer&&alive(killer)&&v[buff]>this.time+1e-8)killer[buff]=advanceTime(this.time,golemBuffDuration)
        v[buff]=0
      }
      const event=recordDefeat(this,killer,v,u,contributors,payouts)
      fightDefeat(this,killer,v,event,contributors)
      if(event.aceTeam===v.team)considerSurrender(this,v.team)
      return
    }else if(v.kind==='tower'){
      v.destroyedAt=t
      this.cue(v,'tower-dead')
      for(const m of this.enemies(v,v.range))if(m.kind==='minion'){
        m.siegeSlow=advanceTime(t,3);m.siegeSpeed=1-.3*(4-v.tier)
      }
    }
    if(v.kind==='minion')return rewardMinion(this,u,v)
    if(v.kind==='tower')for(const {hero,gold,xp} of towerRewards(this,v)){
      if(hero===this.player){
        this.cue(hero,'large')
        if(hero.hp)this.effect('gold',v,v,'#ffdf79',102/60,1,'+'+gold+'g').curve='sharedGold'
      }
      hero.gold+=gold
      awardXP(this,hero,xp)
    }
    if(v.kind==='tower'&&v.tier===1)considerSurrender(this,v.team)
  }
  attack(u,v,direction,manualMode){
    if(swingBlocked(u,this.time)||!basicReady(u,this.time))return
    const t=this.time
    if(direction){
      if(v||u!==manualHero(this))return
      if(!(u.hero.id===193&&u.empowered>t||u.hero.id===538&&spearCount(u,t)))return
    }else if(!v||!targetable(v,t))return
    if(u.traceUntil>t)breakStealth(u,t)
    if(u.kind==='base')engageCrystal(u,t)
    if(u.hero){
      u.skillRecoveryAt=null
      // A ranged shot may take several ticks to reach the practice pit.
      if(v?.boss&&u===this.player)this.clearPitPrompt(v)
      exposeAttack(this,u,v)
    }
    u.leap=null
    // Two units on the same spot have no direction between them.
    const facing=direction||dir(u,v)
    if(facing.x||facing.y)u.face=facing
    endRecall(u)
    if(u.hero?.id===153)this.reveal(u)
    const rate=u.hero?attackRate(u,t):null
    const punch=u.hero?.id===537&&inPunchRange(u,v,t)
    const barrage=u.hero?.id===112&&barrageReady(u,t)
    if(u.skin)beginLaneSwing(u,t)
    else if(u.buff)beginMonsterSwing(u,t)
    if(u.buff||u.skin)u.attackAt=t
    const interval=u.hero?liveAttackInterval(u,t,rate):unitAttackInterval(u,t)
    u.next=nextAttackAt(this,u,v,punch?punchInterval(interval,u,t,v):interval)
    u.action='Atk1'
    // Preserve each clip's contact frame as the attack speeds up or slows
    // down. Dashes and Luban's barrage have their own movement or pulse clock.
    const timed=u.empowered>t||u.charge>t
    const recovery=rangedTiming[u.hero?.id]?.recovery??500
    const duration=u.hero&&!timed ? recovery/(1000*rate) : .5
    u.busy=barrage?u.next:u.hero?Math.min(t+duration,u.next):t+duration
    if(direction&&u.hero.id===193){
      u.attackAt=t
      u.swing=-1
      u.lastStrike=null
      return beginTempest(u)
    }
    let drill
    if(u.hero){
      if(v)provokeWave(this,u,v)
      if(v&&this.practice)drill=comboAction(this,u,'A')
      const sequence=basicAttacks(u.hero.id)
      u.swing=nextSwing(u,t,sequence)
      u.attackAt=t
      if(!v)u.lastStrike=null
      else if(u===this.player){
        if(this.pursuitHint?.action==='Attack canceled')this.pursuitHint=null
        u.lastStrike={target:v,life:v.life,until:t+.35,lock:this.input.lock,mode:manualMode??this.input.attackMode}
        const sweep=swingPlan(u,v,t,sequence[u.swing])
        if(sweep)u.lastStrike.sweep=sweep
        if(barrage)u.lastStrike.strafe=true
        if(sunpoolActive(u,t)){
          const hit=sunpoolContact(this,u,v,t,undefined,u.swing)
          if(hit){
            u.lastStrike.sunpoolAt=hit.at[0]
            // Keep the initial estimate for every swing. Homing shots
            // update their preview from the live projectile instead.
            if(u.hero.id===537){
              u.lastStrike.sunpoolOrigin=hit.target
              u.lastStrike.sunpoolLife=hit.target.life
            }
          }
        }
        // Carry an intentional basic attack past the end of the windup.
        // Idle attacks, auxiliary buttons and attack-move never set a pin.
        if(manualMode==='basic'&&this.settings.autoAttack)this.input.autoTarget=u.lastStrike
      }
      u.weaponRoll=weaponRoll(u,t)
      u.action=sequence[u.swing]
      // Ordinary hero swaps start at windup. The release counters and
      // Devara's two stances manage their own deadlines.
      const id=u.hero.id
      if(id!==112&&id!==152&&id!==537){
        const timing=meleeTiming[id]??rangedTiming[id]
        const span=id===123&&u.enchant>t&&u.action==='Atk3'?timing.enchantedThird:timing.window
        u.comboUntil=advanceTime(t,span/1000)
      }
      if(u.hero.id===538){
        u.yingAim=Math.atan2(u.face.x,u.face.y)
        u.yingMoving=!!u.moving
      }
    }
    if(u.hero?.id===538&&spearCount(u,t))return spearAttack(this,u,v,rate)
    if(buildings(u)){
      u.attackAt=t
      this.cue(u,'tower-attack')
    }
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
    if(u.hero?.id===152&&iciclesReady(u,t)){
      u.action='Atk3'
      for(const n of icicles.keys()){
        const shot=rangedShot({u,v,life:v.life,roll:u.weaponRoll,
          ...pos(u),damage:iciclePower(u),ice:true,offset:n-1})
        if(drill)shot.drill=drill
        this.shots.push(shot)
      }
      return
    }
    const cleave=u.hero?.id===129&&u.empowered>t,valiant=u.charge>t
    const empowered=u.empowered>t
    let hammer,ramHits,swingPower,critical=false
    if(u.hero){
      const result=strike(this,u,v,power)
      swingPower=result.swingPower
      power=result.power;critical=result.critical;u.critCharge=result.charge
      if(u.hero.id===169)return bowAttack(this,u,v,result)
      if(result.hammer){
        u.action='Atk3'
        u.comboUntil=advanceTime(t,meleeTiming.hammer.window/1000)
      }
      else if(critical&&criticalClips.has(u.hero.id))u.action='Atk4'
      if(u.hero.id===105)ramHits=heavyStrike(u,v,critical)
      if(cleave)u.empowered=0
      if(result.hammer){
        u.hammer=0
        hammer={damage:result.hammer,slow:hammerSlow(u)}
      }
      if(u.hero.id===167)staffAttack(u,v,t)
    }
    if(u.boss||u.kind==='golem'||u.kind==='wild'){
      u.monsterStrike=monsterStrike(u,v,power)
      return
    }
    const shot={u,v,life:v.life,roll:u.weaponRoll,hammer,ramHits,swingPower,valiant,empowered,critical,sourceLife:u.life,...pos(u),damage:power,speed:(u.hero?u.hero.ranged:u.range>4)?30:55}
    if(drill)shot.drill=drill
    if(u.kind==='tower'){
      // Keep the release tier after a retarget or the tower's destruction.
      shot.towerStage=v.hero?towerStage(u.chain):0
      shot.towerAt=t
      shot.flyAt=advanceTime(t,towerCharge)
      shot.expires=advanceTime(shot.flyAt,towerFlight)
      shot.speed=towerSpeed
      shot.height=3
      shot.towerPath=[]
    }else if(u.kind==='base')stationBolt(shot,t)
    if(u.skin&&u.kind==='minion')windup(shot)
    if(cleave)beginCleave(this,u,v,shot)
    else if(u.hero?.id===193&&empowered)beginTempest(u,shot)
    else{
      if(u.hero?.ranged)rangedShot(shot)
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
    const mode=recastMode(u,i,this.time)
    return mode==='free'?!motionBlocksSkill(u,i,this.time):!!mode
  }
  cooldown(u,i){return skillCooldown(u,i,this.time)}
  flashAim(u,aim){
    if(aim&&(aim.x||aim.y))return aim
    if(u!==manualHero(this))return u.face
    const mode=this.settings.flashAim
    const facing=u.claw?.face||u.halberdSlash?.dir||u.hurricane?.face||
      (u.volley?.end>this.time?u.volley.direction:u.face)
    const slot=mode==='smart'?pendingFlashSkill(this,u):null
    if(slot!=null){
      // A diagonal target at exact reach can round just outside the radius.
      const radius=flashSearchRange(u,slot)+1e-8
      const lock=this.lockedHero()
      const target=lock&&!(lock.invulnerable>this.time)&&dist(u,lock)<=radius?lock:
        this.preferredEnemy(radius,{heroesOnly:true})
      if(target&&dist(u,target)>0){
        const direct=dir(u,target)
        if(!this.settings.leadAim)return direct
        if(u.hero.id===114)return smashFlash(this,u,target,direct)
        if(piercingSkill(u,slot))return piercingFlash(this,u,target,direct,lock===target)
        if(globalSkill(u,slot))return tapGlobal(this,u,target,direct,lock===target,{flash:true})
        if(u.hero.id===106)return tapFan(this,u,target,direct,lock===target,{flash:true})
        return u.hero.id===142?flameFlash(this,u,target,direct):direct
      }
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
    const seen=canWitness(this,u)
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
        const arrival=this.effect('flash',u,u,'#ffe196',10/30)
        arrival.arrival=true
        arrival.start=advanceTime(t,skill.arrival)
        break
      }
      case 'smite':{
        const target=smiteTarget(this,u,aim)
        if(!target){
          if(u===this.player)this.notice(aim?.smiteUnit?'Target unavailable':u.jungle?'No target in range':'No monster or minion in range')
          return false
        }
        // The sword fades at 0.85s. The last Hunter flame can outlive it.
        this.effect('smite',target,target,'#fff199',1.5,2)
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
          restore(this,v,healAmount(v),u)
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
          const {end,slow}=stunWindow(v,t)
          disable(this,u,v,end,'stun',cast)
          v.slow=Math.max(v.slow||0,slow)
          this.interruptRecall(v)
          if(this.portal.channel?.u===v)interruptTravel(this,v,'Stunned')
        }
        this.effect('ring',u,u,'#7acaff',.35,skill.radius).areaSpell=key
        break
      }
      case 'frenzy':
        u.rageUntil=advanceTime(t,skill.duration)
        this.effect('ring',u,u,'#ff7653',.35,2).buffSpell=key
        break
      case 'intimidate':
        u.guardUntil=advanceTime(t,skill.duration)
        u.guardContacts=new Map()
        scanIntimidate(this,u)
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
        const until=advanceTime(t,skill.duration),dread=u.dread>t
        clearDread(u)
        u.bomb?.explode()
        if(!alive(u))break
        applyPurify(u,t,until,dread)
        this.effect('ring',u,u,'#abedff',.5,3).buffSpell=key
        break
      }
      default:return false
    }
    endRecall(u)
    u.commonDuration=cooldown
    u.commonReady=advanceTime(t,cooldown)
    if(seen)witnessCast(this,u,'spell')
    if(skill.audio)this.cue(u,key)
    return true
  }
  tapTarget(i,spec,direct,origin,project){
    const u=this.player,id=u.hero.id
    const sunArrow=id===169&&i===2
    const heroesOnly=sunArrow||direct&&(id===166||id===174)
    // A ground circle can clip a unit beyond its center's travel limit.
    // Free dashes keep their heading assistance even across a gap.
    const radius=id===193&&!i?brandReach(u,this.time,advanceTime(this.time,previewWait(this,0))):
      sunArrow?30:directionalDash(u,i,this.time)?16:
      !direct&&spec.kind==='area'?spec.reach+spec.width:Math.min(16,spec.reach+(spec.front??0))
    // Souleater starts half a unit ahead. A point-blank target
    // inside the blind spot cannot be reached by turning the box.
    const minimum=this.settings.groupAim&&id===123&&i===1?spec.offset:0
    const target=this.preferredEnemy(radius,{heroesOnly,direct,allowBuildings:id===114,origin,minimum,project})
    // After the ordinary search, catch a visible entrant at contact.
    // A dash can also end beyond the front but inside a claw corner.
    if(!target&&this.settings.leadAim&&(id===114&&i===1||id===123&&!i&&this.heroes.some(strikeDash))){
      const frame=i?smashFrame(this):thrustFrame(this)
      const reach=i?Math.hypot(spec.reach,spec.width)+1e-8:radius
      // Skip a leaping target with no available bearing at release.
      const contact=e=>(strikeDash(e)||i&&(!project||project(e)))&&frame.predict(e)
      return this.preferredEnemy(reach,{heroesOnly:true,origin:frame.origin,project:contact})
    }
    if(!target&&this.settings.leadAim&&id===538&&(!i||spec===sweepShape)){
      const entry=i?sweepEntry:moonEntry
      return this.preferredEnemy(radius,{heroesOnly:true,origin,
        project:e=>strikeDash(e)&&!this.concealed(e,u.team)&&entry(this,e,origin??u)})
    }
    if(!target&&this.settings.leadAim&&groundCast(id,i)){
      const delay=previewWait(this,i)+groundDelay(u.hero,spec)
      return this.preferredEnemy(radius,{heroesOnly:true,origin,project:e=>strikeDash(e)&&groundPoint(this,e,delay)})
    }
    // A clock reaching its endpoint still covers the outer rim. Keep
    // the usual search priority for targets inside the projectile box.
    const leadDash=(id===118&&i!==1||id===193&&!i)&&(this.settings.leadAim||this.settings.groupAim)||
      (id===184&&i===1||id===142||id===153&&i===1||id===106&&!i||piercingSkill(u,i))&&this.settings.leadAim
    if(!target&&leadDash){
      const lapse=id===118&&i===2
      const limit=lapse?lapseReach+1e-8:id===184?spec.reach:radius
      const rim=lapse&&this.preferredEnemy(limit,{heroesOnly:true,origin})
      // A visible dash can end inside the throw before the projectile
      // arrives. Only acquire it if the ordinary search found nobody.
      return rim||this.preferredEnemy(limit,{heroesOnly:true,origin,
        project:e=>strikeDash(e)&&strikeDashPoint(this,e,Infinity)})
    }
    return target
  }
  // Health priorities compare heroes first. Use distance to break a tie
  // (especially two full HP bars) and for the non-hero fallback.
  preferredEnemy(radius,{attack=false,automatic=false,heroesOnly=false,direct=false,allowBuildings=attack,origin=this.player,minimum=0,project}){
    const u=this.player,mode=this.settings.target
    const preferHero=direct||mode!=='near'
    let best=null,cost=Infinity,nearest=Infinity
    for(const v of this.units){
      if(!v.hero&&(heroesOnly||preferHero&&best?.hero))continue
      if(!attack&&v.invulnerable>this.time)continue
      // A delayed preview can rank visible targets at the release tick.
      // The cast itself always checks their live positions again.
      const point=project?project(v):v
      if(!point)continue
      const distance=enemyDistance(u,v,origin,radius,this.time,point)
      if(distance<minimum)continue
      const score=v.hero&&mode==='weak'?v.hp/v.max:v.hero&&mode==='absolute'?v.hp:distance
      // Only check sight and tower eligibility if this unit could win.
      const promote=preferHero&&v.hero&&!best?.hero
      if(!promote&&(score>cost||score===cost&&distance>=nearest))continue
      if(buildings(v)&&(!allowBuildings||this.locked(v))||this.concealed(v,u.team))continue
      if(automatic&&!this.canAutoAttack(u,v))continue
      best=v;cost=score;nearest=distance
    }
    return best
  }
  // Resolve from the original gesture. A stationary hold has no explicit
  // aim, even while its indicator follows a moving enemy.
  resolveCast(u,i,aim=null,portrait=null,selection=null,move=this.input.move,queued=null){
    const t=this.time,id=u.hero.id,human=manualHero(this)
    if(portrait&&(u!==human||!this.portraitVisible(portrait)))return {error:'Target unavailable'}
    if(u===human&&!aim&&!portrait&&this.settings.dashAim==='move'&&directionalDash(u,i,t)){
      if(move.x||move.y)aim=unit(move.x,move.y)
    }
    const chosen=u===human?(portrait||this.lockedHero()):null
    const switchable=indicatorSlot(id)===i
    const leap=targetedLeap(id,i),direct=switchable||leap
    const useLock=chosen&&direct&&(portrait||!aim||!leap)
    // Only a still-visible lock may report range or immunity. Both
    // can recover during a hold without losing the original hero.
    if(useLock&&dist(u,chosen)>shape(u.hero,i).reach)return {error:'Out of range'}
    if(useLock&&chosen.invulnerable>t)return {error:'Target immune'}
    const moon=u===human&&id===538&&!i
    const star=u===human&&id===538&&i===2&&!u.star
    const sun=u===human&&id===538&&i===2&&recastMode(u,i,t)
    const cloud=u===human&&id===538&&i===1
    const thunder=u===human&&id===537&&!i
    const swing=u===human&&(!aim||portrait)&&(id===114&&i===1||id===123&&!i)?strikeRelease(this,i):undefined
    const dash=u===human&&(id===167||id===193)&&i===1&&(!aim||portrait)?dashRelease(this):undefined
    const soul=u===human&&id===123&&i===1&&(!aim||portrait)?soulFrame(this):undefined
    const lianWait=u===human&&id===105&&(i===0||i===2)&&(!aim||portrait)&&previewWait(this,i)
    const origin=lianWait?lianOrigin(this,i,advanceTime(t,lianWait)):soul?soul.origin:swing?swing.origin:dash?dash.origin:u===human&&id===142&&(!aim||portrait)?flameOrigin(this,u,i):
      u===human&&id===537&&i<2&&(!aim||portrait)?thunderOrigin(this,u,previewWait(this,i)):
      u===human&&id===153&&i>0&&(!aim||portrait)?gaoOrigin(this,u,i,previewWait(this,i)):
      sun?roaringOrigin(this,advanceTime(t,previewWait(this,i))):
      (moon||cloud||star)&&!aim&&!portrait?yingOrigin(this,u,i,previewWait(this,i)):
      u===human&&id===106&&!i?fanOrigin(this,u,queued):
      u===human&&piercingSkill(u,i)?piercingOrigin(this):
      u===human&&(groundCast(id,i)||supportThrow(id,i))?blastOrigin(this,i):castOrigin(u,i,t)??u
    // Both sources are already validated. Hiding portrait buttons must
    // not disable a hero lock acquired with the precision wheel.
    const releasePoint=lianWait?lianTarget(this,Math.round(lianWait*tickRate)):
      u===human&&(!aim||portrait)&&
        (groundCast(id,i)||supportThrow(id,i)||id===142||id===106&&!i||piercingSkill(u,i)||id===193&&!i?blastRelease(this,i):sweepRelease(this,i))
    const lockedAim=chosen&&(portrait||!aim||useLock)
    if(lockedAim){
      const p=swing?.point(chosen)??(releasePoint?releasePoint(chosen,true):chosen)
      aim={...dir(origin,p),distance:dist(origin,p)}
    }
    // Daji's ultimate samples a fresh eligible target for every heart.
    const hearts=id===109&&i===2
    let target,indicator
    const spec=id===538&&i===2?ultimateShape(u,t):shape(u.hero,i)
    // A highlighted drag, its queued cast and the subsequent approach
    // refer to one enemy life. A new occupant cannot inherit the cast.
    if(selection&&(!direct||u!==human||i!==selection.skill||useLock||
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
    else if(switchable&&u===human&&aim&&
        (aim.distance!=null||aim.fraction!=null||this.settings.skillIndicator==='fan')){
      indicator=skillIndicator(this.settings.skillIndicator,aim,spec.reach)
      target=directionTarget(this,indicator,true,selection?.target)
      if(!target)return {indicator,error:id===174?'No enemy hero in range':'No enemy in range'}
      if(dist(u,target)>spec.reach){
        const walk=pursuitPath(u,target,spec.reach,lockRange)
        if(!walk)return {indicator,error:'No path in lock range'}
        indicator.approach=i
        indicator.walk=walk
        return {indicator,target,aim,v:dir(u,target)}
      }
    }
    else if(u===human&&!aim&&!hearts)target=this.tapTarget(i,spec,direct,origin,dash?.point??soul?.predict??swing?.point??releasePoint)
    else if(id===129&&i===2)target=leapTarget(this,u,aim)
    else if(id===174&&i===2)target=vaultTarget(this,u,aim)
    else if(id===166&&i===2)target=excaliburTarget(this,u,aim)
    else if(!aim&&id===169&&i===2)target=this.enemies(u,30).filter(e=>e.hero&&!this.concealed(e,u.team))
      .sort((a,b)=>dist(a,u)-dist(b,u))[0]
    else if(id===109&&i===1)target=charmTarget(this,u,aim)
    else if(hearts)target=heartTargets(this,u,i,spec.reach)[0]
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
    if(u===human&&spec.snap&&!aim&&!target){
      if(this.settings.noTarget==='cancel')return {error:'No enemy in range'}
      const {x,y}=move
      if(x||y)aim=unit(x,y)
      // A prior Ram drag can leave its wheel distance on u.face. A
      // no-target Tremor inherits the heading only, at full reach.
      else if(id===105&&i===2)aim={x:u.face.x,y:u.face.y}
    }
    const placement=releasePoint&&target&&strikeDash(target)&&releasePoint(target)
    const directStrike=swing&&target&&!aim&&strikeFacing(u,dir(origin,swing.point(target)))
    if(soul?.predict&&target){
      const p=soul.predict(target)??target
      aim=strikeFacing(u,dir(origin,p))
      if(this.settings.groupAim&&target.hero&&!lockedAim)
        aim=strikeAim(this,u,strikeArea(u,spec),target,aim,soul.predict,soul)??aim
    }
    if(dash&&target){
      const bearing=dir(origin,dash.point(target))
      aim=portrait?bearing:id===167?tapAdvance(this,dash,target,bearing):tapTempest(this,dash,target,bearing)
    }
    const strike=strikeArea(u,spec),pierce=piercingSkill(u,i),sling=id===153&&i===1
    if((strike||pierce||sling)&&aim)aim=strikeFacing(u,aim)
    if(sun&&spec===sweepShape&&target?.hero&&!portrait&&(!aim||lockedAim)){
      const direct=aim||strikeFacing(u,dir(origin,placement||target))
      const turn=tapSweep(this,origin,target,direct,lockedAim)
      if(turn!==direct)aim=turn
    }else if(moon&&target?.hero&&!portrait&&(!aim||lockedAim)){
      aim=tapMoon(this,target,aim||strikeFacing(u,dir(origin,placement||target)),lockedAim,origin)??aim
    }else if(thunder&&target?.hero&&!portrait&&(!aim||lockedAim)){
      aim=tapThunder(this,target,aim||dir(origin,placement||target),lockedAim,origin)??aim
    }else if(id===153&&i===2&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)){
      aim=tapStrike(this,target,aim||dir(origin,placement||target),lockedAim,origin)??aim
    }else if(cloud&&target?.hero&&!portrait&&(!aim||lockedAim)){
      aim=tapCloud(this,target,aim||dir(origin,placement||target),lockedAim,origin)??aim
    }else if(id===105&&!i&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)){
      aim=tapRam(this,target,aim||dir(origin,placement||target),lockedAim)??aim
    }else if(id===123&&!i&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&
      (this.settings.leadAim||this.settings.groupAim&&!lockedAim)){
      aim=tapThrust(this,target,aim||directStrike||strikeFacing(u,dir(u,target)),lockedAim)??aim
    }else if(id===114&&i===1&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&
      (this.settings.leadAim||this.settings.groupAim&&!lockedAim)){
      aim=tapSmash(this,target,aim||directStrike||strikeFacing(u,dir(u,target)),lockedAim)??aim
    }else if(id===118&&i!==1&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&
      (this.settings.leadAim||this.settings.groupAim&&!lockedAim)){
      aim=tapTime(this,u,i,target,aim||dir(origin,placement||target),lockedAim,queued,origin)
    }else if(sling&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&this.settings.leadAim){
      aim=tapSling(this,u,target,aim||strikeFacing(u,dir(origin,placement||target)),origin)
    }else if(id===110&&i===2&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&
      (this.settings.leadAim||!lockedAim&&this.settings.groupAim)){
      aim=tapVolley(this,u,target,aim||dir(origin,target),{queued,locked:lockedAim})
    }else if(id===537&&i===1&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&this.settings.leadAim){
      aim=tapJudgment(this,u,target,aim||dir(origin,target),origin)
    }else if(globalSkill(u,i)&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&this.settings.leadAim){
      aim=tapGlobal(this,u,target,aim||dir(u,target),lockedAim)
    }else if((id===142||id===106&&!i)&&u===human&&target?.hero&&!portrait&&(!aim||lockedAim)&&
      (this.settings.leadAim||!lockedAim&&this.settings.groupAim)){
      const point=placement||target
      const direct=aim||{...dir(origin,point),distance:dist(origin,point)}
      if(id===106)aim=tapFan(this,u,target,direct,lockedAim,{origin,position:point})
      else if(i===2)aim=tapBeam(this,u,target,direct,lockedAim,origin)
      else{
        const motion=flameMotion(this,u,i,e=>this.concealed(e,u.team),null,origin)
        aim=i?leadCinders(this,u,target,direct,motion):flameLead(motion,u,target,direct)
        if(this.settings.groupAim&&!lockedAim){
          const assist=i?assistedCinders:assistedBarrage
          aim=assist(this,u,target,aim,motion,origin)
        }
      }
    }else if(u===human&&target?.hero&&(pierce||groundSpell(u.hero,spec))&&
      (!aim&&(this.settings.groupAim||this.settings.leadAim)||lockedAim&&!portrait&&this.settings.leadAim)){
      if(pierce)aim=tapPiercing(this,u,target,aim||strikeFacing(u,dir(origin,placement||target)),lockedAim,origin,placement||target)??aim
      else{
        const point=placement||target
        aim=tapArea(this,spec,target,aim||{...dir(origin,point),distance:dist(origin,point)},lockedAim,origin)??aim
      }
    }else if(id===193&&!i&&u===human&&!portrait&&(!aim||lockedAim)){
      const group=this.settings.groupAim&&!lockedAim
      const hero=target?.hero?target:group&&this.settings.target!=='near'&&this.preferredEnemy(16,{heroesOnly:true,origin})
      if(hero&&(group||this.settings.leadAim)){
        const direction=tapBrand(this,u,hero,aim||dir(origin,placement||hero),group)
        if(direction){aim=direction;target=hero}
      }
    }else if(id===184&&i===1&&u===human&&!portrait&&(!aim||lockedAim)){
      const group=this.settings.groupAim&&!lockedAim
      // A hero outside the ordinary search can still be reached by a bounce.
      const hero=target?.hero?target:group&&this.settings.target!=='near'&&this.preferredEnemy(16,{heroesOnly:true,origin})
      if(hero&&(group||this.settings.leadAim)){
        const point=placement||hero
        const direct=aim||{...dir(origin,point),distance:dist(origin,point)}
        aim=(this.settings.leadAim?tapNote(this,u,hero,direct,group,queued,origin):earwormAim(this,u,hero,direct,origin))??aim
        if(aim)target=hero
      }
    }else if(!aim&&u===human&&this.settings.groupAim){
      if(target?.hero&&strike){
        aim=strikeAim(this,u,strike,target,strikeFacing(u,dir(origin,target)))??null
      }
    }
    if(!aim&&placement)aim={...dir(origin,placement),distance:dist(origin,placement)}
    let v=aim||directStrike||(target?dir(origin,target):u.face)
    // An overlapping tap target supplies no direction. Keep the dash
    // and its rectangular collision axes aligned with the last facing.
    if(((id===105||id===537)&&!i||id===153&&i===2||id===538&&(i===1||i===2&&!u.star))&&!v.x&&!v.y)aim=v=u.face
    // A zero axis would put every unit inside every arrow's collision box.
    if(id===110&&i===2&&!v.x&&!v.y)aim=v=strikeFacing(u,v)
    if((strike||pierce||sling)&&!aim)v=strikeFacing(u,v)
    const limit=spec.kind==='area'?spec.reach:9
    const range=spec.fixed?spec.reach:aim&&spec.kind==='area'?reach(spec,aim):!aim&&target?Math.min(limit,dist(origin,target)):limit
    return {aim,target,v,range,indicator}
  }
  cast(u,i,aim=null,portrait=null,selection=null,move=this.input.move,queued=null){
    const t=this.time
    const id=u.hero.id
    if(u.teleport||u.moonUntil>t)return false
    if(id===142&&alive(u)&&this.canRecast(u,i)){
      u.beam=0;u.busy=0;u.beamEnd=t
      return true
    }
    if(!alive(u)||controlLock(u,t,'skill')||u.beam>t||!u.ranks[i])return false
    if(motionBlocksSkill(u,i,t)||recastOpening(u,i,t)!=null)return false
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
    const result=this.resolveCast(u,i,aim,portrait,selection,move,queued)
    if(result.error){
      if(u===this.player)this.notice(result.error)
      return false
    }
    aim=result.aim
    const {target,v,range}=result
    const facing=id===109&&i===1?dir(u,target):v
    const start=pos(u),color=u.team?'#ff8e62':'#7beaff'
    const cost=bonusCast?0:skillCost(u,i)
    if(u.mana<cost){
      if(u===this.player){
        if(this.onLowMana)this.onLowMana(i)
        else this.notice('Not enough mana')
      }
      return false
    }
    const instant=instantBuff(u.hero,i)
    if(u===manualHero(this)){
      if(queued?.noApproach&&result.indicator?.approach!=null)return false
      if(!instant)this.input.autoTarget=null
      if(this.input.order?.skill!=null)this.input.order=null
      if(result.indicator?.approach!=null){
        // Walking is reversible. Pay the cost and begin the cooldown
        // only when the original target is reached and still eligible.
        endRecall(u)
        this.input.order={target,life:target.life,skill:i,walk:result.indicator.walk}
        u.route=null
        return true
      }
    }
    if(i===2&&!bonusCast&&canWitness(this,u))witnessCast(this,u,'ult')
    if(!instant)cancelBasicWindup(this,u)
    if(id===153)this.reveal(u)
    if(id===112)interruptBarrage(this,u)
    if(u.traceUntil>t)breakStealth(u,t)
    armSword(u,t)
    u.mana-=cost
    this.cue(u,id===537&&i<2&&u.legacyUntil>t?'537-legacy-'+i:id+'-'+(id===538&&bonusCast?3:i))
    endRecall(u)
    const rush=id===129&&i===0
    // Keep the live attack or cast through release. A newly pressed
    // buff can replace the tail of a fully recovered spell animation.
    const keepMotion=rush||instant&&(u.busy>t||u.swingMotion||queued&&u.castMotion)
    if(!keepMotion){
      if(!instant&&(facing.x||facing.y))u.face=facing
      u.action=action(u.hero,i)
      if(!instant&&id!==166)u.busy=t+.65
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
    const drill=this.practice&&comboAction(this,u,String(i+1))
    const burnPower=id===142?burnPerStack(u):0
    const hit=(e,m,stun,slow,pure=false,damage=power*m,magic=false,secondary=false)=>{
      if(u.retired||buildings(e))return
      const timing=drill&&comboContact(this,drill,e)
      const immune=e.invulnerable>this.time
      if(immune||blockSkill(this,e)){
        timing?.(false)
        this.blockedHit(u,e,damage,u.hero.skills[i][0],immune?undefined:'shroud')
        return
      }
      exposeAttack(this,u,e,castLife)
      let controlEnd=stun?0:undefined
      if(stun&&!(e.indomitable>this.time)){
        // Match the tick used by the attack and skill recovery checks.
        controlEnd=advanceTime(this.time,stun*controlDuration(e,this.time))
        disable(this,u,e,controlEnd,'stun',hit)
      }
      if(slow&&!(e.indomitable>this.time))e.slow=Math.max(e.slow,this.time+slow*controlDuration(e,this.time))
      if(id===142){
        damage+=addBurning(e,this.time,burnPower)
        if(u.life===castLife&&u.hp){
          u.blaze=u.blazeUntil>this.time?Math.min(burningLimit,u.blaze+1):1
          u.blazeUntil=e.burningUntil
        }
      }
      if((id===152||id===112)&&!i)e.revealed=Math.max(e.revealed||0,advanceTime(this.time,2))
      // Apply chill after spell blocking and before damage can trigger Mana Shield.
      if(id===152)chill(u,e,this.time)
      if(damage>0){
        const spell=magic||magicSkill(u.hero,i)
        const hp=e.hp,shield=shieldTotal(e,this.time),veil=spell&&!pure&&veilBeforeHit(e,this.time)
        this.hurt(u,e,damage,spell,pure,secondary,u.hero.skills[i][0])
        if(id===142||timing||this.onSound||this.recordSound){
          const landed=e.hp<hp||shieldTotal(e,this.time)<shield||veil>e.veil
          if(id===142&&landed)flameHit(this,e,i)
          timing?.(landed,controlEnd)
          if(landed&&(this.onSound||this.recordSound))contact(this,e,skillContact(id,i,bonusCast,stun))
        }
      }
      if(id===106&&u.hp&&u.life===castLife)u.breeze=breezeEnd(u,this.time)
      return true
    }
    const shield=(amount,duration)=>{u.shield=amount;u.shieldUntil=advanceTime(t,duration)}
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
        castGao(this,u,i,{start,v,hit})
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
        castAngela(this,u,i,{start,v,aim,range,hit,shield})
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
    if(!instant)u.skillRecoveryAt=u.busy>t?t:null
    if(!keepMotion)beginCastMotion(u,i,t,instant?u.face:facing)
    if(u.hp&&!(id===538&&bonusCast)){
      const legacy=id===537&&u.legacyUntil>t&&i<2
      heroVoice(this,u,(legacy?'legacy-':'')+'qer'[i])
    }
    return true
  }
  walkTo(u,goal,dt,pursue=false,reach=0,rings=null){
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
      if(rings){
        next=towerWaypoint(this,u,goal,rings)
        if(!next){
          this.input.order=null
          this.notice('No route outside enemy range')
          return 0
        }
      }else next??=waypoint(u,goal,u.hero?groundRoute:undefined)
      const x=next.x-u.x,y=next.y-u.y,limit=Math.hypot(x,y)
      if(limit<1e-9)return 0
      const heading={x:x/limit,y:y/limit}
      let direction=pursue&&u.hero?pursuitHeading(this,u,heading,dt,limit):heading
      if(this.pulseFields.length&&u.hero&&u!==manualHero(this)){
        direction=skirtField(this,u,direction,goal,dt,limit)
        if(!direction)return 0
      }
      dt=this.walk(u,direction,dt,limit)||0
      if(!dt||direction!==heading||dist(u,next)>1e-7)return 0
      if(dist(u,goal)<=reach+1e-7)return dt
    }
    return 0
  }
  walkSpeed(u,v=u.face,t=this.time,homeSpeed=fountainSpeed(u,t)){
    if(!u.hero)return u.speed*movementPenalty(u,t)
    if(u.rising>t)return heroWalkSpeed(u,0,echoSpeed,1)
    const id=u.hero.id
    const slow=movementPenalty(u,t)
    const haste=u.sprintUntil>t?sprintSpeed(u,t):0
    const charge=u.chargingAt!=null?chargeSpeed(u,t):0
    const rush=id===153?pursuit(this,u,v)-1+(u.fadeSpeed>t?chaseBonus(u):0):0
    const winds=u.winds>t?windsMove(u.ranks[1]-1):0
    const monkeySpeed=(u.shroudSpeed>t?shroudHaste:0)+vaultHaste(u,t)
    const rally=u.rallyUntil>t?rallySpeed(u,t):0
    const flat=(u.peaceUntil>t?peaceMove(u):0)+(u.hourglass>t||u.flux?.until>t?timeSpeed(u,t):0)+(id===110?wingSpeed(u,t):0)+windSpeed(u,t)+(id===193?kaizerFlatMove(u,t):0)
    const speed=(u.wildUntil>t?wildfireMove:0)+(u.overcharge>t?mechSpeed(u,t):0)+(u.hurricane&&!(u.hurricane.end<=t)?spinSpeed(u):0)+rally+monkeySpeed+rush+winds+haste+charge+
      (id===193&&u.brand>t?u.brandRate:0)+(u.stormStrike>t?.05:0)+(markedSpeed(this,u)-1)+
      (u.valiantUntil>t?.3:0)+(u.blazeUntil>t?blazeSpeed(u.blaze):0)+(u.volley?.end>t?volleySpeed:0)
    const activeSpeed=homeSpeed+(u.reign>t?reignSpeed(u,t):0)+(u.smiteSpeed>t?.3:0)+(u.tempestUntil>t?tempestBonus(u,t):0)+(u.traceUntil>t?.3:0)+(u.dome&&u.skyUntil>t?.3:0)+(u.daybreakUntil>t?daybreakSpeed(u.sunpool):0)
    const boost=speed+activeSpeed+(u.fearlessUntil>t?fearless(u,t):0)+(u.curtainUntil>t?.15:0)+(u.masterSpeedUntil>t?.12:0)+(u.moonRise>t?moonSpeed(u,t):0)+
      (u.manaShieldUntil>t?.3:0)+(u.rush>t?.2*(u.rush-t):0)+(u.hymn>t||u.songEnd>t?hymnSpeed(u,t)-1:0)+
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
  spawnCamp(u){
    if(alive(u))return true
    if(this.time+1e-8<u.deadUntil)return false
    awakenCamp(u,this.time,true)
    if(!u.wild)this.cue(u,u.buff+'-born')
    return true
  }
  golem(u,dt){
    const t=this.time
    if(!this.spawnCamp(u))return
    if(u.action==='Look'&&!lookingAround(u,t))u.action='Idle'
    const headingHome=u.returning
    if(!selectCampTarget(u,t)){
      // A reset can finish on this tick when the monster is already
      // home. Retire attached damage before it can start a new fight.
      u.aggro=u.search=u.threat=u.alertAt=null;u.returning=true
      u.burn=u.hunters=u.dagger=u.captivator=null
      u.captivated=u.stacksMagic=u.resistPerStack=0
      clearControl(u)
      clearSlows(u)
    }
    const enemy=u.aggro
    if(u.search)u.moving=false
    if(u.monsterStrike){
      const s=u.monsterStrike,{v,life,damage,at}=s
      // After placement the box is independent of its original target.
      if(u.returning||u.search||t<u.stun||!s.locked&&!targetable(v,t,life)){
        u.monsterStrike=null
        finishMonsterSwing(u,t)
        u.busy=0
        u.action='Idle'
      }else{
        if(!s.locked){
          u.face=monsterFacing(u,v)
          if(s.aim!=null&&t+1e-8>=s.aim){
            s.locked=true
            // These prefabs start at placement, including on a miss.
            // Snapshot both origins before either actor can move again.
            if(u.buff==='spiketail'||u.buff==='firebeak'){
              const scale=(u.next-u.attackAt)/u.interval
              const bird=u.buff==='firebeak'
              const f=this.effect('campSwipe',u,bird?v:u,null,(bird?.56:.3)*scale)
              Object.assign(f,{start:s.aim,owner:u,buff:u.buff,scale,dx:u.face.x,dy:u.face.y})
              if(bird)Object.assign(f,{target:v,life:v.life})
            }
          }
        }
        if(t+1e-8<at)return
        u.monsterStrike=null
        if(s.locked)return resolveSwipe(this,u,damage)
        if(dist(u,v)>u.range)return
        const shot=campShot(u,v,damage,at,t)
        if(shot)this.shots.push(shot)
        else this.monsterHit(u,v,damage)
        return
      }
    }
    // A released projectile or swipe can outlive the attack. Keep the
    // caster planted until its own recovery ends, unless interrupted.
    if(u.returning||t<u.stun){
      finishMonsterSwing(u,t)
      u.busy=0
      if(u.action!=='Burrow')u.action='Idle'
    }else if(campLocked(u,t))return
    if(u.returning){
      u.hp=Math.min(u.max,u.hp+dt*u.max*.7)
      const displaced=displacedFromHome(u)
      // The home radius decides whether to start walking. Once on a
      // route, finish it without snapping the last half unit.
      if(u.den?displaced:headingHome||dist(u,u.spawn)>=campHomeRadius-1e-8){
        this.walkTo(u,u.spawn,dt)
        if(dist(u,u.spawn)>1e-6)return
      }
      // A Lizard already at home can disengage immediately. A displaced
      // one walks to PreReturnToBornPos before diving into the den.
      if(displaced&&u.action!=='Burrow'){
        Object.assign(u,u.spawn,{action:'Burrow',spellAt:t,moving:false})
      }
      if(u.action==='Burrow'&&t+1e-8<u.spellAt+burrowDuration)return
      Object.assign(u,{returning:false,moving:false,route:null,hp:u.max,face:{...u.homeFace},action:'Idle',attackAt:null})
    }else if(enemy&&targetable(enemy,t)&&t>=u.stun){
      if(dist(u,enemy)<=u.range+1e-8)this.attack(u,enemy)
      else{
        u.action='Idle'
        if(!u.holdsGround)this.walkTo(u,enemy,dt,false,u.range)
      }
    }
  }
  monsterHit(u,v,damage,skill,pure=false){
    const hp=v.hp,shield=shieldTotal(v,this.time)
    this.hurt(u,v,damage,false,pure,false,skill||'Basic attack')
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
  // immediate turn back, commit to one goal, longer each time. Walk toward
  // the snapshot only while the same enemy remains visible and targetable.
  steer(u,goal,dt,pursue=false,reach=0){
    const t=this.time
    let s=u.steering
    if(s?.until>t&&s.rival&&(!targetable(s.rival,t,s.rivalLife)||this.concealed(s.rival,u.team,null,u)))s=null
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
        const hero=goal.hero?goal:goal.heroTarget
        const rival=hero&&hero.team!==u.team?hero:null
        Object.assign(s,{goal:pos(goal),pursue,reach,rival,rivalLife:rival?.life})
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
    if(u.hero.id===167&&shroudThreat(this,u,dt)&&this.cast(u,0))return
    if(u.hero.id===174&&windsThreat(this,u,dt)&&this.cast(u,1))return
    if(u.hero.id===118||u.common==='heal'||u.roam?.skill)rescueTeam(this,u,dt)
    if(evadeBeam(this,u,dt))return
    if(u.common==='flash'&&escapeFlash(this,u,home(u.team)))return
    if(!['smite','heal','flash','cleanse','teleport'].includes(u.common)&&combatSpell(this,u,dt))return
    if(evadeSlam(this,u,dt)||evadeSpell(this,u,dt)||evadeCinders(this,u,dt)||
      evadeProjectile(this,u,dt)||evadeBomb(this,u,dt)||evadeField(this,u,dt)||evadeSpin(this,u,dt))return
    const finish=crystalFinish(this,u)
    if(finish){
      const order=activeCall(this,u)
      if(!order||order.objective===finish){
        this.attack(u,finish)
        if(u.next>t)return
      }
    }
    if(evadeDefense(this,u,dt))return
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
    if(needsRetreat(u))u.retreat=true
    if(u.hp>u.max*.8&&u.mana>=u.maxMana*.75)u.retreat=false
    const low=safe&&(u.hp<u.max*.65||u.mana<u.maxMana*.25)
    const drop=(u.retreat||low)&&this.dew.find(d=>d.tower.hp&&d.tower.team===u.team&&d.ready<=t&&
      dist(u,d)<(u.retreat?12:6)&&dist(d,home(u.team))<=dist(u,home(u.team))+1&&
      (u.retreat||clearLine(u,d)))
    // The camp route below times Recovery for a safe crossing. Three
    // quiet seconds can also mean the next monster is about to hit us.
    const clearing=u.hero.lane==='Jungle'&&u.camp&&!u.retreat&&!this.practice
    if(low&&!clearing&&!drop&&!(u.dewUntil>t||u.sharedDewUntil>t)&&this.canRecover(u)&&
      !utilityThreats(this,u,t+recoveryDuration)?.recovery)this.recover(u)
    if(drop||u.retreat||safe&&cutOffAtBase(this,u)){
      if(u.retreat)stealSpeed(this,u)
      if(!drop&&!safe&&holdTowerShare(this,u))return
      if(!drop&&safe){
        const duration=u.hero.id===167?Math.min(recallDuration,nimbusDelay+nimbusTime(dist(u,u.spawn))):recallDuration
        if(fasterToRecall(u,this.walkSpeed(u,dir(u,u.spawn)),duration)&&
          !this.heroes.some(v=>v.team!==u.team&&v.hp&&dist(u,v)<=Math.max(8,v.range+1)&&!this.concealed(v,u.team))&&
          !this.units.some(m=>m.kind==='minion'&&m.team!==u.team&&m.hp&&dist(u,m)<=12&&!this.concealed(m,u.team))&&
          !this.bosses.some(b=>b.hp&&b.aggro===u&&dist(b,u)<=14)&&
          !utilityThreats(this,u,t+duration)?.recall&&this.toggleRecall(u))return
      }
      this.walkTo(u,retreatPoint(this,u,drop||u.spawn),dt,true)
      return
    }
    // A low-health bot uses Shadow Dart to disengage. Leave its heal
    // intact until a new attack would no longer shorten the duration.
    if(u.traceUntil>t+traceGrace&&u.hp<u.max*.45&&this.concealed(u,1-u.team)){
      this.walkTo(u,retreatPoint(this,u,u.spawn),dt,true)
      return
    }
    if(u.hero.id===184&&t>u.busy&&supportTeam(this,u))return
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
        // A responder behind the enemy tower needs the same safe bends
        // as a wounded ally, even if the tower hasn't fired yet.
        this.walkTo(u,retreatPoint(this,u,home(u.team)),dt,true)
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
            dist(v,u)<=12&&!this.concealed(v,u.team))&&
          !utilityThreats(this,u,t+recoveryDuration)?.recovery)this.recover(u)
        this.steer(u,campApproach(this,u,u.camp),dt)
        return
      }
    }
    const hunt=u.camp
    if(hunt&&!hunt.boss&&u.common==='smite'&&hunt.hp<=smiteThreshold(u,hunt,t)){
      if(dist(u,hunt)<=commonSkills.smite.radius&&!reserveSmite(this,u)&&!campFinishes(this,u,hunt)&&
        this.useCommon(u,{smiteUnit:hunt}))return
    }
    let holding=false
    // Hold the outer tower until the first wave catches up. Still defend close dives.
    if(!call&&!push&&!trip&&!u.camp&&u.step===4&&t<firstWave+20&&!u.joinedWave){
      u.joinedWave=this.units.some(m=>m.kind==='minion'&&m.team===u.team&&m.lane===u.lane&&m.hp&&m.step===4)
      holding=!u.joinedWave
    }
    let v=trip?trip.target:assist?riverTarget(this,u,assist):call?signalTarget(this,u,call):
      push||invader||wave||u.camp||u.volley&&barrageTarget(this,u)||
      this.target(u,holding?Math.max(5,attackRange(u,t)):14)
    const laning=!trip&&!call&&!push&&!holding&&!invader&&!wave&&!u.camp
    const peel=laning&&u.roam&&peelTarget(this,u,v)
    if(peel)v=peel
    if(laning&&canHealBetweenWaves(this,u)){
      u.retreat=true
      u.regroupUntil=0
      this.steer(u,u.spawn,dt,true)
      return
    }
    if(v?.hero&&!call?.heroTarget&&!this.canPressure(u,v))v=openRival(this,u)??v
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
    const rallyWave=laning&&!v&&breachRally(this,u)
    if(rallyWave){
      this.steer(u,rallyWave,dt,true,Math.min(u.range,3))
      return
    }
    const sideCamp=laning&&!v&&farmCamp(this,u)
    if(sideCamp)v=sideCamp
    const plan=laning&&lanePlan(this,u,v)
    if(plan)v=plan.target
    let holdLine=false
    // A location call can pick up a defender after the team arrives.
    // Check for tower aggro before engaging, just as for a named target.
    if((!call||v||call.objective||call.heroTarget||call.waveTarget)&&(!u.camp||invader)){
      const order=siege(this,u,v)
      if(order==='leave'){
        u.steering=null
        this.walkTo(u,home(u.team),dt)
        return
      }
      if(laning&&(!order||order==='wait')){
        const song=u.hero.id===184&&!order&&!plan&&songPosition(this,u,v)
        // Leave a ready stun or attack available against a pursuer.
        const interrupt=u.link&&peel&&v===peel&&(dist(u,v)<=attackBoundary(this.attackReach(u))||
          t>u.busy&&!controlLock(u,t,'skill')&&this.canReachWithSkill(u,v))
        const spot=song||(!interrupt&&(u.link||u.roam?.skill?.name==='Starburst')&&starburstPosition(this,u,v))
        if(spot){
          u.steering=null
          if(spot!==u)this.walkTo(u,spot,dt)
          return
        }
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
        if(v?.kind==='tower'&&daybreakBonus(u,t)&&!this.locked(v)&&dist(u,v)>v.range&&dist(u,v)<=attackRange(u,t)&&!unsafeCounter(this,u,v)){
          this.attack(u,v)
          return
        }
        if(v?.hero&&!basicBlocked(u,v,t)&&!unsafeCounter(this,u,v)&&u.hero.ranged&&dist(u,v)<=attackRange(u,t)){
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
      // Empty markers must respect the firing rings just like a chase.
      if(dist(u,call)>2.5)this.steer(u,call,dt,true)
      return
    }
    if(holding&&!v)return
    if(!call&&v?.kind==='minion'&&waitingForFarm(this,u,v)){
      this.call.waiting.set(u,t)
      return
    }
    if(v?.hero&&v.invulnerable>t){
      const d=dist(u,v),reach=attackRange(u,t)
      if(!timeMoonExit(this,u,v,d,reach)){
        if(d>reach)this.steer(u,v,dt,true,reach)
        else kite(this,u,v,d,dt)
      }
      return
    }
    if(laning&&!holdLine&&v&&farmSpacing(this,u,v,dt))return
    if(v&&(u.charge>t||u.empowered>t)&&unsafeCharge(this,u,v))return
    if(plan&&v===plan.target&&!holdLine){
      if(plan.wait)return
      if(plan.finish){
        if(!unsafeCounter(this,u,v))this.attack(u,v)
        return
      }
      if(plan.collect){this.steer(u,plan.collect,dt,true);return}
    }
    if(v){
      const d=dist(u,v)
      if(!holdLine&&u.drawUntil>t&&v.kind==='minion'&&d>u.range&&d<=v.range+.5){
        this.steer(u,home(u.team),dt)
        return
      }
      if(!holdLine&&d>commonSkills.smite.radius&&closingForSmite(this,u,v)){
        this.steer(u,v,dt,true,commonSkills.smite.radius-.2)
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
        const middle=(reach+inner)/2,margin=(reach-inner)/4
        if(v.hero&&d>=hammerReach+inner&&d<=hammerReach+reach&&u.cd[0]<=t&&
            u.hurricane.start+spinDuration>=t+hammerDuration(true)-1e-8){
          const aim=dir(u,v),gap=dist(hammerLanding(u,aim),v)
          if(gap>inner&&gap<=reach&&!unsafeEngage(this,u,0,aim,v)&&this.cast(u,0,aim))return
        }
        if(d>reach-margin)this.steer(u,v,dt,true,middle)
        else if(d<inner+margin)this.walk(u,d?dir(v,u):dir(u,home(u.team)),dt,middle-d)
        return
      }
      if(u.hero.id===153&&v.hero){
        if(d>8&&!u.hiddenUntil&&!u.fade)this.shadow(u)
        if(u.fade>t&&d>u.range){
          this.steer(u,v,dt,true)
          return
        }
      }
      if(unsafeCounter(this,u,v)){
        waitOutCounter(this,u,v,d,dt)
        return
      }
      const blocked=basicBlocked(u,v,t),reach=attackRange(u,t)
      // Take a first shot across the last 125 points of distance. Retreat,
      // tower safety and reflection checks above still take priority.
      if(v.hero&&!blocked&&(u.activeItem===1141||u.activeItem===1156)&&u.hero.ranged&&
        !(u.bowReady>t)&&d>reach&&d<=reach+extraReach&&basicReady(u,t)&&
        !(u.hero.id===112&&barrageReady(u,t))&&!this.concealed(v,u.team)&&
        !unsafeDaybreak(this,u,v)&&useActive(this,u)){
        this.attack(u,v)
        return
      }
      if(!blocked&&u.hero.id===538&&spearCount(u,t)===3&&d<=spearForms[3].reach){this.attack(u,v);return}
      // A spear attack pays back cooldown on both basic skills. Spend
      // the current stack when farming instead of overwriting its window.
      const spearCamp=u.hero.id===538&&v===u.camp&&!v.boss&&spearCount(u,t)
      if(!blocked&&basicReady(u,t)&&(spearCamp||primedAttack(u,t))&&d<=attackBoundary(reach)){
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
      // Follow the released orb with a spell on the same tick as a
      // queued player combo. Basic attacks keep the full 300 ms lock.
      const cinderCombo=u.hero.id===142&&u.action==='Spell2'&&u.walkFrom===t
      if((!buildings(v)||u.hero.id===114||u.hero.id===169)&&(t>u.busy||released||ramCombo||cinderCombo)){
        if(!blocked&&u.hero.id===114&&u.slam>t){
          if(d<=u.range)this.attack(u,v)
          else this.steer(u,v,dt,true)
          return
        }
        for(const i of rotation(this,u,v,d)){
          if(!botCastRange(u,v,d,i)||holdLine&&directionalDash(u,i,t))continue
          if(v.immune>t&&!throughWinds(u,v,i,t))continue
          if(!u.ranks[i]||u.cd[i]>t&&!this.canRecast(u,i)||!inPosition(u,v,d,i,reach,t))continue
          if(u.hero.id===109&&i===2&&v.hero&&!holdLine&&isolateHearts(this,u,v,dt))return
          const aim=combatAim(this,u,v,i,d)
          if(aim&&!unsafeEngage(this,u,i,aim,v)&&this.cast(u,i,aim))return
        }
      }
      // Keep the solo search circle through recovery. Dodges and
      // higher-priority movement have already run, and Q can still chain.
      if(u.hero.id===109&&u.castMotion?.slot===2&&u.busy>t&&v.hero&&
        heartTargets(this,u,2).length===1&&d<=heartRadius)return
      if(u.volley&&!holdLine&&alignBarrage(this,u,v,dt))return
      if(u.fan&&v.hero&&!holdLine&&steerFan(this,u,v,dt))return
      if(laning&&v.hero&&midSpacing(this,u,v,d,dt))return
      if(d<=attackBoundary(reach)){
        if(blocked||v.hero&&!basicReady(u,t))kite(this,u,v,d,dt)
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
    const plan=u===this.player&&this.input.respawnRoute
    if(plan)this.input.respawnRoute=null
    if(u.sanctuary)finishSanctuary(u,t)
    else{
      Object.assign(u,u.spawn,{hp:u.max,mana:u.maxMana,defeat:null,step:u.team?7:1,leg:null,retreat:false,regroupUntil:0,spawnedAt:t})
      if(this.practice)practiceSpawn(u)
      else u.baseGuardUntil=t+guardDuration(t)
      if(plan&&plan.life===u.life&&plan.x===u.x&&plan.y===u.y&&this.winner===null){
        const {goal,path,attackMove,avoid,queue,objectiveWalk}=plan
        const first={goal,path,attackMove,avoid}
        if(objectiveWalk)first.objectiveWalk=objectiveWalk
        this.orderStops([first,...queue],false)
      }
    }
    if(u===this.player)this.cue(u,'revive')
    else this.recordSound?.(u,'revive')
    heroVoice(this,u,'revive')
  }
  landShot(s){
    if(s.laneType==='tempestHeavy'){
      const {arc,height,lift,endOffset}=battlefieldActions.tempestHeavy
      const bolt=this.effect('bolt',s.u,s.v,'#9deaff',arc/1000,.45)
      bolt.start=s.release
      bolt.height=height/1000
      // Keep the full endpoint offset on tall structures. On actors
      // the projectile anchor itself is already at head height.
      bolt.endHeight=(lift+(buildings(s.v)?endOffset:0))/1000
      this.cue(s.u,'reign')
    }
    if(s.spark)return landSpark(this,s)
    if(s.thunder)return landThunder(this,s)
    if(s.venom||s.quill)return this.monsterHit(s.u,s.v,s.damage)
    const t=this.time
    const v=s.v
    // Critical power is fixed at windup. Like nearby victims, the primary
    // can lose or gain a Cudgel mark before the staff actually connects.
    if(s.meleeAt!=null&&s.u.hero?.id===167){
      s.staffMark=staffMark(s.u,v,t)
      s.damage+=s.staffMark?.damage||0
    }
    const timing=s.drill&&comboContact(this,s.drill,v)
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
    timing?.(landed)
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
    if(s.u.hero?.id===142&&landed&&!s.secondary)flameHit(this,v)
    if((buildings(s.u)||s.u.kind==='fountain')&&landed&&!this.concealed(v,this.player.team)){
      const impact=this.effect('defenseImpact',v,v,null,.2,v.hero?3.8:2.6)
      impact.team=s.u.team
      impact.tower=s.u.kind==='tower'
    }
    if((buildings(s.u)||s.u.kind==='fountain')&&before>v.hp)this.cue(v,'tower-hit')
    if(s.u.outburst>t&&s.u.hp&&before>v.hp&&!buildings(v))
      restore(this,s.u,outburstHeal(s.u,before-v.hp))
    if(s.ice&&landed&&!buildings(v))chill(s.u,v,t)
    if(s.u.enchant>t&&alive(s.u)&&!buildings(v)&&landed)restore(this,s.u,basicRecovery(s.u))
  }
  tick(dt,direct){
    // A tick skipped due to death, crowd control or a channel drops the request.
    const {attackPressed,bufferedAttack,tapReleased}=this.input
    this.input.attackPressed=false
    this.input.tapReleased=false
    this.input.bufferedAttack=null
    this.input.focus=null
    const recent=this.player.lastStrike
    if(recent&&(recent.until<=this.time&&!striking(this.player,this.time)&&!piercingActive(this,this.player)&&!pendingSpear(this,this.player)||
      !this.player.hp||recent.life!==recent.target.life||
      !this.canFocus(recent.target)))this.player.lastStrike=null
    const pin=this.input.autoTarget
    if(pin){
      // A one-step command can begin and end while control skips playerActions.
      const u=this.player,v=pin.target
      if(!this.settings.autoAttack||!u.hp||traveling(this,u)||overridesFollowUp(this.input,attackPressed)||
         aimingSkill(this.input)||
         pin.life!==v.life||dist(u,v)>attackBoundary(this.attackReach())||!this.canFocus(v))this.input.autoTarget=null
    }
    if(this.input.lock)this.lockedTarget()
    if(this.pursuitHint){
      const {order,move,attack,preview}=this.input
      // Holding the stick through a cancellation is still the same command.
      // A fresh step after releasing it can dismiss the message.
      const moving=move.x||move.y
      if(!moving)this.pursuitHint.steering=false
      if(order||moving&&!this.pursuitHint.steering||attack||preview||!this.player.hp||this.player.recall||
         this.pursuitHint.until<=this.time)this.pursuitHint=null
    }
    if(this.winner!==null)return
    if(this.practice)refreshPractice(this)
    // Count five-second boundaries once, even after a long frame or replay step.
    const end=advanceTime(this.time,dt)
    const regenTicks=regenCount(this.time,end)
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
    const t=this.time,human=manualHero(this)
    riverPhase(this)
    // Neutrals come after heroes in unit order. Resolve all arrivals
    // and departures before anyone chooses an attack on that tick.
    riverSpawns(this)
    sideSpawns(this)
    for(const c of this.camps)if(!alive(c))this.spawnCamp(c)
    // Expire defenses before movement contacts, scheduled hits or a new
    // shield can use the previous amount. Wuyan refreshes both parts together.
    for(const u of this.heroes){
      if(u.hero.id===142)expireBeam(u,t)
      if(u.hero.id===112)expireBarrage(u,t)
      if(u.hero.id===152&&u.icicleUntil&&t+1e-8>=u.icicleUntil)clearIcicles(u)
      if(u.wildLanding)landWildfire(u,t)
      if(u.shield&&u.hero.id!==117&&t+1e-8>=u.shieldUntil)u.shield=0
    }
    for(const u of this.heroes)if(u.halberd)liftHalberd(u,t)
    for(const u of this.heroes)if(u.hp&&(u.bloodConversion||u.phantomField||u.impactField))defensiveActiveTick(this,u)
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
    trackCall(this,true)
    if(this.walkResult||this.input.order?.objectiveWalk||this.input.respawnRoute?.objectiveWalk)checkObjectiveWalk(this)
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
    // Commit all valid lane weapons together, before any of this step's
    // queued impacts can kill a second troop that has also finished its
    // swing. Damage still resolves in shot order, once per target life.
    for(const s of this.shots)if(s.laneType&&s.u.windup===s)releaseShot(this,s)
    if(this.volleyDraws.length)updateVolleys(this)
    for(const s of this.shots){
      // An aimed strike needs team vision until contact or release. Each
      // bolt has its own release time, including Consort Yu's second hand.
      if(s.expires!=null&&t>s.expires+1e-8){s.done=true;continue}
      if(!targetable(s.v,t,s.life)||(s.meleeAt!=null||s.launch)&&this.concealed(s.v,s.u.team)){
        if(s.u.windup===s){s.u.windup=null;s.u.interrupted=true}
        s.done=true
        continue
      }
      // A new hop may have been appended by the preceding contact.
      if(s.spark&&s.flyAt>=t)continue
      if(s.meleeAt!=null&&!meleeReady(s,t))continue
      // Yu’s second arrow detaches from her hand before its motion starts.
      const flight=s.launch?releaseRanged(s,t,dt):
        s.yuBolt||s.laneType?Math.min(dt,Math.max(0,t-s.release)):s.flyAt>t-dt?Math.max(0,t-s.flyAt):dt
      if(s.done||s.launch||s.u.windup===s||s.flyAt>t+1e-8)continue
      const remaining=dist(s,s.v)-(s.hitRadius||0)
      if(s.direct||s.meleeAt!=null||remaining<=s.speed*flight+1e-8){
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
    if(this.campHeals.length)advanceCampHeals(this,dt)
    for(const u of this.heroes)if(u.hp&&u.defenseItems?.has(1331))capeTick(this,u,dt)
    // A queued cast precedes every walk. Bot casts later in this pass
    // may see a target that has already walked on the current tick.
    this.nextWalker=0
    if(this.input.bufferedSkill)advanceSkill(this)
    if(this.fx.length)retain(this.fx,activeEffect,t)
    if(this.pulseFields.length)retain(this.pulseFields,activeField,t)
    if(this.warnings.length)retain(this.warnings,futureWarning,t)
    this.prepareLaneTargets()
    beginLaneMoves(this)
    for(const u of this.units){
      this.nextWalker++
      u.moving=false
      if(u.squad)u.speed=marchSpeed(u.lane,t,u.marchBase)
      if(u.hunters)huntTick(this,u)
      if(u.burn)burnTick(this,u)
      if(u.sideObjective){sideTick(this,u,dt);continue}
      if(u.boss){riverTick(this,u,dt);continue}
      if(u.buff){this.golem(u,dt);continue}
      if(u.kind==='minion'){
        // HealInstant also targets allied soldiers, even during windup.
        if(u.team<2&&u.hp<u.max)springRecovery(u,t,dt)
        if(!alive(u)||u.windup)continue
        if(u.flight){advanceFlight(this,u,dt);continue}
        if(u.fearUntil>t)flee(this,u,dt)
        if(t<u.stun)continue
        this.bot(u,dt)
        continue
      }
      if(u.hero){
        if(u.summonUntil){
          if(!u.hp&&!u.sanctuary||t+1e-8>=u.summonUntil)deployNearest(this,u)
          else if(u.hp&&u!==human&&t+1e-8>=u.summonUntil-57)summon(this,u,vanguardPlan(this,u).best?.lane)
        }
        if(income)creditGold(u,income)
        if(experience)awardXP(this,u,experience,xpLeader)
        if(u===human){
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
        if(u.points&&(u!==human||t>=u.autoAt&&autoSkills(this.settings,u.hero.id)))this.autoUpgrade(u)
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
        if(u.hero.id===537)u.range=thunderRange(u,t)
        if(u.hero.id===129&&!(u.rageEnd>t))u.range=u.hero.range
        if(u.hero.id===193){
          if(u.armorHealth&&t>=u.armorUntil){
            u.max-=u.armorHealth;u.armorHealth=0;u.hp=Math.min(u.max,u.hp)
          }
          const recovery=bladeRecovery(u,t,dt)
          if(recovery){
            restore(this,u,u.max*recovery)
            u.mana=Math.min(u.maxMana,u.mana+u.maxMana*recovery)
          }
        }
        if(u.hero.id===117)updateEarth(u,t)
        if(u.hero.id===152&&u.combatUntil<=t&&u.shield<iceCapacity(u))iceShield(u)
        if(u.hero.id===153)advanceShadow(this,u)
        if(u.recall){
          if(u.stun>t||u.silence>t)this.interruptRecall(u)
          else if(u===human&&(this.input.move.x||this.input.move.y||this.input.attack))endRecall(u)
        }
        if(u.nimbus)advanceNimbus(u,t)
        if(u.recall&&t>=u.recall){
          if(u.nimbus)u.landedAt=t
          else u.returnedAt=t
          endRecall(u)
          Object.assign(u,u.spawn)
          returnToLane(this,u,true)
          u.step=u.team?7:1;u.route=u.leg=null
          if(u.landedAt===t)this.effect('ring',u,u,'#75eaff',cloudFade,2.5)
        }
        regenerate(u,t,dt,regenTicks)
        if(u.hero.id===105){
          const heal=spiritTick(u,t,dt)
          if(heal)restore(this,u,heal)
        }
        springRecovery(u,t,dt)
        if(u.hero.id===166)holyVanguard(this,u)
      }
      if(!alive(u)||buildings(u))continue
      // A manual break must reach playerActions on this same tick. Waiting
      // for portalTick would consume a short press or a single stick step.
      if(u===human&&(u.teleport||this.portal.channel?.u===u)){
        const reason=travelBreak(this,u,!!u.teleport)
        if(reason==='Attack'||reason==='Moved')interruptTravel(this,u,reason)
      }
      if(u.moonUntil>t||u.teleport)continue
      const automatic=u!==human&&(!this.practice||this.practice.ai&&!u.puppet)
      if(automatic&&u.activeItem){
        const fighting=u.heroCombat>t-1
        if(dispelEquipped(u)){
          if(dispelPlan(this,u,dt))useActive(this,u)
        }else if(moonEquipped(u)){
          if((u.hp<u.max*.25&&fighting||moonThreat(this,u,dt))&&moonguard(this,u))continue
        }else if(fighting){
          const low=u.hp<u.max*.45&&[1328,1350,1161,1327].includes(u.activeItem)
          const close=[1341,1351].includes(u.activeItem)&&this.enemies(u,impactRadius(u.activeItem===1351)).some(e=>e.hero&&!this.concealed(e,u.team))
          if(low||close||[1141,1156].includes(u.activeItem))useActive(this,u)
        }
      }
      // An instant control break can be legal during an attack windup.
      if(automatic&&u.common==='cleanse'){
        purifyBot(this,u)
        if(!u.hp)continue
      }
      if(u.windup)continue
      // Her shield blocks control. Once it breaks, a stun or silence ends the channel.
      if(u.beam>t&&u.hero?.id===142&&beamInterrupted(u,t)){u.beam=u.busy=0;u.beamEnd=t}
      if(t<u.beam){
        let aim
        if(u===human)aim=this.input.beamAim||this.input.move
        else aim=beamAim(this,u)
        turnBeam(u,aim,dt)
      }
      // Keep the final tap through a fixed cast without interrupting it.
      const botDash=(u.chargeDash||u.sweepDash)&&u!==human
      if(botDash||actionBlocked(this,u,t)){
        if(u===human&&(attackPressed||bufferedAttack)&&bufferedCast(u,t))
          this.queueCastAttack(dt,attackPressed,bufferedAttack,direct)
        // A skill can lock walking while instant spells or Rescue are
        // still legal. Keep normal targeting and casting suspended.
        if(automatic){
          if(!botDash&&u.common==='smite'&&secureObjective(this,u,true))continue
          if(u.common==='heal'||u.roam?.skill?.name==='Rescue')rescueTeam(this,u,dt,true)
        }
        continue
      }
      if(this.practice&&(!this.practice.ai||u.puppet)&&u.hero&&u!==human){
        if(u.fearUntil>t)flee(this,u,dt)
        else if(this.practice.patrol)walkTarget(this,u,dt)
        continue
      }
      if(u.fearUntil>t)flee(this,u,dt)
      if(u!==human&&u.chargingAt!=null&&(u.stun>t||u.silence>t||u.fearUntil>t))u.chargingAt=null
      if(t<u.stun&&(u===human||u.hero?.id!==129))continue
      if(u===human)this.playerActions(dt,attackPressed,bufferedAttack,direct)
      else this.bot(u,dt)
    }
    this.nextWalker=null
    finishLaneMoves(this,dt)
    for(const u of this.heroes)if(u.guardContacts)scanIntimidate(this,u)
    // Both teams get the same final step to enter or leave range. Check
    // cover and focus after movement, independent of roster placement.
    for(const d of this.defenses){
      if(!alive(d))continue
      this.defend(d)
      if(d.kind==='base')repairCrystal(d,t,dt)
    }
    if(this.practice){
      tickEnemyCast(this)
      // Even a single paused training step must show the impact it resolved.
      const drill=this.practice.drill
      if(drill?.timing)updateTiming(this,drill)
    }
    this.laneCount=-1
    advanceGust(this)
    if(this.siegeTrip)reviewSiege(this)
    portalTick(this)
    if(this.siegeTrip||this.call?.reinforcement)updateSiege(this)
    tickSpirits(this)
    for(const hero of this.heroes){
      if(hero.swingMotion?.strafe!=null&&(!hero.hp||hero.stun>t||hero.moonUntil>t||hero.teleport))
        interruptBarrage(this,hero)
      if(hero.cloudStep){trackCharge(hero,t);sampleCharge(this,hero)}
      recoverSwing(hero,t)
      recoverCast(hero,t,hero.teleport?hero:this.portal.channel?.u)
    }
    trackCall(this)
    // A monster can fall after the hero's turn, including on a tick
    // where a channel, stun or respawn blocks normal movement.
    if(this.input.order?.objectiveWalk||this.input.respawnRoute?.objectiveWalk)checkObjectiveWalk(this)
    for(const u of this.heroes)if(u.gank)trackGank(this,u)
    // Movement after the shot pass can break vision for a single tick.
    // Cancel only strikes still waiting for contact or hand release.
    if(this.shots.length)retain(this.shots,keepWindup,this)
    // Enemies acting after the player can leave sight or reach before
    // the next draw. Don't show a queued hit or revive it on re-entry.
    if(this.input.lock)this.lockedTarget()
    if(this.input.bufferedSkill)checkSkillRequest(this)
    const queued=this.input.bufferedAttack
    const landing=queued?.target&&attackScene(this)
    if(landing&&(!this.player.hp||!reservationLock(queued,this.input.lock)||
       queued.life!==queued.target.life||!this.canFocus(queued.target)||dist(landing.player,queued.target)>attackBoundary(landing.attackReach()))){
      if(this.input.focus===queued.target)this.input.focus=null
      this.input.bufferedAttack=null
      this.lostSwing(queued,tapReleased)
    }
    // A windup or stun can skip playerActions for an entire gesture.
    // Steering and Attack still stop the route, even if released by recovery.
    if(this.input.order){
      const {order,move,attack}=this.input
      if(move.x||move.y||attack){
        if(order.target)this.endPursuit()
        else this.input.order=null
      }else if(order.target)this.checkPursuit() // Enemies may have moved after the player.
    }
    observeMovement(this,dt)
    observeScouting(this)
    settleFights(this)
    sampleEconomy(this)
  }
}
