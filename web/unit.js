// Every field that combat can put on a unit, declared up front and most
// used first. Units that gain fields one at a time each end up with a
// private layout, and then no property read in the simulation can be
// cached. One class per family keeps the whole match on four layouts.
// An undeclared field still works. tests/unit.test.js reports it.

class Hero{
  constructor(s){
    this.x=s.x;this.y=s.y;this.team=s.team;this.kind=s.kind;this.hp=s.hp;this.max=s.max;this.atk=s.atk;this.range=s.range
    this.next=s.next;this.interval=s.interval;this.speed=s.speed;this.face=s.face;this.stun=s.stun;this.slow=s.slow
    this.silence=s.silence;this.step=s.step;this.life=s.life;this.hero=s.hero;this.recall=s.recall;this.lane=s.lane
    this.ranks=s.ranks;this.action=s.action;this.busy=s.busy;this.halberd=s.halberd;this.common=s.common
    this.teleport=s.teleport;this.invulnerable=s.invulnerable;this.level=s.level;this.nimbus=s.nimbus
    this.indomitable=s.indomitable;this.attackAt=s.attackAt;this.swingMotion=s.swingMotion;this.mana=s.mana
    this.sweepDash=s.sweepDash;this.immune=s.immune;this.spawn=s.spawn;this.bag=s.bag;this.star=s.star;this.roam=s.roam
    this.shield=s.shield;this.untargetableUntil=s.untargetableUntil;this.bonus=s.bonus;this.cd=s.cd;this.maxMana=s.maxMana
    this.moving=s.moving;this.beam=s.beam;this.deadUntil=s.deadUntil;this.tempestDash=s.tempestDash;this.volley=s.volley
    this.shroud=s.shroud;this.retreat=s.retreat;this.lightningDash=s.lightningDash;this.chargingAt=s.chargingAt
    this.empowered=s.empowered;this.hurricane=s.hurricane;this.leap=s.leap;this.camp=s.camp;this.sanctuary=s.sanctuary
    this.tremor=s.tremor;this.staffDash=s.staffDash;this.weapons=s.weapons;this.hammerDash=s.hammerDash
    this.mechJump=s.mechJump;this.chargeDash=s.chargeDash;this.damage=s.damage;this.magic=s.magic
    this.defenseItems=s.defenseItems;this.armorUntil=s.armorUntil;this.fan=s.fan;this.gold=s.gold;this.strike=s.strike
    this.bomb=s.bomb;this.claw=s.claw;this.halberdSlash=s.halberdSlash;this.walkFrom=s.walkFrom;this.burn=s.burn
    this.dianMotion=s.dianMotion;this.rising=s.rising;this.route=s.route;this.excalibur=s.excalibur;this.mechSpin=s.mechSpin
    this.shotReady=s.shotReady;this.traceUntil=s.traceUntil;this.vault=s.vault;this.magicItems=s.magicItems
    this.magma=s.magma;this.defeat=s.defeat;this.heroCombat=s.heroCombat;this.swing=s.swing;this.commonReady=s.commonReady
    this.flux=s.flux;this.jungle=s.jungle;this.oak=s.oak;this.arena=s.arena;this.blade=s.blade;this.link=s.link
    this.master=s.master;this.shieldUntil=s.shieldUntil;this.fearUntil=s.fearUntil;this.hunters=s.hunters
    this.dagger=s.dagger;this.hiddenUntil=s.hiddenUntil;this.mark=s.mark;this.points=s.points;this.activeItem=s.activeItem
    this.slam=s.slam;this.capeAt=s.capeAt;this.charge=s.charge;this.lastStrike=s.lastStrike;this.quake=s.quake
    this.runYaw=s.runYaw;this.enchant=s.enchant;this.lastFight=s.lastFight;this.reign=s.reign;this.songEnd=s.songEnd
    this.castMotion=s.castMotion;this.runDistance=s.runDistance;this.tuneEnd=s.tuneEnd;this.beamStart=s.beamStart
    this.kills=s.kills;this.legacyUntil=s.legacyUntil;this.thunderWindup=s.thunderWindup;this.assists=s.assists
    this.holyMark=s.holyMark;this.summoning=s.summoning;this.veil=s.veil;this.whirls=s.whirls;this.armorHealth=s.armorHealth
    this.counterUntil=s.counterUntil;this.spirit=s.spirit;this.xp=s.xp;this.deaths=s.deaths;this.fade=s.fade
    this.phantomField=s.phantomField;this.rescue=s.rescue;this.arcana=s.arcana;this.combatUntil=s.combatUntil
    this.spawnedAt=s.spawnedAt;this.thunderHit=s.thunderHit;this.warrior=s.warrior;this.daybreakUntil=s.daybreakUntil
    this.double=s.double;this.multi=s.multi;this.weaponRoll=s.weaponRoll;this.wildLanding=s.wildLanding;this.boots=s.boots
    this.frozen=s.frozen;this.gank=s.gank;this.hits=s.hits;this.hymn=s.hymn;this.mirrorRevealedUntil=s.mirrorRevealedUntil
    this.rageEnd=s.rageEnd;this.skyUntil=s.skyUntil;this.spinBarrier=s.spinBarrier;this.detected=s.detected;this.fury=s.fury
    this.hammer=s.hammer;this.impactField=s.impactField;this.launchedUntil=s.launchedUntil;this.meteorUntil=s.meteorUntil
    this.nextBolt=s.nextBolt;this.autoOrder=s.autoOrder;this.breeze=s.breeze;this.cloudStep=s.cloudStep
    this.critCharge=s.critCharge;this.mirror=s.mirror;this.overcharge=s.overcharge;this.recoveryReady=s.recoveryReady
    this.resolve=s.resolve;this.skyLanding=s.skyLanding;this.vanguardAt=s.vanguardAt;this.wingSpeed=s.wingSpeed
    this.barrageUntil=s.barrageUntil;this.bloodUntil=s.bloodUntil;this.captivated=s.captivated;this.dewUntil=s.dewUntil
    this.guardHeal=s.guardHeal;this.guardUntil=s.guardUntil;this.punisherHeal=s.punisherHeal;this.rush=s.rush
    this.taken=s.taken;this.thunderCast=s.thunderCast;this.winds=s.winds;this.yingCast=s.yingCast;this.beamShot=s.beamShot
    this.cloudStrike=s.cloudStrike;this.excaliburUntil=s.excaliburUntil;this.fearlessUntil=s.fearlessUntil
    this.furyShield=s.furyShield;this.inactiveRoam=s.inactiveRoam;this.moonRise=s.moonRise;this.phantomUntil=s.phantomUntil
    this.rage=s.rage;this.recoverUntil=s.recoverUntil;this.refreshStorm=s.refreshStorm;this.roamClock=s.roamClock
    this.sparks=s.sparks;this.stars=s.stars;this.tempestUntil=s.tempestUntil;this.boltReady=s.boltReady
    this.curtainUntil=s.curtainUntil;this.dread=s.dread;this.healPlans=s.healPlans;this.hunts=s.hunts
    this.iceBarrier=s.iceBarrier;this.impactSlow=s.impactSlow;this.intensity=s.intensity;this.levelAt=s.levelAt
    this.nextStar=s.nextStar;this.observed=s.observed;this.petrifiedUntil=s.petrifiedUntil;this.purgeUntil=s.purgeUntil
    this.rallyUntil=s.rallyUntil;this.rescuer=s.rescuer;this.shadowRefill=s.shadowRefill;this.soulUntil=s.soulUntil
    this.springPulseAt=s.springPulseAt;this.wardEnd=s.wardEnd;this.wildUntil=s.wildUntil;this.willUntil=s.willUntil
    this.auraDefense=s.auraDefense;this.auraSpeed=s.auraSpeed;this.autoAt=s.autoAt;this.azure=s.azure
    this.damageTo=s.damageTo;this.earth=s.earth;this.frostEnd=s.frostEnd;this.guardContacts=s.guardContacts
    this.hourglass=s.hourglass;this.leg=s.leg;this.lightUntil=s.lightUntil;this.manaShield=s.manaShield
    this.outburst=s.outburst;this.portalRotation=s.portalRotation;this.purifyUntil=s.purifyUntil;this.rageUntil=s.rageUntil
    this.ramHits=s.ramHits;this.recipient=s.recipient;this.revives=s.revives;this.shadowReady=s.shadowReady
    this.sharedDewUntil=s.sharedDewUntil;this.sprintUntil=s.sprintUntil;this.starPulse=s.starPulse
    this.traceBreak=s.traceBreak;this.whirlUntil=s.whirlUntil;this.baseGuardUntil=s.baseGuardUntil;this.beamEnd=s.beamEnd
    this.bloodConversion=s.bloodConversion;this.botBuild=s.botBuild;this.brand=s.brand;this.campSlow=s.campSlow
    this.chastiseUntil=s.chastiseUntil;this.chill=s.chill;this.enlightenment=s.enlightenment
    this.frostbiteReady=s.frostbiteReady;this.iceCast=s.iceCast;this.icicleUntil=s.icicleUntil;this.landedAt=s.landedAt
    this.lapseSlow=s.lapseSlow;this.leapSpeed=s.leapSpeed;this.maimSlow=s.maimSlow;this.manaShieldUntil=s.manaShieldUntil
    this.ownedRoam=s.ownedRoam;this.primalUntil=s.primalUntil;this.reignQueued=s.reignQueued;this.shroudSpeed=s.shroudSpeed
    this.siegeSlow=s.siegeSlow;this.skillOrder=s.skillOrder;this.starGuard=s.starGuard;this.teleportedAt=s.teleportedAt
    this.vanguardSlow=s.vanguardSlow;this.windCast=s.windCast;this.wingFinish=s.wingFinish;this.wounded=s.wounded
    this.afterglow=s.afterglow;this.auraSource=s.auraSource;this.autoPurchase=s.autoPurchase;this.baseDefense=s.baseDefense
    this.bend=s.bend;this.blazeUntil=s.blazeUntil;this.chastise=s.chastise;this.cloudPath=s.cloudPath
    this.darkReign=s.darkReign;this.dodge=s.dodge;this.grenadeCast=s.grenadeCast;this.hymnReady=s.hymnReady
    this.iceUntil=s.iceUntil;this.imperil=s.imperil;this.intimidatedUntil=s.intimidatedUntil;this.mirrorUntil=s.mirrorUntil
    this.purifyAt=s.purifyAt;this.recentLoss=s.recentLoss;this.revivedAt=s.revivedAt;this.rewardAt=s.rewardAt
    this.rewardLeft=s.rewardLeft;this.shoves=s.shoves;this.skillRecoveryAt=s.skillRecoveryAt;this.song=s.song
    this.soulNext=s.soulNext;this.stacks=s.stacks;this.stacksMagic=s.stacksMagic;this.steering=s.steering
    this.stormStrike=s.stormStrike;this.structureDamage=s.structureDamage;this.thunderUntil=s.thunderUntil;this.tune=s.tune
    this.valiantUntil=s.valiantUntil;this.weakenedUntil=s.weakenedUntil;this.arcanaStats=s.arcanaStats
    this.auraMana=s.auraMana;this.auraRegen=s.auraRegen;this.barrage=s.barrage;this.bootReady=s.bootReady
    this.brandRate=s.brandRate;this.burning=s.burning;this.burningUntil=s.burningUntil;this.capePulse=s.capePulse
    this.coldUntil=s.coldUntil;this.fadeSpeed=s.fadeSpeed;this.fearless=s.fearless;this.featherSlow=s.featherSlow
    this.fights=s.fights;this.freezeSlow=s.freezeSlow;this.guardHits=s.guardHits;this.healPulse=s.healPulse
    this.impactRate=s.impactRate;this.masterSpeedUntil=s.masterSpeedUntil;this.monkeyCast=s.monkeyCast
    this.purgeStacks=s.purgeStacks;this.rallyEnd=s.rallyEnd;this.regroupUntil=s.regroupUntil
    this.returningToCamp=s.returningToCamp;this.reviveReady=s.reviveReady;this.shadowSpeed=s.shadowSpeed
    this.shadowSpent=s.shadowSpent;this.shockUntil=s.shockUntil;this.slamSlow=s.slamSlow;this.stoneUntil=s.stoneUntil
    this.swapReady=s.swapReady;this.timeSlow=s.timeSlow;this.traceRegen=s.traceRegen;this.tunePulse=s.tunePulse
    this.vaultSpeed=s.vaultSpeed;this.ward=s.ward;this.attackers=s.attackers;this.blaze=s.blaze;this.bombSlow=s.bombSlow
    this.buildLog=s.buildLog;this.campStacks=s.campStacks;this.cdDuration=s.cdDuration;this.charmEnd=s.charmEnd
    this.comboUntil=s.comboUntil;this.crimson=s.crimson;this.curtainAge=s.curtainAge;this.daggerSlow=s.daggerSlow
    this.drain=s.drain;this.dryadSlow=s.dryadSlow;this.excaliburStacks=s.excaliburStacks;this.featherRate=s.featherRate
    this.grenadeSlow=s.grenadeSlow;this.halberdStart=s.halberdStart;this.healing=s.healing;this.iceArmor=s.iceArmor
    this.imperilItem=s.imperilItem;this.maimRate=s.maimRate;this.midTrip=s.midTrip;this.peaceUntil=s.peaceUntil
    this.preBeamImmunity=s.preBeamImmunity;this.resistPerStack=s.resistPerStack;this.retreatPath=s.retreatPath
    this.returnedAt=s.returnedAt;this.ripper=s.ripper;this.scarSlow=s.scarSlow;this.shadowDuration=s.shadowDuration
    this.sharedAura=s.sharedAura;this.slamRate=s.slamRate;this.smiteSpeed=s.smiteSpeed;this.tempestCount=s.tempestCount
    this.thunderStep=s.thunderStep;this.vamp=s.vamp;this.veilReady=s.veilReady;this.yingMoving=s.yingMoving
    this.baseSpeed=s.baseSpeed;this.bountyStep=s.bountyStep;this.brandSlow=s.brandSlow;this.buildStep=s.buildStep
    this.chillStacks=s.chillStacks;this.cinderSlow=s.cinderSlow;this.commonDuration=s.commonDuration
    this.curtainReady=s.curtainReady;this.dianSlow=s.dianSlow;this.dianStart=s.dianStart;this.drawUntil=s.drawUntil
    this.echoReady=s.echoReady;this.excaliburReady=s.excaliburReady;this.exposed=s.exposed;this.fixedSpell=s.fixedSpell
    this.fullSpiritAt=s.fullSpiritAt;this.ganked=s.ganked;this.guardReady=s.guardReady;this.haste=s.haste
    this.heartApproachUntil=s.heartApproachUntil;this.heavyAt=s.heavyAt;this.hymnPulse=s.hymnPulse;this.iceReady=s.iceReady
    this.joinedWave=s.joinedWave;this.landing=s.landing;this.lastAttacker=s.lastAttacker;this.launchDuration=s.launchDuration
    this.lightReady=s.lightReady;this.lostSight=s.lostSight;this.maimReady=s.maimReady;this.maimed=s.maimed
    this.manaShieldReady=s.manaShieldReady;this.masterReady=s.masterReady;this.midFarmAt=s.midFarmAt
    this.moonReady=s.moonReady;this.pitSunder=s.pitSunder;this.pitWeakness=s.pitWeakness;this.portalUsedAt=s.portalUsedAt
    this.primalEarly=s.primalEarly;this.punisherReady=s.punisherReady;this.sharedAuraAt=s.sharedAuraAt
    this.shockReady=s.shockReady;this.smiteSlow=s.smiteSlow;this.spinEnd=s.spinEnd;this.staffCombo=s.staffCombo
    this.stunStart=s.stunStart;this.thrustUntil=s.thrustUntil;this.thunderShieldSource=s.thunderShieldSource
    this.torment=s.torment;this.vaultBoost=s.vaultBoost;this.yingAim=s.yingAim;this.brandPenalty=s.brandPenalty
    this.campSource=s.campSource;this.captivator=s.captivator;this.charmAt=s.charmAt;this.checkExitAt=s.checkExitAt
    this.cinderRate=s.cinderRate;this.decay=s.decay;this.dianRate=s.dianRate;this.dryadRate=s.dryadRate
    this.dryadStacks=s.dryadStacks;this.falconWaitLife=s.falconWaitLife;this.falconWaitUntil=s.falconWaitUntil
    this.flashCheck=s.flashCheck;this.freezeCount=s.freezeCount;this.freezeRate=s.freezeRate;this.halberdSlow=s.halberdSlow
    this.hammerSlow=s.hammerSlow;this.healSpeed=s.healSpeed;this.lightSource=s.lightSource;this.mechSlow=s.mechSlow
    this.midCheck=s.midCheck;this.moonHeal=s.moonHeal;this.nextGankLook=s.nextGankLook;this.nextNumberLeft=s.nextNumberLeft
    this.nextScan=s.nextScan;this.nextShop=s.nextShop;this.plateHit=s.plateHit;this.rallyItem=s.rallyItem
    this.rallyPower=s.rallyPower;this.rallyStart=s.rallyStart;this.repathAt=s.repathAt;this.replaySlot=s.replaySlot
    this.revealed=s.revealed;this.silenceStart=s.silenceStart;this.skirt=s.skirt;this.soulSize=s.soulSize
    this.streak=s.streak;this.strideStart=s.strideStart;this.sunSlow=s.sunSlow;this.teleportCheck=s.teleportCheck
    this.timeRate=s.timeRate;this.vaultSlow=s.vaultSlow;this.chainKills=s.chainKills;this.grenadeRate=s.grenadeRate
    this.halberdRate=s.halberdRate;this.hammerRate=s.hammerRate;this.helpers=s.helpers;this.mechRate=s.mechRate
    this.meteorCount=s.meteorCount;this.meteorEnd=s.meteorEnd;this.primalSource=s.primalSource;this.rallyRate=s.rallyRate
    this.scarRate=s.scarRate;this.shockRate=s.shockRate;this.steelReady=s.steelReady;this.sunRate=s.sunRate
    this.auraLife=s.auraLife;this.auraReady=s.auraReady;this.collected=s.collected;this.frostAttackRate=s.frostAttackRate
    this.frostRate=s.frostRate;this.frostSpan=s.frostSpan;this.guardian=s.guardian;this.lastKill=s.lastKill;this.ult=s.ult
    this.forkedFrom=s.forkedFrom
  }
}

