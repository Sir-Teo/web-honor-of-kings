import {oriel,riverDraft,statId,type PickId} from './river-roster';
import {RiverWatch,watchGap,type LightField} from './river-watch';
import {RiverNavigation} from './river-navigation';
import { nativeUnambiguousSkillDamageType, type NativeSkillDamageType } from './native-skill-damage-profile';
import { nativeArmorReductionBasis, nativeArmorStage, NATIVE_DAMAGE_TYPE } from './native-mitigation';
import { nativeAngelaS1Baseline, nativeAngelaS1RepeatStage, nativeAngelaPassivePostArmorStage } from './native-angela-damage';
import { addNativeAngelaMark, advanceNativeAngelaMark, nativeAngelaPassiveBaseline, requireNativeAngelaMarkProducer, type NativeAngelaMark } from './native-angela-passive';
import { nativeAngelaS23Baseline, nativeAngelaS23PostArmorStage } from './native-angela-s23';
import { nativeAngelaS3BoxSphere3D } from './native-angela-s3-collision';
import { nativeAngelaS3OrdinaryBox24Pose } from './native-angela-s3-practice-pose';
import {nativeAngelaS1PreparedTouchCandidateWorld,NATIVE_ANGELA_TOUCH_PREVIEW} from './native-angela-touch-preview';
import { NATIVE_ANGELA_S2_INITIAL_IMPACT, nativeAngelaS2HasDirectInitialHurt } from './native-angela-s2-initial-impact';
import { createNativeAngelaProjectile, advanceNativeAngelaProjectile, type NativeAngelaProjectileState } from './native-angela-projectile';
import { NATIVE_ANGELA_PROJECTILE_PROFILE } from './native-angela-projectile-profile';
import { nativeProjectileNormalize1000 } from './native-projectile-direction';
import { nativeAngelaS1BoxSphere2D } from './native-projectile-collision';
import { NATIVE_ACTOR_COLLISION_CONFIG_PROFILES } from './native-actor-collision-config-profile';
import { createNativeAngelaRepeatState, admitNativeAngelaRepeatContext, consumeNativeAngelaRepeatBasis, tickNativeAngelaRepeatContext, type NativeAngelaRepeatConditions } from './native-angela-repeat';
import { nativeSkillEnergyCost } from './native-skill-energy';
import {nativeSkillRankCooldownMs} from './native-skill-rank-cooldown';
import {nativeOrdinaryEquipmentCdrPropertyPrepared,nativeSkillOwnerCooldownPrepared} from './native-skill-cdr';
import {BrowserHeroCooldowns} from './browser-hero-cooldowns';
import {sourceMap20011HeroRespawnMs,nativeOrdinaryHeroRespawnCountdownMs} from './native-hero-respawn';
import {BROWSER_CRITICAL_PROFILE} from './browser-critical-profile';
import {BROWSER_CRITICAL_PACKET_MODES} from './browser-critical-packet-profile';
import {BROWSER_PHYSICAL_LIFESTEAL_PROFILE} from './browser-physical-lifesteal-profile';
import {nativeOrdinaryEquipmentPropertyPrepared,nativeOrdinaryEquipmentStatDelta} from './native-ordinary-equipment-stat';
import {nativeOrdinaryLifestealPrepared,nativeLifestealHPPrepared,type NativePreparedLifestealSnapshot} from './native-lifesteal';
import {BrowserEquipmentHealing} from './browser-equipment-healing';
import {BROWSER_EQUIPMENT_PROC_PROFILE} from './browser-equipment-proc-profile';
import {BROWSER_PERCENT_PIERCE_PROFILE} from './browser-percent-pierce-profile';
import {BrowserArcaneBoots} from './browser-arcane-boots';
import {BrowserDoomsday,type DoomsdayChild} from './browser-doomsday';
import {BROWSER_DOOMSDAY_PROFILE} from './browser-doomsday-profile';
import {nativeDoomsdayAmountPrepared,nativeDoomsdayInheritedFadePrepared,nativeDoomsdayPostArmorPrepared,nativeDoomsdayPostShieldCapPrepared} from './native-doomsday-damage';
import {BROWSER_SPARKFORGED_PROFILE} from './browser-sparkforged-profile';
import {nativeSparkforgedAmountPrepared,nativeSparkforgedInheritedFadePrepared,nativeSparkforgedPostArmorPrepared} from './native-sparkforged-damage';
import {BrowserSparkforgedChain,type SparkforgedBounceRequest} from './browser-sparkforged-chain';
import {BROWSER_SPARKFORGED_CHAIN_PROFILE as SPARK_CHAIN} from './browser-sparkforged-chain-profile';
import {nativeSparkforgedBounceAmountPrepared,nativeSparkforgedBounceStepPrepared,nativeSparkforgedCandidatePrepared} from './native-sparkforged-chain';
import {BrowserSavantWrath} from './browser-savant-wrath';
import {BROWSER_SAVANT_WRATH_PROFILE} from './browser-savant-wrath-profile';
import {nativeSavantMagicalAttackPrepared} from './native-savant-power';
import {BrowserEternityBlade} from './browser-eternity-blade';
import {BROWSER_ETERNITY_BLADE_PROFILE} from './browser-eternity-blade-profile';
import {nativeEternityCriticalEffectPrepared} from './native-eternity-critical';
import {BrowserFortitudeBoots} from './browser-fortitude-boots';
import {BROWSER_FORTITUDE_BOOTS_PROFILE} from './browser-fortitude-boots-profile';
import {nativeFortitudePhysicalDamagePrepared} from './native-fortitude-damage';
import {BrowserResistanceBoots} from './browser-resistance-boots';
import {BROWSER_RESISTANCE_BOOTS_PROFILE,BROWSER_RESISTED_CONTROL_DURATIONS} from './browser-resistance-boots-profile';
import {nativeControlDurationPrepared} from './native-control-duration';
import {BROWSER_ARCANE_BOOTS_PROFILE} from './browser-arcane-boots-profile';
import {nativeHealingWithPercent35,nativeHealingMinimum} from './native-healing';
import {BROWSER_MAGICAL_LIFESTEAL_PROFILE} from './browser-magical-lifesteal-profile';
import {nativeOrdinaryCriticalPropertyPrepared,nativeOrdinaryEquipmentCriticalDelta,nativeOrdinaryCriticalRollPrepared,nativeOrdinaryCriticalDamagePrepared,type NativePreparedCriticalSnapshot} from './native-critical-hit';
import {BrowserAngelaRCooldownLifecycle,type BrowserAngelaRCooldownHost} from './browser-angela-r-cooldown-lifecycle';
import {NATIVE_ANGELA_R_LIFECYCLE_PROFILE as ANGELA_R} from './native-angela-r-lifecycle-profile';
import {BrowserAngelaSelfEffect} from './browser-angela-self-effect';
import {BrowserAngelaBeamQuery} from './browser-angela-beam-query';
import {BrowserAngelaMovement} from './browser-angela-movement';
import {BrowserAngelaS2Slow,type AngelaSlowHost} from './browser-angela-s2-slow';
import {BrowserAngelaS2Control} from './browser-angela-s2-control';
import {BrowserHouYiS2Slow,type AfterglowSlowHost} from './browser-hou-yi-s2-slow';
import {BrowserAngelaPoolQuery} from './browser-angela-pool-query';
import {nativeAngelaMode0SelectedIndicesPrepared} from './native-angela-mode0-selection';
import {nativeS2PoolOrdinaryCategoryGates} from './native-angela-s2-pool-role-gates';
import {BROWSER_SKILL_CDR_PROFILE} from './browser-skill-cdr-profile';
import {nativeArthurU1DefaultCdStartRequestPrepared} from './native-arthur-u1-cd-trigger';
import {nativeArthurSharedFreshActionRegistrationPrepared,nativeArthurOrdinaryBuffStartupPrepared} from './native-arthur-cross-family-order';
import {nativeArthurUltimateRequestKindPrepared,nativeArthurUltimateOrdinaryTargetEligiblePrepared,nativeArthurUltimateRangeOriginPrepared,nativeArthurUltimateTargetWithinRangePrepared,NATIVE_ARTHUR_ULTIMATE_TARGETING_CONFIG} from './native-arthur-ultimate-targeting';
import {nativeArthurUltimateConfiguredSphereTargetRadiusPrepared} from './native-arthur-ultimate-target-radius';
import {nativeHeroRegenerationPulse,nativeHeroRegenerationProperty16Prepared,nativeHeroRegenerationHPCommitPrepared} from './native-hero-regeneration';
import {BROWSER_HERO_REGENERATION_PROFILE} from './browser-hero-regeneration-profile';
import {nativeManaRegenerationStep,nativeManaRegenerationProperty32Prepared} from './native-mana-regeneration';
import {BROWSER_MANA_REGENERATION_PROFILE} from './browser-mana-regeneration-profile';
import {nativeHeroReviveResourcesPrepared} from './native-hero-revive';
import {BrowserRecovery,type BrowserRecoveryHost} from './browser-recovery';
import {BrowserRecall} from './browser-recall';
import {BrowserFlash,type BrowserFlashHost} from './browser-flash';
import {BROWSER_FLASH_PROFILE} from './browser-flash-profile';
import {browserFlashEnterFrozenMove,browserFlashUpdateFrozenMove,browserFlashLeaveFrozenMove,type BrowserFlashMove} from './browser-flash-movement';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
import {nativeRecoverySelectionForPvp16Prepared} from './native-recovery-selection';
import {nativeRecoveryDamageClearPrepared} from './native-recovery-damage-clear';
import {NATIVE_FOUNTAIN_PROFILE} from './native-fountain-profile';
import {createNativeFountainClock,advanceNativeFountainClock,nativeFountainContainsRaw} from './native-fountain';
import {nativeRecoveryHealthBaselinePrepared} from './native-recovery-timing';
import {nativeRecoveryManaRequestPrepared} from './native-recovery-mana';
import {NATIVE_JUNGLE_CONFIGURED_ACTORS,NATIVE_JUNGLE_TARGET_INPUTS} from './native-jungle-configured-registry';
import {nativeJungleConfiguredSpherePrepared,nativeJungleConfiguredStatsPrepared,type NativeConfiguredJungleKey} from './native-jungle-configured';
import {nativeJungleCategoryForKey} from './native-jungle-hou-yi-16930-eligibility';
import {BrowserJungleCamps,type BrowserJungleSpawn} from './browser-jungle-camps';
import {nativeJungleConfiguredBasicMetrics} from './native-jungle-basic-metrics';
import {BrowserJungleGameplay,BROWSER_JUNGLE_GAMEPLAY_POLICY,type BrowserJungleGameplayHost,type JungleGameplayAttack,type JungleGameplayProjectile,type JungleAttackSkill} from './browser-jungle-gameplay';
import {NATIVE_JUNGLE_BOX_ATTACKS,nativeJungleBoxSphere3DPrepared,type NativeJungleBoxAttackSkill} from './native-jungle-box-attack';
import {NATIVE_JUNGLE_PROJECTILE_ATTACKS,type NativeJungleProjectileAttackSkill} from './native-jungle-projectile-attack';
import {NATIVE_JUNGLE_FUNCTION_SELECTORS} from './native-jungle-function-selector-profile';
import {nativeJungleProjectileSlowEnterPrepared,nativeJungleProjectileSlowLeavePrepared,nativeJungleProjectileSlowReplacementPrepared,nativeJungleProjectileSlowNominalDurationPrepared,type NativeJungleProjectileSlowState} from './native-jungle-projectile-slow';
import {createNativePassiveGoldClock,advanceNativePassiveGoldClock,nativePassiveGoldForEligibleActor} from './native-passive-gold';
import {planBrowserCreepIncome} from './browser-creep-income';
import {advanceNativeHeroXpPrepared,nativeHeroXpThreshold,type NativeHeroXpId} from './native-hero-xp';
import {BrowserHouYi16930Runtime,type BrowserHouYi16930RuntimeHost,type BrowserHouYi16930Cast} from './browser-hou-yi-16930-runtime';
import type {BrowserHouYi16930Provider,BrowserHouYi16930Result} from './browser-hou-yi-16930';
import type {BrowserHouYi16930ReceiverEvent} from './browser-hou-yi-16930-receivers';
import type {NativeHouYi16930ReceiverCombine} from './native-hou-yi-16930-receivers';
import {nativeHouYi16930ObservedClockPolicy} from './native-hou-yi-16930-observed-profile';
import {nativeHouYi16930FlightPosePrepared,nativeHouYi16930FlightBoxSphere3DPrepared,nativeHouYi16930BurstBirthPrepared,nativeHouYi16930BurstSphereSphere3DPrepared,nativeHouYi16930ConfiguredTargetSpherePrepared} from './native-hou-yi-16930-geometry';
import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import {nativeHouYi16930Function75Prepared,nativeHouYi16930PreparedHiddenCampKind1,nativeHouYi16930Auxiliary11002Prepared,nativeHouYi16930Auxiliary11002ReadmissionPrepared,nativeHouYi16930Auxiliary11002ClockPrepared,createNativeHouYi11002Clock,type NativeHouYi11002Clock} from './native-hou-yi-16930-secondary-effects';
import { rescaleNativePool } from './native-pool-ratio';
import { nativeUniformMovementRaw, nativeMovementBaseSpeed, nativeDisplayLocalPoint, nativeDirectionDisplacementRaw, type NativeRawPoint } from './native-movement';
import { nativeBootMovementDefinition, nativeBootMovementBaselineRaw, nativeNextBootEffectSequence, reconcileNativeBootMovement, type NativeBootMovementEntry } from './native-boot-movement';
import { nativeMinionStats } from './native-minion-stats';
import {nativeMinionMoveTargetStatus} from './native-minion-move-target';
import {NativeMinionAttackPath} from './native-minion-attack-path';
import {nativeMinionFrameSelected} from './native-minion-update';
import {NATIVE_MINION_AI_DEFAULT_PERIOD} from './native-minion-update-runtime-profile';
import {nativeRouteDistanceRaw} from './native-route-distance';
import { getHero, getHeroLevelBaseline, HEROES, type HeroId, type SkillKind } from './heroes';
import { advanceAlongLane, assignAllies, frontStructure, type Assignment, type LaneCall } from './practice-lanes';
import type { InputState, Lane, Point, Snapshot, Team, UnitKind } from './types';
import type {PlayerInputCommand,PlayerSkillInput,PlayerUtilityInput,PlayerUtilityKind} from './browser-player-input';
import type { PracticeHeroKill } from './native-kill-queue';
import { getEquipment, quoteEquipmentRecipe } from './items';
import { nativeSkillMovementSeconds } from './native-skill-movement';
import { NATIVE_BEAM_TIMING } from './native-beam-timing';
import { NATIVE_TOWER_PROFILES, NATIVE_BASE_PROFILES } from './native-structure-profile';
import {configuredMinionAttack,minionAttackProfile,createBrowserMinionAttack,advanceBrowserMinionAttack,advanceBrowserMinionReplacement,createBrowserMinionFlight,advanceBrowserMinionFlight,type BrowserMinionAttack,type BrowserMinionFlight,type MinionProjectileProfile} from './browser-minion-attack';
import {NATIVE_NORMAL_MINION_SIGHT_RANGES} from './native-minion-sight-runtime-profile';
import {NATIVE_MINION_STRUCTURE_ATTACK_ROUTES} from './native-minion-line-runtime-profile';
import {BrowserStructureProtection} from './browser-structure-protection';
import { NATIVE_WAVE_PROFILE, NATIVE_WAVE_UNITS } from './native-wave-profile';
import { NativeWaveScheduler, type NativeWaveSpawnRequest } from './native-wave-scheduler';
import { NATIVE_ANGELA_HIT_FILTER_PROFILE } from './native-angela-hit-filter-profile';
import { NATIVE_ANGELA_S1_COLLISION_PROFILE, NATIVE_ANGELA_SKILL_HURT_PROFILE } from './native-angela-passive-profile';
import { SIMULATION_WORLD, SIMULATION_CRYSTALS, SIMULATION_SPAWNS, sourceToSimulation, simulationToSource } from './native-layout';
import {createNativeS2QueryClock,advanceNativeS2QueryClock,nativeS2PoolSpherePair,nativeS2MissileBoxSphere3D,compareNativeS2SelectMode3,type NativeS2QueryClock} from './native-angela-s2-collision';
import {startNativeS2Flight,advanceNativeS2Flight,type NativeS2FlightState} from './native-angela-s2-flight';
import {createBrowserAngelaCastRoot,advanceBrowserAngelaCastRoot,requestBrowserAngelaCastRootStop,requestBrowserAngelaCastInput,stopBrowserAngelaCastRoot,browserAngelaCastProfile,type BrowserAngelaCastRoot} from './browser-angela-cast-root';
import {BrowserAngelaInputCache} from './browser-angela-input-cache';
import {planNativeS2ConditionalActivation} from './native-angela-s2-conditional-lifecycle';
import {prepareNativeS2PoolMotion,advanceNativeS2PoolMotion,type NativeS2PoolMotionState} from './native-angela-s2-pool-motion';
import {BROWSER_ANGELA_S2_FLIGHT,BROWSER_ANGELA_S2_CONDITIONAL,BROWSER_ANGELA_S2_POOL} from './browser-angela-s2-policy';
import {nativeS2PoolEntryDirection} from './native-angela-s2-pool-entry-policy';
import {nativeArthurSpinBaseline,createNativeArthurSpinEffect,advanceNativeArthurSpinEffect,nativeArthurSpinRepeatRejected,nativeArthurSpinSphere3D,type NativeArthurSpinEffectState} from './native-arthur-s2-combat';
import {BrowserArthurSpin,type BrowserArthurSpinHost} from './browser-arthur-spin';
import {BrowserArthurSpinControl,arthurSpinControlEligible} from './browser-arthur-spin-control';
import {BrowserHitControl} from './browser-hit-control';
import {BrowserArthurBasicHurts} from './browser-arthur-basic-hurts';
import {nativeHouYiS2OrdinaryAmount,NATIVE_HOU_YI_S2_PROFILE} from './native-hou-yi-s2';
import {nativeHouYiS2SectorSphere3D} from './native-hou-yi-s2-sector';
import {nativeHouYiS2TargetHistoryRejects} from './native-hou-yi-s2-hit-policy';
import {createBrowserHouYiS2Action,advanceBrowserHouYiS2Action,type BrowserHouYiS2Action} from './browser-hou-yi-s2';
import {nativeBasicAttackCycleStep,nativeBasicAttackAcceptReplacement,nativeBasicAttackAdvanceReplacement,type NativeBasicReplacement} from './native-basic-attack-cycle';
import {createBrowserOrdinaryBasicFlight,advanceBrowserOrdinaryBasicFlight,type BrowserOrdinaryBasicFlight} from './browser-basic-attack';
import {nativeOrdinaryBasicAmount} from './native-basic-attack-amount';
import {NATIVE_ORDINARY_BASIC_ATTACK_INPUTS} from './native-basic-attack-profile';
import {NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS} from './native-basic-attack-lifecycle';
import {nativeOrdinaryBasicBirth,type NativeRangedBasicRoot} from './native-basic-attack-birth';
import {nativeOrdinaryBasicDestination} from './native-basic-attack-destination';
import {NATIVE_BASIC_TARGET_INPUTS} from './native-basic-attack-target-profile';
import {nativeAttackSearchReachRaw} from './native-attack-search-reach';
import {nativeRouteWaypointAdvanceRaw} from './native-route-waypoint';
import {NATIVE_BASIC_ATTACK_METRIC_INPUTS} from './native-attack-metric-profile';
import {NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG} from './native-cycle-search-config';
import {NATIVE_ARTHUR_CHARGE_SEARCH_CONFIG} from './native-arthur-charge-search-config';
import {NATIVE_HERO_ATTACK_SPEED_BASE,nativeAttackSpeedCaps,nativePreparedAttackSpeed} from './native-basic-attack-speed';
import {nativeBasicSkillCooldownMs} from './native-basic-attack-cooldown';
import {NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG} from './native-cycle-cooldown-config';
import {nativeInitialBasicCooldownState,nativeRefreshBasicCooldownCache,nativeSetBasicCooldown,nativeTickBasicCooldown,type NativeBasicCooldownState,type NativeBasicCooldownAdmission} from './native-basic-attack-cd-state';
import {nativeHouYiPassiveFlatAttackSpeedRaw} from './native-hou-yi-passive';
import {nativeArthurS1BasicCooldown,nativeBasicCooldownReadyGate} from './native-arthur-s1-basic-cd';
import {prepareBrowserBasicAction,type BrowserBasicAnimation} from './browser-basic-action';
import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
import {nativeStructureSourceCatalog,nativeStructureSourceBaseAtClock,nativeStructureCooldownStage,type NativeStructureSourceCfg} from './native-structure-combat';
import {createBrowserStructureFlight,advanceBrowserStructureFlight,type BrowserStructureFlight} from './browser-structure-flight';
import {BrowserStructureCounter} from './browser-structure-counter';
import {NATIVE_STRUCTURE_CONFIGURED_TIMEOUT_BY_CFG} from './native-structure-counter-config-profile';
import {NATIVE_STRUCTURE_WARMER_BY_MAP,NATIVE_STRUCTURE_TARGET_FORBID_RESET_BY_CFG} from './native-structure-counter-mode';
import {NATIVE_STRUCTURE_PROJECTILE_BY_CFG,nativeStructureProjectileBirth,type NativeStructureProjectileSkillId} from './native-structure-projectile';
import {nativeStructureZeroStartTickPrepared} from './native-structure-release-schedule';
import {nativeTowerMovementTrack} from './native-structure-branch';
import {nativeStructureHeroAdCoefficient} from './native-structure-ramp';
import {nativeStructurePrimaryAmountPrepared,nativeStructureHurtStartupPrepared,nativeStructurePrimaryHurtTickPrepared,nativeStructureOrdinarySecondaryExclusionPrepared,
  NATIVE_STRUCTURE_HURT_ACTION_PROFILE,type NativeStructurePrimaryCombine} from './native-structure-hurt-actions';
import {acceptNativeArthurChargeChange,advanceNativeArthurChargeChange,type NativeArthurChargeReplacement} from './native-arthur-s1-runtime';
import {BrowserArthurS1Self,type BrowserArthurChargedRootToken} from './browser-arthur-s1-self';
import {createBrowserArthurChargedRoot,advanceBrowserArthurChargedRoot,requestBrowserArthurChargedStop,stopBrowserArthurChargedRoot,type BrowserArthurChargedRoot} from './browser-arthur-charged-root';
import {BrowserArthurA4Query,type BrowserArthurA4Box} from './browser-arthur-a4-query';
import {BrowserArthurPreparedMove12} from './browser-arthur-prepared-move12';
import {createNativeArthurPredicateState,advanceNativeArthurPredicatesPrepared,type NativeArthurPredicateState} from './native-arthur-predicate-lifecycle';
import {createNativeArthurDirectTrackState,advanceNativeArthurDirectTracksPrepared,type NativeArthurDirectTrackState} from './native-arthur-direct-track-lifecycle';
import {nativeArthurA4TargetNullPrepared} from './native-arthur-a4-query';
import {createBrowserArthurBasicAction,advanceBrowserArthurBasicAction,type BrowserArthurBasicAction} from './browser-arthur-basic';
import {nativeArthurBasicAmountPrepared} from './native-arthur-basic';
import {NATIVE_ARTHUR_BASIC,NATIVE_ARTHUR_BASIC_STRUCTURE_SPHERES} from './native-arthur-basic-profile';
import {nativeArthurBoxSphere3DPrepared,nativeArthurQueryBirthPrepared,NATIVE_ARTHUR_QUERY_BOXES} from './native-arthur-box';
import {nativeArthurChargedTypePredicatesPrepared,nativeArthurChargedDistance31Prepared,nativeArthurChargedBonusFromSlot1Prepared} from './native-arthur-s1-charged';
import {nativeArthurChargedBasePacket} from './native-arthur-s1-combat';
import {BrowserArthurChargedPrimary,type BrowserArthurChargedPrimaryDamage,type BrowserArthurChargedPrimaryTick} from './browser-arthur-charged-primary';
import {BrowserArthurSilence,type BrowserArthurSilenceEvent} from './browser-arthur-silence';
import {nativeArthurSilenceDelayedStopPrepared} from './native-arthur-silence-delayed-stop';
import {BrowserArthurMarks,type BrowserArthurMarkActor,type BrowserArthurAuraSelection} from './browser-arthur-marks';
import {nativeArthurAuraSpherePairPrepared} from './native-arthur-mark-aura';
import {BrowserHouYiPassive,type BrowserHouYiHitProducer} from './browser-hou-yi-passive';
import {BrowserArthurPassive} from './browser-arthur-passive';
import {createBrowserArthurUltimateRoot,advanceBrowserArthurUltimateRootClock,requestBrowserArthurUltimateRootStop,stopBrowserArthurUltimateRoot,type BrowserArthurUltimateRoot} from './browser-arthur-ultimate-root';
import {BrowserArthurUltimateHurts,type BrowserArthurUltimateHurtEvent} from './browser-arthur-ultimate-hurts';
import {BrowserArthurKnockup,type BrowserArthurKnockupEvent} from './browser-arthur-knockup';
import {createNativeArthurKnockupComposedState,nativeArthurKnockupComposedEnterPrepared,nativeArthurKnockupComposedLeavePrepared,nativeArthurKnockupComposedActorPrepared,nativeArthurKnockupForbidMoveContributionPrepared,
  type NativeArthurKnockupComposedState} from './native-arthur-knockup-composed';
import {nativeArthurFiveMapCoreGroundResult} from './native-arthur-five-map-ground';
import {advanceNativeArthurUltimateDirectPrepared} from './native-arthur-ultimate-direct';
import {nativeArthurUltimateFieldBirthPrepared} from './native-arthur-ultimate-field-birth';
import {nativeArthur16630SectorSphere3D} from './native-arthur-16630-sector';
import type {BrowserArthurUltimate,BrowserArthurUltimateSector,BrowserArthurUltimateDispatch} from './browser-arthur-ultimate';
import {browserPresentationMotionAfterPhase,type BrowserMotionProducer,type BrowserMotionSnapshot,type BrowserPresentationMotionState} from './browser-presentation-motion';
import {createNativeArthurPassiveDeliveryState,advanceNativeArthurPassiveDeliveryPrepared,type NativeArthurPassiveDeliveryState} from './native-arthur-passive-delivery';
import {createBrowserHouYiStrengthenedFlight,advanceBrowserHouYiStrengthenedFlight,type BrowserHouYiStrengthenedFlight} from './browser-hou-yi-strengthened';
import {nativeHouYiStrengthenedBirthPrepared,nativeHouYiStrengthenedPhysicalAmount} from './native-hou-yi-strengthened-projectiles';
import {nativeHouYiStrengthenedMagicNormalAmount} from './native-hou-yi-strengthened-magic';
import {BrowserPlayerNavigation} from './browser-player-navigation';
import {BrowserHouYiS1,prepareBrowserHouYiS1Action} from './browser-hou-yi-s1';
import {createBrowserHouYiS1Flight,advanceBrowserHouYiS1Flight,type BrowserHouYiS1Flight} from './browser-hou-yi-s1-flight';
import {nativeHouYiS1MainBirthPrepared,nativeHouYiS1PhysicalNormalAmount,nativeHouYiS1MagicNormalAmount} from './native-hou-yi-s1';
import {nativeHouYiS1TransferCooldown,nativeHouYiS1MainStartup} from './native-hou-yi-s1-lifetime';
import {nativeHouYiS1ResetCurrentCycle} from './native-hou-yi-s1-action';
import {NATIVE_HOU_YI_S1} from './native-hou-yi-s1-profile';
import {NATIVE_HOU_YI_S1_ACTION} from './native-hou-yi-s1-lifetime-profile';
import {BrowserHouYiS1ExtraQuery} from './browser-hou-yi-s1-extra-query';
import {createBrowserHouYiExtraFlight,advanceBrowserHouYiExtraFlight,type BrowserHouYiExtraFlight} from './browser-hou-yi-extra-flight';
import {nativeHouYiExtraBirthPrepared,nativeHouYiExtraDestinationPrepared,NATIVE_HOU_YI_EXTRA_MOTION,NATIVE_HOU_YI_EXTRA_FANOUT} from './native-hou-yi-extra-motion';
type HouYiExtraLeaf=keyof typeof NATIVE_HOU_YI_EXTRA_MOTION;
type ArthurRootCommand={source:number;target:number;combineId:166100|166101|166120|166130|166190|166300|166310|166390|'legacy';route:'direct'|'query'|'ultimate-direct'|'ultimate-field'};
type HouYiExtraFanout={source:number;target:number;program:keyof typeof NATIVE_HOU_YI_EXTRA_FANOUT;childMs:number;released:Set<number>;attack:number;magic:number;rank:number;critical?:NativePreparedCriticalSnapshot;lifesteal?:NativePreparedLifestealSnapshot;magicLifesteal?:NativePreparedLifestealSnapshot;magicPierce?:MagicPenetrationSnapshot};

const WORLD = SIMULATION_WORLD;
const BLUE_BASE = SIMULATION_CRYSTALS.blue;
const RED_BASE = SIMULATION_CRYSTALS.red;
// Preserve source fountain placements outside the old terrain rectangle.
// This union remains a simulation guard, not recovered walkable navigation.
const nativeSpawns = [...SIMULATION_SPAWNS.blue, ...SIMULATION_SPAWNS.red];
const PROXY_BOUNDS = { minX: Math.min(35, ...nativeSpawns.map((point) => point.x)), maxX: Math.max(WORLD.width - 35, ...nativeSpawns.map((point) => point.x)),
  minY: Math.min(35, ...nativeSpawns.map((point) => point.y)), maxY: Math.max(WORLD.height - 35, ...nativeSpawns.map((point) => point.y)) };
const LANES: Record<Lane, Point[]> = {
  top: [BLUE_BASE, { x: 210, y: 240 }, { x: 2090, y: 210 }, RED_BASE],
  mid: [BLUE_BASE, { x: 700, y: 1110 }, { x: 1200, y: 800 }, { x: 1700, y: 490 }, RED_BASE],
  bottom: [BLUE_BASE, { x: 310, y: 1390 }, { x: 2190, y: 1360 }, RED_BASE],
};
const LANE_NAMES: Lane[] = ['top', 'mid', 'bottom'];
// The practice has no reflection/history units, duration/speed replacements or
// completion vetoes. Actor departure uses the explicit cleanup policy below.
const PRACTICE_ANGELA_REPEAT: NativeAngelaRepeatConditions = {historyEnabled:false,reflectionActive:false,actionLengthOverride:false,
  actionSpeedOverride:false,completionGateOverride:false,actorLifecycleChanged:false};
// Game owns ordinary slot0/config acceptance. These are prepared browser
// contexts, not an observation of the native actor's current slot/controller.
const BROWSER_BASIC_CYCLE_CONTEXT={ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,noDynamicChangeFieldOverridesOrAlternateSkillMapping:true} as const;
const BROWSER_BASIC_CD:NativeBasicCooldownAdmission={ordinarySlotZero:true,noSpecialFlags:true,noRateAdjustment:true,noSmartOvershoot:true,notificationEffectsExcluded:true};
// Source default/observed66 is selected for calculated-CD arithmetic. Game's
// own integer pass phase is explicit; native whole command cadence is separate.
const BROWSER_BASIC_FRAME_INTERVAL_MS=66;
// Every source kind1 row whose scene is this retained PVP16 has the same
// configured true flag. This admits that scene cohort without inventing one
// unique active map ID or inferring it from the separate live Solo context.
const STRUCTURE_SCENE_MODE_ROWS=Object.values(NATIVE_STRUCTURE_WARMER_BY_MAP).filter(row=>row.matchesRetainedPvp16Scene);
if(!STRUCTURE_SCENE_MODE_ROWS.length||STRUCTURE_SCENE_MODE_ROWS.some(row=>!row.nativeContextE4))throw new Error('Explicit structure mode selection required for mixed scene flags');
const BROWSER_STRUCTURE_CONTEXT_D4=true;
// Qualitative behavior is sourced to official global CAMP. These values are
// simulator calibration placeholders, NOT recovered APK or official global stats.
const UNC = { chargeDuration: 3, silence: 1.2,
  poolDuration: 3, poolTick: .5, stun: 1, slow: 1.5,
  beamWidth: 42, volleyDuration: 5,
  stackCap: 3, stackedShots: 3, stackedDamage: 1.3 };
interface NormalMinionBot{
  brain:NativeMinionAttackPath;
  selected:Unit|undefined;
  destination:Point|undefined;
  destinationTargetId:number;
  lastFrame:number;
  treeStepped:boolean;
}
interface Unit {
  readonly presentationMoving?:boolean;
  id: number;
  kind: UnitKind;
  team: Team | 'neutral';
  pos: Point;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  radius: number;
  speed: number; // Native raw speed for heroes and native minions; effective modifiers below remain provisional.
  attack: number;
  range: number;
  attackRate: number;
  attackTimer: number;
  dead: boolean;
  heroId?: HeroId;
  oriel?:boolean;
  name: string;
  player?: boolean;
  lane?: Lane;
  pathIndex: number; routePoints?: Point[];
  level: number;
  xp: number;
  xpNext: number;
  cooldowns: number[];
  respawn: number;
  shield: number;
  slow: number;
  root: number;
  ranged: boolean;
  gold: number;
  inventory: string[];
  inventoryInstances: { key: string; itemId: string }[];
  bootMovementEffects: NativeBootMovementEntry[]; bootFlatMovementRaw: number; nextBootEffectSequence: number;
  armor: number; magicArmor: number;
  power: number;
  haste: number; itemMoveSpeedBasisRaw: number; itemAttackSpeedRaw: number;
  kills: number;
  deaths: number;
  skillRanks: number[];
  skillPoints: number;
  towerOrder: number;
  spawn: Point;
  heading: number;
  forbidMove: number; silence: number; stun: number; immune: number; channel: number; charge: number; volley: number;
  attackStacks: number; stackTime: number;
  animationSequence: number; animationName: string; basicAnimation?:BrowserBasicAnimation;
  nativeTemplate?: string; nativeUnitKey?: string; nativeAttackRouteId?:number; nativeJungleKey?: NativeConfiguredJungleKey; nativeJungleSpawnId?:string; nativeJungleCampId?:string; nativeJungleAggressorId?:number; nativeConfigId?: number; nativeStructureId?: string; nativeElevation?: number; nativeDeathSeconds: number; corpseRemaining: number;
  burns: Record<number, NativeAngelaMark>;
  auxiliaryBurns: Record<number, NativeAngelaMark>;
}

type PracticeConfiguredSphere = {typeRaw:number;centerRaw:readonly number[];browserRadiusRaw:number};

interface MagicPenetrationSnapshot {readonly flat:number;readonly percent:number}

interface SparkforgedFlight {
  sequence:number;source:Unit;target:Unit|null;targetLifeId:string|null;cache:Unit|null;cacheLifeId:string|null;
  currentMs:number;previousMs:number;position:NativeRawPoint|null;effectCount:number;history:Map<number,number>;stopped:boolean;
}

interface Projectile {
  pos: Point;
  velocity: Point;
  team: Team | 'neutral';
  source: number;
  damage: number;
  damageType?: NativeSkillDamageType;
  radius: number;
  life: number;
  color: string;
  aoe: number;
  root: number;
  slow: number;
  kind: 'attack' | 'skill';
  effect?: 'scorching-barrage' | 'chaos-cinder' | 'burning-sun-arrow';
  barrageHitTargets?: Set<number>;
  nativeMotion?: NativeAngelaProjectileState;
  nativeStructure?:BrowserStructureFlight;
  nativeStructurePending?:{skillId:NativeStructureProjectileSkillId;targetId:number};
  nativeStructureCfg?:number;
  nativeStructureAcceptedCount?:number;
  nativeStructureHurtActionMs?:number;
  nativeStructureHurtApplied?:boolean;
  nativeStructureSecondaryAdmission?:'ordinary-excluded'|'unresolved';
  nativeStructureImpactRequests?:{combineId:number;executionVictimId:number;triggerQuery:'unresolved';physicalCoefficient108:number;rawNormalAmount:number}[];
  nativeBasic?:BrowserOrdinaryBasicFlight;
  nativeBasicPending?:{rootId:NativeRangedBasicRoot;targetId:number};
  nativeCritical?:NativePreparedCriticalSnapshot;
  nativeLifesteal?:NativePreparedLifestealSnapshot;
  nativeMagicLifesteal?:NativePreparedLifestealSnapshot;
  nativeMagicPierce?:MagicPenetrationSnapshot;
  houYiHitProducer?:BrowserHouYiHitProducer;
  nativeHouYiExtra?:BrowserHouYiExtraFlight;
  nativeHouYiExtraProgram?:HouYiExtraLeaf;
  nativeHouYiExtraPending?:{program:HouYiExtraLeaf;targetId:number};
  nativeHouYiExtraPhysicalCombineId?:169030|169050;
  nativeHouYiS1?:BrowserHouYiS1Flight;
  nativeHouYiS1Pending?:{childIndex:0|1|2|3;targetId:number};
  nativeHouYiStrengthened?:BrowserHouYiStrengthenedFlight;
  nativeHouYiStrengthenedPending?:{childIndex:0|1|2;targetId:number};
  nativeHouYiMagicAmount?:{rawNormalAmount:number;param15Raw:10};
  nativeHouYiImpactRequests?:{combineId:number;rawNormalAmount:number;damageType:number;param15Raw?:number}[];
  nativeMinion?:{targetId:number;profile:MinionProjectileProfile;flight:BrowserMinionFlight|null};
  nativeCinder?:{motion:NativeS2FlightState|null;query:NativeS2QueryClock;direction:NativeRawPoint;start:{rootMs:number;parentPosition:NativeRawPoint;parentForward:NativeRawPoint}|null};
  elevation?: number;
  travelled: number;
  nativeSunArrow?:true;
}

interface AngelaCast {
 source:number;ownerLifeId:string;root:BrowserAngelaCastRoot;target:Point;direction:NativeRawPoint;
 damage:number;damageType:NativeSkillDamageType;animationSequence?:number;cacheEnteredAtMs?:number;
}
interface AngelaInputFrame {readonly slot:1|2|3;readonly target:Readonly<Point>}

interface Area {
  pos: Point;
  radius: number;
  team: Team;
  source: number;
  delay: number;
  duration: number;
  tick: number;
  damage: number;
  damageType?: NativeSkillDamageType;
  color: string;
  kind: 'spin' | 'cinder' | 'beam' | 'afterglow' | 'impact';
  angle?: number; length?: number;
  nativeBeam?:{query:BrowserAngelaBeamQuery;ownerLifeId:string};
  nativePool?:{relativeMs:number;firstFrameDeltaMs?:number;motion:NativeS2PoolMotionState;query:BrowserAngelaPoolQuery;ended:boolean;centerYRaw:number;radiusWorld:2.2;ownerLifeId:string};
  nativeSpin?:{effect:NativeArthurSpinEffectState;radiusWorld:3.5;history:Map<number,{acceptedCount:number;lastAcceptedRelativeMs?:number}>;ownerLifeId:string;pending:boolean;entered:boolean};
  nativeAfterglow?:BrowserHouYiS2Action;
  nativeSunArrow?:true;
}

interface Particle {
  pos: Point;
  velocity: Point;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Floater {
  pos: Point;
  text: string;
  color: string;
  life: number;
}

export interface Announcement {
  text: string;
  subtext: string;
  life: number;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const normalize = (point: Point): Point => {
  const length = Math.hypot(point.x, point.y) || 1;
  return { x: point.x / length, y: point.y / length };
};
const toward = (from: Point, to: Point, amount: number): Point => {
  const direction = normalize({ x: to.x - from.x, y: to.y - from.y });
  return { x: from.x + direction.x * amount, y: from.y + direction.y * amount };
};

export class Game {
  private units: Unit[] = [];
  private projectiles: Projectile[] = [];
  private arthurUltimateRoots:{source:number;ownerLifeId:string;root:BrowserArthurUltimateRoot}[]=[];
  private arthurUltimateBindings=new WeakMap<Unit,{root:BrowserArthurUltimateRoot;ownerLifeId:string;current:boolean;animationSequence?:number}>();
  private arthurUltimateRefunds:{source:number;ownerLifeId:string}[]=[];
  private arthurUltimateFields:{source:number;graph:BrowserArthurUltimate;requestedMs:number;unsupported?:string}[]=[];
  private arthurUltimateHurts=new BrowserArthurUltimateHurts();
  private arthurUltimateControls=new Map<number,Set<string>>();
  private arthurKnockups=new BrowserArthurKnockup();
  private arthurUltimateActionCounter=0;
  private arthurUltimateActionOrder:{kind:'hurt'|'knockup';actionId:number;managerKey:number}[]=[];
  private arthurKnockupMotions=new WeakMap<Unit,{actionId:number;state:NativeArthurKnockupComposedState;groundYRaw:number}>();
  private arthurKnockupRequests=new WeakMap<Unit,{actionId:number;unavailableReported:boolean}>();
  private heroRegeneration=new WeakMap<Unit,{accumulatorMs:number}>();
  private heroRegenerationDiagnostics={requests:0,appliedHealth:0,integerBridgeLoss:0,deadUpdates:0};
  private manaRegeneration=new WeakMap<Unit,{remainingMs:number}>();
  private manaRegenerationDiagnostics={requests:0,appliedMana:0,integerBridgeLoss:0,deadUpdates:0};
  private houYiUltimateClockPolicy=nativeHouYi16930ObservedClockPolicy({useFrozenPatchedPracticeProfile:true});
  private houYiUltimate=new BrowserHouYi16930Runtime({effectiveDistanceRaw:400000,effectiveVelocityRaw:17500,
    actualFullLayout0MoveType2:true,unchangedConstructorDirectionSwitches:true,sourceForwardResolvedAtEntry:true,
    zeroAccelerationGravitySpeedCap:true,reachDestStopMoveRotateNoAdjust:true,normalizedFlatCommonFrame:true,
    noRelativeDynamicFlushDirectionDistanceOverride:true,validPhysicalReceiverAcceptsPosition:true,noExternalStopObserverReboundOrDeferredCompletion:true},
    {levelD72:false,levelD73:false,actorRemovalEnabled:this.houYiUltimateClockPolicy.actorDrainEnabled});
  private houYiUltimateControls=new WeakMap<Unit,Set<number>>();
  private houYiUltimateSlows=new WeakMap<Unit,{percent64:number;instances:Map<number,number>}>();
  private houYiUltimateVision=new WeakMap<Unit,{camp1:number;camp2:number;instances:Set<number>}>();
  private houYiUltimateAuxiliary:{id:number;target:number;clock:NativeHouYi11002Clock;stopRequested:boolean}[]=[];
  private nextHouYiAuxiliary=1;
  private houYiUltimateBindings=new WeakMap<Unit,{castId:number;ownerLifeId:string;current:boolean;animationSequence?:number}>();
  private houYiUltimateDiagnostics={rootsCreated:0,releases:0,cooldownStarts:0,births:0,motionSteps:0,flightQueries:0,burstQueries:0,
    flightRequests:0,burstRequests:0,appliedHurts:0,controlEntries:0,controlLeaves:0,slowEntries:0,slowLeaves:0,
    cameraRequests:0,visibilityRequests:0,secondaryAdds:0,secondaryRemoves:0,particleEnters:0,particleLeaves:0,
    removalRequests:0,removals:0,actionStops:0,unsupportedChildren:0,unsupportedReceivers:0,rootPolicyRequests:0,
    reactionStops:0,deferredStops:0,earlyCooldownRequests:0};
  private arthurUltimateDiagnostics={rootsCreated:0,completedRoots:0,cancelledRoots:0,motionSteps:0,motionLeaves:0,unsupportedMotion:0,
    directPublications:0,directRequests:0,fieldBirths:0,fieldQueries:0,unsupportedFields:0,knockupRequests:0,unsupportedKnockups:0,
    appliedImpactHurts:0,appliedFieldHurts:0,controlEntries:0,controlLeaves:0,cooldownStarts:0,selfCooldownRequests:0,unresolvedCooldownRequests:0,
    unknownFieldCandidates:0,deferredStopRequests:0,physicalFlightUnavailable:0,flightInstalls:0,flightLeaves:0,flightLandings:0,unsupportedFlightSteps:0,
    reactionStops:0,rootDeferredStops:0,earlyCooldownRequests:0,unsupportedStopMotion:0};
  private angelaCasts:AngelaCast[]=[];
  private angelaCastBindings=new WeakMap<Unit,{cast:AngelaCast;current:boolean}>();
  private angelaInputCaches=new WeakMap<Unit,{ownerLifeId:string;cache:BrowserAngelaInputCache<AngelaInputFrame>}>();
  private angelaInputClockMs=0;
  private angelaInputUsed=false;
  private angelaS1Children:{source:number;childIndex:number;target:Point;targetRaw:NativeRawPoint;damage:number;damageType:NativeSkillDamageType}[]=[];
  private angelaS1Diagnostics={accepted:0,releases:0,completed:0,cancelled:0,interrupted:0,deferredStops:0,cooldownStarts:0,births:0,missingSources:0};
  private angelaCinderDiagnostics={accepted:0,releases:0,completed:0,cancelled:0,interrupted:0,deferredStops:0,cooldownStarts:0};
  private angelaRepeats = createNativeAngelaRepeatState();
  private angelaMovement=new WeakMap<Unit,BrowserAngelaMovement>();
  private angelaS2Slows=new WeakMap<Unit,{model:BrowserAngelaS2Slow;host:AngelaSlowHost}>();
  private angelaSlowDiagnostics={requests:0,auxiliaryAdds:0,auxiliaryRemoves:0,ownerLoss:0};
  private angelaAuxiliaryChildren:{source:number;target:number;sourceLifeId:string;targetLifeId:string;requestedMs:number;entered:boolean;producer?:'s1'|'s2'|'r'}[]=[];
  private angelaAuxiliaryDiagnostics={requests:0,s1Requests:0,s2Requests:0,rRequests:0,entries:0,leaves:0,ownerLoss:0,poolDamageQueries:0,poolAuxiliaryQueries:0,poolDamageDispatches:0,rangeSamples:0};
  // Browser range policy only. Original mode0 selection consumes this bounded
  // sample; no native RNG state or candidate enumeration is claimed.
  private angelaQueryRangeSample=(count:number)=>Math.floor(Math.random()*count);
  private angelaBeamDiagnostics={damageQueries:0,auxiliaryQueries:0,damageDispatches:0,auxiliaryRequests:0,auxiliaryEntries:0,auxiliaryLeaves:0,auxiliaryOwnerLoss:0};
  private cinderControls=new WeakMap<Unit,BrowserAngelaS2Control>();
  private afterglowCasts:{source:number;rootMs:number;targetRaw:NativeRawPoint}[]=[];
  private afterglowSlows=new WeakMap<Unit,{model:BrowserHouYiS2Slow;host:AfterglowSlowHost}>();
  private afterglowSlowDiagnostics={requests:0,auxiliaryAdds:0,auxiliaryRemoves:0,ownerLoss:0};
  private fountainAreas=NATIVE_FOUNTAIN_PROFILE.areas.map(area=>({...area,clock:createNativeFountainClock()}));
  private fountainDiagnostics={candidateVisits:0,hpPackets:0,manaPackets:0,appliedHealth:0,appliedMana:0,integerBridgeLoss:0};
  private arthurSpin=new BrowserArthurSpin();
  private arthurSpinHurts=new Map<number,{source:number;target:number;sourceLife:string;targetLife:string}>();
  private arthurSpinDiagnostics={effectRequests:0,hurtRequests:0,hurtPackets:0,ownerLoss:0,controlEnters:0,controlLeaves:0,clearMoveRequests:0,stopSkillRequests:0};
  private arthurSpinControls=new WeakMap<Unit,{model:BrowserArthurSpinControl;animationToken:number}>();
  private arthurSpinHost:BrowserArthurSpinHost={
    ownerValid:(id,life)=>{const unit=this.units.find(u=>u.id===id);return !!unit&&!unit.dead&&this.jungleLifeId(unit)===life;},
    playAnimation:id=>{const unit=this.units.find(u=>u.id===id)!;
      unit.basicAnimation={skillId:16620,clipName:'Spell2',clipSha256:'2df6399c7a3ac3ddd86ae6b23fe8f0df63f2db9708c9c2adf121948c8cd47c8e',legacy:false,
        clipStartSeconds:0,clipEndSeconds:1,clipLengthSeconds:1,speed:1,loop:true};
      unit.animationName='Spell2';return ++unit.animationSequence;},
    releaseAnimation:(id,token)=>{const unit=this.units.find(u=>u.id===id);if(unit?.animationSequence!==token||unit.animationName!=='Spell2')return;
      unit.animationName='';unit.basicAnimation=undefined;unit.animationSequence++;},
    requestEffect:(id,life)=>{const unit=this.units.find(u=>u.id===id);if(unit)this.createArthurSpinEffect(unit,life,true);},
  };
  private basicReplacements=new WeakMap<Unit,NativeBasicReplacement>();
  private basicCooldowns=new WeakMap<Unit,NativeBasicCooldownState>();
  private structureCounters=new WeakMap<Unit,BrowserStructureCounter>();
  private structureDiagnostics={releasedChildren:0,queuedPrimaryHurts:0,appliedPrimaryHurts:0};
  private structureHurts:{source:number;target:number;combineId:NativeStructurePrimaryCombine;actionMs:number;rawNormalAmount:number;projectile:Projectile}[]=[];
  private structureCasts:{source:number;target:number;skillId:NativeStructureProjectileSkillId;rootMs:number;acceptedCountSnapshot?:number}[]=[];
  private arthurChargeReplacements=new WeakMap<Unit,NativeArthurChargeReplacement>();
  private arthurSelf=new WeakMap<Unit,BrowserArthurS1Self>();
  private arthurBasicCasts:{source:number;action:BrowserArthurBasicAction}[]=[];
  private heroBasicOwners=new WeakMap<Unit,{root:{rootMs:number;ended:boolean};skillId:number;animationSequence:number;charged?:BrowserArthurChargedRoot}>();
  private heroBasicInterruptedRoots=0;
  private arthurBasicHurts=new BrowserArthurBasicHurts();
  private arthurBasicControls=new WeakMap<Unit,{model:BrowserHitControl;animationToken:number;combineId:166000|166100;actionId:number}[]>();
  private arthurBasicDiagnostics={queryWorkers:0,acceptedVictims:0,appliedPrimaryHurts:0,unsupportedRoots:0,controlEnters:0,controlLeaves:0};
  private arthurMarks=new BrowserArthurMarks();
  private arthurMarkDamageRequests=0;
  private arthurChargedPrimary=new BrowserArthurChargedPrimary();
  private arthurSilence=new BrowserArthurSilence();
  private arthurChargedRoots:{source:number;root:BrowserArthurChargedRoot;motion:BrowserArthurPreparedMove12;motionUnsupported?:string;predicates:NativeArthurPredicateState;direct:NativeArthurDirectTrackState;selfToken?:BrowserArthurChargedRootToken;query?:BrowserArthurA4Query;queryUnsupported?:string}[]=[];
  private arthurPendingRootCommands:ArthurRootCommand[]=[];
  private arthurChargedDiagnostics={appliedBaseRequests:0,appliedBonusRequests:0,unknownTargetFallbacks:0,rootAnimationRequests:0,completedRoots:0,cancelledRoots:0,interruptedRoots:0,deferredStopRequests:0,
    queryWorkers:0,queryAcceptedTargets:0,queryRequests:0,unsupportedQueries:0,queryObjectsBorn:0,queryObjectsEnded:0,motionSteps:0,motionLeaves:0,unsupportedMotion:0,directPublications:0,optimizedSearches:0,optimizedProjectionSuccesses:0,optimizedProjectionMisses:0};
  private houYiPassives=new WeakMap<Unit,BrowserHouYiPassive>();
  private arthurPassives=new WeakMap<Unit,{delivery:NativeArthurPassiveDeliveryState;actions:BrowserArthurPassive}>();
  private arthurPassiveDiagnostics={deliveredPrograms:0,healRequests:0,appliedHeals:0,appliedHealth:0,deadRejected:0,unsupported:0};
  private houYiVolleys=new WeakMap<Unit,BrowserHouYiS1>();
  private houYiS1Casts:{source:number;target:number;rootMs:number;rate:NativeActionRate;durationMs:number;forbidMove:{startMs:number;durationMs:number};ended:boolean;mainReleased:boolean;queryCancelled:boolean;query?:BrowserHouYiS1ExtraQuery}[]=[];
  private houYiExtraFanouts:HouYiExtraFanout[]=[];
  private houYiPlayerExtraEmissions=0;
  private playerNavigation=new BrowserPlayerNavigation();
  private ordinaryBasicCasts:{source:number;target:number;skillId:14200|16900;rootId:NativeRangedBasicRoot;rootMs:number;rate:NativeActionRate;deferFirstUpdate?:boolean;
    durationMs:number;forbidMove:{startMs:number;durationMs:number};released:boolean;ended:boolean}[]=[];
  private houYiStrengthenedFanouts:{source:number;target:number;localMs:number;attackSnapshot:number;magicSnapshot:number;critical?:NativePreparedCriticalSnapshot;lifesteal?:NativePreparedLifestealSnapshot;magicLifesteal?:NativePreparedLifestealSnapshot;magicPierce?:MagicPenetrationSnapshot}[]=[];
  private areas: Area[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private nextId = 1;
  private nextInventoryInstanceKey = 1;
  private player!: Unit;
  private input: InputState = { move: { x: 0, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false };
  private camera: Point = { ...BLUE_BASE };
  private elapsed = 0;
  private waveTimer = 10;
  private waveScheduler = new NativeWaveScheduler();
  private waveDeltaRemainder = 0;
  private logicalElapsedMs=0;
  private nativePendingActorMs:number|null=null;
  private nativeLogicFrames=0;private nativeActorFrames=0;private nativeLastDeltaMs=0;
  private actorDecisionFrame=0;
  private normalMinionUpdatePeriod:number=NATIVE_MINION_AI_DEFAULT_PERIOD;
  private presentationMotion=new WeakMap<Unit,BrowserPresentationMotionState>();
  private nativePresentationMotionActive=false;
  private blueKills = 0;
  private redKills = 0;
  private heroKillSequence = 0;
  private heroKillEvents: PracticeHeroKill[] = [];
  private result: Team | null = null;
  private paused = false;
  private announcement: Announcement = { text: 'WELCOME TO HONOR OF KINGS', subtext: 'Destroy the enemy crystal', life: 3.5 };
  private shake = 0;
  private lastFps = 60;
  private readonly recallChannel = new BrowserRecall();
  private get recallRemaining(){return this.recallChannel.remainingMs/1000;}
  private recovery=new BrowserRecovery(nativeRecoverySelectionForPvp16Prepared(20011,{actualListedPvp16MapAndUnchangedExtraFields:true,noSlotOverrideOrRemap:true}));
  private recoveryDiagnostics={appliedHealth:0,appliedMana:0,healthBridgeLoss:0,manaBridgeLoss:0};
  private flashAction=new BrowserFlash<BrowserFlashMove>(BROWSER_FLASH_PROFILE);
  private flashDiagnostics={positionRequests:0,unsupported:0,lastUnsupported:null as string|null};
  private flashPositionCache:{raw:NativeRawInt3;proxy:Point;elevation:number}|null=null;
  private heroCooldowns=new WeakMap<Unit,BrowserHeroCooldowns>();
  private minionRoots=new Map<Unit,{action:BrowserMinionAttack;animationSequence:number}>();
  private normalMinionBots=new WeakMap<Unit,NormalMinionBot>();
  private minionReplacements=new WeakMap<Unit,{skillId:number;recoverSkillId:number;remainingMs:number|null}>();
  private minionProjectileSources=new WeakMap<Projectile,Unit>();
  private minionHurts:{source:Unit;targetId:number;combineId:number}[]=[];
  private minionAttackDiagnostics={accepted:0,releases:0,projectileBirths:0,impacts:0,hurtRequests:0,appliedHurts:0,cancelledRoots:0};
  private structureProtection=new BrowserStructureProtection();
  private structureProtectionFrame=0;
  private heroCooldownViews=new WeakMap<Unit,{seconds:[number,number,number];published:number[]|null}>();
  private equipmentCooldownExtra54=new WeakMap<Unit,number>();
  private equipmentCriticalExtra54=new WeakMap<Unit,number>();
  private equipmentLifestealExtra54=new WeakMap<Unit,number>();
  private equipmentMagicalLifestealExtra54=new WeakMap<Unit,number>();
  private recoveryBySource=new WeakMap<Unit,{physical:number;magical:number}>();
  private equipmentHealingSources=new WeakMap<Unit,number>();
  private equipmentArcaneBoots=new Map<Unit,BrowserArcaneBoots>();
  private equipmentDoomsday=new Map<Unit,BrowserDoomsday>();
  private doomsdayChildren:{source:Unit;target:Unit;targetLifeId:string;childId:DoomsdayChild}[]=[];
  private doomsdayBaseHealth=new WeakMap<Unit,{level:number;health:number}>();
  private doomsdayStats=new WeakMap<Unit,{requested:number;delivered:number;filtered:number;discarded:number;hpDamage:number;latest:null|{childId:DoomsdayChild;sourceLevel:number;extraMaxHP:number;raw:number;postArmor:number;hpDamage:number}}>();
  private equipmentSparkforged=new Map<Unit,BrowserSparkforgedChain>();
  private sparkforgedChildren:{source:Unit;target:Unit;targetLifeId:string;childId:911358|911352;sequence:number}[]=[];
  private sparkforgedFlights:SparkforgedFlight[]=[];
  private sparkforgedBeams:{sequence:number;source:Unit;target:Unit;targetLifeId:string;startedMs:number}[]=[];
  private nextSparkforgedActionSequence=0;
  private sparkforgedChainStats=new WeakMap<Unit,{requested:number;delivered:number;discarded:number;hpDamage:number;flightsStarted:number;flightsEnded:number;discardedFlights:number;latest:null|{sourceLevel:number;raw:number;postArmor:number;hpDamage:number}}>();
  private sparkforgedStats=new WeakMap<Unit,{requested:number;delivered:number;filtered:number;discarded:number;hpDamage:number;latest:null|{sourceLevel:number;raw:number;postArmor:number;hpDamage:number}}>();
  private equipmentSavantWrath=new Map<Unit,{model:BrowserSavantWrath;baseRaw:number;extra54:number}>();
  private equipmentEternityBlade=new Map<Unit,BrowserEternityBlade>();
  private equipmentFortitudeBoots=new Map<Unit,BrowserFortitudeBoots>();
  private equipmentResistanceBoots=new Map<Unit,BrowserResistanceBoots>();
  // count tracks Void Staff copies; the immutable snapshot also includes Arcane flat58.
  private equipmentMagicalPierce=new WeakMap<Unit,{count:number;snapshot:MagicPenetrationSnapshot}>();
  private equipmentHealingTargets=new Map<Unit,BrowserEquipmentHealing>();
  private equipmentProcDeltaMs=0;
  private equipmentFrameDeltaMs=0;
  private lifestealDiagnostics={requests:0,appliedHealth:0,latest:null as {sourceId:number;targetId:number;combineId:number;rateRaw:number;coefficientRaw:number;stageDamage:number;amount:number;appliedHealth:number}|null};
  private magicalLifestealDiagnostics:typeof this.lifestealDiagnostics={requests:0,appliedHealth:0,latest:null};
  private criticalHitDiagnostics={rolls:0,hits:0,latest:null as {sourceId:number;targetId:number;combineId:number;rateRaw:number;bonusRaw:number;randomReturnedU16:number;critical:boolean;before:number;after:number}|null};
  private equipmentCooldownDiagnostics={writes:0,latest:[] as {extra54:number;total:number;cachesMs:number[]}[]};
  private angelaR=new WeakMap<Unit,BrowserAngelaRCooldownLifecycle>();
  private angelaRBindings=new WeakMap<Unit,{lifecycle:BrowserAngelaRCooldownLifecycle;area:Area;ownerLifeId:string;current:boolean}>();
  private angelaRSelfEffects=new WeakMap<Unit,BrowserAngelaSelfEffect>();
  private targetActionPhase=false;
  private angelaRDiagnostics={accepted:0,cancels:0,deniedCancels:0,rootStops:0,reactionStops:0,ownerLossStops:0,staleCooldownRequests:0,unsupportedExecution:0,selfEffectEntries:0,selfEffectLeaves:0,selfEffectDepletions:0,selfEffectPreDrains:0,selfEffectPostDrains:0,kind3Rejections:0};
  private terrain: HTMLCanvasElement | null = null;
  private skillPreview: { index: number; target: Point; guideRadiusWorld?:number;effectRadiiWorld?:readonly number[] } | null = null;
  private monsterRespawns: { unit: Unit; remaining: number }[] = [];
  private jungleCamps=new BrowserJungleCamps();
  private jungleCombat=new BrowserJungleGameplay({releasedChildrenOnSourceDeath:'continue'});
  private jungleActorLives=new WeakMap<Unit,number>();
  private retiredJungleSources=new Map<string,Unit>();
  private jungleAnimationOwners=new WeakMap<Unit,{rootId:string;sequence:number}>();
  private jungleRootPoses=new Map<string,{forwardRaw:NativeRawPoint;boxCenterRaw?:NativeRawPoint;boxActive?:boolean}>();
  private jungleProjectileViews=new Map<string,JungleGameplayProjectile>();
  private jungleProjectileSlows=new Map<string,{sourceLifeId:string;targetLifeId:string;ownLayers:number;localMs:number;durationMs:number;state?:NativeJungleProjectileSlowState}>();
  private pendingSlowAuxiliaryRegistration=new Set<number>();
  private jungleAttackDiagnostics={acceptedRoots:0,interruptedRoots:0,boxWorkers:0,boxAcceptedTargets:0,projectileBirths:0,projectileEnds:0,
    slowBirths:0,slowEnters:0,slowLeaves:0,slowReplacements:0,auxiliaryAdds:0,auxiliaryRemoves:0,
    damageRequests:0,hpDamage:0,unsupported:{} as Record<string,number>,
    latestDamage:null as ({sourceId:number;targetId:number;hpBefore:number;hpAfter:number}&Parameters<BrowserJungleGameplayHost['applyPhysicalDamage']>[0])|null};
  private creepIncome={kills:0,goldAwarded:0,experienceAwarded:0,unsupported:0,
    latest:null as (NonNullable<ReturnType<typeof planBrowserCreepIncome>>&{victimId:number})|null};
  private heroXp={grants:0,levelChanges:0,capRefreshes:0,unsupportedProfiles:0,
    latest:null as ({unitId:number;previousLevel:number;previousXp:number}&ReturnType<typeof advanceNativeHeroXpPrepared>)|null};
  private passiveGoldClock=createNativePassiveGoldClock(0);
  private battleGold={workerInvocations:0,heroAwards:0,goldAwarded:0,
    latest:null as {logicalMs:number;rowIndex:number;baseGoldAmount:number;rawSoulXp:number;heroAwards:number}|null};

  readonly watch?: RiverWatch;
  private routes = new Map<number,RiverNavigation>();
  private readonly counterparts = new Map<Unit,Unit>();

  private heroId: HeroId;
  constructor(pick: PickId, mode: 'practice' | 'river' = 'practice') {
    if(pick==='oriel' && mode!=='river')throw Error('Oriel requires River Watch');
    this.heroId=statId(pick);
    this.createWorld(mode==='river'?riverDraft(pick):undefined);
    if (mode==='river') {
      this.watch=new RiverWatch();
      this.watch.refreshSight(this.units);
      this.announcement={text:'RIVER WATCH',subtext:'Hold a ford for 5s to gain vision and team gold',life:5};
    }
  }

  private createUnit(kind: UnitKind, team: Team | 'neutral', pos: Point, options: Partial<Unit> = {}): Unit {
    const unit: Unit = {
      id: this.nextId++, kind, team, pos: { ...pos }, hp: 500, maxHp: 500, mana: 0, maxMana: 0,
      radius: 24, speed: 0, attack: 40, range: 100, attackRate: 1.1, attackTimer: Math.random(),
      dead: false, name: kind, pathIndex: 1, level: 1, xp: 0, xpNext: 0, cooldowns: [0, 0, 0],
      respawn: 0, shield: 0, slow: 0, root: 0, ranged: false,
      gold: 300, inventory: [], inventoryInstances: [], bootMovementEffects: [], bootFlatMovementRaw: 0, nextBootEffectSequence: 0, armor: 0, magicArmor: 0, power: 0, haste: 0, itemMoveSpeedBasisRaw: 0, itemAttackSpeedRaw: 0, kills: 0, deaths: 0,
      skillRanks: [1, 0, 0], skillPoints: 0, towerOrder: 0, spawn: { ...pos }, heading: team === 'blue' ? -Math.PI / 4 : Math.PI * 0.75, forbidMove: 0, silence: 0, stun: 0, immune: 0, channel: 0, charge: 0, volley: 0, attackStacks: 0, stackTime: 0, animationSequence: 0, animationName: '', nativeDeathSeconds: 0, corpseRemaining: 0, burns: {}, auxiliaryBurns: {}, ...options,
    };
    if(unit.kind==='hero'&&unit.heroId)unit.xpNext=nativeHeroXpThreshold(getHero(unit.heroId).officialId as NativeHeroXpId,unit.level);
    if(unit.heroId||this.structureSourceConfig(unit)){this.basicCooldowns.set(unit,nativeInitialBasicCooldownState(true,true));unit.attackTimer=options.attackTimer??0;}
    this.units.push(unit);
    this.jungleActorLives.set(unit,1);
    if(unit.heroId)this.heroCooldownManager(unit);
    return unit;
  }

  private createHero(team: Team, heroId: HeroId, lane: Lane, index: number): Unit {
    const definition = getHero(heroId), baseline = getHeroLevelBaseline(heroId, 1);
    const spawn = SIMULATION_SPAWNS[team][index];
    return this.createUnit('hero', team, spawn, {
      heroId, name: definition.name, hp: definition.health, maxHp: definition.health, mana: definition.mana,
      maxMana: definition.mana, radius: 28, speed: definition.speed, attack: definition.attack,
      range: definition.attackRange,
      armor: baseline.physicalDefense, magicArmor: baseline.magicalDefense, lane, pathIndex: 1, ranged: definition.attackRange > 200,
    });
  }

  private createWorld(draft?: ReturnType<typeof riverDraft>) {
    for (const profile of NATIVE_BASE_PROFILES) {
      const stats=this.preparedStructureStats(profile.cfgId,0);
      const base=this.createUnit('base', profile.team, sourceToSimulation(profile.position), { name: profile.localizedName ?? 'Crystal', ...stats, radius: 70, range: 410, ranged: true,
        nativeTemplate: profile.templateId!, nativeConfigId: profile.cfgId, nativeStructureId: profile.id, nativeElevation: profile.position.y });
      this.structureProtection.register(base.id,profile.id);
    }
    for (const profile of NATIVE_TOWER_PROFILES) {
      const stats=this.preparedStructureStats(profile.cfgId,0);
      const tower=this.createUnit('tower', profile.team, sourceToSimulation(profile.position), { name: profile.localizedName ?? 'Tower', ...stats, radius: 42, range: 310, ranged: true,
        lane: profile.lane!, towerOrder: profile.protectionOrderForCurrentSimulator!, nativeTemplate: profile.templateId!, nativeConfigId: profile.cfgId, nativeStructureId: profile.id, nativeElevation: profile.position.y });
      this.structureProtection.register(tower.id,profile.id);
    }
    for (let index = 0; index < 5; index++) {
      if(draft) {
        const {id,lane}=draft[index];
        const blue=this.createHero('blue',statId(id),lane,index);
        const red=this.createHero('red',statId(id),lane,index);
        this.counterparts.set(blue,red);this.counterparts.set(red,blue);
        for(const u of [blue,red]){
          if(id==='oriel'){u.oriel=true;u.name=oriel.name;}
          if(u===blue && index===0){u.player=true;this.player=u;}
        }
        continue;
      }
      const lane = index === 0 ? this.heroId === 'angela' ? 'mid' : this.heroId === 'hou-yi' ? 'bottom' : 'top' : LANE_NAMES[(index - 1) % 3];
      const blue = this.createHero('blue', index === 0 ? this.heroId : HEROES[index % 3].id, lane, index);
      if (index === 0) { blue.player = true; blue.name = getHero(this.heroId).name; this.player = blue; }
      this.createHero('red', HEROES[(index + 1) % 3].id, lane, index);
    }
    // Ordinary selected-scene camps are emitted by advanceWorld after their
    // authored startup and explicit browser availability intervals.
    this.camera = { ...this.player.pos };
  }

  get nativeJungleTemplateKeys(){return this.jungleCamps.templateKeys;}

  private spawnBrowserJungleMonster(spawn:BrowserJungleSpawn){
    const {member}=spawn.plan,key=member.configuredKey,row=NATIVE_JUNGLE_CONFIGURED_ACTORS[key];
    const stats=nativeJungleConfiguredStatsPrepared(key,this.logicalElapsedMs,{
      actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true});
    const position=spawn.plan.simulationPosition;
    const forward=sourceToSimulation({x:spawn.plan.positionWorld.x+member.forwardRaw[0]*.001,z:spawn.plan.positionWorld.z+member.forwardRaw[2]*.001});
    const zero=sourceToSimulation({x:0,z:0}),edge=sourceToSimulation({x:(row.configuredShape?.browserRadiusRaw??500)*.001,z:0});
    const metrics=nativeJungleConfiguredBasicMetrics(key),rangeEdge=sourceToSimulation({x:metrics.attackRangeRaw*.001,z:0});
    this.createUnit('monster','neutral',position,{nativeJungleKey:key,nativeJungleSpawnId:spawn.id,nativeJungleCampId:spawn.plan.camp.id,nativeConfigId:member.cfgId,
      nativeElevation:spawn.plan.nativeElevation,name:row.localizedName??`Monster ${member.cfgId}`,hp:stats.maxHp,...stats,
      speed:stats.speedRaw,radius:edge.x-zero.x,heading:Math.atan2(forward.y-position.y,forward.x-position.x),
      // Source actions own release/hurt windows. AI admission and the unit
      // rate/completion policy remain separately qualified browser adapters.
      range:rangeEdge.x-zero.x,attackRate:0,attackTimer:0});
  }

  private jungleLifeId(unit:Unit){return `${unit.id}@${this.jungleActorLives.get(unit)??1}`;}
  private jungleActorForLife(id:string){return this.units.find(u=>this.jungleLifeId(u)===id)??this.retiredJungleSources.get(id);}
  private jungleAttackUnsupported(reason:string){this.jungleAttackDiagnostics.unsupported[reason]=(this.jungleAttackDiagnostics.unsupported[reason]??0)+1;}

  private jungleBoxPose(attack:JungleGameplayAttack){
    const source=this.jungleActorForLife(attack.sourceLifeId),profile=NATIVE_JUNGLE_BOX_ATTACKS[attack.skillId as NativeJungleBoxAttackSkill];
    const pose=this.jungleRootPoses.get(attack.rootId);if(!source||!profile||!pose||pose.boxActive===false)return;
    if(!pose.boxCenterRaw){
      // Prepared actor2 birth: source physical point, accepted quantized ray,
      // unit parent scale/cell0. Actual native targetdir/provider remains open.
      const birth=nativeOrdinarySpawnRaw({...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},pose.forwardRaw,profile.spawnTranslationRaw,false);
      pose.boxCenterRaw=nativeOrdinarySpawnRaw(birth.position,pose.forwardRaw,profile.shapeLocalOffsetRaw,false).position;
      pose.boxActive=true;
    }
    const right=nativeOrdinarySpawnRaw({x:0,y:0,z:0},pose.forwardRaw,{x:0,y:0,z:0},false).right;
    return{profile,pose,right};
  }

  private jungleAttackHost():BrowserJungleGameplayHost{
    return{
      getActor:id=>{const unit=this.jungleActorForLife(id);return unit?{alive:!unit.dead,physicalAttackRaw:Math.trunc(unit.attack)}:undefined;},
      canUseAttack:id=>{const unit=this.jungleActorForLife(id);return !!unit&&!unit.dead&&!this.isStunned(unit)&&unit.channel<=0;},
      acceptedBoxTargets:attack=>{
        this.jungleAttackDiagnostics.boxWorkers++;
        const source=this.jungleActorForLife(attack.sourceLifeId),geometry=this.jungleBoxPose(attack);if(!source||!geometry)return[];
        const {profile,pose,right}=geometry,targets:string[]=[];
        for(const unit of this.units){
          // This ordinary selector admission covers Monster1→Hero0. Other
          // native categories/visibility/broadphase traversal stay separate.
          if(unit.dead||unit.kind!=='hero'||!unit.heroId||unit.team===source.team)continue;
          const shape=this.practiceSphereConfig(unit);if(!shape)continue;
          const physical={...this.movementRawPosition(unit.pos),y:Math.round((unit.nativeElevation??0)*1000)};
          if(!nativeJungleBoxSphere3DPrepared(attack.skillId as NativeJungleBoxAttackSkill,{
            boxCenterRaw:pose.boxCenterRaw!,sphereCenterRaw:{x:physical.x+shape.centerRaw[0],y:physical.y+shape.centerRaw[1],z:physical.z+shape.centerRaw[2]},
            rightAxisRaw:right,upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:pose.forwardRaw,halfExtentsRaw:profile.halfExtentsRaw,
            boxBoundRaw:profile.boundRaw,effectiveSphereRadiusRaw:shape.browserRadiusRaw,installedTriggerKind:1,installedTargetKind:2,
            triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true}))continue;
          targets.push(this.jungleLifeId(unit));if(targets.length>=32)break;
        }
        this.jungleAttackDiagnostics.boxAcceptedTargets+=targets.length;return targets;
      },
      birthProjectile:release=>{
        const source=this.jungleActorForLife(release.sourceLifeId),pose=this.jungleRootPoses.get(release.rootId),p=NATIVE_JUNGLE_PROJECTILE_ATTACKS[release.skillId as NativeJungleProjectileAttackSkill];
        if(!source||!pose||!p)return null;
        const [x,y,z]=p.spawnProperties.translation;
        const sourceBulletHeight='bUseSpaceActorBulletHeight'in p.spawnProperties&&p.spawnProperties.bUseSpaceActorBulletHeight?this.basicTargetInputs(source)?.bulletHeightRaw??0:0;
        return nativeOrdinarySpawnRaw({...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},pose.forwardRaw,{x,y:y+sourceBulletHeight,z},false).position;
      },
      projectileDestination:projectile=>{
        const target=this.jungleActorForLife(projectile.targetLifeId),config=target&&this.basicTargetInputs(target);if(!target||target.dead||!config)return null;
        return nativeOrdinaryBasicDestination({movingPositionRaw:projectile.positionRaw,targetPositionRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)},
          targetCollisionSizeXRaw:config.collisionSizeXRaw,targetBulletHeightRaw:config.bulletHeightRaw,targetActorRoot380Raw:0,
          ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw;
      },
      commitProjectileMovement:(_projectile,move)=>({positionRaw:{...move.requestedPositionRaw},publishedReached:move.arrivalCandidate?1:0}),
      getFirstMatchingBuffLayers:(combineId,_targetLifeId)=>{
        const profile=(NATIVE_JUNGLE_FUNCTION_SELECTORS as Readonly<Record<number,{filterTracks:readonly{buffId:number}[]}>>)[combineId];
        // These hunter/mode buffs have no installed producer in Game yet.
        // Explicit absent-buff input is sampled once by the child FilterTick.
        return Object.fromEntries((profile?.filterTracks??[]).map(f=>[f.buffId,0]));
      },
      applyPhysicalDamage:request=>{
        const source=this.jungleActorForLife(request.sourceLifeId),target=this.jungleActorForLife(request.targetLifeId);if(!source||!target||target.dead||target.immune>0)return;
        const hpBefore=target.hp;
        const armor=nativeArmorStage({amount:request.rawBeforeModifiers,defense:Math.trunc(target.armor),targetLevel:target.level,
          flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
        this.applyDamageAmount(source,target,armor.damage);this.jungleAttackDiagnostics.damageRequests++;
        this.jungleAttackDiagnostics.hpDamage+=Math.max(0,hpBefore-target.hp);
        this.jungleAttackDiagnostics.latestDamage={...request,sourceId:source.id,targetId:target.id,hpBefore,hpAfter:target.hp};
      },
      onRootEvent:(attack,event)=>{
        const unit=this.jungleActorForLife(attack.sourceLifeId);if(!unit||event.authored.eventClass!=='AGE::PlayAnimDuration')return;
        if(event.phase==='enter'&&!unit.dead){unit.basicAnimation=undefined;unit.animationName=String(event.authored.properties.clipName);unit.animationSequence++;this.jungleAnimationOwners.set(unit,{rootId:attack.rootId,sequence:unit.animationSequence});}
        else if(event.phase==='leave'){
          const owner=this.jungleAnimationOwners.get(unit);
          if(owner?.rootId===attack.rootId){this.jungleAnimationOwners.delete(unit);if(!unit.dead&&unit.animationSequence===owner.sequence){unit.animationName='';unit.animationSequence++;}}
        }
      },
      onBoxEvent:(attack,event)=>{
        const pose=this.jungleRootPoses.get(attack.rootId);if(!pose)return;
        if(event.phase==='objectLeave')pose.boxActive=false;
        else if(event.phase==='objectEnter'||event.phase==='shapeTick')this.jungleBoxPose(attack);
      },
      onProjectile:(projectile,phase)=>{
        if(phase==='end'){this.jungleProjectileViews.delete(projectile.childId);this.jungleAttackDiagnostics.projectileEnds++;}
        else{this.jungleProjectileViews.set(projectile.childId,projectile);if(phase==='birth')this.jungleAttackDiagnostics.projectileBirths++;}
      },
      onExternalCombine:(attack,request)=>this.acceptJungleProjectileSlow(attack.sourceLifeId,request.targetSnapshotId),
      onDiagnostic:reason=>this.jungleAttackUnsupported(reason),
    };
  }

  private acceptJungleAttack(unit:Unit,target:Unit){
    if(!unit.nativeJungleKey||!unit.nativeJungleSpawnId||target.kind!=='hero'||!target.heroId){this.jungleAttackUnsupported('unadmitted-source-or-target');return false;}
    const metrics=nativeJungleConfiguredBasicMetrics(unit.nativeJungleKey),a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(target.pos);
    if(Math.hypot(b.x-a.x,b.z-a.z)>metrics.attackRangeRaw)return false;
    const initial=metrics.skillId as JungleAttackSkill;
    const accepted=this.jungleCombat.acceptAttack(this.jungleLifeId(unit),this.jungleLifeId(target),initial,this.jungleAttackHost());
    if(!accepted)return false;
    unit.heading=Math.atan2(target.pos.y-unit.pos.y,target.pos.x-unit.pos.x);unit.attackTimer=0;
    const forwardRaw=nativeProjectileNormalize1000({x:(b.x-a.x)|0,y:0,z:(b.z-a.z)|0});
    // Same-point acceptance uses current browser facing, never a zero axis.
    const forward=forwardRaw.x||forwardRaw.z?forwardRaw:nativeProjectileNormalize1000(this.movementRawDirection(unit.pos,{x:Math.cos(unit.heading),y:Math.sin(unit.heading)}));
    this.jungleRootPoses.set(this.jungleCombat.currentRoot(this.jungleLifeId(unit))!,{forwardRaw:forward});
    this.jungleAttackDiagnostics.acceptedRoots++;return true;
  }

  private advanceJungleActions(deltaMs:number){
    const oldSlows=[...this.jungleProjectileSlows.values()];
    this.jungleCombat.advanceActions(deltaMs,this.jungleAttackHost());
    for(const effect of oldSlows){
      if(this.jungleProjectileSlows.get(effect.targetLifeId)!==effect)continue;
      if(this.jungleActorForLife(effect.targetLifeId)?.dead!==false){this.leaveJungleProjectileSlow(effect.targetLifeId);continue;}
      const requestedMs=nativeBasicActionClockStep(effect.localMs,deltaMs,{numerator:1n,denominator:1n});
      effect.localMs=Math.min(effect.durationMs,requestedMs);
      if(effect.localMs>0&&!effect.state){
        effect.state=nativeJungleProjectileSlowEnterPrepared(effect.ownLayers,0,this.jungleActorForLife(effect.targetLifeId)!.immune>0,this.jungleSlowGuards()).state;
        this.jungleAttackDiagnostics.slowEnters++;
        this.dispatchJungleSlowAuxiliary(effect.targetLifeId,0);
      }
      if(requestedMs>effect.durationMs)this.leaveJungleProjectileSlow(effect.targetLifeId);
    }
    const state=this.jungleCombat.inspect(),live=new Set(state.roots.map(r=>r.rootId));
    for(const id of this.jungleRootPoses.keys())if(!live.has(id))this.jungleRootPoses.delete(id);
    for(const id of this.retiredJungleSources.keys())if(!state.referencedSourceLifeIds.includes(id))this.retiredJungleSources.delete(id);
  }

  private jungleSlowGuards(){return{accepted206001CandidateAndSourceRoles:true,unchangedRowsNoParameterOverridesAndSsf224Zero:true,
    ordinaryProperty15PercentModeNoMutationHooks:true,validSnapshotOwnershipAndExactlyOnceDispatch:true}as const;}

  private acceptJungleProjectileSlow(sourceLifeId:string,targetLifeId:string){
    const target=this.jungleActorForLife(targetLifeId);if(!target||target.dead||target.kind!=='hero'||this.angelaRBlocksCombine(target,206001))return;
    const old=this.jungleProjectileSlows.get(targetLifeId);
    const replacement=nativeJungleProjectileSlowReplacementPrepared(old?.ownLayers??0,
      {effectiveMax3NoObserverOrGrowthChange:true,ordinaryRule3NoStopBypassOrCasterFilter:true});
    if(old){this.leaveJungleProjectileSlow(targetLifeId);this.jungleAttackDiagnostics.slowReplacements++;}
    const nominal=nativeJungleProjectileSlowNominalDurationPrepared({noOverrideSourceObserversFunction148OrTargetDurationModifiers:true,ordinaryScalableDurationAndUnchangedRows:true});
    this.jungleProjectileSlows.set(targetLifeId,{sourceLifeId,targetLifeId,ownLayers:replacement.incomingLayers,localMs:0,durationMs:this.controlDurationMs(target,206001,nominal.actionDurationMs)});
    this.jungleAttackDiagnostics.slowBirths++;
  }

  private leaveJungleProjectileSlow(targetLifeId:string){
    const old=this.jungleProjectileSlows.get(targetLifeId);if(!old)return;
    if(old.state){nativeJungleProjectileSlowLeavePrepared(old.state,this.jungleSlowGuards());this.jungleAttackDiagnostics.slowLeaves++;this.dispatchJungleSlowAuxiliary(targetLifeId,2);}
    this.jungleProjectileSlows.delete(targetLifeId);
  }

  private dispatchJungleSlowAuxiliary(targetLifeId:string,phase:0|2){
    const target=this.jungleActorForLife(targetLifeId);if(!target)return;
    this.dispatchSlowAuxiliary(target,phase,this.jungleAttackDiagnostics);
  }

  private dispatchSlowAuxiliary(target:Unit,phase:0|2,diagnostics:{auxiliaryAdds:number;auxiliaryRemoves:number}){
    const request=nativeHouYi16930Auxiliary11002Prepared({phase,currentBuffContextHandleValid:true,targetHandleValid:true,
      targetControllerHandleValid:true,currentActionExecutionHandleValid:phase===0},{actualFunction7Param10Is11002AndOriginalTail:true,ordinaryActualTargetControllerResolution:true,noReentrantMutation:true});
    if(!request)return;
    if(request.operation==='add'){
      const old=this.houYiUltimateAuxiliary.filter(a=>a.target===target.id);
      const admission=nativeHouYi16930Auxiliary11002ReadmissionPrepared(old.map(a=>({combineId:11002,contextGenerationValid:true,actionHandleValid:!a.stopRequested,
        actionEnded231:false,alreadyStopped76:a.stopRequested,overlayCount:1})),{actualOriginal11002RowAndOrdinaryTargetList:true,emptyOriginatorRule3MaxOneNoReentrantMutation:true});
      for(const i of admission.stopIndicesInSourceOrder)old[i].stopRequested=true;
      const action={id:this.nextHouYiAuxiliary++,target:target.id,clock:createNativeHouYi11002Clock(),stopRequested:false};
      this.houYiUltimateAuxiliary.push(action);this.pendingSlowAuxiliaryRegistration.add(action.id);diagnostics.auxiliaryAdds++;
    }else{
      for(const action of this.houYiUltimateAuxiliary)if(action.target===target.id)action.stopRequested=true;
      diagnostics.auxiliaryRemoves++;
    }
  }

  private registerSlowAuxiliaries(){
    // Register after both projectile/shared-manager and area producers, so
    // fresh non-immediate11002 children wait for the next Action pass.
    for(const id of this.pendingSlowAuxiliaryRegistration){
      const action=this.houYiUltimateAuxiliary.find(a=>a.id===id);if(action&&!action.stopRequested)this.houYiUltimate.registerAuxiliary(id);
    }
    this.pendingSlowAuxiliaryRegistration.clear();
  }

  private jungleProjectilePresentation():Projectile[]{
    return [...this.jungleProjectileViews.values()].map(p=>{const local=nativeDisplayLocalPoint(p.positionRaw),source=this.jungleActorForLife(p.sourceLifeId);
      return{pos:sourceToSimulation(local),elevation:local.y,velocity:{x:0,y:0},team:source?.team??'neutral',source:source?.id??0,
        damage:0,radius:5,life:1,color:'#ffc87b',aoe:0,root:0,slow:0,kind:'attack',travelled:0};});
  }

  setInput(input: InputState) { this.input = input; }
  setPaused(paused: boolean) { this.paused = paused; }
  get isPaused() { return this.paused; }
  get matchResult() { return this.result; }
  getAnnouncement() { return this.announcement; }
  /** Presentation events preserve multiple same-update kills; no native award
   * classification is inferred from provisional practice scores. */
  drainHeroKillEvents() { return this.heroKillEvents.splice(0); }

  previewSkill(index: number | null, direction?: Point) {
    if (index === null) { this.skillPreview = null; return false; }
    if(index===2&&this.angelaRInputOwned(this.player)){
      this.skillPreview=null;return !this.paused&&!this.player.dead&&this.angelaR.get(this.player)!.canAbortSameSlot();
    }
    if (this.paused || this.player.dead || ![0, 1, 2].includes(index) || !this.player.skillRanks[index] || !this.heroCooldownReady(this.player,index)) return false;
    const vector = direction ?? normalize(this.input.aim);
    const strength=clamp(Math.hypot(vector.x,vector.y),.15,1);
    const aim = normalize(vector);
    if(this.player.oriel){
      const {range,radius}=oriel.skills[index],extent=range*strength/Math.hypot(aim.x*2/3,aim.y||1e-6);
      this.skillPreview={index,target:{x:this.player.pos.x+aim.x*extent,y:this.player.pos.y+aim.y*extent},
        guideRadiusWorld:(range||radius)*110.894/WORLD.height,effectRadiiWorld:[radius*110.894/WORLD.height]};
      return true;
    }
    if(this.heroId==='arthur'&&index===1){this.skillPreview={index,target:{...this.player.pos},guideRadiusWorld:3.5};return true;}
    if(this.heroId==='arthur'&&index===2){
      const origin=this.movementRawPosition(this.player.pos),direction=this.movementRawDirection(this.player.pos,{x:aim.x*1000,y:aim.y*1000});
      const offset=nativeDirectionDisplacementRaw(direction,Math.round(NATIVE_ARTHUR_ULTIMATE_TARGETING_CONFIG.configuredGuideRangeRaw*strength));
      this.skillPreview={index,target:sourceToSimulation(nativeDisplayLocalPoint({x:origin.x+offset.x,y:0,z:origin.z+offset.z})),guideRadiusWorld:6};return true;
    }
    if(this.heroId==='hou-yi'&&index===1){
      const origin=this.movementRawPosition(this.player.pos),direction=this.movementRawDirection(this.player.pos,{x:aim.x*1000,y:aim.y*1000});
      const offset=nativeDirectionDisplacementRaw(direction,Math.round(10000*strength));
      this.skillPreview={index,target:sourceToSimulation(nativeDisplayLocalPoint({x:origin.x+offset.x,y:0,z:origin.z+offset.z})),guideRadiusWorld:10,effectRadiiWorld:[3,1.5]};return true;
    }
    if(this.heroId==='angela'&&index===0){
      const origin=this.movementRawPosition(this.player.pos),ray=this.movementRawPosition({x:this.player.pos.x+aim.x*1000,y:this.player.pos.y+aim.y*1000});
      const forward=nativeProjectileNormalize1000({x:(ray.x-origin.x)|0,y:0,z:(ray.z-origin.z)|0});
      // Prepared-input policy: retain the browser unit-disc/dead-zone and flat
      // direction bridge, choose guide extension0 and immediate ready refresh.
      // The native prepared-axis consumer itself does not clamp these axes;
      // camera/strategy input and LateUpdate interpolation remain separate.
      const point=nativeAngelaS1PreparedTouchCandidateWorld(nativeDisplayLocalPoint(origin),forward.x/1000*strength,forward.z/1000*strength,0);
      this.skillPreview={index,target:sourceToSimulation(point),guideRadiusWorld:NATIVE_ANGELA_TOUCH_PREVIEW.guideRaw/1000};return true;
    }
    const range=getHero(this.heroId).skills[index].range*strength;
    this.skillPreview = { index, target: { x: this.player.pos.x + aim.x * range, y: this.player.pos.y + aim.y * range } };
    return true;
  }

  private structureProtected(target: Unit) {
    if (target.kind === 'tower') return this.units.some((tower) => tower.kind === 'tower' && tower.team === target.team && tower.lane === target.lane && !tower.dead && tower.towerOrder > target.towerOrder);
    if (target.kind === 'base') return !LANE_NAMES.some((lane) => !this.units.some((tower) => tower.kind === 'tower' && tower.team === target.team && tower.lane === lane && !tower.dead));
    return false;
  }

  canUpgradeSkill(index: number) {
    if (![0, 1, 2].includes(index) || this.player.skillPoints < 1) return false;
    const rank = this.player.skillRanks[index];
    return index === 2 ? rank < 3 && this.player.level >= [4, 8, 12][rank] : rank < 6 && this.player.level >= rank * 2;
  }

  upgradeSkill(index: number) {
    if (this.paused || this.result || !this.canUpgradeSkill(index)) return false;
    this.player.skillRanks[index]++; this.player.skillPoints--;
    this.refreshHeroCooldownCaches(this.player);
    return true;
  }

  private equipmentOwner(unitId=this.player.id){
    return unitId===this.player.id?this.player:this.units.find(unit=>unit.id===unitId&&unit.kind==='hero'&&unit.heroId!==undefined);
  }

  getEquipmentQuote(id: string,unitId?:number) {
    const unit=this.equipmentOwner(unitId);
    if(!unit)return{price:0,canBuy:false,reason:'Unknown hero',consumedIndices:[] as number[]};
    const recipe = quoteEquipmentRecipe(id, unit.inventory);
    if (!recipe) return { price: 0, canBuy: false, reason: 'Unknown equipment', consumedIndices: [] as number[] };
    const { item, price, consumedIndices } = recipe;
    const remaining = unit.inventory.filter((_, index) => !consumedIndices.includes(index));
    const count = remaining.filter(owned => getEquipment(owned)?.slot === item.slot).length;
    const maxOwn = item.native.raw.wMaxOwnCount;
    const reason = this.result ? 'Match complete' : item.native.raw.bForbidInShop ? 'Unavailable' : maxOwn > 0 && remaining.filter(owned => owned === id).length >= maxOwn ? 'Equipment limit' :
      count >= (item.slot === 'horizon' ? 1 : 6) ? 'Inventory full' : unit.gold < price ? 'Not enough gold' : '';
    return { price, canBuy: !reason, reason, consumedIndices, salePrice: item.salePrice, canSell: !this.result };
  }

  private changeEquipmentBasis(id: string, sign: 1 | -1,unit=this.player) {
    const item = getEquipment(id); if (!item) return { health: 0, mana: 0 };
    if(id==='11210'||id==='12211')this.equipmentHealingSources.set(unit,(this.equipmentHealingSources.get(unit)??0)+sign);
    if(Number(id)===BROWSER_PERCENT_PIERCE_PROFILE.itemId){
      const previous=this.equipmentMagicalPierce.get(unit),count=(previous?.count??0)+sign;
      this.publishEquipmentMagicPenetration(unit,count);
    }
    const health = sign * item.health, mana = unit.maxMana > 0 ? sign * item.mana : 0;
    unit.attack += sign * item.attack; unit.armor += sign * item.armor; unit.magicArmor += sign * item.magicArmor;
    const savant=this.equipmentSavantWrath.get(unit);
    if(savant){
      if(item.native.raw.dwMagicAttack!==0){savant.extra54=(savant.extra54+nativeOrdinaryEquipmentStatDelta(item.native.raw.dwMagicAttack,sign))|0;this.publishSavantPower(unit,savant);}
    }else unit.power+=sign*item.power;
    unit.itemMoveSpeedBasisRaw = (unit.itemMoveSpeedBasisRaw + sign * item.moveSpeedBasisRaw) | 0;
    unit.itemAttackSpeedRaw=(unit.itemAttackSpeedRaw+sign*item.native.raw.dwAttackSpeed)|0;
    if(item.native.raw.dwCriticalHit!==0){
      this.equipmentCriticalExtra54.set(unit,((this.equipmentCriticalExtra54.get(unit)??0)+nativeOrdinaryEquipmentCriticalDelta(item.native.raw.dwCriticalHit,sign))|0);
      // Ordinary source Property6 notification updates101's cached conversion.
      this.equipmentEternityBlade.get(unit)?.sourceRateChanged(this.ordinaryCriticalRate(unit));
    }
    if(item.native.raw.dwHealthSteal!==0)this.equipmentLifestealExtra54.set(unit,
      ((this.equipmentLifestealExtra54.get(unit)??0)+nativeOrdinaryEquipmentStatDelta(item.native.raw.dwHealthSteal,sign))|0);
    if(item.native.raw.dwMgcHemophagia!==0)this.equipmentMagicalLifestealExtra54.set(unit,
      ((this.equipmentMagicalLifestealExtra54.get(unit)??0)+nativeOrdinaryEquipmentStatDelta(item.native.raw.dwMgcHemophagia,sign))|0);
    const cooldownDelta=sign*item.native.raw.dwCDReduce;
    if(cooldownDelta!==0)this.changeEquipmentCooldownProperty(unit,cooldownDelta);
    unit.maxHp += health; unit.maxMana += mana;
    return { health, mana };
  }

  private applyEquipmentPools(health: number, mana: number,unit=this.player) {
    if (health !== 0) unit.hp = unit.dead ? 0 : rescaleNativePool(unit.hp, unit.maxHp - health, unit.maxHp);
    if (mana !== 0) unit.mana = rescaleNativePool(unit.mana, unit.maxMana - mana, unit.maxMana);
  }

  private assertInventoryInstanceHistory(unit=this.player) {
    if (unit.inventory.length !== unit.inventoryInstances.length || unit.inventoryInstances.some((entry, index) => entry.itemId !== unit.inventory[index]))
      throw new Error('Equipment inventory changed without explicit item-instance events');
  }

  private reconcileBootMovementEffects(unit=this.player) {
    const result = reconcileNativeBootMovement(unit.bootMovementEffects);
    unit.bootMovementEffects = result.entries;
    unit.bootFlatMovementRaw = result.flatMovementRaw;
  }

  private addBootMovementEffect(id: string, key: string,unit=this.player) {
    const definition = nativeBootMovementDefinition(Number(id));
    if (!definition) return;
    // Browser history starts empty and counts only these recognized boot effects.
    // This is not the native global counter of all effect groups. Other buff
    // invalidation/override/respawn lifecycles are not inferred from inventory.
    const sequence = unit.nextBootEffectSequence;
    unit.nextBootEffectSequence = nativeNextBootEffectSequence(sequence);
    unit.bootMovementEffects.push({ key, itemId: definition.id, sequence, active: false, pendingRemoval: false });
    this.reconcileBootMovementEffects(unit);
    if(Number(id)===BROWSER_FORTITUDE_BOOTS_PROFILE.itemId){
      let effect=this.equipmentFortitudeBoots.get(unit);
      if(!effect){effect=new BrowserFortitudeBoots(true);this.equipmentFortitudeBoots.set(unit,effect);}
      effect.add(key,sequence,unit.level,this.equipmentStartupDelta());
    }
    if(Number(id)===BROWSER_RESISTANCE_BOOTS_PROFILE.itemId){
      let effect=this.equipmentResistanceBoots.get(unit);
      if(!effect){effect=new BrowserResistanceBoots(true);this.equipmentResistanceBoots.set(unit,effect);}
      effect.add(key,sequence);
    }
    if(Number(id)===BROWSER_ARCANE_BOOTS_PROFILE.itemId){
      let arcane=this.equipmentArcaneBoots.get(unit);
      // Browser ordinary passive admission: actual item-instance events, cleared
      // static flags and nonmutating observers. Full native count gating remains separate.
      if(!arcane){arcane=new BrowserArcaneBoots(true,phase=>this.restoreArcaneBootsMana(unit,phase));this.equipmentArcaneBoots.set(unit,arcane);}
      arcane.add(key,sequence,unit.level,this.equipmentStartupDelta());this.publishEquipmentMagicPenetration(unit);
    }
  }

  private removeBootMovementEffect(key: string,unit=this.player) {
    if (!unit.bootMovementEffects.some(entry => entry.key === key)) return;
    this.equipmentFortitudeBoots.get(unit)?.remove(key,this.equipmentStartupDelta());
    this.equipmentResistanceBoots.get(unit)?.remove(key);
    const arcane=this.equipmentArcaneBoots.get(unit);
    if(arcane){arcane.remove(key,unit.level,this.equipmentStartupDelta());if(arcane.empty())this.equipmentArcaneBoots.delete(unit);this.publishEquipmentMagicPenetration(unit);}
    unit.bootMovementEffects = unit.bootMovementEffects.map(entry => entry.key === key ? { ...entry, pendingRemoval: true } : entry);
    this.reconcileBootMovementEffects(unit);
  }

  buyItem(id: string,unitId?:number) {
    const unit=this.equipmentOwner(unitId);if(!unit)return false;
    const quote = this.getEquipmentQuote(id,unit.id), item = getEquipment(id);
    if (!item || !quote.canBuy) return false;
    this.assertInventoryInstanceHistory(unit);
    this.prepareEquipmentCooldownTransaction(unit);
    if(Number(id)===BROWSER_SAVANT_WRATH_PROFILE.itemId)this.prepareSavantOwner(unit);
    const consumed = new Set(quote.consumedIndices);
    // Normal native purchase removes each reserved ingredient (including its
    // synchronous pool rounding) before adding the resulting item.
    for (const index of quote.consumedIndices) {
      const delta = this.changeEquipmentBasis(unit.inventory[index], -1,unit);
      this.applyEquipmentPools(delta.health, delta.mana,unit);
      this.equipmentDoomsday.get(unit)?.remove(unit.inventoryInstances[index].key,this.equipmentStartupDelta());
      this.equipmentSparkforged.get(unit)?.removeItem(unit.inventoryInstances[index].key,this.equipmentStartupDelta());
      this.equipmentSavantWrath.get(unit)?.model.remove(unit.inventoryInstances[index].key);
      this.equipmentEternityBlade.get(unit)?.remove(unit.inventoryInstances[index].key);
      this.removeBootMovementEffect(unit.inventoryInstances[index].key,unit);
    }
    unit.inventoryInstances = unit.inventoryInstances.filter((_, index) => !consumed.has(index));
    unit.inventory = unit.inventory.filter((_, index) => !consumed.has(index));
    unit.gold -= quote.price; unit.inventory.push(id);
    const instanceKey = `equipment-${this.nextInventoryInstanceKey++}`;
    unit.inventoryInstances.push({ key: instanceKey, itemId: id });
    const added = this.changeEquipmentBasis(id, 1,unit); this.applyEquipmentPools(added.health, added.mana,unit);
    if(Number(id)===BROWSER_DOOMSDAY_PROFILE.itemId){
      let effect=this.equipmentDoomsday.get(unit);
      if(!effect){effect=new BrowserDoomsday(true);this.equipmentDoomsday.set(unit,effect);}
      if(!this.doomsdayStats.has(unit))this.doomsdayStats.set(unit,{requested:0,delivered:0,filtered:0,discarded:0,hpDamage:0,latest:null});
      effect.add(instanceKey,this.equipmentStartupDelta());
    }
    if(Number(id)===BROWSER_SPARKFORGED_PROFILE.itemId){
      let effect=this.equipmentSparkforged.get(unit);
      if(!effect){effect=new BrowserSparkforgedChain(this.jungleLifeId(unit));this.equipmentSparkforged.set(unit,effect);}
      if(!this.sparkforgedStats.has(unit))this.sparkforgedStats.set(unit,{requested:0,delivered:0,filtered:0,discarded:0,hpDamage:0,latest:null});
      if(!this.sparkforgedChainStats.has(unit))this.sparkforgedChainStats.set(unit,{requested:0,delivered:0,discarded:0,hpDamage:0,flightsStarted:0,flightsEnded:0,discardedFlights:0,latest:null});
      effect.addItem(instanceKey,this.equipmentStartupDelta());
    }
    if(Number(id)===BROWSER_SAVANT_WRATH_PROFILE.itemId)this.equipmentSavantWrath.get(unit)!.model.add(instanceKey);
    if(Number(id)===BROWSER_ETERNITY_BLADE_PROFILE.itemId){
      let effect=this.equipmentEternityBlade.get(unit);
      if(!effect){effect=new BrowserEternityBlade(true);this.equipmentEternityBlade.set(unit,effect);effect.sourceRateChanged(this.ordinaryCriticalRate(unit));}
      effect.add(instanceKey);
    }
    this.addBootMovementEffect(id, instanceKey,unit);
    if (unit.player || !this.watch) this.announcement = { text: item.name.toUpperCase(), subtext: item.description, life: 1.7 };
    return true;
  }

  sellItem(index: number,unitId?:number) {
    const unit=this.equipmentOwner(unitId);if(!unit)return false;
    if (this.result || !Number.isInteger(index)) return false;
    const id = unit.inventory[index], item = getEquipment(id); if (!item) return false;
    this.assertInventoryInstanceHistory(unit);
    this.prepareEquipmentCooldownTransaction(unit);
    const delta = this.changeEquipmentBasis(id, -1,unit); this.applyEquipmentPools(delta.health, delta.mana,unit);
    this.equipmentDoomsday.get(unit)?.remove(unit.inventoryInstances[index].key,this.equipmentStartupDelta());
    this.equipmentSparkforged.get(unit)?.removeItem(unit.inventoryInstances[index].key,this.equipmentStartupDelta());
    this.equipmentSavantWrath.get(unit)?.model.remove(unit.inventoryInstances[index].key);
    this.equipmentEternityBlade.get(unit)?.remove(unit.inventoryInstances[index].key);
    this.removeBootMovementEffect(unit.inventoryInstances[index].key,unit);
    unit.inventory.splice(index, 1); unit.inventoryInstances.splice(index, 1); unit.gold += item.salePrice;
    return true;
  }

  private prepareEquipmentCooldownTransaction(unit:Unit){
    this.equipmentCooldownExtra54.set(unit,unit.inventory.reduce((sum,id)=>(sum+(getEquipment(id)?.native.raw.dwCDReduce??0))|0,0));
    this.equipmentCooldownDiagnostics.latest=[];
  }

  private changeEquipmentCooldownProperty(unit:Unit,delta:number){
    const previous=this.equipmentCooldownExtra54.get(unit)??unit.inventory.reduce((sum,id)=>(sum+(getEquipment(id)?.native.raw.dwCDReduce??0))|0,0);
    const extra54=(previous+delta)|0;this.equipmentCooldownExtra54.set(unit,extra54);
    const value=nativeOrdinaryEquipmentCdrPropertyPrepared({extra54,upper6c:BROWSER_SKILL_CDR_PROFILE.upper6c,lower70:BROWSER_SKILL_CDR_PROFILE.lower70,
      upperExtra74:BROWSER_SKILL_CDR_PROFILE.upperExtra74},{actualProperty19NoCallbackOrOverrides:true,otherAccumulatorsNeutral:true,
      selectedPolicyBoundsResolved:true,conversionKeyMissResolved:true});
    unit.haste=value/10000;
    const slots=this.refreshHeroCooldownCaches(unit);
    this.equipmentCooldownDiagnostics.writes++;
    this.equipmentCooldownDiagnostics.latest.push({extra54,total:value,cachesMs:slots?[0,1,2].map(i=>slots.state(i as 0|1|2).cachedCalculatedMs):[]});
  }

  private heroCooldownManager(unit:Unit){
    if(!unit.heroId)return;
    let slots=this.heroCooldowns.get(unit);
    if(!slots){
      const ids=getHero(unit.heroId).skills.map(s=>s.nativeSkillId!) as [number,number,number];
      slots=new BrowserHeroCooldowns(ids,ids.map((id,i)=>this.configuredSkillCooldownMs(unit,id,i+1)) as [number,number,number]);
      this.heroCooldowns.set(unit,slots);this.heroCooldownViews.set(unit,{seconds:[0,0,0],published:null});
    }
    // The legacy seconds array is a presentation mirror. An external edit is
    // an explicit browser fixture/restoration request, preserving total/cache
    // and pending ownership. Normal Game transitions use the native state.
    const mirror=this.heroCooldownViews.get(unit)!.seconds;
    let restored=false;
    for(const i of [0,1,2] as const)if(unit.cooldowns[i]!==mirror[i]){
      const value=unit.cooldowns[i];if(!Number.isFinite(value)||value<0)throw new RangeError('Prepared nonnegative cooldown seconds required');
      const before=slots.state(i),remainingMs=Math.trunc(value*1000);
      slots.installPreparedState(i,{...before,remainingMs,ready:remainingMs===0},true);
      restored=true;
    }
    this.publishHeroCooldownView(unit,slots,restored);return slots;
  }

  private publishHeroCooldownView(unit:Unit,slots:BrowserHeroCooldowns,restored=false){
    const q=slots.remainingMs(0)/1000,e=slots.remainingMs(1)/1000,r=slots.remainingMs(2)/1000;
    const view=this.heroCooldownViews.get(unit)!;
    // Preserve detached public arrays when values change or a fixture edits
    // them. Reuse only the private comparison tuple and unchanged views.
    if(restored||view.published!==unit.cooldowns||unit.cooldowns[0]!==q||unit.cooldowns[1]!==e||unit.cooldowns[2]!==r)unit.cooldowns=[q,e,r];
    view.published=unit.cooldowns;
    view.seconds[0]=q;view.seconds[1]=e;view.seconds[2]=r;
  }

  private refreshHeroCooldownCaches(unit:Unit){
    const slots=this.heroCooldownManager(unit);if(!slots||!unit.heroId)return;
    for(const i of [0,1,2] as const)slots.refreshCalculatedCache(i,this.configuredSkillCooldownMs(unit,getHero(unit.heroId).skills[i].nativeSkillId!,i+1));
    return slots;
  }

  private heroCooldownReady(unit:Unit,index:number){
    if(index!==0&&index!==1&&index!==2)return false;
    return this.heroCooldownManager(unit)?.canCast(index)??unit.cooldowns[index]<=0;
  }

  private startHeroCooldown(unit:Unit,index:0|1|2,request={ratio:0,elapsed:0,override:0}){
    const slots=this.refreshHeroCooldownCaches(unit);if(!slots)return;
    slots.startFromSourceRequest(index,request);this.publishHeroCooldownView(unit,slots);
  }

  private advanceHeroCooldownActions(deltaMs:number){
    for(const unit of this.units){const slots=this.refreshHeroCooldownCaches(unit);if(!slots)continue;
      slots.advanceActions(deltaMs,life=>!unit.dead&&life===this.jungleLifeId(unit));this.publishHeroCooldownView(unit,slots);
    }
  }

  private advanceHeroCooldownActor(unit:Unit,deltaMs:number){
    const slots=this.heroCooldownManager(unit);if(!slots)return;
    // Existing Game supplies the admitted integer Actor delta. No supported
    // effect currently installs CD pause bits or an independent CD rate.
    const clock={flag10:0,flag11:0,rateCount:0,rateValue:10000};
    slots.advanceActors(deltaMs,[clock,clock,clock]);this.publishHeroCooldownView(unit,slots);
  }

  private angelaRLifecycle(unit:Unit){
    let lifecycle=this.angelaR.get(unit);
    if(!lifecycle){lifecycle=new BrowserAngelaRCooldownLifecycle({unchanged14230U1AndUnitActionRate:true,validActor0Slot3AndCurrentBase14230:true,
      ordinaryNoLoopDependencyOrReentrantActionCallbacks:true,successfulConfigLookupsAndNonmutatingNotifications:true});this.angelaR.set(unit,lifecycle);}
    return lifecycle;
  }

  private angelaRMovementBlocked(unit:Unit){
    const root=this.angelaR.get(unit)?.inspect().root;
    return !!root&&!root.stopped&&(!root.entered||root.currentMs<=Math.round(nativeSkillMovementSeconds(ANGELA_R.skillId)*1000));
  }

  private angelaRInputOwned(unit:Unit){return unit.heroId==='angela'&&unit.channel>0&&this.angelaRMovementBlocked(unit);}

  private angelaRHost(unit:Unit,lifecycle:BrowserAngelaRCooldownLifecycle):BrowserAngelaRCooldownHost{
    return{
      startCooldown:request=>{
        if(lifecycle.inspect().root?.ownerLifeId!==this.jungleLifeId(unit)){this.angelaRDiagnostics.staleCooldownRequests++;return;}
        this.startHeroCooldown(unit,2,request);
      },
      cooldownReady:()=>this.heroCooldownManager(unit)!.state(2).ready,
      onEvent:event=>{if(event.kind==='root-stopped'){
        this.angelaRDiagnostics.rootStops++;
        const binding=this.angelaRBindings.get(unit);
        if(binding?.lifecycle===lifecycle){
          binding.area.nativeBeam!.query.stop();binding.area.duration=0;
          this.areas=this.areas.filter(area=>area!==binding.area);
          if(binding.current&&binding.ownerLifeId===this.jungleLifeId(unit)){
            unit.channel=0;
            if(!unit.dead&&!this.isStunned(unit)&&unit.animationName.startsWith('Spell3')){unit.animationName='Idle';unit.animationSequence++;}
          }
          this.angelaRBindings.delete(unit);
        }
      }},
    };
  }

  private clearAngelaRSelfEffect(unit:Unit){
    if(!this.angelaRSelfEffects.has(unit))return;
    this.angelaRSelfEffects.delete(unit);unit.shield=0;this.angelaRDiagnostics.selfEffectLeaves++;
  }

  private flushTargetActionStops(phase:'pre'|'post',deltaMs=0){
    for(const [unit,effect] of this.equipmentDoomsday){effect.flushStops();if(effect.empty())this.equipmentDoomsday.delete(unit);}
    for(const [unit,effect] of this.equipmentSparkforged){effect.flushStops();if(effect.empty())this.equipmentSparkforged.delete(unit);}
    for(const [unit,state] of this.equipmentSavantWrath){
      if(state.model.flushStops())this.publishSavantPower(unit,state);
      if(state.model.empty())this.equipmentSavantWrath.delete(unit);
    }
    for(const [unit,effect] of this.equipmentEternityBlade){effect.flushStops();if(effect.empty())this.equipmentEternityBlade.delete(unit);}
    for(const [unit,effect] of this.equipmentFortitudeBoots){effect.flushStops();if(effect.empty())this.equipmentFortitudeBoots.delete(unit);}
    for(const [unit,effect] of this.equipmentResistanceBoots){effect.flushStops();if(effect.empty())this.equipmentResistanceBoots.delete(unit);}
    this.flushAngelaCastStops();
    this.flushArthurUltimateRootStops(deltaMs);
    if(this.houYiUltimate.rootStopsPending)this.houYiUltimate.flushRootStops(deltaMs,this.houYiUltimateHost(deltaMs));
    this.arthurBasicHurts.flushStops();
    for(const [unit,healing] of this.equipmentHealingTargets){
      // Browser target life-loss policy; native universal death ordering is
      // separate from the selected positive-entry/expiry/Leave behavior.
      if(unit.dead||healing.ownerLifeId!==this.jungleLifeId(unit))healing.requestOwnerLoss();
      healing.flushStops();if(healing.empty())this.equipmentHealingTargets.delete(unit);
    }
    for(const unit of this.units){
      const lifecycle=this.angelaR.get(unit);if(lifecycle?.stopQueued)lifecycle.flushStops(phase,this.angelaRHost(unit,lifecycle));
      const basicControls=this.arthurBasicControls.get(unit);
      if(basicControls){
        let retained=0;
        for(const control of basicControls){
          if(unit.dead||control.model.ownerLifeId!==this.jungleLifeId(unit)||
            !(control.combineId===166000?this.arthurBasicHurts:this.arthurChargedPrimary).actionActive(control.actionId))control.model.requestStop();
          if(!control.model.flushStops()){basicControls[retained++]=control;continue;}
          if(unit.animationSequence===control.animationToken&&unit.animationName==='Hit'){unit.animationName='';unit.animationSequence++;}
          this.arthurBasicDiagnostics.controlLeaves++;
        }
        basicControls.length=retained;if(!retained)this.arthurBasicControls.delete(unit);
      }
      const spinControl=this.arthurSpinControls.get(unit);
      if(spinControl){
        if(unit.dead||spinControl.model.ownerLifeId!==this.jungleLifeId(unit))spinControl.model.requestStop();
        if(spinControl.model.flushStops())this.leaveArthurSpinControl(unit,spinControl.animationToken);
      }
      const control=this.cinderControls.get(unit);
      if(control){
        const ownerLost=unit.dead||control.ownerLifeId!==this.jungleLifeId(unit);
        if(ownerLost)control.requestOwnerLoss();
        control.flushStops();
        if(ownerLost)this.cinderControls.delete(unit);
      }
      const slow=this.angelaS2Slows.get(unit);
      if(slow){
        const ownerLost=unit.dead||slow.model.ownerLifeId!==this.jungleLifeId(unit);
        if(ownerLost){slow.model.requestOwnerLoss();this.angelaSlowDiagnostics.ownerLoss++;}
        slow.model.flushStops(slow.host);
        if(ownerLost)this.angelaS2Slows.delete(unit);
      }
      const afterglow=this.afterglowSlows.get(unit);
      if(afterglow){
        const ownerLost=unit.dead||afterglow.model.ownerLifeId!==this.jungleLifeId(unit);
        if(ownerLost){afterglow.model.requestOwnerLoss();this.afterglowSlowDiagnostics.ownerLoss++;}
        afterglow.model.flushStops(afterglow.host);
        if(ownerLost)this.afterglowSlows.delete(unit);
      }
      const effect=this.angelaRSelfEffects.get(unit);if(!effect)continue;
      if(unit.dead||effect.ownerLifeId!==this.jungleLifeId(unit))effect.requestOwnerLoss();
      const reason=effect.drainStop();if(!reason)continue;
      if(reason==='shield-depleted')this.angelaRDiagnostics.selfEffectDepletions++;
      this.angelaRDiagnostics[phase==='pre'?'selfEffectPreDrains':'selfEffectPostDrains']++;this.clearAngelaRSelfEffect(unit);
    }
  }

  private angelaRBlocksCombine(unit:Unit,combineId?:number){
    const effect=this.angelaRSelfEffects.get(unit);
    const blocked=!!effect&&effect.ownerLifeId===this.jungleLifeId(unit)&&effect.blocksControl(combineId);
    if(blocked)this.angelaRDiagnostics.kind3Rejections++;return blocked;
  }

  private advanceAngelaRActions(deltaMs:number){
    for(const unit of this.units){
      const lifecycle=this.angelaR.get(unit);if(!lifecycle)continue;
      const host=this.angelaRHost(unit,lifecycle),root=lifecycle.inspect().root;
      const oldEffect=this.angelaRSelfEffects.get(unit);
      if(root&&!root.stopped&&(unit.dead||root.ownerLifeId!==this.jungleLifeId(unit))){
        // Explicit browser life-loss policy; native universal death ordering
        // and refunds are not implied by this selected root stop reason.
        lifecycle.requestPreparedActionStop(1,true,host);this.angelaRDiagnostics.ownerLossStops++;
      }
      // Self-hit track5 precedes ChangeSkill track14. A just-born child is not
      // in the manager's fixed snapshot: it receives one full-frame immediate
      // update, with no second ordinary visit in this Action pass.
      if(root&&!root.entered&&!root.stopped&&!root.stopQueued&&!unit.dead&&root.ownerLifeId===this.jungleLifeId(unit)&&deltaMs>0){
        const effect=new BrowserAngelaSelfEffect({ownerLifeId:this.jungleLifeId(unit),freshRootCurrentMs:deltaMs,fullFrameDeltaMs:deltaMs,
          rank:unit.skillRanks[2],effectiveAp:Math.trunc(unit.power)});
        this.angelaRSelfEffects.set(unit,effect);unit.shield=effect.inspect().remainingShield;this.angelaRDiagnostics.selfEffectEntries++;
      }
      if(oldEffect){
        if(unit.dead||oldEffect.ownerLifeId!==this.jungleLifeId(unit))oldEffect.requestOwnerLoss();
        else oldEffect.advanceAction(deltaMs,{rank:unit.skillRanks[2],effectiveAp:Math.trunc(unit.power)});
        unit.shield=oldEffect.inspect().remainingShield;
      }
      lifecycle.advanceActions(deltaMs,host);if(this.angelaRBindings.get(unit)?.current)unit.channel=this.angelaRMovementBlocked(unit)?1:0;
    }
  }

  private configuredSkillCooldownMs(unit:Unit,skillId:number,slotIndex:number){
    const preOwnerCooldownMs=nativeSkillRankCooldownMs(skillId,unit.skillRanks[slotIndex-1],false,
      {actualSourceSlotAndUnchangedConfigResolved:true,rawSlotA4False:true,levelGrowthSelectorZero:true,noFlatAdjustmentOrCooldownHooks:true});
    return nativeSkillOwnerCooldownPrepared({preOwnerCooldownMs,slotIndex,ownerHandleValid:true,property19Total:Math.round(unit.haste*10000),
      upper6c:BROWSER_SKILL_CDR_PROFILE.upper6c,upperExtra74:BROWSER_SKILL_CDR_PROFILE.upperExtra74,
      skillAdjustment30:BROWSER_SKILL_CDR_PROFILE.skillAdjustment30,owner170Byte436:BROWSER_SKILL_CDR_PROFILE.owner170Byte436},
      {currentSlotConfigAndRawRankResolved:true,noCooldownObserverHooks:true,actualProperty19AndBoundsResolved:true,
      actualOwnerHandleAndComponent436Resolved:true,ordinaryNonbasicSlot:true}).calculatedMs;
  }

  recall() {
    if (this.paused || this.result || this.player.dead) return false;
    if(this.recallChannel.active)this.recallChannel.cancel();else this.recallChannel.accept();
    return true;
  }

  flash() {
    return this.castFlash();
  }

  private flashDirection():NativeRawInt3{
    const aim=this.input.pointerWorld.x||this.input.pointerWorld.y?{x:this.input.pointerWorld.x-this.player.pos.x,y:this.input.pointerWorld.y-this.player.pos.y}:this.input.aim;
    const direction=this.movementRawDirection(this.player.pos,{x:aim.x*1000,y:aim.y*1000});return[direction.x,0,direction.z];
  }

  captureUtilityInput(kind:PlayerUtilityKind):PlayerUtilityInput|undefined{
    if(this.paused||this.result||this.player.dead)return;
    return kind==='flash'?{kind,direction:this.flashDirection()}:{kind};
  }

  private castFlash(direction?:readonly[number,number,number]){
    if (this.paused || this.result || this.player.dead || this.isStunned(this.player) || this.player.channel > 0 || this.houYiUltimate.inputBlocked(this.player.id)) return false;
    if(!this.prepareAngelaVoluntaryInput(this.player,6)||!this.flashAction.canCast)return false;
    const accepted=this.flashAction.accept(this.jungleLifeId(this.player),direction?[...direction]:this.flashDirection());
    if(accepted){this.recallChannel.cancel();this.flashPositionCache=null;}
    return accepted;
  }

  private flashRawPosition():NativeRawInt3{
    const cached=this.flashPositionCache,elevation=this.player.nativeElevation??0;
    if(cached&&cached.proxy.x===this.player.pos.x&&cached.proxy.y===this.player.pos.y&&cached.elevation===elevation)return[...cached.raw];
    const raw=this.movementRawPosition(this.player.pos);return[raw.x,Math.round(elevation*1000),raw.z];
  }

  private flashPositionRequest(raw:NativeRawInt3){
    const display=nativeDisplayLocalPoint({x:raw[0],y:raw[1],z:raw[2]});
    this.player.pos=sourceToSimulation(display);this.player.nativeElevation=display.y;this.playerNavigation.reset();
    this.flashPositionCache={raw:[...raw],proxy:{...this.player.pos},elevation:display.y};this.flashDiagnostics.positionRequests++;
  }

  private flashHost():BrowserFlashHost<BrowserFlashMove>{
    const unsupported=(reason:string)=>{this.flashDiagnostics.unsupported++;this.flashDiagnostics.lastUnsupported=reason;};
    return{
      isLiveOwner:life=>!this.player.dead&&this.jungleLifeId(this.player)===life,
      enterMove:(_life,direction)=>{
        const forward=this.movementRawDirection(this.player.pos,{x:Math.cos(this.player.heading)*1000,y:Math.sin(this.player.heading)*1000});
        const entered=browserFlashEnterFrozenMove({current:this.flashRawPosition(),direction,physicalForward:[forward.x,0,forward.z],
          physicalB0:BROWSER_FLASH_PROFILE.physicalB0,physicalB4:BROWSER_FLASH_PROFILE.physicalB4,ownerE0:0});
        if(entered.status==='unsupported'){unsupported(entered.reason);return null;}
        return entered.status==='resolved'?entered.move:null;
      },
      updateMove:(_life,move)=>{
        const step=browserFlashUpdateFrozenMove(move,this.flashRawPosition());
        if(step.status==='unsupported'){unsupported(step.reason);return;}
        if(step.position){this.flashPositionRequest(step.position);for(let i=0;i<16;i++)this.spawnParticle(this.player.pos,'#fff1bd',170);}
      },
      leaveMove:(_life,move)=>{
        const step=browserFlashLeaveFrozenMove(move,this.flashRawPosition());
        if(step.status==='unsupported'){unsupported(step.reason);return;}
        for(const request of step.requests)this.flashPositionRequest(request);
      },
    };
  }

  recover() {
    if (this.paused || this.result || this.player.dead) return false;
    return this.recovery.accept(this.jungleLifeId(this.player));
  }

  private recoveryHost():BrowserRecoveryHost{
    const current=(lifeId:string)=>this.jungleLifeId(this.player)===lifeId&&!this.player.dead?this.player:null;
    return{
      getOwner:lifeId=>{const p=current(lifeId);if(!p||!p.heroId)return null;
        return{maximumHp:Math.trunc(p.maxHp),currentMana:Math.trunc(p.mana),maximumMana:Math.trunc(p.maxMana),
          resourceKind:BROWSER_MANA_REGENERATION_PROFILE.rows[getHero(p.heroId).officialId as 142|166|169].energyType};},
      // Prepared ordinary receivers: selected Property35 healing service,
      // neutral other heal/energy modifiers and no setter-hook mutation.
      // These caps do not claim the complete native output pipeline.
      heal:(lifeId,request)=>{const p=current(lifeId);if(!p)return;
        const hp=Math.min(Math.trunc(p.maxHp),Math.max(0,(Math.trunc(p.hp)+this.ordinaryHealingAmount(p,request.amount))|0));
        this.recoveryDiagnostics.appliedHealth+=Math.max(0,hp-p.hp);this.recoveryDiagnostics.healthBridgeLoss+=Math.max(0,p.hp-hp);p.hp=hp;},
      restoreMana:(lifeId,request)=>{const p=current(lifeId);if(!p)return;
        const mana=Math.min(Math.trunc(p.maxMana),Math.max(0,request.desiredMana));
        this.recoveryDiagnostics.appliedMana+=Math.max(0,mana-p.mana);this.recoveryDiagnostics.manaBridgeLoss+=Math.max(0,p.mana-mana);p.mana=mana;},
    };
  }

  private isEnemyOf(unit: Unit, other: Unit) {
    return !other.dead && other.id !== unit.id && other.team !== unit.team && (unit.team === 'neutral' || other.team === 'neutral' || other.kind !== 'monster');
  }

  private enemiesOf(unit: Unit) {
    return this.units.filter(other => this.isEnemyOf(unit, other));
  }

  private nearestEnemy(unit: Unit, range: number, predicate: (target: Unit) => boolean = () => true) {
    let nearest: Unit | undefined;
    let best = range;
    for (const target of this.units) {
      if (this.watch && unit.team!=='neutral' && !this.watch.spotted(unit.team,target.id)) continue;
      if (!this.isEnemyOf(unit, target) || !predicate(target) || this.structureProtected(target)) continue;
      const gap = distance(unit.pos, target.pos) - target.radius;
      if (gap < best) { best = gap; nearest = target; }
    }
    return nearest;
  }

  private basicSearchRangeRaw(unit:Unit):number|undefined{
    // Prepared selected slot/config: no range-extension map.
    // Search reach is distinct from request-start, movement and hit admission.
    if(this.chargedBasicSelected(unit))return NATIVE_ARTHUR_CHARGE_SEARCH_CONFIG.configuredSearchRangeRaw;
    if(unit.heroId){const selected=this.selectedBasicSkill(unit);return selected===16903?NATIVE_HOU_YI_S1_ACTION.skillFields.iMaxAttackDistance:NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG[selected]?.configuredSearchRangeRaw;}
    const structure=this.structureSourceConfig(unit);if(structure)return nativeStructureSourceCatalog[structure].rawMaxAttackDistance;
    const minionSkill=unit.kind==='minion'?configuredMinionAttack(unit.nativeUnitKey):undefined;
    if(minionSkill!==undefined){
      const selected=this.minionReplacements.get(unit)?.skillId??minionSkill;
      return minionAttackProfile(selected).skillFields.iMaxAttackDistance;
    }
    return unit.nativeUnitKey?(NATIVE_BASIC_ATTACK_METRIC_INPUTS.minions as Record<string,{configuredSearchRangeRaw:number}>)[unit.nativeUnitKey]?.configuredSearchRangeRaw:undefined;
  }

  private basicSearchContains(unit:Unit,target:Unit){
    const range=this.basicSearchRangeRaw(unit);
    if(range===undefined)return distance(unit.pos,target.pos)<=unit.range+target.radius;
    const a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(target.pos);
    return nativeAttackSearchReachRaw({originRaw:[a.x,a.y,a.z],candidateRaw:[b.x,b.y,b.z],effectiveSlotRangeRaw:range,commonNativeFrame:true});
  }

  private nearestBasicEnemy(unit:Unit,predicate:(target:Unit)=>boolean=()=>true){
    const range=this.basicSearchRangeRaw(unit);
    if(range===undefined)return this.nearestEnemy(unit,unit.range+(unit.charge>0?200:45),predicate);
    const origin=this.movementRawPosition(unit.pos);let nearest:Unit|undefined,best=Infinity;
    for(const target of this.units){
      if (this.watch && unit.team!=='neutral' && !this.watch.spotted(unit.team,target.id)) continue;
      if(!this.isEnemyOf(unit,target)||!predicate(target)||this.structureProtected(target))continue;
      const candidate=this.movementRawPosition(target.pos);
      if(!nativeAttackSearchReachRaw({originRaw:[origin.x,origin.y,origin.z],candidateRaw:[candidate.x,candidate.y,candidate.z],effectiveSlotRangeRaw:range,commonNativeFrame:true}))continue;
      // Browser ranking policy: nearest raw center, stable unit order on ties.
      // Native priority/visibility/type filters and broadphase order are separate.
      const squared=(candidate.x-origin.x)**2+(candidate.z-origin.z)**2;
      if(squared<best){best=squared;nearest=target;}
    }
    return nearest;
  }

  private normalMinionCandidate(unit:Unit,target:Unit,abandonId=0,currentLine=true){
    if(target.id===abandonId||!this.isEnemyOf(unit,target)||target.team==='neutral'||this.structureProtected(target))return false;
    if(currentLine&&unit.nativeAttackRouteId&&(target.kind==='tower'||target.kind==='base')&&target.nativeConfigId!==undefined){
      const route=NATIVE_MINION_STRUCTURE_ATTACK_ROUTES[target.nativeConfigId];
      if(route!==undefined&&route!==0&&route!==unit.nativeAttackRouteId)return false;
    }
    return true;
  }

  private nearestNormalMinionEnemy(unit:Unit,sightRaw:number,abandonId=0,currentLine=true){
    const origin=this.movementRawPosition(unit.pos);let best=sightRaw*sightRaw,nearest:Unit|undefined;
    for(const target of this.units){
      if(!this.normalMinionCandidate(unit,target,abandonId,currentLine))continue;
      const candidate=this.movementRawPosition(target.pos),dx=candidate.x-origin.x,dz=candidate.z-origin.z;
      // Bounded battlefield integers keep these squared distances exact in
      // Number. Native nearest selection is strict: radius and ties excluded.
      const squared=dx*dx+dz*dz;
      if(squared<best){best=squared;nearest=target;}
    }
    return nearest;
  }

  private replacementNormalMinionTarget(unit:Unit,id:number,sightRaw:number){
    const current=this.units.find(target=>target.id===id);
    if(!current||current.kind==='minion'||current.kind==='monster')return id;
    const origin=this.movementRawPosition(unit.pos),radiusSquared=sightRaw*sightRaw;
    let bestPriority=3,bestSquared=radiusSquared,winner=id;
    for(const target of this.units){
      if(!this.normalMinionCandidate(unit,target))continue;
      const p=this.movementRawPosition(target.pos),dx=p.x-origin.x,dz=p.z-origin.z,squared=dx*dx+dz*dz;
      if(squared>=radiusSquared)continue;
      const priority=target.kind==='minion'?0:target.kind==='tower'||target.kind==='base'?1:2;
      if(priority<bestPriority||priority===bestPriority&&squared<bestSquared){bestPriority=priority;bestSquared=squared;winner=target.id;}
    }
    return winner;
  }

  private dealDamage(source: Unit, target: Unit, amount: number, skillHit = false, damageType: NativeSkillDamageType = NATIVE_DAMAGE_TYPE.physical, angelaSkillId?: number,fullFrameDeltaMs=0,originatingSlot:0|1|2|3=skillHit?1:0) {
    if (target.dead || source.team === target.team || this.structureProtected(target)) return;
    if (skillHit && source.heroId==='angela' && NATIVE_ANGELA_SKILL_HURT_PROFILE.excludeNormalOrgans && (target.kind==='tower'||target.kind==='base')) return;
    if(skillHit && source.heroId==='angela' && (angelaSkillId===14220||angelaSkillId===14230)){
      // Practice supplies ordinary learned slot and overlay1. Source context
      // overrides and native successful-hit timing remain outside this adapter.
      const rank=source.skillRanks[angelaSkillId===14220?1:2];
      const baseline=nativeAngelaS23Baseline(angelaSkillId,rank,Math.trunc(source.power),1);
      const armor=this.magicalArmorStage(target,baseline,this.captureMagicPenetration(source));
      this.applyDamageAmount(source,target,nativeAngelaS23PostArmorStage(angelaSkillId,armor.damage),angelaSkillId===14220?2:3,this.captureOrdinaryLifesteal(source,1),angelaSkillId===14220?142200:142300,1);
      this.applyAngelaSkillMark(source,target,angelaSkillId,fullFrameDeltaMs);
      return;
    }
    // The recovered armor factor uses basis10000 and coefficient600. This
    // generic practice path retains float damage; selected Angela S1 uses the
    // separate integer stages below. Later native hooks remain unimplemented.
    const defense = damageType === NATIVE_DAMAGE_TYPE.magical ? target.magicArmor : target.armor;
    const penetration=damageType===NATIVE_DAMAGE_TYPE.magical?this.captureMagicPenetration(source):undefined;
    const reduction = nativeArmorReductionBasis({ defense: Math.trunc(defense), targetLevel: target.level,
      flatPenetration: penetration?.flat??0, percentPenetrationBasisPoints: penetration?.percent??0, damageType });
    this.applyDamageAmount(source, target, amount * (10000 - reduction) / 10000,originatingSlot,undefined,0,damageType);
  }

  /** Ordinary practice adapter: selected hurt, then ADDMARK/TRIGGERMARK with
   * immediate child dispatch. Source roles/count math are bound; native global
   * scheduling, death reentrancy and overridden contexts remain unmatched. */
  private applyAngelaSkillMark(source: Unit, target: Unit, skillId: number,fullFrameDeltaMs=0) {
    if(target.dead || source.team===target.team || target.kind==='tower' || target.kind==='base') return;
    // Practice does not model buff225416 or actor/context substitutions. S2
    // uses the proved absent-buff branch, not a universal present-buff rule.
    requireNativeAngelaMarkProducer(skillId,0);
    const mark=addNativeAngelaMark(target.burns[source.id]);target.burns[source.id]=mark;
    const amount=nativeAngelaPassiveBaseline(Math.trunc(source.power),mark.count);
    const armor=this.magicalArmorStage(target,amount,this.captureMagicPenetration(source));
    this.applyDamageAmount(source,target,nativeAngelaPassivePostArmorStage(armor.damage),0,this.captureOrdinaryLifesteal(source,1),142900,1);
    // Selected successful P1E2 caster-self route, after the existing immediate
    // damage child. Fresh clear-context142901 owns its layers and Action time.
    let movement=this.angelaMovement.get(source);
    if(!movement||movement.ownerLifeId!==this.jungleLifeId(source)){
      movement?.stop();movement=new BrowserAngelaMovement(this.jungleLifeId(source));this.angelaMovement.set(source,movement);
    }
    movement.apply(fullFrameDeltaMs);
  }

  private dealAngelaS1Damage(source: Unit, target: Unit,fullFrameDeltaMs=0) {
    if (target.dead || source.team===target.team || target.kind==='tower' || target.kind==='base') return;
    const admitted=admitNativeAngelaRepeatContext(this.angelaRepeats,String(target.id),PRACTICE_ANGELA_REPEAT);
    const consumed=consumeNativeAngelaRepeatBasis(admitted.state,admitted.contextId,PRACTICE_ANGELA_REPEAT);
    this.angelaRepeats=consumed.state;
    const amount=nativeAngelaS1Baseline(source.skillRanks[0],Math.trunc(source.power));
    const armor=this.magicalArmorStage(target,amount,this.captureMagicPenetration(source));
    const active=nativeAngelaS1RepeatStage(armor.damage,consumed.basis);
    this.applyDamageAmount(source,target,active,1,this.captureOrdinaryLifesteal(source,1),142100,1);
    // Independent142900 gets its own armor and integer factors; active142100's
    // target repeat factor never attenuates this amount.
    this.applyAngelaSkillMark(source,target,14210,fullFrameDeltaMs);
  }

  private advanceAngelaRepeatActions(deltaMs: number) {
    // Existing browser action-before-impact order and integer clock are chosen
    // explicitly; native cross-action/frame scheduling remains unbound.
    for (const context of [...this.angelaRepeats.contexts])
      this.angelaRepeats=tickNativeAngelaRepeatContext(this.angelaRepeats,context.id,deltaMs,PRACTICE_ANGELA_REPEAT);
  }

  private advanceAngelaMovementActions(deltaMs:number){
    for(const unit of this.units){const movement=this.angelaMovement.get(unit);if(!movement)continue;
      // Explicit browser owner-loss cleanup; universal native death/respawn
      // effect persistence remains separate from the own Action clock proof.
      if(unit.dead||movement.ownerLifeId!==this.jungleLifeId(unit)){movement.stop();this.angelaMovement.delete(unit);}
      else movement.advance(deltaMs);
    }
  }

  private applyDamageAmount(source: Unit, target: Unit, amount: number, originatingSlot:0|1|2|3=0,lifesteal?:NativePreparedLifestealSnapshot,damageCombineId=0,damageType:NativeSkillDamageType=NATIVE_DAMAGE_TYPE.physical,preparedPacket?:{suppressEquipmentProcs?:boolean;monsterDamageCap?:number}) {
    if (target.dead || source.team===target.team || this.structureProtected(target)) return;
    if (this.watch && amount>0) this.watch.expose(source);
    if(!preparedPacket?.suppressEquipmentProcs){
      this.applyEquipmentHealingProc(source,target,damageCombineId,originatingSlot);
      if(this.equipmentDoomsday.size)this.requestDoomsdayChildren(source,target,damageCombineId,originatingSlot);
      if(this.equipmentSparkforged.size)this.requestSparkforgedChild(source,target,damageCombineId,originatingSlot);
    }
    // Admitted ordinary incoming-hurt bridge: packet13b=false and valid
    // source Unit. Native rule6 clearing happens before shield/HP application,
    // so a fully absorbed hit can still interrupt Recovery. Jungle and lane
    // minion damage(native Monster type1) do not clear it. Full hurt packet/hook
    // production is separate; towers/crystals use native Organ type2.
    if(target.player&&nativeRecoveryDamageClearPrepared({incomingRule:1,packetSuppressClear13b:false,
      sourceHandleValid:true,sourceActorType:source.kind==='monster'||source.kind==='minion'?1:source.kind==='tower'||source.kind==='base'?2:0},true))this.recovery.clearEffectForDamage(this.jungleLifeId(target));
    let remaining=amount;
    if(target.kind==='tower'||target.kind==='base'){
      const protectedAmount=this.structureProtection.damage(target.id,source.kind==='hero'?0:source.kind==='minion'||source.kind==='monster'?1:2,remaining,this.logicalElapsedMs,originatingSlot);
      if(protectedAmount!==null)remaining=protectedAmount;
      else if(!this.units.some(unit=>unit.kind==='minion'&&!unit.dead&&unit.team===source.team&&distance(unit.pos,target.pos)<360))remaining*=.2;
    }
    if (target.player) this.recallChannel.cancel();
    const selfEffect=this.angelaRSelfEffects.get(target);
    if(selfEffect&&selfEffect.ownerLifeId!==this.jungleLifeId(target))this.clearAngelaRSelfEffect(target);
    if (target.shield > 0) {
      const effect=this.angelaRSelfEffects.get(target);
      const absorbed=effect&&effect.ownerLifeId===this.jungleLifeId(target)?effect.absorb(remaining):Math.min(target.shield,Math.max(0,remaining));
      target.shield=effect?effect.inspect().remainingShield:target.shield-absorbed;
      remaining -= absorbed;
      this.floaters.push({ pos: { ...target.pos }, text: `${Math.round(absorbed)}`, color: '#8eeaff', life: 0.7 });
    }
    if (remaining <= 0) return;
    if(lifesteal&&damageType!==NATIVE_DAMAGE_TYPE.trueDamage)this.applyOrdinaryLifesteal(source,target,remaining,lifesteal,damageCombineId,damageType);
    // Recipient119 is after shield consumption and the earlier leech request.
    // Only this admitted physical stage bridges generic fractional hurt to the
    // native integer packet; magic/true and unequipped paths retain their basis.
    if(preparedPacket?.monsterDamageCap)remaining=nativeDoomsdayPostShieldCapPrepared(Math.trunc(remaining),target.kind==='minion'||target.kind==='monster'?1:target.kind==='tower'||target.kind==='base'?2:0,preparedPacket.monsterDamageCap);
    const fortitude=damageType===NATIVE_DAMAGE_TYPE.physical?this.equipmentFortitudeBoots.get(target):undefined;
    if(fortitude?.rate())remaining=nativeFortitudePhysicalDamagePrepared(Math.trunc(remaining),damageType,fortitude.rate(),
      {actualRecipient119ContextAndLiteralPhysicalAnySlot:true,neutral118AndOtherHurtListeners:true});
    if(target.nativeJungleCampId&&source.kind==='hero'){
      // Browser retaliation/group-help bridge. The ordinary authored Idle
      // trees wake on an attacker/help request, not proximity alone. Native
      // sequence numbers, event delivery and help eligibility remain unported.
      for(const member of this.units)if(!member.dead&&member.nativeJungleCampId===target.nativeJungleCampId)member.nativeJungleAggressorId=source.id;
    }
    target.hp -= remaining;
    this.floaters.push({ pos: { x: target.pos.x + (Math.random() - 0.5) * 20, y: target.pos.y - 20 }, text: `${Math.round(remaining)}`, color: source.player ? '#ffe49a' : '#fff', life: 0.8 });
    for (let i = 0; i < 4; i++) this.spawnParticle(target.pos, source.team === 'blue' ? '#70d9e8' : '#f17c75', 80);
    if (target.hp <= 0) this.killUnit(source, target);
  }

  private killUnit(source: Unit, target: Unit) {
    if(target.dead)return;
    this.heroBasicOwners.delete(target);
    if(target.heroId){
      for(const cast of this.arthurBasicCasts)if(cast.source===target.id)cast.action.ended=true;
      for(const cast of this.ordinaryBasicCasts)if(cast.source===target.id)cast.ended=true;
      for(const cast of this.houYiS1Casts)if(cast.source===target.id)cast.ended=true;
      for(const cast of this.arthurChargedRoots)if(cast.source===target.id)stopBrowserArthurChargedRoot(cast.root);
    }
    this.arthurSilence.removeTarget(target.id);
    this.arthurChargedPrimary.removeTarget(target.id);
    this.arthurPendingRootCommands=this.arthurPendingRootCommands.filter(request=>request.target!==target.id);
    this.arthurMarks.removeTarget(target.id);
    // Practice actor-lifecycle policy: release target membership on departure.
    // Source DEFAULT-context cleanup is proved; universal native death/revive
    // entry classification remains separate. IDs are never reassigned to a
    // different unit; a hero respawn retains its ID after this cleanup.
    this.angelaRepeats={...this.angelaRepeats,contexts:this.angelaRepeats.contexts.filter(context=>context.targetKey!==String(target.id))};
    this.routes.delete(target.id);
    const remote=this.watch?.seatFor(target.id);
    if(remote){remote.target=undefined;remote.aim=undefined;remote.cast=undefined;}
    target.dead = true; target.animationName = 'Dead'; target.animationSequence++;
    if(target.kind==='tower'||target.kind==='base')this.structureProtection.remove(target.id);
    if(target.kind==='minion'){if(this.minionRoots.delete(target))this.minionAttackDiagnostics.cancelledRoots++;this.minionReplacements.delete(target);this.normalMinionBots.delete(target);}
    this.leaveJungleProjectileSlow(this.jungleLifeId(target));
    if(target.nativeJungleSpawnId){
      const life=this.jungleLifeId(target);this.retiredJungleSources.set(life,target);
      this.jungleCombat.removeSource(life,this.jungleAttackHost());
    }
    if (target.kind === 'minion') target.corpseRemaining = target.nativeDeathSeconds;
    target.hp = 0;
    for (let i = 0; i < 22; i++) this.spawnParticle(target.pos, target.team === 'red' ? '#f2776d' : target.team === 'blue' ? '#62d8e5' : '#c5a56a', 210);
    if (target.kind === 'hero') {
      if (target.player) { this.recovery.cancelForLife(this.jungleLifeId(target)); this.flashAction.cancelForLife(this.jungleLifeId(target)); this.recallChannel.cancel(); }
      target.deaths++;
      if (source.kind === 'hero') { source.kills++; source.gold += 200; }
      // Prepared source Map20011 ordinary duration; admitted Actor scheduling
      // and spawn cleanup remain browser lifecycle choices below.
      target.respawn = sourceMap20011HeroRespawnMs(this.logicalElapsedMs >>> 0) / 1000;
      if (target.team === 'red') this.blueKills++; else this.redKills++;
      if (source.kind === 'hero') this.gainXp(source, 130);
      const killer = source.kind === 'hero' ? source.name : source.team === 'blue' ? 'Blue team' : 'Red team';
      if (source.kind === 'hero' && source.heroId && target.heroId && source.id !== target.id) {
        this.heroKillEvents.push({ sequence: ++this.heroKillSequence, killer: source.oriel?'oriel':source.heroId, victim: target.oriel?'oriel':target.heroId,
          killerAllied: source.team === this.player.team, victimAllied: target.team === this.player.team });
      } else this.announcement = { text: `${killer} defeated ${target.name}`, subtext: target.player ? `Respawning in ${Math.ceil(target.respawn)}s` : 'A legend has fallen', life: 2.6 };
      if (source.player) this.shake = 0.25;
    } else if (target.kind === 'base') {
      this.assignment = null;
      this.result = source.team === 'blue' ? 'blue' : 'red';
      this.announcement = { text: this.result === 'blue' ? 'VICTORY' : 'DEFEAT', subtext: 'The enemy crystal has fallen', life: 99 };
    } else {
      if(!this.applyConfiguredCreepIncome(source,target)){
        const bounty = target.kind === 'monster' ? 85 : target.kind === 'tower' ? 140 : 35;
        for (const hero of this.units.filter((unit) => unit.kind === 'hero' && !unit.dead && unit.team === source.team && (distance(unit.pos, target.pos) < 650 || target.kind === 'tower'))) {
          hero.gold += hero.id === source.id ? bounty : Math.round(bounty * 0.65);
          this.gainXp(hero, target.kind === 'monster' ? 100 : target.kind === 'tower' ? 130 : 48);
          if (hero.player) this.floaters.push({ pos: { ...target.pos }, text: `+${hero.id === source.id ? bounty : Math.round(bounty * 0.65)}g`, color: '#f4d57c', life: 1 });
        }
      }
      if (target.kind === 'monster') {
        if(target.nativeJungleSpawnId)this.jungleCamps.memberDied(target.nativeJungleSpawnId,this.logicalElapsedMs);
        else this.monsterRespawns.push({ unit: target, remaining: 35 });
      }
      if (target.kind === 'tower') this.announcement = { text: `${target.team === 'blue' ? 'Blue' : 'Red'} tower destroyed`, subtext: 'The battle advances', life: 2.5 };
    }
  }

  private applyConfiguredCreepIncome(source:Unit,target:Unit){
    if(target.kind!=='minion'&&target.kind!=='monster')return false;
    const key=target.nativeJungleKey??target.nativeUnitKey;
    const attackerType=source.kind==='hero'?4:source.kind==='minion'?3:source.kind==='tower'||source.kind==='base'?2:null;
    if(!key||attackerType===null){this.creepIncome.unsupported++;return false;}
    const plan=planBrowserCreepIncome({configuredKey:key,kind:target.kind==='monster'?'jungle':'lane',managerMilliseconds:this.logicalElapsedMs,
      attackerType,camp:source.team,creditedHeroId:source.kind==='hero'?source.id:null,rangeOriginRaw:this.movementRawPosition(target.pos),
      heroes:this.units.filter(u=>u.kind==='hero').map(u=>({id:u.id,team:u.team,alive:!u.dead,positionRaw:this.movementRawPosition(u.pos)}))});
    if(!plan){this.creepIncome.unsupported++;return false;}
    this.creepIncome.kills++;this.creepIncome.latest={...plan,victimId:target.id};
    for(const award of plan.awards){
      const hero=this.units.find(u=>u.id===award.heroId);if(!hero)continue;
      hero.gold+=award.gold;this.gainXp(hero,award.experience);
      this.creepIncome.goldAwarded+=award.gold;this.creepIncome.experienceAwarded+=award.experience;
      if(hero.player&&award.gold>0)this.floaters.push({pos:{...target.pos},text:`+${award.gold}g`,color:'#f4d57c',life:1});
    }
    return true;
  }

  private gainXp(unit: Unit, amount: number) {
    if(unit.kind!=='hero'||!unit.heroId){this.heroXp.unsupportedProfiles++;unit.xp+=amount;return;}
    // Income has already supplied the browser's scalar XP delta. The native
    // outer XP modifiers, actor remaps and observer callbacks remain separate.
    const result=advanceNativeHeroXpPrepared(getHero(unit.heroId).officialId as NativeHeroXpId,{level:unit.level,xp:unit.xp},amount,
      {ordinarySoulGrowAndUnchangedXpObservers:true});
    this.heroXp.grants++;this.heroXp.latest={unitId:unit.id,previousLevel:unit.level,previousXp:unit.xp,...result};
    unit.xp=result.xp;unit.xpNext=result.xpNext;
    for(const level of result.levelSetterRequests){
      if(level===unit.level){this.heroXp.capRefreshes++;continue;}
      // Native wrapper saves both pools before committing level/buff refresh.
      // A refreshed mana passive can request +10 during commit, but the outer
      // proportional setter still uses the pre-refresh current mana snapshot.
      const oldHp=unit.hp,oldMana=unit.mana,oldMaxHp=unit.maxHp,oldMaxMana=unit.maxMana;
      const previousLevel=unit.level;unit.level=level;this.heroXp.levelChanges++;
      const before = getHeroLevelBaseline(unit.heroId, previousLevel), after = getHeroLevelBaseline(unit.heroId, unit.level);
      // Native level-dependent getters already expose the new maxima inside
      // buff callbacks. Publish the browser's cached base stats at that commit.
      unit.maxHp += after.health - before.health;
      unit.attack += after.attack - before.attack;
      unit.armor += after.physicalDefense - before.physicalDefense; unit.magicArmor += after.magicalDefense - before.magicalDefense;
      if (unit.maxMana > 0) unit.maxMana += after.mana - before.mana;
      const arcane=this.equipmentArcaneBoots.get(unit);
      if(arcane){arcane.refreshLevel(level,this.equipmentStartupDelta());this.publishEquipmentMagicPenetration(unit);}
      this.equipmentFortitudeBoots.get(unit)?.levelChanged(level,this.equipmentStartupDelta());
      unit.skillPoints++;
      if (!unit.player) { const index = unit.level >= 4 && unit.skillRanks[2] < Math.floor(unit.level / 4) ? 2 : unit.skillRanks[1] <= unit.skillRanks[0] ? 1 : 0; unit.skillRanks[index]++; unit.skillPoints--; this.refreshHeroCooldownCaches(unit); }
      unit.hp = unit.dead ? 0 : rescaleNativePool(oldHp, oldMaxHp, unit.maxHp);
      if (unit.maxMana >= 1) unit.mana = rescaleNativePool(oldMana, oldMaxMana, unit.maxMana);
      if (unit.player) this.announcement = { text: `LEVEL ${unit.level}`, subtext: 'Skill point available · use + above an ability', life: 2.7 };
    }
  }

  private fireProjectile(source: Unit, target: Point, damage: number, options: Partial<Projectile> = {}) {
    const origin = options.pos ?? source.pos;
    // The ordinary projectile defaults to physical. Hou Yi companion magic
    // uses separate native impact packets and its own captured source stats;
    // an ambiguous source root is not treated as a single damage type.
    const basicType = source.heroId ? nativeUnambiguousSkillDamageType(getHero(source.heroId).officialId * 100) : undefined;
    const direction = normalize({ x: target.x - origin.x, y: target.y - origin.y });
    const projectile:Projectile={
      pos: { x: source.pos.x + direction.x * source.radius, y: source.pos.y + direction.y * source.radius },
      velocity: { x: direction.x * 680, y: direction.y * 680 }, team: source.team, source: source.id,
      damage, damageType: basicType ?? NATIVE_DAMAGE_TYPE.physical, radius: 8, life: 1.2, color: source.team === 'blue' ? '#83ecf3' : '#ff9785', aoe: 0,
      root: 0, slow: 0, travelled: 0, kind: 'attack', ...options,
    };
    this.projectiles.push(projectile);return projectile;
  }

  private applyControl(target: Unit, kind: 'stun' | 'silence' | 'slow', duration: number) {
    if (target.kind === 'tower' || target.kind === 'base' || target.immune > 0 || this.angelaRBlocksCombine(target)) return;
    target[kind] = Math.max(target[kind], duration);
    if (kind === 'stun') { target.channel = 0; if (target.player) this.recallChannel.cancel(); }
  }

  private preparedForbidAbility(unit:Unit){
    if(this.arthurBasicControls.get(unit)?.length||this.arthurSpinControls.get(unit)?.model.blocksAbilities()||this.cinderControls.get(unit)?.blocksAbilities())return true;
    const controls=this.arthurUltimateControls.get(unit.id);
    if(controls)for(const token of controls)if(token.startsWith('hurt:'))return true;
    return false;
  }
  private isStunned(unit:Unit,includeForbid=true){
    if(unit.stun>0||this.houYiUltimateControls.get(unit)?.size)return true;
    const controls=this.arthurUltimateControls.get(unit.id);
    if(controls)for(const token of controls)if(includeForbid||token.startsWith('knock:'))return true;
    return includeForbid&&this.preparedForbidAbility(unit);
  }
  private isSkillSilenced(unit:Unit){return unit.silence>0||this.arthurSilence.skillsForbidden(unit.id);}

  private enterCinderControl(source:Unit,target:Unit,fullFrameDeltaMs:number){
    if(target.dead||target.kind==='tower'||target.kind==='base'||target.immune>0||this.angelaRBlocksCombine(target,142291))return;
    const lifeId=this.jungleLifeId(target);
    let control=this.cinderControls.get(target);
    if(!control||control.ownerLifeId!==lifeId){control=new BrowserAngelaS2Control(lifeId,()=>this.interruptCurrentSkill(target,true));this.cinderControls.set(target,control);}
    // Selected unit rate and sampled recipient duration; channel/recall cancellation
    // remains a browser policy, separate from native delayed skill interruption.
    control.apply(source.id,this.jungleLifeId(source),fullFrameDeltaMs,this.controlDurationMs(target,142291,1000));
    if(control.blocksAbilities()){target.channel=0;if(target.player)this.recallChannel.cancel();}
  }

  private slot2SlowHost(target:Unit,ownerLifeId:string,diagnostics:{auxiliaryAdds:number;auxiliaryRemoves:number}):AngelaSlowHost{
    return{
      entryInputs:(sourceId,sourceLifeId)=>{
        const actor=this.units.find(unit=>unit.id===sourceId);
        if(!actor||this.jungleLifeId(actor)!==sourceLifeId||this.jungleLifeId(target)!==ownerLifeId||target.dead)return;
        const rank=actor.skillRanks[1];if(rank<1)return;
        // Slow magnitude keeps neutral44; duration is sampled separately at request.
        return{rank,resistance44:0,suppressed:target.immune>0};
      },
      auxiliary:phase=>{if(this.jungleLifeId(target)===ownerLifeId)this.dispatchSlowAuxiliary(target,phase,diagnostics);},
    };
  }

  private enterAfterglowSlow(source:Unit,target:Unit,combineId:169290|169291,fullFrameDeltaMs:number){
    if(target.dead||target.kind==='tower'||target.kind==='base'||target.immune>0||this.angelaRBlocksCombine(target,combineId))return;
    const ownerLifeId=this.jungleLifeId(target);
    let state=this.afterglowSlows.get(target);
    if(state&&state.model.ownerLifeId!==ownerLifeId){state.model.requestOwnerLoss();state.model.flushStops(state.host);state=undefined;}
    if(!state){
      state={model:new BrowserHouYiS2Slow(ownerLifeId),host:this.slot2SlowHost(target,ownerLifeId,this.afterglowSlowDiagnostics)};
      this.afterglowSlows.set(target,state);
    }
    state.model.apply(combineId,source.id,this.jungleLifeId(source),fullFrameDeltaMs,state.host,this.controlDurationMs(target,combineId,2000));this.afterglowSlowDiagnostics.requests++;
  }

  private enterAngelaS2Slow(source:Unit,target:Unit,fullFrameDeltaMs:number){
    if(target.dead||target.kind==='tower'||target.kind==='base'||this.angelaRBlocksCombine(target,142290))return;
    const ownerLifeId=this.jungleLifeId(target);
    let state=this.angelaS2Slows.get(target);
    if(state&&state.model.ownerLifeId!==ownerLifeId){
      state.model.requestOwnerLoss();state.model.flushStops(state.host);state=undefined;
    }
    if(!state){
      const host=this.slot2SlowHost(target,ownerLifeId,this.angelaSlowDiagnostics);
      state={model:new BrowserAngelaS2Slow(ownerLifeId),host};this.angelaS2Slows.set(target,state);
    }
    state.model.apply(source.id,this.jungleLifeId(source),fullFrameDeltaMs,state.host,this.controlDurationMs(target,142290,1500));this.angelaSlowDiagnostics.requests++;
  }

  private advanceTargetStatusActions(deltaMs:number){
    for(const unit of this.units){
      this.advanceArthurBasicControls(unit,deltaMs);
      this.arthurSpinControls.get(unit)?.model.advance(deltaMs);
      const control=this.cinderControls.get(unit),wasControlled=control?.blocksAbilities();
      control?.advance(deltaMs);
      if(control?.blocksAbilities()&&!wasControlled){unit.channel=0;if(unit.player)this.recallChannel.cancel();}
      const state=this.angelaS2Slows.get(unit);if(state)state.model.advance(deltaMs,state.host);
      const afterglow=this.afterglowSlows.get(unit);if(afterglow)afterglow.model.advance(deltaMs,afterglow.host);
    }
  }

  private presentationUnit(unit:Unit):Readonly<Unit>{
    const presented=this.nativePresentationMotionActive?{...unit,presentationMoving:!unit.dead&&(this.presentationMotion.get(unit)?.moving??false)}:unit;
    const control=this.cinderControls.get(unit),silenced=this.arthurSilence.skillsForbidden(unit.id);
    const controlled=control?.blocksAbilities()??false;
    const sourceStun=!unit.dead&&(controlled||!!this.houYiUltimateControls.get(unit)?.size||[...this.arthurUltimateControls.get(unit.id)??[]].some(token=>token.startsWith('knock:')));
    if(!silenced&&!sourceStun)return presented;
    // Positive at the inclusive endpoint so the existing browser stun pose can
    // still render. This is a presentation signal, not a native duration float.
    const remaining=controlled?Math.max(Number.EPSILON,control!.remainingActionMs()/1000):0;
    return {...presented,stun:Math.max(unit.stun,remaining,sourceStun?Number.EPSILON:0),silence:silenced?Math.max(unit.silence,Number.EPSILON):unit.silence};
  }

  private movementPropertyRaw(unit:Unit){
    // Ordinary source subset: selected boots flat58 precedes raw equipment
    // percent64. Arthur166150 and Afterglow contribute to that same additive
    // channel; Arthur is not a final multiplication over other percentages.
    // Legacy generic slow, overrides/caps and other passives stay separate.
    const arthur=this.arthurSelf.get(unit)?.movementPercentBasisPoints()??0;
    const aura=this.arthurMarks.movementPercent(unit.id);
    const lifeId=this.jungleLifeId(unit),jungleSlow=this.jungleProjectileSlows.get(lifeId)?.state;
    const junglePercent=jungleSlow?.active?-jungleSlow.savedAppliedPercentRaw:0;
    const movement=this.angelaMovement.get(unit),angela=movement?.ownerLifeId===lifeId?movement.movementPercentBasisPoints():0;
    const slow=this.angelaS2Slows.get(unit),angelaSlow=slow?.model.ownerLifeId===lifeId?slow.model.movementPercentBasisPoints():0;
    const percent64=(((unit.itemMoveSpeedBasisRaw+(this.afterglowSlows.get(unit)?.model.movementPercentBasisPoints()??0)+(this.houYiUltimateSlows.get(unit)?.percent64??0)+junglePercent+angelaSlow)|0)+arthur+aura+angela)|0;
    return nativeBootMovementBaselineRaw(unit.speed,unit.bootFlatMovementRaw,percent64).afterPercentRaw;
  }

  private forgetHeroBasicOwner(unit:Unit,root:{rootMs:number;ended:boolean}){
    if(this.heroBasicOwners.get(unit)?.root===root)this.heroBasicOwners.delete(unit);
  }

  private ordinaryHeroBasicMoveBlocked(unit:Unit){
    return this.arthurBasicCasts.some(c=>c.source===unit.id&&!c.action.ended&&!c.action.unsupported&&c.action.rootMs>0&&c.action.rootMs<=500)||
      this.ordinaryBasicCasts.some(c=>c.source===unit.id&&!c.ended&&c.rootMs>c.forbidMove.startMs&&c.rootMs<=c.forbidMove.startMs+c.forbidMove.durationMs)||
      this.houYiS1Casts.some(c=>c.source===unit.id&&!c.ended&&c.rootMs>c.forbidMove.startMs&&c.rootMs<=c.forbidMove.startMs+c.forbidMove.durationMs);
  }

  private chargedBasicMoveBlocked(unit:Unit){return this.arthurChargedRoots.some(c=>c.source===unit.id&&!c.root.ended&&c.root.rootMs>0&&c.root.rootMs<=500);}

  private moveSpeed(unit: Unit) {
    if(this.angelaCasts.length&&this.angelaCasts.some(c=>c.source===unit.id&&c.ownerLifeId===this.jungleLifeId(unit)&&c.root.delayEntered&&!c.root.delayLeft&&!c.root.ended))return 0;
    if(this.arthurBasicControls.get(unit)?.length)return 0;
    if(this.arthurSpinControls.get(unit)?.model.blocksAbilities())return 0;
    if(this.houYiUltimate.movementForbidden(unit.id))return 0;
    if(this.arthurUltimateRoots.some(cast=>cast.source===unit.id&&!cast.root.ended&&cast.root.rootMs>0&&cast.root.rootMs<=950))return 0;
    if (unit.forbidMove > 0||this.angelaRMovementBlocked(unit)||this.ordinaryHeroBasicMoveBlocked(unit)) return 0;
    if(this.chargedBasicMoveBlocked(unit))return 0;
    return nativeMovementBaseSpeed(Math.trunc(this.movementPropertyRaw(unit) * (unit.slow > 0 ? .58 : 1)));
  }

  /** Combined arbitrary-delta fixture seam. Default source frame phases deliver
   * Actor requests after the Action pass and consume them on the next Action
   * snapshot. Both populations survive browser death; generic slow timers do
   * not establish a native Property15 delta. */
  private advanceArthurPassive(unit:Unit,deltaMs:number){this.deliverArthurPassive(unit,deltaMs);this.advanceArthurPassiveActions(unit,deltaMs);}

  private deliverArthurPassive(unit:Unit,deltaMs:number){
    if(unit.heroId!=='arthur')return;
    let passive=this.arthurPassives.get(unit);
    if(!passive){passive={delivery:createNativeArthurPassiveDeliveryState(),actions:new BrowserArthurPassive(unit.id)};this.arthurPassives.set(unit,passive);}
    const delivered=advanceNativeArthurPassiveDeliveryPrepared(passive.delivery,deltaMs,unit.dead?1:0,{
      actualActorRootSkillHolderUpdate:true,selectedUnremapped16600_16610_16620InstalledInThatOrder:true,
      originalEmptyConditionsAndLiteralParameters:true,validOwnerAndSuccessfulOriginalProgramDelivery:true,noPerInstanceParameterMutationOrExternalReinit:true,
    });
    passive.delivery=delivered.state;
    for(const id of delivered.passivePrograms){passive.actions.requestPassiveProgram(id,true);this.arthurPassiveDiagnostics.deliveredPrograms++;}
  }

  private advanceArthurPassiveActions(unit:Unit,deltaMs:number){
    const passive=this.arthurPassives.get(unit);if(!passive)return;
    const provider={resolveSelf:()=>({property5Delta:(Math.trunc(unit.maxHp)-getHeroLevelBaseline('arthur',unit.level).health)|0,
      property15Delta:(this.movementPropertyRaw(unit)-getHero('arthur').speed)|0})};
    for(const request of passive.actions.advance(deltaMs,deltaMs,provider)){
      if(request.kind==='unsupported'){this.arthurPassiveDiagnostics.unsupported++;continue;}
      if(request.kind!=='heal-request')continue;
      this.arthurPassiveDiagnostics.healRequests++;
      // Prepared ordinary type3 healing receiver; Arthur selector17 reaches the
      // shared service. Other healing modifiers and setter hooks remain zero.
      if(unit.dead){this.arthurPassiveDiagnostics.deadRejected++;continue;}
      const adjusted=this.ordinaryHealingAmount(unit,request.rawAmount);
      const amount=Math.max(0,Math.min(unit.maxHp-unit.hp,adjusted));
      unit.hp+=amount;
      if(amount>0){this.arthurPassiveDiagnostics.appliedHeals++;this.arthurPassiveDiagnostics.appliedHealth+=amount;}
    }
  }

  /** Explicit browser integration policy: flat Y=0, normalized/no packed cells,
   * identity local/world parent. The affine render bridge is reused for positions.
   * Rounding source coordinates*1000 to nearest integer is our INPUT policy;
   * the native inverse Unity→raw conversion has not been established. */
  private movementRawPosition(position: Point): NativeRawPoint {
    const source = simulationToSource(position);
    return { x: Math.round(source.x * 1000), y: 0, z: Math.round(source.z * 1000) };
  }

  private moveUniform(unit: Unit, destination: Point, deltaMs: number, multiplier = 1) {
    if(unit.nativeJungleSpawnId&&!this.jungleCombat.canMove(this.jungleLifeId(unit)))return;
    const speed = Math.trunc(this.moveSpeed(unit) * multiplier);
    if (deltaMs <= 0 || speed <= 0) return;
    const current={...this.movementRawPosition(unit.pos)},target={...this.movementRawPosition(destination)};
    let navigation = unit.player ? this.playerNavigation : undefined;
    if (this.watch && unit.heroId && !unit.player) {
      let route=this.routes.get(unit.id);
      if (!route) { route=new RiverNavigation(); this.routes.set(unit.id,route); }
      const waypoint=route.steer([current.x,0,current.z],[target.x,0,target.z],this.logicalElapsedMs);
      target.x=waypoint[0]; target.z=waypoint[2]; navigation=route.collision;
    }
    if(navigation){current.y=Math.round((unit.nativeElevation??0)*1000);target.y=current.y;}
    let next = nativeUniformMovementRaw(current,target,speed,deltaMs);
    if(navigation){
      const command=nativeProjectileNormalize1000({x:(target.x-current.x)|0,y:0,z:(target.z-current.z)|0});
      navigation.request([command.x,command.y,command.z]);
      const resolved=navigation.step([current.x,current.y,current.z],[next.x,next.y,next.z]);
      next={x:resolved[0],y:resolved[1],z:resolved[2]};unit.nativeElevation=nativeDisplayLocalPoint(next).y;
    }
    // Practice bots retain the original simulation bounds.
    const display = sourceToSimulation(nativeDisplayLocalPoint(next));
    const previous = unit.pos;
    unit.pos = navigation?display:{ x: clamp(display.x, PROXY_BOUNDS.minX, PROXY_BOUNDS.maxX), y: clamp(display.y, PROXY_BOUNDS.minY, PROXY_BOUNDS.maxY) };
    // Browser walking faces its resulting path. Native rotation interpolation
    // and independent facing restrictions still require their own consumers.
    if (unit.pos.x !== previous.x || unit.pos.y !== previous.y)
      unit.heading = Math.atan2(unit.pos.y - previous.y, unit.pos.x - previous.x);
  }

  private basicAttack(unit: Unit, target: Unit) {
    // Selected uninterrupted browser policy also gates voluntary basic requests.
    // Angela's entered ordinary roots additionally apply the source abort mask
    // below. A blocked ordinary Angela request can retain common input even
    // while slot0 is not ready; readiness must not abort its current parent.
    if (this.isStunned(unit) || unit.channel > 0 || this.arthurUltimateInputBlocked(unit)||this.houYiUltimate.inputBlocked(unit.id)) return;
    if(unit.nativeJungleSpawnId){this.acceptJungleAttack(unit,target);return;}
    if(configuredMinionAttack(unit.nativeUnitKey)!==undefined){this.acceptMinionAttack(unit,target);return;}
    if(unit.heroId==='angela'&&((this.angelaInputRoot(unit)!==undefined&&!this.basicCooldownReady(unit))||!this.prepareAngelaVoluntaryInput(unit,0))){
      if(this.angelaInputRoot(unit)&&this.angelaInputCache(unit).storeCommon(target.id,this.angelaInputClockMs)==='stored')this.angelaInputUsed=true;
      return;
    }
    // Latest accepted skill owns the prepared current-slot producer. Older
    // roots/children retain their own lifetimes and identity-safe completion.
    const beam=this.angelaRBindings.get(unit);if(beam)beam.current=false;
    const sun=this.houYiUltimateBindings.get(unit);if(sun)sun.current=false;
    const leap=this.arthurUltimateBindings.get(unit);if(leap)leap.current=false;
    const cinder=this.angelaCastBindings.get(unit);if(cinder)cinder.current=false;
    this.heroBasicOwners.delete(unit);
    const charged=this.chargedBasicSelected(unit);
    const basicRoot=unit.heroId?(charged?16603:this.selectedBasicSkill(unit)):0;
    const sourceVolley=basicRoot===16903;
    const ordinary=!!unit.heroId&&!charged&&!(unit.heroId==='hou-yi'&&unit.volley>0);
    const ordinaryAction=ordinary&&!sourceVolley?prepareBrowserBasicAction(basicRoot,this.preparedHeroAttackSpeedRaw(unit)!,unit.heroId==='hou-yi'&&this.houYiStrengthened(unit)):undefined;
    const action=sourceVolley?prepareBrowserHouYiS1Action(this.preparedHeroAttackSpeedRaw(unit)!,this.houYiStrengthened(unit)):ordinaryAction;
    unit.basicAnimation=action?.animation;
    // Charged track8 requests Spell1 only at positive root entry. Ordinary
    // accepted animation/controller phases retain their existing adapter.
    if(!charged){unit.animationName = sourceVolley?'Spell1':this.ordinaryBasicAnimation(unit); unit.animationSequence++;}
    unit.heading = Math.atan2(target.pos.y - unit.pos.y, target.pos.x - unit.pos.x);
    const calculated=this.calculatedBasicCooldownMs(unit,basicRoot);
    if(calculated!==undefined){
      const old=this.basicCooldowns.get(unit)??nativeInitialBasicCooldownState(true,true),cached=nativeRefreshBasicCooldownCache(old,calculated,BROWSER_BASIC_CD);
      const state=nativeSetBasicCooldown(cached,calculated,calculated,BROWSER_BASIC_CD);this.basicCooldowns.set(unit,state);unit.attackTimer=state.remainingMs/1000;
    }else unit.attackTimer=unit.attackRate/(1+unit.itemAttackSpeedRaw/10000);
    const structureCfg=this.structureSourceConfig(unit);
    if(structureCfg&&this.basicTargetInputs(target)){
      const counter=this.browserStructureCounter(unit)!;counter.select(target.id,target.kind==='hero'?0:target.kind==='minion'||target.kind==='monster'?1:2);
      const acceptedCountSnapshot=target.kind==='hero'?counter.acceptHero(this.logicalElapsedMs>>>0).acceptedCountSnapshot:undefined;
      this.structureCasts.push({source:unit.id,target:target.id,skillId:NATIVE_STRUCTURE_PROJECTILE_BY_CFG[structureCfg as keyof typeof NATIVE_STRUCTURE_PROJECTILE_BY_CFG],rootMs:0,acceptedCountSnapshot});return;
    }
    if (charged) {
      // Accepted A4 ChangeSkill chooses16600 for65ms and retains the prior
      // combo timer. The selected frozen-map Move12 and result-table tracks
      // advance with this same AS-scaled root below.
      this.arthurChargeReplacements.set(unit,acceptNativeArthurChargeChange(16603,this.arthurChargeReplacements.get(unit),{
        actualSourceActor0Slot0AndEnabledUnit:true,unchangedFieldsAndSkillMapping:true,selectedEventAcceptedAndConfigActivated:true,noOtherOverwritePriorityOrReset:true}));
      const root=createBrowserArthurChargedRoot(target.id,this.preparedHeroAttackSpeedRaw(unit)!);
      this.arthurChargedRoots.push({source:unit.id,root,
        motion:new BrowserArthurPreparedMove12(root.rate),predicates:createNativeArthurPredicateState(),direct:createNativeArthurDirectTrackState(),
        selfToken:this.arthurSelf.get(unit)?.acceptChargedRoot()});
      this.heroBasicOwners.set(unit,{root,charged:root,skillId:16603,animationSequence:unit.animationSequence});
      unit.charge = 0;
    } else if(unit.heroId==='arthur'&&this.arthurBasicSphereConfig(target)){
      const root=createBrowserArthurBasicAction(basicRoot as 16600|16601,target.id,action!.rate);
      this.arthurBasicCasts.push({source:unit.id,action:root});this.heroBasicOwners.set(unit,{root,skillId:basicRoot,animationSequence:unit.animationSequence});return;
    } else if (unit.ranged) {
      const stacked = unit.heroId === 'hou-yi' && this.houYiStrengthened(unit);
      if(sourceVolley&&this.basicTargetInputs(target)){
        const root={source:unit.id,target:target.id,rootMs:0,rate:action!.rate,durationMs:action!.rootDeclaredMs,forbidMove:action!.forbidMove,ended:false,mainReleased:false,queryCancelled:false};
        this.houYiS1Casts.push(root);this.heroBasicOwners.set(unit,{root,skillId:16903,animationSequence:unit.animationSequence});return;
      }
      if(unit.heroId==='angela'||(unit.heroId==='hou-yi'&&unit.volley<=0&&(!stacked||!!this.basicTargetInputs(target)))){
        // Root rate is sampled at accepted entry under the prepared context.
        // Spawned A1B1 has its own independently installed unit action rate.
        const root={source:unit.id,target:target.id,skillId:(unit.heroId==='angela'?14200:16900) as 14200|16900,rootId:basicRoot as NativeRangedBasicRoot,rootMs:0,rate:action!.rate,
          durationMs:ordinaryAction!.rootDeclaredMs,forbidMove:ordinaryAction!.forbidMove,released:false,ended:false};
        this.ordinaryBasicCasts.push(root);this.heroBasicOwners.set(unit,{root,skillId:basicRoot,animationSequence:unit.animationSequence});return;
      }
      const shots = stacked ? UNC.stackedShots : 1;
      const damage = unit.attack * (unit.volley > 0 ? 1.35 : 1) * (stacked ? UNC.stackedDamage / shots : 1);
      for (let index = 0; index < shots; index++) this.fireProjectile(unit, target.pos, damage, { life: distance(unit.pos, target.pos) / 680 + .15, radius: shots > 1 ? 5 : 8,
        houYiHitProducer:unit.heroId==='hou-yi'?(unit.volley>0?(index===0?(stacked?'s1-strengthened-main':'s1-normal-main'):'s1-strengthened-side'):(index===0?'strengthened-main':'strengthened-side')):undefined });
      if (unit.heroId === 'hou-yi' && unit.volley > 0) {
        const others = this.enemiesOf(unit).filter((enemy) => enemy.id !== target.id && !this.structureProtected(enemy) && distance(enemy.pos, unit.pos) < unit.range + enemy.radius).sort((a, b) => distance(a.pos, target.pos) - distance(b.pos, target.pos)).slice(0, 2);
        for (const other of others) this.fireProjectile(unit, other.pos, unit.attack * .65, { life: distance(unit.pos, other.pos) / 680 + .15, color: '#ffdc81',houYiHitProducer:'s1-extra' });
      }
    } else this.dealDamage(unit, target, unit.attack);
  }

  private acceptMinionAttack(source:Unit,target:Unit,fromBot=false){
    if(source.dead||target.dead||source.team===target.team||this.minionRoots.has(source))return;
    const skillId=this.minionReplacements.get(source)?.skillId??configuredMinionAttack(source.nativeUnitKey)!;
    const action=createBrowserMinionAttack(skillId,target.id,skillId===10010?Math.floor(Math.random()*10):0);
    if(!fromBot)this.normalMinionBots.delete(source);
    source.heading=Math.atan2(target.pos.y-source.pos.y,target.pos.x-source.pos.x);
    source.basicAnimation=undefined;source.animationName=action.clipName;source.animationSequence++;source.attackTimer=0;
    this.minionRoots.set(source,{action,animationSequence:source.animationSequence});this.minionAttackDiagnostics.accepted++;
  }

  private finishChargedBasicInterrupt(source:Unit,root:BrowserArthurChargedRoot){
    stopBrowserArthurChargedRoot(root);this.arthurChargedDiagnostics.interruptedRoots++;
    const cast=this.arthurChargedRoots.find(c=>c.root===root);if(cast?.selfToken)this.arthurSelf.get(source)?.cancelChargedRoot(cast.selfToken);
    const owner=this.heroBasicOwners.get(source);
    if(owner?.root===root){
      this.heroBasicOwners.delete(source);
      if(source.animationSequence===owner.animationSequence){source.basicAnimation=undefined;source.animationName='';source.animationSequence++;}
    }
  }

  private interruptCurrentSkill(source:Unit,delayed=false){
    const cinder=this.angelaCastBindings.get(source);
    if(cinder?.current&&cinder.cast.ownerLifeId===this.jungleLifeId(source)){
      if(requestBrowserAngelaCastRootStop(cinder.cast.root,delayed)==='deferred')this.angelaCastDiagnostics(cinder.cast).deferredStops++;
      return;
    }
    const leap=this.arthurUltimateBindings.get(source);
    if(leap?.current&&leap.ownerLifeId===this.jungleLifeId(source)){
      if(requestBrowserArthurUltimateRootStop(leap.root,delayed)==='deferred')this.arthurUltimateDiagnostics.rootDeferredStops++;
      return;
    }
    const sun=this.houYiUltimateBindings.get(source);
    if(sun?.current&&sun.ownerLifeId===this.jungleLifeId(source)){
      if(this.houYiUltimate.requestRootStop(sun.castId,delayed)==='deferred')this.houYiUltimateDiagnostics.deferredStops++;
      return;
    }
    const beam=this.angelaRBindings.get(source);
    if(beam?.current&&beam.ownerLifeId===this.jungleLifeId(source)){
      // Exact14230 ordinary slot3, authored AD absent/no external contributor.
      // Stop only its attached context; shared drain owns concrete cleanup.
      if(beam.lifecycle.requestReactionStop(this.angelaRHost(source,beam.lifecycle)).length)this.angelaRDiagnostics.reactionStops++;
      return;
    }
    const hero=this.heroBasicOwners.get(source);
    if(hero?.charged){
      const result=requestBrowserArthurChargedStop(hero.charged,delayed);
      if(result==='deferred')this.arthurChargedDiagnostics.deferredStopRequests++;
      if(result==='requested')this.finishChargedBasicInterrupt(source,hero.charged);
    }else if(hero){
      hero.root.ended=true;this.heroBasicOwners.delete(source);this.heroBasicInterruptedRoots++;
      if(source.animationSequence===hero.animationSequence){source.basicAnimation=undefined;source.animationName='';source.animationSequence++;}
    }
    if(source.nativeJungleSpawnId){
      const life=this.jungleLifeId(source),root=this.jungleCombat.currentRoot(life);
      if(root&&this.jungleCombat.interruptAttack(life,this.jungleAttackHost())){
        this.jungleRootPoses.delete(root);this.jungleAttackDiagnostics.interruptedRoots++;
      }
    }
    const bot=this.normalMinionBots.get(source);if(bot)bot.destination=undefined;
    const entry=this.minionRoots.get(source);if(!entry)return;
    // Selected ordinary slot0 stop: terminate this root's later ticks. Already
    // spawned children and installed replacement state retain their ownership.
    entry.action.ended=true;this.minionRoots.delete(source);this.minionAttackDiagnostics.cancelledRoots++;
    if(source.animationSequence===entry.animationSequence){source.animationName='';source.animationSequence++;}
  }

  private releaseMinionAttacks(deltaMs:number){
    const created=new Set<Projectile>();
    for(const [source,entry]of this.minionRoots){
      if(source.dead){this.minionRoots.delete(source);this.minionAttackDiagnostics.cancelledRoots++;continue;}
      const result=advanceBrowserMinionAttack(entry.action,deltaMs),profile=minionAttackProfile(entry.action.skillId);
      if(result.change)this.minionReplacements.set(source,{skillId:result.change.nextSkillId,recoverSkillId:result.change.recoverSkillId,remainingMs:result.change.effectTimeMs});
      if(result.release){
        this.minionAttackDiagnostics.releases++;
        const target=this.units.find(u=>u.id===entry.action.targetId);
        if(target&&!target.dead&&source.team!==target.team&&!this.structureProtected(target)){
          if(profile.projectile){
            this.fireProjectile(source,target.pos,0,{pos:{...source.pos},velocity:{x:0,y:0},life:profile.projectile.durationMs/1000,
              nativeMinion:{targetId:target.id,profile:profile.projectile,flight:null},damageType:NATIVE_DAMAGE_TYPE.physical});
            const projectile=this.projectiles[this.projectiles.length-1];this.minionProjectileSources.set(projectile,source);created.add(projectile);
          }else{
            // Preserve the accepted-victim browser policy. Source triggerId1's
            // full native shape/candidate controller remains separate.
            this.minionHurts.push({source,targetId:target.id,combineId:profile.combineId!});this.minionAttackDiagnostics.hurtRequests++;
          }
        }
      }
      if(entry.action.ended){
        this.minionRoots.delete(source);
        if(source.animationSequence===entry.animationSequence){source.animationName='';source.animationSequence++;}
      }
    }
    return created;
  }

  private updateMinionProjectile(projectile:Projectile,deltaMs:number){
    const native=projectile.nativeMinion!,source=this.minionProjectileSources.get(projectile),target=this.units.find(u=>u.id===native.targetId);
    if(!source||!target||target.dead||source.team===target.team||this.structureProtected(target)){projectile.life=0;return;}
    if(!native.flight){
      if(deltaMs===0)return;
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)})),t=native.profile.translationRaw;
      const birth=nativeOrdinarySpawnRaw({...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward,{x:t[0],y:t[1],z:t[2]},false);
      native.flight=createBrowserMinionFlight(native.profile,target.id,birth.position);this.minionAttackDiagnostics.projectileBirths++;
    }
    const flight=native.flight,configured=this.basicTargetInputs(target),raw={...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)};
    // Unknown hand-built targets retain an explicit flat destination proxy.
    // Ordinary configured Game recipients use the shared native producer.
    const destination=configured?nativeOrdinaryBasicDestination({movingPositionRaw:flight.positionRaw,targetPositionRaw:raw,
      targetCollisionSizeXRaw:configured.collisionSizeXRaw,targetBulletHeightRaw:configured.bulletHeightRaw,targetActorRoot380Raw:0,
      ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw:raw;
    const previous=projectile.pos,hit=advanceBrowserMinionFlight(flight,deltaMs,destination),display=nativeDisplayLocalPoint(flight.positionRaw);
    projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;projectile.travelled+=distance(previous,projectile.pos);
    projectile.life=flight.ended?0:Math.max(Number.EPSILON,(native.profile.durationMs-flight.childMs)/1000);
    if(hit){this.minionHurts.push({source,targetId:target.id,combineId:native.profile.combineId});this.minionAttackDiagnostics.impacts++;this.minionAttackDiagnostics.hurtRequests++;}
  }

  private advanceMinionHurts(snapshot:typeof this.minionHurts,deltaMs:number){
    if(deltaMs===0){this.minionHurts.push(...snapshot);return;}
    for(const hurt of snapshot){const target=this.units.find(u=>u.id===hurt.targetId);
      if(!target||target.dead||hurt.source.team===target.team||this.structureProtected(target))continue;
      // All four selected SkillFuncInstant rows are physical, flat0, AD10000,
      // no growth/optional terms and non-immediate. Source AD is read at Tick
      // under the browser's neutral modifier policy, then ordinary armor.
      const armor=nativeArmorStage({amount:Math.trunc(hurt.source.attack),defense:Math.trunc(target.armor),targetLevel:target.level,
        flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      if(armor.damage>0)this.applyDamageAmount(hurt.source,target,armor.damage);
      this.minionAttackDiagnostics.appliedHurts++;
    }
  }

  private selectedBasicSkill(unit:Unit){return this.houYiVolleys.get(unit)?.identity.currentSkillId??this.basicReplacements.get(unit)?.selectedSkillId??getHero(unit.heroId!).officialId*100;}

  private ordinaryBasicAnimation(unit:Unit){
    // Charged/S1 replaced roots retain their presentation adapter. Ordinary
    // roots, including function113 strengthened selection, keep source cycles.
    if(!unit.heroId||this.chargedBasicSelected(unit)||(unit.heroId==='hou-yi'&&unit.volley>0))return 'Atk1';
    const selected=this.selectedBasicSkill(unit);
    this.houYiVolleys.delete(unit); // First normal ChangeSkill replaces the restored, reset slot unit.
    const step=nativeBasicAttackCycleStep(selected,{...BROWSER_BASIC_CYCLE_CONTEXT,houYiCondition0:unit.heroId==='hou-yi'&&this.houYiStrengthened(unit)});
    // All selected ChangeSkill events share the chosen slot unit. A new normal
    // cycle overwrites the prior charge/A4 replacement under this policy.
    this.arthurChargeReplacements.delete(unit);
    this.basicReplacements.set(unit,nativeBasicAttackAcceptReplacement(selected,{...BROWSER_BASIC_CYCLE_CONTEXT,selectedChangeEventAccepted:true,slotChangeUnitEnabledAndNewConfigAvailable:true}));
    return step.animation.clipName;
  }

  private advanceBasicReplacement(unit:Unit,deltaMs:number){
    const charge=this.arthurChargeReplacements.get(unit);
    if(charge){
      const result=advanceNativeArthurChargeChange(charge,deltaMs,{unchangedLiveUnitAndSlot:true,noEventCallbackMutation:true,
        ordinaryRecoveryGuardsAndConfigAvailable:true,noExternalOverwriteAbortOrReset:true,paused:false});
      this.arthurChargeReplacements.set(unit,result.state);
    }
    const state=this.basicReplacements.get(unit);if(!state)return;
    this.basicReplacements.set(unit,nativeBasicAttackAdvanceReplacement(state,deltaMs,{unchangedSelectedChangeUnitAndLiveSlotAdmitted:true,noExternalOverwriteResetOrRecoveryGuards:true,paused:false}));
  }

  private chargedBasicSelected(unit:Unit){
    const replacement=this.arthurChargeReplacements.get(unit);
    // Legacy manually constructed fixtures keep their old charge signal;
    // accepted S1 always installs the independent source slot state above.
    return unit.heroId==='arthur'&&(replacement?replacement.selectedSkillId===16603:unit.charge>0);
  }

  private rebuildHouYiBasicSlot(unit:Unit,selected:16900|16901|16903){
    nativeHouYiS1ResetCurrentCycle(selected,{ordinary55Param14FalseAndSuccessfulRebuild:true,noLaterChangeUnitWriter:true});
    this.basicReplacements.delete(unit);
    const current=this.basicCooldowns.get(unit),calculated=this.calculatedBasicCooldownMs(unit,selected);
    if(current&&calculated!==undefined){
      const next=nativeHouYiS1TransferCooldown(current,calculated,{acceptedOrdinaryFunction55SlotRebuild:true,sourceSnapshotModeZero:true,
        noInterveningCdWriterOrSetterObserver:true,rebuiltCacheResolved:true});
      this.basicCooldowns.set(unit,next);unit.attackTimer=next.remainingMs/1000;
    }
  }

  private enterHouYiVolley(unit:Unit){
    let state=this.houYiVolleys.get(unit);
    if(!state){state=new BrowserHouYiS1(this.selectedBasicSkill(unit) as 16900|16901);this.houYiVolleys.set(unit,state);}
    state.enter();this.rebuildHouYiBasicSlot(unit,16903);unit.volley=4;
  }

  private advanceHouYiVolley(unit:Unit,deltaMs:number){
    const state=this.houYiVolleys.get(unit);if(!state)return;
    const restored=state.advance(deltaMs);
    if(restored!==null)this.rebuildHouYiBasicSlot(unit,restored as 16900|16901);
    // Source equality is still active. The float is a presentation/legacy
    // signal only; actual selection and expiry come from the integer adapter.
    unit.volley=state.active?Math.max(Number.EPSILON,state.remainingMs/1000):0;
  }

  private preparedHeroAttackSpeedRaw(unit:Unit):number|undefined{
    if(!unit.heroId)return;
    const base=(NATIVE_HERO_ATTACK_SPEED_BASE as Record<number,{base:number;growth:number}>)[getHero(unit.heroId).officialId];if(!base)return;
    // Browser chooses ordinary cap policy0, no policy override/inheritance,
    // no attack-speed debuff or post-transform. Equipment enters54 with60=10000.
    // Hou's admitted source SELF contexts supply the flat contribution under
    // the chosen browser manager phases; manual fixtures retain their count.
    const caps=nativeAttackSpeedCaps(0,true,0),flat=unit.heroId==='hou-yi'?(this.houYiPassives.get(unit)?.snapshot().flatAttackSpeedRaw??nativeHouYiPassiveFlatAttackSpeedRaw(unit.attackStacks as 0|1|2|3)):0;
    return nativePreparedAttackSpeed({soulLevel:unit.level,base:base.base,growth:base.growth,reduction50:0,extra54:unit.itemAttackSpeedRaw,flat58:flat,postFlat5c:0,
      extraRatio60:10000,percent64:0,finalRatio68:0,upper6c:caps.upper,lower70:caps.lower,upperBonus74:0,activeFunctionOneDynamicZero:true,validLevelHandle:true,
      noInheritedContribution:true,noExplicitOrContextOverride:true,noPostTransform90:true,conversionPolicy:'retained-key18-inner2'}).totalRaw;
  }

  private calculatedBasicCooldownMs(unit:Unit,skillId:number){
    const structure=this.structureSourceConfig(unit);
    if(structure)return nativeStructureCooldownStage(structure,nativeStructureSourceCatalog[structure].rawBaseCooldownMs,0,BROWSER_BASIC_FRAME_INTERVAL_MS);
    const speed=this.preparedHeroAttackSpeedRaw(unit),config=skillId===16903?{baseCooldownMs:NATIVE_HOU_YI_S1_ACTION.skillFields.iCoolDown,bAtkSpeedNoInfluenceCD:NATIVE_HOU_YI_S1_ACTION.skillFields.bAtkSpeedNoInfluenceCD}:NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG[skillId];
    if(speed===undefined||!config)return;
    // Selected raw base has no growth; CD modifiers/callbacks are not modeled.
    return nativeBasicSkillCooldownMs(config.baseCooldownMs,speed,config.bAtkSpeedNoInfluenceCD,BROWSER_BASIC_FRAME_INTERVAL_MS);
  }

  private advanceBasicCooldown(unit:Unit,deltaMs:number,dt:number){
    if(unit.nativeJungleSpawnId||configuredMinionAttack(unit.nativeUnitKey)!==undefined){unit.attackTimer=0;return;}
    const current=this.basicCooldowns.get(unit);
    if(!current){unit.attackTimer-=dt;return;}
    const next=nativeTickBasicCooldown(current,deltaMs,BROWSER_BASIC_CD);this.basicCooldowns.set(unit,next);unit.attackTimer=next.remainingMs/1000;
  }

  private basicCooldownReady(unit:Unit){
    // Selected66ms minion profile computes zero CD. Root/Forbid gates own its
    // ordinary eligibility; see reference/native-minion-behavior/readiness.json.
    if(configuredMinionAttack(unit.nativeUnitKey)!==undefined)return !this.minionRoots.has(unit);
    if(unit.nativeJungleSpawnId)return this.jungleCombat.canAttack(this.jungleLifeId(unit),this.jungleAttackHost());
    const state=this.basicCooldowns.get(unit);return state?nativeBasicCooldownReadyGate(state):unit.attackTimer<=0;
  }

  private canRequestBasicAttack(unit:Unit){
    return this.basicCooldownReady(unit)||this.angelaInputRoot(unit)!==undefined;
  }

  private structureSourceConfig(unit:Unit):NativeStructureSourceCfg|undefined{
    if(unit.kind!=='tower'&&unit.kind!=='base')return;
    const key=String(unit.nativeConfigId);return Object.hasOwn(nativeStructureSourceCatalog,key)?key as NativeStructureSourceCfg:undefined;
  }

  private browserStructureCounter(unit:Unit){
    const cfg=this.structureSourceConfig(unit);if(!cfg)return;
    let counter=this.structureCounters.get(unit);
    if(!counter){
      const row=NATIVE_STRUCTURE_CONFIGURED_TIMEOUT_BY_CFG[cfg as keyof typeof NATIVE_STRUCTURE_CONFIGURED_TIMEOUT_BY_CFG];
      const reset=NATIVE_STRUCTURE_TARGET_FORBID_RESET_BY_CFG[cfg as keyof typeof NATIVE_STRUCTURE_TARGET_FORBID_RESET_BY_CFG];
      counter=new BrowserStructureCounter(row.preparedTimeout724,BROWSER_STRUCTURE_CONTEXT_D4,reset.bTargetForbidSelResetContiAttak!==0);this.structureCounters.set(unit,counter);
    }
    return counter;
  }

  private updateBrowserStructureCounter(unit:Unit){
    const counter=this.structureCounters.get(unit);if(!counter)return;
    // Explicit browser phase: regular counter update before target selection.
    // Stable Game units supply handle roles; source controller state50 and
    // native visibility remain separate prepared inputs (false/all-visible).
    const target=this.units.find(u=>u.id===counter.currentTargetId)??this.units.find(u=>u.id===counter.rememberedTargetId);
    const a=this.movementRawPosition(unit.pos),b=target?this.movementRawPosition(target.pos):a;
    counter.update({validSelectedCurrentOrRememberedTarget:!!target,dxRaw:(b.x-a.x)|0,dzRaw:(b.z-a.z)|0,effectiveReachRaw:this.basicSearchRangeRaw(unit)!,
      validControllerState1With3d5False:false,targetVisibleToOwner:true});
  }

  private clearBrowserStructureTarget(unit:Unit){
    const counter=this.structureCounters.get(unit);if(!counter)return;
    const old=this.units.find(u=>u.id===counter.currentTargetId),a=this.movementRawPosition(unit.pos),b=old?this.movementRawPosition(old.pos):a;
    const reach=this.basicSearchRangeRaw(unit)!;
    counter.select(null,null,{oldHandleValid:!!old,dxRaw:(b.x-a.x)|0,dzRaw:(b.z-a.z)|0,cached730Squared:BigInt(reach)**2n,
      oldValidControllerState1With3d5False:false,oldTargetVisibleToOwner:true});
  }

  private releaseStructureCasts(deltaMs:number){
    const created=new Set<Projectile>();
    this.structureCasts=this.structureCasts.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source),target=this.units.find(u=>u.id===cast.target);
      if(!source||source.dead||!target||target.dead||source.team===target.team)return false;
      // Root rate1/1/property18=0 is chosen independently of the child rate.
      cast.rootMs=Math.min(300,cast.rootMs+deltaMs);
      if(!nativeStructureZeroStartTickPrepared(cast.rootMs,false,true).entered)return true;
      this.fireProjectile(source,target.pos,Math.max(0,Math.trunc(source.attack)),{pos:{...source.pos},velocity:{x:0,y:0},life:5,
        damageType:NATIVE_DAMAGE_TYPE.physical,nativeStructurePending:{skillId:cast.skillId,targetId:target.id},nativeStructureCfg:source.nativeConfigId,
        nativeStructureAcceptedCount:cast.acceptedCountSnapshot});
      this.structureDiagnostics.releasedChildren++;
      created.add(this.projectiles[this.projectiles.length-1]);return false;
    });
    return created;
  }

  private updateStructureProjectile(projectile:Projectile,deltaMs:number){
    const source=this.units.find(u=>u.id===projectile.source),targetId=projectile.nativeStructurePending?.targetId??projectile.nativeStructure!.targetId;
    const target=this.units.find(u=>u.id===targetId),configured=target&&this.basicTargetInputs(target);
    if(!source||!target||target.dead||source.team===target.team||!configured){projectile.life=0;return;}
    if(projectile.nativeStructurePending){
      if(deltaMs===0)return;
      const skillId=projectile.nativeStructurePending.skillId;
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const birth=nativeStructureProjectileBirth(skillId,{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward,true);
      // TowerAttackCount samples the CURRENT source controller during child
      // entry. It is distinct from the accepted UseParam damage-count snapshot.
      const track=source.kind==='tower'?nativeTowerMovementTrack(this.browserStructureCounter(source)!.publishedMovementCount()):1;
      projectile.nativeStructure=createBrowserStructureFlight(skillId,targetId,track,birth.requestedPositionRaw);delete projectile.nativeStructurePending;
    }
    const flight=projectile.nativeStructure!;
    const destination=nativeOrdinaryBasicDestination({movingPositionRaw:flight.positionRaw,targetPositionRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)},
      targetCollisionSizeXRaw:configured.collisionSizeXRaw,targetBulletHeightRaw:configured.bulletHeightRaw,targetActorRoot380Raw:0,
      ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw;
    const previous=projectile.pos,requests=advanceBrowserStructureFlight(flight,deltaMs,destination,!this.structureProtected(target));
    const display=nativeDisplayLocalPoint(flight.positionRaw);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;
    projectile.travelled+=distance(previous,projectile.pos);projectile.life=flight.childEnded?0:Math.max(Number.EPSILON,(5000-flight.childMs)/1000);
    if(!requests.length)return;
    let coefficient=10000;
    if(target.kind==='hero')coefficient=nativeStructureHeroAdCoefficient(projectile.nativeStructureCfg!,coefficient,projectile.nativeStructureAcceptedCount,
      {originalPrimaryPhysicalPacket:true,heroRecipientAndValidType2Source:true,originalUseParamExecutionAndExtra53Snapshot:true,noConfigContextOrRecipientOverrides:true});
    const amount=nativeStructurePrimaryAmountPrepared(requests[0].combineId,projectile.damage,coefficient,true);
    // The source trigger2 shape is still unbound. Preserve that unresolved
    // query explicitly; only its separately known execution victim enters this
    // browser HP adapter. This is not proof that native extra candidates are0.
    projectile.nativeStructureImpactRequests=requests.map(request=>({combineId:request.combineId,executionVictimId:target.id,triggerQuery:'unresolved',
      physicalCoefficient108:coefficient,rawNormalAmount:amount}));
    for(const request of requests){
      const hurt={source:source.id,target:target.id,combineId:request.combineId,actionMs:0,rawNormalAmount:amount,projectile};
      const startup=nativeStructureHurtStartupPrepared(request.combineId,deltaMs,{sourceBuffInitializerAdmitted:true,contextImmediateOverrideFalse:true,
        freshActionInsideCurrentSnapshot:true,noReentrantExtraPass:true});
      projectile.nativeStructureHurtActionMs=0;projectile.nativeStructureHurtApplied=false;
      this.structureDiagnostics.queuedPrimaryHurts++;
      // All three primary source rows have immediate=false and begin in the
      // next chosen manager snapshot. Conditional80% rows are a separate path.
      if(startup.initializationUpdateRequested)this.advanceStructureHurts([hurt],startup.initializationUpdateDeltaMs);
      else this.structureHurts.push(hurt);
    }
  }

  private advanceStructureHurts(snapshot:typeof this.structureHurts,deltaMs:number){
    for(const hurt of snapshot){
      const source=this.units.find(u=>u.id===hurt.source),target=this.units.find(u=>u.id===hurt.target);
      if(!source||!target||target.dead||source.team===target.team)continue;
      hurt.actionMs=Math.min(NATIVE_STRUCTURE_HURT_ACTION_PROFILE[hurt.combineId].declaredActionMs,hurt.actionMs+deltaMs);
      hurt.projectile.nativeStructureHurtActionMs=hurt.actionMs;
      if(!nativeStructurePrimaryHurtTickPrepared(hurt.actionMs,false,true).entered){this.structureHurts.push(hurt);continue;}
      // Complete source aggregate fixtures exclude ordinary hero and lane
      // recipients from both secondary families. Special52700/unknown families
      // are explicitly outside this prepared browser branch.
      if(target.heroId||target.nativeUnitKey){
        nativeStructureOrdinarySecondaryExclusionPrepared({recipient:target.heroId?'hero':'lane-minion',resolvedFilterConfigId:target.heroId?getHero(target.heroId).officialId:target.nativeConfigId??(NATIVE_WAVE_UNITS as Record<string,{cfgId:number}>)[target.nativeUnitKey!].cfgId,
          literalFiltersAndNoReferenceOverrides:true,validOrdinaryActorControllerAndGeneration:true,laneMonsterStaticType1:true});
        hurt.projectile.nativeStructureSecondaryAdmission='ordinary-excluded';
      }else hurt.projectile.nativeStructureSecondaryAdmission='unresolved';
      const armor=nativeArmorStage({amount:hurt.rawNormalAmount,defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      this.applyDamageAmount(source,target,armor.damage);hurt.projectile.nativeStructureHurtApplied=true;this.structureDiagnostics.appliedPrimaryHurts++;
    }
  }

  private preparedStructureStats(cfgId:number,clockMs:number){
    const key=String(cfgId) as NativeStructureSourceCfg;
    if(!Object.hasOwn(nativeStructureSourceCatalog,key))throw new RangeError('Unrecovered structure source config');
    // Explicit practice selection: table78 difficulty1, calculator1, unchanged
    // ordinary type2 with no remap/base/extra override. Dynamic clock is the
    // browser logical elapsed clock, not a proved active native mode factory.
    const stats=nativeStructureSourceBaseAtClock(key,clockMs);
    return{hp:stats.hpBase,maxHp:stats.hpBase,attack:stats.attackBase,armor:stats.defenseBase,magicArmor:stats.resistanceBase};
  }

  private arthurBasicSphereConfig(target:Unit):PracticeConfiguredSphere|undefined{
    const ordinary=this.practiceSphereConfig(target);if(ordinary)return ordinary;
    if((target.kind==='tower'||target.kind==='base')&&target.nativeConfigId!==undefined){
      return (NATIVE_ARTHUR_BASIC_STRUCTURE_SPHERES as Readonly<Record<number,PracticeConfiguredSphere>>)[target.nativeConfigId];
    }
    return undefined;
  }

  private arthurMarkActor(id:number):BrowserArthurMarkActor|undefined{
    const unit=this.units.find(u=>u.id===id);if(!unit)return;
    const category=unit.heroId?'hero':unit.kind==='monster'&&unit.nativeJungleKey?nativeJungleCategoryForKey(unit.nativeJungleKey)?.category:unit.kind==='minion'&&unit.nativeUnitKey&&this.practiceSphereConfig(unit)?'ordinary-minion':
      (unit.kind==='tower'||unit.kind==='base')&&this.arthurBasicSphereConfig(unit)?'organ':undefined;
    if(!category)return;
    return{category,heroId:unit.heroId?getHero(unit.heroId).officialId:undefined,alive:!unit.dead,maxHp:Math.trunc(unit.maxHp),
      positionRaw:{...this.movementRawPosition(unit.pos),y:Math.round((unit.nativeElevation??0)*1000)}};
  }

  private arthurAuraCandidates(sourceId:number,ownerId:number):BrowserArthurAuraSelection{
    const source=this.units.find(u=>u.id===sourceId),owner=this.units.find(u=>u.id===ownerId);
    if(!source||!owner)return{status:'unsupported',reason:'aura source or parent actor missing'};
    const auraCenter={...this.movementRawPosition(owner.pos),y:Math.round((owner.nativeElevation??0)*1000)};
    const candidates=[];
    // Explicit prepared query: current actor1 pose is chosen as the parented
    // aura center, source-configured Sphere radii, all visible, Game-list order.
    // Unknown source families are outside this provider's candidate domain.
    for(const unit of this.units){
      if(unit.dead)continue;
      const actor=this.arthurMarkActor(unit.id),shape=this.arthurBasicSphereConfig(unit);if(!actor||!shape)continue;
      const overlap=nativeArthurAuraSpherePairPrepared({auraCenter,targetCenter:{...actor.positionRaw,y:(actor.positionRaw.y+shape.centerRaw[1])|0},
        effectiveAuraRadiusRaw:10000,effectiveTargetRadiusRaw:shape.browserRadiusRaw,installedTriggerKind:2,installedTargetKind:2,
        triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
      candidates.push({targetId:unit.id,candidateActorType:(actor.category==='hero'?0:actor.category==='ordinary-minion'?1:2) as 0|1|2,
        sameAttackerPointerAndGeneration:unit.id===source.id,sameCamp:unit.team===source.team,
        // Prepared raw controller state0, not an asserted Unit.dead alias.
        candidateControllerState:0,resolvedOverlap:overlap.intersects,ordinaryCategoryWithoutMonsterExceptions:true as const});
    }
    return{status:'prepared',selectionPolicy:'caller-selected',candidates};
  }

  private advanceArthurMarks(deltaMs:number){
    const events=this.arthurMarks.advance(deltaMs,{resolveActor:id=>this.arthurMarkActor(id),
      auraCandidates:(sourceId,ownerId)=>this.arthurAuraCandidates(sourceId,ownerId)});
    for(const event of events){
      if(event.kind!=='damage')continue;
      const source=this.units.find(u=>u.id===event.sourceId),target=this.units.find(u=>u.id===event.targetId);
      if(!source||!target||target.dead||source.team===target.team)continue;
      const armor=this.magicalArmorStage(target,event.rawAmount,this.captureMagicPenetration(source));
      this.arthurMarkDamageRequests++;this.applyDamageAmount(source,target,armor.damage,0,this.captureOrdinaryLifesteal(source,1),166141,1);
    }
    // Root commands flush only after the old mark and primary snapshots have
    // both updated. Fresh non-immediate contexts cannot enter this pass.
  }

  private queueArthurChargedDirect(source:Unit,target:Unit,combines:readonly number[]){
    const actor=this.arthurMarkActor(target.id);
    if(actor){
      for(const combineId of combines){
        if((combineId===166190&&actor.category==='organ')||(combineId===166120&&actor.category!=='hero'))continue;
        if(combineId===166190||combineId===166120||combineId===166101||combineId===166100)
          this.arthurPendingRootCommands.push({source:source.id,target:target.id,combineId,route:'direct'});
      }
    }else if(combines.includes(166100)){
      this.arthurPendingRootCommands.push({source:source.id,target:target.id,combineId:'legacy',route:'direct'});
    }
  }

  private arthurChargedQueryCandidates(source:Unit,box:Readonly<BrowserArthurA4Box>):number[]{
    const ids:number[]=[];
    // Explicit provider: configured spheres, all-visible enemy actors in Game
    // list order. No nearest-target restriction or claim of native broadphase,
    // generations/controller gates, RNG or live installed-shape assignment.
    for(const target of this.units){
      if(target.dead||target.id===source.id||target.team===source.team)continue;
      const shape=this.arthurBasicSphereConfig(target);if(!shape||!this.arthurMarkActor(target.id))continue;
      const intersects=nativeArthurBoxSphere3DPrepared(box.branch,{boxCenterRaw:box.centerRaw,
        sphereCenterRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)+shape.centerRaw[1]},
        rightAxisRaw:{x:box.forwardRaw.z,y:0,z:-box.forwardRaw.x},upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:box.forwardRaw,
        halfExtentsRaw:box.halfExtentsRaw,boxBoundRaw:box.boundRaw,effectiveSphereRadiusRaw:shape.browserRadiusRaw,
        installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
      if(intersects)ids.push(target.id);
    }
    return ids;
  }

  /** Uninterrupted/cached-input browser policy. The source movement window is
   * root0..950; exact abort/cache/controller arbitration remains separate. */
  private arthurUltimateInputBlocked(unit:Unit){return this.arthurUltimateRoots.some(cast=>cast.source===unit.id&&!cast.root.ended&&cast.root.rootMs<=950);}

  private arthurUltimateRawPosition(unit:Unit):NativeRawPoint{return{...this.movementRawPosition(unit.pos),y:Math.round((unit.nativeElevation??0)*1000)};}

  private nativeSpellPose(unit:Unit){return{positionRaw:this.arthurUltimateRawPosition(unit),
    forwardRaw:nativeProjectileNormalize1000(this.movementRawDirection(unit.pos,{x:Math.cos(unit.heading)*1000,y:Math.sin(unit.heading)*1000}))};}

  /** Explicit prepared candidate subset. Unbound families are disclosed in
   * presentation; their omission is not native broadphase/eligibility proof. */
  private houYiUltimateQueryIdentity(target:Unit){
    if(!this.practiceSphereConfig(target))return undefined;
    if(target.kind==='hero'&&target.heroId)return{family:'hero' as const,cfgId:getHero(target.heroId).officialId as 142|166|169};
    if(target.kind==='minion'&&target.nativeUnitKey)return{family:'minion' as const,profileKey:target.nativeUnitKey as keyof typeof NATIVE_ACTOR_COLLISION_CONFIG_PROFILES.minions};
    if(target.kind==='monster'&&target.nativeJungleKey&&nativeJungleCategoryForKey(target.nativeJungleKey))return{family:'jungle' as const,profileKey:target.nativeJungleKey};
    return undefined;
  }

  private houYiUltimateProvider(cast:Readonly<BrowserHouYi16930Cast>):BrowserHouYi16930Provider{
    let forward=cast.graph.snapshot().actors.find(a=>a.actorId===2)?.forwardRaw;
    return{
      admitUpdate:()=>({actualIndependentClockAndManagerSnapshot:true,ordinaryEventDriverAndRetainedCondition:true,
        unchangedTemplatesControllersNoExternalStops:true,nonCoreEventCallbacksHandledSeparately:true}),
      birth:sample=>{
        const source=this.units.find(u=>u.id===cast.sourceId);if(!source)return null;
        const space=sample.objectSpaceId===0?this.nativeSpellPose(source):sample.spacePose;if(!space)return null;
        const positionRaw=sample.actorId===3?nativeHouYi16930BurstBirthPrepared(space.positionRaw,space.forwardRaw,{
          actualActionActor2PhysicalPoseAtConditionalEnter:true,ordinaryObjectSpace2AndNoContext1eaOverride:true,onGroundFalseAndInitializedCommonFrameZero:true}):
          nativeOrdinarySpawnRaw(space.positionRaw,space.forwardRaw,sample.translationRaw,false).position;
        if(sample.actorId===2)forward=space.forwardRaw;
        return{identity:`sun:${cast.id}:${sample.actorId}`,positionRaw,forwardRaw:{...space.forwardRaw}};
      },
      sourcePoseAtMovementEnter:()=>{const source=this.units.find(u=>u.id===cast.sourceId);return source?this.nativeSpellPose(source):null;},
      installCollider:sample=>sample.collider.actorId===2&&sample.collider.requestedKind===1||sample.collider.actorId===3&&sample.collider.requestedKind===2?true:null,
      acceptMotion:sample=>{forward=sample.actor.forwardRaw;return{positionRaw:{...sample.expectedPositionRaw},forwardRaw:{...sample.actor.forwardRaw}};},
      queryEligible:()=>!!this.units.find(u=>u.id===cast.sourceId),
      query:request=>{
        const source=this.units.find(u=>u.id===cast.sourceId);if(!source)return null;
        const accepted:string[]=[],snapshot=cast.graph.snapshot();
        const history=request.kind==='burst'?this.houYiBurstAccepted.get(cast.id)??new Set<number>():new Set<number>();
        for(const target of this.units){
          if(target.dead||target.team===source.team||target.kind==='tower'||target.kind==='base'||request.kind==='flight'&&target.kind!=='hero'||history.has(target.id))continue;
          const identity=this.houYiUltimateQueryIdentity(target);
          if(!identity)continue; // Outside the explicitly exposed prepared candidate subset.
          const sphere=identity.family==='jungle'?nativeJungleConfiguredSpherePrepared(identity.profileKey,this.arthurUltimateRawPosition(target),{
            chosenConfiguredSizeXSphereAndUnchangedShape:true,actualCurrentPhysicalPoseInCommonFrameZero:true}):
            nativeHouYi16930ConfiguredTargetSpherePrepared(identity,this.arthurUltimateRawPosition(target),{
              chosenInstalledSphere2WithUnchangedConfiguredSizeXRadius:true,cleanNoRatioGrowthOrReplacement:true,actualCurrentPhysicalPoseAndInitializedCommonFrameZero:true});
          if(!sphere)return null;
          let overlaps:boolean;
          if(request.kind==='flight'){
            const f=forward??snapshot.actors.find(a=>a.actorId===2)?.forwardRaw;if(!f)return null;
            const pose=nativeHouYi16930FlightPosePrepared(request.position,f,{actualCurrentActionActor2PhysicalPose:true,unchangedSourceBoxAndNonmutatingPostUpdate:true,
              ordinaryCalcUpAxisFalseAndUpY1000:true,initializedCommonFrameZero:true,centerFrameProvider:'returnedTrueUnchangedFrameZero'});
            overlaps=nativeHouYi16930FlightBoxSphere3DPrepared({...pose,...sphere,installedTriggerKind:1,triggerShapeFlags:0});
          }else overlaps=nativeHouYi16930BurstSphereSphere3DPrepared({...sphere,burstCenterRaw:request.position,installedTriggerKind:2,triggerShapeFlags:0});
          if(overlaps)accepted.push(String(target.id));if(accepted.length===request.candidateBudget)break;
        }
        return{actualPublishedTrackResult:accepted.length>0,orderedAcceptedTargetIds:accepted,sourceQueryAndControllerPoliciesResolved:true};
      },
    };
  }

  private houYiBurstAccepted=new Map<number,Set<number>>();
  private houYiUltimateHost(deltaMs=0):BrowserHouYi16930RuntimeHost{
    return{
      sourceState:id=>{const unit=this.units.find(u=>u.id===id);return unit?{alive:!unit.dead,slotReady:this.heroCooldownReady(unit,2)}:undefined;},
      provider:cast=>this.houYiUltimateProvider(cast),
      receiverFrame:{durationMs:(targetId,combineId,nominalMs)=>{const unit=this.units.find(u=>u.id===targetId);return unit?this.controlDurationMs(unit,combineId,nominalMs):nominalMs;},resolveActor:id=>{const unit=this.units.find(u=>u.id===id),actor=this.arthurMarkActor(id);if(!unit||!actor)return;
        return{alive:!unit.dead,category:actor.category,sourceSlot3RawRank:unit.skillRanks[2],slot36PlusOne:false,
          currentExtraPhysicalAD:unit.heroId?(Math.trunc(unit.attack)-getHeroLevelBaseline(unit.heroId,unit.level).attack)|0:0,resistanceProperty44:0,
          slow:{sameEffectSnapshotAndRoleDispatchAdmitted:true,controllerSuppressed:unit.immune>0,ordinaryPercentMode94:true,auxiliaryControllerAndExecutionHandlesAdmitted:true}};
      }},
      rootStep:(cast,step)=>{
        const unit=this.units.find(u=>u.id===cast.sourceId);if(!unit)return;
        if(step.firstPositive){unit.basicAnimation=cast.root.animation;unit.animationName='Spell3';unit.animationSequence++;const binding=this.houYiUltimateBindings.get(unit);if(binding?.castId===cast.id)binding.animationSequence=unit.animationSequence;}
        if(step.cdRequest){this.startHeroCooldown(unit,2,{ratio:step.cdRequest.ratioW2,elapsed:step.cdRequest.elapsedW3,override:step.cdRequest.overrideW4});this.houYiUltimateDiagnostics.cooldownStarts++;}
        if(step.releaseRequested)this.houYiUltimateDiagnostics.releases++;
        this.houYiUltimateDiagnostics.rootPolicyRequests+=step.requests.filter(r=>(r.operation==='enter'||r.operation==='tick')&&[0,1,4,5,13].includes(r.track)).length;
      },
      rootStopped:(cast)=>{
        this.houYiUltimateDiagnostics.reactionStops++;
        const unit=this.units.find(u=>u.id===cast.sourceId);if(!unit)return;
        const binding=this.houYiUltimateBindings.get(unit);
        if(binding?.castId===cast.id&&binding.ownerLifeId===this.jungleLifeId(unit)&&binding.current&&binding.animationSequence===unit.animationSequence&&unit.animationName==='Spell3'){
          unit.basicAnimation=undefined;unit.animationName='';unit.animationSequence++;
        }
      },
      subtractEarlyStopCooldown:cast=>{
        const unit=this.units.find(u=>u.id===cast.sourceId),binding=unit&&this.houYiUltimateBindings.get(unit);
        if(!unit||cast.ownerLifeId!==this.jungleLifeId(unit)||binding?.ownerLifeId!==cast.ownerLifeId)return;
        const slots=this.refreshHeroCooldownCaches(unit);if(!slots)return;
        slots.subtractDelivered11018();this.publishHeroCooldownView(unit,slots);this.houYiUltimateDiagnostics.earlyCooldownRequests++;
      },
      childResult:(cast,result)=>this.applyHouYiUltimateResult(cast,result,deltaMs),
      receiverEvents:events=>this.applyHouYiUltimateReceiverEvents(events),
      auxiliaryActionIds:()=>this.houYiUltimateAuxiliary.map(a=>a.id),
      advanceAuxiliary:(id,delta)=>{const action=this.houYiUltimateAuxiliary.find(a=>a.id===id);if(!action||action.stopRequested)return;
        const result=nativeHouYi16930Auxiliary11002ClockPrepared(action.clock,action.clock.requestedMs+delta,false,{
          actualOrdinaryNegativeDurationSetupNoModifiers:true,actualUnitRateActionAndTrackClock:true,noReentrantCallbacksOrParticleReceiverGameplayOverrides:true});
        action.clock=result.state;this.countHouYiAuxiliaryParticles(result.particleRequests);
      },
      flushAuxiliaryStops:()=>{for(const action of this.houYiUltimateAuxiliary)if(action.stopRequested){
        const result=nativeHouYi16930Auxiliary11002ClockPrepared(action.clock,action.clock.requestedMs,true,{
          actualOrdinaryNegativeDurationSetupNoModifiers:true,actualUnitRateActionAndTrackClock:true,noReentrantCallbacksOrParticleReceiverGameplayOverrides:true});
        action.clock=result.state;this.countHouYiAuxiliaryParticles(result.particleRequests);
      }this.houYiUltimateAuxiliary=this.houYiUltimateAuxiliary.filter(a=>!a.clock.actionDisposed);},
      removeActor:()=>true, // Virtual owned actor teardown at the selected Actor drain, distinct from final native Unity/render callbacks.
    };
  }

  private countHouYiAuxiliaryParticles(requests:readonly ('enter'|'leave')[]){for(const op of requests)if(op==='enter')this.houYiUltimateDiagnostics.particleEnters++;else this.houYiUltimateDiagnostics.particleLeaves++;}

  private applyHouYiUltimateResult(cast:Readonly<BrowserHouYi16930Cast>,result:BrowserHouYi16930Result,deltaMs:number){
    for(const d of result.diagnostics){
      if(d.kind==='unsupported'){this.houYiUltimateDiagnostics.unsupportedChildren++;continue;}
      if(d.kind==='actor-born')this.houYiUltimateDiagnostics.births++;
      else if(d.kind==='motion')this.houYiUltimateDiagnostics.motionSteps++;
      else if(d.kind==='query-worker'){if(d.track===4)this.houYiUltimateDiagnostics.flightQueries++;else this.houYiUltimateDiagnostics.burstQueries++;}
      else if(d.kind==='actor-removal-requested')this.houYiUltimateDiagnostics.removalRequests++;
      else if(d.kind==='actor-removed')this.houYiUltimateDiagnostics.removals++;
      else if(d.kind==='child-action-stopped')this.houYiUltimateDiagnostics.actionStops++;
    }
    if(result.status!=='ok')return;
    for(const dispatch of result.dispatches){
      const target=this.units.find(u=>u.id===Number(dispatch.targetIdentity));if(!target||target.dead)continue;
      if(dispatch.route==='flight')this.houYiUltimateDiagnostics.flightRequests++;else{
        this.houYiUltimateDiagnostics.burstRequests++;const history=this.houYiBurstAccepted.get(cast.id)??new Set<number>();history.add(target.id);this.houYiBurstAccepted.set(cast.id,history);
      }
      if(this.angelaRBlocksCombine(target,dispatch.combineId))continue;
      this.houYiUltimate.requestReceiver({sourceId:cast.sourceId,targetId:target.id,combineId:dispatch.combineId as NativeHouYi16930ReceiverCombine,currentFrameDeltaMs:deltaMs},this.houYiUltimateHost(deltaMs));
    }
  }

  private applyHouYiUltimateReceiverEvents(events:readonly BrowserHouYi16930ReceiverEvent[]){
    for(const event of events){const target=this.units.find(u=>u.id===event.targetId),source=this.units.find(u=>u.id===event.sourceId);if(!target)continue;
      if(event.kind==='unsupported'){this.houYiUltimateDiagnostics.unsupportedReceivers++;continue;}
      if(event.kind==='behaviour-request'){
        this.houYiUltimateDiagnostics.rootPolicyRequests++;
        // Authored delayed mask0 request. Ordinary roots request now;
        // charged16603 retains pending AC through its active delay window.
        if(!target.dead&&target.immune<=0)this.interruptCurrentSkill(target,true);
        continue;
      }
      if(event.kind==='control-request'){
        const controls=this.houYiUltimateControls.get(target)??new Set<number>();
        if(event.operation==='enter'){if(!target.dead&&target.immune<=0&&!controls.has(event.actionId)){controls.add(event.actionId);this.houYiUltimateDiagnostics.controlEntries++;}}
        else if(controls.delete(event.actionId))this.houYiUltimateDiagnostics.controlLeaves++;
        if(controls.size)this.houYiUltimateControls.set(target,controls);else this.houYiUltimateControls.delete(target);continue;
      }
      if(event.kind==='animation-request'){if(event.operation==='enter'&&!target.dead&&target.immune<=0){target.animationName='Stun';target.animationSequence++;}continue;}
      if(event.kind==='movement-percent-request'){
        const slow=this.houYiUltimateSlows.get(target)??{percent64:0,instances:new Map<number,number>()};
        if(event.operation==='enter'){slow.instances.set(event.actionId,event.savedAppliedAmount114);this.houYiUltimateDiagnostics.slowEntries++;}
        else{slow.instances.delete(event.actionId);this.houYiUltimateDiagnostics.slowLeaves++;}
        slow.percent64=(slow.percent64+event.deltaPercent64)|0;
        if(slow.instances.size)this.houYiUltimateSlows.set(target,slow);else this.houYiUltimateSlows.delete(target);continue;
      }
      if(event.kind==='secondary-combine-request'){
        const request=nativeHouYi16930Auxiliary11002Prepared({phase:event.operation==='add'?0:2,currentBuffContextHandleValid:true,targetHandleValid:true,
          targetControllerHandleValid:true,currentActionExecutionHandleValid:event.operation==='add'},{actualFunction7Param10Is11002AndOriginalTail:true,ordinaryActualTargetControllerResolution:true,noReentrantMutation:true});
        if(!request)continue;
        if(request.operation==='add'){
          const old=this.houYiUltimateAuxiliary.filter(a=>a.target===target.id),plan=nativeHouYi16930Auxiliary11002ReadmissionPrepared(old.map(a=>({combineId:11002,contextGenerationValid:true,actionHandleValid:!a.stopRequested,actionEnded231:false,alreadyStopped76:a.stopRequested,overlayCount:1})),{
            actualOriginal11002RowAndOrdinaryTargetList:true,emptyOriginatorRule3MaxOneNoReentrantMutation:true});
          for(const i of plan.stopIndicesInSourceOrder)old[i].stopRequested=true;
          const action={id:this.nextHouYiAuxiliary++,target:target.id,clock:createNativeHouYi11002Clock(),stopRequested:false};
          this.houYiUltimateAuxiliary.push(action);this.houYiUltimate.registerAuxiliary(action.id);this.houYiUltimateDiagnostics.secondaryAdds++;
        }else{for(const a of this.houYiUltimateAuxiliary)if(a.target===target.id)a.stopRequested=true;this.houYiUltimateDiagnostics.secondaryRemoves++;}continue;
      }
      if(event.kind==='skill-function-request'){
        if(!source||source.team==='neutral'){this.houYiUltimateDiagnostics.unsupportedReceivers++;continue;}
        const result=nativeHouYi16930Function75Prepared({phase:event.operation==='enter'?0:2,sourceObjectId:source.id,targetObjectId:target.id,
          currentSourceCamp:source.team==='blue'?1:2,targetHandleValid:true,targetHorizonHandleValid:true,sourceHandleValid:true,globalHorizonEnabled:true},{
          literal169300Function75ParamsAndActualSSFActorRoles:true,actualSameOwnedTargetControllerAndBothHorizonProviders:true,noParameterOverridesReentrancyOrObserverMutation:true});
        if(result.status!=='ok'){this.houYiUltimateDiagnostics.unsupportedReceivers++;continue;}
        const vision=this.houYiUltimateVision.get(target)??{camp1:0,camp2:0,instances:new Set<number>()};
        if(event.operation==='enter')vision.instances.add(event.actionId);else vision.instances.delete(event.actionId);
        for(const r of result.requests){this.houYiUltimateDiagnostics.visibilityRequests++;if(r.kind==='target-camp-visibility-counter'){
          const key=r.currentSourceCamp===1?'camp1':'camp2';vision[key]=nativeHouYi16930PreparedHiddenCampKind1(vision[key],r.delta,{
            actualBaseHiddenByte10OneAndNoOtherCounters:true,actualCounterKind1AndNonmutatingVisibilityObserver:true}).nextByte;
        }}
        // Reveal contributions are tracked separately; the existing all-visible
        // battlefield/observer policy is not replaced with an invented FOW system.
        this.houYiUltimateVision.set(target,vision);continue;
      }
      if(event.kind==='camera-request'){this.houYiUltimateDiagnostics.cameraRequests++;continue;}
      if(event.kind==='damage-request'&&source&&!target.dead&&source.team!==target.team){
        const armor=nativeArmorStage({amount:event.rawAmount,defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
        this.houYiUltimateDiagnostics.appliedHurts++;if(armor.damage>0)this.applyDamageAmount(source,target,armor.damage,3,undefined,169300);
      }
    }
  }

  private houYiUltimatePresentation(){
    const projectiles:Projectile[]=[],areas:Area[]=[];
    for(const cast of this.houYiUltimate.snapshots()){
      const source=this.units.find(u=>u.id===cast.sourceId);if(!source)continue;
      for(const actor of cast.actors){if(actor.removed)continue;const display=nativeDisplayLocalPoint(actor.positionRaw),pos=sourceToSimulation(display);
        if(actor.actorId===2)projectiles.push({pos,velocity:{x:0,y:0},team:source.team,source:source.id,damage:0,damageType:NATIVE_DAMAGE_TYPE.physical,
          radius:0,life:1,color:getHero('hou-yi').color,aoe:0,root:0,slow:0,kind:'skill',effect:'burning-sun-arrow',elevation:display.y,travelled:0,nativeSunArrow:true});
        else areas.push({pos,radius:0,team:source.team as Team,source:source.id,delay:0,duration:1,tick:0,damage:0,color:getHero('hou-yi').color,kind:'impact',nativeSunArrow:true});
      }
    }
    return{projectiles,areas};
  }

  private preparedArthurUltimateTarget(source:Unit,target:Unit){
    if(source.heroId!=='arthur'||target.kind!=='hero'||!target.heroId||target.dead)return false;
    // Explicit configured-hero subset. Native acquisition/search/aim ordering,
    // subtype3 monsters, targetability overrides and live origin changes are
    // separate. The selected request is targeted1, not position2.
    if(!nativeArthurUltimateRequestKindPrepared(1,{actualOrdinaryHeroOwnerType0Slot3AndConfigRangeAppoint1:true}))return false;
    const eligible=nativeArthurUltimateOrdinaryTargetEligiblePrepared({targetHandleValid:true,targetActorType:0,staticMonsterType:0,
      sourceCamp:source.team==='blue'?1:source.team==='red'?2:0,targetCamp:target.team==='blue'?1:target.team==='red'?2:0,targetByte387:true},{
      actualUnchangedU1SelectedConfigRule1Mask278AndNoSource218Overrides:true,actualCapturedRule1AndMonsterSubtypeDispatchTables:true,
      actualSourceControllerProbeFalseAndTargetController278Nonpositive:true,actualNoAllianceRelationOverrideAndTarget280ComponentAbsent:true,
      actualGenerationValidStaticDataAndOrdinaryCallNotHeroMapped:true,noInterveningActorConfigCampOrTargetStateMutation:true});
    if(!eligible)return false;
    const shape=this.practiceSphereConfig(target);if(!shape)return false;
    const radius=nativeArthurUltimateConfiguredSphereTargetRadiusPrepared(getHero(target.heroId).officialId as 142|166|169,
      {rawRadius84:shape.browserRadiusRaw,effectiveRadius88:shape.browserRadiusRaw,shapeFlags30:0},{
        selectedOrdinaryHeroControllerF0Implementation358ae9c:true,selectedValidEntityCollisionHandleDirectOrIndexed:true,
        selectedInstalledSphere2AndNoShapeReplacement:true,sourceConfiguredSpherePolicyWithoutActorInfoInstallerClaim:true,
        alreadyUpdatedCleanShapeAndNoNumericRatioOrLaterRadiusMutation:true,noInterveningControllerEntityOrShapeCallbackMutation:true});
    const origin=nativeArthurUltimateRangeOriginPrepared({cachedActorPointerPresent:false,cachedGenerationMatches:false,cachedIsOwner:false},{
      actualOrdinaryHeroRule1AndInstalledModeGetterResolved:true,actualSlot3CachedActorLookupAndNonMutatingRefCallbacks:true});
    if(origin!=='owner')return false;
    return nativeArthurUltimateTargetWithinRangePrepared({rangeOrigin:this.arthurUltimateRawPosition(source),target:this.arthurUltimateRawPosition(target),
      slotExtensionRaw:0,targetResolvedRadiusRaw:radius.radiusRaw,actualRequestEe:false},{
        actualOrdinaryHeroRequestKind1AndSlot3U1Config:true,actualSelectedGenerationValidTargetAndPropertyAcceptance:true,
        actualRangeOriginAfterCachedSlot3Resolution:true,actualValidTargetControllerF0RadiusGetterResolved:true,
        actualSlotRangeExtensionAndRequestEeResolved:true,initializedCommonIntegerFrameAndNoInterveningPoseMutation:true}).accepted;
  }

  private queueArthurUltimateDispatch(source:Unit,dispatches:readonly BrowserArthurUltimateDispatch[]){
    for(const request of dispatches){
      if(request.combineId===11018){
        // A forward-graph request alone cannot establish stop-phase delivery.
        // Admitted ordinary early stops use flushArthurUltimateRootStops.
        this.arthurUltimateDiagnostics.selfCooldownRequests++;this.arthurUltimateDiagnostics.unresolvedCooldownRequests++;continue;
      }
      const target=this.units.find(u=>u.id===request.targetId);if(!target||target.dead||target.team===source.team)continue;
      const actor=this.arthurMarkActor(target.id);if(!actor){this.arthurUltimateDiagnostics.unknownFieldCandidates++;continue;}
      this.arthurPendingRootCommands.push({source:source.id,target:target.id,combineId:request.combineId,
        route:request.route==='direct'?'ultimate-direct':'ultimate-field'});
      if(request.route==='direct')this.arthurUltimateDiagnostics.directRequests++;
      if(request.combineId===166390)this.arthurUltimateDiagnostics.knockupRequests++;
    }
  }

  private arthurUltimateFieldCandidates(source:Unit,sector:Readonly<BrowserArthurUltimateSector>):number[]{
    const ids:number[]=[];
    // Explicit prepared broadphase: all-visible configured spheres, stable
    // Game order. Both source queries exclude organs; raw damage budget−1 is
    // supplied separately as a finite browser budget32, not inferred unlimited.
    for(const target of this.units){
      if(target.dead||target.team===source.team||target.kind==='tower'||target.kind==='base')continue;
      const shape=this.practiceSphereConfig(target),actor=this.arthurMarkActor(target.id);
      if(!shape||!actor){this.arthurUltimateDiagnostics.unknownFieldCandidates++;continue;}
      if(nativeArthur16630SectorSphere3D({sectorCenterRaw:sector.centerRaw,forwardRaw:sector.forwardRaw,
        targetSphereCenterRaw:{...this.arthurUltimateRawPosition(target),y:Math.round((target.nativeElevation??0)*1000)+shape.centerRaw[1]},
        effectiveSectorRadiusRaw:3500,effectiveSphereRadiusRaw:shape.browserRadiusRaw,installedTriggerKind:3,installedTargetKind:2,
        triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true,
        sourceDegreeRaw:360,sourceInnerRadiusRaw:0,sourceHeightRaw:10000,sourceRotationRaw:0}))ids.push(target.id);
    }
    return ids;
  }

  private flushArthurUltimateRootStops(deltaMs:number){
    if(!this.arthurUltimateRefunds.length&&!this.arthurUltimateRoots.some(c=>c.root.stopQueued))return;
    for(const cast of this.arthurUltimateRoots){
      const root=cast.root;if(!root.stopQueued)continue;
      const source=this.units.find(u=>u.id===cast.source);
      if(source&&cast.ownerLifeId===this.jungleLifeId(source)){
        const motion=root.motion.stop(this.arthurUltimateRawPosition(source));
        if(motion.status==='unsupported')this.arthurUltimateDiagnostics.unsupportedStopMotion++;
        else if(motion.positionRequest){const display=nativeDisplayLocalPoint(motion.positionRequest);source.pos=sourceToSimulation(display);source.nativeElevation=display.y;this.arthurUltimateDiagnostics.motionLeaves++;}
        const binding=this.arthurUltimateBindings.get(source);
        if(binding?.root===root&&binding.current&&binding.animationSequence===source.animationSequence&&source.animationName==='Spell3'){
          source.basicAnimation=undefined;source.animationName='';source.animationSequence++;
        }
      }
      if(stopBrowserArthurUltimateRoot(root).refundRequested)this.arthurUltimateRefunds.push({source:cast.source,ownerLifeId:cast.ownerLifeId});
      this.arthurUltimateDiagnostics.reactionStops++;this.arthurUltimateDiagnostics.cancelledRoots++;
    }
    this.arthurUltimateRoots=this.arthurUltimateRoots.filter(c=>!c.root.ended);
    if(deltaMs<=0||!this.arthurUltimateRefunds.length)return;
    const pending=this.arthurUltimateRefunds;this.arthurUltimateRefunds=[];
    for(const request of pending){
      const source=this.units.find(u=>u.id===request.source);if(!source||request.ownerLifeId!==this.jungleLifeId(source))continue;
      const slots=this.refreshHeroCooldownCaches(source);if(!slots)continue;
      slots.subtractDelivered11018();this.publishHeroCooldownView(source,slots);this.arthurUltimateDiagnostics.earlyCooldownRequests++;
    }
  }

  private updateArthurUltimateRoots(deltaMs:number){
    this.arthurUltimateRoots=this.arthurUltimateRoots.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source),target=this.units.find(u=>u.id===cast.root.targetId),root=cast.root;
      if(!source||source.dead||cast.ownerLifeId!==this.jungleLifeId(source)){root.graph.stopRoot();this.arthurUltimateDiagnostics.cancelledRoots++;return false;}
      if(root.stopQueued)return true; // A request before this Action visit cannot run new root ticks.
      const step=advanceBrowserArthurUltimateRootClock(root,deltaMs);
      if(step.firstPositive){
        source.basicAnimation=root.animation;source.animationName='Spell3';source.animationSequence++;
        const binding=this.arthurUltimateBindings.get(source);if(binding?.root===root)binding.animationSequence=source.animationSequence;
        // Actual ordinary root7 resolves the valid context's slotC8=3. Its
        // omitted defaults start CD even if already not ready. The browser
        // supplies the configured ordinary owner/property19 integer cache;
        // Early-stop11018 uses the shared drain; other native hooks remain separate.
        const request=nativeArthurU1DefaultCdStartRequestPrepared({contextSlotC8:3,
          contextGenerationValid:true,slotGenerationValid:true,slotReady:this.heroCooldownReady(source,2)},true)!;
        this.startHeroCooldown(source,2,{ratio:request.ratioW2,elapsed:request.elapsedW3,override:request.overrideW4});this.arthurUltimateDiagnostics.cooldownStarts++;
      }
      if(!root.motionUnsupported){
        const motion=root.motion.advance(root.rootMs,this.arthurUltimateRawPosition(source),target&&!target.dead?this.arthurUltimateRawPosition(target):null);
        if(motion.publication)root.publishedMove9=motion.publication.value;
        if(motion.status==='unsupported'){root.motionUnsupported=motion.reason??'unresolved-U1-Move9';this.arthurUltimateDiagnostics.unsupportedMotion++;}
        else if(motion.positionRequest){const display=nativeDisplayLocalPoint(motion.positionRequest);source.pos=sourceToSimulation(display);source.nativeElevation=display.y;
          if(motion.status==='left')this.arthurUltimateDiagnostics.motionLeaves++;else this.arthurUltimateDiagnostics.motionSteps++;}
      }
      // Physical request is applied BEFORE sampling distance10. Its firstfalse
      // consumes that predicate permanently; no later close-target repair.
      const direct=advanceNativeArthurUltimateDirectPrepared(root.direct,{rootMs:root.rootMs,effectiveActionDeltaMs:step.effectiveActionDeltaMs,
        actualMove9Result:root.publishedMove9,
        sourcePoint:this.arthurUltimateRawPosition(source),targetPoint:target&&!target.dead?this.arthurUltimateRawPosition(target):null},{
        actualOriginalForwardConditionalPass:true,unchangedU1Track10And14TemplatesAndResultFlags:true,actualMove9PublishedBeforeConditionalPass:true,
        actualActor0And1HandleResolutionAndCurrentPoints:true,validPointsInSamePackedCellOrCommonFrame:true,
        freshStateAndEverySelectedPassNoExternalResetOrResultMutation:true,noReentrantCallbacksOrActorMutationBetween10And14:true});
      root.direct=direct.state;if(direct.distancePublication!==null)this.arthurUltimateDiagnostics.directPublications++;
      const advanced=root.graph.advance(root.rootMs,{rootState:()=>({controllerAdmitted:true,
        move9Result:root.publishedMove9,distance10Result:direct.distance10Result,
        conditionalTick14Delivered:direct.conditionalTick14Delivered,targetId:target&&!target.dead?target.id:null,tick18Delivered:step.tick18Delivered})});
      this.queueArthurUltimateDispatch(source,advanced.dispatches);
      if(advanced.diagnostics.some(d=>d.kind==='field-requested'))this.arthurUltimateFields.push({source:source.id,graph:root.graph,requestedMs:0});
      if(root.ended){root.graph.stopRoot();this.arthurUltimateDiagnostics.completedRoots++;return false;}return true;
    });
  }

  private updateArthurUltimateFields(snapshot:typeof this.arthurUltimateFields,deltaMs:number){
    for(const field of snapshot){
      const source=this.units.find(u=>u.id===field.source);if(!source){field.graph.stopField();continue;}
      field.requestedMs+=deltaMs;if(field.unsupported){if(field.requestedMs>5000)field.graph.stopField();continue;}
      const advanced=field.graph.advanceField(field.requestedMs,{
        admitUpdate:()=>({normalUpdateAdmitted:true,nonQueryCallbacksHandledSeparately:true,controllerAdmitted:true}),
        sourcePoseAtEnter:()=>({positionRaw:this.arthurUltimateRawPosition(source),forwardRaw:nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}))}),
        groundedBirth:sample=>{
          const born=nativeArthurUltimateFieldBirthPrepared(sample.sourcePose,{
            actualU1Track17SpawnBulletAndU1B1Track2SpawnObject3:true,actualChildSpawnObjectEnterAndGenerationValidActionActor0:true,
            actualStandardFreshContext1eaFalseAndNoInterveningOverride:true,actualObjectSpace0SourcePrimaryPhysicalPoseCommonIntegerFrame0:true,
            actualOmittedParentMinus1AndNoOptionalSpawnModifiers:true,actualMinus1ActorLookupReturnsInvalidGlobalHandle:true,
            noInterveningPoseProviderOrCallbackMutation:true},{selectedFrozenPrimaryRegistryFirstAndEnabledMaskOverride:true,
            frozenFullGridGeometryAndCandidateOrderResolved:true,sameIntegerFrame0PrimaryIdentityTransformAndWorldY0:true,noInterveningRegistryOrTransformMutation:true});
          return born.status==='resolved'?{positionRaw:born.positionRaw,forwardRaw:born.forwardRaw}:null;
        },
        queryEligible:()=>true,acceptedCandidateIds:(_track,sample)=>this.arthurUltimateFieldCandidates(source,sample.sector),damageBudget:()=>32,
      });
      if(advanced.status==='unsupported'){field.unsupported=advanced.diagnostics.find(d=>d.kind==='unsupported')?.reason??'unresolved-U1-field';this.arthurUltimateDiagnostics.unsupportedFields++;continue;}
      this.arthurUltimateDiagnostics.fieldQueries+=advanced.diagnostics.filter(d=>d.kind==='normal-query'&&d.workerInvoked).length;
      if(advanced.diagnostics.some(d=>d.kind==='field-born')){
        this.arthurUltimateDiagnostics.fieldBirths++;
        if(advanced.sector){const display=nativeDisplayLocalPoint(advanced.sector.positionRaw);this.areas.push({pos:sourceToSimulation(display),
          radius:Math.abs(sourceToSimulation({x:3.5,z:0}).x-sourceToSimulation({x:0,z:0}).x),team:source.team as Team,source:source.id,
          delay:0,duration:5,tick:0,damage:0,color:getHero('arthur').color,kind:'impact'});}
      }
      this.queueArthurUltimateDispatch(source,advanced.dispatches);
    }
    this.arthurUltimateFields=this.arthurUltimateFields.filter(field=>!field.graph.inspect().fieldEnded);
  }

  private setArthurUltimateControl(target:Unit,token:string,operation:'enter'|'leave'){
    const current=this.arthurUltimateControls.get(target.id)??new Set<string>();
    if(operation==='enter'){
      if(target.dead||target.immune>0)return;
      if(!current.has(token)){
        // Own ForbidMove precedes PickFly and uses the SAME counter1. Start
        // tracking before motion Enter, with no untracked prior contributions.
        let physical=this.arthurKnockupMotions.get(target);
        if(!physical&&!current.size&&!this.arthurKnockupUntrackedControl(target)){
          physical={actionId:0,state:createNativeArthurKnockupComposedState(),groundYRaw:0};this.arthurKnockupMotions.set(target,physical);
        }
        if(physical)physical.state=nativeArthurKnockupForbidMoveContributionPrepared(physical.state,{token,operation},{
          actual166390Or166300Or166310ForbidMoveCallback:true,ordinaryBTOnlyFalseNoOverride:true,validSameControllerNoObserverMutation:true}).state;
        current.add(token);this.arthurUltimateDiagnostics.controlEntries++;
      }
    }else if(current.delete(token)){
      const physical=this.arthurKnockupMotions.get(target);
      if(physical?.state.trackedForbidMoveTokens.includes(token))physical.state=nativeArthurKnockupForbidMoveContributionPrepared(physical.state,{token,operation},{
        actual166390Or166300Or166310ForbidMoveCallback:true,ordinaryBTOnlyFalseNoOverride:true,validSameControllerNoObserverMutation:true}).state;
      this.arthurUltimateDiagnostics.controlLeaves++;
      if(physical&&!physical.state.installed&&!physical.state.floatingF3&&!physical.state.trackedForbidMoveTokens.length)this.arthurKnockupMotions.delete(target);
    }
    if(current.size)this.arthurUltimateControls.set(target.id,current);else this.arthurUltimateControls.delete(target.id);
  }

  private applyArthurUltimateHurts(events:readonly BrowserArthurUltimateHurtEvent[]){
    for(const event of events){const source=this.units.find(u=>u.id===event.sourceId),target=this.units.find(u=>u.id===event.targetId);if(!target)continue;
      if(event.kind==='control'){this.setArthurUltimateControl(target,'hurt:'+event.actionId,event.operation);continue;}
      if(target.dead||!source||source.team===target.team)continue;
      if(event.kind==='behavior-request'){if(target.immune<=0){this.interruptCurrentSkill(target);target.animationName='Hit';target.animationSequence++;}continue;}
      const armor=this.magicalArmorStage(target,event.rawAmount,this.captureMagicPenetration(source));
      if(event.combineId===166300)this.arthurUltimateDiagnostics.appliedImpactHurts++;else this.arthurUltimateDiagnostics.appliedFieldHurts++;
      if(armor.damage>0)this.applyDamageAmount(source,target,armor.damage,3,this.captureOrdinaryLifesteal(source,1),event.combineId,1);
    }
  }

  private applyArthurKnockupEvents(events:readonly BrowserArthurKnockupEvent[]){
    for(const event of events){const target=this.units.find(u=>u.id===event.targetId);if(!target)continue;
      if(event.kind==='control-request'){this.setArthurUltimateControl(target,'knock:'+event.actionId,event.operation);continue;}
      if(event.kind==='unsupported'){this.arthurUltimateDiagnostics.unsupportedKnockups++;continue;}
      if(event.kind==='behaviour-request'){
        this.arthurUltimateDiagnostics.deferredStopRequests++;
        // Tick6 selects delayed mask0. Charged16603's authored AD windows
        // defer this request; ordinary roots have no AD contributor.
        if(!target.dead&&target.immune<=0)this.interruptCurrentSkill(target,true);
        continue;
      }
      if(event.kind==='flight-request'){
        const prior=this.arthurKnockupMotions.get(target);
        if(event.operation==='leave'){
          if(prior?.actionId===event.actionId){const left=nativeArthurKnockupComposedLeavePrepared(prior.state,{actualSourceEventLeaveDelivered:true,noCallbackMutation:true});prior.state=left.state;this.arthurUltimateDiagnostics.flightLeaves++;}
        }else{
          const ground=this.preparedArthurKnockupGround(target);
          if(ground===undefined){this.reportArthurKnockupUnavailable(target);continue;}
          const entered=nativeArthurKnockupComposedEnterPrepared(prior?.state??createNativeArthurKnockupComposedState(),{
            targetHandleValid:!target.dead,physicalReady:true,existingMotionCount:prior?.state.installed?1:0,
            currentPoint:this.arthurUltimateRawPosition(target),actualGroundYRaw:ground,actualPickFlyDurationMs:event.effectiveDurationMs??400},this.arthurKnockupPhysicalAdmission(event.effectiveDurationMs??400));
          if(entered.status==='installed'){this.arthurKnockupMotions.set(target,{actionId:event.actionId,state:entered.state,groundYRaw:ground});this.arthurUltimateDiagnostics.flightInstalls++;}
          else this.reportArthurKnockupUnavailable(target);
        }
        continue;
      }
      if(event.kind==='animation-request'&&event.operation==='enter'&&!target.dead&&target.immune<=0){target.animationName='Stun';target.animationSequence++;}
    }
  }

  private arthurKnockupPhysicalAdmission(pickFlyDurationMs=400){return{
    ...(pickFlyDurationMs===400?{actualSourceAcceptedUnmodified500And400Child:true as const}:{actualSourceAcceptedNativeRescaledPickFly:true as const}),ordinaryValidNonimmuneControllerAndPhysicalOwner:true,
    noOtherMotionsOrUntrackedController1Contributions:true,originalGroundedEntryFlatCommonFrameAndUnitFactor:true,
    actualF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true,noParameterFrameGravityVelocityHangOverrides:true,
    noCallbacksOrWorldCommitMutation:true,
  }as const;}

  private arthurKnockupUntrackedControl(target:Unit){return target.stun>0||target.forbidMove>0||
    this.ordinaryHeroBasicMoveBlocked(target)||this.chargedBasicMoveBlocked(target)|| (!!target.nativeJungleSpawnId&&!this.jungleCombat.canMove(this.jungleLifeId(target)))||!!this.houYiUltimateControls.get(target)?.size||
    !!this.arthurBasicControls.get(target)?.length||!!this.arthurSpinControls.get(target)?.model.blocksAbilities()||!!this.cinderControls.get(target)?.blocksAbilities()||this.arthurUltimateInputBlocked(target);}

  /** Qualified Game physical profile: initialized no-parent/common frame, flat
   * positive ground and all supported counter1 contributions tracked.
   * Existing airborne/replacement/unknown-height cases remain unavailable. */
  private preparedArthurKnockupGround(target:Unit):number|undefined{
    if(target.dead||target.immune>0||!this.arthurMarkActor(target.id)||this.arthurKnockupUntrackedControl(target))return;
    const controls=this.arthurUltimateControls.get(target.id)??new Set<string>(),prior=this.arthurKnockupMotions.get(target)?.state;
    if(controls.size!==(prior?.trackedForbidMoveTokens.length??0)||[...controls].some(token=>!prior?.trackedForbidMoveTokens.includes(token)))return;
    if(prior&&(prior.installed||prior.floatingF3))return;
    const p=this.arthurUltimateRawPosition(target),ground=nativeArthurFiveMapCoreGroundResult({positionRaw:[p.x,p.y,p.z]},{
      actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,
      entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,
      noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true,
    });
    if(ground.status!=='resolved'||!ground.callbackAccepted||ground.outputHeightRaw!==0||p.y!==ground.outputHeightRaw)return;
    return ground.outputHeightRaw;
  }

  private reportArthurKnockupUnavailable(target:Unit){const request=this.arthurKnockupRequests.get(target);if(request&&!request.unavailableReported){request.unavailableReported=true;this.arthurUltimateDiagnostics.physicalFlightUnavailable++;}}

  private advanceArthurKnockupPhysical(target:Unit,deltaMs:number){
    const motion=this.arthurKnockupMotions.get(target);if(!motion)return;
    if(target.dead){this.arthurKnockupMotions.delete(target);return;}
    if(!motion.state.installed&&!motion.state.floatingF3)return; // Retain pure Forbid counters until their exact Leaves.
    if(this.arthurKnockupUntrackedControl(target)){this.arthurUltimateDiagnostics.unsupportedFlightSteps++;return;}
    const wasFloating=motion.state.floatingF3;
    const step=nativeArthurKnockupComposedActorPrepared(motion.state,deltaMs,this.arthurUltimateRawPosition(target),motion.groundYRaw,this.arthurKnockupPhysicalAdmission(motion.state.pickFlyDurationMs??400));
    if(step.status==='unsupported'){this.arthurUltimateDiagnostics.unsupportedFlightSteps++;return;}
    motion.state=step.state;
    if(step.positionRequest){const display=nativeDisplayLocalPoint(step.positionRequest);target.pos=sourceToSimulation(display);target.nativeElevation=display.y;}
    if(wasFloating&&!motion.state.floatingF3){this.arthurUltimateDiagnostics.flightLandings++;
      if(!motion.state.trackedForbidMoveTokens.length)this.arthurKnockupMotions.delete(target);}
  }

  private advanceArthurUltimateHurts(deltaMs:number){
    const hurtFrame={resolveActor:(id:number)=>{
      const unit=this.units.find(u=>u.id===id),actor=this.arthurMarkActor(id);if(!unit||!actor)return;
      return{alive:!unit.dead,category:actor.category,maxHp:Math.trunc(unit.maxHp),sourceSlot3RawRank:unit.skillRanks[2],slot36:false};
    }};
    const knockupFrame={resolveTarget:(id:number)=>{
      const unit=this.units.find(u=>u.id===id);if(!unit)return;
      // Earlier delivered Tick6 can remove the current attack's ForbidMove.
      // The flight receiver validates the resulting state in callback order.
      return{alive:!unit.dead,forbidCallbacksAdmitted:unit.immune<=0,pickFly:'resolve-on-delivery' as const};
    }};
    // Selected hurt/knockup subset of the source's one sorted Action map.
    // Fresh successful activation registers synchronously; a fixed snapshot
    // prevents new requests from running during their creation pass. Each
    // family rechecks its current action/recipient before dispatch, including
    // cleanup caused by an earlier HP callback. Other families remain separate.
    for(const action of [...this.arthurUltimateActionOrder]){
      if(action.kind==='hurt')this.applyArthurUltimateHurts(this.arthurUltimateHurts.advance(deltaMs,hurtFrame,[action.actionId]));
      else this.applyArthurKnockupEvents(this.arthurKnockups.advanceActions(deltaMs,knockupFrame,[action.actionId]));
    }
    const hurts=new Set(this.arthurUltimateHurts.actionIds()),knockups=new Set(this.arthurKnockups.actionIds());
    this.arthurUltimateActionOrder=this.arthurUltimateActionOrder.filter(action=>(action.kind==='hurt'?hurts:knockups).has(action.actionId));
  }

  private registerArthurUltimateAction(kind:'hurt'|'knockup',actionId:number,deltaMs:number){
    // Explicit supported ordinary level initialization with no later d73
    // override. BuffContext's d73 gate is distinct from SpawnBullet's d72.
    const startup=nativeArthurOrdinaryBuffStartupPrepared(false,false,deltaMs,{
      actualOrdinaryActivationAfterRegistrationAndTargetListAppend:true,validSameActionAndUnmutatedFrameReceiver:true});
    if(startup.initialUpdateDeltaMs!==null)throw new Error('Selected ultimate contexts require non-immediate startup');
    const registration=nativeArthurSharedFreshActionRegistrationPrepared(this.arthurUltimateActionCounter,
      this.arthurUltimateActionOrder.map(action=>action.managerKey),{
        actualSameRootManagerOrdinaryFreshCreation:true,noReuseReentrancyOrMapMutation:true,noCounterWrapOrCollision:true});
    this.arthurUltimateActionCounter=registration.counter78After;
    this.arthurUltimateActionOrder.push({kind,actionId,managerKey:registration.managerKey});
  }

  private resetArthurUltimateGeneration(unit:Unit){
    this.arthurUltimateBindings.delete(unit);this.arthurUltimateRefunds=this.arthurUltimateRefunds.filter(r=>r.source!==unit.id);
    this.arthurUltimateRoots=this.arthurUltimateRoots.filter(cast=>{if(cast.source!==unit.id)return true;cast.root.graph.stopRoot();return false;});
    this.arthurUltimateFields=this.arthurUltimateFields.filter(field=>{if(field.source!==unit.id)return true;field.graph.stopField();return false;});
    this.applyArthurUltimateHurts(this.arthurUltimateHurts.removeTarget(unit.id));
    this.applyArthurUltimateHurts(this.arthurUltimateHurts.removeSource(unit.id));
    this.applyArthurKnockupEvents(this.arthurKnockups.removeTarget(unit.id));
    this.applyArthurKnockupEvents(this.arthurKnockups.removeSource(unit.id));
    this.arthurUltimateControls.delete(unit.id);
    this.arthurKnockupMotions.delete(unit);this.arthurKnockupRequests.delete(unit);
  }

  private updateArthurChargedRoots(deltaMs:number){
    this.arthurChargedRoots=this.arthurChargedRoots.filter(cast=>{
      const source=this.units.find(unit=>unit.id===cast.source),target=this.units.find(unit=>unit.id===cast.root.targetId),self=source?this.arthurSelf.get(source):undefined;
      // Chosen browser cancellation: source death cancels an unreleased root.
      // Missing/dead victim before first entry holds no invented Move11/null
      // fallback. Once entered, unconditional self ticks continue after death
      // of the victim. Delivered stops keep already accepted children separate.
      if(cast.root.ended){if(source)this.forgetHeroBasicOwner(source,cast.root);if(cast.selfToken)self?.cancelChargedRoot(cast.selfToken);return false;}
      if(!source||source.dead||(!cast.root.entered&&(!target||target.dead))){
        if(source)this.forgetHeroBasicOwner(source,cast.root);if(cast.selfToken)self?.cancelChargedRoot(cast.selfToken);this.arthurChargedDiagnostics.cancelledRoots++;return false;
      }
      const previousRootMs=cast.root.rootMs,step=advanceBrowserArthurChargedRoot(cast.root,deltaMs),effectiveActionDeltaMs=cast.root.rootMs-previousRootMs;
      if(step.animationRequested){source.basicAnimation=cast.root.animation;source.animationName='Spell1';source.animationSequence++;this.arthurChargedDiagnostics.rootAnimationRequests++;
        const owner=this.heroBasicOwners.get(source);if(owner?.root===cast.root)owner.animationSequence=source.animationSequence;}
      if(cast.selfToken)self?.sampleChargedRoot(cast.selfToken,cast.root.rootMs,deltaMs);
      if(step.firstPositive&&target&&!target.dead){
        // Stored track0 sees the prepared stable Unit ID as a valid actor1
        // handle. Dead/missing pre-entry actors use the cancellation policy.
        cast.query=BrowserArthurA4Query.create(nativeArthurA4TargetNullPrepared({pointerPresent:true,generationMatches:true},true));
      }
      if(!cast.motionUnsupported){
        const motion=cast.motion.advance(cast.root.rootMs,{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},
          target&&!target.dead?{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)}:null);
        this.arthurChargedDiagnostics.optimizedSearches+=motion.optimizedSearchInvocations;this.arthurChargedDiagnostics.optimizedProjectionSuccesses+=motion.optimizedProjectionSuccesses;this.arthurChargedDiagnostics.optimizedProjectionMisses+=motion.optimizedProjectionMisses;
        if(motion.status==='unsupported'){cast.motionUnsupported=motion.reason??'unresolved-Move12';this.arthurChargedDiagnostics.unsupportedMotion++;}
        else if(motion.positionRequest){
          const display=nativeDisplayLocalPoint(motion.positionRequest);source.pos=sourceToSimulation(display);source.nativeElevation=display.y;
          if(source.player)this.playerNavigation.reset();
          if(motion.status==='left')this.arthurChargedDiagnostics.motionLeaves++;else this.arthurChargedDiagnostics.motionSteps++;
        }
      }
      if(cast.query&&!cast.queryUnsupported){
        const result=cast.query.advance(cast.root.rootMs,{physicalPoseAtBirth:()=>({
          positionRaw:{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},
          forwardRaw:nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}))}),
          acceptedCandidateIds:sample=>this.arthurChargedQueryCandidates(source,sample.box)});
        if(result.status==='unsupported'){
          cast.queryUnsupported=result.diagnostics.find(d=>d.kind==='unsupported')?.reason??'unresolved-query';this.arthurChargedDiagnostics.unsupportedQueries++;
        }else{
          for(const diagnostic of result.diagnostics){
            if(diagnostic.kind==='object-born')this.arthurChargedDiagnostics.queryObjectsBorn++;
            if(diagnostic.kind==='object-ended')this.arthurChargedDiagnostics.queryObjectsEnded++;
            if(diagnostic.kind==='normal-query'&&diagnostic.workerInvoked){this.arthurChargedDiagnostics.queryWorkers++;this.arthurChargedDiagnostics.queryAcceptedTargets+=diagnostic.acceptedTargets;}
          }
          for(const dispatch of result.dispatches){this.arthurPendingRootCommands.push({source:source.id,target:dispatch.targetId,combineId:dispatch.combineId,route:'query'});this.arthurChargedDiagnostics.queryRequests++;}
        }
      }
      // Query18 runs after physical Move12 but before predicates29..31/direct
      //32..34. Tick predicates publish once; a false distance cannot be repaired
      // by later actor motion. Actual Action108 uses clamped current-old time.
      const actor=target&&!target.dead?this.arthurMarkActor(target.id):null;
      const types=actor?nativeArthurChargedTypePredicatesPrepared(actor.category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,sourceDefaultAggregateContextAndLiteralFlags:true}):null;
      const predicate=advanceNativeArthurPredicatesPrepared(cast.predicates,{rootMs:cast.root.rootMs,effectiveActionDeltaMs,
        move12Result:!cast.motionUnsupported&&cast.motion.inspect().completion.completed,
        computedSourceType29Result:!!target&&!target.dead,
        computedTargetType30Result:types?.target30??false,
        computedDistance31Result:!!target&&!target.dead&&nativeArthurChargedDistance31Prepared(this.movementRawPosition(source.pos),this.movementRawPosition(target.pos),{validResolvedSourceAndTargetHandles:true,samePackedCellOrBothCommonFrame:true,noTemplateOrParameterOverride:true})},
        {actualOriginalForwardPassAndEffectiveActionDelta:true,actualMove12ResultPublishedBeforePredicates:true,selectedPredicateTemplatesAreTickConditions:true,actualComputedResultsAndValidWrapperPublication:true,ordinaryFlagsDirtyResultsNoReentrantMutationOrExternalReset:true});
      cast.predicates=predicate.nextState;this.arthurChargedDiagnostics.directPublications+=predicate.publications.length;
      const direct=advanceNativeArthurDirectTracksPrepared(cast.direct,predicate.directInput,{actualOriginalForwardPassAndEffectiveActionDelta:true,actualPublishedPredicateResults:true,ordinaryEnabledTracksNoExpressionOrFlagOverrides:true,dirtyResultsAndNoReentrantCallbacksOrExternalTrackReset:true});cast.direct=direct.nextState;
      if(target&&!target.dead)for(const request of direct.requests)this.queueArthurChargedDirect(source,target,request.targetCombines);
      // A non-immediate stop queued by track4/5 leave permits the remaining
      // selected root pass. Drain here before another root update, preserving
      // commands/children already accepted by that pass.
      if(cast.root.stopQueued){this.finishChargedBasicInterrupt(source,cast.root);return false;}
      if(cast.root.ended){this.forgetHeroBasicOwner(source,cast.root);if(cast.selfToken)self?.releaseChargedRoot(cast.selfToken);this.arthurChargedDiagnostics.completedRoots++;return false;}
      return true;
    });
  }

  private arthurChargedAmountAtTick(tick:Readonly<BrowserArthurChargedPrimaryTick>){
    const source=this.units.find(unit=>unit.id===tick.sourceId);
    if(source?.heroId!=='arthur')throw new Error('Prepared Arthur primary source identity missing');
    if(tick.combineId===166101)return nativeArthurChargedBonusFromSlot1Prepared({rawSlotLevel:source.skillRanks[0],slotFlag36:false,slotFlagA4:false,
      actualSourceSlot1Resolved:true,unchangedRowNoGrowthOverrideAndSingleOverlay:true}).physicalBaseline;
    // Prepared Game snapshots: effective AD, source level baseline as base AD,
    // property36=0 and enabled global435. The complete property/snapshot writer
    // and optional damage hooks remain independent fidelity work.
    return nativeArthurChargedBasePacket({currentPhysicalAttack:Math.trunc(source.attack),basePhysicalAttack:getHeroLevelBaseline('arthur',source.level).attack,
      payloadD4:0,baseTermEnabled:true,actualGlobal435AndD4Resolved:true},{ordinaryUnchangedSourceRecord:true,resolvedOriginalGrowthAndSingleOverlay:true,
      noOptionalOrTargetAmountTerms:true,noSourceOrPayloadOverride:true});
  }

  private applyArthurChargedPrimary(events:readonly BrowserArthurChargedPrimaryDamage[]){
    for(const event of events){
      const source=this.units.find(unit=>unit.id===event.sourceId),target=this.units.find(unit=>unit.id===event.targetId);
      if(!source||!target||target.dead||source.team===target.team)continue;
      const critical=event.combineId===166100?this.captureOrdinaryCritical(source):undefined;
      const lifesteal=this.captureOrdinaryLifesteal(source);
      const amount=this.ordinaryCriticalAmount(source,target,event.rawAmount,critical,event.combineId);
      const armor=nativeArmorStage({amount,defense:Math.trunc(target.armor),targetLevel:target.level,
        flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      if(event.combineId===166101)this.arthurChargedDiagnostics.appliedBonusRequests++;else this.arthurChargedDiagnostics.appliedBaseRequests++;
      // Existing HP adapter consumes positive damage only. Preserve signed
      // normal-stage output without turning a negative extra-AD packet into
      // shield gain; native final clamps/output hooks remain unported.
      if(armor.damage>0)this.applyDamageAmount(source,target,armor.damage,0,lifesteal,event.combineId);
      if(event.combineId===166100&&!target.dead&&target.nativeUnitKey&&target.immune<=0&&this.arthurMarkActor(target.id)?.category==='ordinary-minion'){
        this.enterArthurBasicControl(target,event.actionMs,166100,event.actionId);
      }
    }
  }

  private applyArthurSilenceEvents(events:readonly BrowserArthurSilenceEvent[]){
    for(const event of events){
      if(event.kind!=='behaviour-request')continue;
      const target=this.units.find(unit=>unit.id===event.targetId);if(!target||target.dead)continue;
      const basic=this.heroBasicOwners.get(target),beam=this.angelaRBindings.get(target),sun=this.houYiUltimateBindings.get(target),leap=this.arthurUltimateBindings.get(target);
      const currentBeam=!!beam?.current&&beam.ownerLifeId===this.jungleLifeId(target);
      const sunRoot=sun?.current&&sun.ownerLifeId===this.jungleLifeId(target)?this.houYiUltimate.rootForCast(sun.castId):undefined;
      const leapRoot=leap?.current&&leap.ownerLifeId===this.jungleLifeId(target)?leap.root:undefined;
      const cinder=this.angelaCastBindings.get(target),cinderRoot=cinder?.current&&cinder.cast.ownerLifeId===this.jungleLifeId(target)?cinder.cast.root:undefined;
      const delayedRoot=cinderRoot??leapRoot??sunRoot;
      const nonbasic=currentBeam||!!delayedRoot;
      if(!basic&&!nonbasic)continue; // Other nonbasic producers are not yet admitted.
      const request=nativeArthurSilenceDelayedStopPrepared({activeSkillSlot:cinderRoot?browserAngelaCastProfile(cinderRoot.skillId).contextSlot:nonbasic?3:0,
        activeSkillHandleValid:nonbasic||!!basic&&!basic.root.ended,currentSlotHandleValid:true,
        delaySkillAbortAD:delayedRoot?.delayAD??(currentBeam?false:basic?.charged?.delayAD??false),pendingAC:delayedRoot?.pendingAC??(currentBeam?false:basic?.charged?.pendingAC??false)},
        {literalS1E9DelayStopMaskOne:true,actualResolvedControllerAndCommandDispatch:true,noReentrantMutation:true});
      if(request.abortRequest||request.outcome==='deferred')this.interruptCurrentSkill(target,true);
    }
  }

  private advanceArthurChargedPrimary(deltaMs:number){
    const frame={amountAtTick:(tick:Readonly<BrowserArthurChargedPrimaryTick>)=>this.arthurChargedAmountAtTick(tick)};
    this.applyArthurSilenceEvents(this.arthurSilence.advance(deltaMs));
    this.applyArthurChargedPrimary(this.arthurChargedPrimary.advance(deltaMs,frame));
    // Chosen browser phase: both old manager snapshots precede root commands.
    // Publish source per-route order without regrouping by combine kind. Rule2
    // decides physical admission; mark triggers/adds retain their FIFO order.
    const pending=this.arthurPendingRootCommands;this.arthurPendingRootCommands=[];
    for(const request of pending){
      const source=this.units.find(unit=>unit.id===request.source),target=this.units.find(unit=>unit.id===request.target);
      if(!source||!target||target.dead||source.team===target.team)continue;
      const combineId=request.combineId;
      if(combineId!=='legacy'&&this.angelaRBlocksCombine(target,combineId))continue;
      if(combineId===166120||combineId===166130)this.arthurMarks.request(combineId,source.id,target.id,deltaMs);
      else if(combineId===166300||combineId===166310)this.registerArthurUltimateAction('hurt',this.arthurUltimateHurts.request(combineId,source.id,target.id,deltaMs),deltaMs);
      else if(combineId===166390){const actionId=this.arthurKnockups.request(source.id,target.id,true,this.controlDurationMs(target,166390,500));this.arthurKnockupRequests.set(target,{actionId,unavailableReported:false});this.registerArthurUltimateAction('knockup',actionId,deltaMs);}
      else if(combineId===166190){
        const actor=this.arthurMarkActor(target.id);
        // Sample the recipient duration with neutral28/other source hooks. Preserve
        // the existing Game control-immunity pre-gate as a browser policy.
        if(actor&&target.immune<=0)this.applyArthurSilenceEvents(this.arthurSilence.request(source.id,target.id,deltaMs,actor.category,this.controlDurationMs(target,166190,1250)).events);
      }
      else if(combineId==='legacy'){this.arthurChargedDiagnostics.unknownTargetFallbacks++;this.dealDamage(source,target,source.attack*1.8,true);this.applyControl(target,'silence',UNC.silence);}
      else this.applyArthurChargedPrimary(this.arthurChargedPrimary.request(combineId,source.id,target.id,deltaMs,frame).events);
    }
  }

  private advanceArthurBasicControls(unit:Unit,deltaMs:number){
    for(const control of this.arthurBasicControls.get(unit)??[])control.model.advance(deltaMs);
  }

  private enterArthurBasicControl(target:Unit,deltaMs:number,combineId:166000|166100,actionId:number){
    // Both retained A1E1/S1E1 Forbid/Hit tracks follow their HP request. This
    // keeps the existing live-target/immunity policy; native abort hooks stay open.
    target.channel=0;target.basicAnimation=undefined;target.animationName='Hit';target.animationSequence++;
    const controls=this.arthurBasicControls.get(target)??[];
    controls.push({model:new BrowserHitControl(this.jungleLifeId(target),deltaMs,NATIVE_ARTHUR_BASIC.primaryDeclaredMs,()=>this.interruptCurrentSkill(target)),animationToken:target.animationSequence,combineId,actionId});
    this.arthurBasicControls.set(target,controls);this.arthurBasicDiagnostics.controlEnters++;
  }

  /** Actor-scoped inspection for equipment/duel tools; no inventory scan. */
  equipmentRecoveryState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);if(!unit)return;
    const healed=this.recoveryBySource.get(unit);
    return{physicalRateRaw:this.captureOrdinaryLifesteal(unit)?.rateRaw??0,magicalRateRaw:this.captureOrdinaryLifesteal(unit,1)?.rateRaw??0,
      healedPhysical:healed?.physical??0,healedMagical:healed?.magical??0};
  }

  equipmentHealingState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);if(!unit)return;
    const effect=this.equipmentHealingTargets.get(unit);
    return{enabled:(this.equipmentHealingSources.get(unit)??0)>0,percent35:this.equipmentHealingPercent(unit),
      effects:effect?.ownerLifeId===this.jungleLifeId(unit)?effect.inspect().effects:[]};
  }

  private equipmentHealingPercent(unit:Unit){
    const effect=this.equipmentHealingTargets.get(unit);
    return effect?.ownerLifeId===this.jungleLifeId(unit)&&!unit.dead?effect.healingPercent64():0;
  }

  private ordinaryHealingAmount(unit:Unit,nominal:number){
    return nativeHealingMinimum(nominal,nativeHealingWithPercent35(nominal,this.equipmentHealingPercent(unit)));
  }

  equipmentDoomsdayState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId),stats=unit&&this.doomsdayStats.get(unit);if(!unit||!stats)return;
    return{...stats,roots:this.equipmentDoomsday.get(unit)?.inspect()??null,pending:this.doomsdayChildren.filter(child=>child.source===unit).length};
  }

  equipmentSparkforgedState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId),stats=unit&&this.sparkforgedStats.get(unit);if(!unit||!stats)return;
    const model=this.equipmentSparkforged.get(unit),damage=this.sparkforgedChainStats.get(unit);
    return{...stats,roots:model?.flatState()??null,pending:this.sparkforgedChildren.filter(child=>child.source===unit&&child.childId===911358).length,
      ...(model?{chain:{...model.inspect(),damage:{...damage,pending:this.sparkforgedChildren.filter(child=>child.source===unit&&child.childId===911352).length},
        flights:this.sparkforgedFlights.filter(flight=>flight.source===unit).map(flight=>({sequence:flight.sequence,targetId:flight.target?.id??null,
          targetLifeId:flight.targetLifeId,currentMs:flight.currentMs,previousMs:flight.previousMs,position:flight.position?{...flight.position}:null,
          effectCount:flight.effectCount,history:[...flight.history].map(([id,count])=>({id,count})),stopped:flight.stopped}))}}:{})};
  }

  private equipmentProcCategory(combineId:number,slot:number){
    if(combineId===142900||combineId===166141)return 16;
    const override=BROWSER_EQUIPMENT_PROC_PROFILE.categoryOverrides[combineId]??BROWSER_DOOMSDAY_PROFILE.childCategories[combineId as DoomsdayChild]??(combineId===911358||combineId===911352?BROWSER_SPARKFORGED_PROFILE.categoryOverride:undefined);
    return override===undefined?undefined:override===-1?slot:override;
  }

  private requestSparkforgedChild(source:Unit,target:Unit,combineId:number,slot:number){
    if(source.dead||!source.heroId)return;
    const effect=this.equipmentSparkforged.get(source);if(!effect)return;
    if(this.equipmentProcCategory(combineId,slot)!==0)return;
    const stats=this.sparkforgedStats.get(source)!;
    effect.resetOwnerLife(this.jungleLifeId(source));
    const actorType=target.kind==='hero'?0:target.kind==='tower'||target.kind==='base'?2:1;
    effect.requestBasicHit({id:target.id,lifeId:this.jungleLifeId(target),actorType},this.equipmentStartupDelta(),
      request=>this.startSparkforgedFlight(source,request),()=>{
      // Original33 mask3/submask0 admits represented Hero0/Monster1 only.
      if(actorType===2){stats.filtered++;return;}
      this.sparkforgedChildren.push({source,target,targetLifeId:this.jungleLifeId(target),childId:911358,sequence:this.nextSparkforgedActionSequence++});stats.requested++;
    });
  }

  private advanceSparkforgedActions(deltaMs:number){
    for(const [unit,effect] of this.equipmentSparkforged){effect.resetOwnerLife(this.jungleLifeId(unit));effect.advanceActions(deltaMs);}
    if(deltaMs<=0)return;
    // Fixed shared snapshot of this equipment family's ordinary creation order.
    // New deferred damage children wait for the next pass, even when a flight
    // reaches during its immediate startup or this update. Other families keep
    // their existing explicit browser ordering; native global counters differ.
    const pending=this.sparkforgedChildren;this.sparkforgedChildren=[];
    const work=[...pending.map(child=>({sequence:child.sequence,child})),...this.sparkforgedFlights.map(flight=>({sequence:flight.sequence,flight}))].sort((a,b)=>a.sequence-b.sequence);
    for(const entry of work){
      if('flight' in entry)this.advanceSparkforgedFlight(entry.flight,deltaMs);
      else this.deliverSparkforgedChild(entry.child);
    }
    this.sparkforgedFlights=this.sparkforgedFlights.filter(flight=>!flight.stopped);
  }

  private sparkforgedRawPosition(unit:Unit):NativeRawPoint{return{...this.movementRawPosition(unit.pos),y:Math.round((unit.nativeElevation??0)*1000)|0};}

  private startSparkforgedFlight(source:Unit,request:SparkforgedBounceRequest){
    const stats=this.sparkforgedChainStats.get(source)!,target=this.units.find(unit=>unit.id===request.target.id);
    // The ordinary item chain starts on mask3 targets. A separately armed
    // mask0 listener can request an organ, but that arrival/controller branch
    // is outside the represented bridge and consumes its request without HP.
    if(!target||request.target.lifeId!==this.jungleLifeId(target)||request.target.actorType===2){stats.discardedFlights++;return;}
    const flight:SparkforgedFlight={sequence:this.nextSparkforgedActionSequence++,source,target,targetLifeId:request.target.lifeId,
      cache:null,cacheLifeId:null,currentMs:0,previousMs:0,position:null,effectCount:0,history:new Map(),stopped:false};
    this.sparkforgedFlights.push(flight);this.advanceSparkforgedFlight(flight,request.initialDeltaMs);
  }

  private finishSparkforgedFlight(flight:SparkforgedFlight){
    if(flight.stopped)return;
    flight.stopped=true;this.sparkforgedChainStats.get(flight.source)!.flightsEnded++;
  }

  private advanceSparkforgedFlight(flight:SparkforgedFlight,deltaMs:number){
    if(flight.stopped||deltaMs<=0)return;
    const {source,target}=flight,stats=this.sparkforgedChainStats.get(source)!;
    flight.currentMs+=deltaMs;
    if(flight.currentMs>SPARK_CHAIN.motionDurationMs||!this.units.includes(source)||!target||!this.units.includes(target)||flight.targetLifeId!==this.jungleLifeId(target)){
      this.finishSparkforgedFlight(flight);return;
    }
    if(!flight.position){flight.position=this.sparkforgedRawPosition(source);stats.flightsStarted++;}
    const step=nativeSparkforgedBounceStepPrepared(flight.position,this.sparkforgedRawPosition(target),flight.previousMs,flight.currentMs);
    // Same requested-point publication policy as the existing ordinary
    // projectile adapters; native collision/terrain receivers remain separate.
    flight.position=step.position;flight.previousMs=step.previousMs;
    if(!step.reached)return;
    flight.effectCount++;flight.history.set(target.id,(flight.history.get(target.id)??0)+1);
    this.sparkforgedChildren.push({source,target,targetLifeId:this.jungleLifeId(target),childId:911352,sequence:this.nextSparkforgedActionSequence++});stats.requested++;
    if(flight.effectCount>=SPARK_CHAIN.maxEffectCount){this.finishSparkforgedFlight(flight);return;}
    const center=flight.cache&&this.units.includes(flight.cache)&&flight.cacheLifeId===this.jungleLifeId(flight.cache)?this.sparkforgedRawPosition(flight.cache):flight.position;
    // Explicit browser scene provider: current enemy list order, common frame,
    // absent search shape and neutral optional controller/buff-filter terms.
    // Immune targets remain candidates; failed child damage still spends a hop.
    const candidates=this.units.filter(unit=>this.isEnemyOf(source,unit)).map(unit=>({unit,id:unit.id,
      actorType:(unit.kind==='hero'?0:unit.kind==='tower'||unit.kind==='base'?2:1) as 0|1|2,
      position:this.sparkforgedRawPosition(unit),hitCount:flight.history.get(unit.id)??0,rejected:false}));
    const next=nativeSparkforgedCandidatePrepared(center,candidates)?.unit??null;
    flight.target=next;flight.targetLifeId=next?this.jungleLifeId(next):null;flight.cache=next;flight.cacheLifeId=flight.targetLifeId;
    // No unused travel is carried into a second arrival. Empty selection
    // clears the destination; next Process deactivates it, matching the source.
  }

  private deliverSparkforgedChild(child:typeof this.sparkforgedChildren[number]){
    const {source,target}=child,stats=child.childId===911358?this.sparkforgedStats.get(source)!:this.sparkforgedChainStats.get(source)!;
    if(target.dead||target.immune>0||child.targetLifeId!==this.jungleLifeId(target)){stats.discarded++;return;}
    // Browser presentation bridge: a delivered352 starts one fresh500ms E3
    // beam. Source actor/current recipient stay distinct. This uses the Game
    // child drain clock; native global receiver scheduling remains unobserved.
    if(child.childId===911352)this.sparkforgedBeams.push({sequence:child.sequence,source,target,targetLifeId:child.targetLifeId,startedMs:this.logicalElapsedMs});
    const sourceLevel=source.level,raw=child.childId===911358?nativeSparkforgedAmountPrepared(sourceLevel):nativeSparkforgedBounceAmountPrepared(sourceLevel);
    const faded=nativeSparkforgedInheritedFadePrepared(raw,BROWSER_SPARKFORGED_PROFILE.inheritedExtraEffectFactor);
    const armor=this.magicalArmorStage(target,faded,this.captureMagicPenetration(source));
    const postArmor=nativeSparkforgedPostArmorPrepared(armor.damage),before=target.hp;
    this.applyDamageAmount(source,target,postArmor,0,this.captureOrdinaryLifesteal(source,1),child.childId,NATIVE_DAMAGE_TYPE.magical,{suppressEquipmentProcs:true});
    const hpDamage=Math.max(0,before-target.hp);stats.delivered++;stats.hpDamage+=hpDamage;
    stats.latest={sourceLevel,raw,postArmor,hpDamage};
  }

  private requestDoomsdayChildren(source:Unit,target:Unit,combineId:number,slot:number){
    if(source.dead||!source.heroId)return;
    const effect=this.equipmentDoomsday.get(source);if(!effect)return;
    if(this.equipmentProcCategory(combineId,slot)!==0)return;
    const stats=this.doomsdayStats.get(source)!;
    for(const root of effect.registeredRoots()){
      this.doomsdayChildren.push({source,target,targetLifeId:this.jungleLifeId(target),childId:root.childId});stats.requested++;
    }
  }

  private doomsdayExtraMaxHealth(target:Unit){
    // Ordinary configured NPCs currently have no bonus-HP modifier: their
    // unchanged Total and Base are equal. Hero Base includes current growth.
    if(!target.heroId)return 0;
    let base=this.doomsdayBaseHealth.get(target);
    if(!base||base.level!==target.level){base={level:target.level,health:getHeroLevelBaseline(target.heroId,target.level).health};this.doomsdayBaseHealth.set(target,base);}
    return(Math.trunc(target.maxHp)-Math.trunc(base.health))|0;
  }

  private advanceDoomsdayActions(deltaMs:number){
    for(const effect of this.equipmentDoomsday.values())effect.advanceActions(deltaMs);
    if(deltaMs<=0||!this.doomsdayChildren.length)return;
    // A fixed manager snapshot: children born during later impacts wait for
    // the next positive Action pass. Sale/death does not retract queued hits.
    const pending=this.doomsdayChildren;this.doomsdayChildren=[];
    for(const child of pending){
      const {source,target,childId}=child,stats=this.doomsdayStats.get(source)!;
      if(target.dead||target.immune>0||child.targetLifeId!==this.jungleLifeId(target)){stats.discarded++;continue;}
      if(target.kind==='tower'||target.kind==='base'){stats.filtered++;continue;}
      const sourceLevel=source.level,extraMaxHP=this.doomsdayExtraMaxHealth(target),raw=nativeDoomsdayAmountPrepared(childId,sourceLevel,extraMaxHP);
      const faded=nativeDoomsdayInheritedFadePrepared(raw,BROWSER_DOOMSDAY_PROFILE.inheritedExtraEffectFactor);
      const armor=nativeArmorStage({amount:faded,defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      const postArmor=nativeDoomsdayPostArmorPrepared(armor.damage),before=target.hp;
      // Actual fn33 child flag becomes Hurt138. Zero coefficients/mode0 with
      // neutral skill-critical38 exclude ordinary leech/equipment criticals.
      this.applyDamageAmount(source,target,postArmor,0,undefined,childId,NATIVE_DAMAGE_TYPE.physical,
        {suppressEquipmentProcs:true,monsterDamageCap:childId===911261?BROWSER_DOOMSDAY_PROFILE.monsterDamageCap:0});
      const hpDamage=Math.max(0,before-target.hp);stats.delivered++;stats.hpDamage+=hpDamage;
      stats.latest={childId,sourceLevel,extraMaxHP,raw,postArmor,hpDamage};
    }
  }

  private applyEquipmentHealingProc(source:Unit,target:Unit,combineId:number,slot:number){
    // Prepared ordinary138=false caller, valid live hero holders/recipient,
    // no target immunity or other fn33 filters. Nonhero buff admission remains
    // separate. Equipment ownership is sampled at impact, not release.
    if(source.dead||!source.heroId||!target.heroId||!(this.equipmentHealingSources.get(source)??0))return;
    const category=this.equipmentProcCategory(combineId,slot);if(category===undefined)return;
    const mask=1<<category;
    const child=mask&(BROWSER_EQUIPMENT_PROC_PROFILE.rootMasks[911300]??0)?911301:
      mask&(BROWSER_EQUIPMENT_PROC_PROFILE.rootMasks[911302]??0)?911303:undefined;
    if(!child)return;
    let effect=this.equipmentHealingTargets.get(target);
    if(!effect||effect.ownerLifeId!==this.jungleLifeId(target)){
      effect=new BrowserEquipmentHealing(this.jungleLifeId(target));this.equipmentHealingTargets.set(target,effect);
    }
    effect.request(child,source.id,this.equipmentProcDeltaMs);
  }

  private advanceEquipmentHealingActions(deltaMs:number){
    for(const effect of this.equipmentHealingTargets.values())effect.advance(deltaMs);
  }

  private publishEquipmentMagicPenetration(unit:Unit,count=this.equipmentMagicalPierce.get(unit)?.count??0){
    const flat=this.equipmentArcaneBoots.get(unit)?.flatPenetration()??0,percent=count>0?BROWSER_PERCENT_PIERCE_PROFILE.amountRaw:0;
    if(!flat&&!percent){this.equipmentMagicalPierce.delete(unit);return;}
    const previous=this.equipmentMagicalPierce.get(unit)?.snapshot;
    this.equipmentMagicalPierce.set(unit,{count,snapshot:previous?.flat===flat&&previous.percent===percent?previous:{flat,percent}});
  }

  equipmentArcaneBootsState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);return unit?this.equipmentArcaneBoots.get(unit)?.inspect():undefined;
  }

  private equipmentStartupDelta(){return this.paused?0:this.equipmentFrameDeltaMs;}

  private prepareSavantOwner(unit:Unit){
    if(this.equipmentSavantWrath.has(unit))return;
    const extra54=unit.inventory.reduce((sum,id)=>(sum+nativeOrdinaryEquipmentStatDelta(getEquipment(id)?.native.raw.dwMagicAttack??0,1))|0,0);
    // Admit the existing integer power basis before the first Savant transaction.
    // Raw equipment stays separate; effective power is never divided/inverted.
    this.equipmentSavantWrath.set(unit,{model:new BrowserSavantWrath(true),baseRaw:(Math.trunc(unit.power)-extra54)|0,extra54});
  }

  private publishSavantPower(unit:Unit,state:{model:BrowserSavantWrath;baseRaw:number;extra54:number}){
    unit.power=nativeSavantMagicalAttackPrepared({baseRaw:state.baseRaw,extra54:state.extra54,finalRatio68:state.model.finalRatio68(),upper6c:BROWSER_SAVANT_WRATH_PROFILE.upper6c},true);
  }

  equipmentSavantState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId),state=unit&&this.equipmentSavantWrath.get(unit);
    return unit&&state?{...state.model.inspect(),baseRaw:state.baseRaw,extra54:state.extra54,effectivePower:unit.power}:undefined;
  }

  equipmentEternityState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId),effect=unit&&this.equipmentEternityBlade.get(unit);if(!unit?.heroId||!effect)return;
    const row=BROWSER_CRITICAL_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169];
    return{...effect.inspect(),bonusRaw:nativeEternityCriticalEffectPrepared(row.effectBaseRaw,effect.flat58(),effect.convertedEffect(),BROWSER_CRITICAL_PROFILE.effectUpper,true)};
  }

  equipmentFortitudeState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);return unit?this.equipmentFortitudeBoots.get(unit)?.inspect():undefined;
  }

  equipmentResistanceState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);return unit?this.equipmentResistanceBoots.get(unit)?.inspect():undefined;
  }

  equipmentControlState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);return unit?{stunned:this.isStunned(unit),silenced:this.isSkillSilenced(unit)}:undefined;
  }

  private controlDurationMs(unit:Unit,combineId:number,nominalMs:number){
    const selected=BROWSER_RESISTED_CONTROL_DURATIONS[combineId];
    // Other source effects (damage/camera, for example) have separate gates.
    if(selected===undefined)return nominalMs;
    if(selected!==nominalMs)throw new Error('Selected source control duration mismatch');
    const reduction=this.equipmentResistanceBoots.get(unit)?.controlReduction17()??0;
    if(!reduction)return nominalMs;
    return nativeControlDurationPrepared({durationMs:nominalMs,controlReduction17:reduction,effectType:2,clearRule:0,effectSubType:0},
      {effectiveProperty28Zero:true,ordinarySourceSetupAndNoOtherDurationModifiers:true});
  }

  private restoreArcaneBootsMana(unit:Unit,phase:0|1){
    // Browser inventory survives death. Its clocks continue, with dead-owner
    // requests suppressed and no catch-up on revival. This is a host policy.
    if(unit.dead||!unit.heroId)return;
    const resourceKind=BROWSER_MANA_REGENERATION_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169].energyType;
    const request=nativeRecoveryManaRequestPrepared({currentMana:Math.trunc(unit.mana),maximumMana:Math.trunc(unit.maxMana),
      calculationType:BROWSER_ARCANE_BOOTS_PROFILE.manaCalculationType,amount:BROWSER_ARCANE_BOOTS_PROFILE.manaAmount,phase,
      resourceKind,resolvedConfigKind:BROWSER_ARCANE_BOOTS_PROFILE.manaResourceKind},
      {actualFunction58AndLiteralParameters:true,validTargetAndResourceHandles:true,noOtherAmountTermsOrParameterOverrides:true,neutralEnergyPreSetterHooks:true});
    if(request)unit.mana=Math.min(Math.trunc(unit.maxMana),Math.max(0,request.desiredMana));
  }

  private advanceArcaneBootsActions(deltaMs:number){
    // Only actual owners are scheduled: no inventory scan or per-tick snapshots.
    for(const [unit,effect] of this.equipmentArcaneBoots)
      if(effect.advanceActions(deltaMs))this.publishEquipmentMagicPenetration(unit);
  }

  equipmentPenetrationState(unitId=this.player.id){
    const unit=this.equipmentOwner(unitId);if(!unit)return;
    const snapshot=this.captureMagicPenetration(unit);
    return{magicalFlat:snapshot?.flat??0,magicalPercent:snapshot?.percent??0};
  }

  private captureMagicPenetration(source:Unit){return this.equipmentMagicalPierce.get(source)?.snapshot;}

  private magicalArmorStage(target:Unit,amount:number,snapshot:MagicPenetrationSnapshot|undefined){
    return nativeArmorStage({amount,defense:Math.trunc(target.magicArmor),targetLevel:target.level,
      flatPenetration:snapshot?.flat??0,percentPenetrationBasisPoints:snapshot?.percent??0,damageType:NATIVE_DAMAGE_TYPE.magical});
  }

  private captureOrdinaryLifesteal(source:Unit,damageType:0|1=0):NativePreparedLifestealSnapshot|undefined{
    if(!source.heroId)return;
    const extra54=(damageType===0?this.equipmentLifestealExtra54:this.equipmentMagicalLifestealExtra54).get(source)??0;if(extra54===0)return;
    const profile=damageType===0?BROWSER_PHYSICAL_LIFESTEAL_PROFILE:BROWSER_MAGICAL_LIFESTEAL_PROFILE;
    const rateRaw=nativeOrdinaryEquipmentPropertyPrepared({baseRaw:profile.baseRaw,extra54,upper6c:profile.upperRaw},true);
    return rateRaw>0?{rateRaw}:undefined;
  }

  private applyOrdinaryLifesteal(source:Unit,target:Unit,stageDamage:number,snapshot:NativePreparedLifestealSnapshot,combineId:number,damageType:0|1){
    if(source.dead||!source.heroId||target.kind==='tower'||target.kind==='base')return;
    const configuredMonster=target.kind==='minion'&&target.nativeUnitKey!==undefined||target.kind==='monster'&&target.nativeJungleKey!==undefined;
    if(!target.heroId&&(!configuredMonster||!this.basicTargetInputs(target)))return;
    const coefficients:Readonly<Partial<Record<number,{hurt118:number;hurt11C:number}>>>=damageType===0?BROWSER_PHYSICAL_LIFESTEAL_PROFILE.coefficients:BROWSER_MAGICAL_LIFESTEAL_PROFILE.coefficients;
    const row=coefficients[combineId]??(damageType===NATIVE_DAMAGE_TYPE.magical&&(combineId===911358||combineId===911352)?BROWSER_SPARKFORGED_PROFILE.lifesteal:undefined);if(!row)return;
    // Browser preparation: execution selector0, Property25/26/47=0, no recovery
    // hooks or redirect; Property35 comes from the selected item children.
    // Other recovery modifiers are zero; source snapshot timing follows the existing
    // damage amount. Hero selector production remains unbound in the source.
    // Basis is post-shield damage, before final HP: overkill is not subtracted.
    const nominal=nativeOrdinaryLifestealPrepared({stageDamage:Math.trunc(stageDamage),rateRaw:snapshot.rateRaw,allVamp47:0,
      coefficient118:row.hurt118,coefficient11c:row.hurt11C,selector12c:0,targetKind:target.kind==='hero'?0:1,sourceInhibit308:0,sourceValid:true},true);
    const amount=this.ordinaryHealingAmount(source,nominal);
    if(amount<=0)return;
    const previous=source.hp;
    source.hp=nativeLifestealHPPrepared({currentHP:Math.trunc(source.hp),maximumHP:Math.trunc(source.maxHp),amount,state:4,positiveInhibit32c:0},true);
    const appliedHealth=source.hp-previous;
    const diagnostics=damageType===0?this.lifestealDiagnostics:this.magicalLifestealDiagnostics;
    diagnostics.requests++;diagnostics.appliedHealth+=appliedHealth;
    let recovered=this.recoveryBySource.get(source);if(!recovered){recovered={physical:0,magical:0};this.recoveryBySource.set(source,recovered);}
    if(damageType===0)recovered.physical+=appliedHealth;else recovered.magical+=appliedHealth;
    diagnostics.latest={sourceId:source.id,targetId:target.id,combineId,rateRaw:snapshot.rateRaw,coefficientRaw:row.hurt118,stageDamage:Math.trunc(stageDamage),amount,appliedHealth};
    if(appliedHealth>0)this.floaters.push({pos:{...source.pos},text:`+${Math.round(appliedHealth)}`,color:'#85e8a2',life:.8});
  }

  private ordinaryCriticalRate(source:Unit){
    if(!source.heroId)return 0;
    const row=BROWSER_CRITICAL_PROFILE.rows[getHero(source.heroId).officialId as 142|166|169],extra54=this.equipmentCriticalExtra54.get(source)??0;
    if(row.rateBaseRaw===0&&extra54===0)return 0;
    return nativeOrdinaryCriticalPropertyPrepared({baseRaw:row.rateBaseRaw,extra54,upper6c:0},true);
  }

  private captureOrdinaryCritical(source:Unit):NativePreparedCriticalSnapshot|undefined{
    if(!source.heroId)return;
    const rateRaw=this.ordinaryCriticalRate(source);if(rateRaw===0)return;
    const row=BROWSER_CRITICAL_PROFILE.rows[getHero(source.heroId).officialId as 142|166|169],effect=this.equipmentEternityBlade.get(source);
    return{rateRaw,bonusRaw:effect?nativeEternityCriticalEffectPrepared(row.effectBaseRaw,effect.flat58(),effect.convertedEffect(),BROWSER_CRITICAL_PROFILE.effectUpper,true):
      nativeOrdinaryCriticalPropertyPrepared({baseRaw:row.effectBaseRaw,extra54:0,upper6c:BROWSER_CRITICAL_PROFILE.effectUpper},true)};
  }

  private ordinaryCriticalAmount(source:Unit,target:Unit,amount:number,snapshot:NativePreparedCriticalSnapshot|undefined,combineId:number){
    // Selected mode1 hero packets with neutral keyed rate/resistance and no
    // forced flags, event hooks or additional status overrides. Snapshots use
    // the same explicit browser phase as the existing physical amount.
    // Mode0 reads SkillCritRate38, prepared0, rather than equipment Property6.
    if(!snapshot||!source.heroId||BROWSER_CRITICAL_PACKET_MODES[combineId]!==1)return amount;
    // Organ virtual80 installs immunity11. These source packets have no
    // immunity11 exemption, so the native filter rejects before drawing RNG.
    if(target.kind==='tower'||target.kind==='base')return amount;
    const configuredMonster=target.kind==='minion'&&target.nativeUnitKey!==undefined||target.kind==='monster'&&target.nativeJungleKey!==undefined;
    if(!target.heroId&&(!configuredMonster||!this.basicTargetInputs(target)))return amount;
    // Browser uniform RNG is seedable by SimulationSession. Native generator
    // consumption/sequence is unbound; zero-rate packets retain no-draw policy.
    const randomReturnedU16=Math.floor(Math.random()*10000);
    const critical=nativeOrdinaryCriticalRollPrepared({rateRaw:snapshot.rateRaw,resistanceRaw:0,randomReturnedU16},true);
    const after=critical?nativeOrdinaryCriticalDamagePrepared(amount,snapshot.bonusRaw,true):amount;
    this.criticalHitDiagnostics.rolls++;if(critical)this.criticalHitDiagnostics.hits++;
    this.criticalHitDiagnostics.latest={sourceId:source.id,targetId:target.id,combineId,...snapshot,randomReturnedU16,critical,before:amount,after};
    return after;
  }

  private advanceArthurBasicHurts(deltaMs:number){
    const events=this.arthurBasicHurts.advance(deltaMs,hurt=>{
      const target=this.units.find(u=>u.id===hurt.target);if(!target||target.dead||this.jungleLifeId(target)!==hurt.targetLife)return false;
      if(hurt.consumed)return true; // An accepted target reaction outlives its source.
      const source=this.units.find(u=>u.id===hurt.source);
      return !!source&&source.team!==target.team&&this.jungleLifeId(source)===hurt.sourceLife;
    });
    for(const hurt of events){
      const source=this.units.find(u=>u.id===hurt.source),target=this.units.find(u=>u.id===hurt.target);
      if(!source||!target||target.dead||source.team===target.team)continue;
      const armor=nativeArmorStage({amount:this.ordinaryCriticalAmount(source,target,hurt.amount,hurt.critical,166000),defense:Math.trunc(target.armor),targetLevel:target.level,
        flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      this.applyDamageAmount(source,target,armor.damage,0,hurt.lifesteal,166000);this.arthurBasicDiagnostics.appliedPrimaryHurts++;
      // Literal A1E1 filter admits ordinary lane units, excludes heroes/organs.
      // This browser selects unchanged nominal500, no control-duration modifier
      // and rule3/max1 contexts; native abort callbacks remain open.
      const category=this.arthurMarkActor(target.id)?.category;
      if(!target.dead&&category&&target.immune<=0&&nativeArthurChargedTypePredicatesPrepared(category,{
        ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,sourceDefaultAggregateContextAndLiteralFlags:true}).basePacketControlFilter){
        this.enterArthurBasicControl(target,deltaMs,166000,hurt.actionId);
      }
    }
  }

  private updateArthurBasicActions(deltaMs:number){
    this.arthurBasicCasts=this.arthurBasicCasts.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source);if(!source||source.dead)return false;
      if(cast.action.ended){this.forgetHeroBasicOwner(source,cast.action);return false;}
      const action=cast.action,result=advanceBrowserArthurBasicAction(action,deltaMs);
      if(action.unsupported){this.arthurBasicDiagnostics.unsupportedRoots++;this.forgetHeroBasicOwner(source,action);return false;}
      const branch=action.skillId===16600?'basic16600':'basic16601',profile=NATIVE_ARTHUR_QUERY_BOXES[branch];
      if(result.birthRequested){
        const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
        const center=nativeArthurQueryBirthPrepared(branch,{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward,{
          selectedOriginalBranchAndDefaults:true,actualActionActor0PhysicalPoseAtEnter:true,ordinaryObjectSpace0AndNoContext1eaOverride:true,integerCommonCellZero:true});
        action.box={centerRaw:center,forwardRaw:forward};
      }
      if(result.queryWorkerInvoked){
        this.arthurBasicDiagnostics.queryWorkers++;
        const target=this.units.find(u=>u.id===action.targetId),shape=target&&this.arthurBasicSphereConfig(target),box=action.box;
        // Explicit browser query policy: the selected stable victim only.
        // Native enumeration/RNG/vision and other candidate acceptance are not
        // inferred from these exact configured narrowphase calculations.
        if(target&&!target.dead&&target.team!==source.team&&shape&&box&&!this.structureProtected(target)){
          const overlaps=nativeArthurBoxSphere3DPrepared(branch,{boxCenterRaw:box.centerRaw,
            sphereCenterRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)+shape.centerRaw[1]},
            rightAxisRaw:{x:box.forwardRaw.z,y:0,z:-box.forwardRaw.x},upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:box.forwardRaw,
            halfExtentsRaw:profile.halfExtentsRaw,boxBoundRaw:profile.boundRaw,effectiveSphereRadiusRaw:shape.browserRadiusRaw,
            installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
          if(overlaps){
            const amount=nativeArthurBasicAmountPrepared({physicalAttackSnapshot:Math.max(0,Math.trunc(source.attack)),attackIntensitySnapshot:0,attackIntensityEnabled:true},{
              original166000SingleOverlay:true,ordinaryNoSplitOrOptionalTerms:true,actualSnapshotValuesAndHurtFlagAdmitted:true});
            const critical=this.captureOrdinaryCritical(source),lifesteal=this.captureOrdinaryLifesteal(source);
            this.arthurBasicHurts.request({source:source.id,target:target.id,sourceLife:this.jungleLifeId(source),targetLife:this.jungleLifeId(target),amount,...(critical?{critical}:{}),...(lifesteal?{lifesteal}:{})});this.arthurBasicDiagnostics.acceptedVictims++;
            this.arthurMarks.request(166130,source.id,target.id,deltaMs);
          }
        }
      }
      if(action.ended)this.forgetHeroBasicOwner(source,action);return !action.ended;
    });
  }

  private releaseOrdinaryBasicCasts(deltaMs:number){
    const created=new Set<Projectile>();
    this.ordinaryBasicCasts=this.ordinaryBasicCasts.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source),target=this.units.find(u=>u.id===cast.target);
      if(!source||source.dead||cast.ended){if(source)this.forgetHeroBasicOwner(source,cast);return false;}
      // Parent completion and accepted child ownership are independent. The
      // existing victim/life policy cancels only an unreleased request here.
      if(!cast.released&&(!target||target.dead||source.team===target.team)){cast.ended=true;this.forgetHeroBasicOwner(source,cast);return false;}
      if(cast.deferFirstUpdate){cast.deferFirstUpdate=false;return true;}
      const requested=nativeBasicActionClockStep(cast.rootMs,deltaMs,cast.rate);cast.rootMs=Math.min(requested,cast.durationMs);
      if(!cast.released&&cast.rootMs>NATIVE_ORDINARY_BASIC_ATTACK_INPUTS[cast.skillId].releaseActionMs){
        cast.released=true;
        // Strengthening changes the released child, not the ordinary root.
        // Function113 is sampled now, independently of entry animation.
        if(cast.skillId===16900&&this.houYiStrengthened(source)){
          const critical=this.captureOrdinaryCritical(source),lifesteal=this.captureOrdinaryLifesteal(source),magicLifesteal=this.captureOrdinaryLifesteal(source,1),magicPierce=this.captureMagicPenetration(source);
          this.houYiStrengthenedFanouts.push({source:source.id,target:target!.id,localMs:0,attackSnapshot:Math.max(0,Math.trunc(source.attack)),magicSnapshot:Math.max(0,Math.trunc(source.power)),...(critical?{critical}:{}),...(lifesteal?{lifesteal}:{}),...(magicLifesteal?{magicLifesteal}:{}),...(magicPierce?{magicPierce}:{})});
        }else{
          // Prepared snapshot phase is release; this browser has no property36
          // contribution or optional modifiers. Native snapshot phase is unjoined.
          const amount=nativeOrdinaryBasicAmount(cast.skillId===14200?142000:169000,{physicalAttackSnapshot:Math.max(0,Math.trunc(source.attack)),attackIntensitySnapshot:0,
            hurtComponentAttackIntensityEnabled:true,originalSourceRecord:true,ordinaryNoSplit:true,noOptionalTermsOrHooks:true,singleUnmodifiedOverlay:true});
          // Actor2 is born on the child's first chosen manager pass, not at root
          // release. Pending children are excluded from the render layer.
          const critical=this.captureOrdinaryCritical(source),lifesteal=this.captureOrdinaryLifesteal(source);
          this.fireProjectile(source,target!.pos,amount.rawBeforeModifiers,{pos:{...source.pos},velocity:{x:0,y:0},nativeBasicPending:{rootId:cast.rootId,targetId:target!.id},...(critical?{nativeCritical:critical}:{}),...(lifesteal?{nativeLifesteal:lifesteal}:{}),life:NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS[cast.skillId].declaredChildMs/1000,damageType:NATIVE_DAMAGE_TYPE.physical});
          created.add(this.projectiles[this.projectiles.length-1]);
        }
      }
      cast.ended=requested>cast.durationMs;
      if(cast.ended)this.forgetHeroBasicOwner(source,cast);return !cast.ended;
    });
    return created;
  }

  private releaseHouYiS1Casts(deltaMs:number){
    const created=new Set<Projectile>();
    this.houYiS1Casts=this.houYiS1Casts.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source),target=this.units.find(u=>u.id===cast.target);
      if(!source||source.dead||cast.ended){if(source)this.forgetHeroBasicOwner(source,cast);return false;}
      const targetValid=!!target&&!target.dead&&source.team!==target.team;
      if(!targetValid){cast.queryCancelled=true;cast.query=undefined;if(!cast.mainReleased){cast.ended=true;this.forgetHeroBasicOwner(source,cast);return false;}}
      const requested=nativeBasicActionClockStep(cast.rootMs,deltaMs,cast.rate);cast.rootMs=Math.min(requested,cast.durationMs);
      if(cast.rootMs>400){cast.queryCancelled=true;cast.query=undefined;}
      if(!cast.mainReleased&&cast.rootMs>200){
        cast.mainReleased=true;
        const strengthened=this.houYiStrengthened(source); // function113 is sampled at SpawnBullet release, independently of animation condition.
        const startup=nativeHouYiS1MainStartup(deltaMs,strengthened,{freshStandardChildNoAuxOrOverride:true,contextD72False:true,
          insideCurrentActionManagerSnapshot:true,noReentrantOrExtraManagerPass:true});
        const attack=Math.max(0,Math.trunc(source.attack)),magicAttack=Math.max(0,Math.trunc(source.power));
        const critical=this.captureOrdinaryCritical(source),lifesteal=this.captureOrdinaryLifesteal(source),magicLifesteal=this.captureOrdinaryLifesteal(source,1),magicPierce=this.captureMagicPenetration(source);
        const indices:readonly(0|1|2|3)[]=strengthened?[1,2,3]:[0];
        for(const childIndex of indices){
          const row=NATIVE_HOU_YI_S1.children[childIndex];
          const amount=nativeHouYiS1PhysicalNormalAmount(row.physicalCombineId,Math.max(1,source.skillRanks[0]),attack,0,true,{
            unchangedSelectedSourceRow:true,nativeS1Slot1GrowthLevelResolved:true,singleOverlayNoSplitNoOptionalTerms:true,
            noPayloadOrForcedDamageTypeOverride:true,actualSnapshotsAndHurtFlagResolved:true});
          const magic=nativeHouYiS1MagicNormalAmount(row.magicCombineId,magicAttack,{actualSelectedRequestAndMagicSnapshot:true,
            unchangedSourceSingleOverlayNoOptionalTerms:true,noPayloadOrForcedTypeOverride:true});
          this.fireProjectile(source,target!.pos,amount.rawNormalAmount,{pos:{...source.pos},velocity:{x:0,y:0},life:5,
            nativeHouYiS1Pending:{childIndex,targetId:target!.id},nativeHouYiMagicAmount:magic,...(critical?{nativeCritical:critical}:{}),...(lifesteal?{nativeLifesteal:lifesteal}:{}),...(magicLifesteal?{nativeMagicLifesteal:magicLifesteal}:{}),...(magicPierce?{nativeMagicPierce:magicPierce}:{})});
          const projectile=this.projectiles[this.projectiles.length-1];created.add(projectile);
          // A4B0 is immediate with the FULL current logical delta. A4B00's
          // fanout is inline, but its moving children wait the next snapshot.
          if(!startup.fanoutWaitsNextManagerPass)this.updateHouYiS1Projectile(projectile,startup.mainInitialUpdateDeltaMs);
        }
      }
      // Source SpawnObject track11 starts at200 and precedes query track13.
      // Capture its actor2 pose here; later parent-follow is explicit browser
      // frozen-pose policy, separate from the source shape arithmetic.
      if(!cast.queryCancelled&&!cast.query&&cast.rootMs>=200&&cast.rootMs<=400&&deltaMs>0){
        const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
        cast.query=new BrowserHouYiS1ExtraQuery({...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward);
      }
      if(!cast.queryCancelled&&cast.query?.advance(cast.rootMs))this.dispatchHouYiExtras(source,target!,cast.query,cast.rootMs,deltaMs,created);
      cast.ended=requested>cast.durationMs;
      if(cast.ended)this.forgetHeroBasicOwner(source,cast);return !cast.ended;
    });
    return created;
  }

  private dispatchHouYiExtras(source:Unit,currentVictim:Unit,query:BrowserHouYiS1ExtraQuery,rootMs:number,deltaMs:number,created:Set<Projectile>){
    // Browser unit-list order, all-visible policy and RNG are explicit inputs
    // to the recovered mode0 cyclic selection, not native enumeration/RNG state.
    const candidates=this.enemiesOf(source).filter(enemy=>{
      if(enemy.id===currentVictim.id||enemy.kind==='tower'||enemy.kind==='base'||this.structureProtected(enemy))return false;
      const shape=this.practiceSphereConfig(enemy);
      if(!shape)return distance(source.pos,enemy.pos)<source.range+enemy.radius; // Unknown-family geometry remains a proxy.
      return query.containsPreparedSphere({...this.movementRawPosition(enemy.pos),y:(Math.round((enemy.nativeElevation??0)*1000)+shape.centerRaw[1])|0},shape.browserRadiusRaw);
    });
    const randomStart=candidates.length>2?Math.floor(Math.random()*candidates.length):null;
    for(const enemy of query.select(candidates,randomStart)){
      // Each accepted emission samples the CURRENT113 map; an immediate first
      // child can mutate state before the next accepted candidate dispatch.
      const program=query.accept(enemy.id,rootMs,this.houYiStrengthened(source)?[1]:[]);if(!program)continue;
      const critical=this.captureOrdinaryCritical(source),lifesteal=this.captureOrdinaryLifesteal(source),magicLifesteal=this.captureOrdinaryLifesteal(source,1),magicPierce=this.captureMagicPenetration(source);
      const snapshot={attack:Math.max(0,Math.trunc(source.attack)),magic:Math.max(0,Math.trunc(source.power)),rank:Math.max(1,source.skillRanks[0]),...(critical?{critical}:{}),...(lifesteal?{lifesteal}:{}),...(magicLifesteal?{magicLifesteal}:{}),...(magicPierce?{magicPierce}:{})};
      if(program==='a4b11'||program==='a4b12')this.spawnHouYiExtraLeaf(source,enemy,program,snapshot,deltaMs,created);
      else this.advanceHouYiExtraFanout({source:source.id,target:enemy.id,program:program as keyof typeof NATIVE_HOU_YI_EXTRA_FANOUT,
        childMs:0,released:new Set(),...snapshot},deltaMs,created);
    }
  }

  private advanceHouYiExtraFanout(fanout:HouYiExtraFanout,deltaMs:number,created:Set<Projectile>){
    const source=this.units.find(u=>u.id===fanout.source),target=this.units.find(u=>u.id===fanout.target);
    if(!source||!target||target.dead||source.team===target.team)return;
    const profile=NATIVE_HOU_YI_EXTRA_FANOUT[fanout.program];fanout.childMs+=deltaMs;
    const now=Math.min(fanout.childMs,profile.actionDurationMs);
    for(const event of profile.events){
      if(now<=event.localMs||fanout.released.has(event.track))continue;
      fanout.released.add(event.track);
      // Unlike A4B00 main fanout, ALL extra wrapper children explicitly request
      // immediate execution with the whole current logical frame delta.
      this.spawnHouYiExtraLeaf(source,target,event.childProgramName,fanout,deltaMs,created);
    }
    if(fanout.childMs<=profile.actionDurationMs)this.houYiExtraFanouts.push(fanout);
  }

  private spawnHouYiExtraLeaf(source:Unit,target:Unit,program:HouYiExtraLeaf,snapshot:{attack:number;magic:number;rank:number;critical?:NativePreparedCriticalSnapshot;lifesteal?:NativePreparedLifestealSnapshot;magicLifesteal?:NativePreparedLifestealSnapshot;magicPierce?:MagicPenetrationSnapshot},deltaMs:number,created:Set<Projectile>){
    const ordinary=program==='a4b11'||program==='a4b12',combineId=ordinary?169030:169050;
    const amount=nativeHouYiS1PhysicalNormalAmount(combineId,snapshot.rank,snapshot.attack,0,true,{unchangedSelectedSourceRow:true,
      nativeS1Slot1GrowthLevelResolved:true,singleOverlayNoSplitNoOptionalTerms:true,noPayloadOrForcedDamageTypeOverride:true,actualSnapshotsAndHurtFlagResolved:true});
    const magic=ordinary?nativeHouYiS1MagicNormalAmount(169031,snapshot.magic,{actualSelectedRequestAndMagicSnapshot:true,
      unchangedSourceSingleOverlayNoOptionalTerms:true,noPayloadOrForcedTypeOverride:true}):undefined;
    if(!this.basicTargetInputs(target)){
      this.fireProjectile(source,target.pos,amount.rawNormalAmount,{life:distance(source.pos,target.pos)/680+.15,color:'#ffdc81',houYiHitProducer:'s1-extra'});return;
    }
    this.fireProjectile(source,target.pos,amount.rawNormalAmount,{pos:{...source.pos},velocity:{x:0,y:0},life:NATIVE_HOU_YI_EXTRA_MOTION[program].actionDurationMs/1000,
      nativeHouYiExtraPending:{program,targetId:target.id},nativeHouYiExtraProgram:program,houYiHitProducer:'s1-extra',nativeHouYiExtraPhysicalCombineId:combineId,nativeHouYiMagicAmount:magic,...(snapshot.critical?{nativeCritical:snapshot.critical}:{}),...(snapshot.lifesteal?{nativeLifesteal:snapshot.lifesteal}:{}),...(snapshot.magicLifesteal?{nativeMagicLifesteal:snapshot.magicLifesteal}:{}),...(snapshot.magicPierce?{nativeMagicPierce:snapshot.magicPierce}:{}),color:'#ffdc81',damageType:NATIVE_DAMAGE_TYPE.physical});
    if(source.player)this.houYiPlayerExtraEmissions++;
    const projectile=this.projectiles[this.projectiles.length-1];created.add(projectile);this.updateHouYiExtraProjectile(projectile,deltaMs);
  }

  private applyHouYiImpactPackets(source:Unit,target:Unit,packets:NonNullable<Projectile['nativeHouYiImpactRequests']>,critical?:NativePreparedCriticalSnapshot,lifesteal?:NativePreparedLifestealSnapshot,magicLifesteal?:NativePreparedLifestealSnapshot,magicPierce?:MagicPenetrationSnapshot){
    for(const packet of packets){
      const amount=this.ordinaryCriticalAmount(source,target,packet.rawNormalAmount,critical,packet.combineId);
      const armor=packet.damageType===NATIVE_DAMAGE_TYPE.magical?this.magicalArmorStage(target,amount,magicPierce):
        nativeArmorStage({amount,defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:packet.damageType as NativeSkillDamageType});
      this.applyDamageAmount(source,target,armor.damage,0,packet.damageType===NATIVE_DAMAGE_TYPE.physical?lifesteal:magicLifesteal,packet.combineId,packet.damageType as 0|1);
    }
  }

  private updateHouYiExtraProjectile(projectile:Projectile,deltaMs:number){
    const source=this.units.find(u=>u.id===projectile.source),targetId=projectile.nativeHouYiExtraPending?.targetId??projectile.nativeHouYiExtra!.targetId;
    const target=this.units.find(u=>u.id===targetId),configured=target&&this.basicTargetInputs(target);
    if(!source||!target||target.dead||source.team===target.team||!configured){projectile.life=0;return;}
    const destination=nativeHouYiExtraDestinationPrepared({...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)},configured.bulletHeightRaw,0,
      {validActionActor1AndPrimaryPhysicalPosition:true,actualNativeActorInfoHeightAndRoot380:true,unchangedZeroOffsetNoTargetPositionOverride:true,integerCommonCellZero:true});
    if(projectile.nativeHouYiExtraPending){
      if(deltaMs===0)return;
      const row=NATIVE_HOU_YI_EXTRA_MOTION[projectile.nativeHouYiExtraPending.program];
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const birth=nativeHouYiExtraBirthPrepared({...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward,
        {actualActor0PrimaryPhysicalPoseAtEnter:true,ordinaryObjectSpace0AndContextOverride1eaFalse:true,integerCommonCellZero:true});
      projectile.nativeHouYiExtra=createBrowserHouYiExtraFlight(target.id,birth,destination,{speedRaw:row.speedRaw,controlXRaw:row.controlXRaw,
        moveEndMs:row.moveWindowMs[0]+row.moveWindowMs[1],objectEndMs:row.objectWindowMs[0]+row.objectWindowMs[1],actionDurationMs:row.actionDurationMs});
      delete projectile.nativeHouYiExtraPending;
    }
    const flight=projectile.nativeHouYiExtra!,previous=projectile.pos;
    const request=advanceBrowserHouYiExtraFlight(flight,deltaMs,destination,!this.structureProtected(target));
    const display=nativeDisplayLocalPoint(flight.positionRaw);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;
    projectile.travelled+=distance(previous,projectile.pos);projectile.life=flight.ended?0:Math.max(Number.EPSILON,(flight.prepared.actionDurationMs-flight.childMs)/1000);
    if(!request)return;
    // Source extra leaves have NO SELF producer. Strengthened leaves also have
    // no magical request. Keep the ordinary extra's opaque Param15 separately.
    projectile.nativeHouYiImpactRequests=[{combineId:projectile.nativeHouYiExtraPhysicalCombineId!,rawNormalAmount:projectile.damage,damageType:NATIVE_DAMAGE_TYPE.physical}];
    if(projectile.nativeHouYiMagicAmount)projectile.nativeHouYiImpactRequests.push({combineId:169031,rawNormalAmount:projectile.nativeHouYiMagicAmount.rawNormalAmount,damageType:NATIVE_DAMAGE_TYPE.magical,param15Raw:10});
    this.applyHouYiImpactPackets(source,target,projectile.nativeHouYiImpactRequests,projectile.nativeCritical,projectile.nativeLifesteal,projectile.nativeMagicLifesteal,projectile.nativeMagicPierce);
  }

  private updateHouYiS1Projectile(projectile:Projectile,deltaMs:number){
    const source=this.units.find(u=>u.id===projectile.source),targetId=projectile.nativeHouYiS1Pending?.targetId??projectile.nativeHouYiS1!.targetId;
    const target=this.units.find(u=>u.id===targetId),configured=target&&this.basicTargetInputs(target);
    if(!source||!target||target.dead||source.team===target.team||!configured){projectile.life=0;return;}
    if(projectile.nativeHouYiS1Pending){
      if(deltaMs===0)return;
      const childIndex=projectile.nativeHouYiS1Pending.childIndex;
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const birth=nativeHouYiS1MainBirthPrepared(childIndex,{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},forward,
        {actualParentPoseAtEnterAndSameCellZero:true,ordinaryObjectSpace0NoOverrides:true});
      projectile.nativeHouYiS1=createBrowserHouYiS1Flight(childIndex,targetId,birth.position);delete projectile.nativeHouYiS1Pending;
    }
    const flight=projectile.nativeHouYiS1!;
    const destination=nativeOrdinaryBasicDestination({movingPositionRaw:flight.positionRaw,targetPositionRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)},
      targetCollisionSizeXRaw:configured.collisionSizeXRaw,targetBulletHeightRaw:configured.bulletHeightRaw,targetActorRoot380Raw:0,
      ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw;
    const previous=projectile.pos,request=advanceBrowserHouYiS1Flight(flight,deltaMs,destination,!this.structureProtected(target));
    const display=nativeDisplayLocalPoint(flight.positionRaw);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;
    projectile.travelled+=distance(previous,projectile.pos);projectile.life=flight.ended?0:Math.max(Number.EPSILON,(5000-flight.childMs)/1000);
    if(!request)return;
    this.applyHouYiPassiveHit(source,request.selfProducer,deltaMs);
    // Separate normal-calculator packets; opaque payload168/Param15=10 and
    // full output hooks remain unported, as in unbuffed strengthened basics.
    projectile.nativeHouYiImpactRequests=[{combineId:request.physicalCombineId,rawNormalAmount:projectile.damage,damageType:NATIVE_DAMAGE_TYPE.physical},
      {combineId:request.magicCombineId,rawNormalAmount:projectile.nativeHouYiMagicAmount!.rawNormalAmount,damageType:NATIVE_DAMAGE_TYPE.magical,param15Raw:10}];
    this.applyHouYiImpactPackets(source,target,projectile.nativeHouYiImpactRequests,projectile.nativeCritical,projectile.nativeLifesteal,projectile.nativeMagicLifesteal,projectile.nativeMagicPierce);
  }

  private advanceHouYiStrengthenedFanouts(snapshot:typeof this.houYiStrengthenedFanouts,deltaMs:number){
    const created=new Set<Projectile>();
    for(const fanout of snapshot){
      const source=this.units.find(u=>u.id===fanout.source),target=this.units.find(u=>u.id===fanout.target);
      if(!source||!target||target.dead||source.team===target.team)continue;
      fanout.localMs+=deltaMs;
      if(fanout.localMs===0){this.houYiStrengthenedFanouts.push(fanout);continue;}
      // Fresh A1B10 Tick0 enters on a positive later manager pass; its three
      // moving children are excluded from that same chosen snapshot.
      for(const childIndex of [0,1,2] as const){
        const amount=nativeHouYiStrengthenedPhysicalAmount(childIndex===0?169010:169012,{physicalAttackSnapshot:fanout.attackSnapshot,attackIntensitySnapshot:0,
          hurtComponentAttackIntensityEnabled:true,originalSourceRecord:true,ordinaryNoSplit:true,noOptionalTermsOrHooks:true,singleUnmodifiedOverlay:true});
        const magic=nativeHouYiStrengthenedMagicNormalAmount(fanout.magicSnapshot,{actual169011Request:true,unchangedSourceRowAndParameters:true,actualMagicAttackSnapshotResolved:true,
          ordinarySingleOverlayNoSplit:true,noOptionalKeyedOrTargetTerms:true,noPayloadCoefficientOrSelectorOverride:true,noForcedDamageTypeOverride:true,normalCalculatorStageOnly:true});
        this.fireProjectile(source,target.pos,amount.rawBeforeModifiers,{pos:{...source.pos},velocity:{x:0,y:0},life:5,
          nativeHouYiStrengthenedPending:{childIndex,targetId:target.id},nativeHouYiMagicAmount:magic,...(fanout.critical?{nativeCritical:fanout.critical}:{}),...(fanout.lifesteal?{nativeLifesteal:fanout.lifesteal}:{}),...(fanout.magicLifesteal?{nativeMagicLifesteal:fanout.magicLifesteal}:{}),...(fanout.magicPierce?{nativeMagicPierce:fanout.magicPierce}:{})});
        created.add(this.projectiles[this.projectiles.length-1]);
      }
    }
    return created;
  }

  private updateHouYiStrengthenedProjectile(projectile:Projectile,deltaMs:number){
    const source=this.units.find(u=>u.id===projectile.source),targetId=projectile.nativeHouYiStrengthenedPending?.targetId??projectile.nativeHouYiStrengthened!.targetId;
    const target=this.units.find(u=>u.id===targetId),configured=target&&this.basicTargetInputs(target);
    if(!source||!target||target.dead||source.team===target.team||!configured){projectile.life=0;return;}
    if(projectile.nativeHouYiStrengthenedPending){
      if(deltaMs===0)return; // Fresh SpawnObject at0 has not entered yet.
      const childIndex=projectile.nativeHouYiStrengthenedPending.childIndex;
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const birth=nativeHouYiStrengthenedBirthPrepared({childIndex,parentPositionAtEnterRaw:{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},parentForwardAtEnterRaw:forward,
        selectedFreshOrdinaryStrengthenedChild:true,actor0ObjectSpace:true,contextOverride1ea:false,sameCellZeroInteger:true,noAdditionalPositionOverrides:true});
      projectile.nativeHouYiStrengthened=createBrowserHouYiStrengthenedFlight(childIndex,targetId,birth.requestedPositionRaw);
      delete projectile.nativeHouYiStrengthenedPending;
    }
    const flight=projectile.nativeHouYiStrengthened!;
    const destination=nativeOrdinaryBasicDestination({movingPositionRaw:flight.positionRaw,targetPositionRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)},
      targetCollisionSizeXRaw:configured.collisionSizeXRaw,targetBulletHeightRaw:configured.bulletHeightRaw,targetActorRoot380Raw:0,
      ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw;
    const previous=projectile.pos,request=advanceBrowserHouYiStrengthenedFlight(flight,deltaMs,destination,!this.structureProtected(target));
    const display=nativeDisplayLocalPoint(flight.positionRaw);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;
    projectile.travelled+=distance(previous,projectile.pos);projectile.life=flight.ended?0:Math.max(Number.EPSILON,(5000-flight.clock.requestedTimeMs)/1000);
    if(!request)return;
    const magic=projectile.nativeHouYiMagicAmount!;
    this.applyHouYiPassiveHit(source,request.selfProducer,deltaMs);
    // Both source packet requests survive even at AP0. Current HP adapter
    // applies only their normal amount+armor stages; payload168/10 and full
    // output hooks remain explicitly unresolved rather than invented flat10.
    projectile.nativeHouYiImpactRequests=[{combineId:request.physicalCombineId,rawNormalAmount:projectile.damage,damageType:NATIVE_DAMAGE_TYPE.physical},
      {combineId:request.magicCombineId,rawNormalAmount:magic.rawNormalAmount,damageType:NATIVE_DAMAGE_TYPE.magical,param15Raw:request.param15Raw}];
    this.applyHouYiImpactPackets(source,target,projectile.nativeHouYiImpactRequests,projectile.nativeCritical,projectile.nativeLifesteal,projectile.nativeMagicLifesteal,projectile.nativeMagicPierce);
  }

  private updateOrdinaryBasicProjectile(projectile:Projectile,deltaMs:number){
    const source=this.units.find(u=>u.id===projectile.source),targetId=projectile.nativeBasicPending?.targetId??projectile.nativeBasic!.targetId,target=this.units.find(u=>u.id===targetId);
    if(!source){projectile.life=0;return;}
    if(projectile.nativeBasicPending){
      if(deltaMs===0)return; // Source SpawnObject at0 enters on a positive pass.
      if(!target||target.dead||source.team===target.team){projectile.life=0;return;}
      // Browser physical forward is quantized through the existing flat bridge.
      // Source affine birth consumes it unchanged at SpawnObject enter.
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const birth=nativeOrdinaryBasicBirth(projectile.nativeBasicPending.rootId,{parentPositionAtEnterRaw:{...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)},parentForwardAtEnterRaw:forward,
        ordinaryA1B1Selected:true,originalFreshChildContext:true,actor0ObjectSpace:true,contextOverride1ea:false,sameCellZeroInteger:true,noAdditionalPositionOverrides:true});
      const configured=this.basicTargetInputs(target);
      const familySkillId=projectile.nativeBasicPending.rootId<16000?14200:16900;
      projectile.nativeBasic=createBrowserOrdinaryBasicFlight(familySkillId,target.id,configured?birth.requestedPositionRaw:{...birth.requestedPositionRaw,y:0},configured?'source-adjusted':'flat-proxy');
      projectile.pos=sourceToSimulation(nativeDisplayLocalPoint(birth.requestedPositionRaw));projectile.elevation=nativeDisplayLocalPoint(birth.requestedPositionRaw).y;
      delete projectile.nativeBasicPending;
    }
    const flight=projectile.nativeBasic!;
    // Stable execution victim, no bystander interception or retarget. Known
    // identities use configured native ActorInfo and prepared ActorRoot380=0;
    // actual native current fields/overrides/receiver acceptance stay separate.
    const valid=!!target&&!target.dead&&source.team!==target.team;
    let destination=valid?this.movementRawPosition(target!.pos):null;
    if(destination&&flight.destinationPolicy==='source-adjusted'){
      const configured=this.basicTargetInputs(target!);if(!configured){projectile.life=0;return;}
      destination=nativeOrdinaryBasicDestination({movingPositionRaw:flight.positionRaw,targetPositionRaw:{...destination,y:Math.round((target!.nativeElevation??0)*1000)},
        targetCollisionSizeXRaw:configured.collisionSizeXRaw,targetBulletHeightRaw:configured.bulletHeightRaw,targetActorRoot380Raw:0,
        ordinaryMoveTypeZeroGravityZero:true,targetPrecisePosition:false,validTargetAndNativeActorInfo:true,sameCellZeroInteger:true,unchangedPreparedInputs:true}).resolvedDestinationRaw;
    }
    const previous=projectile.pos,requests=advanceBrowserOrdinaryBasicFlight(flight,deltaMs,destination,valid&&!this.structureProtected(target!));
    projectile.pos=sourceToSimulation(nativeDisplayLocalPoint(flight.positionRaw));projectile.travelled+=distance(previous,projectile.pos);projectile.life=flight.ended?0:Math.max(Number.EPSILON,(NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS[flight.skillId].declaredChildMs-flight.childMs)/1000);
    if(flight.destinationPolicy==='source-adjusted')projectile.elevation=nativeDisplayLocalPoint(flight.positionRaw).y;
    for(const request of requests){
      if(request.recipient==='source'){
        // The prepared ordinary plan places both SELF combines before target
        // hurt. The state adapter executes169920→169910 as one ordered pair.
        if(source.heroId==='hou-yi'&&request.combineId===169920)this.applyHouYiPassiveHit(source,'ordinary-main',deltaMs);
        continue;
      }
      if(request.recipient!=='execution-victim'||!target)continue;
      // Source amount/armor stages feed the existing browser shield/HP adapter.
      // This is not a claim that all native output/crit/death hooks are joined.
      const armor=nativeArmorStage({amount:this.ordinaryCriticalAmount(source,target,projectile.damage,projectile.nativeCritical,flight.skillId===14200?142000:169000),defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      this.applyDamageAmount(source,target,armor.damage,0,projectile.nativeLifesteal,flight.skillId===14200?142000:169000);
    }
  }

  private basicTargetInputs(target:Unit):{collisionSizeXRaw:number;bulletHeightRaw:number}|undefined{
    if(target.heroId)return (NATIVE_BASIC_TARGET_INPUTS.heroes as Record<string,{collisionSizeXRaw:number;bulletHeightRaw:number}>)[String(getHero(target.heroId).officialId)];
    if(target.nativeUnitKey)return (NATIVE_BASIC_TARGET_INPUTS.minions as Record<string,{collisionSizeXRaw:number;bulletHeightRaw:number}>)[target.nativeUnitKey];
    if(target.nativeJungleKey)return (NATIVE_JUNGLE_TARGET_INPUTS as Readonly<Record<string,{collisionSizeXRaw:number;bulletHeightRaw:number}>>)[target.nativeJungleKey];
    const structure=this.structureSourceConfig(target);
    return structure?NATIVE_BASIC_TARGET_INPUTS.structures[structure]:undefined;
  }

  private houYiStrengthened(unit:Unit){return this.houYiPassives.get(unit)?.snapshot().strengthened??unit.attackStacks>=UNC.stackCap;}

  private syncHouYiPassive(unit:Unit){
    const state=this.houYiPassives.get(unit);if(!state)return;
    const presentation=state.presentation();unit.attackStacks=presentation.layers;unit.stackTime=presentation.stackSeconds;
  }

  private applyHouYiPassiveHit(unit:Unit,producer:BrowserHouYiHitProducer,deltaMs:number){
    const state=this.houYiPassives.get(unit)??new BrowserHouYiPassive();this.houYiPassives.set(unit,state);
    state.accept(producer,deltaMs);this.syncHouYiPassive(unit);
  }

  private spawnParticle(pos: Point, color: string, speed: number) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * speed;
    this.particles.push({ pos: { ...pos }, velocity: { x: Math.cos(angle) * velocity, y: Math.sin(angle) * velocity }, life: 0.35 + Math.random() * 0.5, maxLife: 0.85, color, size: 2 + Math.random() * 5 });
  }

  private spawnNativeMinion(request: NativeWaveSpawnRequest) {
    const { team, lane } = request;
    const native = (NATIVE_WAVE_UNITS as Record<string, typeof NATIVE_WAVE_UNITS[keyof typeof NATIVE_WAVE_UNITS]>)[request.unitKey];
    if (!native) throw new Error(`Unresolved native wave actor ${request.unitKey}`);
    const profile = NATIVE_WAVE_PROFILE[team][lane];
    const ranged = native.soldierTypeEnum !== 'RES_SOLDIER_TYPE_MELEE';
    const stats = nativeMinionStats(request.unitKey, this.elapsed * 1000);
    // Ordinary native ValueProperty path. Selected actor family/mode overrides
    // remain unobserved; selected skill range/roots govern ordinary attacks.
    this.createUnit('minion', team, sourceToSimulation(profile.spawnAnchor), {
      name: native.localizedName ?? 'Minion', nativeUnitKey: request.unitKey, nativeTemplate: native.templateId, nativeConfigId: native.cfgId, nativeDeathSeconds: native.deathClipSeconds,
      hp: stats.maxHp, maxHp: stats.maxHp, attack: stats.attack, armor: stats.armor, magicArmor: stats.magicArmor,
      radius: ranged ? 15 : 18, speed: stats.speedRaw, range: ranged ? 240 : 55,
      attackTimer:0, ranged, lane, nativeAttackRouteId:profile.routeId, pathIndex: 0, routePoints: profile.routePoints.map(sourceToSimulation),
    });
  }

  private followLane(unit: Unit, deltaMs: number) {
    if (!unit.lane) return;
    if (unit.routePoints) {
      const points = unit.routePoints;
      if (!points.length) return;
      if(unit.kind==='minion'&&configuredMinionAttack(unit.nativeUnitKey)!==undefined){
        if(this.moveSpeed(unit)<=0)return;
        this.currentMinionWaypoint(unit);
      }else if(distance(unit.pos,points[unit.pathIndex])<70&&unit.pathIndex<points.length-1)unit.pathIndex++;
      this.moveUniform(unit, points[unit.pathIndex], deltaMs);
      return;
    }
    const points = LANES[unit.lane];
    const index = unit.team === 'blue' ? unit.pathIndex : points.length - unit.pathIndex;
    const target = points[clamp(index, 0, points.length - 1)];
    if (distance(unit.pos, target) < 70 && unit.pathIndex < points.length - 1) unit.pathIndex++;
    const nextIndex = unit.team === 'blue' ? unit.pathIndex : points.length - unit.pathIndex;
    const destination = points[clamp(nextIndex, 0, points.length - 1)];
    this.moveUniform(unit, destination, deltaMs);
  }

  private currentMinionWaypoint(unit:Unit){
    const points=unit.routePoints;if(!points?.length)return undefined;
    const speed=this.moveSpeed(unit);
    if(speed>0&&unit.pathIndex<points.length-1)unit.pathIndex+=nativeRouteWaypointAdvanceRaw(this.movementRawPosition(unit.pos),
      this.movementRawPosition(points[unit.pathIndex]),this.movementRawPosition(points[unit.pathIndex+1]),speed,unit.pathIndex+2<points.length);
    return points[unit.pathIndex];
  }

  private updateNormalMinion(unit:Unit,sight:number,deltaMs:number,forceAgentUpdate=false){
    let bot=this.normalMinionBots.get(unit);
    if(!bot){
      const state:NormalMinionBot={brain:null!,selected:undefined,destination:undefined,destinationTargetId:0,lastFrame:0,treeStepped:false};
      const lookup=(id:number)=>this.units.find(target=>target.id===id);
      const attackable=(target:Unit|undefined)=>!!target&&this.units.includes(target)&&this.isEnemyOf(unit,target)&&!this.structureProtected(target);
      const moveStatus=(range:number)=>{
        const target=state.selected;
        if(!attackable(target)){state.destination=undefined;return 2 as const;}
        const a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(target!.pos);
        // Unknown geometry keeps a declared zero-extent browser input. Known
        // configured actors use the previously bound sphere extent.
        return nativeMinionMoveTargetStatus(b.x-a.x,b.z-a.z,range,this.basicSearchRangeRaw(unit)!,this.arthurBasicSphereConfig(target!)?.browserRadiusRaw??0);
      };
      state.brain=new NativeMinionAttackPath(sight,{
        targetType:id=>{const target=lookup(id);return !target?13:target.kind==='hero'?0:target.kind==='minion'||target.kind==='monster'?1:target.kind==='tower'||target.kind==='base'?2:13;},
        attackable:id=>attackable(lookup(id)),
        nearest:(range,abandon,line)=>this.nearestNormalMinionEnemy(unit,range,abandon,line)?.id??0,
        replacement:(id,range)=>this.replacementNormalMinionTarget(unit,id,range),
        routeDistance:()=>{
          const current=this.currentMinionWaypoint(unit);
          if(!current)return 0; // Prepared lab without an installed route.
          const previous=unit.routePoints![Math.max(0,unit.pathIndex-1)];
          return nativeRouteDistanceRaw(this.movementRawPosition(unit.pos),this.movementRawPosition(previous),this.movementRawPosition(current));
        },
        selectTarget:id=>{state.selected=lookup(id);},
        setSkill:()=>state.selected&&this.basicSearchRangeRaw(unit)!==undefined?1:2,
        needsApproach:()=>{
          const target=state.selected!,a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(target.pos);
          const reach=this.basicSearchRangeRaw(unit)!+(this.arthurBasicSphereConfig(target)?.browserRadiusRaw??0);
          return (b.x-a.x)**2+(b.z-a.z)**2>reach*reach;
        },
        canMove:()=>!this.preparedForbidAbility(unit)&&this.moveSpeed(unit)>0?1:2,
        moveToTarget:range=>{
          const result=moveStatus(range);
          if(result===3){state.destination=state.selected!.pos;state.destinationTargetId=state.selected!.id;}
          else if(result===2){state.destination=undefined;state.selected=undefined;}
          return result;
        },
        idle:()=>{state.destination=undefined;},
        canUseSkill:()=>!this.preparedForbidAbility(unit)&&this.basicCooldownReady(unit)&&!this.houYiUltimate.inputBlocked(unit.id)?1:2,
        useSkill:()=>{
          if(!attackable(state.selected))return 2;
          this.acceptMinionAttack(unit,state.selected!,true);state.destination=undefined;
          return this.minionRoots.has(unit)?1:2;
        },
        skillCompleted:()=>!this.minionRoots.has(unit),
        followRoute:()=>{
          state.selected=undefined;
          if(!unit.routePoints?.[unit.pathIndex]){state.destination=undefined;state.destinationTargetId=0;return 1;}
          if(this.preparedForbidAbility(unit)||this.moveSpeed(unit)<=0)return 2;
          state.destination=this.currentMinionWaypoint(unit);state.destinationTargetId=0;return 1;
        },
        abortAttackTask:()=>{state.destination=undefined;}, // Accepted AGE roots/children keep their independent owner.
      });
      this.normalMinionBots.set(unit,state);bot=state;
    }
    // Fresh source constructor default; Game IDs/frame epoch are prepared
    // inputs. Birth forcing and dynamic native config installation remain open.
    bot.lastFrame=this.actorDecisionFrame;
    bot.treeStepped=forceAgentUpdate||nativeMinionFrameSelected(unit.id,this.actorDecisionFrame,this.normalMinionUpdatePeriod);
    if(bot.treeStepped)bot.brain.step();
    if(bot.destinationTargetId&&bot.destinationTargetId!==bot.brain.targetId)bot.destination=undefined;
    if(bot.destination&&!this.minionRoots.has(unit)&&!this.preparedForbidAbility(unit))this.moveUniform(unit,bot.destination,deltaMs);
  }

  private updatePlayer(_dt: number, deltaMs = 0) {
    const unit = this.player;
    if (unit.dead || this.isStunned(unit) || unit.channel > 0 || this.arthurUltimateInputBlocked(unit)) return;
    if (Math.hypot(this.input.move.x, this.input.move.y) > 0.05 && unit.root <= 0) {
      this.recallChannel.cancel();
      const direction = normalize(this.input.move);
      // Input gives a ray in the existing simulation bridge. A distant point
      // defines its direction; normalization happens only inside native space.
      const rayLength = WORLD.width + WORLD.height;
      this.requestMoveFor(unit, { x: unit.pos.x + direction.x * rayLength, y: unit.pos.y + direction.y * rayLength }, deltaMs);
    }else this.playerNavigation.stop();
    if(this.input.attack)this.requestPlayerBasicAttack(this.input.targetMode);
  }

  private requestPlayerBasicAttack(mode:InputState['targetMode']){
    const unit=this.player;
    if(unit.dead||this.isStunned(unit)||unit.channel>0||this.arthurUltimateInputBlocked(unit)||!this.canRequestBasicAttack(unit))return;
    this.recallChannel.cancel();
    const target=this.nearestBasicEnemy(unit,enemy=>mode==='structure'?['tower','base'].includes(enemy.kind):mode==='minion'?['minion','monster'].includes(enemy.kind):true);
    if(target)this.basicAttack(unit,target);
  }

  /** Held player/lab movement after ordinary actor admission. Denied input in
   * the authored late window retains a default cache-Tick visit. Displacement
   * still uses live held input, never an old released direction. */
  private requestMoveFor(unit:Unit,target:Point,deltaMs:number){
    if(unit.heroId==='angela'&&!this.prepareAngelaVoluntaryInput(unit,14)){
      const root=this.angelaCastBindings.get(unit)!.cast.root;
      if(this.angelaInputCache(unit).storeMove(root.skillId,root.rootMs))this.angelaInputUsed=true;
      if(unit.player)this.playerNavigation.stop();return false;
    }
    this.moveUniform(unit,target,deltaMs);return true;
  }

  private assignment: Assignment | null = null;
  private regrouping = new WeakSet<Unit>();

  setCompanion(connected:boolean, slot=1) {
    const w=this.watch;
    if(!w || !Number.isInteger(slot) || slot<1 || slot>9)return;
    if(!connected){w.seats.delete(slot);return;}
    if(w.seats.has(slot))return;
    const team=slot<=4?'blue':'red';
    const eligible=this.units.filter(u=>u.team===team && !u.player && u.heroId && !w.seatFor(u.id));
    const weight=(u:Unit)=>Number(!!this.assignment?.allies.includes(u.id))*2+Number(u.dead);
    const actor=eligible.sort((a,b)=>weight(a)-weight(b))[0];
    if(!actor)return;
    w.seats.set(slot,{team,id:actor.id});
    if(this.assignment?.allies.includes(actor.id)){
      this.assignment.allies=this.assignment.allies.filter(id=>id!==actor.id);
      if(!this.assignment.allies.length)this.assignment=null;
    }
  }

  companionCommand(command: {kind:'move';point:Point}|{kind:'cast';slot:number;aim?:Point}|{kind:'stop'}, slot=1) {
    const seat=this.watch?.seats.get(slot);
    if(!seat||this.paused||this.result||!this.units.some(u=>u.id===seat.id&&!u.dead))return false;
    const valid=(p:Point)=>p && Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=WORLD.width&&p.y>=0&&p.y<=WORLD.height;
    if(command.kind==='move'&&valid(command.point))seat.target={x:command.point.x,y:command.point.y};
    else if(command.kind==='cast'&&[0,1,2].includes(command.slot)){
      if(command.aim!==undefined&&!valid(command.aim))return false;
      seat.cast=command.slot;seat.aim=command.aim && {x:command.aim.x,y:command.aim.y};
    } else if(command.kind==='stop')seat.target=undefined;
    else return false;
    return true;
  }

  issueLaneCall(call: LaneCall | null) {
    if (this.paused || this.result) return false;
    if (call && (!LANE_NAMES.includes(call.lane) || !['push', 'defend'].includes(call.intent))) return false;
    const next = call && assignAllies(this.watch?.seats.size ? this.units.filter(u=>!this.watch?.seatFor(u.id)) : this.units, call);
    if (call && !next) return false;
    this.assignment = next;
    return true;
  }

  laneStatus() {
    const order = this.assignment;
    const objective = (team: Team, lane: Lane) => {
      const unit = frontStructure(this.units, team, lane);
      if (!unit) return null;
      const pressure = this.structureProtection.minionCount(unit.id);
      return { id: unit.id, pos: { ...unit.pos }, hp: unit.hp, maxHp: unit.maxHp, pressure,
        name: unit.kind === 'base' ? 'Crystal' : ['High ground', 'Inner tower', 'Outer tower'][unit.towerOrder] };
    };
    return {
      order: order && { ...order, allies: [...order.allies] },
      lanes: LANE_NAMES.map(lane => ({ lane, blue: objective('blue', lane), red: objective('red', lane) })),
    };
  }

  // Practice strategy only. Orders change destinations and target priority,
  // never actor position, skill admission, damage, or the structure counters.
  private updateLaneHero(unit: Unit, dt: number, deltaMs: number) {
    if (unit.team === 'neutral' || !unit.lane) return;
    const remote=this.watch?.seatFor(unit.id);
    if (remote) {
      const dest=remote.target;
      if (dest && watchGap(dest,unit.pos)>9) this.moveUniform(unit,dest,deltaMs);
      else remote.target=undefined;
      const skill=remote.cast,aim=remote.aim;
      remote.cast=undefined;remote.aim=undefined;
      if (skill!==undefined) {
        const target=this.nearestEnemy(unit,400,u=>u.kind==='hero' && this.watch!.spotted(remote.team,u.id));
        this.castSkillFor(unit,skill,aim ?? target?.pos ?? dest ?? unit.pos);
      }
      const target=this.nearestBasicEnemy(unit,u=>u.team!=='neutral');
      if (target && this.basicCooldownReady(unit)) this.basicAttack(unit,target);
      return;
    }
    if(unit.oriel && unit.skillRanks[1] && unit.cooldowns[1]<=0 && this.units.some(o=>o.heroId&&!o.dead&&o.team===unit.team&&o.hp<.7*o.maxHp&&watchGap(o.pos,unit.pos)<145))
      this.castSkillFor(unit,1,unit.pos);
    if (unit.hp < unit.maxHp * .22) this.regrouping.add(unit);
    if (this.regrouping.has(unit)) {
      if (unit.hp < unit.maxHp * .8) { this.moveUniform(unit, unit.spawn, deltaMs); return; }
      this.regrouping.delete(unit);
    }

    const order = this.assignment?.allies.includes(unit.id) ? this.assignment : null;
    const lane = order?.lane ?? unit.lane;
    const defending = order?.intent === 'defend';
    const enemy = unit.team === 'blue' ? 'red' : 'blue';
    const objective = frontStructure(this.units, defending ? unit.team : enemy, lane);
    const origin = this.movementRawPosition(unit.pos);
    const gap = (point: Point, from = origin) => {
      const p = this.movementRawPosition(point);
      return Math.hypot(p.x - from.x, p.z - from.z);
    };
    // Stay outside an uncovered tower even if a nearby hero would draw us in.
    // A small buffer leaves room for one movement step as the last minion dies.
    let danger: Unit | undefined, margin = 550;
    for (const tower of this.units) {
      if (tower.team !== enemy || tower.dead || (tower.kind !== 'tower' && tower.kind !== 'base')) continue;
      if (this.structureProtection.minionCount(tower.id)) continue;
      const clearance = gap(tower.pos) - (this.basicSearchRangeRaw(tower) ?? 0) - 650;
      if (clearance < margin) { margin = clearance; danger = tower; }
    }
    if (danger && margin < 0) {
      const dx = unit.pos.x - danger.pos.x, dy = unit.pos.y - danger.pos.y;
      this.moveUniform(unit, dx || dy ? { x: unit.pos.x + dx, y: unit.pos.y + dy } : unit.spawn, deltaMs);
      return;
    }

    const approach = (destination: Point) => {
      if (danger && gap(destination, this.movementRawPosition(danger.pos)) < gap(danger.pos)) return;
      this.moveUniform(unit, destination, deltaMs);
    };
    const range = this.basicSearchRangeRaw(unit) ?? 0;
    const anchor = objective && this.movementRawPosition(objective.pos);
    const targetDistance = objective ? gap(objective.pos) : Infinity;
    const holding = defending && objective && targetDistance <= 16000;
    const ford = this.watch?.isRotating(unit.id) ? this.watch.site.pos : undefined;
    const sieging = !ford && !defending && objective && targetDistance < 15000 && this.structureProtection.minionCount(objective.id) > 0;
    let target = sieging ? objective : undefined;
    let closest = order && !holding ? Math.max(8500, range) : 14500;
    if (!target) {
      for (const other of this.units) {
        if (other.dead || other.team !== enemy || (other.kind !== 'minion' && other.kind !== 'hero')) continue;
        if (this.watch && !this.watch.spotted(unit.team,other.id)) continue;
        if (ford && gap(other.pos,this.movementRawPosition(ford))>9200) continue;
        const distance = gap(other.pos);
        if (distance >= closest || (holding && gap(other.pos, anchor) > 14500)) continue;
        closest = distance;
        target = other;
      }
    }
    if (!target) {
      if (ford) {
        if (gap(ford)>2300) approach(ford);
      } else if (defending && objective) {
        if (targetDistance > 2400) approach(objective.pos);
      } else approach(advanceAlongLane(unit.team, lane, unit.pos));
      return;
    }

    const distance = gap(target.pos);
    if (distance > range * .9) approach(target.pos);
    else if (!sieging && unit.ranged && distance < range * .45) {
      const away = { x: 2 * unit.pos.x - target.pos.x, y: 2 * unit.pos.y - target.pos.y };
      this.moveUniform(unit, away, deltaMs, .65);
    }
    if (this.basicSearchContains(unit, target) && this.basicCooldownReady(unit)) this.basicAttack(unit, target);
    if (!sieging && Math.random() < dt * .24) {
      if(unit.oriel){
        this.castSkillFor(unit,target.heroId && unit.skillRanks[2] && !unit.cooldowns[2]?2:0,target.pos);
        return;
      }
      const skill = unit.cooldowns.findIndex((_, index) => this.heroCooldownReady(unit,index) && unit.skillRanks[index] > 0 &&
        unit.mana >= nativeSkillEnergyCost(getHero(unit.heroId!).skills[index].nativeSkillId!, unit.skillRanks[index], unit.maxMana > 0));
      if (skill >= 0) this.castSkillFor(unit, skill, target.pos);
    }
  }

  private updateBot(unit: Unit, dt: number, deltaMs = 0,forceAgentUpdate=false) {
    const sight=unit.kind==='minion'&&unit.nativeUnitKey!==undefined&&Object.hasOwn(NATIVE_NORMAL_MINION_SIGHT_RANGES,unit.nativeUnitKey)?
      NATIVE_NORMAL_MINION_SIGHT_RANGES[unit.nativeUnitKey as keyof typeof NATIVE_NORMAL_MINION_SIGHT_RANGES]:undefined;
    // Selected Arthur reactions/ultimate hurts/142291 block commands without
    // disabling the agent clock. Their preceding stop Tick is delivered once
    // at positive Action entry; other control-state joins remain qualified.
    if (unit.root > 0 || this.isStunned(unit,sight===undefined) || unit.channel > 0 || this.arthurUltimateInputBlocked(unit)) return;
    if(sight!==undefined){this.updateNormalMinion(unit,sight,deltaMs,forceAgentUpdate);return;}
    if(this.minionRoots.has(unit))return;
    if (unit.kind === 'monster') {
      // The ordinary wait branch observes current Skill completion before it
      // issues another pursuit/attack command. Slot replacement is independent.
      if(unit.nativeJungleSpawnId&&this.jungleCombat.currentRoot(this.jungleLifeId(unit))!==null)return;
      const target = unit.nativeJungleSpawnId?
        this.units.find(enemy=>enemy.id===unit.nativeJungleAggressorId&&!enemy.dead&&enemy.kind==='hero'&&distance(enemy.pos,unit.spawn)<320):
        this.nearestEnemy(unit, 250, (enemy) => enemy.kind === 'hero' && distance(enemy.pos, unit.spawn) < 320);
      if (distance(unit.pos, unit.spawn) > 330 || !target) {
        unit.nativeJungleAggressorId=undefined;
        if(unit.nativeJungleSpawnId)this.moveUniform(unit,unit.spawn,deltaMs);
        else unit.pos = toward(unit.pos, unit.spawn, Math.min(distance(unit.pos, unit.spawn), 120 * dt));
        unit.hp = Math.min(unit.maxHp, unit.hp + 55 * dt);
      } else {
        const a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(target.pos);
        const inRange=unit.nativeJungleSpawnId&&unit.nativeJungleKey?
          Math.hypot(a.x-b.x,a.z-b.z)<=nativeJungleConfiguredBasicMetrics(unit.nativeJungleKey).attackRangeRaw:
          distance(unit.pos,target.pos)<=unit.range;
        if(!inRange){
          if(unit.nativeJungleSpawnId)this.moveUniform(unit,target.pos,deltaMs);
          else unit.pos=toward(unit.pos,target.pos,100*dt);
        }else if(this.basicCooldownReady(unit))this.basicAttack(unit,target);
      }
      return;
    }
    if (unit.kind === 'hero') return this.updateLaneHero(unit, dt, deltaMs);
    const nearby=this.nearestEnemy(unit,unit.range+65,enemy=>enemy.team!=='neutral');
    if (nearby) {
      const rawRange=this.basicSearchRangeRaw(unit),a=this.movementRawPosition(unit.pos),b=this.movementRawPosition(nearby.pos);
      const minionTargetShape=unit.kind==='minion'&&configuredMinionAttack(unit.nativeUnitKey)!==undefined?this.arthurBasicSphereConfig(nearby):undefined;
      if(minionTargetShape&&rawRange!==undefined){
        // Prepared ordinary actor-target context: approach only beyond range
        // plus target extent. The earlier candidate search remains separate.
        // Reuse center arithmetic with the source approach reach; size.x is
        // the existing configured browser sphere choice, not a live shape.
        const reached=nativeAttackSearchReachRaw({originRaw:[a.x,a.y,a.z],candidateRaw:[b.x,b.y,b.z],
          effectiveSlotRangeRaw:rawRange+minionTargetShape.browserRadiusRaw,commonNativeFrame:true});
        if(!reached)this.moveUniform(unit,nearby.pos,deltaMs);
        else if(this.basicCooldownReady(unit))this.basicAttack(unit,nearby);
        return;
      }
      const gap = rawRange===undefined?distance(unit.pos, nearby.pos):Math.hypot(b.x-a.x,b.z-a.z),strategyRange=rawRange??unit.range;
      // Existing provisional bot strategy, now measured in the same source
      // metric as its search so a legacy stopping radius cannot strand it.
      if (gap > strategyRange * 0.86) this.moveUniform(unit, nearby.pos, deltaMs);
      else if (unit.ranged && gap < strategyRange * 0.45) {
        const direction = normalize({ x: unit.pos.x - nearby.pos.x, y: unit.pos.y - nearby.pos.y });
        const away = { x: unit.pos.x + direction.x * (WORLD.width + WORLD.height), y: unit.pos.y + direction.y * (WORLD.width + WORLD.height) };
        this.moveUniform(unit, away, deltaMs, .65); // Existing unverified bot retreat multiplier.
      }
      if (this.basicSearchContains(unit,nearby) && this.basicCooldownReady(unit)) this.basicAttack(unit, nearby);
    } else if (unit.kind === 'minion') this.followLane(unit, deltaMs);
  }

  private updateStructure(unit: Unit) {
    this.updateBrowserStructureCounter(unit);
    if (!this.basicCooldownReady(unit)) return;
    // Browser strategy still prefers minions, then heroes. Configured reach is
    // the source center predicate; native threat/lock/abort priorities differ.
    const target = this.nearestBasicEnemy(unit, (enemy) => enemy.kind === 'minion') ?? this.nearestBasicEnemy(unit, (enemy) => enemy.kind === 'hero');
    if (target) this.basicAttack(unit, target);
    else this.clearBrowserStructureTarget(unit);
  }

  castSkill(index: number): boolean {
    const command=this.captureSkillInput(index);return command?this.castSkillInput(command):false;
  }

  /** Copy the release-time world aim before the touch preview is cleared. The
   * ordered browser ingress checks gameplay readiness again when dispatched. */
  captureSkillInput(index:number):PlayerSkillInput|undefined{
    if (this.player.dead || this.paused || this.result || ![0, 1, 2].includes(index)) return;
    const range = this.player.oriel?oriel.skills[index].range*1.5:getHero(this.heroId).skills[index].range;
    const direction = normalize(this.input.aim);
    const target = this.skillPreview?.index === index ? this.skillPreview.target : this.input.pointerWorld.x === 0 && this.input.pointerWorld.y === 0
      ? { x: this.player.pos.x + direction.x * range, y: this.player.pos.y + direction.y * range }
      : this.input.pointerWorld;
    return{kind:'skill',index:index as 0|1|2,target:toward(this.player.pos,target,Math.min(range,distance(this.player.pos,target)))};
  }

  private castSkillInput(command:PlayerSkillInput){
    if(this.player.dead||this.paused||this.result||![0,1,2].includes(command.index))return false;
    const cast = this.requestSkillFor(this.player,command.index,{...command.target})!=='rejected';
    if (cast) this.recallChannel.cancel();
    return cast;
  }

  private skillEffect(unit: Unit, kind: SkillKind, target: Point, damage: number): boolean {
    const definition = getHero(unit.heroId!), color = definition.color;
    const skill = definition.skills.find(skill => skill.kind === kind)!;
    const damageType = nativeUnambiguousSkillDamageType(skill.nativeSkillId!) ?? NATIVE_DAMAGE_TYPE.physical;
    const angle = Math.atan2(target.y - unit.pos.y, target.x - unit.pos.x);
    if (kind === 'valiant-charge') {
      unit.charge = UNC.chargeDuration;
      const self=this.arthurSelf.get(unit)??new BrowserArthurS1Self();this.arthurSelf.set(unit,self);self.acceptSkill();
      this.basicReplacements.delete(unit);
      this.arthurChargeReplacements.set(unit,acceptNativeArthurChargeChange(16610,this.arthurChargeReplacements.get(unit),{
        actualSourceActor0Slot0AndEnabledUnit:true,unchangedFieldsAndSkillMapping:true,selectedEventAcceptedAndConfigActivated:true,noOtherOverwritePriorityOrReset:true}));
      const previous=this.basicCooldowns.get(unit);
      if(previous){
        // Selected166160 application. Full S1 action scheduling/overrides and
        // empowered dash/hit/mark behavior remain separately reconstructed.
        const next=nativeArthurS1BasicCooldown(previous,{actual166160Application:true,unchangedOperationZeroSlotMaskOne:true,singleOriginalApplication:true,noReadyOrParameterOverride:true,notificationEffectsExcluded:true});
        this.basicCooldowns.set(unit,next);unit.attackTimer=next.remainingMs/1000;
      }
    }
    else if (kind === 'whirling-strike') this.arthurSpin.accept(unit.id,this.jungleLifeId(unit));
    else if (kind === 'excalibur') {
      const aim=this.movementRawPosition(target),aimDistance=(candidate:Unit)=>{const p=this.movementRawPosition(candidate.pos);return(p.x-aim.x)**2+(p.z-aim.z)**2;};
      const victim = this.enemiesOf(unit).filter(enemy=>this.preparedArthurUltimateTarget(unit,enemy)).sort((a,b)=>aimDistance(a)-aimDistance(b))[0];
      if (!victim) return false;
      const root=createBrowserArthurUltimateRoot(victim.id),ownerLifeId=this.jungleLifeId(unit);
      this.arthurUltimateRoots.push({source:unit.id,ownerLifeId,root});this.arthurUltimateBindings.set(unit,{root,ownerLifeId,current:true});this.arthurUltimateDiagnostics.rootsCreated++;
    } else if (kind === 'scorching-barrage'||kind === 'chaos-cinder') {
      const parent=this.movementRawPosition(unit.pos),resolved=this.movementRawPosition(target);
      let direction={x:(resolved.x-parent.x)|0,y:0,z:(resolved.z-parent.z)|0};
      if(!direction.x&&!direction.z){const facing=this.movementRawPosition({x:unit.pos.x+Math.cos(unit.heading),y:unit.pos.y+Math.sin(unit.heading)});direction={x:(facing.x-parent.x)|0,y:0,z:(facing.z-parent.z)|0};}
      // Existing Game ordinary unit-rate profile; no native rate-installation claim.
      const cast:AngelaCast={source:unit.id,ownerLifeId:this.jungleLifeId(unit),root:createBrowserAngelaCastRoot(kind==='scorching-barrage'?14210:14220,{numerator:1n,denominator:1n}),target:{...target},direction:nativeProjectileNormalize1000(direction),damage:kind==='chaos-cinder'?damage*.4:damage,damageType};
      this.angelaCasts.push(cast);this.angelaCastBindings.set(unit,{cast,current:true});this.angelaCastDiagnostics(cast).accepted++;
    }
    else if (kind === 'blazing-brilliance') {
      const lifecycle=this.angelaRLifecycle(unit);if(!lifecycle.accept(this.jungleLifeId(unit)))return false;
      this.angelaRDiagnostics.accepted++;
      unit.channel=1;unit.heading=angle;
      const area:Area={ pos: { ...unit.pos }, radius: UNC.beamWidth, team: unit.team as Team, source: unit.id, delay: NATIVE_BEAM_TIMING.startSeconds, duration: NATIVE_BEAM_TIMING.endSeconds, tick: 0, damage: damage * .22, damageType, color, kind: 'beam', angle, length: 620, nativeBeam:{query:new BrowserAngelaBeamQuery(),ownerLifeId:this.jungleLifeId(unit)} };
      this.areas.push(area);this.angelaRBindings.set(unit,{lifecycle,area,ownerLifeId:this.jungleLifeId(unit),current:true});
    } else if (kind === 'arrow-volley') this.enterHouYiVolley(unit);
    else if (kind === 'afterglow') this.afterglowCasts.push({source:unit.id,rootMs:0,targetRaw:this.movementRawPosition(this.preparedAfterglowTarget(unit,target))});
    else if (kind === 'burning-sun-arrow') {
      if(unit.heroId!=='hou-yi')return false;
      const castId=this.houYiUltimate.request(unit.id,this.jungleLifeId(unit),{numerator:this.houYiUltimateClockPolicy.rootNumerator,denominator:this.houYiUltimateClockPolicy.rootDenominator},
        {numerator:this.houYiUltimateClockPolicy.childNumerator,denominator:this.houYiUltimateClockPolicy.childDenominator},{
          actual16930RootAndInstalledRateNoLaterMutation:true,ordinaryEffectiveSkin16900AndNoAvatarOrConditionalOverrides:true,
          ordinaryActionStartNoStopPhaseOrReentrantCallbacks:true,actualActor0SkillComponentAndContextSlot3:true,selectedExportedSpell3AndNamedManagedLegacyPath:true});
      this.houYiUltimateBindings.set(unit,{castId,ownerLifeId:this.jungleLifeId(unit),current:true});
      this.houYiUltimateDiagnostics.rootsCreated++;
    }
    return true;
  }

  private pulseLight(source:Unit,field:LightField) {
    const {pos,slot,radius}=field,rank=source.skillRanks[slot];
    for(const u of this.units){
      if(u.dead||watchGap(pos,u.pos)>radius)continue;
      if(slot===1 && u.heroId && u.team===source.team){
        const amount=Math.min(u.maxHp-u.hp,Math.round(170+55*rank+.3*source.power));
        if(amount<=0)continue;
        u.hp+=amount;
        this.floaters.push({pos:{...u.pos},color:'#8dffbf',text:'+'+amount,life:.8});
      } else if(slot!==1 && u.team!==source.team && (u.heroId||u.kind==='minion')){
        const amount=slot===0 ? 240+65*rank+source.power*.52 : 155+75*rank+source.power*.34;
        this.dealDamage(source,u,amount,true,NATIVE_DAMAGE_TYPE.magical);
      }
    }
  }

  private castLight(unit:Unit,slot:number,target:Point){
    const skill=oriel.skills[slot];
    if(!this.watch||unit.team==='neutral'||unit.mana<skill.mana)return false;
    const ratio=Math.min(1,skill.range/Math.max(1,watchGap(unit.pos,target)));
    const pos={x:unit.pos.x+(target.x-unit.pos.x)*ratio,y:unit.pos.y+(target.y-unit.pos.y)*ratio};
    const field={team:unit.team as Team,source:unit.id,pos,slot,radius:skill.radius,ms:slot===2?6000:650};
    this.watch.fields.push(field);
    unit.mana-=skill.mana;
    unit.cooldowns[slot]=skill.cooldown*(1-unit.haste);
    this.heroCooldownManager(unit);
    unit.animationSequence++;
    this.pulseLight(unit,field);
    return true;
  }

  private castSkillFor(unit: Unit, index: number, target: Point): boolean {
    if (!unit.heroId || unit.dead || this.isStunned(unit) || this.isSkillSilenced(unit)) return false;
    if(index===2&&this.angelaRInputOwned(unit)){
      const lifecycle=this.angelaR.get(unit)!,result=lifecycle.requestSameSlot3(this.angelaRHost(unit,lifecycle));
      if(result.outcome==='forbidden')this.angelaRDiagnostics.deniedCancels++;
      else if(result.outcome==='rejected-after-abort')this.angelaRDiagnostics.cancels++;
      else if(result.outcome==='execution-boundary')this.angelaRDiagnostics.unsupportedExecution++;
      // The selected current14230 route aborts before readiness. It does not
      // execute U11 or spend another skill cost; readytrue is left explicit.
      return false;
    }
    if(!this.prepareAngelaVoluntaryInput(unit,(index+1) as 1|2|3))return false;
    if(!this.heroCooldownReady(unit,index)||!unit.skillRanks[index])return false;
    if (unit.channel > 0 || this.arthurUltimateInputBlocked(unit)||this.houYiUltimate.inputBlocked(unit.id)) return false;
    if(unit.oriel)return this.castLight(unit,index,target);
    const skill = getHero(unit.heroId).skills[index];
    if(skill.kind==='afterglow')target=this.preparedAfterglowTarget(unit,target);
    const energyCost = nativeSkillEnergyCost(skill.nativeSkillId!, unit.skillRanks[index], unit.maxMana > 0);
    if (unit.mana < energyCost) {
      if (unit.player) this.announcement = { text: 'NOT ENOUGH MANA', subtext: 'Wait for your mana to regenerate', life: 1.2 };
      return false;
    }
    const damage = unit.heroId==='angela' && index===0 ? nativeAngelaS1Baseline(unit.skillRanks[0],Math.trunc(unit.power)) :
      (95 + unit.skillRanks[index] * 38 + unit.attack * .65 + unit.power * .7) * (index === 2 ? 1.45 : 1);
    if (!this.skillEffect(unit, skill.kind, target, damage)) return false;
    this.heroBasicOwners.delete(unit);
    if(skill.kind!=='chaos-cinder'&&skill.kind!=='scorching-barrage'){const cinder=this.angelaCastBindings.get(unit);if(cinder)cinder.current=false;}
    if(skill.kind!=='excalibur'){const leap=this.arthurUltimateBindings.get(unit);if(leap)leap.current=false;}
    if(skill.kind!=='burning-sun-arrow'){const sun=this.houYiUltimateBindings.get(unit);if(sun)sun.current=false;}
    if(skill.kind!=='blazing-brilliance'){const beam=this.angelaRBindings.get(unit);if(beam)beam.current=false;}
    if(unit.player&&skill.kind==='excalibur')this.playerNavigation.reset();
    if(skill.kind!=='excalibur'&&skill.kind!=='burning-sun-arrow'&&skill.kind!=='whirling-strike'&&skill.kind!=='chaos-cinder'&&skill.kind!=='scorching-barrage'){
      if(skill.kind!=='blazing-brilliance')unit.forbidMove = Math.max(unit.forbidMove, nativeSkillMovementSeconds(skill.nativeSkillId));
      unit.animationName = unit.heroId === 'angela' && index === 2 ? 'Spell3_1' : `Spell${index + 1}`; unit.animationSequence++;
    }
    if(skill.kind!=='whirling-strike'&&distance(target,unit.pos)>1e-9)unit.heading = Math.atan2(target.y - unit.pos.y, target.x - unit.pos.x);
    // Six ordinary roots request their default CD at first positive Action.
    // All R cooldowns use their recovered root/replacement producers.
    unit.mana -= energyCost;
    const slots=this.refreshHeroCooldownCaches(unit)!;
    if(index===0||index===1){if(!slots.acceptOrdinaryRoot(index,this.jungleLifeId(unit),skill.kind==='chaos-cinder'||skill.kind==='scorching-barrage'))throw new Error('Accepted ordinary root lost cooldown ownership');}
    for (let i = 0; i < 10; i++) this.spawnParticle(unit.pos, getHero(unit.heroId).color, 110);
    return true;
  }

  private cinderPool(projectile: Projectile,initialDeltaMs?:number,resolvedDirection?:NativeRawPoint) {
    const source=this.units.find(unit=>unit.id===projectile.source);
    // Game chooses an unchanged nonzero _BulletUseDir bag at track14 entry.
    // This explicit direction resolution does not infer a native live bag.
    const position=projectile.nativeCinder?.motion?.position??{...this.movementRawPosition(projectile.pos),y:Math.round((projectile.elevation??0)*1000)};
    const currentSourceForward=nativeProjectileNormalize1000(this.movementRawDirection(projectile.pos,{x:Math.cos(source?.heading??0),y:Math.sin(source?.heading??0)}));
    const direction=resolvedDirection??this.movementRawDirection(projectile.pos,projectile.velocity??{x:0,y:0});
    const forward=nativeS2PoolEntryDirection({actionBulletUseDir:direction,currentSourceForward},{selectedMoveType2BulletUseDir:true,commonInitializedFlatFrame:true,noDirectionHookOrCoordinateOverride:true}).direction;
    const nativePool=source?.heroId==='angela'?{relativeMs:0,firstFrameDeltaMs:initialDeltaMs,motion:prepareNativeS2PoolMotion(position,forward,BROWSER_ANGELA_S2_POOL),query:new BrowserAngelaPoolQuery(),ended:false,centerYRaw:position.y,radiusWorld:2.2 as const,ownerLifeId:this.jungleLifeId(source)}:undefined;
    this.areas.push({ pos: { ...projectile.pos }, radius: 130, team: projectile.team as Team, source: projectile.source, delay: 0, duration: nativePool?3:UNC.poolDuration, tick: 0, damage: projectile.damage, damageType: projectile.damageType, color: projectile.color, kind: 'cinder',nativePool });
  }

  private movementRawDirection(origin:Point,direction:Point):NativeRawPoint{
    const a=this.movementRawPosition(origin),b=this.movementRawPosition({x:origin.x+direction.x,y:origin.y+direction.y});
    return{x:(b.x-a.x)|0,y:0,z:(b.z-a.z)|0};
  }

  private angelaCastDiagnostics(cast:AngelaCast){return cast.root.skillId===14210?this.angelaS1Diagnostics:this.angelaCinderDiagnostics;}

  /** Player command route; AI and direct lab casts retain their explicit lower
   * level controller path. Native buffering admits abort denial, not arbitrary
   * cooldown/mana failure. Stored point payloads are immutable snapshots. */
  private requestSkillFor(source:Unit,index:number,target:Point){
    if(this.paused||this.result||!Number.isInteger(index)||index<0||index>2)return 'rejected' as const;
    if(this.castSkillFor(source,index,target)){
      if(source.heroId==='angela'&&index<2)this.angelaInputCache(source);
      return 'cast' as const;
    }
    if(source.heroId!=='angela'||source.dead||source.channel>0||this.isStunned(source)||this.isSkillSilenced(source)||
      !this.angelaInputRoot(source))return 'rejected' as const;
    const stored=this.angelaInputCache(source).store({slot:(index+1) as 1|2|3,target:{...target}},this.angelaInputClockMs);
    if(stored==='closed'||stored==='full')return 'rejected' as const;
    this.angelaInputUsed=true;return 'buffered' as const;
  }

  private angelaInputRoot(source:Unit){
    if(source.heroId!=='angela')return;
    const binding=this.angelaCastBindings.get(source),root=binding?.cast.root;
    if(binding?.current&&binding.cast.ownerLifeId===this.jungleLifeId(source)&&root?.entered&&!root.ended&&!root.stopQueued&&!root.delayLeft)return root;
  }

  private angelaInputCache(source:Unit){
    const ownerLifeId=this.jungleLifeId(source);let state=this.angelaInputCaches.get(source);
    if(!state||state.ownerLifeId!==ownerLifeId){
      state={ownerLifeId,cache:new BrowserAngelaInputCache<AngelaInputFrame>()};this.angelaInputCaches.set(source,state);
      const binding=this.angelaCastBindings.get(source),cast=binding?.cast;
      if(binding?.current&&cast?.ownerLifeId===ownerLifeId&&cast.cacheEnteredAtMs!==undefined&&!cast.root.delayLeft&&!cast.root.ended)state.cache.enter(cast.root.skillId,cast.cacheEnteredAtMs);
    }
    return state.cache;
  }

  private consumeAngelaInput(source:Unit){
    const state=this.angelaInputCaches.get(source);if(!state||state.ownerLifeId!==this.jungleLifeId(source)||source.dead)return;
    // Native cache-use checks requested-slot readiness before controller replay.
    // It consumes one attempt, even when that controller then rejects the cast.
    const result=state.cache.consume(this.angelaInputClockMs,frame=>!!this.refreshHeroCooldownCaches(source)?.state((frame.slot-1) as 0|1|2).ready,
      frame=>this.castSkillFor(source,frame.slot-1,{...frame.target}),targetId=>{
        if(this.isStunned(source)||source.channel>0||!this.basicCooldownReady(source)||!this.prepareAngelaVoluntaryInput(source,0))return false;
        // Keep the existing Game target/search bridge. The native frame's actor
        // ID is intent, not a retained actor pointer or guaranteed hit recipient.
        const target=this.nearestBasicEnemy(source,enemy=>enemy.id===targetId);if(!target)return false;
        this.basicAttack(source,target);
        // This new root was accepted inside an old root's cache Tick, after
        // the native manager snapshot. Its normal update starts next pass.
        const root=this.ordinaryBasicCasts.at(-1);if(root?.source===source.id)root.deferFirstUpdate=this.targetActionPhase;
        return true;
      });
    // Ordinary default rotation counter is0 in this Game profile. The native
    // query precedes current108 validation: release can still stop the parent,
    // but only current held input can request movement in the Actor phase.
    state.cache.consumeMove(result!=='empty',()=>this.prepareAngelaVoluntaryInput(source,14));
  }

  private prepareAngelaVoluntaryInput(source:Unit,reason:0|1|2|3|6|14){
    const binding=this.angelaCastBindings.get(source);
    if(!binding?.current||binding.cast.ownerLifeId!==this.jungleLifeId(source))return true;
    const result=requestBrowserAngelaCastInput(binding.cast.root,reason);
    if(result==='denied')return false;
    // Native SkillStop clears its own Action handle before later readiness.
    // Existing Game pre/post drains own the actual parent track cleanup.
    if(result==='requested')binding.current=false;
    return true;
  }

  private finishAngelaCast(cast:AngelaCast,source?:Unit){
    const cacheActive=cast.root.entered&&!cast.root.delayLeft;
    stopBrowserAngelaCastRoot(cast.root);
    if(!source||cast.ownerLifeId!==this.jungleLifeId(source))return;
    if(cacheActive)this.angelaInputCaches.get(source)?.cache.leave();
    const profile=browserAngelaCastProfile(cast.root.skillId);
    // After the first CD Tick this root owns no pending gate. A newer cast
    // may already own the same slot (for example after an external CD reset).
    if(!cast.root.entered)this.heroCooldownManager(source)?.cancelPendingOrdinaryRoot(profile.contextSlot===1?0:1,cast.ownerLifeId);
    if(source.animationSequence===cast.animationSequence&&source.animationName===profile.animationClip){
      source.animationName='';source.basicAnimation=undefined;source.animationSequence++;
    }
  }

  private flushAngelaCastStops(){
    if(!this.angelaCasts.length||!this.angelaCasts.some(c=>c.root.stopQueued))return;
    this.angelaCasts=this.angelaCasts.filter(cast=>{
      if(!cast.root.stopQueued)return true;
      this.finishAngelaCast(cast,this.units.find(u=>u.id===cast.source));this.angelaCastDiagnostics(cast).interrupted++;return false;
    });
  }

  private resetAngelaCastGeneration(unit:Unit){
    this.angelaCasts=this.angelaCasts.filter(cast=>{
      if(cast.source!==unit.id)return true;this.finishAngelaCast(cast,unit);return false;
    });this.angelaCastBindings.delete(unit);this.angelaInputCaches.delete(unit);
  }

  private advanceAngelaCasts(deltaMs:number){
    if(!this.angelaCasts.length)return;
    let created:Set<Projectile>|undefined,cacheTicks:Unit[]|undefined;
    this.angelaCasts=this.angelaCasts.filter(cast=>{
      const source=this.units.find(unit=>unit.id===cast.source),root=cast.root,profile=browserAngelaCastProfile(root.skillId),diagnostics=this.angelaCastDiagnostics(cast);
      if(!source||source.dead||cast.ownerLifeId!==this.jungleLifeId(source)){this.finishAngelaCast(cast,source);diagnostics.cancelled++;return false;}
      if(root.stopQueued)return true;
      const wasLeft=root.delayLeft,step=advanceBrowserAngelaCastRoot(root,deltaMs),binding=this.angelaCastBindings.get(source);
      const input=this.angelaInputCaches.get(source);
      if(step.firstPositive){cast.cacheEnteredAtMs=this.angelaInputClockMs;if(input?.ownerLifeId===cast.ownerLifeId)input.cache.enter(root.skillId,this.angelaInputClockMs);}
      if(!wasLeft&&root.delayLeft&&input?.ownerLifeId===cast.ownerLifeId){input.cache.leave();(cacheTicks??=[]).push(source);}
      if(step.firstPositive&&binding?.current&&binding.cast===cast){source.basicAnimation=undefined;source.animationName=profile.animationClip;source.animationSequence++;cast.animationSequence=source.animationSequence;}
      if(step.releaseRequested){
        if(root.skillId===14210){
          // Spawn7..11 accept in track order; no initial child update (d72false).
          const targetRaw=this.movementRawPosition(cast.target);
          for(let childIndex=0;childIndex<NATIVE_ANGELA_PROJECTILE_PROFILE.children.length;childIndex++)this.angelaS1Children.push({source:source.id,childIndex,target:{...cast.target},targetRaw:{...targetRaw},damage:cast.damage,damageType:cast.damageType});
        }else{
          const parentPosition={...this.movementRawPosition(source.pos),y:Math.round((source.nativeElevation??0)*1000)};
          const projectile=this.fireProjectile(source,cast.target,cast.damage,{pos:{...source.pos},velocity:{x:0,y:0},life:1,radius:17,color:getHero('angela').color,damageType:cast.damageType,kind:'skill',effect:'chaos-cinder',
            nativeCinder:{motion:null,query:createNativeS2QueryClock(),direction:cast.direction,start:{rootMs:root.rootMs,parentPosition,parentForward:cast.direction}}});
          (created??=new Set()).add(projectile);
          // Authored immediate child runs inside Spawn7, before later CD9.
          this.updateNativeCinder(projectile,source,deltaMs);
        }
        diagnostics.releases++;
      }
      if(step.firstPositive){const slots=this.refreshHeroCooldownCaches(source);if(slots?.deliverOrdinaryRootCd(profile.contextSlot===1?0:1,cast.ownerLifeId)){this.publishHeroCooldownView(source,slots);diagnostics.cooldownStarts++;}}
      if(root.ended){this.finishAngelaCast(cast,source);diagnostics.completed++;return false;}return true;
    });
    // A cache Tick can accept a new root. Run it after committing this old-root
    // snapshot so filter cannot discard a newly appended cast. New roots wait
    // for the next selected Game Action snapshot, without a synthetic update.
    if(cacheTicks)for(const source of cacheTicks)this.consumeAngelaInput(source);
    return created;
  }

  private updateNativeCinder(projectile:Projectile,source:Unit,deltaMs:number){
    const runtime=projectile.nativeCinder!;let accepted:Unit|undefined;
    const query=(sample:{position:NativeRawPoint;relativeMs:number})=>{
      const clock=advanceNativeS2QueryClock(runtime.query,'missile',sample.relativeMs,true);runtime.query=clock.state;
      if(!clock.workerInvoked)return{hitAcceptedByte:0,eliminationByte:0};
      const forward=runtime.direction,origin=this.movementRawPosition(source.pos),display=nativeDisplayLocalPoint(sample.position),proxy=sourceToSimulation(display);
      const candidates=this.enemiesOf(source).filter(target=>{
        if(this.structureProtected(target)||target.kind==='tower'||target.kind==='base')return false;
        const config=this.practiceSphereConfig(target);if(!config)return distance(target.pos,proxy)<target.radius+projectile.radius;
        return nativeS2MissileBoxSphere3D({boxCenterRaw:sample.position,sphereCenterRaw:{...this.movementRawPosition(target.pos),y:Math.round((target.nativeElevation??0)*1000)+config.centerRaw[1]},
          rightAxisRaw:{x:forward.z,y:0,z:-forward.x},upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:forward,
          halfExtentsRaw:{x:750,y:4000,z:750},boxBoundRaw:5656,effectiveSphereRadiusRaw:config.browserRadiusRaw,installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
      });
      // Source attacker-distance comparator; stable browser order breaks ties.
      candidates.sort((a,b)=>compareNativeS2SelectMode3(origin,this.movementRawPosition(a.pos),this.movementRawPosition(b.pos)));
      accepted=candidates[0];return{hitAcceptedByte:accepted?1:0,eliminationByte:0};
    };
    const advanced=runtime.start?startNativeS2Flight({rootActionMsAtDispatch:runtime.start.rootMs,initialChildFrameDeltaMs:deltaMs,parentPosition:runtime.start.parentPosition,parentForward:runtime.start.parentForward,resolvedBulletDirection:runtime.direction},BROWSER_ANGELA_S2_FLIGHT,query):
      advanceNativeS2Flight(runtime.motion!,runtime.motion!.childActionMs+deltaMs,BROWSER_ANGELA_S2_FLIGHT,query);
    runtime.start=null;runtime.motion=advanced.state;
    const previous=projectile.pos,display=nativeDisplayLocalPoint(advanced.state.position);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;projectile.travelled+=distance(previous,projectile.pos);
    if(accepted){this.enterCinderControl(source,accepted,deltaMs);for(let i=0;i<10;i++)this.spawnParticle(projectile.pos,projectile.color,140);}
    if(advanced.dependentResult){
      const plan=planNativeS2ConditionalActivation({actionTimeMs:advanced.state.childActionMs,actionDeltaMs:deltaMs,dependencyPublished:true,object2Position:advanced.state.position},BROWSER_ANGELA_S2_CONDITIONAL);
      this.cinderPool(projectile,plan.firstPoolLocalMs!,runtime.direction);
      // Native queues object2 actor removal and releases the particle context.
      // Browser removes this visual immediately; full native render timing is open.
      projectile.life=0;
    }else if(advanced.state.childActionMs>900)projectile.life=0;
  }

  private enterAngelaS1Children(children:typeof this.angelaS1Children,deltaMs:number){
    if(deltaMs===0){this.angelaS1Children.push(...children);return;}
    for(const child of children){
      // Existing actor-ID resolver: dead actors still resolve; absent actors do not.
      const source=this.units.find(u=>u.id===child.source);
      if(!source){this.angelaS1Diagnostics.missingSources++;continue;}
      const pose=this.nativeSpellPose(source);
      const motion=createNativeAngelaProjectile(child.childIndex,pose.positionRaw,pose.forwardRaw,child.targetRaw),display=nativeDisplayLocalPoint(motion.positionRaw);
      this.fireProjectile(source,child.target,child.damage,{pos:sourceToSimulation(display),velocity:{x:0,y:0},elevation:display.y,nativeMotion:motion,
        radius:10,life:1,color:getHero('angela').color,damageType:child.damageType,kind:'skill',effect:'scorching-barrage'});
      this.angelaS1Diagnostics.births++;
      // The ordinary projectile loop supplies this snapshot's full delta once.
    }
  }

  private practiceSphereConfig(target:Unit):PracticeConfiguredSphere|undefined{
    const profiles=NATIVE_ACTOR_COLLISION_CONFIG_PROFILES;
    const config:PracticeConfiguredSphere|undefined=target.heroId?(profiles.heroes as Record<string,PracticeConfiguredSphere>)[String(getHero(target.heroId).officialId)]:
      target.nativeUnitKey?(profiles.minions as Record<string,PracticeConfiguredSphere>)[target.nativeUnitKey]:
      target.kind==='monster'&&target.nativeJungleKey?NATIVE_JUNGLE_CONFIGURED_ACTORS[target.nativeJungleKey]?.configuredShape??undefined:undefined;
    return config?.typeRaw===2&&config.centerRaw[0]===0&&config.centerRaw[2]===0?config:undefined;
  }

  private projectileOverlaps(projectile:Projectile,target:Unit){
    if(projectile.nativeMotion){
      const config=this.practiceSphereConfig(target);
      if(config){
        // Source-configured sphere choice, not an observed current native shape.
        // Zero-XZ source centers need no target heading transform.
        const motion=projectile.nativeMotion;
        const forward=nativeProjectileNormalize1000({x:motion.forwardRaw.x,y:0,z:motion.forwardRaw.z});
        const offset=(axis:number)=>{const n=Math.imul(-500,axis);return Math.trunc(((n+(n<0?-500:500))|0)/1000)|0;};
        const center={x:(motion.positionRaw.x+offset(forward.x))|0,z:(motion.positionRaw.z+offset(forward.z))|0};
        const position=this.movementRawPosition(target.pos);
        return nativeAngelaS1BoxSphere2D({boxCenterRaw:center,rightAxisRaw:{x:forward.z,z:-forward.x},forwardAxisRaw:{x:forward.x,z:forward.z},
          sphereCenterRaw:position,effectiveSphereRadiusRaw:config.browserRadiusRaw});
      }
    }
    // Unrecovered jungle/legacy targets retain the previous proxy geometry.
    // Native3D fallback and dynamically replaced target shapes remain separate.
    return distance(target.pos,projectile.pos)<target.radius+projectile.radius;
  }

  private angelaBeamOverlaps(area:Area,source:Unit,target:Unit):boolean|undefined{
    const config=this.practiceSphereConfig(target);if(source.heroId!=='angela'||!config)return undefined;
    const origin={...this.movementRawPosition(area.pos),y:Math.round((source.nativeElevation??0)*1000)|0};
    const ray=this.movementRawPosition({x:area.pos.x+Math.cos(area.angle??0)*1000,y:area.pos.y+Math.sin(area.angle??0)*1000});
    const forward=nativeProjectileNormalize1000({x:(ray.x-origin.x)|0,y:0,z:(ray.z-origin.z)|0});
    const targetPosition=this.movementRawPosition(target.pos);
    // Explicit practice installation: ordinary Box24, source-configured sphere,
    // common flat frame and clear flags. Current trigger pose follows the caster
    // and existing browser beam angle; native parent-follow/aim/shape overrides
    // remain separate. Rendering scale is not a collision multiplier.
    return nativeAngelaS3BoxSphere3D({...nativeAngelaS3OrdinaryBox24Pose(origin,forward),
      sphereCenterRaw:{...targetPosition,y:(Math.round((target.nativeElevation??0)*1000)+config.centerRaw[1])|0},
      effectiveSphereRadiusRaw:config.browserRadiusRaw,installedTriggerKind:1,installedTargetKind:2,
      triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
  }

  private updateProjectiles(dt:number,integerDeltaMs=Math.trunc(dt*1000)){
    const ownPhase=!this.targetActionPhase,previous=this.equipmentProcDeltaMs;
    if(ownPhase){this.equipmentProcDeltaMs=integerDeltaMs;this.flushTargetActionStops('pre',integerDeltaMs);this.advanceEquipmentHealingActions(integerDeltaMs);}
    try{this.advanceProjectiles(dt,integerDeltaMs);}finally{if(ownPhase){this.flushTargetActionStops('post',integerDeltaMs);this.equipmentProcDeltaMs=previous;}}
  }

  private advanceProjectiles(dt: number,integerDeltaMs=Math.trunc(dt*1000)) {
    this.angelaInputClockMs=(this.angelaInputClockMs+integerDeltaMs)>>>0;
    const oldAngelaS1Children=this.angelaS1Children.length?this.angelaS1Children:undefined;
    if(oldAngelaS1Children)this.angelaS1Children=[];
    this.advanceTargetStatusActions(integerDeltaMs);
    // Fixed old-child snapshot precedes every S1/S2/R producer. In particular,
    // an S1 request made by a projectile cannot enter in this pass's areas.
    this.advanceAngelaAuxiliaryActions(integerDeltaMs);
    // Existing movement children are visited before this pass's producers;
    // fresh immediate children later receive this same full delta exactly once.
    this.advanceAngelaMovementActions(integerDeltaMs);
    this.advanceAngelaRActions(integerDeltaMs);
    this.advanceHeroCooldownActions(integerDeltaMs);
    const newCinderChildren=this.advanceAngelaCasts(integerDeltaMs);
    this.houYiUltimate.advanceActions(integerDeltaMs,this.houYiUltimateHost(integerDeltaMs));
    const activeSun=new Set(this.houYiUltimate.snapshots().map(c=>c.castId));for(const id of this.houYiBurstAccepted.keys())if(!activeSun.has(id))this.houYiBurstAccepted.delete(id);
    // Non-immediate ultimate children use the old snapshot before this pass's
    // root/field producers. Old fields follow roots; newly spawned fields wait
    // until the next pass and resolve their physical birth at child Enter.
    this.advanceArthurUltimateHurts(integerDeltaMs);
    const oldUltimateFields=[...this.arthurUltimateFields];
    this.updateArthurUltimateRoots(integerDeltaMs);
    this.updateArthurUltimateFields(oldUltimateFields,integerDeltaMs);
    this.updateArthurChargedRoots(integerDeltaMs);
    this.advanceArthurMarks(integerDeltaMs);
    this.advanceArthurChargedPrimary(integerDeltaMs);
    this.advanceArthurSpinHurts(integerDeltaMs);
    this.advanceArthurBasicHurts(integerDeltaMs);
    this.updateArthurBasicActions(integerDeltaMs);
    const oldStructureHurts=this.structureHurts;this.structureHurts=[];
    this.advanceStructureHurts(oldStructureHurts,integerDeltaMs);
    const newStructureChildren=this.releaseStructureCasts(integerDeltaMs);
    const oldExtraFanouts=this.houYiExtraFanouts;this.houYiExtraFanouts=[];
    const newS1Children=this.releaseHouYiS1Casts(integerDeltaMs);
    for(const fanout of oldExtraFanouts)this.advanceHouYiExtraFanout(fanout,integerDeltaMs,newS1Children);
    const fanoutSnapshot=this.houYiStrengthenedFanouts;this.houYiStrengthenedFanouts=[];
    const newStrengthenedChildren=this.advanceHouYiStrengthenedFanouts(fanoutSnapshot,integerDeltaMs);
    const oldMinionHurts=this.minionHurts;this.minionHurts=[];
    this.advanceMinionHurts(oldMinionHurts,integerDeltaMs);
    const newMinionChildren=this.releaseMinionAttacks(integerDeltaMs);
    const newBasicChildren=this.releaseOrdinaryBasicCasts(integerDeltaMs);
    if(oldAngelaS1Children)this.enterAngelaS1Children(oldAngelaS1Children,integerDeltaMs);
    for (const projectile of this.projectiles) {
      if(projectile.nativeMinion){if(!newMinionChildren.has(projectile))this.updateMinionProjectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeStructure||projectile.nativeStructurePending){if(!newStructureChildren.has(projectile))this.updateStructureProjectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeHouYiExtra||projectile.nativeHouYiExtraPending){if(!newS1Children.has(projectile))this.updateHouYiExtraProjectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeHouYiS1||projectile.nativeHouYiS1Pending){if(!newS1Children.has(projectile))this.updateHouYiS1Projectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeHouYiStrengthened||projectile.nativeHouYiStrengthenedPending){if(!newStrengthenedChildren.has(projectile))this.updateHouYiStrengthenedProjectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeBasic||projectile.nativeBasicPending){if(!newBasicChildren.has(projectile))this.updateOrdinaryBasicProjectile(projectile,integerDeltaMs);continue;}
      if(projectile.nativeCinder){const source=this.units.find(unit=>unit.id===projectile.source);if(source){if(!newCinderChildren?.has(projectile))this.updateNativeCinder(projectile,source,integerDeltaMs);}else projectile.life=0;continue;}
      let nativeQueries:ReturnType<typeof advanceNativeAngelaProjectile>['workerRequests']|undefined;
      if(projectile.nativeMotion){
        const previous=projectile.pos,advanced=advanceNativeAngelaProjectile(projectile.nativeMotion,integerDeltaMs);
        projectile.nativeMotion=advanced.state;nativeQueries=advanced.workerRequests;
        const display=nativeDisplayLocalPoint(advanced.state.positionRaw);projectile.pos=sourceToSimulation(display);projectile.elevation=display.y;
        projectile.travelled+=distance(previous,projectile.pos);projectile.life=advanced.state.objectEnded?0:1;
      }else{
        projectile.pos.x += projectile.velocity.x * dt; projectile.pos.y += projectile.velocity.y * dt;
        projectile.travelled += Math.hypot(projectile.velocity.x, projectile.velocity.y) * dt; projectile.life -= dt;
      }
      const source = this.units.find((unit) => unit.id === projectile.source);
      if (!source) { projectile.life = 0; continue; }
      if(nativeQueries?.length===0)continue;
      const candidates = this.enemiesOf(source).filter((target) => !this.structureProtected(target) &&
        !(projectile.effect === 'scorching-barrage' && NATIVE_ANGELA_HIT_FILTER_PROFILE.excludeNormalOrgans && (target.kind === 'tower' || target.kind === 'base')) &&
        this.projectileOverlaps(projectile,target));
      if (projectile.effect === 'scorching-barrage') {
        const seen = projectile.barrageHitTargets ??= new Set<number>();
        if(nativeQueries){
          let stopped=false;
          // Source components have separate windows/cadence/budgets. Native
          // candidate enumeration remains separate from this browser unit order.
          for(const query of nativeQueries){
            if(query.queryBudget!==1&&query.queryBudget!==32)throw new RangeError('Selected S1 source budget required');
            const vector=candidates.filter(hit=>(hit.kind==='hero')===(query.role==='hero'));
            // Source mode0 selection precedes per-target accepted history.
            // A rejected selected record does not refill from another actor.
            for(const index of nativeAngelaMode0SelectedIndicesPrepared(vector.length,query.queryBudget,this.angelaRangeSample(vector.length,query.queryBudget),
              {unchangedMode0AndSourcePositiveBudget:true,suppliedVectorAndRangeSample:true,noDynamicSelectionOverrides:true})){
              const hit=vector[index];if(seen.has(hit.id))continue;
              seen.add(hit.id);const stop=hit.kind==='hero';this.resolveProjectileHit(projectile,source,hit,stop,integerDeltaMs,query.role==='hero');
              if(stop){stopped=true;break;}
            }
            if(stopped)break;
          }
          continue;
        }
        let nonHeroCount = 0;
        // Existing endpoint geometry/unit order remains a browser proxy. The
        // source per-target limit and ordinary minion/hero stop policy apply.
        for (const hit of candidates) {
          if (seen.has(hit.id)) continue;
          if (hit.kind !== 'hero' && nonHeroCount++ >= NATIVE_ANGELA_S1_COLLISION_PROFILE.nonHeroQueryBudget) continue;
          seen.add(hit.id);
          const stop = hit.kind === 'hero' && NATIVE_ANGELA_S1_COLLISION_PROFILE.stopHitProcessingAfterHero;
          this.resolveProjectileHit(projectile, source, hit, stop,integerDeltaMs,hit.kind==='hero');
          if (stop) break;
        }
      } else if (candidates[0]) this.resolveProjectileHit(projectile, source, candidates[0], true,integerDeltaMs);
      else if (projectile.life <= 0 && projectile.effect === 'chaos-cinder') this.cinderPool(projectile);
    }
    // Source S1 children can be born behind a spawn at the edge of the flat
    // practice bounds. Their action lifetime owns removal; the old presentation
    // rectangle must not destroy them before their movement/visual tracks enter.
    this.projectiles = this.projectiles.filter((projectile) => projectile.life > 0 && (projectile.nativeMinion||projectile.nativeMotion ||projectile.nativeCinder||projectile.nativeStructure||projectile.nativeStructurePending||projectile.nativeBasic||projectile.nativeBasicPending||projectile.nativeHouYiStrengthened||projectile.nativeHouYiStrengthenedPending||projectile.nativeHouYiS1||projectile.nativeHouYiS1Pending||projectile.nativeHouYiExtra||projectile.nativeHouYiExtraPending||
      projectile.pos.x >= PROXY_BOUNDS.minX && projectile.pos.y >= PROXY_BOUNDS.minY && projectile.pos.x <= PROXY_BOUNDS.maxX && projectile.pos.y <= PROXY_BOUNDS.maxY));
    for(const unit of this.units){this.houYiPassives.get(unit)?.drain();this.syncHouYiPassive(unit);}
  }

  private resolveProjectileHit(projectile: Projectile, source: Unit, hit: Unit, consume: boolean,deltaMs=0,s1Auxiliary=false) {
    if (projectile.kind === 'attack' && source.heroId === 'hou-yi') this.applyHouYiPassiveHit(source,projectile.houYiHitProducer??'ordinary-main',deltaMs);
    // Practice selects ordinary14200/S2B1 dispatch. Its142291 combine applies
    // control, with no direct HURT function. Pool damage is a separate event,
    // even when it happens in the same outer update.
    const controlOnlyCinder=projectile.effect==='chaos-cinder' && source.heroId==='angela' &&
      nativeAngelaS2HasDirectInitialHurt(14220,NATIVE_ANGELA_S2_INITIAL_IMPACT.childProgramKey,14200)===false;
    const originatingSlot=projectile.kind==='attack'?0:projectile.effect==='chaos-cinder'?2:projectile.effect==='burning-sun-arrow'?3:1;
    if (projectile.effect==='scorching-barrage') {
      this.dealAngelaS1Damage(source,hit,deltaMs);
      // Same accepted source component carries Target1 then Target2. The
      // second combine is non-damaging142101, not another14200 passive hit.
      if(s1Auxiliary)this.requestAngelaAuxiliary(source,hit,'s1');
    }
    else if (!controlOnlyCinder && projectile.aoe > 0) {
      for (const target of this.enemiesOf(source)) if (distance(projectile.pos, target.pos) < projectile.aoe + target.radius) {
        this.dealDamage(source, target, projectile.damage, projectile.kind === 'skill', projectile.damageType,undefined,deltaMs,originatingSlot); this.applyControl(target, 'slow', projectile.slow);
      }
    } else if (!controlOnlyCinder) this.dealDamage(source, hit, projectile.damage, projectile.kind === 'skill', projectile.damageType,undefined,deltaMs,originatingSlot);
    if (projectile.effect === 'chaos-cinder') { this.applyControl(hit, 'stun', UNC.stun); this.cinderPool(projectile); }
    for (let i = 0; i < 10; i++) this.spawnParticle(projectile.pos, projectile.color, 140);
    if (consume) projectile.life = 0;
  }

  private createArthurSpinEffect(unit:Unit,life=this.jungleLifeId(unit),pending=false){
    for(const area of this.areas)if(area.nativeSpin&&area.source===unit.id)area.nativeSpin.effect.ended=true;
    const area:Area={pos:{...unit.pos},radius:Math.abs(sourceToSimulation({x:3.5,z:0}).x-sourceToSimulation({x:0,z:0}).x),team:unit.team as Team,source:unit.id,
      delay:0,duration:5,tick:0,damage:1,damageType:NATIVE_DAMAGE_TYPE.physical,color:getHero('arthur').color,kind:'spin',
      nativeSpin:{effect:createNativeArthurSpinEffect(),radiusWorld:3.5,history:new Map(),ownerLifeId:life,pending,entered:!pending}};
    this.areas.push(area);this.arthurSpinDiagnostics.effectRequests++;return area;
  }

  private advanceArthurSpinHurts(deltaMs:number){
    if(deltaMs<=0||!this.arthurSpinHurts.size)return;
    const snapshot=this.arthurSpinHurts;this.arthurSpinHurts=new Map();
    for(const hurt of snapshot.values()){
      const source=this.units.find(u=>u.id===hurt.source),target=this.units.find(u=>u.id===hurt.target);
      if(!source||!target||target.dead||this.jungleLifeId(source)!==hurt.sourceLife||this.jungleLifeId(target)!==hurt.targetLife){this.arthurSpinDiagnostics.ownerLoss++;continue;}
      const category=this.arthurMarkActor(target.id)?.category;
      if(category&&target.immune<=0&&arthurSpinControlEligible(category))this.enterArthurSpinControl(target,deltaMs);
      const amount=nativeArthurSpinBaseline(source.skillRanks[1],Math.trunc(source.attack));
      const armor=nativeArmorStage({amount,defense:Math.trunc(target.armor),targetLevel:target.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:NATIVE_DAMAGE_TYPE.physical});
      this.applyDamageAmount(source,target,armor.damage,2,undefined,166200);this.arthurSpinDiagnostics.hurtPackets++;
    }
  }

  private enterArthurSpinControl(target:Unit,deltaMs:number){
    const previous=this.arthurSpinControls.get(target);
    if(previous){previous.model.requestStop();previous.model.flushStops();this.leaveArthurSpinControl(target,previous.animationToken);}
    // Game lane movement is a per-Actor command, not a retained native move
    // handle. The restriction blocks the next command; released shots survive.
    this.arthurSpinDiagnostics.clearMoveRequests++;this.arthurSpinDiagnostics.stopSkillRequests++;
    target.channel=0;target.basicAnimation=undefined;target.animationName='Hit';target.animationSequence++;
    this.arthurSpinControls.set(target,{model:new BrowserArthurSpinControl(this.jungleLifeId(target),deltaMs,()=>this.interruptCurrentSkill(target)),animationToken:target.animationSequence});
    this.arthurSpinDiagnostics.controlEnters++;
  }

  private leaveArthurSpinControl(target:Unit,token:number){
    if(target.animationSequence===token&&target.animationName==='Hit'){target.animationName='';target.animationSequence++;}
    this.arthurSpinControls.delete(target);this.arthurSpinDiagnostics.controlLeaves++;
  }

  private updateAreas(dt: number,integerDeltaMs=Math.trunc(dt*1000)) {
    this.arthurSpin.advance(integerDeltaMs,this.arthurSpinHost);
    const newAfterglowChildren=this.releaseAfterglowCasts(integerDeltaMs);
    for (const area of this.areas) {
      if(area.nativeBeam){this.updateAngelaBeam(area,dt,integerDeltaMs);continue;}
      if(area.nativePool){this.updateAngelaPool(area,integerDeltaMs);continue;}
      if(area.nativeAfterglow){if(!newAfterglowChildren.has(area.nativeAfterglow))this.updateAfterglowArea(area,integerDeltaMs);continue;}
      const spin=area.nativeSpin;
      if(spin?.pending){spin.pending=false;continue;}
      if(spin?.effect.ended)continue;
      if(spin&&!spin.entered){if(integerDeltaMs===0)continue;spin.entered=true;}
      let spinQuery=false,spinRelativeMs=0;
      area.delay -= dt;area.tick -= dt;
      const source = this.units.find((unit) => unit.id === area.source);
      if (!source || source.dead || (spin&&this.jungleLifeId(source)!==spin.ownerLifeId)) { area.duration = 0;if(spin)spin.effect.ended=true;continue; }
      if (area.kind === 'spin') area.pos = { ...source.pos };
      if(spin){
        // Separate non-immediate S2E5 Action follows the selected current pose.
        // Its own clock clamps a crossing update to5000 before stopping.
        const step=advanceNativeArthurSpinEffect(spin.effect,spin.effect.requestedActionMs+integerDeltaMs,true,true);
        spin.effect=step.state;spinQuery=step.workerInvoked;spinRelativeMs=step.queryRelativeMs??5000;
      }
      if (area.delay <= 1e-9 && (spin?spinQuery:area.tick <= 1e-9)) {
        area.tick = area.kind === 'cinder' ? UNC.poolTick : 999;
        let spinCandidates=0;
        for (const enemy of this.enemiesOf(source)) {
          if(spin&&(enemy.kind==='tower'||enemy.kind==='base'))continue;
          let hit = distance(area.pos, enemy.pos) < area.radius + enemy.radius;
          if(spin){
            const config=this.practiceSphereConfig(enemy);
            if(config){
              hit=nativeArthurSpinSphere3D({triggerCenter:{...this.movementRawPosition(area.pos),y:Math.round((source.nativeElevation??0)*1000)},
                targetCenter:{...this.movementRawPosition(enemy.pos),y:Math.round((enemy.nativeElevation??0)*1000)+config.centerRaw[1]},
                effectiveTriggerRadiusRaw:3500,effectiveTargetRadiusRaw:config.browserRadiusRaw,installedTriggerKind:2,installedTargetKind:2,
                triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
            }
          }
          if (hit && area.damage > 0) {
            if(spin){
              // Explicit browser candidate order/budget. The shared166130
              // trigger takes its separate non-immediate mark/P5 action chain.
              if(spinCandidates++>=32)break;
              const history=spin.history.get(enemy.id)??{acceptedCount:0};
              if(nativeArthurSpinRepeatRejected(spinRelativeMs,history))continue;
              spin.history.set(enemy.id,{acceptedCount:history.acceptedCount+1,lastAcceptedRelativeMs:spinRelativeMs});
              // Rule3/max1 pending166200 contexts replace by target, across
              // casters. New non-immediate children wait for a later Action.
              this.arthurSpinHurts.delete(enemy.id);this.arthurSpinHurts.set(enemy.id,{source:source.id,target:enemy.id,sourceLife:this.jungleLifeId(source),targetLife:this.jungleLifeId(enemy)});
              this.arthurSpinControls.get(enemy)?.model.requestStop();
              this.arthurSpinDiagnostics.hurtRequests++;
              this.arthurMarks.request(166130,source.id,enemy.id,integerDeltaMs);
              continue;
            }
            this.dealDamage(source, enemy, area.damage, true, area.damageType,
              source.heroId==='angela' ? area.kind==='cinder'?14220:undefined : undefined,integerDeltaMs,area.kind==='spin'||area.kind==='cinder'||area.kind==='afterglow'?2:3);
            if (area.kind === 'afterglow' || area.kind === 'cinder') this.applyControl(enemy, 'slow', UNC.slow);
          }
        }
        for (let i = 0; i < 8; i++) this.spawnParticle(area.pos, area.color, area.radius);
      }
      area.duration = spin?Math.max(0,(5000-spin.effect.requestedActionMs)/1000):area.duration-dt;
    }
    this.areas = this.areas.filter((area) => area.nativeBeam?!area.nativeBeam.query.inspect().ended:area.nativeAfterglow?!area.nativeAfterglow.ended:area.nativeSpin?!area.nativeSpin.effect.ended:area.nativePool?!area.nativePool.ended:area.duration > 0);
  }

  private advanceAngelaAuxiliaryActions(deltaMs:number){
    this.angelaAuxiliaryChildren=this.angelaAuxiliaryChildren.filter(child=>{
      const source=this.units.find(u=>u.id===child.source),target=this.units.find(u=>u.id===child.target);
      // Explicit Game owner-loss policy, separate from raw-ID query histories.
      if(!source||!target||source.dead||target.dead||this.jungleLifeId(source)!==child.sourceLifeId||this.jungleLifeId(target)!==child.targetLifeId){
        this.angelaAuxiliaryDiagnostics.ownerLoss++;if(child.producer==='r')this.angelaBeamDiagnostics.auxiliaryOwnerLoss++;return false;
      }
      child.requestedMs+=deltaMs;
      if(!child.entered&&child.requestedMs>0){
        child.entered=true;target.auxiliaryBurns[source.id]=addNativeAngelaMark(target.auxiliaryBurns[source.id]);
        this.angelaAuxiliaryDiagnostics.entries++;if(child.producer==='r')this.angelaBeamDiagnostics.auxiliaryEntries++;
      }
      // Raw row duration0 preserves authored3000. A fresh whole skip still
      // enters then leaves; Leave does not remove the actor-owned14201 mark.
      if(child.requestedMs>3000){this.angelaAuxiliaryDiagnostics.leaves++;if(child.producer==='r')this.angelaBeamDiagnostics.auxiliaryLeaves++;return false;}
      return true;
    });
  }

  private requestAngelaAuxiliary(source:Unit,target:Unit,producer:'s1'|'s2'|'r'){
    this.angelaAuxiliaryDiagnostics.requests++;this.angelaAuxiliaryDiagnostics[producer==='s1'?'s1Requests':producer==='s2'?'s2Requests':'rRequests']++;
    if(producer==='r')this.angelaBeamDiagnostics.auxiliaryRequests++;
    this.angelaAuxiliaryChildren.push({source:source.id,target:target.id,sourceLifeId:this.jungleLifeId(source),targetLifeId:this.jungleLifeId(target),requestedMs:0,entered:false,producer});
  }

  private angelaRangeSample(count:number,budget:1|32){
    if(count<=budget)return null;
    this.angelaAuxiliaryDiagnostics.rangeSamples++;return this.angelaQueryRangeSample(count);
  }

  private angelaAuxiliaryCategoryPass(target:Unit){
    if(target.kind==='hero')return true;
    const lane=target.nativeUnitKey?(NATIVE_WAVE_UNITS as Readonly<Record<string,{cfgId:number}>>)[target.nativeUnitKey]:undefined;
    const jungle=target.nativeJungleKey?nativeJungleCategoryForKey(target.nativeJungleKey):undefined;
    const subtype=lane?1:jungle?.staticMonsterType,cfgId=lane?.cfgId??jungle?.cfgId;
    if(cfgId&&subtype!==undefined&&[1,2,3].includes(subtype)){
      // Explicit configured-source provider and ActorRoot+50=cfgId selection.
      // Lane units are native Monster1 too, rather than native Hero0.
      return nativeS2PoolOrdinaryCategoryGates({nativeActorType:1,nativeStaticSubtype:subtype as 1|2|3,actorField50:cfgId},
        {ordinaryDurationTemplate:true,noPropertyOrConfigOverrides:true,noSpecialHeroOrMonsterState:true,unchangedSourceSubtypeAndConfigValue:true}).track18CategoryPass;
    }
    // Existing unconfigured role proxy. It does not admit special/CALL actors,
    // zero native config operands or arbitrary current static providers.
    return false;
  }

  private updateAngelaPool(area:Area,deltaMs:number){
    const pool=area.nativePool!,source=this.units.find(u=>u.id===area.source);
    if(pool.ended||!source||source.dead||pool.ownerLifeId!==this.jungleLifeId(source)){pool.ended=true;pool.query.stop();area.duration=0;return;}
    pool.relativeMs+=pool.firstFrameDeltaMs??deltaMs;delete pool.firstFrameDeltaMs;
    if(pool.relativeMs>3000){pool.ended=true;pool.query.stop();area.duration=0;return;}
    pool.motion=advanceNativeS2PoolMotion(pool.motion,pool.relativeMs,BROWSER_ANGELA_S2_POOL).state;
    const display=nativeDisplayLocalPoint(pool.motion.position);area.pos=sourceToSimulation(display);pool.centerYRaw=pool.motion.position.y;
    area.duration=(3000-pool.relativeMs)/1000;
    // Fresh start-zero Duration waits for positive local time. Source225416 is
    // explicitly absent in the current Game; candidate marks do not supply it.
    if(pool.relativeMs===0)return;
    const queries=pool.query.advance(pool.relativeMs,0);
    for(const track of queries){
      this.angelaAuxiliaryDiagnostics[track===17?'poolDamageQueries':'poolAuxiliaryQueries']++;
      const vector=this.enemiesOf(source).filter(target=>{
        if(target.kind==='tower'||target.kind==='base'||track===18&&!this.angelaAuxiliaryCategoryPass(target))return false;
        const config=this.practiceSphereConfig(target);if(!config)return distance(area.pos,target.pos)<area.radius+target.radius;
        const center=this.movementRawPosition(area.pos),position=this.movementRawPosition(target.pos);
        return nativeS2PoolSpherePair({poolCenter:{...center,y:pool.centerYRaw},targetCenter:{...position,y:Math.round((target.nativeElevation??0)*1000)+config.centerRaw[1]},
          effectivePoolRadiusRaw:2200,effectiveTargetRadiusRaw:config.browserRadiusRaw,installedTriggerKind:2,installedTargetKind:2,
          triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true}).intersects;
      });
      for(const index of pool.query.selectedIndices(track,vector.length,this.angelaRangeSample(vector.length,32))){
        const target=vector[index];if(!pool.query.acceptCandidate(track,target.id))continue;
        if(track===17){
          this.angelaAuxiliaryDiagnostics.poolDamageDispatches++;this.dealDamage(source,target,area.damage,true,area.damageType,14220,deltaMs);
          this.enterAngelaS2Slow(source,target,deltaMs);
        }else this.requestAngelaAuxiliary(source,target,'s2');
      }
    }
    if(queries.length)for(let i=0;i<8;i++)this.spawnParticle(area.pos,area.color,area.radius);
  }

  private updateAngelaBeam(area:Area,dt:number,fullFrameDeltaMs=0){
    const beam=area.nativeBeam!,source=this.units.find(u=>u.id===area.source),root=source&&this.angelaR.get(source)?.inspect().root;
    if(beam.query.inspect().ended||!source||source.dead||beam.ownerLifeId!==this.jungleLifeId(source)||!root||root.stopped){
      beam.query.stop();area.duration=0;return;
    }
    // This root's ordinary update was already visited before the reaction.
    // Suppress later Game query work; C0/stop-only CD wait for the shared drain.
    if(root.stopQueued)return;
    area.pos={...source.pos};
    // Existing browser steering calibration is retained. Native conversion and
    // integer trig remain unresolved; source45 is not assumed degrees/second.
    if(source.player&&(this.input.pointerWorld.x||this.input.pointerWorld.y)){
      const desired=Math.atan2(this.input.pointerWorld.y-source.pos.y,this.input.pointerWorld.x-source.pos.x);
      const delta=Math.atan2(Math.sin(desired-area.angle!),Math.cos(desired-area.angle!));
      area.angle!+=clamp(delta,-dt,dt);source.heading=area.angle!;
    }
    const queries=beam.query.advance(root.currentMs);
    area.delay=Math.max(0,(300-root.currentMs)/1000);area.duration=Math.max(0,(3300-root.currentMs)/1000);
    // Current Game candidate enumeration, successful ordinary dispatch and
    // per-component order are explicit policies. No candidate32 truncation.
    for(const track of queries){
      this.angelaBeamDiagnostics[track===28?'damageQueries':'auxiliaryQueries']++;
      for(const target of this.enemiesOf(source)){
        if(target.kind==='tower'||target.kind==='base'||track===29&&!this.angelaAuxiliaryCategoryPass(target))continue;
        const dx=target.pos.x-area.pos.x,dy=target.pos.y-area.pos.y;
        const along=dx*Math.cos(area.angle!)+dy*Math.sin(area.angle!);
        const perpendicular=Math.abs(-dx*Math.sin(area.angle!)+dy*Math.cos(area.angle!));
        const hit=this.angelaBeamOverlaps(area,source,target)??(along>=0&&along<=(area.length??620)&&perpendicular<area.radius+target.radius);
        if(!hit||!beam.query.acceptCandidate(track,target.id))continue;
        if(track===28){
          this.angelaBeamDiagnostics.damageDispatches++;
          this.dealDamage(source,target,area.damage,true,area.damageType,14230,fullFrameDeltaMs);
        }else{
          this.requestAngelaAuxiliary(source,target,'r');
        }
      }
    }
    if(queries.length)for(let i=0;i<8;i++)this.spawnParticle(area.pos,area.color,area.radius);
  }

  private preparedAfterglowTarget(source:Unit,target:Point):Point{
    const p=this.movementRawPosition(source.pos),t=this.movementRawPosition(target),dx=t.x-p.x,dz=t.z-p.z;
    // Explicit base-range/no-extension browser input policy in source units.
    if(dx*dx+dz*dz<=10000*10000)return sourceToSimulation(nativeDisplayLocalPoint(t));
    const d=nativeDirectionDisplacementRaw({x:dx,y:0,z:dz},10000);
    return sourceToSimulation(nativeDisplayLocalPoint({x:p.x+d.x,y:0,z:p.z+d.z}));
  }

  private releaseAfterglowCasts(deltaMs:number){
    const created=new Set<BrowserHouYiS2Action>();
    this.afterglowCasts=this.afterglowCasts.filter(cast=>{
      const source=this.units.find(u=>u.id===cast.source);if(!source||source.dead)return false;
      cast.rootMs+=deltaMs;if(cast.rootMs<NATIVE_HOU_YI_S2_PROFILE.childSpawnRootMs)return true;
      const forward=nativeProjectileNormalize1000(this.movementRawDirection(source.pos,{x:Math.cos(source.heading),y:Math.sin(source.heading)}));
      const action=createBrowserHouYiS2Action(cast.targetRaw,forward),pos=sourceToSimulation(nativeDisplayLocalPoint(action.positionRaw));
      // Browser selects ordinary no-immediate-init / one snapshot manager pass.
      // Fresh children enter the next update; actual mode/dispatcher joins and
      // extra/reentrant native manager passes remain separately qualified.
      created.add(action);
      this.areas.push({pos,radius:Math.abs(sourceToSimulation({x:3,z:0}).x-sourceToSimulation({x:0,z:0}).x),team:source.team as Team,source:source.id,delay:.5,duration:1,tick:0,damage:1,damageType:NATIVE_DAMAGE_TYPE.magical,color:getHero('hou-yi').color,kind:'afterglow',nativeAfterglow:action});
      return false;
    });
    return created;
  }

  private updateAfterglowArea(area:Area,deltaMs:number){
    const action=area.nativeAfterglow!,source=this.units.find(u=>u.id===area.source);
    if(!source||source.dead){action.ended=true;area.duration=0;return;}
    const requests=advanceBrowserHouYiS2Action(action,deltaMs);
    area.delay=Math.max(0,(500-action.requestedChildMs)/1000);area.duration=Math.max(0,(1000-action.requestedChildMs)/1000);
    for(const request of requests){
      const {track,relativeEventMs}=request;let candidates=0;
      for(const enemy of this.enemiesOf(source)){
        if(enemy.kind==='tower'||enemy.kind==='base')continue;
        const config=this.practiceSphereConfig(enemy);
        let hit:boolean;
        if(config){
          hit=nativeHouYiS2SectorSphere3D({sectorCenterRaw:action.positionRaw,targetSphereCenterRaw:{...this.movementRawPosition(enemy.pos),y:Math.round((enemy.nativeElevation??0)*1000)+config.centerRaw[1]},forwardRaw:action.forwardRaw,
            effectiveSectorRadiusRaw:track.radiusRaw,effectiveSphereRadiusRaw:config.browserRadiusRaw,installedTriggerKind:3,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true,
            sourceDegreeRaw:360,sourceInnerRadiusRaw:0,sourceHeightRaw:10000,sourceRotationRaw:0});
        }else{
          const radius=Math.abs(sourceToSimulation({x:track.radiusRaw/1000,z:0}).x-sourceToSimulation({x:0,z:0}).x);
          hit=distance(area.pos,enemy.pos)<radius+enemy.radius; // Unknown-family legacy geometry only.
        }
        if(!hit)continue;
        if(candidates++>=32)break;
        if(nativeHouYiS2TargetHistoryRejects(track.history.get(enemy.id)??null,relativeEventMs))continue;
        const base=getHeroLevelBaseline('hou-yi',source.level).attack;
        const amount=nativeHouYiS2OrdinaryAmount(source.skillRanks[1],Math.trunc(source.attack),Math.trunc(base));
        const armor=this.magicalArmorStage(enemy,amount,this.captureMagicPenetration(source));
        this.applyDamageAmount(source,enemy,armor.damage,2,this.captureOrdinaryLifesteal(source,1),NATIVE_HOU_YI_S2_PROFILE[track.part].damageCombineId,1);
        this.enterAfterglowSlow(source,enemy,track.slowCombineId,deltaMs);
        // This records the adapter's admitted combine dispatch, even when a
        // shield absorbs HP damage. Native global/death interleaving is separate.
        track.history.set(enemy.id,{lastAcceptedRelativeMs:relativeEventMs,acceptedCount:1});
      }
    }
  }

  /** Historical arbitrary-delta fixture seam. The default browser uses the
   * source scheduler and the separate native logic/actor phases below. */
  update(rawDt:number){
    if(this.paused||this.result)return;
    if(this.nativePendingActorMs!==null)throw new Error('Cannot mix combined updates with a pending native actor phase');
    if(!Number.isFinite(rawDt)||rawDt<0)throw new RangeError('Nonnegative finite frame delta required');
    this.nativePresentationMotionActive=false;
    const dt=Math.min(rawDt,.04),delta=this.advanceFrameClock(dt);
    this.observeRenderDelta(rawDt);this.advanceWorld(dt,delta);this.advanceActors(dt,delta,false);this.advanceActions(dt,delta,false);this.finishFrame(dt);
  }

  observeRenderDelta(dt:number){if(Number.isFinite(dt)&&dt>0)this.lastFps=this.lastFps*.95+1/Math.max(dt,.001)*.05;}

  /** Source-selected d74=false named-consumer order. Physics/AGE receive the
   * configured whole logical delta, independently of rAF. Browser command and
   * BattleLogic component mapping remains prepared; no render interpolation is
   * inferred from these phases. A deferred actor phase can flush while paused. */
  updateNativeLogic(deltaMs:number,commands?:readonly PlayerInputCommand[],skillResult?:(index:number,accepted:boolean)=>void){
    if(!Number.isInteger(deltaMs)||deltaMs<1||deltaMs>1000)throw new RangeError('Bounded configured logical delta required');
    if(this.nativePendingActorMs!==null)throw new Error('Previous native actor phase must flush first');
    if(this.paused||this.result)return false;
    const dt=deltaMs/1000,delta=this.advanceFrameClock(dt);
    this.nativePresentationMotionActive=true;
    this.nativePendingActorMs=delta;this.nativeLogicFrames++;this.nativeLastDeltaMs=delta;
    // Explicit browser ingress before this frame's Actions. Keep event order
    // and copied aim; full original FrameSynchr/UI command scheduling is open.
    if(commands)for(const command of commands){
      if(command.kind==='attack')this.requestPlayerBasicAttack(command.targetMode);
      else if(command.kind==='skill'){const accepted=this.castSkillInput(command);skillResult?.(command.index,accepted);}
      else if(command.kind==='upgrade')this.upgradeSkill(command.index);
      else if(command.kind==='recall')this.recall();
      else if(command.kind==='recovery')this.recover();
      else if(command.kind==='flash')this.castFlash(command.direction);
    }
    this.captureNativePresentationMotion('actions',()=>this.advanceActions(dt,delta,true));this.advanceWorld(dt,delta);return true;
  }

  updateNativeActors(deltaMs:number){
    if(this.nativePendingActorMs===null)return false;
    if(deltaMs!==this.nativePendingActorMs)throw new RangeError('Actor phase must receive the pending source delta');
    const dt=deltaMs/1000;this.captureNativePresentationMotion('actors',()=>this.advanceActors(dt,deltaMs,true));this.finishFrame(dt);
    this.nativePendingActorMs=null;this.nativeActorFrames++;return true;
  }

  private advanceFrameClock(dt:number){
    this.elapsed+=dt;
    this.waveDeltaRemainder += dt * 1000;
    const waveDelta = Math.floor(this.waveDeltaRemainder + 1e-9);
    this.waveDeltaRemainder -= waveDelta;
    this.logicalElapsedMs+=waveDelta;
    this.sparkforgedBeams=this.sparkforgedBeams.filter(beam=>this.logicalElapsedMs-beam.startedMs<500&&beam.targetLifeId===this.jungleLifeId(beam.target));
    // Immediate equipment startup uses the full admitted frame delta, including
    // Actor-phase level refresh. Between passes the last frame is the prepared
    // browser transaction clock; before the first frame it is zero.
    this.equipmentFrameDeltaMs=waveDelta;
    return waveDelta;
  }

  private captureNativePresentationMotion(producer:BrowserMotionProducer,advance:()=>void){
    const snapshot=(unit:Unit):BrowserMotionSnapshot=>({position:{...unit.pos},dead:unit.dead});
    const before=new Map(this.units.map(unit=>[unit,snapshot(unit)]));
    advance();
    for(const unit of this.units)this.presentationMotion.set(unit,browserPresentationMotionAfterPhase(this.presentationMotion.get(unit),producer,before.get(unit),snapshot(unit)));
  }

  private advanceWorld(dt:number,waveDelta:number){
    this.advancePassiveBattleGold();
    for(const spawn of this.jungleCamps.advanceTo(this.logicalElapsedMs))this.spawnBrowserJungleMonster(spawn);
    this.announcement.life = Math.max(0, this.announcement.life - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.recovery.advanceActors(waveDelta);
    for (const respawn of this.monsterRespawns) {
      respawn.remaining -= dt;
      if (respawn.remaining <= 0) {
        respawn.unit.dead = false; respawn.unit.hp = respawn.unit.maxHp; respawn.unit.pos = { ...respawn.unit.spawn };
        this.units.push(respawn.unit);
      }
    }
    this.monsterRespawns = this.monsterRespawns.filter((respawn) => respawn.remaining > 0);
    for (const request of this.waveScheduler.update(waveDelta)) this.spawnNativeMinion(request);
    this.waveTimer = this.waveScheduler.nextBatchSeconds;
    this.advanceFountain(waveDelta);
    if (this.watch) {
      this.watch.fields=this.watch.fields.filter(f=>{
        const before=f.ms;
        f.ms-=waveDelta;
        if(f.slot===2 && [4000,2000].some(t=>before>t && f.ms<=t)){
          const source=this.units.find(u=>u.id===f.source);
          if(source&&!source.dead)this.pulseLight(source,f);
        }
        return f.ms>0;
      });
      const winner=this.watch.advance(waveDelta,this.units,(id,owner)=>this.buyItem(id,owner),this.assignment?.allies ?? []);
      if (winner) this.announcement={text:(winner==='blue'?'BLUE':'RED')+' CLAIMED '+this.watch.site.name.toUpperCase(),
        subtext:'100 gold per hero · 35s of river vision',life:3};
    }
    this.structureProtection.advance(++this.structureProtectionFrame,this.units.map(unit=>{
      const raw=this.movementRawPosition(unit.pos);
      return{id:unit.id,kind:unit.kind,team:unit.team,dead:unit.dead,nativeUnitKey:unit.nativeUnitKey,
        position:{x:raw.x,y:Math.round((unit.nativeElevation??0)*1000),z:raw.z}};
    }));
  }

  private advanceFountain(deltaMs:number){
    for(const area of this.fountainAreas){
      if(!advanceNativeFountainClock(area.clock,deltaMs))continue;
      const team=area.camp===1?'blue':'red';let accepted=0;
      for(const unit of this.units){
        if(unit.team!==team||!(unit.kind==='hero'||unit.kind==='minion'&&unit.nativeUnitKey||unit.kind==='monster'&&unit.nativeJungleKey))continue;
        if(!nativeFountainContainsRaw(area.centerRaw,this.movementRawPosition(unit.pos)))continue;
        accepted++;this.fountainDiagnostics.candidateVisits++;
        // Source simpleUpdate ignores dead actors after the query budget.
        if(!unit.dead){
          const currentHp=Math.trunc(unit.hp),maximumHp=Math.trunc(unit.maxHp);
          const nominal=nativeRecoveryHealthBaselinePrepared(maximumHp,1,NATIVE_FOUNTAIN_PROFILE.hpPercent,true);
          const amount=this.ordinaryHealingAmount(unit,nominal);
          const hp=nativeHeroRegenerationHPCommitPrepared({currentHP:currentHp,desiredHP:(currentHp+amount)|0,maximumHP:maximumHp},
            {positiveDeltaPermissionResolved:true,ordinarySetterNoOverride:true,noSetterHookMutation:true});
          this.fountainDiagnostics.hpPackets++;this.fountainDiagnostics.appliedHealth+=Math.max(0,hp-unit.hp);
          this.fountainDiagnostics.integerBridgeLoss+=Math.max(0,unit.hp-hp);unit.hp=hp;
          if(unit.heroId){
            const resourceKind=BROWSER_MANA_REGENERATION_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169].energyType;
            const request=nativeRecoveryManaRequestPrepared({currentMana:Math.trunc(unit.mana),maximumMana:Math.trunc(unit.maxMana),
              calculationType:1,amount:NATIVE_FOUNTAIN_PROFILE.magicBasisPoints,phase:0,resourceKind,resolvedConfigKind:0},
              {actualFunction58AndLiteralParameters:true,validTargetAndResourceHandles:true,noOtherAmountTermsOrParameterOverrides:true,neutralEnergyPreSetterHooks:true});
            if(request){
              const mana=Math.min(Math.trunc(unit.maxMana),Math.max(0,request.desiredMana));
              this.fountainDiagnostics.manaPackets++;this.fountainDiagnostics.appliedMana+=Math.max(0,mana-unit.mana);
              this.fountainDiagnostics.integerBridgeLoss+=Math.max(0,unit.mana-mana);unit.mana=mana;
            }
          }
        }
        if(accepted===NATIVE_FOUNTAIN_PROFILE.queryLimit)break;
      }
    }
  }

  private advancePassiveBattleGold(){
    // Prepared normal Map20011/default-rule1 baseline. Game supplies valid
    // ordinary hero properties with byteAD clear, scale1000 and no gold
    // compensation/buff modifiers. The current native manager was not read.
    const pulse=advanceNativePassiveGoldClock(this.passiveGoldClock,this.logicalElapsedMs>>>0,
      {dynamicPausedF8:false,battleLogic38aEnabled:true});
    this.passiveGoldClock=pulse.state;
    if(!pulse.workerInvocations)return;
    this.battleGold.workerInvocations+=pulse.workerInvocations;
    let heroAwards=0;
    for(const unit of this.units){
      if(unit.kind!=='hero')continue;
      const amount=nativePassiveGoldForEligibleActor(pulse,{validActorAndHeroProperty:true,
        goldGrowthDisabledAD:false,ordinaryScale1000AndNoIncomeModifiers:true});
      if(amount===0)continue;
      // Death does not disable the source ordinary gold-property predicate.
      // Gold's setter observers and optional income modifiers remain separate.
      unit.gold+=amount;heroAwards++;this.battleGold.heroAwards++;this.battleGold.goldAwarded+=amount;
    }
    this.battleGold.latest={logicalMs:this.logicalElapsedMs,rowIndex:pulse.rowIndex,
      baseGoldAmount:pulse.baseGoldAmount,rawSoulXp:pulse.rawSoulXp,heroAwards};
    // rawSoulXp is metadata: auto-XP has a separate compensation/delivery path.
  }

  private advanceHeroRegeneration(unit:Unit,actorDeltaMs:number){
    if(unit.kind!=='hero'||!unit.heroId)return;
    const row=BROWSER_HERO_REGENERATION_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169];
    const previous=this.heroRegeneration.get(unit)??{accumulatorMs:BROWSER_HERO_REGENERATION_PROFILE.initialAccumulatorMsPolicy};
    const amount=nativeHeroRegenerationProperty16Prepared({base:row.base,growthRaw:row.growthRaw,level:unit.level,
      flat58:BROWSER_HERO_REGENERATION_PROFILE.flat58Policy},true);
    const pulse=nativeHeroRegenerationPulse({accumulatorMs:previous.accumulatorMs,actorDeltaMs,controlState:unit.dead?1:4,
      currentHP:Math.trunc(unit.hp),property16:amount},true);
    this.heroRegeneration.set(unit,{accumulatorMs:pulse.accumulatorMs});
    if(unit.dead)this.heroRegenerationDiagnostics.deadUpdates++;
    if(!pulse.request)return;
    // Existing generic damage paths can hold fractional HP. This
    // explicit bridge samples integer current/max HP for the native setter;
    // it is not a claim that the full HP pipeline already uses native integers.
    const hp=nativeHeroRegenerationHPCommitPrepared({currentHP:Math.trunc(unit.hp),desiredHP:pulse.request.desiredHP,maximumHP:Math.trunc(unit.maxHp)},
      {positiveDeltaPermissionResolved:true,ordinarySetterNoOverride:true,noSetterHookMutation:true});
    this.heroRegenerationDiagnostics.requests++;
    this.heroRegenerationDiagnostics.appliedHealth+=Math.max(0,hp-unit.hp);
    this.heroRegenerationDiagnostics.integerBridgeLoss+=Math.max(0,unit.hp-hp);
    unit.hp=hp;
  }

  private resetHouYiUltimateGeneration(unit:Unit){
    this.houYiUltimateBindings.delete(unit);
    const host=this.houYiUltimateHost();this.houYiUltimate.removeActorGeneration(unit.id,host);
    for(const action of this.houYiUltimateAuxiliary)if(action.target===unit.id)action.stopRequested=true;
    host.flushAuxiliaryStops();this.houYiUltimateControls.delete(unit);this.houYiUltimateSlows.delete(unit);this.houYiUltimateVision.delete(unit);
  }

  private advanceManaRegeneration(unit:Unit,actorDeltaMs:number){
    if(unit.kind!=='hero'||!unit.heroId)return;
    const profile=BROWSER_MANA_REGENERATION_PROFILE;
    const row=profile.rows[getHero(unit.heroId).officialId as 142|166|169];
    if(row.energyType!==0)return; // Configured NoEnergy has no Magic recovery.
    const previous=this.manaRegeneration.get(unit)??{remainingMs:profile.initialRemainingMs};
    const amount=nativeManaRegenerationProperty32Prepared({baseRaw:row.baseRaw,growthRaw:row.growthRaw,soulLevel:unit.level},true);
    // Ordinary configured Magic, neutral Property32 modifiers and no energy
    // recovery Forbid contribution. Complete AGE/controller bindings remain
    // separate; generic stun/silence do not stand in for that native counter.
    const pulse=nativeManaRegenerationStep({remainingMs:previous.remainingMs,actorDeltaMs,intervalMs:profile.intervalMs,
      controlState:unit.dead?1:4,forbidRecoveryCount:0,currentMana:Math.trunc(unit.mana),property32:amount},true);
    this.manaRegeneration.set(unit,{remainingMs:pulse.remainingMs});
    if(unit.dead)this.manaRegenerationDiagnostics.deadUpdates++;
    if(!pulse.request)return;
    // Other legacy energy paths can still produce fractions. The
    // admitted ordinary setter bridge samples integer current/maximum mana.
    const mana=Math.min(Math.trunc(unit.maxMana),Math.max(0,pulse.request.desiredMana));
    this.manaRegenerationDiagnostics.requests++;
    this.manaRegenerationDiagnostics.appliedMana+=Math.max(0,mana-unit.mana);
    this.manaRegenerationDiagnostics.integerBridgeLoss+=Math.max(0,unit.mana-mana);
    unit.mana=mana;
  }

  private restoreHeroReviveResources(unit:Unit){
    if(!unit.heroId){unit.hp=unit.maxHp;unit.mana=unit.maxMana;return;}
    const resourceKind=BROWSER_MANA_REGENERATION_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169].energyType;
    // Full HP remains an explicit browser choice: the native HP-default
    // literal is unbound. MP10000 and ratio mode1 are source immediate defaults.
    const resources=nativeHeroReviveResourcesPrepared({maximumHP:Math.trunc(unit.maxHp),maximumMana:Math.trunc(unit.maxMana),
      currentMana:Math.trunc(unit.mana),healthRatio:10000,resourceKind},
      {unmodifiedRestorationGettersAndObservers:true,ordinaryHpSetterAccepted:true});
    unit.hp=resources.health;if(resources.mana!==null)unit.mana=resources.mana;
  }

  private advanceActors(dt:number,waveDelta:number,sourcePhases:boolean){
    // Source counter5c advances before logic/micro consumers. This Actor-pass
    // epoch supplies the same observed value for AI, including the legacy seam.
    this.actorDecisionFrame=(this.actorDecisionFrame+1)>>>0;
    this.flashAction.advanceActors(waveDelta);
    // Give the two mirrored heroes alternating first action. Do not reorder
    // the source unit list used by structure scans, collision or targeting.
    const redFirst=this.watch && this.actorDecisionFrame%2===0;
    for (const entry of this.units) {
      const unit=redFirst && entry.heroId ? this.counterparts.get(entry)??entry : entry;
      const structureCfg=this.structureSourceConfig(unit);
      if(structureCfg&&!unit.dead){
        const stats=this.preparedStructureStats(Number(structureCfg),this.logicalElapsedMs);
        unit.maxHp=stats.maxHp;unit.attack=stats.attack;unit.armor=stats.armor;unit.magicArmor=stats.magicArmor;
        // Current HP is independent; refreshing the base does not heal damage.
        unit.hp=Math.min(unit.hp,unit.maxHp);
      }
      if(unit.kind==='monster'&&unit.nativeJungleKey&&!unit.dead){
        // Explicit configured normal-property selection, matching the existing
        // lane adapter. Birth/current HP, overrides, per-actor remapping and
        // native refresh phase are independent admission requirements.
        const stats=nativeJungleConfiguredStatsPrepared(unit.nativeJungleKey,this.logicalElapsedMs,{
          actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true});
        unit.maxHp=stats.maxHp;unit.attack=stats.attack;unit.power=stats.power;
        unit.armor=stats.armor;unit.magicArmor=stats.magicArmor;unit.speed=stats.speedRaw;unit.hp=Math.min(unit.hp,unit.maxHp);
      }
      if (unit.kind === 'minion' && unit.nativeUnitKey && !unit.dead) {
        const stats = nativeMinionStats(unit.nativeUnitKey, this.elapsed * 1000);
        unit.maxHp = stats.maxHp; unit.attack = stats.attack;
        unit.armor = stats.armor; unit.magicArmor = stats.magicArmor; unit.speed = stats.speedRaw;
        // Source current HP is stored independently. A larger dynamic maximum
        // does not heal the actor; all selected rows have zero base HP regen.
        unit.hp = Math.min(unit.hp, unit.maxHp);
      }
      if(unit.nativeJungleSpawnId)this.jungleCombat.advanceActor(this.jungleLifeId(unit),waveDelta,this.jungleAttackHost());
      this.advanceBasicCooldown(unit,waveDelta,dt);
      unit.slow = Math.max(0, unit.slow - dt);
      unit.root = Math.max(0, unit.root - dt);
      const angelaRoot=this.angelaR.get(unit)?.inspect().root;
      for (const status of ['forbidMove', 'stun', 'silence', 'immune', 'channel', 'charge', 'volley', 'stackTime'] as const) {
        if(status==='channel'&&angelaRoot&&!angelaRoot.stopped)continue;
        unit[status] = Math.max(0, unit[status] - dt);
      }
      this.arthurMarks.advanceActorMarks(unit.id,waveDelta);
      const sparkforged=this.equipmentSparkforged.get(unit);
      if(sparkforged){sparkforged.resetOwnerLife(this.jungleLifeId(unit));sparkforged.advanceActorTime(waveDelta);}
      this.advanceHouYiVolley(unit,waveDelta);
      this.advanceBasicReplacement(unit,waveDelta);
      const minionReplacement=this.minionReplacements.get(unit);
      if(minionReplacement)advanceBrowserMinionReplacement(minionReplacement,waveDelta);
      this.arthurSelf.get(unit)?.advance(waveDelta);
      this.houYiPassives.get(unit)?.advance(waveDelta);this.syncHouYiPassive(unit);
      if(sourcePhases)this.deliverArthurPassive(unit,waveDelta);else this.advanceArthurPassive(unit,waveDelta);
      if (!unit.stackTime&&!this.houYiPassives.has(unit)) unit.attackStacks = 0;
      // Existing practice timer-before-impact phase; native relative phase is
      // not bound. Source expiry zeros layers and retains the mark object.
      for (const [id, burn] of Object.entries(unit.burns)) unit.burns[Number(id)]=advanceNativeAngelaMark(burn,waveDelta);
      for (const [id, mark] of Object.entries(unit.auxiliaryBurns)) unit.auxiliaryBurns[Number(id)]=advanceNativeAngelaMark(mark,waveDelta);

      this.advanceHeroCooldownActor(unit,waveDelta);
      const angelaR=this.angelaR.get(unit);if(angelaR)angelaR.advanceActors(waveDelta,this.angelaRHost(unit,angelaR));
      this.advanceHeroRegeneration(unit,waveDelta);
      this.advanceManaRegeneration(unit,waveDelta);
      if (unit.dead) {
        unit.corpseRemaining = Math.max(0, unit.corpseRemaining - dt);
        if (unit.kind === 'hero') {
          // Prepared ordinary controller state1 with constructor timer gates0.
          // Public seconds stay available to fixtures; Infinity explicitly holds
          // a prepared actor dead. Native subtraction retains negative overshoot.
          if(unit.respawn!==Infinity)unit.respawn=nativeOrdinaryHeroRespawnCountdownMs(Math.round(unit.respawn*1000),waveDelta)/1000;
          if (unit.respawn <= 0) {
            this.jungleActorLives.set(unit,(this.jungleActorLives.get(unit)??1)+1);
            this.resetArthurUltimateGeneration(unit);
            this.resetHouYiUltimateGeneration(unit);
            this.resetAngelaCastGeneration(unit);
            this.angelaR.delete(unit);this.clearAngelaRSelfEffect(unit);
            unit.dead = false; unit.nativeElevation=0; this.restoreHeroReviveResources(unit); unit.channel = 0; unit.forbidMove = 0; unit.immune = 0; unit.shield = 0; unit.stun = 0; unit.silence = 0; unit.charge = 0; unit.volley = 0; unit.attackStacks = 0; this.angelaMovement.get(unit)?.stop(); this.angelaMovement.delete(unit); unit.burns = {}; unit.auxiliaryBurns = {}; this.cinderControls.delete(unit); this.afterglowSlows.delete(unit); this.basicReplacements.delete(unit); this.arthurChargeReplacements.delete(unit); this.arthurSelf.get(unit)?.reset(); this.arthurSelf.delete(unit); this.arthurBasicControls.delete(unit); this.arthurChargedRoots=this.arthurChargedRoots.filter(cast=>cast.source!==unit.id); this.arthurChargedPrimary.removeTarget(unit.id); this.arthurChargedPrimary.removeSource(unit.id); this.arthurSilence.removeTarget(unit.id); this.arthurSilence.removeSource(unit.id); this.arthurPendingRootCommands=this.arthurPendingRootCommands.filter(request=>request.target!==unit.id&&request.source!==unit.id); this.arthurMarks.removeTarget(unit.id); this.arthurBasicCasts=this.arthurBasicCasts.filter(c=>c.source!==unit.id); this.arthurBasicHurts.removeTarget(unit.id); this.houYiPassives.delete(unit); this.houYiVolleys.delete(unit); unit.animationName = ''; unit.animationSequence++; unit.pos = { ...unit.spawn }; unit.pathIndex = 1;
            if (unit.player) {unit.nativeElevation=0;this.playerNavigation.reset();this.announcement = { text: 'BACK IN THE FIGHT', subtext: 'Your legend continues', life: 2 };}
          }
        }
        continue;
      }
      this.advanceArthurKnockupPhysical(unit,waveDelta);
      const previous = { ...unit.pos };
      if (unit.player) this.updatePlayer(dt, waveDelta);
      else if (unit.kind === 'hero' || unit.kind === 'minion' || unit.kind === 'monster') this.updateBot(unit, dt, waveDelta);
      else this.updateStructure(unit);
      if (distance(previous, unit.pos) > 0.1) unit.heading = Math.atan2(unit.pos.y - previous.y, unit.pos.x - previous.x);
    }
    this.houYiUltimate.advanceActors(waveDelta,this.houYiUltimateHost());
  }

  private advanceActions(dt:number,waveDelta:number,sourcePhases:boolean){
    const previous=this.equipmentProcDeltaMs;this.equipmentProcDeltaMs=waveDelta;
    this.flushTargetActionStops('pre',waveDelta);this.targetActionPhase=true;
    this.advanceEquipmentHealingActions(waveDelta);
    try{this.advanceActionPhase(dt,waveDelta,sourcePhases);}finally{this.targetActionPhase=false;this.flushTargetActionStops('post',waveDelta);this.equipmentProcDeltaMs=previous;}
  }

  private advanceActionPhase(dt:number,waveDelta:number,sourcePhases:boolean){
    this.flashAction.advanceActions(waveDelta,this.flashHost());
    if(this.player.dead)this.recallChannel.cancel();
    else if(this.recallChannel.advanceActions(waveDelta)){
      this.player.pos={...this.player.spawn};this.player.nativeElevation=0;this.playerNavigation.reset();
      this.announcement={text:'RETURNED TO BASE',subtext:'The fountain restores health and mana',life:2};
    }
    this.recovery.advanceActions(waveDelta,this.recoveryHost());
    this.advanceArcaneBootsActions(waveDelta);
    for(const effect of this.equipmentResistanceBoots.values())effect.advanceActions(waveDelta);
    for(const effect of this.equipmentFortitudeBoots.values())effect.advanceActions(waveDelta);
    for(const effect of this.equipmentEternityBlade.values())effect.advanceActions(waveDelta);
    for(const [unit,state] of this.equipmentSavantWrath)if(state.model.advanceActions(waveDelta))this.publishSavantPower(unit,state);
    this.advanceDoomsdayActions(waveDelta);
    this.advanceSparkforgedActions(waveDelta);
    this.advanceJungleActions(waveDelta);
    if(sourcePhases)for(const unit of this.units)this.advanceArthurPassiveActions(unit,waveDelta);
    this.advanceAngelaRepeatActions(waveDelta);
    this.updateProjectiles(dt,waveDelta);
    this.updateAreas(dt,waveDelta);
    this.registerSlowAuxiliaries();
  }

  private finishFrame(dt:number){
    this.units = this.units.filter((unit) => !unit.dead || unit.corpseRemaining > 0 || unit.kind === 'hero' || unit.kind === 'tower' || unit.kind === 'base');
    for (const particle of this.particles) {
      particle.pos.x += particle.velocity.x * dt; particle.pos.y += particle.velocity.y * dt;
      particle.velocity.x *= 0.94; particle.velocity.y *= 0.94; particle.life -= dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const floater of this.floaters) { floater.pos.y -= 42 * dt; floater.life -= dt; }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
    this.camera = toward(this.camera, this.player.pos, Math.min(distance(this.camera, this.player.pos), 850 * dt));
  }

  /** Read-only scene view for the native asset renderer. Simulation numbers
   * and legacy map coordinates remain calibration work, separate from art. */
  sceneState(viewer:Team='blue') {
    const sun=this.houYiUltimatePresentation();
    const watch=this.watch?.snapshot(viewer);
    const visible=(p:Point)=>watch?.sight.some(s=>watchGap(p,s.pos)<=s.radius);
    const projectiles=[...this.projectiles,...sun.projectiles,...this.jungleProjectilePresentation()];
    const areas=[...this.areas,...sun.areas];
    const shown=this.watch?this.units.filter(u=>this.watch!.spotted(viewer,u.id)):this.units;
    return { ...(watch?{watch}:{}), units: shown.map(unit=>this.presentationUnit(unit)) as readonly Readonly<Unit>[], projectiles: (watch?projectiles.filter(p=>visible(p.pos)):projectiles) as readonly Readonly<Projectile>[],
      areas: (watch?areas.filter(a=>visible(a.pos)):areas) as readonly Readonly<Area>[], floaters: (watch?this.floaters.filter(f=>visible(f.pos)):this.floaters) as readonly Readonly<Floater>[],
      camera: { ...this.camera }, player: this.presentationUnit(this.player), preview: this.skillPreview,
      recall: this.recallRemaining, world: WORLD, time: this.elapsed,
      ...(this.sparkforgedBeams.length?{sparkforgedBeams:this.sparkforgedBeams.filter(beam=>(!this.watch || this.watch.spotted(viewer,beam.target.id)) && beam.targetLifeId===this.jungleLifeId(beam.target)).map(beam=>({sequence:beam.sequence,sourceId:beam.source.id,targetId:beam.target.id,ageMs:this.logicalElapsedMs-beam.startedMs}))}:{}) };
  }

  /** Explicit inspection snapshot. Avoid collecting source histories in the render loop. */
  renderState() {
    return { ...this.sceneState(), minionAttacks:{...this.minionAttackDiagnostics,pendingHurts:this.minionHurts.length,
      roots:[...this.minionRoots].map(([unit,{action}])=>({sourceId:unit.id,skillId:action.skillId,targetId:action.targetId,rootMs:action.rootMs,released:action.released})),
      projectiles:this.projectiles.filter(p=>p.nativeMinion).length,policy:'selected31-lane-slots;unit-root-child-rate;prepared-RNG0..9;fixed-Action-snapshots;current-victim;neutral-hurt-modifiers' as const}, recallChannel:this.recallChannel.inspect(),structureProtection:this.structureProtection.inspect(),
      arthurSpin:{...this.arthurSpinDiagnostics,casts:this.arthurSpin.inspect(),pendingHurts:this.arthurSpinHurts.size,
        controls:this.units.flatMap(unit=>{const control=this.arthurSpinControls.get(unit);return control?[{targetId:unit.id,...control.model.inspect()}]:[];}),
        policy:'ordinary16600-unit-rate;D72-D73false;separate-fixed-Action-snapshots;conditional-nominal500-control;Game-candidate-order-and-neutral-hurt' as const},
      fountain:{...this.fountainDiagnostics,areas:this.fountainAreas.map(area=>({...area,clock:{...area.clock}})),
        policy:NATIVE_FOUNTAIN_PROFILE.policy},
      recovery:{...this.recovery.inspect(),...this.recoveryDiagnostics,selectedMapId:20011 as const,
        damageClearPolicy:'accepted-ordinary-hurt;packet13bfalse;valid-source-Unit;before-shield' as const},
      flash:{...this.flashAction.inspect(),...this.flashDiagnostics,skillId:BROWSER_FLASH_PROFILE.skillId,
        profile:'browser-selected-slot6-neutral-CD-frozen-frame0-ordinary-zero-offset' as const},
      heroCooldowns:{player:this.heroCooldowns.get(this.player)?.inspect(),equipmentProperty19:{...this.equipmentCooldownDiagnostics,latest:this.equipmentCooldownDiagnostics.latest.map(r=>({...r,cachesMs:[...r.cachesMs]}))},
        policy:'six-QE-first-positive-Action;integer-Actor;neutral-CD-flags-rate;AngelaR-source-root-and-replacement' as const},
      angelaR:{player:this.angelaR.get(this.player)?.inspect(),selfEffect:this.angelaRSelfEffects.get(this.player)?.inspect()??null,...this.angelaRDiagnostics,
        beam:{...this.angelaBeamDiagnostics,children:this.angelaAuxiliaryChildren.filter(c=>!c.producer||c.producer==='r').map(c=>({...c})),
          queries:this.areas.filter(a=>a.nativeBeam).map(a=>({source:a.source,...a.nativeBeam!.query.inspect()})),
          marks:this.units.filter(u=>Object.keys(u.auxiliaryBurns).length).map(u=>({target:u.id,marks:Object.entries(u.auxiliaryBurns).map(([source,mark])=>({source:Number(source),...mark}))})),
          policy:'root-integer-tracks28-29;raw-ID-history;unbounded-candidates;D73false-next-Action-snapshot;own-Actor14201-clock' as const},
        inputPolicy:'browser-current14230-owned-channel;native-mask3-stop-before-ready;no-U11-promotion-or-input-cache-replay' as const,
        selfEffectPolicy:'first-positive-selfHit5-before-ChangeSkill14;one-full-frame-child-start;rank-AP-neutral-baseline;own-kind3-admission;queued-depletion-pre-post-drains' as const},
      angelaMovement:{player:this.angelaMovement.get(this.player)?.inspect()??null,
        actors:this.units.filter(u=>this.angelaMovement.has(u)).map(u=>({source:u.id,...this.angelaMovement.get(u)!.inspect()})),
        policy:'prepared142901-own-rule4-max10;immediate-full-frame-unit-Action;depth0-Leave;ordinary-additive-property15' as const},
      angelaSlow:{...this.angelaSlowDiagnostics,
        targets:this.units.flatMap(unit=>{const state=this.angelaS2Slows.get(unit);return state?[{target:unit.id,...state.model.inspect()}]:[];}),
        policy:'prepared142290-rule4-max1;nominal1500-Action;immediate-full-frame-enter;queued-pre-post-Leave;resistance44zero-Game-immune-snapshot;shared11002' as const},
      afterglowSlow:{...this.afterglowSlowDiagnostics,
        targets:this.units.flatMap(unit=>{const state=this.afterglowSlows.get(unit);return state?[{target:unit.id,...state.model.inspect()}]:[];}),
        policy:'prepared169290-169291-rule3-max1;nominal2000-Action;immediate-full-frame;queued-pre-post-Leave;neutral-resistance;shared11002' as const},
      angelaInput:this.angelaInputUsed?{logicalMs:this.angelaInputClockMs,actors:this.units.flatMap(source=>{const state=this.angelaInputCaches.get(source);return state?.cache.used?[{sourceId:source.id,ownerLifeId:state.ownerLifeId,...state.cache.inspect()}]:[];}),
        policy:'prepared14210-14220-skill-frames;abort-denial-only;source-base-cap2;one-use-per-authored-Tick;fixed-point-snapshot;next-root-snapshot' as const}:null,
      angelaS1Root:{...this.angelaS1Diagnostics,casts:this.angelaCasts.filter(c=>c.root.skillId===14210).map(c=>({sourceId:c.source,ownerLifeId:c.ownerLifeId,rootMs:c.root.rootMs,entered:c.root.entered,released:c.root.released,delayAD:c.root.delayAD,pendingAC:c.root.pendingAC,stopQueued:c.root.stopQueued})),
        children:this.angelaS1Children.map(c=>({...c})),policy:'prepared14210-unit-rate;positive-Forbid350;Spawn7-11-before-CD12;d72false-next-positive-snapshot;live-actor0-birth;fixed-target;retained1066-parent' as const},
      angelaS2Root:{...this.angelaCinderDiagnostics,casts:this.angelaCasts.filter(c=>c.root.skillId===14220).map(c=>({sourceId:c.source,ownerLifeId:c.ownerLifeId,rootMs:c.root.rootMs,entered:c.root.entered,released:c.root.released,delayAD:c.root.delayAD,pendingAC:c.root.pendingAC,stopQueued:c.root.stopQueued})),
        policy:'prepared14220-unit-rate;positive-Forbid300;strict200-immediate-child-before-CD9;retained1000-parent;owned-context-stop' as const},
      angelaControl:{targets:this.units.flatMap(unit=>{const control=this.cinderControls.get(unit);return control?[{target:unit.id,...control.inspect()}]:[];}),
        policy:'prepared142291-rule4-max1;nominal1000-Action;immediate-full-frame-enter;queued-pre-post-Leave;neutral-duration-modifiers' as const},
      angelaAuxiliary:{...this.angelaAuxiliaryDiagnostics,children:this.angelaAuxiliaryChildren.map(c=>({...c})),
        pools:this.areas.filter(a=>a.nativePool).map(a=>({source:a.source,...a.nativePool!.query.inspect()})),
        marks:this.units.filter(u=>Object.keys(u.auxiliaryBurns).length).map(u=>({target:u.id,marks:Object.entries(u.auxiliaryBurns).map(([source,mark])=>({source:Number(source),...mark}))})),
        policy:'S1-same-component-Target2;S2-independent17-18;source225416-absent;mode0-browser-range-sample;old-children-before-all-producers;configured-ordinary-ActorType1-lane-and-jungle' as const},
      frame:{logicFrames:this.nativeLogicFrames,actorFrames:this.nativeActorFrames,lastDeltaMs:this.nativeLastDeltaMs,pendingActorMs:this.nativePendingActorMs},
      jungle:this.jungleCamps.snapshot(),
      jungleAttacks:{...this.jungleAttackDiagnostics,...this.jungleCombat.inspect(),policy:BROWSER_JUNGLE_GAMEPLAY_POLICY,
        actorLives:this.units.filter(u=>u.nativeJungleSpawnId).map(u=>({id:u.id,lifeId:this.jungleLifeId(u),...this.jungleCombat.presentation(this.jungleLifeId(u))})),
        retainedDeadSources:this.retiredJungleSources.size,projectilePositions:[...this.jungleProjectileViews.values()].map(p=>({childId:p.childId,skillId:p.skillId,positionRaw:p.positionRaw,childLocalMs:p.childLocalMs})),
        slows:[...this.jungleProjectileSlows.values()].map(s=>({targetLifeId:s.targetLifeId,sourceLifeId:s.sourceLifeId,layers:s.ownLayers,localMs:s.localMs,durationMs:s.durationMs,appliedPercentRaw:s.state?.savedAppliedPercentRaw??0})),
        slowPolicy:'resistance0-Game-immune-suppression;nominal2000;complete-old-leave-before-new-deferred-enter' as const,
        targetSubset:'configured-heroes' as const,filterBuffs:'explicit-absent-hunter-and-mode-buffs' as const,
        rangeAdmission:'configured-center-XZ' as const,interruptPolicy:'prerelease-source-death-cancels;hard-control-aborts-unported' as const,
        aiPolicy:'retaliation-group-help;wait-current-root;provisional-pursuit-leash-and-eligible-Actor-phase' as const,
        geometryPolicy:'source-dimensions-spheres;accepted-quantized-ray;unit-birth-scale;cell0' as const,
        projectileCommitPolicy:'requested-source-point-publishes-arrival' as const,projectileVisualPolicy:'existing-browser-marker' as const,
        nativeAiAndCadenceComplete:false as const,nativeHpPipelineComplete:false as const},
      creepIncome:{...this.creepIncome},
      heroXp:{...this.heroXp,outerModifiersInstalled:false as const,nativeLevelObserversComplete:false as const},
      battleGold:{...this.battleGold,clock:{...this.passiveGoldClock},profile:'prepared-normal-Map20011-default-rule1' as const,
        currentNativeManagerObserved:false as const,rawAutoXpApplied:false as const,incomeModifiersInstalled:false as const,
        actorEligibilityPolicy:'ordinary-hero-property-byteAD-clear' as const},
      structures:{...this.structureDiagnostics,pendingRoots:this.structureCasts.length,pendingHurts:this.structureHurts.length,
        liveChildren:this.projectiles.filter(p=>p.nativeStructure||p.nativeStructurePending).length,counterContextPolicy:'source-kind1-pvp16-true' as const},
      ordinaryHeroBasics:{interruptedRoots:this.heroBasicInterruptedRoots,
        current:this.units.flatMap(unit=>{const owner=this.heroBasicOwners.get(unit);return owner&&!owner.charged?[{sourceId:unit.id,skillId:owner.skillId,rootMs:owner.root.rootMs}]:[];}),
        rangedParents:this.ordinaryBasicCasts.map(c=>({sourceId:c.source,skillId:c.rootId,rootMs:c.rootMs,durationMs:c.durationMs,released:c.released,ended:c.ended})),
        policy:'prepared-latest-accepted-ordinary-root-no-external-AD' as const},
      criticalHits:{...this.criticalHitDiagnostics,playerExtra54:this.equipmentCriticalExtra54.get(this.player)??0,
        scope:'configured-hero-basic-packets;normal-heroes-and-monsters;organ-immunity11' as const,rngPolicy:'browser-uniform-seeded-session;zero-rate-no-draw' as const,nativePipelineComplete:false as const},
      physicalLifesteal:{...this.lifestealDiagnostics,playerExtra54:this.equipmentLifestealExtra54.get(this.player)??0,
        executionSelectorPolicy:0 as const,recoveryModifiersPolicy:this.equipmentHealingPercent(this.player)?'selected-item-Property35' as const:'neutral' as const,integerHPBridge:'truncate-current-and-maximum' as const,nativePipelineComplete:false as const},
      magicalLifesteal:{...this.magicalLifestealDiagnostics,playerExtra54:this.equipmentMagicalLifestealExtra54.get(this.player)??0,
        executionSelectorPolicy:0 as const,recoveryModifiersPolicy:this.equipmentHealingPercent(this.player)?'selected-item-Property35' as const:'neutral' as const,integerHPBridge:'truncate-current-and-maximum' as const,nativePipelineComplete:false as const},
      arthurSelf:this.arthurSelf.get(this.player)?.presentation()??null,
      heroRegeneration:{...this.heroRegenerationDiagnostics,playerAccumulatorMs:this.heroRegeneration.get(this.player)?.accumulatorMs??0,
        flat58Policy:0 as const,initialAccumulatorPolicy:0 as const,integerHPBridge:'truncate-into-native-setter' as const},
      manaRegeneration:{...this.manaRegenerationDiagnostics,playerRemainingMs:this.manaRegeneration.get(this.player)?.remainingMs??null,
        profile:'configured-Magic-function3-neutral-modifiers' as const,intervalMs:BROWSER_MANA_REGENERATION_PROFILE.intervalMs,
        initialRemainingMs:BROWSER_MANA_REGENERATION_PROFILE.initialRemainingMs,forbidRecoveryCountPolicy:0 as const,
        lifecyclePolicy:'retain-resource-clock-through-death-and-respawn' as const,
        integerManaBridge:'truncate-current-and-maximum-into-ordinary-clamp' as const,nativeSetterHooksComplete:false as const},
      houYiUltimate:{...this.houYiUltimateDiagnostics,...this.houYiUltimate.presentation(),snapshots:this.houYiUltimate.snapshots(),
        candidateSubset:'known-heroes-configured-lane-and-jungle',
        configuredJungleKeys:this.units.filter(u=>u.kind==='monster'&&u.nativeJungleKey).map(u=>({id:u.id,key:u.nativeJungleKey})),
        outsideCandidateSubsetIds:this.units.filter(u=>!u.dead&&['hero','minion','monster'].includes(u.kind)&&!this.houYiUltimateQueryIdentity(u)).map(u=>u.id),
        auxiliaryActions:this.houYiUltimateAuxiliary.length,
        slowContributions:this.units.flatMap(u=>{const s=this.houYiUltimateSlows.get(u);return s?[{targetId:u.id,percent64:s.percent64,instances:s.instances.size}]:[];}),
        visionContributions:this.units.flatMap(u=>{const v=this.houYiUltimateVision.get(u);return v?[{targetId:u.id,camp1Kind1:v.camp1,camp2Kind1:v.camp2,instances:v.instances.size}]:[];}),
        profile:'frozen-observed-rate1-configured-spheres-Game-order-all-visible' as const},
      arthurUltimate:{...this.arthurUltimateDiagnostics,pendingRoots:this.arthurUltimateRoots.length,pendingFields:this.arthurUltimateFields.length,
        physicalStates:this.units.flatMap(unit=>{const physical=this.arthurKnockupMotions.get(unit);return physical?[{targetId:unit.id,
          controllerCounter240:physical.state.controllerCounter240,physicalEa:physical.state.physicalEa,
          installed:physical.state.installed,floating:physical.state.floatingF3,forbidContributions:physical.state.trackedForbidMoveTokens.length}]:[];}),
        pendingHurts:this.arthurUltimateHurts.presentation().pendingActions,pendingKnockups:this.arthurKnockups.presentation().pendingActions,
        playerRootMs:this.arthurUltimateRoots.filter(c=>c.source===this.player.id).at(-1)?.root.rootMs??null,
        playerMotionUnsupported:this.arthurUltimateRoots.filter(c=>c.source===this.player.id).at(-1)?.root.motionUnsupported??null,
        fieldSectors:this.arthurUltimateFields.flatMap(field=>{const sector=field.graph.inspect().sector;return sector?[sector]:[]}),
        queryPolicy:'configured-spheres-Game-order-budget32' as const,cooldownRequestPolicy:'normal-root7-positive-tick-special-stop-unresolved' as const},
      arthurPassive:{...this.arthurPassiveDiagnostics,player:this.arthurPassives.get(this.player)?.actions.presentation()??null,
        propertyPolicy:'ordinary-pools-and-pre-controller-source-movement' as const,phasePolicy:this.nativeLogicFrames?'source-d74-false-actions-before-actors':'legacy-actor-before-action-snapshot'},
      arthurBasic:{...this.arthurBasicDiagnostics,...this.arthurBasicHurts.presentation(),hurtContexts:this.arthurBasicHurts.inspect(),pendingRoots:this.arthurBasicCasts.length,
        controls:this.units.flatMap(unit=>(this.arthurBasicControls.get(unit)??[]).map(control=>({targetId:unit.id,combineId:control.combineId,actionId:control.actionId,...control.model.inspect()}))),
        playerRoots:this.arthurBasicCasts.filter(cast=>cast.source===this.player.id).length},
      arthurMarks:{...this.arthurMarks.presentation(),pendingChargedAdds:this.arthurPendingRootCommands.filter(command=>command.combineId===166120).length,appliedMagicalRequests:this.arthurMarkDamageRequests,
        playerAuraPercent:this.arthurMarks.movementPercent(this.player.id)},
      arthurSilence:{...this.arthurSilence.presentation(),playerSkillsForbidden:this.arthurSilence.skillsForbidden(this.player.id)},
      arthurCharged:{...this.arthurChargedPrimary.presentation(),...this.arthurChargedDiagnostics,pendingDirectRequests:this.arthurPendingRootCommands.filter(command=>command.route==='direct'&&command.combineId===166100).length,pendingCommands:this.arthurPendingRootCommands.length,
        pendingRoots:this.arthurChargedRoots.length,playerRootMs:this.arthurChargedRoots.filter(cast=>cast.source===this.player.id).at(-1)?.root.rootMs??null,
        playerDelayAbort:this.arthurChargedRoots.filter(cast=>cast.source===this.player.id).map(c=>({rootMs:c.root.rootMs,AD:c.root.delayAD,AC:c.root.pendingAC,stopQueued:c.root.stopQueued})),
        playerMotionUnsupported:this.arthurChargedRoots.filter(cast=>cast.source===this.player.id).at(-1)?.motionUnsupported??null,
        queryGeometryPolicy:'configured-frozen-Game-order32' as const,producerPolicy:'prepared-primary-map-Move12-retained-predicates' as const},
      combat:{selectedBasicSkill:this.selectedBasicSkill(this.player),s1Active:this.houYiVolleys.get(this.player)?.active??false,
        s1RemainingMs:this.houYiVolleys.get(this.player)?.remainingMs??0,s1Casts:this.houYiS1Casts.filter(c=>c.source===this.player.id).length,
        s1MainChildren:this.projectiles.filter(p=>p.source===this.player.id&&(p.nativeHouYiS1||p.nativeHouYiS1Pending)).length,
        s1ExtraChildren:this.projectiles.filter(p=>p.source===this.player.id&&(p.nativeHouYiExtra||p.nativeHouYiExtraPending)).length,
        s1ExtraFanouts:this.houYiExtraFanouts.filter(f=>f.source===this.player.id).length,s1ExtraEmissions:this.houYiPlayerExtraEmissions},
      navigation:{...this.playerNavigation.lastResult,resolvedSteps:this.playerNavigation.resolvedSteps,segmentEntrySteps:this.playerNavigation.segmentEntrySteps,unsupportedSteps:this.playerNavigation.unsupportedSteps} };
  }

  snapshot(): Snapshot {
    return {
      heroId: this.heroId, time: this.elapsed, blueKills: this.blueKills, redKills: this.redKills,
      playerLevel: this.player.level, playerHealth: this.player.hp, playerMaxHealth: this.player.maxHp,
      playerMana: this.player.mana, playerMaxMana: this.player.maxMana, playerXp: this.player.xp,
      playerXpNext: this.player.xpNext, playerAlive: !this.player.dead, respawn: this.player.respawn,
      cooldowns: [...this.player.cooldowns], shield: this.player.shield, result: this.result, fps: this.lastFps,
      gold: Math.floor(this.player.gold), inventory: [...this.player.inventory], skillRanks: [...this.player.skillRanks], skillPoints: this.player.skillPoints,
      recall: this.recallRemaining, recallDuration:this.recallChannel.inspect().channelMs/1000, recoveryCooldown: this.recovery.inspect().cooldownMs/1000, flashCooldown: this.flashAction.inspect().cooldownMs/1000, nextWave: this.waveTimer,
      blueTowers: this.units.filter((unit) => unit.kind === 'tower' && unit.team === 'blue' && !unit.dead).length,
      redTowers: this.units.filter((unit) => unit.kind === 'tower' && unit.team === 'red' && !unit.dead).length,
      scores: this.units.filter((unit) => unit.kind === 'hero').map((unit) => ({ id: unit.id, heroId: unit.heroId!, ...(unit.oriel?{oriel:true}:{}), name: unit.name, team: unit.team as Team, player: !!unit.player, level: unit.level, kills: unit.kills, deaths: unit.deaths, gold: Math.floor(unit.gold), alive: !unit.dead, inventory: [...unit.inventory] })),
    };
  }

  private worldTransform(width: number, height: number) {
    const scale = clamp(Math.min(width / 1200, height / 760), 0.62, 1.08);
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * 12 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * 12 : 0;
    const viewX = clamp(this.camera.x, width / scale / 2 - 250, WORLD.width - width / scale / 2 + 250);
    const viewY = clamp(this.camera.y, height / scale / 2 - 180, WORLD.height - height / scale / 2 + 180);
    return { scale, x: width / 2 - viewX * scale + shakeX, y: height / 2 - viewY * scale + shakeY };
  }

  private worldRingPath(ctx:CanvasRenderingContext2D,point:Point,radiusWorld:number){
    const center=nativeDisplayLocalPoint(this.movementRawPosition(point));ctx.beginPath();
    for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,p=sourceToSimulation({x:center.x+Math.cos(a)*radiusWorld,z:center.z+Math.sin(a)*radiusWorld});if(!i)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.closePath();
  }

  screenToWorld(point: Point, width: number, height: number): Point {
    const transform = this.worldTransform(width, height);
    return { x: (point.x - transform.x) / transform.scale, y: (point.y - transform.y) / transform.scale };
  }

  private drawTerrain(ctx: CanvasRenderingContext2D) {
    if (this.terrain) { ctx.drawImage(this.terrain, 0, 0); return; }
    this.terrain = document.createElement('canvas');
    this.terrain.width = WORLD.width; this.terrain.height = WORLD.height;
    const map = this.terrain.getContext('2d')!;
    const random = (x: number, y: number) => (Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
    const laneDistance = (pos: Point) => Math.min(...LANE_NAMES.flatMap((lane) => LANES[lane].slice(1).map((end, i) => {
      const start = LANES[lane][i];
      const along = clamp(((pos.x - start.x) * (end.x - start.x) + (pos.y - start.y) * (end.y - start.y)) / Math.max(1, distance(start, end) ** 2), 0, 1);
      return distance(pos, { x: start.x + along * (end.x - start.x), y: start.y + along * (end.y - start.y) });
    })));
    const gradient = map.createRadialGradient(1200, 800, 50, 1200, 800, 1500);
    gradient.addColorStop(0, '#365951'); gradient.addColorStop(1, '#183632');
    map.fillStyle = gradient; map.fillRect(0, 0, WORLD.width, WORLD.height);
    for (let x = 20; x < WORLD.width; x += 28) for (let y = 20; y < WORLD.height; y += 28) {
      map.fillStyle = random(x, y) > 0 ? '#c9d08c09' : '#00151910';
      map.beginPath(); map.ellipse(x + random(x, y) * 12, y, 12, 3, random(y, x), 0, Math.PI * 2); map.fill();
    }
    map.lineCap = 'round'; map.lineJoin = 'round';
    for (const lane of LANE_NAMES) {
      const points = LANES[lane];
      map.beginPath(); map.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) map.lineTo(point.x, point.y);
      map.strokeStyle = '#0b262a'; map.lineWidth = 152; map.stroke();
      map.strokeStyle = '#6e806d'; map.lineWidth = 134; map.stroke();
      map.strokeStyle = '#8b9381'; map.lineWidth = 116; map.stroke();
      map.strokeStyle = '#bcc2a510'; map.lineWidth = 76; map.stroke();
    }
    for (let x = 70; x < WORLD.width; x += 47) for (let y = 60; y < WORLD.height; y += 43) {
      if (laneDistance({ x, y }) > 54) continue;
      map.strokeStyle = '#526b654a'; map.lineWidth = 1.5;
      map.strokeRect(x + random(x, y) * 6, y, 40, 35);
      map.fillStyle = '#c8cdb31a'; map.fillRect(x + 2, y + 2, 35, 2);
    }
    map.beginPath(); map.moveTo(-100, 900); map.bezierCurveTo(650, 650, 1350, 940, 2500, 580);
    map.strokeStyle = '#213f3d'; map.lineWidth = 180; map.stroke();
    map.strokeStyle = '#31717b'; map.lineWidth = 139; map.stroke();
    map.strokeStyle = '#4a929928'; map.lineWidth = 92; map.stroke();
    map.strokeStyle = '#b2e3d322'; map.lineWidth = 2; map.setLineDash([22, 45]); map.stroke(); map.setLineDash([]);
    // Flat stone bridges keep each lane readable across the river.
    for (const [x, y, angle] of [[210, 823, 0], [1200, 802, 1.02], [2190, 654, 0]]) {
      map.save(); map.translate(x, y); map.rotate(angle);
      map.fillStyle = '#6e8b87'; map.fillRect(-66, -95, 132, 190);
      map.strokeStyle = '#abc0ad'; map.lineWidth = 7; map.strokeRect(-70, -98, 140, 196);
      map.strokeStyle = '#3c6265'; map.lineWidth = 2;
      for (let step = -75; step < 90; step += 28) { map.beginPath(); map.moveTo(-61, step); map.lineTo(61, step); map.stroke(); }
      map.restore();
    }
    for (let x = 85; x < WORLD.width; x += 135) for (let y = 75; y < WORLD.height; y += 121) {
      const pos = { x: x + random(x, y) * 35, y: y + random(y, x) * 25 };
      if (laneDistance(pos) < 105 || Math.abs(pos.y - (900 - pos.x * .12)) < 110 || distance(pos, BLUE_BASE) < 220 || distance(pos, RED_BASE) < 220) continue;
      map.fillStyle = '#102b2c66'; map.beginPath(); map.ellipse(pos.x + 10, pos.y + 17, 49, 24, -.2, 0, Math.PI * 2); map.fill();
      if (random(x + 1, y) > .25) {
        map.fillStyle = '#2c4846'; map.beginPath(); map.moveTo(pos.x - 35, pos.y + 15); map.lineTo(pos.x - 25, pos.y - 22); map.lineTo(pos.x + 12, pos.y - 36); map.lineTo(pos.x + 38, pos.y + 12); map.closePath(); map.fill();
        map.fillStyle = '#627b67'; map.beginPath(); map.moveTo(pos.x - 25, pos.y - 22); map.lineTo(pos.x + 12, pos.y - 36); map.lineTo(pos.x + 25, pos.y - 9); map.closePath(); map.fill();
      } else {
        for (const [ox, oy, radius] of [[0, 0, 37], [-20, -12, 27], [14, -19, 28], [-6, -31, 21]]) {
          map.fillStyle = oy < -20 ? '#719366' : oy < -5 ? '#416e54' : '#234f43';
          map.beginPath(); map.arc(pos.x + ox, pos.y + oy, radius, 0, Math.PI * 2); map.fill();
          map.strokeStyle = '#93b77b20'; map.lineWidth = 2; map.stroke();
        }
      }
    }
    for (const [base, color] of [[BLUE_BASE, '#65d8ef'], [RED_BASE, '#ef8c81']] as const) {
      map.fillStyle = '#425d5d'; map.beginPath(); map.arc(base.x, base.y, 172, 0, Math.PI * 2); map.fill();
      for (const radius of [168, 135, 98]) { map.strokeStyle = color + '66'; map.lineWidth = 2; map.beginPath(); map.arc(base.x, base.y, radius, 0, Math.PI * 2); map.stroke(); }
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) { map.strokeStyle = '#a9beb43a'; map.beginPath(); map.moveTo(base.x + Math.cos(angle) * 98, base.y + Math.sin(angle) * 98); map.lineTo(base.x + Math.cos(angle) * 170, base.y + Math.sin(angle) * 170); map.stroke(); }
    }
    map.strokeStyle = '#608276'; map.lineWidth = 14; map.strokeRect(0, 0, WORLD.width, WORLD.height);
    ctx.drawImage(this.terrain, 0, 0);
  }

  private drawUnit(ctx: CanvasRenderingContext2D, unit: Unit) {
    if (unit.dead && unit.kind !== 'tower' && unit.kind !== 'base') return;
    const teamColor = unit.team === 'blue' ? '#54d8e9' : unit.team === 'red' ? '#ef7269' : '#c3a86c';
    if (unit.dead) {
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = '#a4a7a0'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y, unit.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; return;
    }
    ctx.fillStyle = '#06141788'; ctx.beginPath(); ctx.ellipse(unit.pos.x + 7, unit.pos.y + unit.radius * 0.6, unit.radius * 1.1, unit.radius * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    if (unit.player) {
      ctx.strokeStyle = '#fff0a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y, unit.radius + 11 + Math.sin(this.elapsed * 4) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (unit.kind === 'base') {
      ctx.save(); ctx.translate(unit.pos.x, unit.pos.y); ctx.rotate(this.elapsed * 0.18 * (unit.team === 'blue' ? 1 : -1));
      ctx.fillStyle = '#102a33'; ctx.strokeStyle = teamColor; ctx.lineWidth = 7;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const angle = i * Math.PI / 4; const radius = i % 2 ? 48 : 72; const x = Math.cos(angle) * radius; const y = Math.sin(angle) * radius; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = teamColor; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(0, 0, 29 + Math.sin(this.elapsed * 3) * 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
    } else if (unit.kind === 'tower') {
      ctx.fillStyle = '#1d3034'; ctx.strokeStyle = teamColor; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(unit.pos.x - 36, unit.pos.y + 33); ctx.lineTo(unit.pos.x - 25, unit.pos.y - 25); ctx.lineTo(unit.pos.x, unit.pos.y - 48); ctx.lineTo(unit.pos.x + 25, unit.pos.y - 25); ctx.lineTo(unit.pos.x + 36, unit.pos.y + 33); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = teamColor; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y - 23, 11, 0, Math.PI * 2); ctx.fill();
    } else if (unit.kind === 'hero') {
      const definition = getHero(unit.heroId!);
      const gait = Math.sin(this.elapsed * 9 + unit.id) * 3;
      ctx.save(); ctx.translate(unit.pos.x, unit.pos.y);
      ctx.strokeStyle = teamColor; ctx.lineWidth = 2; ctx.globalAlpha = .75;
      ctx.beginPath(); ctx.ellipse(0, 10, 26, 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#10252e'; ctx.fillRect(-13, 12 + gait, 10, 18); ctx.fillRect(4, 12 - gait, 10, 18);
      ctx.fillStyle = definition.color;
      ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(-29, 27); ctx.lineTo(0, 19); ctx.lineTo(27, 31); ctx.lineTo(17, -15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#193040'; ctx.strokeStyle = definition.accent; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(0, -19); ctx.lineTo(19, -11); ctx.lineTo(13, 19); ctx.lineTo(-11, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = definition.color;
      ctx.beginPath(); ctx.ellipse(-19, -7, 10, 7, -.3, 0, Math.PI * 2); ctx.ellipse(19, -7, 10, 7, .3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d3b598'; ctx.beginPath(); ctx.arc(0, -22, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = unit.heroId === 'angela' ? '#dccff7' : unit.heroId === 'hou-yi' ? '#215647' : '#e4cb8b';
      ctx.beginPath(); ctx.arc(0, -25, 11, Math.PI, Math.PI * 2); ctx.lineTo(11, -18); ctx.lineTo(4, -23); ctx.lineTo(-9, -19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#21313a'; ctx.fillRect(-5, -22, 3, 2); ctx.fillRect(3, -22, 3, 2);
      ctx.save(); ctx.rotate(unit.heading + Math.PI / 2);
      if (unit.heroId === 'arthur') {
        ctx.fillStyle = '#c6e6ed'; ctx.beginPath(); ctx.moveTo(24, -50); ctx.lineTo(29, -33); ctx.lineTo(27, 12); ctx.lineTo(20, 12); ctx.lineTo(20, -33); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e9c57a'; ctx.fillRect(14, 10, 20, 4); ctx.fillStyle = '#73573b'; ctx.fillRect(22, 14, 4, 12);
      } else if (unit.heroId === 'angela') {
        ctx.strokeStyle = '#a4aad3'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(25, 27); ctx.lineTo(25, -41); ctx.stroke();
        ctx.fillStyle = definition.accent; ctx.shadowColor = definition.color; ctx.shadowBlur = 13; ctx.beginPath(); ctx.arc(25, -42, 7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#d2e4a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(6, -15, 31, -.85, .85); ctx.stroke();
        ctx.strokeStyle = '#a7ded0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(26, -38); ctx.lineTo(26, 9); ctx.stroke();
      }
      ctx.restore(); ctx.restore();
      if (unit.shield > 0) { ctx.strokeStyle = '#a6edff'; ctx.lineWidth = 3; ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y, unit.radius + 8, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    } else if (unit.kind === 'monster') {
      ctx.fillStyle = '#80734f'; ctx.strokeStyle = '#dac47d'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const angle = i * Math.PI / 3; const x = unit.pos.x + Math.cos(angle) * unit.radius; const y = unit.pos.y + Math.sin(angle) * unit.radius; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y, 7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = teamColor; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y, unit.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#173038'; ctx.beginPath(); ctx.arc(unit.pos.x, unit.pos.y - 3, unit.radius * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    if (unit.hp < unit.maxHp || unit.kind === 'hero') {
      const hero = unit.kind === 'hero';
      const width = hero ? 82 : unit.radius * 2;
      const y = unit.pos.y - unit.radius - (hero ? 27 : 12);
      const x = unit.pos.x - width / 2;
      ctx.fillStyle = '#0b1013'; ctx.fillRect(x - 1, y - 1, width + 2, hero ? 11 : 7);
      ctx.fillStyle = hero && unit.player ? '#85db53' : teamColor;
      ctx.fillRect(x + 1, y + 1, (width - 2) * clamp(unit.hp / unit.maxHp, 0, 1), hero ? 7 : 4);
      if (hero) {
        // Native global demonstration: green player HP, segmented bar, round level badge.
        // Segment sizing is visual calibration pending native HUD geometry.
        ctx.strokeStyle = '#1b312a'; ctx.lineWidth = 1;
        for (let part = 1; part < 10; part++) { const tickX = x + width * part / 10; ctx.beginPath(); ctx.moveTo(tickX, y + 1); ctx.lineTo(tickX, y + 5); ctx.stroke(); }
        ctx.fillStyle = '#10131d'; ctx.beginPath(); ctx.arc(x - 10, y + 4, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = unit.player ? '#88897c' : teamColor; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'center'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(String(unit.level), x - 10, y + 8);
        if (unit.maxMana > 0) {
          ctx.fillStyle = '#081928'; ctx.fillRect(x, y + 11, width, 4);
          ctx.fillStyle = '#4591e1'; ctx.fillRect(x + 1, y + 12, (width - 2) * clamp(unit.mana / unit.maxMana, 0, 1), 2);
        }
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.clearRect(0, 0, width, height);
    const transform = this.worldTransform(width, height);
    ctx.save(); ctx.translate(transform.x, transform.y); ctx.scale(transform.scale, transform.scale);
    this.drawTerrain(ctx);
    for (const tower of this.units.filter((unit) => !unit.dead && unit.kind === 'tower' && distance(unit.pos, this.player.pos) < unit.range + 200)) {
      const dangerous = tower.team !== this.player.team && !this.units.some((unit) => !unit.dead && unit.team === this.player.team && unit.kind === 'minion' && this.basicSearchContains(tower,unit));
      ctx.strokeStyle = dangerous ? '#ef777c85' : '#7ddbc735'; ctx.fillStyle = dangerous ? '#f45c6110' : '#67ddbd05'; ctx.lineWidth = 2;
      const rawRange=this.basicSearchRangeRaw(tower);
      if(rawRange!==undefined)this.worldRingPath(ctx,tower.pos,rawRange/1000);else{ctx.beginPath();ctx.arc(tower.pos.x,tower.pos.y,tower.range,0,Math.PI*2);}
      ctx.fill(); ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (this.recallRemaining > 0) {
      ctx.strokeStyle = '#92e6ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(this.player.pos.x, this.player.pos.y + 20, 52, 25, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .15; ctx.fillStyle = '#9deaff'; ctx.fillRect(this.player.pos.x - 34, this.player.pos.y - 100, 68, 120); ctx.globalAlpha = 1;
    }
    if (this.skillPreview) {
      const skill = getHero(this.heroId).skills[this.skillPreview.index];
      const target = this.skillPreview.target;
      ctx.strokeStyle = '#9ee8ff88'; ctx.fillStyle = '#93dfff10'; ctx.lineWidth = 2;
      ctx.beginPath();
      if(this.skillPreview.guideRadiusWorld!==undefined){
        const center=nativeDisplayLocalPoint(this.movementRawPosition(this.player.pos));
        for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,p=sourceToSimulation({x:center.x+Math.cos(a)*this.skillPreview.guideRadiusWorld,z:center.z+Math.sin(a)*this.skillPreview.guideRadiusWorld});if(!i)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.closePath();
      }else ctx.arc(this.player.pos.x,this.player.pos.y,skill.range,0,Math.PI*2);
      ctx.fill();ctx.stroke();
      ctx.strokeStyle = '#b6edff'; ctx.lineWidth = 3;
      if (skill.kind === 'afterglow') {
        for(const radius of this.skillPreview.effectRadiiWorld??[3,1.5]){this.worldRingPath(ctx,target,radius);ctx.fill();ctx.stroke();}
      } else if(skill.kind==='whirling-strike'){
        // The source-radius guide above already describes this self effect.
      } else if (skill.kind==='valiant-charge') {
        ctx.beginPath(); ctx.arc(this.player.pos.x, this.player.pos.y, skill.range, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(this.player.pos.x, this.player.pos.y); ctx.lineTo(target.x, target.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(target.x, target.y, 15, 0, Math.PI * 2); ctx.stroke();
      }
    }
    for (const area of this.areas) {
      if (area.kind === 'beam') {
        if (area.delay > 1e-9) continue;
        ctx.save(); ctx.translate(area.pos.x, area.pos.y); ctx.rotate(area.angle ?? 0);
        ctx.fillStyle = '#ff8d4055'; ctx.fillRect(0, -area.radius, area.length ?? 620, area.radius * 2);
        ctx.fillStyle = '#fff0bb'; ctx.shadowColor = '#ff742c'; ctx.shadowBlur = 25; ctx.fillRect(0, -8, area.length ?? 620, 16); ctx.restore(); continue;
      }
      ctx.globalAlpha = area.delay > 0 ? 0.25 + Math.sin(this.elapsed * 12) * 0.08 : 0.45;
      ctx.fillStyle = area.color; ctx.strokeStyle = area.color; ctx.lineWidth = 4;
      if(area.nativeAfterglow){
        for(const radius of [3,1.5]){this.worldRingPath(ctx,area.pos,radius);ctx.fill();ctx.stroke();}ctx.globalAlpha=1;continue;
      }
      ctx.beginPath();
      const nativeRadiusWorld=area.nativeSpin?.radiusWorld??area.nativePool?.radiusWorld;
      if(nativeRadiusWorld!==undefined){const center=nativeDisplayLocalPoint(this.movementRawPosition(area.pos));
        for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,p=sourceToSimulation({x:center.x+Math.cos(a)*nativeRadiusWorld,z:center.z+Math.sin(a)*nativeRadiusWorld});if(!i)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.closePath();
      }else ctx.arc(area.pos.x,area.pos.y,area.radius,0,Math.PI*2);
      ctx.fill();ctx.globalAlpha=.9;ctx.stroke();ctx.globalAlpha=1;
      if (area.delay > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(area.pos.x, area.pos.y, area.radius * clamp(1 - area.delay, 0.05, 1), 0, Math.PI * 2); ctx.stroke(); }
    }
    const sorted = [...this.units].sort((a, b) => a.pos.y - b.pos.y);
    for (const unit of sorted) this.drawUnit(ctx, unit);
    for (const projectile of this.projectiles) {
      if(projectile.nativeStructurePending||projectile.nativeStructure?.objectStopRequested||projectile.nativeBasicPending||projectile.nativeHouYiStrengthenedPending||projectile.nativeHouYiS1Pending||projectile.nativeHouYiExtraPending)continue;
      ctx.shadowColor = projectile.color; ctx.shadowBlur = 18; ctx.fillStyle = projectile.color;
      ctx.beginPath(); ctx.arc(projectile.pos.x, projectile.pos.y, projectile.radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    for (const particle of this.particles) {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1); ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.pos.x, particle.pos.y, particle.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const floater of this.floaters) {
      ctx.globalAlpha = clamp(floater.life * 2, 0, 1); ctx.fillStyle = floater.color; ctx.font = '700 20px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(floater.text, floater.pos.x, floater.pos.y);
    }
    ctx.restore(); ctx.globalAlpha = 1;
    const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.72);
    vignette.addColorStop(0, '#00000000'); vignette.addColorStop(1, '#02090bb0'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, width, height);
  }

  renderMinimap(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = '#0a2225'; ctx.fillRect(0, 0, width, height);
    const sx = width / WORLD.width; const sy = height / WORLD.height;
    ctx.lineCap = 'round';
    for (const lane of LANE_NAMES) {
      const points = LANES[lane]; ctx.beginPath(); ctx.moveTo(points[0].x * sx, points[0].y * sy);
      for (const point of points.slice(1)) ctx.lineTo(point.x * sx, point.y * sy);
      ctx.strokeStyle = '#7e795d'; ctx.lineWidth = 5; ctx.stroke();
    }
    for (const unit of this.units) {
      if (unit.dead || unit.kind === 'minion' || unit.kind === 'monster') continue;
      ctx.fillStyle = unit.player ? '#fff3a6' : unit.team === 'blue' ? '#59deed' : '#f07870';
      const radius = unit.kind === 'base' ? 6 : unit.kind === 'tower' ? 4 : 3;
      ctx.beginPath(); ctx.arc(unit.pos.x * sx, unit.pos.y * sy, radius, 0, Math.PI * 2); ctx.fill();
    }
    const view = this.worldTransform(window.innerWidth, window.innerHeight);
    ctx.strokeStyle = '#d3eddf65'; ctx.lineWidth = 1;
    ctx.strokeRect(-view.x / view.scale * sx, -view.y / view.scale * sy, window.innerWidth / view.scale * sx, window.innerHeight / view.scale * sy);
    ctx.strokeStyle = '#ffffff20'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
  }
}