class Troop{
  constructor(s){
    this.x=s.x;this.y=s.y;this.team=s.team;this.kind=s.kind;this.hp=s.hp;this.max=s.max;this.atk=s.atk;this.range=s.range
    this.next=s.next;this.interval=s.interval;this.speed=s.speed;this.face=s.face;this.stun=s.stun;this.slow=s.slow
    this.silence=s.silence;this.step=s.step;this.life=s.life;this.recall=s.recall;this.lane=s.lane;this.action=s.action
    this.busy=s.busy;this.halberd=s.halberd;this.teleportGuards=s.teleportGuards;this.indomitable=s.indomitable
    this.attackAt=s.attackAt;this.sweepDash=s.sweepDash;this.immune=s.immune;this.star=s.star;this.moving=s.moving
    this.tempestDash=s.tempestDash;this.volley=s.volley;this.lightningDash=s.lightningDash;this.chargingAt=s.chargingAt
    this.hurricane=s.hurricane;this.leap=s.leap;this.tremor=s.tremor;this.hammerDash=s.hammerDash;this.mechJump=s.mechJump
    this.windup=s.windup;this.chargeDash=s.chargeDash;this.fan=s.fan;this.strike=s.strike;this.bomb=s.bomb;this.claw=s.claw
    this.halberdSlash=s.halberdSlash;this.burn=s.burn;this.rising=s.rising;this.route=s.route;this.excalibur=s.excalibur
    this.mechSpin=s.mechSpin;this.shotReady=s.shotReady;this.vault=s.vault;this.magma=s.magma;this.skin=s.skin
    this.defeat=s.defeat;this.swing=s.swing;this.flux=s.flux;this.oak=s.oak;this.arena=s.arena;this.blade=s.blade
    this.link=s.link;this.fearUntil=s.fearUntil;this.hunters=s.hunters;this.dagger=s.dagger;this.mark=s.mark
    this.charge=s.charge;this.runYaw=s.runYaw;this.enchant=s.enchant;this.retaliation=s.retaliation;this.songEnd=s.songEnd
    this.runDistance=s.runDistance;this.tuneEnd=s.tuneEnd;this.legacyUntil=s.legacyUntil;this.thunderWindup=s.thunderWindup
    this.holyMark=s.holyMark;this.summoning=s.summoning;this.whirls=s.whirls;this.siege=s.siege;this.fade=s.fade
    this.rescue=s.rescue;this.squad=s.squad;this.thunderHit=s.thunderHit;this.warrior=s.warrior;this.double=s.double
    this.multi=s.multi;this.wildLanding=s.wildLanding;this.frozen=s.frozen;this.hymn=s.hymn;this.spinBarrier=s.spinBarrier
    this.hammer=s.hammer;this.launchedUntil=s.launchedUntil;this.meteorUntil=s.meteorUntil;this.nextBolt=s.nextBolt
    this.super=s.super;this.breeze=s.breeze;this.overcharge=s.overcharge;this.resolve=s.resolve;this.wingSpeed=s.wingSpeed
    this.captivated=s.captivated;this.dewUntil=s.dewUntil;this.guardUntil=s.guardUntil;this.winds=s.winds
    this.cloudStrike=s.cloudStrike;this.impactSlow=s.impactSlow;this.petrifiedUntil=s.petrifiedUntil
    this.rallyUntil=s.rallyUntil;this.wardEnd=s.wardEnd;this.wildUntil=s.wildUntil;this.willUntil=s.willUntil
    this.earth=s.earth;this.frostEnd=s.frostEnd;this.hourglass=s.hourglass;this.interrupted=s.interrupted;this.leg=s.leg
    this.purifyUntil=s.purifyUntil;this.rageUntil=s.rageUntil;this.ramHits=s.ramHits;this.recipient=s.recipient
    this.sharedDewUntil=s.sharedDewUntil;this.sprintUntil=s.sprintUntil;this.whirlUntil=s.whirlUntil
    this.baseGuardUntil=s.baseGuardUntil;this.brand=s.brand;this.chastiseUntil=s.chastiseUntil;this.chill=s.chill
    this.lapseSlow=s.lapseSlow;this.maimSlow=s.maimSlow;this.siegeSlow=s.siegeSlow;this.starGuard=s.starGuard
    this.vanguardSlow=s.vanguardSlow;this.wingFinish=s.wingFinish;this.wounded=s.wounded;this.baseDefense=s.baseDefense
    this.bend=s.bend;this.blazeUntil=s.blazeUntil;this.intimidatedUntil=s.intimidatedUntil;this.marchBase=s.marchBase
    this.mirrorUntil=s.mirrorUntil;this.purifyAt=s.purifyAt;this.skillRecoveryAt=s.skillRecoveryAt;this.stacks=s.stacks
    this.stacksMagic=s.stacksMagic;this.stormStrike=s.stormStrike;this.thunderUntil=s.thunderUntil
    this.valiantUntil=s.valiantUntil;this.weakenedUntil=s.weakenedUntil;this.burning=s.burning
    this.burningUntil=s.burningUntil;this.coldUntil=s.coldUntil;this.fadeSpeed=s.fadeSpeed;this.featherSlow=s.featherSlow
    this.freezeSlow=s.freezeSlow;this.healPulse=s.healPulse;this.impactRate=s.impactRate;this.prisonUntil=s.prisonUntil
    this.rallyEnd=s.rallyEnd;this.shadowSpeed=s.shadowSpeed;this.shockUntil=s.shockUntil;this.slamSlow=s.slamSlow
    this.timeSlow=s.timeSlow;this.vaultSpeed=s.vaultSpeed;this.bombSlow=s.bombSlow;this.charmEnd=s.charmEnd
    this.daggerSlow=s.daggerSlow;this.dryadSlow=s.dryadSlow;this.featherRate=s.featherRate;this.grenadeSlow=s.grenadeSlow
    this.maimRate=s.maimRate;this.peaceUntil=s.peaceUntil;this.recoilAt=s.recoilAt;this.resistPerStack=s.resistPerStack
    this.reward=s.reward;this.scarSlow=s.scarSlow;this.slamRate=s.slamRate;this.smiteSpeed=s.smiteSpeed
    this.brandSlow=s.brandSlow;this.chillStacks=s.chillStacks;this.cinderSlow=s.cinderSlow;this.dianSlow=s.dianSlow
    this.focusedLife=s.focusedLife;this.launchDuration=s.launchDuration;this.pitSunder=s.pitSunder
    this.pitWeakness=s.pitWeakness;this.prisonAt=s.prisonAt;this.recoilPower=s.recoilPower;this.smiteSlow=s.smiteSlow
    this.stunStart=s.stunStart;this.thrustUntil=s.thrustUntil;this.brandPenalty=s.brandPenalty;this.captivator=s.captivator
    this.charmAt=s.charmAt;this.cinderRate=s.cinderRate;this.dryadRate=s.dryadRate;this.dryadStacks=s.dryadStacks
    this.farmWaitUntil=s.farmWaitUntil;this.freezeCount=s.freezeCount;this.freezeRate=s.freezeRate
    this.halberdSlow=s.halberdSlow;this.hammerSlow=s.hammerSlow;this.mechSlow=s.mechSlow;this.nextNumberLeft=s.nextNumberLeft
    this.revealed=s.revealed;this.silenceStart=s.silenceStart;this.sunSlow=s.sunSlow;this.superFollow=s.superFollow
    this.timeRate=s.timeRate;this.vaultSlow=s.vaultSlow;this.bombRate=s.bombRate;this.earlyWave=s.earlyWave
    this.grenadeRate=s.grenadeRate;this.halberdRate=s.halberdRate;this.hammerRate=s.hammerRate;this.mechRate=s.mechRate
    this.scarRate=s.scarRate;this.shockRate=s.shockRate;this.sunRate=s.sunRate;this.frostAttackRate=s.frostAttackRate
    this.frostRate=s.frostRate;this.frostSpan=s.frostSpan;this.forkedFrom=s.forkedFrom
  }
}

class Monster{
  constructor(s){
    this.x=s.x;this.y=s.y;this.team=s.team;this.kind=s.kind;this.hp=s.hp;this.max=s.max;this.atk=s.atk;this.range=s.range
    this.next=s.next;this.interval=s.interval;this.speed=s.speed;this.face=s.face;this.stun=s.stun;this.slow=s.slow
    this.silence=s.silence;this.step=s.step;this.life=s.life;this.recall=s.recall;this.action=s.action;this.busy=s.busy
    this.halberd=s.halberd;this.buff=s.buff;this.teleportGuards=s.teleportGuards;this.indomitable=s.indomitable
    this.attackAt=s.attackAt;this.sweepDash=s.sweepDash;this.boss=s.boss;this.immune=s.immune;this.spawn=s.spawn
    this.star=s.star;this.moving=s.moving;this.deadUntil=s.deadUntil;this.tempestDash=s.tempestDash;this.volley=s.volley
    this.returning=s.returning;this.aggro=s.aggro;this.lightningDash=s.lightningDash;this.chargingAt=s.chargingAt
    this.wild=s.wild;this.hurricane=s.hurricane;this.leap=s.leap;this.tremor=s.tremor;this.hammerDash=s.hammerDash
    this.mechJump=s.mechJump;this.chargeDash=s.chargeDash;this.fan=s.fan;this.strike=s.strike;this.bomb=s.bomb
    this.claw=s.claw;this.halberdSlash=s.halberdSlash;this.burn=s.burn;this.rising=s.rising;this.route=s.route
    this.excalibur=s.excalibur;this.mechSpin=s.mechSpin;this.shotReady=s.shotReady;this.vault=s.vault;this.impact=s.impact
    this.magma=s.magma;this.defeat=s.defeat;this.swing=s.swing;this.flux=s.flux;this.oak=s.oak;this.arena=s.arena
    this.blade=s.blade;this.link=s.link;this.fearUntil=s.fearUntil;this.hunters=s.hunters;this.dagger=s.dagger
    this.mark=s.mark;this.slam=s.slam;this.charge=s.charge;this.enchant=s.enchant;this.retaliation=s.retaliation
    this.songEnd=s.songEnd;this.sideObjective=s.sideObjective;this.tuneEnd=s.tuneEnd;this.legacyUntil=s.legacyUntil
    this.monsterStrike=s.monsterStrike;this.thunderWindup=s.thunderWindup;this.holyMark=s.holyMark;this.spellAt=s.spellAt
    this.summoning=s.summoning;this.whirls=s.whirls;this.fade=s.fade;this.rescue=s.rescue;this.search=s.search
    this.thunderHit=s.thunderHit;this.warrior=s.warrior;this.double=s.double;this.multi=s.multi
    this.wildLanding=s.wildLanding;this.frozen=s.frozen;this.hymn=s.hymn;this.spinBarrier=s.spinBarrier;this.threat=s.threat
    this.hammer=s.hammer;this.holdsGround=s.holdsGround;this.launchedUntil=s.launchedUntil;this.meteorUntil=s.meteorUntil
    this.nextBolt=s.nextBolt;this.breeze=s.breeze;this.overcharge=s.overcharge;this.resolve=s.resolve
    this.wingSpeed=s.wingSpeed;this.campArrival=s.campArrival;this.captivated=s.captivated;this.dewUntil=s.dewUntil
    this.guardUntil=s.guardUntil;this.winds=s.winds;this.cloudStrike=s.cloudStrike;this.departedAt=s.departedAt
    this.impactSlow=s.impactSlow;this.petrifiedUntil=s.petrifiedUntil;this.rallyUntil=s.rallyUntil;this.sector=s.sector
    this.wardEnd=s.wardEnd;this.wildUntil=s.wildUntil;this.willUntil=s.willUntil;this.alertAt=s.alertAt;this.earth=s.earth
    this.frostEnd=s.frostEnd;this.hourglass=s.hourglass;this.nextGust=s.nextGust;this.purifyUntil=s.purifyUntil
    this.rageUntil=s.rageUntil;this.ramHits=s.ramHits;this.recipient=s.recipient;this.sharedDewUntil=s.sharedDewUntil
    this.side=s.side;this.sprintUntil=s.sprintUntil;this.whirlUntil=s.whirlUntil;this.baseGuardUntil=s.baseGuardUntil
    this.brand=s.brand;this.chastiseUntil=s.chastiseUntil;this.chill=s.chill;this.lapseSlow=s.lapseSlow
    this.maimSlow=s.maimSlow;this.siegeSlow=s.siegeSlow;this.starGuard=s.starGuard;this.vanguardSlow=s.vanguardSlow
    this.wingFinish=s.wingFinish;this.wounded=s.wounded;this.baseDefense=s.baseDefense;this.blazeUntil=s.blazeUntil
    this.intimidatedUntil=s.intimidatedUntil;this.mirrorUntil=s.mirrorUntil;this.purifyAt=s.purifyAt
    this.skillRecoveryAt=s.skillRecoveryAt;this.stacks=s.stacks;this.stacksMagic=s.stacksMagic;this.stormStrike=s.stormStrike
    this.thunderUntil=s.thunderUntil;this.valiantUntil=s.valiantUntil;this.weakenedUntil=s.weakenedUntil
    this.burning=s.burning;this.burningUntil=s.burningUntil;this.coldUntil=s.coldUntil;this.fadeSpeed=s.fadeSpeed
    this.featherSlow=s.featherSlow;this.freezeSlow=s.freezeSlow;this.healPulse=s.healPulse;this.homeFace=s.homeFace
    this.impactRate=s.impactRate;this.rallyEnd=s.rallyEnd;this.shadowSpeed=s.shadowSpeed;this.shockUntil=s.shockUntil
    this.slamSlow=s.slamSlow;this.timeSlow=s.timeSlow;this.vaultSpeed=s.vaultSpeed;this.bombSlow=s.bombSlow
    this.charmEnd=s.charmEnd;this.daggerSlow=s.daggerSlow;this.dryadSlow=s.dryadSlow;this.featherRate=s.featherRate
    this.grenadeSlow=s.grenadeSlow;this.maimRate=s.maimRate;this.monsterCombo=s.monsterCombo;this.peaceUntil=s.peaceUntil
    this.recoilAt=s.recoilAt;this.resistPerStack=s.resistPerStack;this.scarSlow=s.scarSlow;this.slamRate=s.slamRate
    this.smiteSpeed=s.smiteSpeed;this.swingLink=s.swingLink;this.brandSlow=s.brandSlow;this.chillStacks=s.chillStacks
    this.cinderSlow=s.cinderSlow;this.dianSlow=s.dianSlow;this.launchDuration=s.launchDuration;this.pitSector=s.pitSector
    this.pitSunder=s.pitSunder;this.pitWeakness=s.pitWeakness;this.recoilPower=s.recoilPower;this.smiteSlow=s.smiteSlow
    this.stunStart=s.stunStart;this.thrustUntil=s.thrustUntil;this.brandPenalty=s.brandPenalty;this.captivator=s.captivator
    this.charmAt=s.charmAt;this.cinderRate=s.cinderRate;this.den=s.den;this.dianRate=s.dianRate;this.dryadRate=s.dryadRate
    this.dryadStacks=s.dryadStacks;this.freezeCount=s.freezeCount;this.freezeRate=s.freezeRate;this.halberdSlow=s.halberdSlow
    this.hammerSlow=s.hammerSlow;this.mechSlow=s.mechSlow;this.nextNumberLeft=s.nextNumberLeft;this.replaySlot=s.replaySlot
    this.respawn=s.respawn;this.silenceStart=s.silenceStart;this.sunSlow=s.sunSlow;this.timeRate=s.timeRate
    this.vaultSlow=s.vaultSlow;this.basicReach=s.basicReach;this.daggerSlowAt=s.daggerSlowAt;this.halberdRate=s.halberdRate
    this.hammerRate=s.hammerRate;this.playerHit=s.playerHit;this.scarRate=s.scarRate;this.shockRate=s.shockRate
    this.sunRate=s.sunRate;this.targetAttacks=s.targetAttacks;this.contest=s.contest;this.counterReady=s.counterReady
    this.retiredAt=s.retiredAt;this.seenCooldowns=s.seenCooldowns;this.slamReady=s.slamReady;this.special=s.special
    this.specialReady=s.specialReady;this.forkedFrom=s.forkedFrom
  }
}

class Structure{
  constructor(s){
    this.x=s.x;this.y=s.y;this.team=s.team;this.kind=s.kind;this.hp=s.hp;this.max=s.max;this.atk=s.atk;this.range=s.range
    this.next=s.next;this.interval=s.interval;this.speed=s.speed;this.face=s.face;this.stun=s.stun;this.slow=s.slow
    this.silence=s.silence;this.step=s.step;this.life=s.life;this.recall=s.recall;this.lane=s.lane;this.action=s.action
    this.busy=s.busy;this.attackAt=s.attackAt;this.shield=s.shield;this.moving=s.moving;this.leap=s.leap;this.tier=s.tier
    this.focus=s.focus;this.defeat=s.defeat;this.underAttackUntil=s.underAttackUntil;this.fortifiedUntil=s.fortifiedUntil
    this.chain=s.chain;this.yaw=s.yaw;this.shieldAt=s.shieldAt;this.baseDefense=s.baseDefense
    this.shieldLostAt=s.shieldLostAt;this.focusAt=s.focusAt;this.plates=s.plates;this.decayAt=s.decayAt
    this.disabledBySpellUntil=s.disabledBySpellUntil;this.disrupted=s.disrupted;this.stunStart=s.stunStart
    this.disruptUntil=s.disruptUntil;this.fortifiedAt=s.fortifiedAt;this.nextNumberLeft=s.nextNumberLeft
    this.replaySlot=s.replaySlot;this.playerHit=s.playerHit;this.repairAt=s.repairAt;this.forkedFrom=s.forkedFrom
  }
}

const familyOf=kind=>kind==='hero'?Hero:kind==='minion'?Troop:kind==='tower'||kind==='base'?Structure:Monster
const declared=new Map([Hero,Troop,Monster,Structure].map(family=>[family,Object.keys(new family({})).length]))

export const createUnit=fields=>new (familyOf(fields.kind))(fields)

// A private copy for a forecast. Object.create(unit) would be shorter,
// but the engine then treats the live unit as a prototype and discards
// optimized code on every later write to it. Plain stand-ins, including
// replay actors, never run through combat and can still be inherited.
// Later changes to the source do not reach the copy.
export function fork(u){
  const family=u.constructor,size=declared.get(family)
  if(!size)return Object.create(u)
  const copy=new family(u),keys=Object.keys(u)
  for(let i=size;i<keys.length;i++)copy[keys[i]]=u[keys[i]]
  copy.forkedFrom=u.forkedFrom??u
  return copy
}

// A forecast walks or buffs a copy of a hero. Marks, links and stacks
// left by the real hero still belong to it.
export const sameUnit=(live,u)=>live===u||u.forkedFrom===live||Object.prototype.isPrototypeOf.call(live,u)
export const undeclared=u=>Object.keys(u).slice(declared.get(u.constructor)??0)
