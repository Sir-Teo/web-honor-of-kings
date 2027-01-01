import {legacyEndpoints} from './devara-link.js'
import {attackScene} from './attack-landing.js'
import {drawCape} from './cape-art.js'
import {capeRadius} from './blazing-cape.js'
import {insideBlast} from './ground-steering.js'
import {guidedBlast,flashTooLate,blastLabel} from './blast-danger.js'
import {blastPreview,blastGuide} from './blast-aim.js'
import {cancelCaption} from './skill-wheel.js'
import {ramGuide} from './ram-aim.js'
import {roaringGuide} from './roaring-aim.js'
import {starGuide} from './star-aim.js'
import {moonGuide} from './moon-aim.js'
import {cloudGuide} from './cloud-aim.js'
import {splitGuide} from './split-aim.js'
import {gaoGuide} from './gao-aim.js'
import {thunderGuide} from './thunder-aim.js'
import {drawSweep} from './sweep-aim.js'
import {tremorLabel} from './tremor-danger.js'
import {tremorPreview} from './lian-po-release.js'
import {tremorGuide} from './tremor-aim.js'
import {magmaLabel,magmaScale} from './lian-po.js'
import {magmaGuide,magmaPreview} from './magma-aim.js'
import {damageDirections} from './damage-direction.js'
import {echoGuide,drawEchoGuide} from './echo-guide.js'
import {chargeStrikeGuide,chargeStrikeTimer} from './charge-aim.js'
import {whirlAim,whirlTimers} from './whirl-aim.js'
import {advanceAim,drawAdvance} from './advance-aim.js'
import {tempestAim,drawTempest} from './tempest-aim.js'
import {brandAim,brandReturn} from './brand-aim.js'
import {vaultWarning} from './vault-danger.js'
import {vaultPlan} from './vault-plan.js'
import {vaultForecast} from './vault-forecast.js'
import {leapPlan} from './leap-plan.js'
import {leapForecast} from './leap-forecast.js'
import {drawStride,exitSlot} from './stride-guide.js'
import {pursuitGuide,drawPursuit} from './pursuit-guide.js'
import {awakened,boltInterval,boltRange} from './awakening.js'
import {dashDanger,drawDashWarning} from './dash-danger.js'
import {drawVolley} from './volley-danger.js'
import {volleyGuide} from './volley-aim.js'
import {piercingDanger} from './piercing-danger.js'
import {markFlamePaths} from './flame-motion.js'
import {flamePreview} from './flame-preview.js'
import {barrageDanger} from './barrage-danger.js'
import {cinderDanger} from './cinder-danger.js'
import {cinderFrames,cinderHits} from './cinder-contacts.js'
import {spinDanger} from './spin-danger.js'
import {mechGuide} from './mech-spin-aim.js'
import {hurricaneHammer,spinPulses} from './wuyan.js'
import {remainingPulses,fieldContact,fixedField} from './pulse-fields.js'
import {fieldWarning,pulseCaption} from './field-danger.js'
import {heroDashGuide,swingGuide} from './swing-preview.js'
import {counterWarning,finishGuide} from './counter-risk.js'
import {phantomRadius,impactInner,impactRadius} from './defensive-actives.js'
import {drawCounter,drawCounterHit} from './counter-art.js'
import {counterWitnessed} from './countersiege.js'
import {drawEcho} from './reverberation-art.js'
import {drawPhantom,drawPhantomHit} from './phantom-art.js'
import {drawImpact} from './impact-art.js'
import {shockPoint} from './frost-shock.js'
import {scarAction} from './assets/frostscar.js'
import {fieldName,groundWarning} from './ground-danger.js'
import {landingGuide} from './flash-danger.js'
import {magmaRadius,magmaMiddle,magmaCenter,tremorRadius,tremorCenter} from './lian-po-timing.js'
import {mechPose,spinStart,spinRadius,spinTicks,slamRadius} from './mech-timing.js'
import {gaoRecovery,strikeLaunch,gaoCastElapsed} from './gao-motion.js'
import {flashLine} from './flash-combo.js'
import {beamWarning} from './beam-danger.js'
import {beamOpening,beamEnding,beamPose,beamBehind,beamReach,beamWidth,pulsesLeft} from './beam.js'
import {guardOpacity} from './intimidate-effects.js'
import {battleSkills} from './battle-skills.js'
import {laneGuide} from './lane-guide.js'
import {openingGuide} from './lanes.js'
import {phoenixPoint} from './hou-yi.js'
import {precisionPose} from './precision-art.js'
import {frameMotion} from './frame-motion.js'
import {brandDistance,brandBoxes,tempestZones,tempestDistance} from './kaizer-motion.js'
import {groundTempest,tempestGuide,tempestReach} from './kaizer.js'
import {spiritMarkers,spiritModels} from './spirit-visuals.js'
import {insideFountain,springSites} from './fountain.js'
import {crystalBreak,crystalCamera,crystalStart} from './crystal-break.js'
import {dewVisuals,drawDewPreview} from './dew-visuals.js'
import {dewRadius} from './dew.js'
import {shotWarning} from './shot-danger.js'
import {secondsLeft,impactCountdown,pulseLabel} from './match-clock.js'
import {poseTower} from './tower-armor.js'
import {heroEffects} from './hero-effects.js'
import {towerEffects,towerLanding} from './tower-effects.js'
import {structureGeometry,bindStructure,debrisLight} from './structure-light.js'
import {defenseCore,defenseBolt} from './defense-origin.js'
import {towerProtection} from './tower-protection.js'
import {towerHits} from './tower-hit.js'
import {groundReticles,rangeOpacity,reticleFrame,threatPoses} from './tower-aim.js'
import {canvasStage} from './canvas-stage.js'
import {mirrorRange,mirrorDuration,roamRange,visibleCoins} from './roaming.js'
import {linked} from './starburst.js'
import {drawLink,roamAim} from './roam-guide.js'
import {doubleDuration} from './double-motion.js'
import {prepareDouble,shadeDouble} from './wukong-double.js'
import {launchPhase} from './control.js'
import {updateDefeat} from './golem-death.js'
import {queuedSkill,queuedThrow} from './skill-buffer.js'
import {fanPreview} from './fan-aim.js'
import {fanStep} from './fan-steering.js'
import {fanDanger} from './fan-danger.js'
import {fanFront,windActive,stormLimit} from './qiao-timing.js'
import {fanForecast,fanCaption,firstMeteor,shotCaption,judgmentForecast,barrageForecast,brillianceForecast,cinderForecast,barrageCaption,piercingForecast,piercingCaption} from './shot-forecast.js'
import {globalGuide,aimWindow} from './global-aim.js'
import {aimInset} from './aim-inset.js'
import {airSupport} from './projectiles.js'
import {infoOverlay,topSlot} from './target-info.js'
import {updateSelfHealth} from './health-warning.js'
import {targetMarker,targetRings} from './target-rings.js'
import {drawDaybreak} from './daybreak-art.js'
import {attackIndicator,rangePose} from './attack-range.js'
import {directionalAttack} from './targeting.js'
import {rangeAssets} from './range-layer.js'
import {skillRing,skillIndicators} from './skill-indicators.js'
import {levelEffects} from './level-up.js'
import {controlTexture,holdSurface,releaseSurface} from './control-surfaces.js'
import {staffRate,doubleRate,staffGuide,staffReach,monkeyPose,vaultDuration} from './wukong.js'
import {resetWarning,pursuitDisplay} from './jungle.js'
import {nearbyCampHint,drawCampClock} from './camp-timing.js'
import {lineupStage} from './lineup.js'
import {mechTargets} from './liu-shan.js'
import {fallingMeteor,meteorContact,meteorTally,meteorWarning} from './meteor-contacts.js'
import {fanMotion} from './assets/fan-motion.js'
import {supportAim} from './support-aim.js'
import {meteorAim} from './meteor-aim.js'
import {heartCaption,heartGuide,heartOrigin,queuedHearts} from './heart-forecast.js'
import {heartStep} from './heart-step.js'
import {heartRadius} from './daji-timing.js'
import {dajiPoint} from './daji.js'
import {overheadTimer} from './sun-clock.js'
import {hymnRadius,hymnInterval,tuneRadius,tuneInterval} from './song-timing.js'
import {earwormChain,notePreview} from './note-aim.js'
import {drawBounceGuide} from './note-guide.js'
import {notePoint} from './note-trail.js'
import {slingPoint,shadowFade} from './gao.js'
import {purifyBlast} from './purify.js'
import {bombAdvice,blastAllies,bombPoint} from './bomb-safety.js'
import {strikeDash} from './strike-motion.js'
import {timeGuide,timeCaption} from './time-guide.js'
import {timePoint} from './sun-bin.js'
import {healAim,queuedHealAim} from './heal-aim.js'
import {controlTargets,controlCaption} from './area-control.js'
import {markerPosition,aimMarker,aimMarkers,placeMarkers,paintMarkers,pointToContact} from './aim-marker.js'
import {iceGuide,iceCaption} from './ice-forecast.js'
import {glowSheet} from './glow-sheet.js'
import {shieldTotal,dist} from './kits.js'
import {castPose} from './cast-motion.js'
import {arrivalRisk,channelForecast} from './portal-preview.js'
import {portalProgress} from './portal.js'
import {portalRadius} from './side-sites.js'
import {reviveDelay} from './sanctuary.js'
import {cloudPose} from './nimbus.js'
import {devaraPose} from './devara-motion.js'
import {judgmentPreview,thunderFist} from './devara.js'
import {fieldLift,swingPose,attackClock,attackFraction} from './attack-motion.js'
import {cloudShape,starShape,starburn} from './ying-timing.js'
import {yingPose} from './ying-motion.js'
import {strideWeight,signalPose,hasFollowMe,greeting,glideAction,groundRun,runSeconds,travelPose,restClips} from './locomotion.js'
import {rangedHeight,rangedRise,rangedPoint} from './ranged.js'
import {overlordEffect} from './overlord-effect.js'
import {falconGust} from './assets/falcon-actions.js'
import {dangerZones,halfSweep} from './river-attacks.js'
import {leavingDefenseRange,towerDanger} from './tower-danger.js'
import {riverAim,riverWarning} from './river-danger.js'
import {monsterClips,arriving,departing,monsterPose,campEntering,burrowPose} from './monster-motion.js'
import {arrivingSite,shadowSpawn,riverEntrance} from './river-clock.js'
import {barrageReady,barrageShape,strafeFrame,rocketPoint} from './luban.js'
import {shieldEffects,canvasShields} from './shield-effects.js'
import {combatText} from './combat-text.js'
import {formationInterval,formationWarning,formationEnd,volleyPose,openWings,readyTime} from './garuda-motion.js'
import {thunderEffects} from './thunder-effects.js'
import {arthurSprites} from './arthur-effects.js'
import {slamSprites} from './lian-po-effects.js'
import {spearEffects} from './spear-effects.js'
import {flameEffects} from './flame-effects.js'
import {chargeRange as dianReach} from './dian-wei.js'
import {cleaveElapsed} from './dian-motion.js'
import {slamPose} from './wuyan.js'
import {hammerEffects} from './hammer-effects.js'
import {cameraRig} from './camera.js'
import {battleProjection,fitGroundLayer} from './battle-projection.js'
import {groundPass} from './ground-pass.js'
import {battleCamera} from './assets/terrain/camera.js'
import {splitFan,vortexBlade} from './fan.js'
import {splitArrow} from './archer.js'
import {repairRate,nextDefenseFire,nextShotLabel,defenseLight,defenseWarning} from './structures.js'
import {lightBody,shadowStage} from './lighting.js'
import {bindHurt,updateHurt} from './hurt.js'
import {landing,arenaRadius,souleaterBox,takeoffTick,leapMarkerHeight} from './lu-bu.js'
import {actorMarker,soldierMarker,soldierObstacles,structureRadius} from './actor-marker.js'
import {mobileResolution} from './mobile-resolution.js'
import {fireballHeight,liveWaveSkins,formation,laneClips,laneAction,laneStride,laneAttackFraction} from './waves.js'
import {flashEffects} from './flash-effects.js'
import {disruptEffects} from './disrupt-effects.js'
import {pulseVisible} from './healing-effects.js'
import {drawCampHeal} from './camp-healing.js'
import {commonSkills,flashLanding,canUseCommon,smitePreview,areaTargets,disruptTarget,executeTargets,hitOutcome} from './common.js'
import {spearCount,spearForms} from './ying.js'
import {slingPreview} from './sling-aim.js'
import {piercingPreview} from './piercing-aim.js'
import {chargeReach} from './arthur.js'
import {castAreas,groundAim as loadGroundAim} from './ground-aim.js'
import {groundSpell,areaHighlights,previewCenter} from './area-aim.js'
import {arenaGuide} from './arena-aim.js'
import {thrustGuide,soulGuide} from './thrust-aim.js'
import {strikeArea,strikePreview} from './strike-aim.js'
import {afterglow,shape,burst} from './aim.js'
import {minimap} from './minimap.js'
import {defenseAlert,drawRemoteFire} from './defense-alert.js'
import {edgeAlerts,edgeEnemies,placeEdges} from './enemy-edge.js'
import {oakPoint} from './oak-bolt.js'
import {vaultPoint} from './vault-shot.js'
import {slowEffects} from './slow-effects.js'
import {controlParticles} from './control-particles.js'
import {shadowWarnings,shadowCircle} from './shadow-warning.js'
import {spearBadges} from './spear-will.js'
import {castTimer} from './charge-timer.js'
import {monsterSmite} from './objective-smite.js'
import {smiteWindow} from './hunt-forecast.js'
import {idleSmiteWindow,smiteBarTarget} from './smite-aim.js'
import {isolationHint,laneDashGuide,leavingRange,lastHitHint} from './lane-impact.js'
import {attackTiming} from './attack-timing.js'
import {unitBar,markSmiteBar,placeUnitBars,fitTowerBar,fitBossBar,campLabelX,fitCampThreats,fitCampCaptions,towerLabelHeight,repairLabelHeight} from './unit-bars.js'
import {fitCombatBars,captionShift,leapPortrait,bombClockShift} from './crowd-bars.js'
import {healthBars,placeBars,barHeight,heroBounds,threatIcon} from './health.js'
import {autoPurchase} from './auto-purchase.js'
import {groundTexture} from './terrain-data.js'
import {coverStatus,defeatVisible,frameSight,fullSight,inSight,sightTeam,visibleDouble} from './vision.js'
import {bossName} from './river.js'
import {landscape,terrainAssets,surface,groundAspect} from './terrain.js'
import * as T from './lib/three.module.min.js'
import {fadeBody,lightUnit,bodyFactory,loadBody,loadActor,motion,animate,wingCast,hitReaction,layeredPose,registerVariation,setArmor} from './models.js'
import {battleClips,legacyClips} from './battle-clips.js'
import {art,dajiEffects,thunderClips} from './heroes.js'

const colors=['#5ad5ff','#ff5c60']
const tex=async key=>{
  const file=key.endsWith('.webp')?key:key+'.png'
  const map=await new T.TextureLoader().loadAsync('./assets/'+file)
  map.colorSpace=T.SRGBColorSpace
  return map
}
async function propGeometry(key){
  const packed=key.startsWith('tower')||key.startsWith('base')
  const response=await fetch('./assets/'+key+(packed?'.bin':'.json'))
  if(!response.ok)throw Error('Missing model '+key)
  if(packed)return structureGeometry(await response.arrayBuffer())
  const part=await response.json()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(part.position,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
  g.setIndex(part.index)
  if(part.structureLight)g.setAttribute('structureLight',debrisLight(part.structureLight,g.attributes.position.count))
  g.computeVertexNormals()
  return g
}
async function prop(key,skin=key){
  const [g,map]=await Promise.all([propGeometry(key),tex(skin)])
  return propMesh(g,map)
}
function propMesh(g,map){
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
}

export {crystalStart}

// Three normally updates every matrix, even for hidden heroes, jungle
// camps and pooled minions. Cull at scene boundaries only. A visible
// character can depend on bones in its hidden parts. Refresh the entire
// subtree on every visible draw, including its first frame back on screen.
class BattleScene extends T.Scene{
  updateMatrixWorld(){
    this.updateWorldMatrix(false,false)
    for(const child of this.children)if(child.visible)child.updateMatrixWorld(true)
  }
}

export async function field(root,game,report=()=>{},heroProgress=()=>{},signal){
  signal?.throwIfAborted()
  // Leaving the loading screen can happen before the terrain, the actors
  // or the controls are ready. All stages share one disposal path.
  let hudObserver,enemyHud,inset,lighting,effectStage,lineup
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const layer=name=>root.querySelector(game.replay?'[data-layer="'+name+'"]':'#'+name)
  const canvas=layer('world'),overlay=layer('overlay')
  const hud=overlay.getContext('2d'),mini=layer('mini').getContext('2d')
  const scene=new BattleScene(),models=new Map(),props={},portraits={}
  const arrivals=new Map(),loadingPoses=new Map(),armor=[],armorMaps=[]
  const quality=game.settings.quality
  const hidden=new Set()
  const frames=frameMotion(game,hidden),displayPoint=frames.point
  const smoothWalk=()=>!reduced.matches&&quality!=='eco'&&game.winner==null
  function captureStep(){
    if(smoothWalk())frames.capture()
  }
  let travelTime=game.time
  const stealth=shadowWarnings(game,reduced)
  const will=spearBadges(game,reduced)
  const drawShadow=game.player.hero.id===153&&shadowCircle(game)
  const winter=game.heroes.some(u=>u.hero.id===152)
  let renderer,drawShields
  try{renderer=new T.WebGLRenderer({canvas,antialias:quality!=='eco'})}catch{}
  // Laptops with integrated graphics and dense screens miss frames for the
  // same reason phones do, so the pointer type does not matter here.
  const adaptive=!game.replay&&
    (!renderer||quality!=='eco'&&devicePixelRatio>1)?mobileResolution(quality,!renderer):null
  let renderScale=1
  const camera=renderer?new T.PerspectiveCamera(battleCamera.fov,1,.1,400):
    new T.OrthographicCamera(-30,30,16,-16,.1,220)
  // The ground layer shares the view's vanishing point. Keep text and
  // pointer targets on the untransformed HUD, including in 3D replays.
  const groundLayer=renderer&&document.createElement('canvas')
  const ctx=groundLayer?groundLayer.getContext('2d'):hud
  const pass=groundPass(renderer,groundLayer,camera)
  if(groundLayer){
    groundLayer.dataset.layer='ground'
    overlay.before(groundLayer)
  }
  let disposed=false,drawBreak,loading=0,promoting=0
  function disposeTree(root){
    if(!root)return
    root.traverse(m=>{
      if(m.moonMaterials)for(const [part,orig] of m.moonMaterials){
        if(orig&&orig!==part.material){
          orig.map?.dispose()
          if(orig.alphaMap!==orig.map)orig.alphaMap?.dispose()
          orig.dispose()
        }
      }
      if(!m.isMesh&&!m.isSprite)return
      if(m.isInstancedMesh)m.dispose()
      if(m.isMesh)m.geometry.dispose()
      m.material.map?.dispose()
      if(m.material.alphaMap!==m.material.map)m.material.alphaMap?.dispose()
      m.material.dispose()
      m.skeleton?.dispose()
    })
  }
  const requested=new Set(),retried=new Set()
  const skillScene=renderer?scene:new T.Scene()
  if(!renderer)scene.add(skillScene)
  const towerLayers=towerEffects(skillScene,camera,game)
  const heroLayers=heroEffects(skillScene,camera,game,displayPoint,!!renderer)
  let drawDisrupt
  if(game.heroes.some(u=>u.common==='disrupt'))
    disruptEffects(skillScene,game,tex).then(draw=>{
      if(disposed){disposeTree(skillScene);return}
      drawDisrupt=draw
    }).catch(console.warn)
  let protection,flowers,drawSpirits,drawTowerHit,drawPurchase,drawSlows
  tex('slow-trail').then(map=>{
    if(disposed){map.dispose();return}
    if(quality!=='eco'){
      towerLayers.attach('wave',map)
      heroLayers.attach('wave',map)
    }
    drawSlows=slowEffects(renderer&&scene,map,game,displayPoint,skillScene,camera,async()=>{
      const snow=await tex('winter-flakes')
      if(disposed){snow.dispose();return}
      return snow
    })
    game.onReplayAsset?.()
  }).catch(console.warn)
  // A resumed fight can need an exit or collision marker on frame one.
  // Let these load alongside terrain without gating entry.
  const exitArrow=new Image()
  exitArrow.src='assets/lane-arrow.png'
  const collisionIcon=new Image()
  collisionIcon.src='assets/map-danger.png'
  autoPurchase(hud,reduced).then(draw=>drawPurchase=draw).catch(console.warn)
  towerHits(ctx,quality).then(draw=>drawTowerHit=draw).catch(console.warn)
  spiritModels(game,scene,models).then(draw=>{
    if(disposed){disposeTree(scene);return}
    drawSpirits=draw
    game.onReplayAsset?.()
  }).catch(console.warn)
  dewVisuals(game,scene,models,tex,!renderer).then(fx=>{
    if(disposed){fx.dispose();return}
    flowers=fx
    game.onReplayAsset?.()
  }).catch(console.warn)
  towerProtection(scene,game,tex,quality,!renderer).then(fx=>{
    if(disposed){fx.dispose();return}
    protection=fx
  }).catch(console.warn)
  const shadows=game.settings.shadows!==false&&quality!=='eco'
  const terrain=renderer?surface(groundTexture(quality)):
    import('./canvas-terrain.js').then(m=>m.canvasTerrain(quality,camera,shadows,arrivals,signal))
  // Overlap map downloads with the HUD and ground. Observe early failures
  // here, then propagate them through the same lineup retry path below.
  const scenery=renderer?terrainAssets(quality,signal):null
  scenery?.catch(()=>{})
  const active=game.heroes.map(u=>u.hero)
  const surfaces={canvas:!renderer},pools={}
  // Equipment can freeze a target even without Wang Zhaojun.
  function controlMaps(){
    return ['ice',...(active.some(h=>h.id===117)?['stone']:[])].map(async key=>{
      surfaces[key]=await controlTexture(key)
    })
  }
  const rangeArt=rangeAssets(tex)
  const guide=openingGuide(game)
  const core=[
    terrain,healthBars(game,reduced),glowSheet('volley'),glowSheet('lightning'),tex('frost'),
    winter&&glowSheet('snow'),combatText(),controlParticles(),levelEffects(ctx,quality),groundReticles(renderer&&scene,tex),
    game.heroes.some(u=>u.common==='flash')&&flashEffects(ctx),
    active.some(h=>h.id===105)&&slamSprites(ctx,game,!!renderer),
    !renderer&&active.some(h=>h.id===166)&&arthurSprites(ctx,game),
    !renderer&&active.some(h=>h.id===193)&&Promise.all(['arc','burst'].map(key=>glowSheet('kaizer-'+key))),
    targetRings(renderer&&scene,displayPoint),attackIndicator(renderer&&scene,tex,rangeArt),
    skillIndicators(renderer&&scene,tex,rangeArt),loadGroundAim(renderer&&scene,tex,active,game,()=>disposed),
    !game.practice&&!game.replay&&laneGuide(scene,game,guide,tex).catch(console.warn)
  ]
  // A slow combat clip should not keep a ready hero off the field.
  // Stage movement first and promote the same bones when the full set arrives.
  function openingActor(u){
    if(loadingPoses.has(u))return loadingPoses.get(u)
    const id=u.hero.id
    const job=Promise.all([loadActor(id,quality,false),motion(id,'Idle'),motion(id,'Run')])
      .then(([body,Idle,Run])=>{
        if(disposed){disposeTree(body);return body}
        body.clips={Idle,Run}
        body.scale.multiplyScalar(1.25)
        actorLighting(body)
        arrivals.set(u,body)
        scene.add(body)
        game.onReplayAsset?.()
        return body
      }).catch(error=>{
        loadingPoses.delete(u)
        throw error
      })
    loadingPoses.set(u,job)
    return job
  }
  async function canvasEntry(){
    core.push(...controlMaps().map(job=>job.catch(console.warn)))
    lineup=lineupStage(null)
    // Reserve the first two slots for the opening scene, including the
    // shared home structures. Finish this short queue even on a fast map
    // load. Once play starts let visibility schedule the full combat sets.
    const queue=[game.player,...game.heroes.filter(u=>u!==game.player)]
    const team=game.player.team
    const start=queue.filter(u=>u.team===team)
    start.splice(1,0,game.bases[team],game.defenses.find(u=>u.team===team&&u.kind==='tower'))
    async function next(){
      while(start.length&&!disposed&&canvas.isConnected){
        const unit=start.shift()
        if(!unit)continue
        if(!unit.hero){
          await requestActor(unit,lineup)
          continue
        }
        loading++
        try{await openingActor(unit)}
        catch(error){console.warn(error)}
        finally{
          loading--
          // A paused replay can have both slots occupied by opening
          // models on its first draw. Give combat rigs a turn on release.
          if(!disposed)game.onReplayAsset?.()
        }
      }
      while(queue.length&&lineup&&!lineup.closed&&canvas.isConnected){
        const unit=queue.shift()
        await requestActor(unit,lineup)
        // Enemies join this queue without an opening pose. If the field
        // is still loading, promote the pose so their card can finish too.
        if(lineup&&!lineup.closed&&arrivals.has(unit))await requestActor(unit,lineup)
      }
    }
    next();next()
    let done=0
    const total=core.filter(Boolean).length
    try{
      return await Promise.all(core.map(async job=>{
        const value=await job
        if(job&&lineup&&!lineup.closed)report(Math.floor(++done*100/total))
        return value
      }))
    }finally{closeLineup()}
  }
  function closeLineup(){
    lineup?.dispose()
    lineup=null
  }
  signal?.addEventListener('abort',dispose,{once:true})
  const [map,{drawHealth,bar,drawBadge,clearBars,saveBarFrame,barContact,checkBarContacts,pickBar,attributes,lanePreviews},arrow,lightning,frost,snow,
    drawNumbers,drawControlParticle,drawLevel,reticles,drawFlash,slam,holy,kaizerSprites,targets,drawAttackRange,drawSkillRing,
    {drawAim,place:placeAreas,prepareIndicators,precision:placePrecision,guides},opening]=
    await (renderer?Promise.all(core):canvasEntry()).catch(error=>{
      dispose()
      throw error
    })
  signal?.throwIfAborted()
  const flat=renderer?null:map
  const placeholder=actorMarker(()=>{if(!disposed)game.onReplayAsset?.()})
  if(flat)canvasShields(scene,game,elevation,displayPoint).then(draw=>drawShields=draw).catch(console.warn)
  lighting=shadows?shadowStage(scene,renderer,quality):null
  const thunder=active.some(h=>h.id===537)?thunderEffects(ctx):null
  const spear=active.some(h=>h.id===538)?spearEffects(ctx):null
  const fire=active.some(h=>h.id===142)?flameEffects(ctx,elevation):null
  for(const hero of active){
    const img=new Image();img.src=art(hero);portraits[hero.id]=img
  }
  const meleeHit=new Image(),meleeCrit=new Image()
  meleeHit.src='assets/melee-hit.png'
  meleeCrit.src='assets/melee-crit.png'
  const hammer=active.some(h=>h.id===117||h.id===114)&&hammerEffects(ctx)
  const hasSpin=!!hammer||active.some(h=>h.id===193||h.id===166)
  const hasDash=active.some(h=>h.id===105||h.id===129||h.id===153||h.id===167||h.id===193||h.id===537||h.id===538)
  const hasYu=active.some(h=>h.id===174)
  const hasFan=active.some(h=>h.id===106)
  const [dangerZone,dangerRim,dangerHit]=['zone','rim','hit'].map(name=>{
    const image=new Image()
    image.src='assets/danger-'+name+'.png'
    return image
  })
  const pulse=new Image(),note=new Image(),healBadge=new Image()
  if(active.some(h=>h.id===184)){
    pulse.src='assets/heal-pulse.png'
    note.src='assets/earworm.png'
    healBadge.src='assets/heal-badge.png'
  }
  const [blueShot,redShot,blueCharge,redCharge,blueImpact,redImpact]=[
    'blue','red','charge-blue','charge-red','impact-blue','impact-red'
  ].map(name=>{
    const img=new Image()
    img.src='assets/defense-'+name+'.png'
    return img
  })
  const dragonFire=new Image()
  dragonFire.src='assets/fire-pulse.png'
  const dagger=new Image()
  if(active.some(h=>h.id===153))dagger.src='assets/shadow-dagger.png'
  const hearts=active.some(h=>h.id===109)?dajiEffects.map(key=>{
    const img=new Image()
    img.src='assets/'+key+'.png'
    return img
  }):[]
  const petals=new Image(),meteor=new Image(),fanIcon=new Image()
  if(hasFan){
    petals.src='assets/petals.png'
    meteor.src='assets/meteor.png'
    fanIcon.src='assets/blossoming-fan.png'
  }
  const hourglass=new Image()
  if(active.some(h=>h.id===118))hourglass.src='assets/hourglass.png'
  const reviveIcon=new Image()
  reviveIcon.src='assets/items/1337.png'
  const recallRing=new Image()
  if(!renderer)recallRing.src='assets/map-recall.png'
  const dew=new Image()
  dew.onload=()=>{if(!disposed)game.onReplayAsset?.()}
  dew.src='assets/skills/dew.png'
  const radar=minimap(mini,map.image,game,portraits,frames.flight,reduced,guide)
  let updateTerrain
  const drawOverlord=overlordEffect(skillScene,game,displayPoint)
  function actorLighting(body){
    if(renderer)lightBody(body,quality)
    else if(shadows)body.traverse(part=>{
      if(part.isMesh&&!part.stormEffect&&!part.defeatLayer)part.castShadow=true
    })
  }
  // Motion failures leave the model cache. Retry just that track and
  // let paused replays repaint without waiting for the rest of the set.
  async function streamMotion(model,clips,key,advance){
    let clip
    try{clip=await motion(model,key)}
    catch{
      if(disposed)return
      clip=await motion(model,key)
    }
    if(disposed)return
    clips[key]=clip
    advance?.()
    game.onReplayAsset?.()
  }
  async function prepareMinions(id){
    const rig=id==='tempest'?'vanguard':id
    const names=laneClips(id)
    // Canvas only needs the movement poses to deploy a wave. Keep
    // WebGL entry and the Vanguard's one-shot descent fully staged.
    const staged=!renderer&&rig!=='vanguard'
    const required=staged?['Idle','Run']:names
    const [make,...entries]=await Promise.all([bodyFactory(id,false,quality!=='eco'),
      ...required.map(async k=>[k,await motion(rig,k)])])
    if(disposed)return
    const clips=Object.fromEntries(entries)
    let pending=staged
    pools[id]={free:[],acquire(){
      // All lanes share one set of clips. Only fetch the combat and
      // reaction poses when the first member comes into view.
      if(pending){
        pending=false
        for(const name of names)if(!clips[name])streamMotion(rig,clips,name).catch(console.warn)
      }
      let body=this.free.pop()
      if(!body){
        body=make()
        if(id.startsWith('archer'))body.arrow=splitArrow(body)
        lightUnit(body,quality,!!renderer)
        actorLighting(body)
        if(renderer)bindHurt(body)
      }
      // Run includes the cannon carriage position absent from Idle.
      // Clear every defeat channel before recycling a pooled skeleton.
      else animate(body,clips.Run,0)
      body.arrow?.()
      body.clips=clips;body.last=null
      return body
    }}
  }
  async function prepareActor(u,lineup){
    const id=u.buff||u.hero.id
    const staged=!renderer&&!!u.hero
    const body=staged?await openingActor(u):await loadActor(id,quality,!!renderer)
    if(disposed){disposeTree(body);return}
    body.clips??={}
    if(id===129)body.axe=body.getObjectByName('Bip001 Prop1')
    if(id===123)body.polearm=body.getObjectByName('Bip001 Prop1')
    if(id===123||id===129||id===166)body.leapRoot=body.getObjectByName('Bip001')
    if(id===114)body.mechHead=Object.values(body.bones).find(b=>b.name==='Bip001 Head')
    const legacy=id===537?legacyClips:[]
    const actions=u.buff?monsterClips(u):battleClips(u.hero)
    // Count the loaded model, each required track and final scene setup.
    // Optional idle variations and the card background never gate entry.
    const total=2+actions.length+legacy.length
    let done=0
    const advance=()=>{if(lineup&&!lineup.closed&&u.hero)heroProgress(u,Math.floor(++done*100/total))}
    advance()
    if(legacy.length)body.legacyClips={}
    // A delayed reaction must not occupy a Canvas actor slot or leave
    // an entire team in its opening walk cycle. WebGL still waits for the
    // complete set before entry. Keep monster clips together for pooling.
    const reactions=[],required=[]
    function collect(model,clips,names){
      for(const a of names){
        if(!renderer&&u.hero&&/^(Dead|Stun)(_Suit)?$/.test(a)){
          reactions.push({model,clips,a})
        }else required.push(motion(model,a).then(clip=>{clips[a]=clip;advance()}))
      }
    }
    collect('legacy',body.legacyClips,legacy)
    collect(id,body.clips,actions)
    await Promise.all(required)
    if(disposed){disposeTree(body);return}
    if(u.kind==='golem'){
      // Float keys extra channels that running and stun clips leave untouched.
      const {Stun,Run,Float}=body.clips
      const run=new Set(Run.tracks.map(track=>track.join()))
      registerVariation(body,{tracks:Stun.tracks.filter(track=>run.has(track.join()))},Float)
    }
    if(id==='bear'){
      // The swipes and fall key 32 channels absent from the resting pose.
      const {Idle,Atk1,Atk2,Dead}=body.clips
      for(const clip of [Atk1,Atk2,Dead])registerVariation(body,Idle,clip)
    }
    if(!staged)body.scale.multiplyScalar(u===game.sprite?2:u.boss?(id==='storm'?.92:id==='overlord'?.86:1.4):u.wild?1.2:u.buff?1.5:1.25)
    if(id===193){
      body.blades=[body.normal,body.suit].map(vortexBlade)
      skillScene.add(...body.blades)
    }
    if(id===106)body.releaseFan=splitFan(body)
    if(id===167){
      // Local transforms of the recall effect and its Yun mesh in e69917acf423b334.
      const mount=new T.Group(),cloud=await prop('nimbus')
      if(disposed){disposeTree(cloud);disposeTree(body);return}
      cloud.material.transparent=true
      mount.position.set(.472,-.4,.022)
      mount.rotation.y=Math.PI/4
      mount.scale.set(.45,.5,.45)
      cloud.position.set(-.75,.188,-.226)
      cloud.quaternion.set(-.511239,-.511239,-.488502,.488502)
      cloud.scale.set(2.791,3.258,3.143)
      mount.add(cloud)
      mount.visible=false
      Object.values(body.bones).find(b=>b.name==='Pt_Cloud').add(mount)
      body.staff=body.getObjectByName('Bip001 Prop1')
      body.nimbus=mount
      body.rider=body.getObjectByName('Bip001 Pelvis')
    }
    if(id===117)body.hammer=body.getObjectByName('Bip001 Prop1')
    if(id===167){
      body.double=body.makeDouble()
      body.double.scale.copy(body.scale)
      body.double.visible=false
      prepareDouble(body.double)
      scene.add(body.double)
    }
    if(!staged)actorLighting(body)
    if(renderer)bindHurt(body)
    if(disposed){disposeTree(body);disposeTree(body.double);return}
    arrivals.delete(u)
    loadingPoses.delete(u)
    models.set(u,body);scene.add(body)
    function complete(){
      if(!disposed&&lineup&&!lineup.closed&&u.hero)lineup.show(heroProgress(u,100),body,id)
    }
    if(!reactions.length)complete()
    else{
      Promise.all(reactions.map(({model,clips,a})=>streamMotion(model,clips,a,advance)))
        .then(complete).catch(console.warn)
    }
    if(u===game.player&&hasFollowMe(id)&&!reduced.matches){
      for(const name of ['FollowMe',greeting(id)])motion(id,name).then(clip=>{
        if(disposed)return
        body.clips[name]=clip
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
    // Optional variations never hold up entry to a match.
    if(u.hero&&!reduced.matches)for(const base of ['Idle','Run']){
      for(const key of restClips(id,base))motion(id,key).then(clip=>{
        body.clips[key]=clip
      }).catch(console.warn)
    }
  }
  // The armor panels use the rubble atlas. They can appear even if
  // the rubble mesh is still loading. Retry only the missing file.
  async function streamRuin(body,team,skin){
    const key='ruin'+team
    const [geometry,map]=await Promise.all([
      propGeometry(key).catch(error=>{
        if(disposed)throw error
        return propGeometry(key)
      }),
      tex(skin).catch(error=>{
        if(disposed)throw error
        return tex('ruin')
      }).then(map=>{
        if(!disposed){
          map.wrapS=map.wrapT=T.RepeatWrapping
          armorMaps[team]=map
          game.onReplayAsset?.()
        }
        return map
      })
    ])
    const ruin=propMesh(geometry,map)
    if(disposed){disposeTree(ruin);return}
    ruin.name=key
    // Streaming can finish between poses. Wait for poseTower to reveal rubble.
    ruin.visible=false
    ruin.castShadow=shadows
    body.add(ruin)
    // Already visible towers are clones of the original template.
    for(const [unit,model] of models){
      if(unit.kind==='tower'&&unit.team===team)model.add(ruin.clone())
    }
    game.onReplayAsset?.()
  }
  async function prepareStructure(key,team){
    if(key==='base'+team){
      const mesh=await prop(key)
      if(disposed){disposeTree(mesh);return}
      props[key]=mesh
      return
    }
    fetch('assets/tower-armor'+team+'.json').then(r=>r.json()).then(data=>{
      armor[team]=data
      if(!disposed)game.onReplayAsset?.()
    }).catch(console.warn)
    const skin=quality==='high'?'ruin-hd':'ruin'
    const [tower,ruin]=await Promise.all([prop(key),renderer?prop('ruin'+team,skin):null])
    if(disposed){disposeTree(tower);disposeTree(ruin);return}
    tower.name=key
    tower.castShadow=shadows
    const body=props[key]=new T.Group().add(tower)
    if(ruin){
      ruin.name='ruin'+team
      ruin.visible=false
      ruin.castShadow=shadows
      body.add(ruin)
    }else streamRuin(body,team,skin).catch(console.warn)
  }
  // Canvas streams on visibility. WebGL also uses this bounded queue for
  // monsters and later waves. Heroes can walk before their attack clips arrive.
  const reserves=[]
  // Warm both colors of the opening formation during spare frames.
  // Only warm one copy of the shared back-rank rig per team.
  if(flat&&!game.replay&&!game.practice){
    for(const team of [game.player.team,1-game.player.team]){
      for(const type of new Set(formation(game,team,0,game.wave)))reserves.push({skin:type+team})
    }
  }
  function requestActor(u,lineup){
    const building=u.kind==='tower'||u.kind==='base'
    const key=building?u.kind+u.team:u.skin||u
    if(requested.has(key))return
    // A pair of slow attack clips must not block the first pose of a
    // tower, wave or opponent. Once a hero can walk, promote that same
    // model separately. The next draw chooses from heroes still in view.
    const hero=!renderer&&u.hero,promote=hero&&arrivals.has(u)
    if((promote?promoting:loading)>=2)return
    requested.add(key)
    if(promote)promoting++
    else loading++
    const job=hero&&!promote?openingActor(u).then(()=>requested.delete(key)):
      building?prepareStructure(key,u.team):u.skin?prepareMinions(u.skin):prepareActor(u,lineup)
    return job.catch(error=>{
      // Failed clips leave the shared cache. Retry only on a subsequent
      // visible frame and only once per model or shared wave skin.
      if(!disposed&&!retried.has(key)){
        requested.delete(key)
        retried.add(key)
      }
      console.warn(error)
    }).finally(()=>{
      if(promote)promoting--
      else loading--
      if(!disposed)game.onReplayAsset?.()
    })
  }
  const endingScene=new T.Group()
  const endShot=renderer&&crystalCamera()
  scene.add(endingScene)
  const skills=battleSkills(skillScene,game,camera,!renderer,frames,elevation),fx=skills.fx
  const visiblePart=m=>m.visible&&(m.isMesh||m.isSprite||m.children.some(visiblePart))
  function paintEffects(group){
    effectStage??=canvasStage(quality)
    // Translucent effects can cover the whole team. Reduce their pixel
    // count faster than the actors' while leaving targeting on the HUD.
    effectStage.setSize(w,h,false,group===endingScene?1:renderScale**1.5)
    ctx.save()
    effectStage.render(group,camera,(layer,light,left,top,width,height)=>{
      ctx.globalCompositeOperation=light?'lighter':'source-over'
      if(group===endingScene)ctx.drawImage(layer,0,0,w,h)
      else{
        const sx=w/layer.width,sy=h/layer.height
        ctx.drawImage(layer,left,top,width,height,left*sx,top*sy,width*sx,height*sy)
      }
    },group!==endingScene,undefined,group===skillScene?flat.actors.writeDepth:null)
    ctx.restore()
  }
  async function prepareCrystal(team){
    const id='crystal'+team
    const [crystal,dead]=await Promise.all([loadBody(id),motion(id,'Dead')])
    if(disposed){disposeTree(crystal);return}
    crystal.name=id
    crystal.visible=false
    crystal.scale.x=1
    crystal.dead=dead
    crystal.traverse(m=>{
      if(!m.isMesh)return
      m.material.map.wrapS=m.material.map.wrapT=T.RepeatWrapping
      m.castShadow=!!lighting
    })
    props[id]=crystal
    endingScene.add(crystal)
  }
  if(renderer){
    lineup=lineupStage(renderer)
    // A replay can jump straight to a late fight. Live games start with
    // the early waves and can fetch the rest after leaving the lineup.
    const waves=[],actors=[...game.heroes]
    // Practice can spawn a boss immediately. In live 5v5 even the
    // earliest camp entrances are well after the heroes leave base.
    const monsters=game.practice||game.replay?actors:reserves
    monsters.push(...game.camps,game.falcon,game.sprite,...(game.practice?.fixedBosses??game.bosses))
    for(const skin of game.replayWaveSkins??liveWaveSkins){
      if(!game.replay&&/^(super|cannon|vanguard|tempest)/.test(skin))reserves.push({skin})
      else waves.push(skin)
    }
    if(game.replay||game.practice)actors.push(game.storm)
    else reserves.push(game.storm)
    const jobs=[
      ...controlMaps(),
      ...waves.map(prepareMinions),
      landscape(scene,map,quality,!!lighting,signal,scenery).then(update=>updateTerrain=update),
      ...skills.preload(),
      shieldEffects(scene,game,elevation,displayPoint).then(draw=>{
        if(disposed){draw.dispose?.();disposeTree(scene);return}
        drawShields=draw
      }),
      ...[0,1].flatMap(team=>[prepareStructure('tower'+team,team),prepareStructure('base'+team,team)]),
      ...actors.map(u=>prepareActor(u,lineup))
    ]
    let completed=0
    try{
      await Promise.all(jobs.map(async job=>{
        await job
        if(!disposed)report(Math.floor(++completed*100/jobs.length))
      }))
    }catch(error){
      dispose()
      throw error
    }finally{closeLineup()}
  }
  signal?.throwIfAborted()
  if(!renderer)skills.stream(()=>disposed).then(()=>{
    if(!disposed)game.onReplayAsset?.()
  })
  // Share the unmodified glow and shard sheet with the crystal sequence.
  // No optional download gates a match or the other particle layers.
  const textures=new Map()
  function breakTexture(key){
    if(!textures.has(key))textures.set(key,tex(key))
    return textures.get(key)
  }
  function loadFieldLayers(){
    const layers=[['dust','tower-smoke'],['glow','crystal-glow'],['beam','spawn-beam'],['ribbon','defeat-trail']]
    if(quality!=='eco')layers.push(['shards','crystal-fragments'])
    for(const [name,key] of layers){
      breakTexture(key).then(map=>{
        if(disposed){map.dispose();return}
        towerLayers.attach(name,map)
        heroLayers.attach(name,map)
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
  }
  if(!reduced.matches)loadFieldLayers()
  else reduced.addEventListener('change',loadFieldLayers,{once:true})
  // A slow or missing end sequence must never block play or the results.
  if(!reduced.matches&&(!game.replay||game.replayWinner!=null)){
    const teams=game.replay?[1-game.replayWinner]:[0,1]
    for(const team of teams)prepareCrystal(team).catch(console.warn)
    crystalBreak(endingScene,breakTexture).then(draw=>{
      if(disposed){disposeTree(endingScene);return}
      drawBreak=draw
    }).catch(console.warn)
  }
  const aspect=groundAspect,tilt=Math.sqrt(1-aspect*aspect)
  inset=aimInset(layer('aimInset'),game,radar,bar,aspect,!!renderer)
  const drawEdges=edgeAlerts(hud,bar,portraits,reduced)
  const rig=cameraRig()
  const purchaseArea=root.querySelector('#purchaseArea'),shopButton=root.querySelector('#shop'),buffs=root.querySelector('#buffs')
  const openingWalk=root.querySelector('#openingWalk')
  const controlsLayer=root.querySelector('#battleControls')
  let safeField
  const announcement=root.querySelector('#announcement')
  let noticeBox
  const caption=root.querySelector('#status')
  let captionSlot,captionOffset=0,flightLayout,measuredCaption,upgradePreview
  function moveCaption(dx){
    if(dx===captionOffset)return
    captionOffset=dx
    caption.style.translate=dx?dx+'px':''
    if(captionSlot){
      captionSlot.offset=dx
      captionSlot.left=captionSlot.home+dx
      captionSlot.right=captionSlot.left+captionSlot.width
    }else invalidateHud()
  }
  function placeCaption(bars,occupied){
    if(!captionSlot&&!captionOffset)return
    const text=caption.firstElementChild
    const shift=captionSlot&&(captionSlot.preview||text.hasAttribute('data-search')||text.hasAttribute('data-recall')||
      flightLayout?.aim&&text.hasAttribute('data-shot-aim'))
    moveCaption(shift?captionShift(captionSlot,bars,occupied,barControls,safeField):0)
  }
  const teamReport=root.querySelector('#scoreMessage')
  const info=infoOverlay(root,game)
  const peek=root.querySelector('#allyPeek'),vote=root.querySelector('#vote')
  const selfHealth=root.querySelector('#selfHealth')
  const hudElements=[...root.querySelectorAll('#allies,#allyPeek,#score,#summon,#portal,#vote,#announcement')]
  if(game.replay)hudElements.push(...root.querySelectorAll(
    '.watchTeam,.watchDeck,.watchScore,.watchClock,.watchFeed,.watchVision,.watchPin,.watchExit,[data-layer=mini]'))
  const aimElements=[...root.querySelectorAll('#cancelCast,#aimInset,#skillWheel')]
  let cancelBounds
  const cancelCast=root.querySelector('#cancelCast')
  let shopRight=0,shopBottom=0,strip,scoreBounds,hudBounds=[],numberBounds=[],numberElements=[],touchButtons=[],barControls=[],aimBounds=[]
  const structureBars=[],heroBars=[],barOffsets=new WeakMap()
  let castReport,holdMeters=[],hudMoved=false
  function invalidateHud(){hudMoved=true}
  function measureHud(){
    hudMoved=false
    safeField=controlsLayer?.getBoundingClientRect()
    radar.measure()
    const shop=purchaseArea?.getBoundingClientRect()
    shopRight=shop?.right||0
    const shopIcon=shopButton?.getBoundingClientRect()
    shopBottom=Math.max(shop?.bottom||0,shopIcon?.bottom||0)+5
    // In landscape the effect row fills the gap between portraits and score.
    const box=buffs?.getBoundingClientRect()
    strip=w>h&&box?.height?{left:box.left,right:box.right,bottom:box.bottom+3,width:w}:null
    const touch=!root.classList.contains('desktop')
    const fitPeek=touch&&peek&&!peek.hidden&&vote&&!vote.hidden
    // Saved replays live inside the results dialog. Its viewport origin
    // can move on rotation, while nameplates use field-local coordinates.
    const origin=game.replay&&!game.botPlayer?root.getBoundingClientRect():null
    hudBounds=hudElements.map(el=>{
      if(fitPeek&&el===peek)return null
      const rect=el.getBoundingClientRect()
      if(origin)return {left:rect.left-origin.left,right:rect.right-origin.left,
        top:rect.top-origin.top,bottom:rect.bottom-origin.top,width:rect.width,height:rect.height}
      if(el.id==='score')scoreBounds=rect
      if(el===announcement)noticeBox=rect
      return rect
    }).filter(b=>b?.width&&b.height)
    enemyHud?.measure(hudBounds)
    // A skill drag reveals Cancel and sometimes a distant aim preview.
    // Measure them on visibility/size changes, never on every draw.
    cancelBounds=null
    aimBounds=aimElements.filter(el=>!el.hidden).map(el=>{
      const rect=el.getBoundingClientRect()
      if(el===cancelCast)cancelBounds=rect
      return rect
    })
    aimBounds.sort((a,b)=>a.top-b.top)
    hudBounds.push(...aimBounds)
    const detail=root.querySelector('#announcement small')
    if(detail)hudBounds.push(detail.getBoundingClientRect())
    if(shop?.height)hudBounds.push(shop)
    // Portrait effects float below the portraits. Allow bars on either side
    // of that column, as well as above and below it.
    if(w<=h&&box?.height)hudBounds.push({left:box.left-2,right:box.right+2,top:box.top-2,bottom:box.bottom+2})
    // Reuse measured HUD rectangles. No layout reads on each damage tick.
    numberBounds=[...hudBounds,shopIcon,strip&&box,...numberElements.map(el=>{
      const rect=el.getBoundingClientRect()
      if(el.id!=='directSignals'||!touch)return rect
      const {left,right,top,bottom}=rect
      return {left,right,top,bottom,signals:true}
    })]
      .filter(b=>b&&b.right>b.left&&b.bottom>b.top)
    // Share the visible message bounds between health bars and floating
    // numbers. The transparent ends of the gradient can still be used.
    captionSlot=null
    if(touch&&caption){
      const text=caption.firstElementChild
      measuredCaption=text.textContent
      const report=teamReport&&!teamReport.hidden?teamReport:null
      // During spectating the whole card is opaque, and the team
      // report has its own position outside the card. The camera can
      // also sit below the score, outside the teammate row.
      const watching=root.classList.contains('respawning')
      if(watching&&w>h){
        const camera=root.querySelector('.compactScore #watchNext')
        if(camera)numberBounds.push(camera.getBoundingClientRect())
      }
      const primary=watching?caption:text.textContent?text:(report||caption)
      const rect=primary.getBoundingClientRect()
      if(report&&report!==primary)numberBounds.push(report.getBoundingClientRect())
      if(rect.width&&rect.height){
        // ResizeObserver reports the translated span. Retain its base
        // position so countdown text changes cannot accumulate offsets.
        if(w>h&&!watching&&primary===text&&!report&&rect.top>h*.45){
          const {left,right,top,bottom,width}=rect
          captionSlot={left,right,top,bottom,width,home:left-captionOffset,offset:captionOffset}
          if(upgradePreview&&!upgradePreview.hidden)captionSlot.preview=upgradePreview.getBoundingClientRect()
        }
        numberBounds.push(captionSlot??rect)
        // A nameplate above the message would jump a full row as soon
        // as an effect appeared. Keep the slot reserved while it is empty.
        if(w>h&&rect.top<h*.2)strip={
          left:Math.min(strip?.left??rect.left,rect.left),
          right:Math.max(strip?.right??rect.right,rect.right),
          bottom:Math.max(strip?.bottom??0,rect.bottom+1),width:w
        }
      }
    }
    barControls=numberBounds.filter(b=>b!==shop)
    if(touch)for(const button of touchButtons){
      if(button.hidden)continue
      const r=button.getBoundingClientRect()
      if(r.width&&r.height)barControls.push(r)
    }
    // Stay in the shop column. On short screens the joystick fills
    // that gap, so try beside the minimap, above the spawning heroes.
    if(touch&&openingWalk&&!openingWalk.hidden){
      const rect=openingWalk.getBoundingClientRect()
      const {left,top,right,bottom}=safeField
      const column={left,top:shopBottom,right:Math.min(right,shopIcon.left+rect.width+6),bottom}
      const beside={left,top:Math.max(top+3,shopIcon.top-rect.height-10),right:left+(right-left)*.46,bottom:shopIcon.top}
      // Reuse the empty quick-buy row after a clear. Farther down or
      // beside the minimap, the offer can obscure the next monster.
      const row={left:shopIcon.right,top:shopIcon.top,right:Math.min(right,shopIcon.right+rect.width+6),bottom}
      const blocks=shop.height?barControls.concat(shop):barControls
      // On portrait phones the guide caption can fill the first row.
      // Keep the lane button in this column, just below the caption.
      const lane=w<=h&&!radar.orders.campPlan&&!radar.orders.rallyPlan
      if(lane)column.bottom=Math.min(bottom,shopBottom+rect.height*2)
      const slot=openingWalk.style.position?rect:
        (radar.orders.campPlan||radar.orders.rallyPlan)&&topSlot(row,blocks,rect.width,rect.height,shopIcon.right,0,{depth:0,gap:2})||
        topSlot(column,blocks,rect.width,rect.height,shopIcon.left,0,{depth:lane?1:0})||
        topSlot(beside,blocks,rect.width,rect.height,shopIcon.left,0,{depth:1})
      openingWalk.style.visibility=slot?'visible':'hidden'
      if(slot){
        openingWalk.style.setProperty('--walk-x',slot.left-left+'px')
        openingWalk.style.setProperty('--walk-y',slot.top-top+'px')
        barControls.push(slot)
        numberBounds.push(slot)
      }
    }
    // A vote can occupy the normal teammate card. Fit a single line
    // against the same measured controls that keep health bars clear.
    if(fitPeek){
      const safe=peek.parentElement.getBoundingClientRect()
      const {width,height}=peek.getBoundingClientRect()
      const slot=topSlot(safe,barControls,width,height,safe.left,1,{gap:.5,depth:1})
      if(slot){
        peek.style.setProperty('--peek-x',slot.left-safe.left+'px')
        peek.style.setProperty('--peek-y',slot.top-safe.top+'px')
        barControls.push(slot)
        numberBounds.push(slot)
      }
    }
    // Fit the temporary cast report beside the signals, below the score.
    // A custom layout can fill that area. Never cover a combat control.
    if(castReport&&!castReport.hidden){
      const safe=castReport.parentElement.getBoundingClientRect()
      const {width,height}=castReport.getBoundingClientRect()
      const top=Math.max(safe.top,scoreBounds?.bottom||0)
      // Prefer the right edge and the last painted tower bars. Keep the
      // button still as the camera moves between HUD layout changes.
      const blocks=shop?[...barControls,shop]:barControls
      const fit=(left,avoid)=>topSlot({left,top,right:safe.right,bottom:safe.bottom},
        avoid,width,height,safe.right-width-w*.08,5,{gap:5,depth:.22})
      const slot=fit(safe.left+safe.width*.42,[...blocks,...structureBars])||fit(safe.left,blocks)
      castReport.style.visibility=slot?'visible':'hidden'
      if(slot){
        castReport.style.left=slot.left-safe.left+'px'
        castReport.style.top=slot.top-safe.top+'px'
        numberBounds.push(slot)
        barControls.push(slot)
      }
    }
    if(touch&&selfHealth&&!selfHealth.hidden){
      const {width,height}=selfHealth.getBoundingClientRect()
      const blocks=shop?[...barControls,shop]:barControls
      const slot=topSlot(safeField,blocks,width,height,safeField.left,3,{gap:2,depth:1})
      selfHealth.style.visibility=slot?'visible':'hidden'
      if(slot){
        selfHealth.style.left=slot.left-safeField.left+'px'
        selfHealth.style.top=slot.top-safeField.top+'px'
        barControls.push(slot)
        numberBounds.push(slot)
      }
    }
    // Reserve a gap for the hold prompt only while the player inspects
    // a skill. Use the last painted bars so the cue stays still as the
    // camera follows the hero. Progress updates never measure layout.
    if(touch)for(const cue of holdMeters){
      if(cue.hidden)continue
      const {width,height}=cue.getBoundingClientRect()
      const {left,top,right}=safeField
      const bottom=top+safeField.height*.48
      const center=left+(safeField.width-width)/2
      const preferred=top+safeField.height*(w>h?.16:.23)
      const blocks=[...barControls,...heroBars,...structureBars]
      if(shop)blocks.push(shop)
      const fit=y=>topSlot({left,top:y,right,bottom},blocks,width,height,center,0,{gap:4,depth:1})
      const slot=fit(preferred)||fit(top+4)
      cue.style.visibility=slot?'visible':'hidden'
      if(slot){
        cue.style.left=slot.left-left+'px'
        cue.style.top=slot.top-top+'px'
        barControls.push(slot)
        numberBounds.push(slot)
      }
    }
    info?.layout(numberBounds,shop,scoreBounds)
    // Crowded frames test the same edges hundreds of times. Resolve
    // DOMRect getters once per layout change, outside the placement loop.
    barControls=barControls.map(b=>{
      if(b===captionSlot||b.enemyPortrait||b.signals)return b
      const box={left:b.left,right:b.right,top:b.top,bottom:b.bottom}
      if(b===noticeBox)noticeBox=box
      if(b===cancelBounds)box.cancel=true
      return box
    })
  }
  const barWidth=()=>Math.max(48,Math.min(105,s*5))
  // Both camera presets use the same projection for the scene, aim,
  // screen picks, minimap bounds and overlay. Wheel zoom is temporary.
  const defaultZoom=()=>game.settings.cameraElevation==='close'?battleCamera.zoom.default/battleCamera.zoom.min:1
  let w,h,s,cx,cy,projection,magnification=defaultZoom()
  const bodies=[]
  let bodyCount=0
  function project(){
    bodyCount=0
    clearBars()
    saveBarFrame(null)
    const scale=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
    s=scale*magnification
    projection=battleProjection(w,h,s,!!renderer)
    if(renderer)camera.aspect=w/h
    else{
      camera.right=w/2/s;camera.left=-camera.right;camera.top=h/2/s;camera.bottom=-camera.top
    }
    camera.updateProjectionMatrix()
  }
  function zoomBy(delta){
    const next=delta===0?defaultZoom():Math.min(1.6,Math.max(1,magnification*Math.exp(-delta*.0015)))
    if(next===magnification)return
    magnification=next
    project()
  }
  const displayRatio=()=>Math.min(devicePixelRatio,quality==='eco'?1:quality==='high'?2.5:1.75)
  function fitWorld(){
    if(!renderer)return
    const ratio=displayRatio()
    const density=Math.min(ratio,Math.max(1,ratio*renderScale))
    renderer.setDrawingBufferSize(w,h,density)
    fitGroundLayer(ctx,w,h,density,projection)
  }
  function resize(){
    adaptive?.reset()
    rig.reset()
    w=root.clientWidth;h=root.clientHeight
    if(!w||!h)return
    measureHud()
    const ratio=displayRatio()
    overlay.width=w*ratio;overlay.height=h*ratio;hud.setTransform(ratio,0,0,ratio,0,0)
    project()
    fitWorld()
  }
  resize()
  function drawPortrait(ctx,image,x,y,r){
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip()
    ctx.drawImage(image,x-r,y-r,2*r,2*r);ctx.restore()
  }

  // The signal buttons mount after field loading, alongside the other input handlers.
  function observeHud(portraitControls,resizeControls){
    enemyHud=portraitControls
    castReport=root.querySelector('#castReport')
    upgradePreview=root.querySelector('#upgradePreview')
    holdMeters=[...root.querySelectorAll('.inspectHold')]
    const controls=root.querySelector('#battleControls'),origin=root.querySelector('#hudOrigin')
    touchButtons=[...root.querySelectorAll('#stick,#combat button,#recall,#recovery,#common,#moon,#roam')]
    numberElements=[...root.querySelectorAll('#mini,#directSignals,#shareSkill,#expandMap,#cameraShift,#pause,#quick,#quickAlt,#quickPlan,#dock')]
    // Portraits can form a diagonal arc. Keep the gaps open for health
    // bars and combat text, and observe only mounted buttons.
    hudObserver=new ResizeObserver(entries=>{
      if(entries.some(e=>e.target===controls||e.target===origin))resizeControls()
      const comparing=captionSlot?.preview
      measureHud()
      // The flight countdown can widen after the field is drawn.
      // Place the newly measured caption before the browser paints it.
      if(flightLayout)placeCaption(flightLayout.bars,flightLayout.occupied)
      // A comparison also opens after the field draw. Reuse the last
      // painted hero bars until the next simulation frame is available.
      else if(comparing||captionSlot?.preview)placeCaption([],heroBars)
    })
    // Releasing fixed controls can move them without changing their size.
    // Coalesce simultaneous lifts into one measurement on the next draw.
    controls.addEventListener('hudrelease',invalidateHud,{signal})
    if(castReport)hudObserver.observe(castReport)
    if(upgradePreview)hudObserver.observe(upgradePreview)
    for(const cue of holdMeters)hudObserver.observe(cue)
    if(selfHealth)hudObserver.observe(selfHealth)
    if(openingWalk)hudObserver.observe(openingWalk)
    for(const button of root.querySelectorAll('#portraits button'))hudObserver.observe(button)
    for(const el of [purchaseArea,shopButton,controls,origin,buffs,...hudElements,...aimElements,...numberElements,...touchButtons])if(el)hudObserver.observe(el)
    measureInfo()
  }
  function measureInfo(){
    const touch=!root.classList.contains('desktop')
    // A longer team report can set the width of the stack. Its sibling
    // then changes size without resizing the parent (and vice versa).
    if(hudObserver&&caption){
      if(touch)hudObserver.observe(caption)
      for(const line of [caption.firstElementChild,teamReport]){
        if(!line)continue
        if(touch)hudObserver.observe(line)
        else hudObserver.unobserve(line)
      }
    }
    if(!touch)info?.observe(hudObserver)
    measureHud()
  }
  const player=game.player
  const sight=frameSight(game)
  const screen=(object,z=0)=>{
    const p=displayPoint(object)
    return projection.plane(p.x-cx,p.y-cy,z)
  }
  const hudPoint=(object,z=0)=>{
    const p=displayPoint(object)
    return projection.project(p.x-cx,p.y-cy,z)
  }
  function ring(x,y,r,color,thick=1.5){
    ctx.beginPath();ctx.ellipse(x,y,r,r*aspect,0,0,Math.PI*2)
    ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.stroke()
  }
  const spirits=spiritMarkers(game,hud,hudPoint,ring,radar.icons,tex,screen,()=>h)
  const pickSpirit=(x,y,touch)=>spirits.pick(x,y,s,touch)
  const drawHitDirections=damageDirections(game)
  const incomingPose=threatPoses()
  const rangeColors={disabled:'#a9efff70',locked:'#ff5040',distracted:'#70eea7ab',exposed:'#ffb450ee',idle:'#ffb76aab'}
  function drawShotWarning(hit,route){
    // A direct hit follows the hero until they sidestep. Only draw a
    // fixed splash circle when a different hero will stop the shot.
    const direct=hit.first===player
    const {shot,shape,radius,center,rocket,point=hit.first}=hit
    const [x,y]=screen(shot)
    const reach=(point.x-shot.x)*shot.dx+(point.y-shot.y)*shot.dy
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1,aspect)
    ctx.globalAlpha=direct?.85:.5
    radar.stripGuide(0,0,shot.dx,shot.dy,reach,shape.radius,true,ctx,s)
    ctx.restore()
    if(!direct){
      const [cx,cy]=screen(center),r=radius*s
      if(dangerZone.naturalWidth&&dangerRim.naturalWidth){
        ctx.save()
        ctx.translate(cx,cy)
        ctx.scale(1,aspect)
        ctx.drawImage(dangerZone,-r,-r,2*r,2*r)
        ctx.drawImage(dangerRim,-r,-r,2*r,2*r)
        ctx.restore()
      }else ring(cx,cy,r,'#ff675c',2)
    }
    let entering=false
    if(hit.walker){
      entering=direct?Math.abs((player.x-shot.x)*shot.dy-(player.y-shot.y)*shot.dx)>shape.radius+1e-8:
        dist(player,center)>radius
      route(hit.walker)
    }
    return (rocket?'Cannon':'Arrow')+(direct?'':' splash')+(entering?' · Entering':'')+' · '+impactCountdown(hit.at,game.time)
  }
  // The solid ring is the next pulse. The dashed ring marks the last
  // damaging position, before the tail of the particle fades away.
  function drawVortex(frames,hostile){
    const first=frames[0],last=frames.at(-1)
    const color=hostile?'#ff7964':'#7ef9ec'
    ctx.save()
    ring(...screen(first.center),s*first.radius,'#142034b0',4)
    ring(...screen(first.center),s*first.radius,color,2)
    if(last!==first){
      ctx.setLineDash([5,4])
      ctx.globalAlpha*=.8
      ring(...screen(last.center),s*last.radius,color,1.5)
      ctx.fillStyle=color
      for(const f of frames){
        ctx.beginPath()
        ctx.arc(...screen(f.center),f===last?3:1.8,0,Math.PI*2)
        ctx.fill()
      }
    }
    ctx.restore()
  }
  const cinderCount=n=>n+(n===1?' hit':' hits')
  function drawCinderAim(zone,taken,markStride,origin,draw){
    const frames=cinderFrames(game,zone),labels=[],positions=new Map()
    drawVortex(frames,false)
    const targets=zone.first&&!zone.first.hero?[zone.first,...game.heroes]:game.heroes
    hud.save()
    hud.font='bold 12px HoK'
    hud.textAlign='center'
    hud.textBaseline='middle'
    for(const target of targets){
      if(target.team===player.team||hidden.has(target))continue
      const hits=cinderHits(frames,target,zone)
      const direct=target===zone.first
      if(!hits&&!direct)continue
      if(hits?.position)positions.set(target,hits.position)
      const hit=hits?.times&&target.hero&&cinderForecast(game,player,target,hits,draw)
      const color=hit?.lethal?'#ffab98':direct?'#ffdb83':'#97ffea'
      ring(...screen(target),s*(target.hero?1.45:1),color,direct?2.5:1.5)
      const [x,y]=hudPoint(target)
      if(x<0||x>w||y<0||y>h)continue
      const label=hit?barrageCaption(hit):hits?cinderCount(hits.count):'Blocked'
      const text=(hits?.stun&&hit?.count!==0?'Stun · ':'')+label
      labels.push({x,y,text,color})
    }
    markFlamePaths(zone.motion,origin,zone.v,positions,markStride)
    aimMarkers(hud,labels,s*1.3,w,h,taken)
    hud.restore()
  }
  function drawBeamGuide(a,hostile){
    const [x,y]=screen(a),{x:dx,y:dy}=a.face
    const length=beamReach+beamBehind
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1,aspect)
    ctx.translate(-dx*beamBehind*s,-dy*beamBehind*s)
    ctx.globalAlpha=.8
    radar.stripGuide(0,0,dx,dy,length,beamWidth,hostile,ctx,s)
    // The luminous beam sits above the ground. Mark both ends and
    // edges at foot level so a hero can walk clear in any direction.
    ctx.rotate(Math.atan2(dy,dx))
    ctx.beginPath()
    ctx.rect(0,-beamWidth*s,length*s,2*beamWidth*s)
    ctx.strokeStyle=hostile?'#58161a':'#123145'
    ctx.lineWidth=3
    ctx.stroke()
    ctx.strokeStyle=hostile?'#ff9372':'#88faff'
    ctx.lineWidth=1.5
    ctx.stroke()
    ctx.restore()
  }
  // Trace a single strip through the catch points. Repainting every
  // overlapping sweep separately would fill the return with opaque bands.
  function drawFanTurn(turns,color){
    if(!turns.length)return
    const p=turns[0],end=turns.at(-1),n=turns.length
    ctx.save()
    ctx.translate(...screen(p))
    ctx.scale(s,s*aspect)
    ctx.strokeStyle=color
    ctx.fillStyle=color+'19'
    ctx.lineWidth=1.6/s
    ctx.setLineDash([.4,.24])
    function line(point,along,side){
      const {x,y,dx,dy}=point
      ctx.lineTo(x-p.x+dx*along-dy*side,y-p.y+dy*along+dx*side)
    }
    ctx.beginPath()
    line(p,-fanFront,-p.width)
    for(const step of turns)line(step,0,-step.width)
    line(end,end.length+fanFront,-end.width)
    line(end,end.length+fanFront,end.width)
    for(let i=n-1;i>=0;i--)line(turns[i],0,turns[i].width)
    line(p,-fanFront,p.width)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.setLineDash([])
    ctx.lineWidth=2/s
    ctx.beginPath()
    let next=1
    for(const step of turns){
      if(next<step.length){
        const {x,y,dx,dy}=step
        ctx.moveTo(x-p.x+dx*(next-.28)+dy*.25,y-p.y+dy*(next-.28)-dx*.25)
        line(step,next,0)
        line(step,next-.28,.25)
        next+=2.5
      }
      next-=step.length
    }
    ctx.stroke()
    ctx.restore()
  }
  function drawFanGuide(legs,hostile){
    const [out,back]=legs
    // A straight return retraces the same track. Keep only its dashed
    // centre line when the entire return lies inside the outward path.
    const overlap=back&&Math.abs(out.dx*back.dy-out.dy*back.dx)<.01&&
      out.dx*back.dx+out.dy*back.dy<0&&back.length<=out.length+.1
    for(const leg of legs){
      const {dx,dy,width,length}=leg
      const color=hostile?'#ff846e':leg.back?'#74ffed':'#ffb7db'
      if(leg.curve){
        drawFanTurn(leg.curve,color)
        continue
      }
      ctx.save()
      ctx.translate(...screen(leg))
      ctx.scale(s,s*aspect)
      ctx.rotate(Math.atan2(dy,dx))
      ctx.strokeStyle=color
      ctx.lineWidth=1.6/s
      if(leg.back)ctx.setLineDash([.4,.24])
      if(overlap&&leg.back){
        ctx.beginPath()
        ctx.moveTo(0,0)
        ctx.lineTo(length,0)
        ctx.stroke()
      }else{
        ctx.fillStyle=color+'19'
        ctx.fillRect(-fanFront,-width,length+2*fanFront,width*2)
        ctx.strokeRect(-fanFront,-width,length+2*fanFront,width*2)
      }
      ctx.setLineDash([])
      ctx.lineWidth=2/s
      for(let d=1;d<length;d+=2.5){
        ctx.beginPath()
        ctx.moveTo(d-.28,-.25)
        ctx.lineTo(d,0)
        ctx.lineTo(d-.28,.25)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  // A pink walking cue is separate from the teal escape chevrons.
  // Show the point to reach on the ground, with the direction above it.
  function drawStep(end,taken,label){
    const [x,y]=hudPoint(player),[tx,ty]=hudPoint(end)
    const angle=Math.atan2(ty-y,tx-x),gap=Math.hypot(tx-x,ty-y)
    const r=Math.max(10,Math.min(s*.52,14))
    let offset=Math.max(32,gap),cx,cy
    // A step toward the top of the field can run under a health bar.
    // Slide the badge along the heading, leaving the ground ring fixed.
    for(;;offset+=r){
      cx=x+Math.cos(angle)*offset
      cy=y+Math.sin(angle)*offset
      const left=cx-r,right=cx+r,top=cy-r,bottom=cy+r
      if(left<0||right>w||top<0||bottom>h||offset>gap+7*r)return
      if(taken.some(b=>left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top))continue
      taken.push({left,right,top,bottom})
      break
    }
    const color='#ffbde4'
    ring(...screen(end),s*.55,color,2)
    hud.save()
    hud.translate(cx,cy)
    hud.rotate(angle)
    hud.beginPath()
    hud.arc(0,0,r,0,2*Math.PI)
    hud.fillStyle='#411736ed'
    hud.fill()
    hud.strokeStyle=color
    hud.lineWidth=1.5
    hud.stroke()
    hud.beginPath()
    for(const a of [-.52,.02]){
      hud.moveTo(a*r,-.45*r)
      hud.lineTo((a+.42)*r,0)
      hud.lineTo(a*r,.45*r)
    }
    hud.lineWidth=2.5
    hud.stroke()
    hud.restore()
    hud.save()
    hud.font='bold 12px HoK'
    hud.textAlign='center'
    hud.textBaseline='middle'
    aimMarker(hud,cx,cy+r+14,label,color,w,h,taken)
    hud.restore()
  }
  function drawExitMarker(x,y,v,blocks){
    if(!v||!exitArrow.naturalWidth||defenseCache.fx!=null)return
    const r=Math.max(10,Math.min(s*.56,14))
    const angle=Math.atan2(v.y*aspect,v.x)
    const offset=Math.max(30,s*Math.min(2.7,v.d+.5)+r)
    const box=exitSlot(x,y,angle,offset,r,safeField??{left:0,top:0,right:w,bottom:h},blocks)
    if(!box)return
    hud.save()
    hud.translate(box.left+r,box.top+r)
    hud.rotate(angle+Math.PI/2)
    hud.beginPath()
    hud.arc(0,0,r,0,2*Math.PI)
    hud.fillStyle=v.partial?'#502a0ae6':'#06363ee6'
    hud.fill()
    hud.strokeStyle=v.partial?'#ffce76':'#95ffea'
    hud.lineWidth=1.5
    hud.stroke()
    // Sample the chevron in the middle of the lane particle.
    for(const dy of [-.6,-.06])hud.drawImage(exitArrow,32,51,64,36,-.76*r,dy*r,1.52*r,.81*r)
    hud.restore()
    return box
  }
  const defenseCache={t:-1}
  function threatSnapshot(t,flashPoint,leap,flight){
    const fightAt=flight?.fightAt
    const fx=flashPoint?.x,fy=flashPoint?.y,warn=game.settings.shotWarnings!==false
    const active=!game.replay&&game.winner==null&&player.hp>0
    const {move,attack,flick}=game.input
    const aiming=!!game.input.preview||!!leap||player.hero.id===105&&[0,2].includes(game.input.bufferedSkill?.i)
    if(!game.practice&&!game.replay&&defenseCache.t===t&&defenseCache.px===player.x&&defenseCache.py===player.y&&
       defenseCache.hammerDash===player.hammerDash&&defenseCache.hurricane===player.hurricane&&
       defenseCache.sweepDash===player.sweepDash&&defenseCache.leap===player.leap&&
       defenseCache.chargeDash===player.chargeDash&&defenseCache.staffDash===player.staffDash&&
       defenseCache.lightningDash===player.lightningDash&&defenseCache.tempestDash===player.tempestDash&&defenseCache.nimbus===player.nimbus&&
       defenseCache.halberd===player.halberd&&defenseCache.hp===player.hp&&defenseCache.shroud===player.shroud&&defenseCache.immune===player.immune&&
       defenseCache.invulnerable===player.invulnerable&&defenseCache.fx===fx&&defenseCache.fy===fy&&defenseCache.warn===warn){
      // Dash paths, leap targets and cancel gestures can all change
      // between ticks. Refresh their warning and clear it on release.
      const changed=move.x!==defenseCache.mx||move.y!==defenseCache.my||attack!==defenseCache.attack||flick!==defenseCache.flick
      // Disrupt can delay the lock between ticks. Keep already fired
      // bolts on their independent arrival timer.
      const tower=defenseCache.tower,delayed=tower?.d&&tower.d.stun>tower.at
      if(active&&warn&&(delayed||changed||aiming||defenseCache.aiming||flight?.slows||fightAt!==defenseCache.fightAt))
        defenseCache.tower=towerDanger(game,flashPoint,leap,flight)
      if(active&&warn&&changed){
        if(hasDash&&(game.heroes.some(u=>u.star?.hit||u.cloudStrike||u.lightningDash||u.sweepDash?.depth)||
           spear&&game.queue.some(job=>job.fn.field&&job.u?.hero?.id===538)))
          defenseCache.dash=dashDanger(game,player,undefined,flashPoint)
        defenseCache.piercing=piercingDanger(game,player,undefined,flashPoint)
        if(hasFan)defenseCache.fan=fanDanger(game,player)
        if(fire)defenseCache.beam=beamWarning(game)
        if(game.heroes.some(u=>u.capeAt!=null||u.team!==player.team&&u.stormUntil>t||u.whirls||u.warrior||u.hurricane||u.mechSpin))defenseCache.spin=spinDanger(game,player)
        if(hasYu)defenseCache.vault=vaultWarning(game)
        if(game.rockets.length||game.sunArrows.length)defenseCache.shot=shotWarning(game)
        if(game.warnings.length)defenseCache.ground=groundWarning(game,flashPoint)
        if(game.pulseFields.length)defenseCache.field=fieldWarning(game,flashPoint)
        defenseCache.pit=riverWarning(game,flashPoint)
        defenseCache.mx=move.x;defenseCache.my=move.y;defenseCache.attack=attack;defenseCache.flick=flick
      }
      defenseCache.aiming=aiming;defenseCache.fightAt=fightAt
      return defenseCache
    }
    defenseCache.mx=move.x;defenseCache.my=move.y;defenseCache.attack=attack;defenseCache.flick=flick
    defenseCache.halberd=player.halberd
    defenseCache.hammerDash=player.hammerDash;defenseCache.hurricane=player.hurricane
    defenseCache.sweepDash=player.sweepDash;defenseCache.leap=player.leap
    defenseCache.chargeDash=player.chargeDash;defenseCache.staffDash=player.staffDash
    defenseCache.lightningDash=player.lightningDash
    defenseCache.tempestDash=player.tempestDash;defenseCache.nimbus=player.nimbus
    defenseCache.shroud=player.shroud;defenseCache.immune=player.immune;defenseCache.invulnerable=player.invulnerable
    defenseCache.t=t;defenseCache.px=player.x;defenseCache.py=player.y;defenseCache.hp=player.hp
    defenseCache.fx=fx;defenseCache.fy=fy;defenseCache.warn=warn
    defenseCache.aiming=aiming;defenseCache.fightAt=fightAt
    defenseCache.tower=active&&warn?towerDanger(game,flashPoint,leap,flight):undefined
    defenseCache.pit=active&&warn?riverWarning(game,flashPoint):undefined
    defenseCache.vault=hasYu?vaultWarning(game):undefined
    defenseCache.dash=active&&warn&&hasDash?dashDanger(game,player,undefined,flashPoint):undefined
    defenseCache.piercing=active&&warn?piercingDanger(game,player,undefined,flashPoint):undefined
    defenseCache.meteor=active&&warn&&hasFan?meteorWarning(game,player):undefined
    defenseCache.fan=active&&warn&&hasFan?fanDanger(game,player):undefined
    defenseCache.barrage=active&&warn&&fire?barrageDanger(game,player):undefined
    defenseCache.vortex=active&&warn&&fire?cinderDanger(game,player):undefined
    defenseCache.beam=active&&warn&&fire?beamWarning(game):undefined
    defenseCache.arrival=active?channelForecast(game):undefined
    defenseCache.ground=active&&warn?groundWarning(game,flashPoint):undefined
    defenseCache.field=active&&warn?fieldWarning(game,flashPoint):undefined
    defenseCache.spin=active&&warn&&(hasSpin||game.heroes.some(u=>u.capeAt!=null||u.team!==player.team&&u.stormUntil>t))?spinDanger(game,player):undefined
    defenseCache.shot=active&&warn?shotWarning(game):undefined
    return defenseCache
  }
  function drawDefenses(t,reflection,threats,flight,timed,flashPoint,landingPlan,aimingFlash,spinAim,markers){
    const {pit,tower}=threats
    const incoming=flight?.label
    const pose=incomingPose(player,incoming,t,reduced.matches)
    const [px,py]=hudPoint(player)
    const labels=[],exits=[]
    // Keep the predicted contact point clear of health bars, timers
    // and the Nimbus caption. WebGL tilts the ground below the HUD.
    function route(point,clear=false){
      const radius=drawStride(ctx,screen,s,player,point,clear)
      if(!radius)return
      const [x,y]=hudPoint(point),r=radius+3
      markers.push({left:x-r,right:x+r,top:y-r,bottom:y+r,strideTip:true})
    }
    let start=py+2*s*aspect
    // A downward Flash crosses the normal warning row. Leave room
    // for its arrow, destination ring and first landing caption.
    if(flashPoint){
      const [,y]=hudPoint(flashPoint)
      const edge=y+(landingPlan?1.4*s+17:s*aspect+3)
      if(y>py&&edge<h-28)start=Math.max(start,edge)
    }
    let top=start,exitMarker,spinHint,blocks,startWarnings
    function drawLabel(label,urgent,occupied,later){
      const ctx=hud
      if(px<0||px>w||py<0||py>h)return
      const size=Math.min(16,Math.max(12,s*.65))
      ctx.save()
      ctx.font='bold '+size+'px HoK';ctx.textAlign='center'
      const icon=urgent?size+6:0
      const volley=urgent?flight:later
      const timer=volley?.at!=null?(volley.dodged?'':'~')+impactCountdown(volley.at,t):''
      const impact=volley?.impact
      const chip=impact?ctx.measureText(impact.label).width+14:0
      const extra=timer?ctx.measureText(timer).width+6+chip:0
      const margin=(ctx.measureText(label).width+icon+extra)/2+8
      const right=w>h&&py>h*.36?w-Math.min(176,w*.24):w
      const home=Math.max(margin,Math.min(right-margin,px))
      const height=size+(volley?8:6),baseline=size+3
      const first=Math.min(h-8,top+size)
      const centerY=first-baseline+height/2
      const find=(taken,above)=>markerPosition(home,centerY,margin,right,h,taken,{above,height,safe:safeField})
      // Keep the whole warning together, including the shot icon and
      // damage badge. Look above the crowded row if there's no room below.
      let box=find(blocks,false)??find(blocks,true)
      if(!box){
        // When the field fills, protect controls, the dodge arrow
        // and earlier warnings before other battlefield overlays.
        const essential=barControls.concat(markers,occupied.slice(startWarnings))
        box=find(essential,false)??find(essential,true)
      }
      if(!box&&top===start){
        // Never lose the first alert, even on a very narrow screen.
        box={left:home-margin,right:home+margin,top:first-baseline,bottom:first-baseline+height}
      }
      if(box){
        const x=box.left+margin,rightEdge=box.right,bottom=box.top+baseline
        top=Math.max(top+size+4,box.bottom+2)
        blocks.push(box)
        occupied.push(box)
        if(urgent){
          const side=icon*pose.scale,pad=(icon-side)/2
          bar(ctx,'Battle_Hatred',x-margin+7+pad+pose.dx,bottom-size-1+pad+pose.dy,side,side)
        }
        ctx.lineWidth=3;ctx.strokeStyle='#230b10';ctx.fillStyle=volley?.dodged?'#7cedef':urgent||label===spinHint?'#ffdf82':'#ffb399'
        const center=x+(icon-extra)/2
        ctx.strokeText(label,center,bottom)
        ctx.fillText(label,center,bottom)
        if(extra){
          ctx.fillStyle='#fff'
          ctx.textAlign='right'
          ctx.strokeText(timer,rightEdge-8-chip,bottom)
          ctx.fillText(timer,rightEdge-8-chip,bottom)
        }
        if(impact){
          const left=rightEdge-chip-3
          ctx.beginPath()
          ctx.roundRect(left,bottom-size-1,chip-5,size+4,4)
          ctx.fillStyle=impact.lethal?'#a51e31':impact.loss?'#46191bf2':'#0d3442f2'
          ctx.fill()
          ctx.strokeStyle=impact.lethal?'#ffc2ad':impact.loss?'#ff926a':'#7cedef'
          ctx.lineWidth=1
          ctx.stroke()
          ctx.textAlign='center'
          ctx.fillStyle='#fff'
          ctx.fillText(impact.label,left+(chip-5)/2,bottom)
        }
      }
      ctx.restore()
    }
    if(threats.vault)labels.push(threats.vault.name+' · '+impactCountdown(threats.vault.at,t))
    if(threats.dash){
      const {hits,landing,clearing,entering}=threats.dash
      if(clearing){
        drawDashWarning(ctx,screen,s,aspect,clearing)
        labels.push(clearing.path.name+' · Moving clear · '+impactCountdown(clearing.at,t))
      }
      if(landing&&!hits.some(hit=>hit.path===landing.path))drawDashWarning(ctx,screen,s,aspect,landing)
      for(const hit of hits){
        const {path,frame,at}=hit
        if(path.spear){
          if(hits.find(other=>other.path.source===path.source)!==hit)continue
          drawDashWarning(ctx,screen,s,aspect,hit)
          const count=hits.filter(other=>other.path.source===path.source&&other.path.name===path.name).length
          const exit=threats.dash.exit
          const status=entering&&hit===hits[0]?' · Entering':
            path.burn&&exit?.partial?' → '+exit.left:''
          labels.push((flashPoint?'Here · ':'')+path.name+(count>1?' ×'+count:'')+status+' · '+impactCountdown(at,t))
          continue
        }
        if(path.shadow&&!path.locked&&hits.some(h=>h.path.source===path.split))continue
        drawDashWarning(ctx,screen,s,aspect,hit)
        const pair=path.split&&!path.shadow&&hits.some(h=>h.path.shadow&&!h.path.locked&&h.path.split===path.split)
        const name=path.locked?'Split locked':path.shadow?'Leave Split':pair?'Split ×2':path.name
        const here=flashPoint&&(path.source.kind==='tempest'||path.source.kind==='advance')?'Here · ':''
        const status=entering&&hit===hits[0]?' · Entering':''
        labels.push(here+name+status+' · '+impactCountdown(frame.chooseAt??at,t))
      }
      exits.push(threats.dash.exit)
    }
    const piercing=threats.piercing
    if(piercing){
      const {hits,landing}=piercing
      const showLanding=landing&&!hits.some(hit=>hit.f.p===landing.f.p)
      const shown=showLanding?[...hits,landing]:hits
      for(const hit of shown){
        const {f,at}=hit,{p,v,front,back,width}=f
        if(f.arrow&&shown.find(r=>r.f.kind===f.kind)!==hit)continue
        if(f.kind==='strafe'&&shown.find(r=>r.f.p.lane===p.lane)!==hit)continue
        const timer=(hit.entering?' · Entering':'')+' · '+impactCountdown(hit.choice?.at??at,t)
        if(f.arrow){
          const name=drawVolley(ctx,screen,s,aspect,shown,landing,f.kind)
          if(hit.route&&!aimingFlash)route(hit.route)
          if(hit!==landing)labels.push(name+timer)
          continue
        }
        let origin=f.origin??p,tip=front
        let end=f.end
        if(f.kind==='strafe'){
          // Collapse the remaining rounds into one lane and one timer.
          // The leading edge continues along it after a cancellation.
          const rounds=shown.filter(r=>r.f.p.lane===p.lane)
          let tail=f,lead=p.distance
          for(const round of rounds){
            if(round.f.end>tail.end)tail=round.f
            lead=Math.max(lead,round.f.p.distance)
          }
          origin=tail.origin
          end=tail.end
          tip+=lead-tail.p.distance
          if(hit!==landing){
            const count=rounds.length-Number(rounds.includes(landing))
            labels.push((count>1?'Strafe ×'+count:'Strafe')+timer)
          }
        }
        const brand=f.kind==='brand'
        if(f.kind==='note'||brand){
          const choice=hit.choice??(landing?.f.p===p?landing.choice:null)
          ctx.save()
          ctx.setLineDash([6,4])
          if(choice){
            const radius=hit.route&&hit.choice?choice.range??choice.radius:choice.radius
            ring(...screen(choice.from),radius*s,'#ffb076',2)
          }
          if(f.homing){
            const target=hit.locked&&landing?.f.p===p?flashPoint:p.target
            ctx.beginPath()
            ctx.moveTo(...screen(p))
            ctx.lineTo(...screen(target))
            ctx.strokeStyle='#ff8876'
            ctx.lineWidth=2
            ctx.stroke()
          }
          ctx.restore()
          if(hit!==landing){
            const name=brand?(hit.choice?'Brand bounce':hit.locked?'Brand locked':f.name):
              hit.choice?'Bounce risk':hit.locked?(p.visits.has(player)?'Repeat locked':'Earworm locked'):f.name
            labels.push(name+timer)
          }
          if(f.homing){
            if(hit.route&&!aimingFlash)route(hit.route)
            continue
          }
        }
        // Flash can change who intercepts either clock. A direct
        // Time Bomb sticks to the player instead of hitting the relay.
        if(f.lapse||f.instant&&(flashPoint?landing?.f.p!==p||landing.splash:hit.splash)){
          const projected=flashPoint?(landing?.f.p===p?landing:null):hit
          const center=projected?.center??f.center
          if(projected&&!projected.splash)end=Math.max(0,(center.x-origin.x)*v.x+(center.y-origin.y)*v.y)
          ctx.save()
          ctx.setLineDash([6,4])
          ring(...screen(center),f.radius*s,'#ff8876',2)
          ctx.restore()
        }
        ctx.save()
        ctx.translate(...screen(origin))
        ctx.scale(s,s*aspect)
        ctx.rotate(Math.atan2(v.y,v.x))
        // The APK strip flares at the tip. Outline the actual box so
        // the side edges and the last safe step are unambiguous.
        ctx.fillStyle='#ff4a4122'
        ctx.fillRect(-back,-width,end+back,2*width)
        ctx.strokeStyle='#ff8876'
        ctx.lineWidth=1.5/s
        ctx.strokeRect(-back,-width,end+back,2*width)
        ctx.globalAlpha=.65
        radar.stripGuide(-back,0,1,0,end+back,width*.7,true,ctx,1)
        ctx.globalAlpha=1
        ctx.fillStyle='#ffcdb5'
        ctx.fillRect(Math.min(tip,end)-1/s,-width,2/s,2*width)
        ctx.restore()
        if(hit.route&&!aimingFlash)route(hit.route)
        if(hit!==landing&&!brand&&f.kind!=='note'&&f.kind!=='strafe'){
          const name=hit.splash?(f.instant?'Bomb blast':'Lapse splash'):f.name
          labels.push(name+timer)
        }
      }
      exits.push(piercing.exit)
    }
    if(hasFan){
      const strike=threats.meteor
      if(strike)labels.push('Meteor '+strike.source.ordinal+'/'+stormLimit+' · '+impactCountdown(strike.at,t))
      const danger=threats.fan
      if(danger){
        const {hits,exit}=danger
        drawFanGuide(hits.map(hit=>hit.leg),true)
        if(hits[0].point&&!aimingFlash)route(hits[0].point)
        exits.push(exit)
        const name=hits.length>1?'Fan ×2':hits[0].leg.back?'Fan return':'Fan out'
        labels.push(name+(danger.entering?' · Entering':'')+' · '+impactCountdown(hits[0].at,game.time))
      }
    }
    if(fire){
      if(!game.replay&&game.winner==null&&pulsesLeft(player,game.time))drawBeamGuide(player,false)
      const barrage=threats.barrage
      if(barrage){
        const {hits,count,first,exit}=barrage
        for(const {p,reach} of hits){
          ctx.save()
          ctx.translate(...screen(p))
          ctx.scale(1,aspect)
          ctx.beginPath()
          ctx.moveTo(0,0)
          ctx.lineTo(p.v.x*reach*s,p.v.y*reach*s)
          ctx.strokeStyle='#451517b3'
          ctx.lineWidth=3
          ctx.stroke()
          ctx.strokeStyle='#ff8b76'
          ctx.lineWidth=1.4
          ctx.stroke()
          radar.stripGuide(0,0,p.v.x,p.v.y,reach,.27,true,ctx,s)
          ctx.restore()
        }
        exits.push(exit)
        labels.push('Fireball'+(count>1?'s ×'+count:'')+' · '+impactCountdown(first,game.time))
      }
      const vortex=threats.vortex
      if(vortex){
        const {shot,zone,frames,exit,first,stun,count}=vortex
        if(shot){
          ctx.save()
          ctx.translate(...screen(shot))
          ctx.scale(1,aspect)
          radar.stripGuide(0,0,shot.v.x,shot.v.y,zone.reach,shot.width,true,ctx,s)
          ctx.restore()
        }
        drawVortex(frames,true)
        exits.push(exit)
        labels.push(stun?'Cinders stun · '+impactCountdown(first.at,game.time):'Vortex · '+cinderCount(count))
      }
      const danger=threats.beam
      if(danger){
        drawBeamGuide(danger.caster,true)
        exits.push(danger.exit)
        labels.push(danger.label)
      }
    }
    if(pit?.inside||pit?.entering){
      if(pit.route&&!aimingFlash)route(pit.route)
      exits.push(pit.exit)
      const prefix=pit.name+(pit.count>1?' ×'+pit.count:'')
      labels.push(prefix+(pit.entering?' · Entering':'')+' · '+impactCountdown(pit.at,t))
    }
    const arrival=threats.arrival
    if(arrival&&!arrival.lostAt){
      const danger=arrivalRisk(arrival)
      if(danger)labels.push(arrival.closes?danger:'Arrival · '+danger)
    }
    function drawImpactRing(zone,at){
      const [x,y]=screen(zone.follow||zone),r=zone.radius*s
      ctx.save()
      if(zone.sector){
        const {dir}=zone.swing,angle=Math.atan2(dir.y,dir.x)
        const half=Math.acos(zone.sector.cos),left=Math.min(1,Math.max(0,(at-t)/(at-zone.start)))
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.ellipse(x,y,r,r*aspect,0,angle-half,angle+half)
        ctx.closePath()
        ctx.fillStyle='#e942331f'
        ctx.fill()
        ctx.strokeStyle='#44101abc'
        ctx.lineWidth=4
        ctx.stroke()
        ctx.strokeStyle='#ff785e'
        ctx.lineWidth=1.5
        ctx.stroke()
        // Drain both ends toward the locked heading as contact approaches.
        ctx.beginPath()
        ctx.ellipse(x,y,r,r*aspect,0,angle-half*left,angle+half*left)
        ctx.strokeStyle='#fff2bd'
        ctx.lineWidth=2.5
        ctx.stroke()
        ctx.restore()
        return
      }
      if(!zone.follow||zone.kind==='dread'||zone.kind==='halberdSweep'){
        ring(x,y,r,'#44101abc',4)
        ring(x,y,r,'#ff785e',1.5)
      }
      // The bright arc runs out on the impact tick. Keep the bonus
      // damage boundary separate from the countdown.
      ctx.beginPath()
      ctx.ellipse(x,y,r,r*aspect,0,-Math.PI/2,2*Math.PI*(at-t)/(at-zone.start)-Math.PI/2)
      ctx.strokeStyle='#fff2bd'
      ctx.lineWidth=2.5
      ctx.stroke()
      if(zone.drift){
        ctx.setLineDash([4,4])
        ring(x,y,(zone.radius+zone.drift)*s,'#ffd384',1.5)
      }
      if(zone.inner){
        ctx.setLineDash([5,4])
        ring(x,y,zone.inner*s,'#ffba62',2)
        if(zone.middle)ring(x,y,zone.middle*s,'#ffd389',1.5)
      }
      ctx.restore()
    }
    const ground=threats.ground
    if(ground){
      const {zone,at,name,exit}=ground
      drawImpactRing(zone,at)
      exits.push(exit)
      const hint=exit?.partial?' · Leave center':''
      if(ground.route)route(ground.route,!insideBlast(zone,ground.route))
      const title=aimingFlash&&flashTooLate(player,ground)?name+' · Flash locked':
        guidedBlast(zone)||zone.kind==='dread'?blastLabel(player,ground,flashPoint):zone.tremor?tremorLabel(player,ground,flashPoint):zone.magma?(flashPoint?'Here · ':'')+'Magma '+magmaLabel(magmaScale(dist(player,zone)))+
        (exit?.scale?' → '+magmaLabel(exit.scale):''):name+hint
      if(!ground.landingOnly)labels.push(title+' · '+impactCountdown(at,game.time))
    }
    const warning=threats.field
    if(warning){
      exits.push(warning.exit)
      for(const hit of warning.pulses){
        const cudgel=hit.zone.kind==='cudgel'
        if(cudgel&&!hit.leaving)drawImpactRing(hit.zone,hit.at)
        else ring(...screen(hit.zone),hit.zone.radius*s,hit.leaving?'#9ffff7':'#ff856d',2)
        if(hit.route&&!flashPoint)route(hit.route,hit.leaving)
        labels.push((cudgel&&flashPoint?'Here · ':'')+pulseCaption(hit,t))
      }
      for(const f of warning.fields){
        if(fixedField(f)||f.kind==='cudgel')continue
        if(f.kind==='seal'){
          if(warning.pulses.some(hit=>hit.zone===f))continue
          const [x,y]=screen(f)
          ctx.save()
          ring(x,y,f.radius*s,'#ff856d',2)
          ctx.restore()
          labels.push('Seal · '+pulseLabel(remainingPulses(player,f))+' · '+impactCountdown(fieldContact(player,f),t))
        }else{
          const next=fieldContact(player,f)
          labels.push(fieldName(f)+' · '+pulseLabel(remainingPulses(player,f,next))+' · '+impactCountdown(next,t))
        }
      }
    }
    if(!game.replay&&game.winner==null){
      const danger=threats.spin
      if(danger){
        const {first,edge,count,exit}=danger
        if(first.storm){
          const name=(flashPoint?'Here · ':'')+'Storm'+(count>1?' ×'+count:'')
          labels.push(name+(danger.entering?' · Entering':'')+' · '+impactCountdown(first.at,t)+' · '+danger.impact)
          for(const hit of danger.strikes)ring(...screen(hit.center),hit.radius*s,'#ff735e',2)
        }else if(first.warrior||first.whirl||first.cape){
          const title=first.cape?'Conflagration':first.whirl?(first.marked&&player.immune>first.at?'Whirl mark':'Whirl')+(count>1?' ×'+count:''):
            first.blast?'Armor blast':'Armor burn'
          labels.push((flashPoint?'Here · ':'')+title+(danger.entering?' · Entering':'')+' · '+impactCountdown(first.at,t))
          if(!first.cape||dist(first.center,first.u)>.01)ring(...screen(first.center),first.radius*s,'#ff735e',2)
        }else{
          const title=first.hammer?(edge?'Hammer edge':'Hammer'):'Mech spin'
          labels.push(title+(danger.entering&&!danger.blocked?' · Entering · '+impactCountdown(first.at,t):' · '+pulseLabel(count)))
          if(danger.blocked)labels.push('After Shroud · '+impactCountdown(first.at,t))
        }
        exits.push(exit)
        if(first.hammer&&first.center!==first.u){
          ring(...screen(first.center),first.radius*s,'#ff735e',2)
          ring(...screen(first.center),hurricaneHammer.inner*s,'#ffb496ad',1)
        }
      }
      if(spinAim&&dist(spinAim.plan.center,player)>1e-8){
        const point=screen(spinAim.plan.center)
        const wuyan=spinAim.plan.spec===hurricaneHammer
        ring(...point,(wuyan?hurricaneHammer.reach:spinRadius)*s,'#a2ffed',2)
        if(wuyan)ring(...point,hurricaneHammer.inner*s,'#ffdc86',1.5)
      }
      if(player.hurricane||player.mechSpin?.count<spinTicks){
        const left=player.hurricane?spinPulses-player.hurricane.count:spinTicks-player.mechSpin.count
        spinHint=spinAim?.pulses??pulseLabel(left)
        labels.push(spinHint)
      }
    }
    if(reflection)labels.push(reflection)
    const shot=threats.shot
    if(shot)labels.push(drawShotWarning(shot,route))
    const spring=springSites[1-player.team]
    if(player.hp&&Math.hypot(player.x-spring.x,player.y-spring.y)<=spring.range+5){
      const [x,y]=screen(spring)
      ring(x,y,spring.range*s,rangeColors.locked,2)
      if(!incoming)labels.push('Enemy fountain')
    }
    if(tower?.d){
      if(tower.route&&!aimingFlash)route(tower.route)
      exits.push(tower.exit)
      const name=tower.d.kind==='tower'?'Tower':'Crystal'
      const time=impactCountdown(tower.at,t)
      // The firing cooldown can outlast Disrupt. Its remaining
      // duration belongs on the structure, not on the player.
      if(tower.stormAt)labels.push('Storm · '+name+' fires in '+time)
      else if(tower.switching)labels.push(name+' fires at you in '+time)
      else if(!tower.locked||tower.d.stun>t)labels.push((tower.cover?'Last minion · ':'')+name+' fires in '+time)
    }
    for(const d of game.defenses){
      const light=defenseLight(d,t,!!fx.towers)
      const powered=quality!=='eco'&&d.hp&&!(d.stun>t)&&models.get(d)?.visible
      if((light&&!reduced.matches||powered)&&sight.sees(d)){
        const glow=d.team===player.team?blueCharge:redCharge
        if(glow.naturalWidth){
          const core=defenseCore(d)
          const [x,y]=screen(core,core.height)
          const pulse=reduced.matches?0:Math.sin(t*2.8+d.x)
          const flash=reduced.matches?0:light
          const size=s*((d.kind==='base'?5:2.8)+2.3*flash)
          ctx.save()
          ctx.globalCompositeOperation='lighter'
          ctx.globalAlpha=Math.max(flash,powered ? .34+.06*pulse : 0)
          ctx.drawImage(glow,x-size/2,y-size/2,size,size)
          ctx.restore()
        }
      }
      const state=defenseWarning(d,player,t)
      if(!state)continue
      const [x,y]=screen(d)
      const locked=state==='locked'
      // Show the next lock without moving the beam off its current target.
      const exposed=tower?.d===d&&(tower.cover||tower.switching||tower.stormAt)&&state==='distracted'
      const color=exposed?rangeColors.exposed:rangeColors[state]
      ctx.save()
      ctx.globalAlpha*=rangeOpacity(d,player)
      if(exposed)ctx.setLineDash([10,5])
      ring(x,y,d.range*s,color,locked?3:exposed?2:1.5)
      ctx.restore()
      if(!locked&&state!=='distracted')continue
      const [px,py]=screen(d.focus)
      ctx.save()
      const core=defenseCore(d)
      ctx.beginPath();ctx.moveTo(...screen(core,core.height));ctx.lineTo(px,py)
      ctx.strokeStyle=locked?'#ff4e42bb':exposed?color:'#70eea788'
      ctx.lineWidth=locked?2:1.5
      ctx.stroke()
      if(!locked){
        ring(px,py,s*(d.focus.hero?1.9:1.1),color,2)
        ctx.restore()
        continue
      }
      if(timed&&player.halberd&&nextDefenseFire(d,t)>=takeoffTick(player,t)){
        if(!flight?.dodged&&!flight?.takeoff)labels.push('Takeoff breaks '+(d.kind==='base'?'crystal':'tower')+' lock')
      }else if(timed&&tower?.d!==d&&leavingDefenseRange(game,d)){
        labels.push(d.kind==='base'?'Leaving crystal range':'Leaving tower range')
      }else{
        const label=(d.kind==='base'?'Crystal':'Tower')+' · '+nextShotLabel(tower?.d===d&&tower.reset?{chain:0}:d)
        labels.push(tower?.d===d&&tower.locked?label+' · '+impactCountdown(tower.at,t):label)
      }
      ctx.restore()
    }
    return (occupied,risk,bars)=>{
      // Wait for this frame's projected bodies and health bars. Try
      // each threat in priority order until its direction fits.
      startWarnings=occupied.length
      if(exits.length||labels.length||risk||incoming){
        blocks=occupied.concat(barControls)
        const bodyStart=blocks.length
        for(const b of bars)if(b.body)blocks.push(b.body)
        for(const exit of exits){
          exitMarker=drawExitMarker(px,py,exit,blocks)
          if(exitMarker){occupied.push(exitMarker);break}
        }
        // The spine bounds stop above the feet. Extend only the
        // text exclusion area, keeping the dodge cue close to the hero.
        for(let i=bodyStart;i<blocks.length;i++){
          const b=blocks[i]
          blocks[i]={left:b.left,right:b.right,top:b.top,bottom:b.bottom+s*.8}
        }
        if(exitMarker)blocks.push(exitMarker)
      }
      if(timed&&(incoming||tower?.d||pit?.inside||pit?.entering)&&(px<0||px>w||py<0||py>h)){
        const box=drawRemoteFire(hud,px,py,safeField,barControls,occupied,flight,tower,t,pit)
        if(box)occupied.push(box)
      }
      if(incoming)drawLabel(incoming,!flight.dodged,occupied,flight)
      if(flight?.takeoff)drawLabel(flight.takeoff.label,false,occupied,flight.takeoff)
      if(flight?.critical)drawLabel('Then '+flight.critical.name,false,occupied,flight.critical)
      for(const label of labels)drawLabel(label,false,occupied)
      if(risk){
        const sources=Object.values(risk)
        const action=game.input.bufferedAttack?'Queued hit risks ':
          player.hero.id===174?'Risk of ':sources.length>1?'Marked attacks draw ':
          risk.basic?'Attack draws ':risk.minion?'Last hit draws ':'Splash draws '
        const source=sources.every(name=>name===sources[0])?sources[0]+' ':''
        drawLabel(action+source+'fire',false,occupied)
      }
      return !!(incoming||exitMarker||labels.length||risk)
    }
  }
  function petal(x,y,k,size,angle){
    if(!petals.naturalWidth)return
    ctx.save()
    ctx.translate(x,y);ctx.rotate(angle)
    ctx.drawImage(petals,(k%4)*32,(k>>2)*32,32,32,-size/2,-size/2,size,size)
    ctx.restore()
  }
  function drawShaft(p,dx,dy,scale,triple=false,height=1.4,rise=rangedRise(p)){
    const frame=6+Math.floor(game.time*24)%5
    ctx.save()
    ctx.translate(...screen(p,height))
    ctx.rotate(Math.atan2(dy*aspect-rise*tilt,dx))
    ctx.globalCompositeOperation='lighter'
    const spread=triple?Math.min(.53*scale,Math.hypot(dx,dy)*.24*s,p.travel*.42*s):0
    for(let i=triple?-1:0;i<=(triple?1:0);i++){
      ctx.drawImage(arrow,64*(frame%4),64*Math.floor(frame/4),64,64,
        -scale*1.45,i*spread-.45*scale,scale*2,scale*.9)
    }
    ctx.restore()
  }
  function healingZone(u,t){
    const [x,y]=screen(u)
    const ally=u.team===player.team
    const edge=ally?'#7effce':'#ff887b'
    ctx.save()
    function zone(end,radius,interval){
      if(!(end>t))return
      const r=radius*s
      ctx.globalAlpha=.7
      ring(x,y,r,edge,1.6)
      if(!fx.song&&pulse.naturalWidth){
        const phase=((end-t)/interval)%1
        const d=r*(1-.32*phase)*128/90
        ctx.globalAlpha=.55+.35*phase
        ctx.drawImage(pulse,x-d,y-d*aspect,2*d,2*d*aspect)
      }
    }
    zone(u.songEnd,hymnRadius,hymnInterval)
    zone(u.tuneEnd,tuneRadius,tuneInterval)
    const target=u.recipient
    if(u.tuneEnd>t&&target?.wardEnd>t&&!hidden.has(target)){
      const [tx,ty]=screen(target)
      ring(tx,ty,2.2*s,ally?'#ffe09c':edge,3)
      if(!fx.song&&target!==u&&note.naturalWidth){
        const progress=Math.min(1,(t-u.tunePulse)/tuneInterval)
        const x1=x+(tx-x)*progress,y1=y+(ty-y)*progress-s*1.3
        ctx.drawImage(note,x1-s,y1-s,2*s,2*s)
      }
    }
    ctx.restore()
  }
  function timeZone(occupied,center,radius,color,until,duration,showTimer=true,clocks){
    const point=screen(center),[x,y]=point
    const remaining=Math.max(0,until-game.time)
    const size=Math.max(18,Math.min(32,s*1.7))
    ctx.save()
    ctx.globalAlpha=.38
    drawAim(ctx,point,s,aspect,{kind:'self',reach:radius},null,center)
    ctx.globalAlpha=.85
    ring(x,y,s*radius,color,2)
    if(!fx.time)ring(x,y,s*radius*remaining/duration,color,3)
    ctx.restore()
    if(!showTimer)return
    if(clocks)clocks.push({center,radius,until,size})
    else drawTimeCaption(occupied,center,radius,until,size)
  }
  function drawTimeCaption(occupied,center,radius,until,size,heroes){
    // Project the near rim, then draw the timer upright on the HUD.
    // The ground layer tilts and stretches text on perspective cameras.
    const p=displayPoint(center)
    const [mid,top]=hudPoint(center)
    if(mid<0||mid>w||top<0||top>h)return
    const [,edge]=projection.project(p.x-cx,p.y+radius-cy)
    const advice=center.bomb&&bombAdvice(game,center)
    const label=impactCountdown(until,game.time)
    hud.save()
    hud.font='bold '+Math.max(12,Math.min(15,size*.55))+'px HoK'
    hud.textBaseline='middle'
    hud.textAlign='left'
    const gap=6,icon=advice?0:size+3
    const lead=advice?hud.measureText(advice).width+gap:icon
    const width=lead+hud.measureText(label).width
    let left=Math.round(Math.max(10,Math.min(w-width-10,mid-width/2)))
    const yLabel=Math.round(Math.min(h-size/2-5,edge+size/2+2))
    // Reserve the hourglass as well as its text before laying out
    // Smite and other markers on the near rim of a small screen.
    const pad=advice?7:2,half=advice?11:Math.ceil(size/2)
    const box={left:left-pad,right:left+width+pad,top:yLabel-half,bottom:yLabel+half}
    if(heroes){
      const dx=bombClockShift(box,heroes,occupied,barControls,w,2*s*radius)
      left+=dx
      box.left+=dx
      box.right+=dx
    }
    occupied.push(box)
    if(advice){
      hud.fillStyle='#701328ed'
      hud.beginPath()
      if(hud.roundRect)hud.roundRect(left-7,yLabel-11,width+14,22,6)
      else hud.rect(left-7,yLabel-11,width+14,22)
      hud.fill()
      hud.fillStyle='#fff3be'
      hud.fillText(advice,left,yLabel)
    }else{
      if(hourglass.naturalWidth)hud.drawImage(hourglass,left,yLabel-size/2,size,size)
      hud.strokeStyle='#081327'
      hud.lineWidth=3
      hud.strokeText(label,left+lead,yLabel)
    }
    hud.fillStyle='white'
    hud.fillText(label,left+lead,yLabel)
    hud.restore()
  }
  function elevation(u,t){
    if(u.nimbus)return 2*Math.max(0,Math.min(1,(frames.flight.time-u.nimbus.start)/u.nimbus.launch))
    if(u.leap)return 2*Math.sin(Math.PI*(t-u.leap.start)/vaultDuration)
    if(u.launchedUntil>t)return 2.2*Math.sin(Math.PI*launchPhase(u,t))
    return 0
  }
  const groundDelta=(x,y)=>({x:x/s,y:y/(s*aspect)})
  const cameraCenter=()=>({x:cx,y:cy})
  function positionCamera(dt,mouse,assist,remainder){
    travelTime=frames.prepare(remainder,smoothWalk())
    const viewport={width:projection.width,height:projection.height,portrait:w<h}
    // Match the left extent of Battle_bgHp, including its minimum scale.
    // Measure the slot, so buying an item never moves the aim origin.
    if(!viewport.portrait&&shopRight)
      viewport.leftClearance=(shopRight+149*Math.max(.32,barWidth()/186)+6)/s
    const pointer=assist&&mouse&&projection.offset(...mouse)
    const focus=assist&&!mouse&&leapPlan(game)?.center
    const center=rig.frame(player,game.input,viewport,dt,assist,pointer,displayPoint,focus)
    cx=center.x;cy=center.y
    game.audioView={x:cx,y:cy,halfWidth:viewport.width/2}
  }
  function poseActors(t,visible){
    for(const [u,m] of arrivals){
      m.visible=u.hp>0&&!hidden.has(u)&&visible(u)
      if(!m.visible)continue
      const p=displayPoint(u),action=u.moving?'Run':'Idle'
      m.position.set(p.x,fieldLift+(u.halberd?leapMarkerHeight(t-u.halberd.start):elevation(u,t)),p.y)
      m.rotation.y=u.moving&&u.runYaw!=null?u.runYaw:Math.atan2(u.face.x,u.face.y)
      if(m.last!==action){m.last=action;m.since=t}
      const elapsed=groundRun(u,action)?runSeconds(u,p.runDistance):t-(u.replayStrideAt??m.since)
      animate(m,m.clips[action],elapsed)
    }
    for(const [u,m] of models){
      if(m.blades){
        const b=u.blade,show=b?.x!=null&&visible(b)&&sight.sees(b)
        m.blades[0].updateFlight(b,t,show&&!b.armored)
        m.blades[1].updateFlight(b,t,show&&b.armored)
      }
      m.releaseFan?.(u.fan?.x!=null)
      if(u.hero?.id===153||u.traceUntil>t||m.wasTracing||m.fadingDefeat&&!u.defeat)fadeBody(m,u.traceUntil>t||u.hiddenUntil>t?.36:u.fade>t?.36+.64*(u.fade-t)/shadowFade:1)
      m.wasTracing=u.traceUntil>t
      if(m.double){
        const d=u.double,clone=m.double
        clone.visible=visibleDouble(game,u,player.team)&&visible(d)
        if(clone.visible){
          clone.position.set(d.x,.08,d.y)
          clone.rotation.y=Math.atan2(d.v.x,d.v.y)
          const clip=d.execute?m.clips.DoubleExecute:m.clips.DoubleStrike
          const age=frames.flight.time-d.start
          const elapsed=d.execute?age*(clip.rows.length-1)/clip.rate/doubleDuration:age*doubleRate
          animate(clone,clip,elapsed,false,true)
          if(clone.doubleMaterial)shadeDouble(clone,age,d.execute)
        }
      }
      if(u.boss&&!u.hp)m.visible=false
      if(u.kind!=='minion'||u.hp&&visible(u))continue
      releaseSurface(m)
      updateHurt(m,u,t,true)
      // Only retain an already visible body. The simulation removes the
      // defeated unit immediately, independently of the renderer pool.
      if(!u.hp&&m.visible&&defeatVisible(game,u.defeat)&&visible(u)){
        const age=t-u.defeat.at,clip=m.clips.Dead
        if(clip&&age<=(clip.rows.length-1)/clip.rate){
          m.last='Dead'
          m.position.set(u.x,.08,u.y)
          animate(m,clip,age,false,true)
          m.arrow?.()
          continue
        }
      }
      m.visible=false;models.delete(u)
      pools[u.skin].free.push(m)
    }
    for(const u of game.units){
      let m=models.get(u)
      // A kill late in a tick can leave a minion in units for one more frame.
      if(u.kind==='minion'&&!u.hp)continue
      if((flat||u.skin||u.buff)&&!m&&!pools[u.skin]&&!props[u.kind+u.team]){
        // The health-based visibility set excludes untargetable arrivals.
        // Stream at the spawn point, even after a kill away from camp.
        if((u.boss||u.campArrival||u.sideObjective)&&!u.hp){
          const site=u.campArrival?(campEntering(u,t)?u.spawn:null):
            u.sideObjective?(t>=u.deadUntil-3&&t<u.deadUntil?u.spawn:null):
            riverEntrance(u,t)?arrivingSite(u):
            u.departedAt!=null&&!reduced.matches&&t-u.departedAt<=61/30?u:null
          if(site&&visible(site)&&sight.sees(site))requestActor(u)
        }else if(visible(u)&&(!hidden.has(u)||u.kind==='tower'))requestActor(u)
        continue
      }
      if(u.buff){
        const sprite=u===game.sprite
        const born=(!sprite||!reduced.matches)&&arriving(u,t,m.clips)
        const leaving=!reduced.matches&&departing(u,t,m.clips)
        const dive=u.hp&&u.action==='Burrow'&&!reduced.matches?burrowPose(u,t):null
        const site=born&&u.boss?arrivingSite(u):dive
        const point=site||(born?u.spawn:u)
        m.visible=visible(point)&&(born||leaving?sight.sees(point):
          u.hp?!hidden.has(u):defeatVisible(game,u.defeat))
        if(!m.visible)continue
        updateHurt(m,u,t,reduced.matches)
        if(m.darkParts)for(const part of m.darkParts)part.visible=!!u.dark||born&&!u.training&&u.deadUntil===shadowSpawn
        const pose=reduced.matches&&u.hp&&u.action==='Burrow'?['Idle',t,false]:monsterPose(u,t,m.clips,born)
        if(!pose){m.visible=false;continue}
        const [name,age,once]=pose
        // Rise_idle carries a -0.29829 vertical offset on a double-size rig.
        m.position.set(point.x,sprite&&name!=='Dead' ? .08+2*.29829 : .08,point.y)
        if(u.hp)m.position.y+=elevation(u,t)+(dive?.height??0)
        if(m.defeatEffect)updateDefeat(m,name==='Dead'?age:null,reduced.matches)
        if(holdSurface(m,u,t,surfaces))continue
        const facing=site?.face||born&&u.homeFace||u.face
        m.rotation.y=Math.atan2(facing.x,facing.y)
        m.last=name
        if(m.scrollSmoke)m.scrollSmoke(reduced.matches?0:t*.1)
        animate(m,m.clips[name],age,false,once)
        hitReaction(m,u,t,reduced.matches)
        continue
      }
      const defeat=!u.hp&&u.defeat
      if(u.hero&&m&&(!m.visible||u.moonUntil>t||u.frozen>t||u.petrifiedUntil>t))m.stride=null
      if(hidden.has(u)&&!defeatVisible(game,defeat)&&u.kind!=='tower'){if(m)m.visible=false;continue}
      if(!m){
        if(!visible(u))continue
        m=u.skin?pools[u.skin].acquire():props[u.kind+u.team].clone()
        if(renderer&&!u.skin)bindHurt(m,true)
        if(!u.skin){
          m.castShadow=shadows
          bindStructure(m,u.team,!!renderer)
        }
        if(u.vanguard){
          const scale=u.shadowVanguard?1.4:1
          m.scale.set(-scale,scale,scale)
        }
        models.set(u,m)
        if(!m.parent)scene.add(m)
      }
      m.visible=visible(u)
      if(!m.visible)continue
      if(m.coreLight){
        // An unseen Disrupt must not give away the attacker on a distant lane.
        const disabled=!u.hp||u.stun>t&&sight.sees(u)
        m.coreLight.value=disabled?m.coreLight.dark:m.coreLight.lit
      }
      updateHurt(m,u,t,reduced.matches||(!u.skin&&!u.hero&&!sight.sees(u)))
      const ground=displayPoint(u)
      m.position.set(ground.x,u.flight?1.2:fieldLift,ground.y)
      if(!u.nimbus&&!u.leap)m.position.y+=elevation(u,t)
      if(u.skin&&holdSurface(m,u,t,surfaces))continue
      const facing=u.claw?.face||u.mechSpin?.face||u.hurricane?.face||(u.volley?.end>t?u.volley.direction:u.face)
      if(!u.hero)m.rotation.y=Math.atan2(facing.x,facing.y)
      if(u.kind==='tower'){
        // PVP_16 points the front of each static tower along local +X.
        // Converting Unity Z to the screen's south axis reverses yaw.
        m.rotation.y=-u.yaw
        // A public destruction timestamp also drives the burst. Sample
        // both between combat ticks without anticipating plate changes.
        poseTower(m,u,u.hp?t:frames.flight.time,armor[u.team],reduced.matches,armorMaps[u.team])
        // Skip the empty pose so a paused Canvas replay can draw the
        // late rubble without invalidating a cached static silhouette.
        if(!m.children[0].visible&&!m.children[1])m.visible=false
      }
      if(u.skin){
        // A delayed strike joins at the live attack fraction. A missing
        // stun holds Idle under its normal control indicator.
        const action=laneAction(u,t,m.clips)
        const name=m.clips[action]?action:'Idle',clip=m.clips[name]
        if(m.last!==name){m.last=name;m.since=t}
        if(u.squad&&(name==='Run'||name==='Run2')){
          const {seconds,weight,fastSeconds}=laneStride(u,m.clips,ground.runDistance)
          m.arrow?.()
          m.rotation.y=u.runYaw??m.rotation.y
          if(weight<1)animate(m,m.clips.Run,seconds)
          if(weight>0)animate(m,m.clips.Run2,fastSeconds,false,false,weight)
        }else{
          const length=(clip.rows.length-1)/clip.rate
          const swing=name.startsWith('Atk')
          const age=swing?length*laneAttackFraction(u,t):
            name==='Born'?length*(t-u.spawnedAt)/1.2:t-m.since
          animate(m,clip,age,false,swing||name==='Born')
          if(m.arrow)m.arrow(swing&&(u.drawingArrow??!!u.windup),swing?age*clip.rate:0)
        }
        hitReaction(m,u,t,reduced.matches)
        continue
      }
      if(u.hero&&u.moonUntil>t){
        // Hold the current APK pose. Clone materials so other models keep their own tint.
        if(!m.moonMaterials){
          m.moonMaterials=new Map()
          m.traverse(part=>{
            if(!part.isMesh||part.isOutline||!part.material.color)return
            m.moonMaterials.set(part,part.material)
            part.material=part.material.clone()
            part.material.color.setRGB(2.5,1.55,.36)
            part.material.emissive?.setRGB(.6,.26,.015)
          })
        }
        continue
      }
      if(m.moonMaterials){
        for(const [part,original] of m.moonMaterials){
          part.material.dispose()
          part.material=original
        }
        m.moonMaterials=null
        // A fade during the statue only reached the temporary copies.
        const opacity=m.fadeOpacity
        m.fadeOpacity=undefined
        if(opacity!=null)fadeBody(m,opacity)
      }
      if(u.hero){
        if(holdSurface(m,u,t,surfaces))continue
        m.rotation.y=Math.atan2(facing.x,facing.y)
      }
      if(m.clips){
        const stunned=u.stun>t
        const attacking=t<u.busy||t<u.swingMotion?.poseEnd&&u.action===u.swingMotion.action
        let a=defeat?'Dead':stunned?'Stun':attacking?u.action:u.moving?'Run':'Idle'
        if(u.hero?.id===142&&!defeat&&!stunned){
          if(u.beam>t)a=t-u.beamStart<beamOpening?'Spell3_1':'Spell3_2'
          else if(a==='Idle'&&t-(u.beam||u.beamEnd)<beamEnding)a='Spell3_3'
        }
        if(m.mechHead&&!defeat&&!stunned){
          if(u.mechJump)a='Spell1_atk'
          else if(u.claw)a='Spell2'
          else if(u.mechSpin&&!(u.busy>t&&a!=='Spell3'))a='Spell3'
        }
        if(u.hurricane&&!defeat&&!stunned)a='Spell3'
        if(u.leap&&!defeat&&!stunned)a='Spell2_2'
        if(!defeat&&!stunned&&u.chargingAt!=null)a='Spell2_Run01'
        if(u.hero?.id===105&&!defeat&&!stunned){
          if(u.tremor)a='Spell3_Suit'
          else if(u.ramHits===2&&(a==='Run'||a==='Idle'))a+='_Suit'
        }
        if(u.hero?.id===193){
          const armored=defeat?defeat.armored:u.armorUntil>t
          setArmor(m,armored,defeat||reduced.matches?undefined:8-(u.armorUntil-t))
          // A form change swaps the plates immediately. Keep the original
          // weapon track through contact, then blend into the current stance.
          const suitMotion=u.swingMotion&&a===u.swingMotion.action?u.swingMotion.swordArmor:armored
          if(suitMotion&&m.clips[a+'_Suit'])a+='_Suit'
        }
        // Devara's two forms have different hand bindings and clip lengths.
        // Use the one that queued the attack through the release frame.
        const strike=m.legacyClips&&u.swingMotion
        const releasing=strike?.legacy!=null&&strike.action===a&&(t<strike.contact||t===strike.fired)
        const judgment=a==='Spell2'&&u.thunderCast?.action===a
        const legacy=defeat?defeat.legacy:releasing?strike.legacy:judgment?u.thunderCast.legacy:u.legacyUntil>t
        const clips=legacy?m.legacyClips:m.clips
        // While a reaction is in transit keep a controlled hero still.
        // A defeated hero must never stand upright or replay a strike.
        if((defeat||stunned)&&!clips[a]){
          if(m.nimbus)m.nimbus.visible=false
          if(defeat)m.visible=false
          else{
            m.last='Idle'
            m.since=t
            m.activeForm=legacy
            animate(m,clips.Idle,0,legacy)
          }
          continue
        }
        const volley=u.hero?.id===110&&volleyPose(u,a,t)
        const wings=volley?openWings(volley.name,volley.elapsed):!defeat&&!stunned&&u.volley?.end>t
        if(u.hero?.id===110)a=glideAction(m,a,t)
        const neutral=a==='Idle'||a==='Run'||a==='Idle_Suit'||a==='Run_Suit'
        const travel=travelPose(u,m,a,neutral?travelTime:t,reduced.matches,ground.runDistance)
        const projectedCast=u.hero?.id===193&&u.action!=='Spell3'||u.hero?.id===166&&u.action==='Spell3'||u.hero?.id===117||u.hero?.id===109||u.hero?.id===114||u.hero?.id===106&&u.action==='Spell1'||
          u.hero?.id===105||u.hero?.id===174&&u.action==='Spell1'||u.hero?.id===142&&(u.action==='Spell1'||u.action==='Spell2')||
          (u.hero?.id===169||u.hero?.id===174)&&u.action==='Spell3'||(u.hero?.id===112||u.hero?.id===153||u.hero?.id===184)&&u.action==='Spell2'||
          u.hero?.id===118&&(u.action==='Spell1'||u.action==='Spell3')
        const castTime=u.dianMotion?Math.min(frames.flight.time,u.dianMotion.until):
          u.oak?Math.min(frames.flight.time,u.oak.release):projectedCast?frames.flight.time:t
        const gesture=u===player&&hasFollowMe(u.hero.id)&&signalPose(game,m,a,reduced.matches)
        const pose=volley||gesture||(m.nimbus?cloudPose(u,u.nimbus||u.landedAt!=null?frames.flight.time:t,a,m.clips)??monkeyPose(u,m,a,u.leap||u.sweepDash?frames.flight.time:t):
          m.legacyClips?devaraPose(u,m,a,a==='Spell2'?frames.flight.time:t,legacy,ground.runDistance):
          u.hero?.id===538?travel??yingPose(u,m,a,/^Spell[123]/.test(u.action)?frames.flight.time:t,frames.flight.time,ground.runDistance):
          castPose(u,m,a,castTime,reduced.matches,ground.runDistance)??travel)
        if(m.nimbus)m.nimbus.visible=!!pose?.visible
        if(pose){
          a=pose.name
          m.rotation.y=pose.yaw??m.rotation.y
        }
        if(m.last!==a||legacy!==m.activeForm){m.last=a;m.since=pose?.since??t;m.activeForm=legacy}
        const clip=clips[a]
        let elapsed=t-(defeat?defeat.at:m.since)
        if(game.replay&&attacking&&!stunned&&!defeat&&u.actionStart!=null)elapsed=t-u.actionStart
        if(neutral&&!pose)elapsed=Math.max(0,travelTime-(u.replayStrideAt??m.since))
        if(u.hero?.id===153&&a.startsWith('Spell3_')&&clip){
          const age=frames.flight.time-u.busy+gaoRecovery[2]
          elapsed=a==='Spell3_1'?gaoCastElapsed(2,age,clip):gaoCastElapsed(3,age-strikeLaunch,clip)
        }
        if(u.mechJump&&a==='Spell1_atk'&&clip)elapsed=mechPose(a,castTime-u.mechJump.start,clip)
        if(u.claw&&a==='Spell2'&&clip)elapsed=mechPose(a,castTime-u.claw.start,clip)
        if(u.mechSpin&&a==='Spell3')elapsed=castTime-u.mechSpin.start
        if(u.hurricane&&a==='Spell3')elapsed=castTime-u.hurricane.start
        if(u.quake&&a==='Spell2'&&clip)elapsed=slamPose(castTime-u.quake.start,clip)
        if(u.hero?.id===142&&a==='Spell3_1')elapsed=(t-u.beamStart)*(clip.rows.length-1)/clip.rate/beamOpening
        if(u.hero?.id===142&&a==='Spell3_2')elapsed=beamPose(t-u.beamStart,(clip.rows.length-1)/clip.rate)
        if(u.hero?.id===142&&a==='Spell3_3')elapsed=(t-(u.beam||u.beamEnd))*(clip.rows.length-1)/clip.rate/beamEnding
        if(u.hero?.id===129&&a==='Spell3')elapsed=t-u.dianStart
        if(u.hero?.id===129&&u.swingMotion?.action===a&&(a==='Spell1'||a==='Spell4'))
          elapsed=cleaveElapsed(castTime-u.attackAt,u.busy-u.attackAt,clip,a==='Spell4')
        if(groundRun(u,a,legacy)){
          elapsed=runSeconds(u,ground.runDistance,a)
          m.rotation.y=u.runYaw??m.rotation.y
        }
        if(a==='Atk3'&&u.swingMotion?.strafe!=null){
          elapsed=strafeFrame(u,t,frames.flight.time)/clip.rate
        }else if(u.hero&&u.attackAt!=null&&(m.legacyClips&&thunderClips.includes(a)||/^Atk(?:[1234](_Suit)?|_Suit)$/.test(a)||m.blades&&a.startsWith('Spell2_1'))){
          const clock=u.tempestDash?Math.min(frames.flight.time,u.tempestDash.end):attackClock(u,t,frames.flight.time)
          const fraction=attackFraction(u,clock)
          elapsed=Math.min(.999,fraction)*(clip.rows.length-1)/clip.rate
        }
        if(a.startsWith('Atk4_')&&u.hero?.id===167){
          // The dash can finish between ticks. Hold frame 11 for the
          // impact, including point-blank strikes with no dash at all.
          elapsed=(attackClock(u,t,frames.flight.time)-u.attackAt)*staffRate
        }
        if(a==='Spell1'&&u.chargeDash)elapsed=t-u.chargeDash.wave.start
        if(defeat){
          const hold=elapsed-(clip.rows.length-1)/clip.rate
          if(hold>.35){m.visible=false;continue}
          if(u.hero){
            m.fadingDefeat=!reduced.matches&&hold>0
            fadeBody(m,m.fadingDefeat?1-hold/.35:1)
          }
        }else m.fadingDefeat=false
        const weight=u.hero?strideWeight(m,a,clip,travelTime,!reduced.matches&&!m.transformed&&u.hero.id!==110&&
          !wings&&!u.recall&&!defeat&&!stunned&&pose?.weight==null):1
        if(wings&&!volley)wingCast(m,m.clips.Spell3_2,t-u.volley.start-readyTime,clip,pose?.elapsed??elapsed)
        else if(pose?.weight!=null)layeredPose(m,m.clips[pose.base||'Idle'],clip,pose)
        else animate(m,clip,pose?.elapsed??elapsed,legacy||wings,!!defeat||!!pose?.once||
          !!(m.legacyClips&&pose)||a==='Atk3'&&u.swingMotion?.strafe!=null,weight)
        if(m.dashRoot&&a.startsWith('Spell2_1'))groundTempest(m.dashRoot.position,elapsed*clip.rate,a.endsWith('_Suit'))
        if(u.swingMotion&&!pose&&!defeat&&!stunned){
          const swing=swingPose(u,a,t,legacy,ground.runDistance)
          if(swing){
            m.rotation.y=swing.yaw
            if(swing.weight){
              const base=clips[swing.base]
              animate(m,base,swing.elapsed,legacy||wings,false,swing.weight,true)
              // Carry the hover cycle across the end of the attack lock.
              if(swing.weight===1){m.last=swing.base;m.since=u.swingMotion.step}
            }
          }
        }
        // Compress only the excess height so the apex clears the HUD.
        if(m.leapRoot&&(a==='Spell3_1'||a==='Spell3')){
          const root=m.leapRoot.position
          if(root.y>1)root.y=1+(root.y-1)*.55
        }
      }
    }
  }
  function render(ending,attackHints){
    let busyDraw=false
    if(adaptive&&ending==null){
      const now=performance.now()
      busyDraw=adaptive.busyDraw(now)
      const scale=adaptive.sample(now)
      if(scale!=null){
        renderScale=scale
        if(flat)flat.actors.setResolution(scale)
        else fitWorld()
      }
    }
    bodyCount=0
    const healing=clearBars()
    const t=game.time
    endingScene.visible=ending!=null
    // A replay can seek back into play after the Canvas close-up.
    if(ending==null&&camera.zoom!==1){
      camera.zoom=1
      camera.updateProjectionMatrix()
    }
    if(ending!=null){
      const base=game.bases[1-game.winner]
      if(renderer){
        cx=base.x
        cy=base.y
      }else{
        const zoom=1-Math.pow(1-Math.min(1,ending/1.15),3)
        const close=Math.min(w,h)/s/12
        const wide=Math.min(close,Math.max(1,w/s/24,h/s/aspect/28))
        camera.zoom=wide+zoom*(close-wide)
        // Keep the terrain edge outside the shot in both orientations.
        const halfX=w/(2*s*camera.zoom),halfY=h/(2*s*aspect*camera.zoom)
        cx=Math.max(halfX,Math.min(100-halfX,base.x))
        cy=Math.max(halfY,Math.min(100-halfY,base.y-1.3))
        camera.updateProjectionMatrix()
      }
      const crystal=props['crystal'+base.team]
      crystal.visible=true
      crystal.position.set(base.x,.08,base.y)
      crystal.rotation.y=Math.atan2(base.face.x,base.face.y)
      // The break occurs at frame 150. Enter during the last second of wind-up.
      animate(crystal,crystal.dead,crystalStart+ending,false,true)
    }
    const teamView=sightTeam(game)
    sight.refresh(teamView)
    hidden.clear()
    for(const u of game.units)if(!u.hp||game.concealed(u,player.team,sight))hidden.add(u)
    const lock=game.lockedTarget(hidden)
    if(ending==null)enemyHud?.update(game.input.aiming,hidden,lock)
    const desktop=root.classList.contains('desktop')
    const onScreen=u=>{
      const [x,y]=hudPoint(u)
      return x>=0&&x<w&&y>=0&&y<h
    }
    // Use the drawn camera and interpolated feet, even during a held pan.
    if(selfHealth){
      const show=!desktop&&ending==null&&!game.replay&&!game.botPlayer&&player.hp>0&&!onScreen(player)
      if(selfHealth.hidden===show){
        selfHealth.hidden=!show
        invalidateHud()
      }
      if(show)updateSelfHealth(selfHealth,game)
    }
    if(hudMoved||enemyHud?.moved)measureHud()
    const shotGuide=globalGuide(game,hidden),longShot=shotGuide?.hit
    const leap=leapPlan(game,hidden),leapHit=leapForecast(game,leap,hidden)
    const brand=brandAim(game,hidden),tempest=tempestAim(game,hidden),advance=advanceAim(game,hidden)
    const vault=vaultPlan(game,hidden),vaultHit=vaultForecast(game,vault)
    const reservedVault=!game.input.preview&&vault
    const vaultAnchor=vault&&strikeDash(vault.target)?vault.impact??vault.miss:vault?.target
    const judgment=judgmentPreview(game,hidden)
    const impact=longShot||judgment
    const blast=judgment&&judgmentForecast(game,player,judgment)
    const portrait=ending==null?enemyHud?.castTarget:null
    const marker=targetMarker(game,lock,impact?.target??portrait,hidden)
    hud.clearRect(0,0,w,h)
    if(groundLayer){
      ctx.save()
      ctx.resetTransform()
      ctx.clearRect(0,0,groundLayer.width,groundLayer.height)
      ctx.restore()
    }
    camera.position.set(cx,projection.distance*aspect,cy+projection.distance*tilt)
    camera.lookAt(cx,0,cy)
    const shot=ending!=null&&endShot&&endShot(game.bases[1-game.winner],w,h,ending)
    if(ending!=null)drawBreak?.(game.bases[1-game.winner],shot||camera,ending)
    lighting?.follow(cx,cy)
    const detail=shotGuide&&aimWindow(game,hidden,longShot,onScreen,shotGuide)
    if(ending==null)radar.prepareFog(sight)
    const aimCamera=inset.begin(detail)
    // Preserve margin for tall units and moving effects at both edges.
    const [north,east,south]=projection.bounds
    const visible=u=>(Math.abs(u.x-cx)<east.x+6&&u.y>cy+north.y-9&&u.y<cy+south.y+9)||!!detail&&inset.contains(u)
    frames.project(visible)
    poseActors(t,visible)
    // Let visible requests go first. Leave one slot free even if a
    // background download stalls, and keep work off the first draws.
    while(reserves.length&&!loading&&t>=2&&ending==null&&(!flat||Number.isFinite(game.wave))){
      const unit=reserves.shift()
      if(!retried.has(unit.skin||unit))requestActor(unit)
    }
    for(const [u,fan] of frames.flight.fans){
      const body=models.get(u)
      if(!fan.catch||hidden.has(u)||!body?.visible)continue
      const handle=body.getObjectByName('Bip001 Prop1')
      const hand=handle.getWorldPosition(new T.Vector3())
      fan.x+=(hand.x-fan.x)*fan.catch
      fan.y+=(hand.z-fan.y)*fan.catch
      fan.height+=(hand.y-fan.height)*fan.catch
    }
    targets.place(marker,hidden,visible,ending==null&&player,shieldTotal(player,t)>0||player.veil>0,
      ending==null&&game.input.spectator)
    const timing=ending==null?attackTiming(game,hidden):undefined
    const range=ending==null?rangePose(game,timing):undefined
    const blastPlan=impact?undefined:blastPreview(game)
    const slamPlan=!impact&&player.hero.id===105&&magmaPreview(game)
    const jumpPlan=!impact&&player.hero.id===105&&tremorPreview(game)
    const indicator=!impact&&skillRing(game,slamPlan,jumpPlan,blastPlan)
    const castCenter=vault?.returnPoint??(indicator&&player.hero.id===109&&!game.input.castError?heartOrigin(game):undefined)
    const openingSearch=indicator&&player.hero.id===106&&!game.input.castError&&game.input.shape===shape(player.hero,2)?
      meteorAim(game,player,true):undefined
    const ringOrigin=indicator?.origin??castCenter??(openingSearch&&openingSearch.origin!==player?openingSearch.origin:displayPoint(player))
    const aimingFlash=game.input.preview&&!game.input.cancel&&!game.input.castError&&player.common==='flash'&&
      game.input.shape===shape(player.hero,3,'flash')&&!game.replay
    const flashPoint=aimingFlash&&canUseCommon(game,player)&&flashLanding(player,game.input.preview)
    const mechAim=!impact&&player.hero.id===114?mechGuide(game,hidden,flashPoint):undefined
    const smashPlan=mechAim?.plan.smash&&mechAim.plan
    const soul=!impact&&player.hero.id===123?soulGuide(game,hidden):undefined
    const halberd=!impact&&player.hero.id===123?thrustGuide(game,hidden,flashPoint)??arenaGuide(game,hidden,flashPoint):undefined
    // Keep the fan, strip and cursor on the same release tick as the
    // range ring. Targets still use their interpolated display points.
    const aimPoint=castCenter?u=>u===player?castCenter:displayPoint(u):displayPoint
    const areas=!impact&&(castAreas(game,aimPoint,leap,slamPlan,jumpPlan,blastPlan,smashPlan,halberd?.plan)??swingGuide(game,marker,displayPoint))
    const crosshair=!impact&&precisionPose(game,aimPoint)
    if(renderer){
      placeAreas(areas)
      placePrecision(crosshair)
    }
    if(renderer)drawSlows?.(hidden,ending==null?visible:()=>false,reduced.matches)
    if(renderer)drawSkillRing(indicator,ringOrigin,reduced.matches)
    if(renderer)drawAttackRange(range,range?.origin??displayPoint(range?.owner??player))
    const targeting=ending==null&&game.defenses.find(d=>d.focus===player&&defenseWarning(d,player,t)==='locked')
    const markerFrame=targeting&&reticleFrame(targeting,t,reduced.matches)
    flowers?.update(visible,reduced.matches,ending)
    if(opening)opening.update(reduced.matches,ending)
    drawSpirits?.(visible,reduced.matches,ending)
    if(renderer||ending==null)skills.draw(hidden,visible,models,reduced.matches,aspect)
    if(renderer||ending==null)drawOverlord(hidden,visible,reduced.matches)
    drawDisrupt?.(hidden,visible,reduced.matches,ending!=null)
    towerLayers.draw(visible,sight,reduced.matches,ending,frames.flight.time)
    const wakes=heroLayers.draw(hidden,visible,reduced.matches,ending,frames.flight.travelTime,frames.flight.time)
    if(renderer){
      if(ending==null)protection?.draw(hidden,visible,reduced.matches)
      else protection?.hide()
      drawShields(hidden,visible,reduced.matches)
      reticles.place(markerFrame,displayPoint(player))
      updateTerrain?.(t,game.heroes,hidden,visible,reduced.matches,ending!=null?null:camera,aimCamera,wakes)
      if(shot){
        renderer.render(scene,shot)
        return
      }
      if(aimCamera){
        // Both cameras draw the same poses. The inset already updated
        // world matrices for all visible rigs, including the main view.
        inset.world(renderer,scene,longShot)
        scene.matrixWorldAutoUpdate=false
      }
      try{
        renderer.render(scene,camera)
      }finally{
        if(aimCamera)scene.matrixWorldAutoUpdate=true
      }
    }else{
      const [x,y]=screen({x:0,y:0})
      if(ending!=null){
        ctx.save()
        ctx.translate(w/2,h/2)
        ctx.scale(camera.zoom,camera.zoom)
        ctx.translate(-w/2,-h/2)
      }
      flat.actors.beginFrame(travelTime,player,busyDraw)
      inset.terrain(flat,models,targets.paint)
      flat.draw(ctx,x,y,s,aspect)
      flat.actors.shade?.(ctx,models,screen,s,t,w,h)
      if(opening&&opening.group.visible)paintEffects(opening.group)
      flowers?.paint(ctx,screen,s)
      if(ending==null)drawSlows?.(hidden,visible,reduced.matches,ctx,screen,s,aspect)
      drawAttackRange(range,range?.origin??displayPoint(range?.owner??player),ctx,screen,s,aspect)
      drawSkillRing(indicator,ringOrigin,reduced.matches,ctx,screen,s,aspect)
      placeAreas(areas,ctx,screen,s,aspect)
      placePrecision(crosshair,ctx,screen,s,aspect)
      targets.paint(ctx,screen,s,aspect)
      if(markerFrame)reticles.paint(markerFrame,ctx,screen(player),s,aspect)
      flat.actors.paint(ctx,models,screen,s,t)
      if(ending==null&&skillScene.children.some(visiblePart))paintEffects(skillScene)
      if(ending==null)drawShields?.(hidden,visible,reduced.matches,ctx,screen,s)
      if(ending==null)protection?.draw(hidden,visible,reduced.matches,ctx,screen,s,renderScale)
      if(ending!=null){
        ctx.restore()
        paintEffects(endingScene)
        return
      }
    }
    const [left,top]=screen({x:0,y:0})
    radar.draw(ctx,left,top,100*s,100*s*aspect)
    inset.finish(hidden,longShot)
    for(const u of game.heroes)if(!hidden.has(u)&&(u.songEnd>t||u.tuneEnd>t))healingZone(u,t)
    for(const u of game.heroes){
      if(u.hp&&u.guardUntil>t&&!hidden.has(u)){
        const r=commonSkills.intimidate.radius*s
        ctx.save()
        ctx.globalAlpha=guardOpacity(u.guardUntil-t)
        ring(...screen(u),r,u.team===player.team?'#ffc67099':'#ff887baa',1.5)
        ctx.restore()
      }
      const fan=frames.flight.fans.get(u)
      if(fan&&!fx.qiao&&fanIcon.naturalWidth){
        const [x,y]=screen(fan,fan.height)
        ctx.save()
        ctx.translate(x,y)
        if(!reduced.matches)ctx.rotate(-fan.age*fanMotion.spin)
        ctx.beginPath()
        ctx.moveTo(.63*s,.56*s)
        ctx.arc(.63*s,.56*s,1.57*s,Math.PI,Math.PI*1.5)
        ctx.clip()
        ctx.drawImage(fanIcon,-s,-s,s*2,s*2)
        ctx.restore()
      }
      if(u.meteorUntil>t&&!hidden.has(u)){
        const [x,y]=screen(u),r=shape(u.hero,2).reach*s
        ring(x,y,r,'#ff94da88',1.5)
        if(reduced.matches||quality==='eco')continue
        for(let k=0;k<16;k++){
          const angle=t*.85+k*Math.PI/8
          petal(x+Math.cos(angle)*r,y+Math.sin(angle)*r*aspect,k,.6*s,angle*4)
        }
      }
    }
    const charge=game.input.chargeGuide
    const strikeGuide=player.hero.id===166?chargeStrikeGuide(game,hidden):undefined
    const strikeTimer=player.hero.id===166?chargeStrikeTimer(game,hidden,strikeGuide):undefined
    const iceAim=!impact&&player.hero.id===152?iceGuide(game,hidden,blastPlan):undefined
    const split=!impact&&player.hero.id===153?splitGuide(game,hidden):undefined
    const blastAim=!impact?halberd??split??mechAim??volleyGuide(game,hidden,flashPoint)??blastGuide(game,hidden,blastPlan,flashPoint):undefined
    const spinAim=blastAim?.plan.spec===hurricaneHammer?blastAim:smashPlan?undefined:mechAim
    const moon=!impact&&player.hero.id===538?moonGuide(game,hidden):undefined
    const starAim=!impact&&!moon&&player.hero.id===538?starGuide(game,hidden):undefined
    const roaring=!impact&&!moon&&!starAim&&player.hero.id===538?roaringGuide(game,hidden):undefined
    const sweepAim=impact||split?undefined:player.hero.id===105?ramGuide(game,hidden):
      player.hero.id===153?gaoGuide(game,hidden):player.hero.id===537?thunderGuide(game,hidden):
      player.hero.id===538?moon??starAim??roaring??cloudGuide(game,hidden):undefined
    const tremor=!impact&&player.hero.id===105?tremorGuide(game,hidden,jumpPlan,flashPoint):undefined
    const magma=!sweepAim&&!impact&&player.hero.id===105?magmaGuide(game,hidden,slamPlan):undefined
    const whirl=whirlAim(game,hidden),rotations=whirlTimers(game,hidden,flashPoint,strikeTimer)
    // Resolve committed bolts before forecasting a walk out of range.
    const timed=!game.replay&&!game.botPlayer&&game.winner==null&&game.settings.shotWarnings!==false
    const flight=defenseAlert(game,timed)
    const threats=threatSnapshot(t,flashPoint,leap??vault,flight)
    const {tower,pit}=threats
    for(const [boss,zone] of dangerZones(game)){
      if(t>=zone.at+.3||!sight.sees(zone))continue
      const [x,y]=screen(zone),r=zone.radius*s
      const start=zone.last&&!zone.hit?zone.last:zone.start??boss.spellAt
      const progress=Math.max(0,Math.min(1,(t-start)/(zone.at-start)))
      ctx.save()
      if(halfSweep(zone)){
        // Clip in ground coordinates before the camera foreshortens Y.
        ctx.translate(x,y)
        ctx.scale(1,aspect)
        const angle=Math.atan2(zone.face.y,zone.face.x)
        ctx.beginPath()
        ctx.arc(0,0,r*1.36,angle-Math.PI/2,angle+Math.PI/2)
        ctx.closePath()
        ctx.clip()
        ctx.scale(1,1/aspect)
        ctx.translate(-x,-y)
      }
      if(!dangerZone.naturalWidth||!dangerRim.naturalWidth||!dangerHit.naturalWidth){
        ring(x,y,r,'#ff4848',3)
        ring(x,y,r*progress,'#ff9999',2)
      }else{
        ctx.translate(x,y)
        ctx.scale(1,aspect)
        // The fixed rim marks the whole hitbox even on the first frame.
        const bolts=zone.kind!=='counter'&&boss.buff==='tyrant'&&fx.tyrant&&!reduced.matches
        const linger=zone.kind==='gust'?falconGust.shove/1000:.3
        const fade=zone.hit?1-(t-zone.at)/linger:1
        ctx.globalAlpha=bolts?fade*.45:fade
        ctx.drawImage(dangerZone,-r,-r,2*r,2*r)
        ctx.globalAlpha=fade
        ctx.drawImage(dangerRim,-r,-r,2*r,2*r)
        const pulse=r*progress
        if(!zone.hit&&pulse>0&&!reduced.matches){
          if(!bolts)ctx.drawImage(dangerZone,-pulse,-pulse,2*pulse,2*pulse)
          ctx.drawImage(dangerRim,-pulse,-pulse,2*pulse,2*pulse)
        }
        if(zone.last!=null&&t-zone.last<linger){
          ctx.globalAlpha=(1-(t-zone.last)/linger)*(reduced.matches||bolts?.45:1)
          ctx.drawImage(dangerHit,-1.34*r,-1.34*r,2.68*r,2.68*r)
        }
      }
      ctx.restore()
      if(zone.kind==='gust'&&zone.clip&&!reduced.matches){
        // The alert fades just before the outward wave. Keep the fixed
        // danger rim visible for the whole windup on both renderers.
        const i=Math.round((t-boss.spellAt)*falconGust.rate)
        const tint=falconGust.tint[i]
        if(falconGust.opacity[i]){
          const a=falconGust.opacity[i]/255
          ring(x,y,r*falconGust.warning[i]/5,`rgba(255,255,255,${a})`,Math.max(2,r*.12))
        }
        if(tint?.[3]){
          const [red,green,blue,alpha]=tint
          const wave=r*falconGust.wave[i]/5
          ring(x,y,wave,`rgba(${red},${green},${blue},${alpha/255})`,Math.max(3,r*.15))
        }
      }
      if(pit?.zone===zone){
        // Preserve the old arc in recordings made before circular sweeps.
        const sweep=halfSweep(zone)
        const a=sweep?Math.atan2(zone.face.y,zone.face.x)-Math.PI/2:-Math.PI/2
        const span=sweep?Math.PI:2*Math.PI
        const left=Math.max(0,Math.min(1,(pit.at-t)/(pit.at-start)))
        ctx.save()
        ctx.translate(x,y)
        ctx.scale(1,aspect)
        ctx.beginPath()
        ctx.arc(0,0,r,a,a+span)
        ctx.closePath()
        ctx.strokeStyle='#ff8369'
        ctx.lineWidth=2
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(0,0,r,a,a+span*left)
        ctx.strokeStyle='#fff1b8'
        ctx.lineWidth=3
        ctx.stroke()
        ctx.restore()
      }
    }
    const occupied=[]
    let bombClocks
    for(const f of game.timeFields){
      if(f.shot.u.team===teamView||sight.sees(f))
        timeZone(occupied,f,f.radius??6,f.shot.color,f.until,5,!f.warning||threats.ground?.zone!==f.warning)
    }
    for(const u of game.heroes){
      if(!u.halberd&&!u.arena)continue
      const center=u.halberd?.to||u.arena.center
      if(!sight.sees(center))continue
      const point=screen(center),color=colors[u.team]
      ctx.save()
      ctx.globalAlpha=u.halberd?.85:Math.min(.9,u.arena.until-t)
      ring(...point,arenaRadius*s,color,3)
      if(u.halberd){
        const progress=(t-u.halberd.start)/landing
        ring(...point,arenaRadius*s*(1-progress),color,2)
      }else{
        ctx.globalAlpha*=.24
        ring(...point,arenaRadius*s,color,.25*s)
      }
      ctx.restore()
    }
    if(holy&&!fx.arthur)holy(screen,s,aspect,hidden,reduced.matches)
    if(slam)slam(screen,s,aspect,!!fx.slam,displayPoint,frames.flight.time)
    spear?.(game,screen,s,aspect,displayPoint,frames.flight.time,!!fx.spear)
    if(hammer){
      for(const u of game.heroes){
        if(u.quake&&sight.sees(u.quake.center))
          hammer.warning(u.quake,u.team!==player.team,t,screen,s,aspect,ring,!!fx.hammer)
        if(u.hurricane&&!hidden.has(u))hammer.hero(u,frames.flight.time,screen,s,aspect,ring,!!fx.hammer,reduced.matches,u.team!==player.team)
      }
      for(const f of game.fx)if(f.kind==='hammer'&&!(f.mech&&fx.mech)&&sight.sees(f.p))hammer.smash(f,t,screen,s,aspect)
    }
    for(const u of game.heroes){
      // Keep the hit boundary readable while the APK sweep expands and fades.
      if(u.hp&&u.mirrorEnd>t&&!hidden.has(u)&&visible(u)){
        const [x,y]=screen(u),radius=mirrorRange*s,enemy=u.team!==player.team
        const left=Math.min(1,(u.mirrorEnd-t)/mirrorDuration)
        ring(x,y,radius,enemy?'#ff8069a6':'#ffd78c85',1.5)
        ctx.beginPath()
        ctx.ellipse(x,y,radius,radius*aspect,0,-Math.PI/2,Math.PI*(2*left-.5))
        ctx.lineWidth=2.5
        ctx.strokeStyle=enemy?'#ff9275':'#ffdf8e'
        ctx.stroke()
      }
      if(u.hp&&u.capeAt!=null&&!hidden.has(u)&&visible(u))
        drawCape(ctx,...screen(u),capeRadius*s,aspect,u,frames.flight.time,u.team!==player.team,reduced.matches,quality==='eco')
      if(u.hp&&u.daybreakUntil>t&&!hidden.has(u)&&visible(u))
        drawDaybreak(ctx,...screen(u),s,aspect,u.daybreakUntil-frames.flight.time,reduced.matches||u.team!==player.team)
      if(u.hp&&u.counterUntil>t&&!hidden.has(u)&&visible(u))
        drawCounter(ctx,...screen(u),s,aspect,u.counterUntil-frames.flight.time,reduced.matches||!counterWitnessed(u,player.team))
      const until=u.phantomUntil??u.bloodUntil
      if(u.hp&&u.phantom&&until>t&&!hidden.has(u)&&visible(u)){
        const enemy=u.team!==player.team
        const remaining=enemy&&u.phantomField&&player.hp&&dist(u,player)<=phantomRadius?
          remainingPulses(player,u.phantomField):undefined
        // Older replays have only the four-second shield timer.
        const radius=u.phantomUntil==null?3.75:phantomRadius
        drawPhantom(ctx,...screen(u),radius*s,aspect,enemy,until-t,reduced.matches,remaining)
      }
    }
    for(const f of game.fx){
      if(f.kind==='counterHit'){
        if(!reduced.matches&&sight.sees(f.p))drawCounterHit(ctx,...screen(f.p,1),s,frames.flight.time-f.start,quality==='eco')
        continue
      }
      if(f.kind==='reverberation'){
        if(sight.sees(f.p))drawEcho(ctx,...screen(f.p),f.r*s,aspect,frames.flight.time-f.start,
          f.team!==player.team,reduced.matches,quality==='eco')
        continue
      }
      if(f.kind==='phantomHit'){
        if(!reduced.matches&&sight.sees(f.p))drawPhantomHit(ctx,...screen(f.p,1),s,frames.flight.time-f.start)
        continue
      }
      if(f.kind==='frostFlight'){
        const p=shockPoint(f,frames.flight.time)
        if(!sight.sees(p))continue
        if(sight.sees(f.end)){
          const enemy=f.team!==player.team
          ring(...screen(f.end),f.r*s,enemy?'#ff796597':'#84eaff8a')
        }
        if(!fx.frostItems){
          const [x,y]=screen(p,p.height)
          ctx.save()
          ctx.translate(x,y)
          ctx.rotate(Math.PI/4)
          ctx.fillStyle=f.color
          ctx.fillRect(-s*.17,-s*.17,s*.34,s*.34)
          ctx.restore()
        }
        continue
      }
      if(f.kind==='impact'||f.kind==='impactBurst'){
        if(f.owner?hidden.has(f.owner)||!f.duration:!sight.sees(f.p))continue
        const [x,y]=screen(f.owner||f.p)
        drawImpact(ctx,frost.image,x,y,f.r*s,aspect,f.team!==player.team,
          frames.flight.time-f.start,f.kind==='impactBurst',reduced.matches,impactInner(f.r===impactRadius(true))*s)
        continue
      }
      if(!['winter','prison','frost'].includes(f.kind)||!sight.sees(f.p))continue
      if(fx.winter&&(f.iceBurst||f.prisonHit||f.kind==='winter'))continue
      if(f.frostItem&&fx.frostItems)continue
      const duration=f.frostItem==='scar'?scarAction.burst/1000:f.duration
      if(t-f.start>=duration)continue
      const [x,y]=screen(f.p),a=(t-f.start)/duration
      const storm=f.kind==='winter',warning=f.kind==='prison'
      const enemy=(storm?f.caster.team:f.team??player.team)!==player.team
      const r=f.r*s*(storm||warning?1:.6+.4*Math.min(1,a*3))
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(1,aspect)
      ctx.beginPath()
      ctx.arc(0,0,r,0,2*Math.PI)
      ctx.clip()
      const fade=warning?1:Math.min(1,(1-a)*(storm?10:1))
      ctx.globalAlpha=fade*(warning?.12+.18*a:storm?.19:.46)
      // WebGL places Wang's ice under the units. Keep the canvas fill for
      // item procs, prison warnings and the fallback renderer.
      ctx.drawImage(frost.image,-r,-r,2*r,2*r)
      if(storm){
        ctx.globalCompositeOperation='lighter'
        ctx.globalAlpha=.85*fade
        const offset=reduced.matches?0:(frames.flight.time-f.start)*.62%1
        for(const y of [offset-1,offset])ctx.drawImage(snow,-r,(2*y-1)*r,2*r,2*r)
      }
      ctx.restore()
      if(fx.winter&&warning&&enemy)continue
      ctx.save()
      ctx.globalAlpha=.9*fade
      const color=enemy?'#ff4848':f.color
      ring(x,y,r,color,2)
      if(warning)ring(x,y,r*(1-a),color,3)
      ctx.restore()
    }
    for(const path of game.paths)if(path){
      ctx.save()
      ctx.translate(w/2,h/2)
      ctx.scale(s,s*aspect)
      ctx.beginPath()
      for(const point of path.points)ctx.lineTo(point.x-cx,point.y-cy)
      ctx.lineJoin=ctx.lineCap='round'
      const color=path.team===player.team?'#ab68ff':'#ff577b'
      ctx.lineWidth=8;ctx.strokeStyle=color+'30';ctx.stroke()
      ctx.setLineDash([1.6,1.2]);ctx.lineDashOffset=reduced.matches?0:-t*3
      ctx.lineWidth=.13;ctx.strokeStyle=color+'aa';ctx.stroke()
      ctx.restore()
    }
    const drops=!fx.coins&&visibleCoins(game)
    if(drops?.length){
      ctx.save()
      ctx.fillStyle='#ffe38d';ctx.font='bold 13px HoK';ctx.textAlign='center'
      ctx.shadowColor='#231401';ctx.shadowBlur=3
      for(const drop of drops)if(sight.sees(drop))ctx.fillText('Gold',...screen(drop,.4))
      ctx.restore()
    }
    if(!fx.starburst)for(const u of game.heroes){
      if(u.link&&linked(u)&&!hidden.has(u)&&!hidden.has(u.link.ally)&&(fullSight(game)||u.team===teamView))
        drawLink(ctx,screen,u,t,reduced.matches)
    }
    let dewTip
    if(ending==null)spirits.draw(s,reduced.matches)
    for(const drop of game.dew){
      if(!drop.tower.hp||!sight.sees(drop))continue
      const ctx=hud
      const [x,y]=hudPoint(drop)
      if(x<0||x>w||y<0||y>h)continue
      if(drop.ready>t){
        const remaining=secondsLeft(drop.ready,t)
        if((fullSight(game)||drop.tower.team===teamView)&&remaining<=10){
          ctx.save()
          ctx.font='bold 12px HoK';ctx.fillStyle='#baffba';ctx.textAlign='center'
          ctx.shadowColor='#001423';ctx.shadowBlur=3
          ctx.fillText('Dew · '+remaining+'s',x,y-(flowers?1.65*s:0))
          ctx.restore()
        }
        continue
      }
      if(!flowers)ring(...screen(drop),dewRadius*s,'#9dff9e',1.5)
      if(flowers&&!fullSight(game)&&drop.tower.team!==teamView)continue
      const {top,size}=dewIcon(y)
      if(dew.naturalWidth)ctx.drawImage(dew,x-size/2,top,size,size)
      if(game.input.dewHover===drop||game.input.dewPress===drop)
        dewTip={drop,x,top,size}
    }
    if(game.portal.open){
      const {ready,channel}=game.portal
      const [x,y]=screen(game.sprite.spawn)
      ring(x,y,portalRadius*s,ready>t?'#96a0b1':'#87ebff',2.5)
      if(ready>t){
        ctx.fillStyle='white';ctx.font='bold 14px HoK';ctx.textAlign='center'
        ctx.fillText(Math.ceil(ready-t)+'s',x,y)
      }
      if(channel&&!hidden.has(channel.u))
        ring(x,y,portalRadius*s*(1-portalProgress(channel,t)),'#fff1ae',3)
      if(channel&&!fx.portal&&!hidden.has(channel.v)&&sight.sees(channel.v))
        ring(...screen(channel.v),2*s,'#87ebff',3)
    }
    if(!fx.portal)for(const u of game.heroes)if(u.teleport){
      if(!hidden.has(u))ring(...screen(u),2*s*(1-portalProgress(u.teleport,t)),'#fff1ae',3)
      const {v}=u.teleport
      if(u.team===teamView||sight.sees(v))ring(...screen(v),2*s,'#87ebff',3)
    }
    if(!fx.recall&&recallRing.naturalWidth)for(const u of game.heroes){
      if(!(u.recall>t)||u.nimbus||hidden.has(u))continue
      const [x,y]=screen(u)
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(s,s*aspect)
      if(!reduced.matches)ctx.rotate(t*2.4)
      ctx.drawImage(recallRing,-2.6,-2.6,5.2,5.2)
      ctx.restore()
    }
    for(const u of game.heroes){
      if(!u.sanctuary||game.concealed(u,player.team,sight))continue
      const [x,y]=screen(u.sanctuary)
      const left=Math.max(0,u.deadUntil-t)/reviveDelay
      const r=Math.max(12,Math.min(21,s))
      const color=u.team===player.team?'#ffe29e':'#ff9393'
      ring(x,y,2*s,color,2)
      ctx.save()
      ctx.translate(x,y-2.4*s)
      drawBadge(ctx,'resurrection','Reviving',0,4*s+29)
      ctx.beginPath();ctx.arc(0,0,r+3,0,2*Math.PI)
      ctx.fillStyle='#071528';ctx.fill()
      if(reviveIcon.naturalWidth)ctx.drawImage(reviveIcon,-r,-r,2*r,2*r)
      ctx.beginPath();ctx.arc(0,0,r+2,-Math.PI/2,2*Math.PI*left-Math.PI/2)
      ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke()
      ctx.restore()
    }
    // Keep the long path and target highlights below the health bars.
    const aim=game.input.preview
    const spec=game.input.shape
    const gearAim=game.input.inspectRoam&&!aim&&ending==null&&roamAim(game)
    const reservedHeal=!aim&&!gearAim&&ending==null&&queuedHealAim(game)
    const showQiao=player.hero.id===106&&player.hp&&!game.replay&&game.winner==null
    const queuedFan=showQiao&&!player.fan&&!game.input.cancel&&!game.input.castError&&queuedThrow(game,0)
    const reservedFan=queuedFan&&fanPreview(game,player,queuedFan,e=>hidden.has(e))
    const reservedStorm=showQiao&&queuedSkill(game,2)&&meteorAim(game,player,true)
    const reservedHearts=queuedHearts(game,hidden)
    if(gearAim){
      drawAim(ctx,screen(player),s,aspect,{kind:'self',reach:gearAim.reach},player.face,player)
      if(gearAim.ally)drawLink(ctx,screen,player,t,true,gearAim.ally)
      for(const {target,color} of gearAim.targets)ring(...screen(target),1.6*s,color??gearAim.color,2)
    }
    const echo=ending==null&&!gearAim&&echoGuide(game,hidden)
    if(soul){
      if(soul.queued)drawAim(ctx,screen(soul.origin),s,aspect,souleaterBox,soul.dir,soul.origin)
      if(soul.origin!==player&&dist(soul.origin,player)>.1)ring(...screen(soul.origin),s*.65,'#9defff',2)
    }
    if(advance){
      const {path,dir,queued}=advance,origin=path.origin??player
      drawAdvance(ctx,screen,s,aspect,origin,path,dir)
      if(queued){
        const spec={kind:'dash',reach:dist(origin,path.end),landing:path.end}
        drawAim(ctx,screen(origin),s,aspect,spec,dir,origin)
        if(path.origin)ring(...screen(origin),s*.65,'#9defff',2)
      }
    }
    if(iceAim?.drawing)ring(...screen(iceAim.center),iceAim.radius*s,'#9aeaff',2)
    if(split?.plan.queued||split?.plan.held)
      ring(...screen(split.plan.center),split.plan.spec.reach*s,'#9aeaff',1.5)
    if(blastAim?.plan.drawing){
      const [x,y]=screen(blastAim.plan.center)
      const {width,inner}=blastAim.plan.spec
      ring(x,y,width*s,'#ffb948',2)
      if(inner)ring(x,y,inner*s,'#ffdf94',1.5)
    }
    if(sweepAim&&player.hero.id!==538)drawSweep(ctx,screen,s,aspect,sweepAim,drawAim)
    // The four stabs stay anchored to the actual landing, even
    // when terrain stops the dash short or redirects the spear.
    if(starAim&&(starAim.plan.held||starAim.plan.queued)){
      const {tip,dir}=starAim.plan.star,{lo,hi,width}=starburn.stab
      ctx.save()
      ctx.translate(...screen(tip))
      ctx.scale(s,s*aspect)
      ctx.rotate(Math.atan2(dir.y,dir.x))
      ctx.fillStyle='#ffcd582b'
      ctx.fillRect(lo,-width,hi-lo,2*width)
      ctx.strokeStyle='#ffda72dc'
      ctx.lineWidth=1.5/s
      ctx.setLineDash([5/s,3/s])
      ctx.strokeRect(lo,-width,hi-lo,2*width)
      ctx.restore()
    }
    if(starAim?.plan.queued){
      const {star}=starAim.plan
      const spec={...starShape,reach:star.length+starburn.pass.hi-starburn.reach,landing:star.tip}
      drawAim(ctx,screen(star.origin),s,aspect,spec,star.dir,star.origin)
    }else if(moon?.plan.queued){
      const {origin,v}=moon.plan
      drawAim(ctx,screen(origin),s,aspect,shape(player.hero,0),v,origin)
    }else if(roaring?.plan.queued){
      const {origin,spec,v}=roaring.plan
      drawAim(ctx,screen(origin),s,aspect,spec,v,origin)
    }else if(player.hero.id===538&&sweepAim?.plan?.queued){
      const {origin,to,dash}=sweepAim.plan
      drawAim(ctx,screen(origin),s,aspect,{...cloudShape(dash.length),landing:to},dash.v,origin)
    }
    if(tempest){
      if(tempest.dash.from!==player)ring(...screen(tempest.dash.from),s*.65,'#9defff',2)
      drawTempest(ctx,screen,s,aspect,tempest,drawAim)
    }
    if(echo)drawEchoGuide(ctx,screen,ring,s,aspect,echo)
    const groundAim=aim&&!impact&&!game.input.cancel&&!game.input.castError&&
      (spec?.kind==='area'||spec===airSupport)&&!game.input.dashPath&&!game.input.collision
    const scan=ending==null&&!gearAim&&player.hero.id===112?supportAim(game,hidden):undefined
    const flightRoute=scan?.route??(groundAim&&spec===airSupport?{origin:player,dir:aim}:undefined)
    if(flightRoute){
      const {origin,dir}=flightRoute
      ctx.save()
      ctx.globalAlpha=.8
      drawAim(ctx,screen(origin),s,aspect,airSupport,dir,origin)
      ctx.restore()
    }
    const reservedLeap=!game.input.preview&&leap
    const leapAnchor=v=>strikeDash(v)?leapHit?.trails?.find(path=>path.target===v)?.p??leap?.release??v:v
    if(reservedLeap||groundAim&&game.input.castTarget&&(player.hero.id===166||player.hero.id===129)&&spec===shape(player.hero,2)){
      const target=leap?.target??game.input.castTarget
      const miss=target.hero&&leapHit?.splash&&!leapHit.splash.has(target)
      ring(...screen(leapAnchor(target)),2*s,leap?.out||miss?'#ffab94':'#ffda72',3)
      if(leap?.end){
        // The inner ring marks the caster's feet at landing.
        ctx.save()
        ring(...screen(leap.end),.45*s,'#09222f',4)
        ring(...screen(leap.end),.45*s,'#b9fcff',2)
        ctx.restore()
        for(const v of leapHit.splash.keys())if(v!==leap.target)ring(...screen(leapAnchor(v)),1.4*s,'#9ffff7',2)
      }
    }
    if(drawShadow&&!hidden.has(player)&&player.hiddenUntil>t&&!aim)
      drawShadow(ctx,screen(player),s,aspect,player.detected)
    const smiteAim=aim&&!game.input.cancel&&!game.input.castError&&player.common==='smite'&&
      game.input.shape===shape(player.hero,3,'smite')?smitePreview(game,player,game.input.autoAim?null:aim):null
    if(smiteAim?.target.buff)smiteAim.window=smiteWindow(game,smiteAim)
    const smiteIdle=!aim&&ending==null&&player.common==='smite'?smitePreview(game,player):null
    if(smiteIdle)smiteIdle.window=idleSmiteWindow(game,smiteIdle)
    const smiteFocus=smiteBarTarget(game,smiteAim,smiteIdle)
    const executeAim=aim&&!game.input.cancel&&!game.input.castError&&player.common==='execute'&&
      spec===shape(player.hero,3,'execute')?executeTargets(game):null
    const purifyAim=aim&&!game.input.cancel&&!game.input.castError&&player.common==='cleanse'&&
      spec===shape(player.hero,3,'cleanse')&&!game.replay&&canUseCommon(game,player)?purifyBlast(game,player):null
    const finishers=executeAim??(smiteAim?.target.hero?[smiteAim]:null)
    const finish=finishers&&finishGuide(game,finishers)
    if(flashPoint&&player.hero.id===110&&blastAim?.plan.launch){
      const {launch,spec,direction}=blastAim.plan
      ctx.save()
      ctx.globalAlpha=.65
      drawAim(ctx,screen(launch),s,aspect,spec,direction,player)
      ctx.restore()
    }
    const dread=blastAim?.plan.spec===burst&&blastAim.plan
    if(aim&&!game.input.cancel&&game.input.shape===burst){
      ctx.save()
      ctx.globalAlpha=.65
      drawAim(ctx,screen(dread?.center??player),s,aspect,burst,aim,player)
      ctx.restore()
    }
    if(dread){
      const [x,y]=screen(dread.center)
      if(Math.hypot(dread.center.x-player.x,dread.center.y-player.y)>.05){
        const [px,py]=screen(player)
        ctx.save()
        ctx.setLineDash([4,4])
        ctx.strokeStyle='#ffda72'
        ctx.lineWidth=2
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke()
        ctx.restore()
        ring(x,y,.25*s,'#ffda72',2)
      }
      if(!aim||spec!==burst)ring(x,y,burst.dread*s,'#ffda72',2)
    }
    const spare=announcement?.firstChild?null:noticeBox
    // Wait for the final tower and crystal bounds before placing a
    // hero's projected endpoint. Later guides can draw immediately.
    let pendingStrides=[],strideView
    const markStride=(v,p,inside)=>{
      if(v.hero&&safeField){
        if(pendingStrides){
          pendingStrides.push({v,p,inside})
          return
        }
        if(!strideView){
          const structures=structureBars.slice()
          for(const b of otherBars)if(b.body)structures.push(b.body)
          // The faded Cancel overlay lets the projected hit show through.
          // Its touch area and the opaque queued button stay unchanged.
          const faded=game.input.preview&&cancelBounds&&cancelCast.classList.contains('overEnemy')&&
            !cancelCast.matches('.active,.waiting')
          const controls=faded?barControls.filter(box=>!box.cancel):barControls
          strideView={safe:safeField,controls,structures,spare,hudPoint,projection}
        }
      }
      drawStride(ctx,screen,s,v,p,inside,strideView)
    }
    if(echo)for(const {e,p,inside} of echo.trails)markStride(e,p,inside)
    const notes=notePreview(game,flashPoint,e=>hidden.has(e))
    if(brand?.queued){
      const {box,origin,queued}=brand
      const spec={...shape(player.hero,0),reach:brandDistance+box.front,width:box.radius}
      drawAim(ctx,screen(origin),s,aspect,spec,queued,origin)
    }
    if(notes?.queued){
      const start=notes.origin||player
      drawAim(ctx,screen(start),s,aspect,shape(player.hero,1),notes.queued,start)
    }
    if(notes)for(const {target,p,inside} of notes.trails)markStride(target,p,inside)
    const clock=timeGuide(game,flashPoint,e=>hidden.has(e))
    if(clock){
      ctx.save()
      ctx.globalAlpha=clock.shot?.drawing ? .55 : .8
      if(clock.center)drawAim(ctx,screen(clock.center),s,aspect,{kind:'impact',reach:clock.radius},null,player)
      if(clock.reach>0&&(!clock.shot||clock.shot.drawing)){
        const start=clock.origin||player
        drawAim(ctx,screen(start),s,aspect,{...(clock.spec||spec),reach:clock.reach},clock.v||aim,start)
      }
      ctx.restore()
      if(clock.target)ring(...screen(strikeDash(clock.target)||clock.target.halberd?clock.center:clock.target),1.65*s,'#ffda72',3)
      for(const {target,p,inside} of clock.trails)markStride(target,p,inside)
    }
    if(impact?.center)drawAim(ctx,screen(impact.center),s,aspect,{kind:'impact',reach:impact.radius},null,player)
    if(shotGuide||impact){
      const reach=shotGuide?.distance??impact.distance
      if(shotGuide?.blink)drawAim(ctx,screen(player),s,aspect,spec,aim,player)
      const origin=shotGuide?.origin||judgment?.origin||player
      if(judgment&&origin!==player)ring(...screen(origin),s*.65,'#9defff',2)
      const direction=shotGuide?{x:shotGuide.dx,y:shotGuide.dy}:judgment?.dir??aim
      if(reach>0)drawAim(ctx,screen(origin),s,aspect,{...(shotGuide?.shape??judgment?.spec??spec),reach},direction,origin)
    }
    if(ending==null&&marker)enemyHud?.drawLink(hud,hudPoint,marker.target,hidden,w,h,s)
    const sling=!split&&player.hero.id===153?slingPreview(game,flashPoint,e=>hidden.has(e)):undefined
    const blink=flashLine(game)
    const flame=flamePreview(game,blink,e=>hidden.has(e))
    const pierce=player.hero.id===153?sling:
      piercingPreview(game,blink,e=>hidden.has(e))
    const throwOrigin=notes?.origin||!clock?.shot&&clock?.origin||sling?.planned&&sling.origin
    const throwPoint=throwOrigin&&dist(throwOrigin,player)>.1&&throwOrigin
    if(throwPoint){
      const end=screen(throwPoint)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(...screen(player))
      ctx.lineTo(...end)
      ctx.setLineDash([5,4])
      ctx.strokeStyle='#142034b0';ctx.lineWidth=4;ctx.stroke()
      ctx.strokeStyle='#9defff';ctx.lineWidth=2;ctx.stroke()
      ctx.setLineDash([])
      ring(...end,s*.65,'#142034b0',4)
      ring(...end,s*.65,'#9defff',2)
      ctx.restore()
    }
    // Landings and dash contacts use the same projected ring for
    // drawing, avoiding the countdown and clearing queued Cancel.
    const strikeRings=tempest??mechAim??halberd
    const strikeAnchor=hit=>strikeRings&&hit.landing?hit.landing:hit.position
    // Keep the cancel target under the thumb while revealing an
    // opponent or the future throw point underneath its fill.
    if(cancelCast&&!cancelCast.hidden){
      const covers=(v,offset)=>{
        const [x,y]=screen(v),r=cancelBounds.width/2
        return Math.hypot(x-cancelBounds.left-r,y-offset-cancelBounds.top-r)<r+s
      }
      let caption,leftMark=false
      if(cancelBounds&&game.input.bufferedSkill&&!game.input.preview){
        const contact=notes?.path[0]?.p??clock?.center
        const throwHit=sling?.planned&&sling.trails.find(h=>h.inside)||
          brand?.queued&&brand.path.find(h=>h.position)
        const marked=reservedLeap||reservedVault||throwHit
        if(flame&&!flame.draw){
          const {plan,slot}=flame
          const targets=slot===1?[plan.first??plan.origin]:plan.contacts.keys()
          for(const target of targets){
            const anchor=slot===1?plan.origin:slot===2?plan.trails.find(p=>p.target===target)?.point:plan.positions?.get(target)
            const point=screen(anchor??target)
            caption=cancelCaption(cancelBounds,point,s*1.45,screen(target))
            if(caption){
              leftMark=point[0]>cancelBounds.left+cancelBounds.width/2
              break
            }
          }
        }else if(reservedHeal){
          // Keep Cancel under the thumb, but reveal an ally moving into
          // the opening pulse even when the caster is still disabled.
          for(const {target,point=target} of reservedHeal.targets){
            if(target===player)continue
            caption=cancelCaption(cancelBounds,screen(point),coverageRadius(reservedHeal.name))
            if(caption)break
          }
        }else if(reservedFan||reservedStorm||reservedHearts||marked){
          const targets=marked?[marked.target]:reservedHearts?.targets??reservedStorm?.pool??reservedFan.contacts.keys()
          for(const target of targets){
            if(!target.hero)continue
            const anchor=marked?(throwHit?throwHit.p:reservedLeap?leapAnchor(target):vaultAnchor):reservedHearts?reservedHearts.anchor(target):reservedStorm?
              stormAnchor(reservedStorm,target):fanAnchor(target,reservedFan.contacts.get(target))
            const point=screen(anchor)
            const radius=(throwHit?(brand?1.65:1.6):marked?2:reservedHearts?.charm?1.8:reservedFan?1.45:1.5)*s
            caption=cancelCaption(cancelBounds,point,radius,marked&&screen(target))
            if(caption){
              leftMark=point[0]>cancelBounds.left+cancelBounds.width/2
              break
            }
            // A lunging hero can still be under Cancel after its
            // forecast marker has moved clear of the button.
            if((reservedHearts||marked)&&covers(target,0))leftMark=screen(target)[0]>cancelBounds.left+cancelBounds.width/2
          }
        }else if(pierce&&pierce!==sling){
          for(const {target,p} of pierce.contacts){
            if(!target.hero||!p||!strikeDash(target))continue
            const point=screen(p)
            caption=cancelCaption(cancelBounds,point,1.6*s,screen(target))
            if(!caption)continue
            leftMark=point[0]>cancelBounds.left+cancelBounds.width/2
            break
          }
        }else if(contact)caption=cancelCaption(cancelBounds,screen(contact),1.65*s)
        else if(blastPlan?.spec.kind==='area')caption=cancelCaption(cancelBounds,screen(blastPlan.center),1.4*s)
        else{
          const guide=sweepAim??magma??tremor??strikeRings
          const contacts=guide?.contacts.values()??(advance?.position&&[advance])
          if(contacts)for(const hit of contacts){
            const position=strikeAnchor(hit)
            if(!position)continue
            caption=cancelCaption(cancelBounds,screen(position),1.4*s,(strikeRings||advance)&&screen(hit.target))
            if(caption)break
          }
        }
      }
      cancelCast.classList.toggle('leftMark',leftMark)
      cancelCast.classList.toggle('upperCaption',caption==='top')
      cancelCast.classList.toggle('rimIcon',caption==='icon')
      cancelCast.classList.toggle('overEnemy',!!cancelBounds&&(
        caption||throwPoint&&covers(throwPoint,0)||game.heroes.some(v=>
          v.team!==player.team&&v.hp&&!v.retired&&!hidden.has(v)&&covers(v,s*.6))))
    }
    const bars=[],otherBars=[]
    let airbornePortraits,soldierIcons
    let crowdedCrystal
    const peek=game.input.camera?.hero?game.input.camera:null
    const watched=game.replay?game.input.spectator:peek||(player.hp?player:game.input.spectator)
    const stormOwner=game.replay||game.botPlayer?game.input.spectator??player:player
    const panelBounds=info?.update(marker,hidden,smiteAim,impact?.target)
    if(panelBounds)occupied.push(panelBounds)
    const order=game.input.order
    const engagement=order?.attackMove&&game.input.focus
    const preview=game.input.movePreview
    const selected=preview?preview.target:crosshair?crosshair.target:marker?.skill!=null?marker.target:
      portrait||engagement||lock||(order?.skill==null?order?.target:null)
    const selection=preview||crosshair?'Battle_bgHp_Select':'Battle_bgHp_Select2'
    guides(crosshair,ctx,screen,s,aspect)
    const pursuit=pursuitGuide(game,hidden)
    if(pursuit&&!pursuit.blocked)drawPursuit(ctx,screen,s,aspect,player,pursuit)
    if(order?.goal){
      const [gx,gy]=screen(order.goal)
      ring(gx,gy,s*(.65+.12*Math.sin(t*9)),order.attackMove?'#ffb44f':'#8fffea',2)
      ring(gx,gy,s*.22,order.attackMove?'#ffe2ab':'#c1fff1',2)
    }
    // Refresh basic reflection with the rings even on a paused clock.
    // A queued skill or a lock excluded by the active filter cannot trigger a basic hit.
    const reflection=marker?.skill==null&&!marker?.filtered&&counterWarning(game,marker?.engagement?.target??selected)
    const landingPlan=landingGuide(game,flashPoint,tower,pit)
    const pitAim=riverAim(game,pit,tempest??advance??charge??sweepAim?.plan)
    const bombLanding=flashPoint&&landingPlan&&player.bomb?.until>t&&game.settings.shotWarnings!==false
    if(bombLanding){
      ctx.save()
      ctx.setLineDash([6,4])
      ring(...screen(flashPoint),player.bomb.radius*s,'#ff8876',2)
      ctx.restore()
    }
    const markers=[]
    const drawWarnings=drawDefenses(t,reflection,threats,flight,timed,flashPoint,landingPlan,aimingFlash,spinAim,markers)
    const {unit:warning,boundary}=resetWarning(game,hidden)??{}
    function drawBoundary(edge,urgent){
      const [x,y]=screen(edge),r=edge.radius*s
      if(edge.cos==null)return ring(x,y,r,'#ffb451cb',2)
      const angle=Math.atan2(edge.dy,edge.dx),half=Math.acos(edge.cos)
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.ellipse(x,y,r,r*aspect,0,angle-half,angle+half)
      ctx.closePath()
      ctx.strokeStyle=urgent?'#ffb451cb':'#ffe8a378'
      ctx.lineWidth=urgent?2:1.5
      ctx.stroke()
    }
    for(const m of game.camps){
      if(m===warning&&boundary.cos!=null)continue
      if(pursuitDisplay(game,m)&&!hidden.has(m))drawBoundary(m.sector,false)
    }
    if(warning)drawBoundary(boundary,true)
    const campHint=nearbyCampHint(game,sight,hidden,desktop)
    if(campHint?.fraction)drawCampClock(ctx,...screen(campHint.point),s,aspect,campHint)
    const showHealth=game.settings.monsterHealth!=='hide'
    for(const u of game.units){
      if(hidden.has(u))continue
      const color=u.boss?'#edbaff':u.wild?'#f2ce81':u.buff?(u.buff==='azure'?'#63baff':'#ff8849'):u===player?'#a9ff6b':colors[u.team],small=u.kind==='minion'
      if(!u.hero)radar.marker(u,color)
      const pos=displayPoint(u),dx=pos.x-cx,dy=pos.y-cy
      const tapBody=!game.replay&&game.canFocus(u,hidden)&&rememberBody(u,dx,dy,small)
      const [baseX,baseY]=projection.project(dx,dy)
      if(baseX< -100||baseX>w+100||baseY< -100||baseY>h+140)continue
      const [x,y]=projection.plane(dx,dy)
      const missing=flat?!flat.actors.drawn.has(u):
        (u.skin&&!pools[u.skin])||(u.buff&&!models.has(u))
      const jumpHeight=u.halberd&&(missing||!models.get(u)?.leapRoot)?leapMarkerHeight(t-u.halberd.start):0
      if(missing){
        const [mx,my]=jumpHeight?projection.plane(dx,dy,jumpHeight):[x,y]
        if(u.hero&&portraits[u.hero.id].naturalWidth){
          const r=1.5*(insideFountain(u,u.team)&&u!==player?s*.63:s)
          if(jumpHeight){
            const [px,py]=projection.project(dx,dy,jumpHeight)
            airbornePortraits??=[]
            airbornePortraits.push({image:portraits[u.hero.id],px,py,r})
          }else drawPortrait(ctx,portraits[u.hero.id],mx,my,r)
        }else if(u.kind==='tower'||u.kind==='base'){
          // Match the APK emitter so the first bolt leaves the icon and
          // the target stays under the finger when the model arrives.
          const core=defenseCore(u),[px,py]=hudPoint(core,core.height)
          placeholder(ctx,u,px,py,s,color)
          if(!game.replay&&game.canFocus(u,hidden))rememberHit(u,px,py,structureRadius(u,s))
        }else if(flat&&small&&!u.vanguard){
          const r=s*(u.siege?1:.75)
          soldierIcons??=[]
          soldierIcons.push({u,x:mx,y:my-r*.55,r,color,tapBody})
        }else placeholder(ctx,u,mx,my,s,color)
      }
      if(u.hero&&t-u.levelAt<1.5&&!reduced.matches){
        drawLevel(x,y-elevation(u,t)*tilt*s,s,t-u.levelAt)
      }
      if(u.healPulse>t&&healBadge.naturalWidth){
        const life=(u.healPulse-t)/.46
        const hymn=fx.song&&!reduced.matches&&Math.abs(u.healPulse-.46-u.hymnPulse)<1e-6
        const frame=hymn&&fx.song.heal(frames.flight.time-u.hymnPulse)
        const size=Math.min(44,Math.max(25,1.8*s))*(frame?frame.width/3:1)
        ctx.save()
        ctx.globalAlpha=hymn?frame?.alpha??0:Math.min(1,2*life)
        ctx.drawImage(healBadge,x+.75*s,y-size-(1-life)*s,size,size)
        ctx.restore()
      }
      if(u.bomb)timeZone(occupied,u,u.bomb.radius??4,u.bomb.color,u.bomb.until,3,!(u===player&&(purifyAim||bombLanding)),bombClocks??=[])
      if(!fx.time&&u.flux?.until>t)ring(x,y,s*(2+.4*(u.flux.until-t)),'#6bf3ff',2)
      if(u.magma&&threats.ground?.zone.magma!==u.magma){
        const [mx,my]=screen(u.magma)
        ring(mx,my,magmaRadius*s,'#ffc35a',2)
        ring(mx,my,magmaMiddle*s,'#ffdf9466',1)
        ring(mx,my,magmaCenter*s,'#ffdf94aa',1)
        ring(mx,my,magmaRadius*s*(u.magma.end-t),'#ffe395',2)
      }
      if(u.tremor&&u===player&&tremor){
        const [cx,cy]=screen(tremor.center)
        ring(cx,cy,tremorRadius*s,'#ffbf57',2)
        ring(cx,cy,tremorCenter*s,'#ffe292',1.5)
        if(Math.hypot(x-cx,y-cy)>s*.3)ring(cx,cy,s*.32,'#fff4c4',2)
      }else if(u.tremor&&threats.ground?.zone.tremor!==u.tremor){
        const ally=u.team===player.team
        ring(x,y,tremorRadius*s,ally?'#ffb64d':'#ff5252',fx.slam?1:2)
        ring(x,y,tremorCenter*s,ally?'#ffdf94':'#ff9684',1)
      }
      if(!fx.arthur&&u.holyMark?.until>t)ring(x,y,2.35*s,'#ffd572',2.5)
      if(u===player&&u.charge>t&&!range)ring(x,y,chargeReach*s,'#ffdb8366',1.5)
      if(u.mechSpin?.count<spinTicks){
        const ally=u.team===player.team
        const winding=t<u.mechSpin.start+spinStart
        ring(x,y,spinRadius*s,ally?'#7af5ffae':'#ff735ed9',winding?1:2)
      }
      if(u.mechJump)ring(...screen(u.mechJump),slamRadius*s,'#ffda84aa',1.5)
      if(!fx.arthur&&u.whirlUntil>t)ring(x,y,shape(u.hero,1).reach*s,'#ffdb8399',1.5)
      if((!fx.crystals||!u.hero)&&u.azure>t)ring(x,y,1.8*s,'#3298ff',3)
      if((!fx.crystals||!u.hero)&&u.crimson>t)ring(x,y,2*s,'#ff5827',3)
      if(u.tempest)ring(x,y,2.5*s,'#95e8ff',2)
      if(game.input.inspectAura&&player.auraSource&&u.auraSource===player.auraSource){
        const color=u.auraDefense?'#83ebff':'#ffafcc'
        if(u===player.auraSource){
          ctx.save()
          ctx.setLineDash([7,4])
          ring(x,y,roamRange*s,color,2)
          ctx.restore()
        }else ring(x,y,1.45*s,color,2)
      }
      if(awakened(u,t)){
        const r=2.15*s,selected=u===(game.input.spectator??player)
        const charging=selected&&u.stormBolt>t+1e-8
        ring(x,y,r,charging?'#83cbe56e':'#95e8ff',2)
        if(charging&&u.stormBolt+1e-8<u.stormUntil){
          const f=Math.max(0,1-(u.stormBolt-t)/boltInterval)
          ctx.beginPath()
          ctx.ellipse(x,y,r,r*aspect,0,-Math.PI/2,(2*f-.5)*Math.PI)
          ctx.lineWidth=2.5;ctx.strokeStyle='#e3fcff';ctx.stroke()
        }
        if(u===player&&game.input.inspectStorm){
          ctx.save()
          ctx.setLineDash([6,4])
          ring(x,y,boltRange*s,'#a5ebffda',2)
          ctx.restore()
        }
      }
      const shielded=shieldTotal(u,t)>0||u.veil>0
      if(u!==player&&shielded&&(!drawShields||!u.hero&&u.kind!=='tower'))ring(x,y,1.65*s,'#9bfaff',2)
      // Full-health allies crowd the player's badge as the formation arrives.
      // Restore their bars as they leave, take damage or become selected.
      if(u.hero&&u!==player&&u.team===player.team&&u.hp===u.max&&u!==selected&&
        u!==watched&&u!==game.input.spectator&&insideFountain(u,u.team)&&insideFountain(player,u.team))continue
      if(u.wild?.small&&u.hp===u.max&&!u.aggro&&!u.returning&&u!==smiteFocus)continue
      const width=u.boss?Math.max(94,Math.min(160,s*8)):u.wild?(u.wild.small?1.45:2.45)*s:barWidth()
      // Clear the Dark Tyrant's crest at the top of the slam windup.
      const bossHeight=u===game.storm?7.1:u.buff==='tyrant'&&u.dark?7.5:6.4
      // Float tips the golem's crest above its resting silhouette.
      const lift=renderer&&!u.hero&&u.launchedUntil>t?elevation(u,t)*(1+(u.kind==='golem'?.64/tilt:0)):0
      const labelHeight=(u.boss?bossHeight:u.shadowVanguard?(u.flight?5.7:4.6):u.vanguard?3.3:u===game.sprite?2:u.sideObjective?3.25:u.wild?(u.wild.small?1.25:2.25):small?(u.siege||u.super?2.1:1.4):u.buff?3.2:u.hero?barHeight(u.hero.id):4.15)/tilt
      const [anchorX,anchorY]=projection.project(dx,dy,labelHeight+lift)
      if(u.hero){
        // Keep the ground marker in place while the health bar follows the leap.
        const root=(u.halberd||u.excalibur||u.dianMotion&&u.action==='Spell3')&&models.get(u)?.leapRoot
        const head=u.mechJump&&models.get(u)?.mechHead
        const rider=(u.nimbus||u.leap||models.get(u)?.last==='Home_Stop')&&models.get(u)?.rider
        const height=jumpHeight||(rider?Math.max(0,rider.matrixWorld.elements[13]-1):head?Math.max(0,head.matrixWorld.elements[13]-.75):root?Math.max(0,root.position.y-1)*1.25:elevation(u,t))
        const [x,headY]=height?projection.project(dx,dy,labelHeight+height):[anchorX,anchorY]
        drawControlParticle(hud,u,t,x,headY-8,s,reduced.matches)
        // The idle rig is already visible while its combat clips load.
        // Keep using its bones through promotion to the full moveset.
        let body
        if(missing){
          const [px,py]=jumpHeight?projection.project(dx,dy,jumpHeight):[x,y]
          body={u,left:px-s,right:px+s,top:py-s,bottom:py+s}
        }else body=heroBounds(u,models.get(u)??arrivals.get(u),hudPoint,s)
        // The effects pass keeps a wide margin around the camera. Don't
        // let a cluster outside it pack detached touch targets back onto
        // the map. Keep partial models and airborne heroes at the edge.
        if(!desktop){
          const radius=1.5*s
          if(baseY< -radius&&(!body||body.bottom<0)||
            headY>h+radius&&(!body||body.top>h)||
            Math.max(baseX,x)< -radius&&(!body||body.right<0)||
            Math.min(baseX,x)>w+radius&&(!body||body.left>w))continue
        }
        const timer=fx.time&&overheadTimer(u,frames.flight.time,width)
        const cover=u===(game.replay?game.input.spectator:player)?coverStatus(game,u):null
        const casting=castTimer(u,t,reduced.matches?t:frames.flight.time)
        const screenBottom=!desktop&&baseX>=0&&baseX<=w&&baseY>=0&&baseY<=h?h:Infinity
        const meteors=stormOwner?.meteorUntil>t?meteorTally(game,stormOwner,u):undefined
        // Canvas sprites have no projected head joints. Keep camp
        // captions clear of the center of their painted silhouette.
        const campBody=flat?{left:baseX-.6*s,right:baseX+.6*s,top:headY,bottom:baseY+.4*s}:body
        bars.push({u,x,body,campBody,timer,cover,casting,screenBottom,meteors,impact:u===player?flight?.impact:null,
          timing:u===player?timing:null,
          // A persistent lock needs the same clear strip whether acquired
          // through the bar, a portrait or a precision attack.
          barLock:u===lock,
          channel:!!u.teleport||game.portal.channel?.u===u,y:headY-8,width,selection:u===selected&&selection})
        continue
      }
      const b=unitBar(game,u,anchorX,anchorY-8,Math.max(.32,width/186),width,
        u===selected&&selection,threatIcon(u,player,t))
      // Layout and paint must agree on which narrow fills signal a last hit.
      if(small&&game.settings.lastHitHints!==false&&b.x+b.right>=0&&b.x-b.left<=w&&b.y+b.below>=0&&b.y-b.above<=h)
        b.finish=lastHitHint(game,u,lanePreviews)
      // Reuse the projected tap center even when last-hit hints are off
      // or incoming damage has just removed the white fill.
      if(small&&tapBody&&!u.vanguard&&u.hp<u.max){
        const {x,y}=tapBody,r=s*(u.siege||u.super?1:.75)
        b.laneBody={x,y,left:x-r,right:x+r,top:y-r,bottom:y+r}
        b.farming=game.input.attack&&game.input.attackMode==='minion'
      }
      if(u===smiteFocus)markSmiteBar(b,smiteAim||smiteIdle)
      if(b.style?.guard&&(u.kind==='tower'||models.get(u)?.visible)){
        // The objective banner makes room for a visible emitter.
        const core=defenseCore(u),[px,py]=hudPoint(core,core.height)
        const radius=s*(u.kind==='base'?1.18:.61)
        b.core={left:px-radius,right:px+radius,top:py-radius,bottom:py+radius}
        b.body={left:Math.min(px,baseX)-radius,right:Math.max(px,baseX)+radius,
          top:py-radius,bottom:baseY+radius}
      }
      if(small||u.wild)drawControlParticle(hud,u,t,anchorX,anchorY-8,s,reduced.matches)
      if(u.boss){
        b.attribute=attributes.prepare(b,player,t,w,b.threat)
        const a=b.attribute
        if(a){
          b.left=Math.max(b.left,-a.left)
          b.right=Math.max(b.right,a.right)
          b.above=Math.max(b.above,-a.top)
          b.below=Math.max(b.below,a.bottom)
        }
      }
      if(b.style?.guard&&(u.stun>t||u.fortifiedUntil>t)&&sight.sees(u)){
        // Size the text first so the reserved space covers both Disrupt timers.
        b.labels=[]
        hud.font='bold 12px HoK'
        const timer=(label,until,color)=>{
          const time=until-t<1?impactCountdown(until,t):secondsLeft(until,t)+'s'
          const text=label+' · '+time
          const half=hud.measureText(text).width/2+3
          b.labelHalf=Math.max(b.labelHalf||0,half)
          b.left=Math.max(b.left,half)
          b.right=Math.max(b.right,half)
          b.labels.push({text,color})
        }
        if(u.stun>t)timer('Disabled',u.stun,'#ffd1b3')
        if(u.fortifiedUntil>t)timer('Fortified',u.fortifiedUntil,'#ffdf91')
        b.above+=towerLabelHeight*b.labels.length+3
      }
      if(u.buff){
        if(u.returning||u===warning){
          b.reset=true
          b.left=Math.max(b.left,b.width/2+22)
          b.above=Math.max(b.above,6)
          b.below=Math.max(b.below,12)
          b.label=u.returning?'Resetting':showHealth?'Near reset · '+Math.ceil(u.hp):'Near reset'
        }else if(!u.wild?.small){
          const name=u.boss?bossName(u):u.wild?u.wild.name:(u.buff==='azure'?'Azure':'Crimson')+' Golem'
          b.label=showHealth?name+' · '+Math.ceil(u.hp):name
        }else if(showHealth&&!(u.stun>t))b.label=String(Math.ceil(u.hp))
        b.smite=monsterSmite(game,u,sight)
        if(b.smite&&!b.smite.ally){
          if(smiteAim?.target===u)b.smite.aimed=true
          const marked=smiteAim||smiteIdle
          if(marked?.target===u)b.smite.projected=marked.window?.remaining
        }
        if(b.smite?.ally)b.smiteLabel='Ally Smite'+(showHealth?' · '+b.smite.damage:'')
        if(b.label){
          hud.font='bold 12px HoK'
          let half=Math.max(hud.measureText(b.label).width,b.smiteLabel?hud.measureText(b.smiteLabel).width:0)/2+3
          if(!desktop&&!b.reset&&!u.boss&&!b.smiteLabel){
            b.labelX=campLabelX(b,half,w,barControls)
            if(b.labelX==null&&showHealth&&!u.wild?.small){
              b.label=String(Math.ceil(u.hp))
              half=hud.measureText(b.label).width/2+3
              b.labelX=campLabelX(b,half,w,barControls)
            }
            if(b.labelX==null)b.label=null
          }
          if(b.label){
            b.left=Math.max(b.left,half)
            b.right=Math.max(b.right,half)
            if(!b.reset&&!u.boss&&!b.smiteLabel&&!b.sword&&!u.bomb)b.campHalf=half
            b.above+=b.smiteLabel?30:16
          }
        }
      }
      if(fx.time&&u.bomb){
        b.timer=overheadTimer(u,frames.flight.time,b.width)
        if(b.timer){
          b.above+=b.timer.height
          b.left=Math.max(b.left,b.timer.size)
          b.right=Math.max(b.right,b.timer.size)
        }
      }
      if(u.kind==='tower')b.baseY=baseY
      if(u.boss||u.kind==='base')fitBossBar(b,baseY,w,h,barControls,strip)
      if(u.kind==='base'&&baseX>=0&&baseX<=w&&baseY>0&&baseY<h&&!b.labels&&
         barControls.some(r=>r.left<b.x+b.right&&r.right>b.x-b.left&&r.top<b.y+b.below&&r.bottom>b.y-b.above))
        crowdedCrystal={b,baseX,baseY}
      otherBars.push(b)
    }
    function markHero(v,strong){
      const color=strong?'#ffda72':'#a3ffb7',thickness=strong?3:2
      // Canvas uses round portraits while the actor is streaming.
      // Follow the portrait rim until the model can stand on the ring.
      if(flat&&!flat.actors.drawn.has(v)){
        const size=insideFountain(v,v.team)?.63:1
        ctx.beginPath()
        ctx.arc(...screen(v),1.5*size*s,0,Math.PI*2)
        ctx.strokeStyle=color;ctx.lineWidth=thickness;ctx.stroke()
      }else ring(...screen(v),s*(strong?1.6:1.25),color,thickness)
    }
    if(scan){
      ctx.save()
      ctx.setLineDash([6,5])
      ring(...screen(scan.center),s*scan.radius,'#9ffff7',1.5)
      ctx.restore()
      for(const v of scan.pool){
        if(blastAim?.contacts.has(v))continue
        if(v.hero)markHero(v,false)
        else ring(...screen(v),s*.85,'#a3ffb7',1.5)
      }
      for(const {target,p,inside} of scan.trails){
        if(!blastAim?.trails.some(path=>path.target===target))markStride(target,p,inside)
      }
    }
    if(brand?.miss)markStride(brand.miss.target,brand.miss.p,false)
    if(brand)for(const {target,p} of brand.path)markStride(target,p,true)
    if(advance?.misses)for(const {target,p} of advance.misses)markStride(target,p,false)
    if(advance?.target&&advance.path.point)markStride(advance.target,advance.path.point,true)
    if(castCenter)markStride(player,castCenter,true)
    if(leap?.release)markStride(leap.target,leap.release,false)
    if(vault?.miss)markStride(vault.target,vault.miss,false)
    else if(vault?.track||vault?.rider||vault?.dash)markStride(vault.target,vault.impact,true)
    const trails=shotGuide?.trails||judgment?.trails||leapHit?.trails||sweepAim?.trails||tempest?.trails||whirl?.trails||iceAim?.trails||blastAim?.trails||magma?.trails||tremor?.trails||charge?.trails
    if(trails)for(const {target,p,inside} of trails)markStride(target,p,inside)
    if(strikeTimer&&strikeTimer.point!==strikeTimer.target)
      markStride(strikeTimer.target,strikeTimer.point,!strikeTimer.miss)
    if(iceAim&&(game.settings.groupAim||game.settings.leadAim)){
      for(const hit of iceAim.contacts)if(hit.inside&&!hit.position)markHero(hit.target,hit.target===game.input.castTarget)
    }
    if(!iceAim&&!blastAim&&groundAim&&(game.settings.groupAim||game.settings.leadAim)&&groundSpell(player.hero,spec))
      areaHighlights(game,spec,previewCenter(game,spec,aim),hidden,markHero,markStride)
    if(soul||aim&&!game.input.cancel&&!game.input.castError&&!game.replay&&player.hp&&
        game.settings.groupAim&&spec!==souleaterBox){
      // Flash moves the origin of Impaling Thrust while preserving
      // its facing. A claw cast with Flash turns at its destination below.
      const slash=player.halberdSlash
      const blink=slash&&!slash.sweep&&spec===shape(player.hero,3,'flash')&&areas?.[0]?.point
      const area=strikeArea(player,blink?shape(player.hero,0):spec)
      if(roaring){
        for(const {target,position,blocked} of roaring.contacts.values())
          if(target.hero&&!position&&!blocked)markHero(target,target===game.input.castTarget)
      }else if(soul||area&&!smashPlan&&!moon&&!halberd){
        const {targets}=soul??strikePreview(game,area,blink?slash.dir:aim,e=>hidden.has(e),blink||undefined)
        if(soul)for(const {target,p,inside} of soul.trails)markStride(target,p,inside)
        for(const e of targets){
          if(e.hero)markHero(e,e===(soul?soul.target:game.input.castTarget))
          else ring(...screen(e),.9*s,'#97ffea',1.5)
        }
        if(soul?.souls){
          const [x,y]=hudPoint(soul.origin)
          const taken=occupied.concat(barControls)
          for(const e of targets){
            const [cx,cy]=hudPoint(e)
            taken.push({left:cx-s,right:cx+s,top:cy-2*s,bottom:cy+s})
          }
          hud.save()
          hud.font='bold 12px HoK'
          hud.textAlign='center'
          hud.textBaseline='middle'
          if(x>=0&&x<=w&&y>=0&&y<=h)
            aimMarker(hud,x,y+s*1.45,soul.label,
              '#97ffea',w,h,taken)
          hud.restore()
        }
      }
    }
    thunder?.(game,screen,s,aspect,hidden,!!fx.echo,frames.flight)
    fire?.draw(game,screen,s,aspect,hidden,!!fx.fire,frames.flight,reduced.matches)
    // Keep airborne and health labels above the falling stars and petals.
    for(const f of game.fx){
      if(f.kind==='formation'&&t-f.start<formationEnd-formationWarning-1e-8&&sight.sees(f.p)){
        const pulse=(t-f.start)/formationInterval
        ring(...screen(f.p),s*f.r,f.color)
        if(fx.garuda)continue
        for(let k=0;k<10;k++){
          const phase=pulse+k*.037,angle=k*2.4+Math.floor(phase)
          const r=f.r*Math.sqrt(k/10),height=5*(1-phase%1)
          drawShaft({x:f.p.x+r*Math.cos(angle),y:f.p.y+r*Math.sin(angle)},.12,1,s*1.35,false,height)
        }
      }
      if(f.kind!=='whirlwind'&&f.kind!=='meteor')continue
      if(f.kind==='meteor'){
        if(!fallingMeteor(f,t)||hidden.has(f.target)||!sight.sees(f.target))continue
        if(f.target.hero&&f.owner&&(f.owner===stormOwner||!game.replay&&f.target===player&&
            game.settings.shotWarnings!==false&&meteorContact(game,player,f))){
          const [x,y]=screen(f.target),r=1.3*s
          const left=1-(t-f.start)/f.duration
          ring(x,y,r,'#311530b3',4)
          ctx.beginPath()
          ctx.ellipse(x,y,r,r*aspect,0,-Math.PI/2,(2*left-.5)*Math.PI)
          ctx.lineWidth=2.5
          ctx.strokeStyle=f.owner===stormOwner?'#ffe389':'#ff786a'
          ctx.stroke()
        }
      }else if(!sight.sees(f.p))continue
      const a=(t-f.start)/f.duration
      ctx.save()
      if(f.kind==='whirlwind'){
        // Keep the danger boundary on the ground until the last possible
        // hit. The petals and flower can outlive the collision field.
        if(!f.active||t-f.start<windActive){
          ctx.globalAlpha=f.active?Math.max(0,1-(t-f.start)/windActive):1
          const hostile=f.team!=null&&f.team!==player.team
          ring(...screen(f.p),s*f.r,hostile?'#ff6359':f.color,hostile?2:1.5)
        }
      }
      if(f.kind==='meteor'&&!fx.qiao?.meteor&&!reduced.matches&&meteor.naturalWidth){
        const [tx,ty]=screen(f.target,1)
        ctx.save()
        ctx.globalCompositeOperation='lighter'
        for(let j=7;j>=0;j--){
          const remaining=1-a+j*.035,r=s*(1.45-j*.14)
          ctx.globalAlpha=1-j*.12
          ctx.drawImage(meteor,tx-r,ty-remaining*9*s-r,r*2,r*2)
        }
        ctx.restore()
      }
      ctx.restore()
    }
    for(const orb of game.campHeals)
      drawCampHeal(hud,orb,frames.flight.time,s,screen,sight,hidden,game.settings.quality==='eco',reduced.matches)
    const edges=ending==null?edgeEnemies(game,hidden,hudPoint,w,h,lock):[]
    // A hero just below the camera can still project a detached HP bar over the HUD.
    if(stealth)for(const b of bars)stealth.prepare(b)
    if(will)for(const b of bars)will.prepare(b)
    const visibleBars=edges.length?bars.filter(b=>!edges.some(e=>e.u===b.u)):bars
    const packed=desktop&&w<h&&panelBounds&&visibleBars.length>2&&visibleBars.some(b=>
      b.u.team!==player.team&&b.y>h*.15&&b.y<h*.48)
    // A lunging hero can end directly beneath its own HP bar.
    // Reserve the contact ring before fitting the selected dial.
    if(pierce&&pierce!==sling)for(const {target,p} of pierce.contacts){
      if(!target.hero||!p||!strikeDash(target))continue
      const [x,y]=hudPoint(p),r=1.6*s
      occupied.push({left:x-r-2,right:x+r+2,top:y-r*aspect-2,bottom:y+r*aspect+2,pierceTip:target})
    }
    if(markers.length)occupied.push(...markers)
    // The caster can follow the carrier in unit order. Wait for
    // every visible body before reserving a spot for the ground timer.
    if(bombClocks)for(const {center,radius,until,size} of bombClocks)
      drawTimeCaption(occupied,center,radius,until,size,visibleBars)
    const startBars=occupied.length
    const sorted=placeBars(visibleBars,player,t,occupied,game.settings.heroNames,strip,w,watched,barControls,attributes,otherBars)
    // A damage penalty can fill the last row below teammate portraits.
    // Fit a smaller crystal bar in the gap beside the hero's HP.
    if(crowdedCrystal){
      const {b,baseX,baseY}=crowdedCrystal
      const small=unitBar(game,b.u,baseX,b.y,.18,b.width,b.selection,b.threat)
      // Keep the compact bar beside the hero when repair starts. The
      // rate fits below it, clear of the status row above the crystal.
      const extra=small.repair?repairLabelHeight:0
      if(extra){
        small.repairBelow=true
        small.above-=extra
        small.below+=extra
      }
      const safe={left:Math.max(0,baseX-small.left-24),right:Math.min(w,baseX+small.right+24),
        top:Math.max(2,b.y-b.above),bottom:Math.min(h,baseY+16+extra)}
      const slot=topSlot(safe,occupied.concat(barControls),small.left+small.right,small.above+small.below,
        baseX-small.left,0,{gap:1,depth:1})
      if(slot)Object.assign(b,small,{x:slot.left+small.left,y:slot.top+small.above})
    }
    // The empty team alert keeps a fixed slot through a drag. Only
    // borrow it for an otherwise hidden plate, never over a live alert.
    for(const b of otherBars)if(b.baseY!=null)fitTowerBar(game,b,w,h,barControls,occupied,spare)
    fitCombatBars(sorted,otherBars,occupied,barControls,strip,w,h,reduced.matches||game.replay?null:barOffsets,frames.flight.time,game.time)
    // Moving a control badge beside its hero can open the last row
    // between the effect strip and a tower at the screen edge.
    if(sorted.some(b=>b.sideStatus))for(const b of otherBars){
      if(b.baseY!=null&&(b.x-b.left<2||b.x+b.right>w-2))
        fitTowerBar(game,b,w,h,barControls,occupied,spare)
    }
    // Include detached hero badges when fitting the next touch meter.
    heroBars.length=0
    for(let i=startBars;i<occupied.length;i++)heroBars.push(occupied[i])
    placeUnitBars(otherBars,occupied,w,h)
    fitCampThreats(otherBars,sorted,occupied,barControls,w,h)
    if(soldierIcons){
      const fixed=soldierObstacles(sorted,otherBars,occupied,barControls)
      const playerBody=sorted.find(b=>b.u===player)?.body
      for(const {u,x,y,r,color,tapBody} of soldierIcons){
        const check=tapBody?(px,py)=>pickEnemy(px,py,true)?.u===u:null
        const icon=soldierMarker(x,y,r,fixed,w,h,check,u.team===player.team?playerBody:null)
        placeholder(ctx,u,icon.x,icon.y,s,color,icon)
        fixed.push({left:icon.x-icon.r,right:icon.x+icon.r,top:icon.y-icon.r,bottom:icon.y+icon.r})
      }
    }
    if(airbornePortraits)for(const {image,px,py,r} of airbornePortraits){
      const face=leapPortrait(px,py,r,occupied.concat(barControls),w,h)
      const radius=face.width/2
      drawPortrait(hud,image,face.left+radius,face.top+radius,radius)
      occupied.push(face)
    }
    // Tower and river warnings can mark different points on one dash.
    function landingBox(plan){
      if(!plan)return
      const [x,y]=hudPoint(plan.point)
      return {left:x-s-2,right:x+s+2,top:y-s*aspect-2,bottom:y+s*aspect+2}
    }
    const pitRing=landingBox(pitAim),landingRing=landingBox(landingPlan)
    fitCampCaptions(otherBars,sorted,occupied,barControls,w,pitRing,landingRing,h)
    // Keep a landscape countdown off a projected contact, even on
    // the first frame when the new caption has not been measured yet.
    flightLayout=player.nimbus&&markers.length&&w>h?{bars:sorted,occupied:occupied.slice()}:null
    if(!desktop&&w>h&&(strikeRings||advance?.position))for(const hit of strikeRings?strikeRings.contacts.values():[advance]){
      const position=strikeAnchor(hit)
      if(!position)continue
      const [x,y]=hudPoint(position),r=1.4*s+2
      flightLayout??={bars:sorted,occupied:occupied.slice(),aim:true}
      flightLayout.occupied.push({left:x-r,right:x+r,top:y-r*aspect,bottom:y+r*aspect,strideTip:true})
    }
    placeCaption(sorted,flightLayout?.occupied??occupied)
    // Alerts paint last. Place them around the actual health bars and
    // reserve their space before hit directions, signals and labels.
    const edgeSlots=placeEdges(root,edges,w,h,safeField,barControls,occupied)
    for(const {x,y,r} of edgeSlots)occupied.push({left:x-r,right:x+r,top:y-r,bottom:y+r})
    drawHitDirections(hud,hudPoint,s,aspect,reduced.matches,occupied)
    structureBars.length=0
    for(const b of otherBars)if(b.style?.guard&&b.bounds)structureBars.push(b.bounds)
    const earlyStrides=pendingStrides
    pendingStrides=null
    for(const {v,p,inside} of earlyStrides)markStride(v,p,inside)
    for(const b of otherBars){
      if(!b.bounds)continue
      const {x,y:barY,width,timer,labels}=b,ctx=hud
      drawHealth(ctx,b,iceAim?.wave.get(b.u)??blastAim?.contacts.get(b.u))
      if(timer)fx.time.timer(ctx,timer,x,b.bounds.top,reduced.matches)
      if(b.attribute)attributes.draw(ctx,b)
      if(labels){
        const x=b.timerX??b.x
        ctx.save()
        ctx.font='bold 12px HoK';ctx.textAlign='center'
        ctx.lineWidth=3;ctx.strokeStyle='#071328';ctx.lineJoin='round'
        // Snap both baselines together, rounding toward the frame so
        // the top line stays inside its reserved area at any scale.
        let row=Math.ceil(barY-b.style.top*b.scale-5)
        for(const {text,color} of labels){
          ctx.fillStyle=color
          ctx.strokeText(text,x,row);ctx.fillText(text,x,row)
          row-=towerLabelHeight
        }
        ctx.restore()
      }
      if(b.repair){
        ctx.font='bold 12px HoK';ctx.textAlign='center';ctx.fillStyle='#91ffb3'
        const row=b.repairBelow?b.bounds.bottom-5:barY-b.style.top*b.scale-5
        ctx.fillText('+'+repairRate+' HP/s',x,row)
      }
      if(b.label){
        if(b.reset)bar(ctx,'Battle_Monster_Escape',x-width/2-21,barY-6,19,18)
        ctx.save()
        ctx.font='bold 12px HoK';ctx.textAlign='center';ctx.fillStyle=b.reset?'#ffdb8b':'white'
        const row=b.labelY??(b.bounds.top+(timer?.height??0)+12)
        ctx.fillText(b.label,b.labelX??x,row)
        if(b.smiteLabel){
          ctx.fillStyle=b.smite.lethal?'#ffde7c':'#83efff'
          ctx.fillText(b.smiteLabel,x,row+14)
        }
        ctx.restore()
      }
    }
    if(player.autoPurchase&&player.hp){
      const owner=sorted.find(b=>b.u===player)
      if(owner)drawPurchase?.(player.autoPurchase,t,owner,occupied,w,h,{shopRight,shopBottom,controls:barControls,heroes:sorted})
    }
    if(desktop){
      const crowded=sorted.some(b=>b.u.team!==player.team&&Math.abs(b.x-w/2)<w*.17&&b.y>h*.12&&b.y<h*.32)||
        w>h&&otherBars.some(b=>(b.core||b.label)&&Math.abs((b.labelX??b.x)-w/2)<180&&(
          b.core&&b.core.bottom>h*.2&&b.core.top<h*.2+34||
          b.bounds&&b.bounds.bottom>h*.2&&b.bounds.top<h*.2+34))
      root.classList.toggle('crowded',crowded)
      // The compact status banner normally sits just above the bars. Move it
      // below the fight when it would cover a name or level-up banner.
      const names=game.settings.heroNames
      // On portrait phones the notice also clears the quick-buy row.
      const levelLimit=h*.29+38+(w<h?20:0)
      root.classList.toggle('namesCrowded',!!packed||sorted.some(b=>
        (b.levelBanner||!b.hideName&&(names==='all'||names==='enemy'&&b.u.team!==player.team))&&
        Math.abs(b.x-w/2)<Math.min(190,w*.48)&&b.y>h*.11&&b.y<(b.levelBanner?levelLimit:h*.29+28)))
      if(stealth||will)root.classList.toggle('shadowCrowded',sorted.some(b=>(b.warning||b.will)&&
        Math.abs((b.willX??b.x)-w/2)<Math.min(190,w*.48)&&b.y-(b.warningTop??b.willTop)<h*.3&&
        b.y-(b.willTop??b.warningTop)+(b.will?.size??b.warningSize)>h*.1))
    }
    root.classList.toggle('leaping',!!player.leap||!!player.halberd||!!player.excalibur||!!player.dianMotion&&player.action==='Spell3'||player.beam>t&&h<420)
    for(const b of sorted){
      const ctx=hud
      const impactHit=longShot?.target===b.u?longShot.forecast:longShot?.splash?.get(b.u)??blast?.splash.get(b.u)
      const boltHit=vaultHit?.remaining!=null&&vault.target===b.u?vaultHit:undefined
      const bladeHit=brand?.path.find(hit=>hit.target===b.u&&hit.remaining!=null)
      const dashHit=advance?.target===b.u?advance:sweepAim?.contacts.get(b.u)??tempest?.contacts.get(b.u)??whirl?.contacts.get(b.u)
      const charged=strikeTimer?.target===b.u?strikeTimer.forecast:undefined
      drawHealth(ctx,b,impactHit??boltHit??bladeHit??dashHit??charged??leapHit?.splash?.get(b.u)??blastAim?.contacts.get(b.u)??finishers?.find(hit=>hit.target===b.u))
      if(b.timer)fx.time.timer(ctx,b.timer,b.x,b.y-b.timerTop,reduced.matches)
      attributes.draw(ctx,b)
      will?.draw(ctx,b)
      stealth?.draw(ctx,b)
    }
    if(fire)for(const b of sorted){
      if(b.u.hp&&b.u.burningUntil>t&&!hidden.has(b.u))
        fire.burning(hud,b.u,t,hudPoint,s,b.bounds,occupied,barControls,w,h)
    }
    radar.frame(cx,cy,w/s,h/s/aspect,shotGuide,renderer&&projection.bounds,flightRoute)
    for(const u of game.heroes)if(u!==player&&u!==game.input.spectator&&!hidden.has(u))radar.marker(u,colors[u.team])
    if(game.input.spectator?.hp&&!hidden.has(game.input.spectator))radar.marker(game.input.spectator,"#ffe398")
    if(player.hp&&!hidden.has(player)&&game.input.spectator!==player)radar.marker(player,'#b2ff65')
    radar.spiritHolds()
    radar.blast(longShot)
    radar.signal(hud,hudPoint,sorted,occupied,w,h)
    for(const f of game.fx){
      ctx.globalAlpha=1
      if(f.mapHit)radar.struck(f)
      if(f.portalArrival)radar.arrival(f)
      if(f.kind==='defenseImpact'){
        const image=f.team===player.team?blueImpact:redImpact
        if(!reduced.matches&&sight.sees(f.p)){
          if(f.tower&&drawTowerHit){
            drawTowerHit(...screen(f.p,1),s*f.r/2.5,t-f.start,f.start*2*Math.PI)
            continue
          }
          if(!image.naturalWidth)continue
          const age=(t-f.start)/f.duration
          const [x,y]=screen(f.p,1),size=s*f.r*(.65+.65*age)
          ctx.save()
          ctx.globalAlpha=1-age
          ctx.drawImage(image,x-size/2,y-size/2,size,size)
          ctx.restore()
        }
        continue
      }
      if(f.monkey==='slam'&&(fx.wukong||t-f.start>=.5))continue
      if(f.portalArrival&&(fx.portal||!sight.sees(f.p)))continue
      if(f.kind==='bolt'&&fx.lightning)continue
      if(f.buffSpell&&(f.buffSpell==='cleanse'?fx.cleanse:fx.buffs))continue
      if(f.areaSpell&&fx.area)continue
      if(f.kind==='healing'){
        if(!fx.healing&&pulseVisible(f,hidden)){
          const age=(t-f.start)/f.duration
          ring(...screen(f.target),s*f.r*(.6+.4*age),f.color,2)
        }
        continue
      }
      if(f.kind==='flash'){
        if(drawFlash&&t>=f.start&&sight.sees(f.p))drawFlash(f,t-f.start,screen,s,reduced.matches)
        continue
      }
      if(f.kind==='smite'){
        const age=(t-f.start)/.28
        if(!fx.smite&&age<1&&sight.sees(f.p)){
          ctx.save()
          ctx.globalAlpha=1-age
          ring(...screen(f.p,1),f.r*s*(.45+age*.55),f.color,4)
          ctx.restore()
        }
        continue
      }
      if(f.kind==='contact'||f.kind==='campSwipe'||f.kind==='flameHit'||f.mech&&fx.mech||f.kind==='heartHit'||f.kind==='soulFade'||f.flower&&fx.qiao)continue
      if(f.kind==='yuHit'){
        if(!fx.yu&&t-f.start<.18&&!fx.contacts?.ready.has(f.contactKey)&&sight.sees(f.p))ring(...screen(f.p),s*f.r,f.color,2)
        continue
      }
      if(f.kind==='earworm'){
        if(!fx.song&&sight.sees(f.p)){
          const age=(t-f.start)/f.duration
          ring(...screen(f.p),s*f.r*(.5+age),'#7effce',2)
        }
        continue
      }
      if((f.cannon||f.ordnance&&f.kind==='ring')&&fx.luban)continue
      if(f.kind==='barrageEnd'||(f.scatter||f.blessing)&&fx.garuda)continue
      if(f.timeSpell&&fx.time)continue
      if(f.gao&&fx.gao)continue
      if(f.dian&&fx.dian)continue
      if(f.halberd&&fx.halberd)continue
      if(f.arthur||f.slam||f.kaizer&&fx.kaizer)continue
      if(f.kind==='spear'||f.kind==='formation'||f.kind==='whirlwind'||f.kind==='meteor')continue
      if(f.kind==='gold'||f.kind==='number')continue
      if(!sight.sees(f.p)&&(f.kind==='sector'||!sight.sees(f.end)))continue
      const a=(t-f.start)/f.duration
      if(f.solar==='aim'||f.solar==='strike'){
        // Keep both hit boundaries readable while Canvas streams the meshes.
        if(!fx.bow){
          const [x,y]=screen(f.p,0)
          const tint=f.team!=null&&f.team!==player.team?'#ff5040':'#ffb948'
          ctx.globalAlpha=f.solar==='aim'?.9:1-a
          ring(x,y,f.r*s,tint,2)
          if(f.solar==='aim')ring(x,y,afterglow.inner*s,tint,1.5)
        }
        continue
      }
      const [x,y]=screen(f.p,f.height??1)
      ctx.globalAlpha=1-a
      if(f.kind==='bladeSweep'){
        if(!fx.kaizer&&kaizerSprites){
          ctx.save()
          ctx.translate(...screen(f.end,1))
          ctx.scale(s,s*aspect)
          ctx.rotate(Math.atan2(f.p.y-f.end.y,f.p.x-f.end.x))
          ctx.drawImage(kaizerSprites[0],-2,-2,4,4)
          ctx.restore()
        }
        continue
      }
      if(f.kaizer&&kaizerSprites){
        const swing=f.kind==='line'
        const r=swing?Math.hypot(f.end.x-f.p.x,f.end.y-f.p.y):1.75*f.r*(.55+.45*Math.sin(a*Math.PI/2))
        ctx.save()
        ctx.translate(...screen(f.p,swing?1:0))
        ctx.scale(s,s*aspect)
        if(swing)ctx.rotate(Math.atan2(f.end.y-f.p.y,f.end.x-f.p.x))
        ctx.drawImage(kaizerSprites[swing?0:1],-r,-r,2*r,2*r)
        ctx.restore()
        continue
      }
      if(!fx.divine&&f.kind==='featherRelease')ring(x,y,s*(.5+a),f.color,2)
      if(!fx.divine&&f.kind==='fist'&&!(fx.echo?.wish&&f.waveForm!=null)){
        const point=thunderFist(f,frames.flight.time)
        if(point)ring(...screen(point,1),s*f.r*(.45+.35*a),f.color,3)
      }
      if(f.kind==='melee'&&(f.critical||!fx.contacts?.ready.has(f.contactKey))){
        const image=f.critical?meleeCrit:meleeHit
        if(image.naturalWidth){
          const size=s*f.r*(.5+.6*Math.min(1,a*4))
          const [sx,sy]=screen(f.end,1)
          ctx.save()
          ctx.translate(x,y)
          ctx.rotate(Math.atan2(sy-y,sx-x))
          ctx.globalCompositeOperation='lighter'
          ctx.drawImage(image,.42*s-size,-size,2*size,2*size)
          ctx.restore()
        }
      }
      if(f.kind==='sector'){
        ctx.save()
        drawAim(ctx,screen(f.p),s,aspect,f.shape||{kind:'sector',reach:f.r},f.end,player)
        ctx.restore()
      }
      if(f.kind==='seal'){
        const [cx,cy]=screen(f.p)
        ctx.globalAlpha=Math.min(1,(1-a)*6)
        ring(cx,cy,f.r*s,f.color,2)
        if(f.ordnance&&fx.luban)continue // Keep the team-colored perimeter.
        ctx.globalAlpha*=.55
        ring(cx,cy,f.r*s*(1-(a*5)%1),f.color,3)
      }
      if(f.kind==='ring'&&!(fx.bow&&f.solar))ring(x,y,f.r*s*(.45+a*.55),f.color,4)
      if(f.kind==='arrow'&&!(f.strafe&&fx.ranged)){
        const a=(t-f.start)/(f.strafe?.flight??f.duration)
        if(a<0||a>=1)continue
        const [tx,ty]=screen(f.end,1)
        const step=Math.min(7,Math.floor(a*8))+3
        ctx.save()
        ctx.translate(x+(tx-x)*a,y+(ty-y)*a)
        ctx.rotate(Math.atan2(ty-y,tx-x))
        ctx.globalCompositeOperation='lighter'
        ctx.globalAlpha=.95
        ctx.drawImage(arrow,64*(step%4),64*Math.floor(step/4),64,64,-s,-.55*s,2*s,1.1*s)
        ctx.restore()
      }
      if(f.kind==='bolt'){
        const [from,to]=f.legacyLink?legacyEndpoints(game,f,player.team):[f.p,f.end]
        if(f.legacyLink&&!sight.sees(from)&&!sight.sees(to))continue
        const [tx,ty]=screen(to,f.endHeight??1)
        if(f.awakening){
          if(a>=.3||!sight.sees(f.p))continue
          const [bx,by]=screen(f.p,10)
          ctx.save()
          ctx.globalAlpha=1-a/.3
          ctx.translate(bx,by)
          ctx.rotate(Math.atan2(ty-by,tx-bx))
          ctx.globalCompositeOperation='lighter'
          ctx.drawImage(lightning,62,34,130,60,0,-s,Math.hypot(tx-bx,ty-by),2*s)
          ctx.restore()
          continue
        }
        const row=Math.min(2,Math.floor(a*3))
        const [sx,sy,sw]=[[62,34,130],[38,94,177],[76,154,128]][row]
        ctx.save()
        const [bx,by]=f.legacyLink?screen(from,f.height):[x,y]
        ctx.translate(bx,by)
        ctx.rotate(Math.atan2(ty-by,tx-bx))
        ctx.globalCompositeOperation='lighter'
        ctx.drawImage(lightning,sx,sy,sw,60,0,-1.25*s,Math.hypot(tx-bx,ty-by),2.5*s)
        ctx.restore()
      }
      if(f.kind==='line'){
        ctx.strokeStyle=f.color;ctx.lineWidth=f.r*s*.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...screen(f.end,1));ctx.stroke()
      }
    }
    ctx.globalAlpha=1
    if(!fx.song&&note.naturalWidth)for(const n of frames.flight.notes){
      const point=notePoint(n)
      const [x,y]=screen(point,point.height)
      const size=s*1.55
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(t*7)
      ctx.drawImage(note,-size,-size,size*2,size*2)
      ctx.restore()
    }
    if(!fx.time)for(const shot of frames.flight.timeShots){
      const point=timePoint(shot)
      drawShaft(point,shot.dx,shot.dy,shot.ultimate?3*s:2*s,false,point.height,0)
      const [x,y]=screen(point,point.height),r=shot.ultimate?s:s*.68
      if(hourglass.naturalWidth)ctx.drawImage(hourglass,x-r,y-r,2*r,2*r)
    }
    if(!fx.garuda)for(const p of frames.flight.feathers){
      const f=p.flight,{x,y}=p.v
      if(f)drawShaft(f,x-y*f.lateral,y+x*f.lateral,s*2.3,false,f.height,-f.drop)
      else drawShaft(p,x,y,s*1.6,false,1.5)
    }
    if(!fx.yu)for(const bolt of frames.flight.oakBolts){
      if(bolt.flyAt>frames.flight.time)continue
      const p=oakPoint(bolt)
      drawShaft(p,bolt.v.x,bolt.v.y,2.3*s,false,p.height,0)
    }
    if(!fx.luban)for(const rocket of frames.flight.rockets){
      if(rocket.u.team===teamView||sight.sees(rocket)){
        const point=rocketPoint(rocket)
        drawShaft(point,rocket.dx,rocket.dy,2.2*s,false,point.height,0)
      }
    }
    for(const ship of game.airships){
      if(ship.team!==teamView&&!sight.sees(ship))continue
      ctx.save()
      ctx.globalAlpha=.65
      const center=screen(ship)
      if(ship.team===teamView&&!fx.luban){
        drawAim(ctx,center,s,aspect,{kind:'self',reach:ship.range},null,ship)
        drawAim(ctx,center,s,aspect,{kind:'dash',reach:2.5},{x:ship.dx,y:ship.dy},ship)
      }else ring(...center,ship.range*s,ship.color,2)
      ctx.restore()
    }
    if(!fx.bow)for(const sun of frames.flight.sunArrows){
      if(sun.u.team===teamView||sight.sees(sun)){
        const point=phoenixPoint(sun)
        drawShaft(point,sun.dx,sun.dy,3*s,false,point.height,0)
      }
    }
    if(!fx.gao&&dagger.naturalWidth)for(const shot of frames.flight.daggers){
      const grip=slingPoint(shot,1.8)
      ctx.save()
      ctx.translate(...screen(grip,grip.height))
      ctx.rotate(Math.atan2(shot.v.y*aspect,shot.v.x))
      ctx.globalCompositeOperation='lighter'
      ctx.drawImage(dagger,24,105,230,48,-2.2*s,-.42*s,4*s,.84*s)
      ctx.restore()
    }
    if(!fx.daji)for(const shot of frames.flight.dajiShots){
      const img=hearts[shot.i]
      if(!img?.naturalWidth||!sight.sees(shot))continue
      const point=dajiPoint(shot,frames.flight.time,1.35)
      const [x,y]=screen(point,point.height)
      ctx.save()
      ctx.translate(x,y)
      if(!shot.i){
        ctx.scale(1,aspect)
        ctx.rotate(Math.atan2(shot.dy,shot.dx))
        const r=shot.width*s*1.4
        ctx.drawImage(img,-1.5*r,-r,2*r,2*r)
      }else{
        const size=Math.max(30,s*(shot.i===1?3.6:3))
        ctx.drawImage(img,-size/2,-size/2,size,size)
      }
      ctx.restore()
    }
    for(const shot of frames.flight.shots){
      if(shot.venom&&fx.contacts?.ready.has('venom')||shot.quill&&fx.contacts?.ready.has('quill'))continue
      if(shot.laneType==='vanguard'&&shot.flightDistance&&dragonFire.naturalWidth){
        if(!sight.sees(shot))continue
        const {v,flightDistance}=shot
        const left=Math.hypot(v.x-shot.x,v.y-shot.y)-(shot.hitRadius||0)
        const end=v.hero||v.kind==='tower'||v.kind==='base'?1.25:.72
        const height=end+(fireballHeight-end)*Math.min(1,Math.max(0,left/flightDistance))
        const [x,y]=hudPoint(shot,height)
        const age=Math.max(0,frames.flight.time-shot.release)
        const tile=reduced.matches?1:Math.floor(age*16)%4,r=.72*s
        ctx.drawImage(dragonFire,tile%3*42,Math.floor(tile/3)*42,42,42,x-r,y-r,2*r,2*r)
        continue
      }
      if(shot.laneType&&fx.lane)continue
      if((shot.towerAt!=null||shot.stationBolt)&&(fx.towers||frames.flight.time+1e-8<shot.flyAt))continue
      if(!sight.sees(shot))continue
      if(shot.laneType){
        const bolt=shot.u.team===player.team?blueShot:redShot
        if(bolt.naturalWidth){
          const size=2*s
          ctx.save()
          ctx.translate(...screen(shot,.9))
          ctx.rotate(Math.atan2((shot.y-shot.v.y)*aspect,shot.x-shot.v.x))
          ctx.drawImage(bolt,-size*.25,-size*.5,size,size)
          ctx.restore()
          continue
        }
      }
      if(shot.u.kind==='tower'||shot.u.kind==='base'||shot.u.kind==='fountain'){
        const bolt=shot.u.team===player.team?blueShot:redShot
        if(bolt.naturalWidth){
          const {u,v}=shot
          const remaining=Math.hypot(v.x-shot.x,v.y-shot.y)
          const traveled=Math.hypot(u.x-shot.x,u.y-shot.y)
          const z=1+2*remaining/Math.max(.01,remaining+traveled)
          // Older crystal recordings only have the generic projectile height.
          const height=shot.towerAt!=null||shot.stationBolt?shot.height:z
          const point=u.kind==='fountain'?null:defenseBolt(defenseCore(u),shot.x,shot.y,height)
          const [x,y]=point?screen(point,point.height):screen(shot,height)
          const [tx,ty]=screen(v,1)
          const size=Math.max(30,3.4*s)
          ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-ty,x-tx))
          ctx.drawImage(bolt,-size*.25,-size*.5,size,size)
          ctx.restore()
          continue
        }
      }
      if(!shot.spark&&fx.winter&&shot.u.hero?.id===152)continue
      const projectile=rangedPoint(shot)
      if(shot.thunder||shot.spark){
        if(fx.lightning||!lightning.naturalWidth)continue
        const [x,y]=screen({x:shot.boltX,y:shot.boltY},shot.boltHeight)
        const [tx,ty]=screen(projectile,shot.height)
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(Math.atan2(ty-y,tx-x))
        ctx.globalCompositeOperation='lighter'
        ctx.drawImage(lightning,62,34,130,60,0,-1.25*s,Math.hypot(tx-x,ty-y),2.5*s)
        ctx.restore()
        continue
      }
      if(shot.ice&&snow){
        const [x,y]=screen(projectile,rangedHeight(shot))
        const dx=shot.v.x-projectile.x,dy=(shot.v.y-projectile.y)*aspect-rangedRise(shot)*tilt
        const size=Math.max(11,s*.84)
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(Math.atan2(dy,dx))
        ctx.translate(0,shot.offset*Math.min(.66,Math.hypot(dx,dy)*.27,shot.travel*.42)*s)
        ctx.rotate(t*6)
        ctx.drawImage(snow,170,10,27,28,-size/2,-size/2,size,size)
        ctx.restore()
        continue
      }
      if(shot.u.hero?.id===174){
        if(fx.yu)continue
        const point=shot.yuBolt?vaultPoint(shot):projectile
        drawShaft(point,shot.v.x-point.x,shot.v.y-point.y,s*(shot.yuBolt?1.2:shot.dryad?.65:.9),false,shot.yuBolt?point.height:rangedHeight(shot),rangedRise(shot))
        continue
      }
      if(shot.bow){
        if(fx.bow)continue
        drawShaft(projectile,shot.v.x-projectile.x,shot.v.y-projectile.y,s*(shot.secondary?.65:.95),shot.enhanced,rangedHeight(shot))
        continue
      }
      const id=shot.u.hero?.id
      if(fx.ranged&&[109,184,118,112].includes(id)||fx.fire&&id===142||fx.qiao&&id===106)continue
      const point=screen(projectile,rangedHeight(shot))
      if(id===106){
        if(meteor.naturalWidth)ctx.drawImage(meteor,point[0]-s,point[1]-s,s*2,s*2)
        if(!reduced.matches)petal(...point,shot.u.swing,.85*s,t*9)
        continue
      }
      if(id===109||id===184){
        const image=id===109?hearts[2]:note
        if(image?.naturalWidth)ctx.drawImage(image,point[0]-s,point[1]-s,2*s,2*s)
        continue
      }
      if(id===112||id===118||id===142||id===152){
        drawShaft(projectile,shot.v.x-projectile.x,shot.v.y-projectile.y,s,false,rangedHeight(shot))
        continue
      }
      ctx.beginPath();ctx.arc(...point,4,0,7);ctx.fillStyle=colors[shot.u.team]||"#ffd982";ctx.fill()
    }
    // Keep incoming fire warnings above the Canvas structure portraits.
    const hints=attackHints?.(lanePreviews)
    const danger=drawWarnings(occupied,hints?.risk,sorted)
    // Ground labels stay close to their targets even if the health bar
    // is above the viewport. Keep clear of controls, heroes and warnings.
    function groundLabel(point,text,color,offset,defer){
      const [x,y]=hudPoint(point)
      if(x<0||x>w||y<0||y>h)return
      const label={x,y,text,color},taken=occupied.concat(barControls)
      for(const bar of sorted)if(bar.body)taken.push(bar.body)
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      placeMarkers(hud,[label],offset,w,h,taken)
      if(defer)defer.push(label)
      else paintMarkers(hud,[label])
      hud.restore()
      if(label.place)occupied.push(taken.at(-1))
    }
    if(pursuit){
      const [x,y]=hudPoint(pursuit.end)
      const anchor=x<0||x>w||y<0||y>h?player:pursuit.end
      groundLabel(anchor,pursuit.text,pursuit.color,Math.max(18,s))
    }else if(!desktop&&aim&&!game.input.cancel&&game.input.castError&&game.input.shape!==shape(player.hero,3,player.common)){
      groundLabel(player,game.input.castError,'#ffb095',Math.max(22,s*1.3))
    }
    const crystal=hints?.crystal
    // Use the same draw's health previews and the helmet's actual target.
    const lastHit=hints?.lastHit
    if(timing?.risk){
      groundLabel(player,timing.risk,'#ffab80',Math.max(22,s*1.3))
    }else if(crystal&&sight.sees(crystal.base)){
      const {base,label,risk}=crystal
      const title=w<400&&label==='Final hit ready'?'Final hit':label
      groundLabel(base,risk||title+' · '+Math.ceil(base.hp)+' HP',risk?'#ffab80':'#ffe087',s*1.4)
    }else if(lastHit?.unit&&!game.input.aiming&&!game.input.preview&&sight.sees(lastHit.unit)){
      groundLabel(lastHit.unit,'Last hit · '+lastHit.gold+'g',hints.risk?.minion?'#ffb18a':'#96faff',s*1.1)
    }else if(lastHit?.stop&&!game.input.aiming&&!game.input.preview&&sight.sees(lastHit.stop)){
      groundLabel(lastHit.stop,'Stand still to finish',hints.risk?.minion?'#ffb18a':'#ffe087',s*1.1)
    }else if(lastHit?.isolation&&!game.input.aiming&&!game.input.preview&&sight.sees(lastHit.isolation)){
      groundLabel(lastHit.isolation,isolationHint,'#ffe087',s*1.1)
    }else if(lastHit?.escaping&&!game.input.aiming&&!game.input.preview&&sight.sees(lastHit.escaping)){
      markStride(lastHit.escaping,lastHit.point,false)
      groundLabel(lastHit.escaping,leavingRange,'#ffab94',s*1.1)
    }
    // A new battle notice (such as a boss spawn) is mounted after the
    // field draws. On that first frame, reserve its actual text bounds
    // before painting the countdown. Subsequent frames use measureHud.
    let afterCaption
    function captionMarkers(text,labels,taken){
      const drawLabels=()=>{
        hud.save()
        hud.font='bold 12px HoK'
        hud.textAlign='center'
        hud.textBaseline='middle'
        aimMarkers(hud,labels,s*1.3,w,h,taken)
        hud.restore()
      }
      // A new target or drag direction can change the caption after
      // this draw. Reserve the new text before the first visible frame.
      const line=caption?.firstElementChild
      if(text&&!desktop&&attackHints&&line&&
         (line.textContent!==text||line.textContent!==measuredCaption)){
        const earlier=afterCaption
        afterCaption=()=>{
          earlier?.()
          // A second draw can run before ResizeObserver fires.
          if(line.textContent!==measuredCaption){
            const index=taken.indexOf(captionSlot)
            if(index>=0)taken.splice(index,1)
            if(line.textContent)taken.push(line.getBoundingClientRect())
          }
          drawLabels()
        }
      }else drawLabels()
    }
    if(smiteIdle?.window){
      const {target,window:{text,color}}=smiteIdle
      const line=caption?.firstElementChild
      if(!desktop&&attackHints&&line&&game.until>t&&game.message&&line.textContent!==game.message){
        const previous=line.textContent
        afterCaption=()=>{
          if(line.textContent&&line.textContent!==previous)occupied.push(line.getBoundingClientRect())
          groundLabel(target,text,color,2*s)
        }
      }else groundLabel(target,text,color,2*s)
    }
    if(campHint)groundLabel(campHint.point,campHint.text,campHint.color,1.45*s*aspect+14)
    if(dewTip){
      const area=drawDewPreview(hud,game,dewTip,w,h,occupied.concat(barControls))
      occupied.push(area)
    }
    const numbers=game.fx.some(f=>f.kind==='number'||f.kind==='gold')
    if(numbers){
      occupied.push(...numberBounds)
      // The health bar disappears on the lethal hit. Keep its replacement
      // damage label clear of the core while the fragments separate.
      if(!reduced.matches)for(const d of game.defenses){
        if(d.hp||d.kind!=='tower'||!(t-d.destroyedAt<towerLanding)||!visible(d))continue
        const core=defenseCore(d),[x,y]=hudPoint(core,core.height)
        const [baseX,baseY]=hudPoint(d)
        occupied.push({left:Math.min(x,baseX)-1.2*s,right:Math.max(x,baseX)+1.2*s,
          top:y-s,bottom:baseY+.4*s})
      }
      if(!landingPlan&&!pitAim)drawNumbers(hud,game,hudPoint,occupied,w,h,s)
    }
    let fanLabels,fanHint,fanStart
    function fanAnchor(target,entry){
      return (strikeDash(target)||target.halberd)&&entry.point||target
    }
    if(showQiao){
      const ready=aim&&!game.input.cancel&&!game.input.castError
      const unseen=e=>hidden.has(e)
      let trace=reservedFan
      if(player.fan){
        const landing=blink?.origin||(player.fan.x!=null&&ready&&spec===shape(player.hero,3,'flash')&&
          canUseCommon(game,player)&&flashLanding(player,aim))
        trace=blastAim?.fan??fanPreview(game,player,aim,unseen,landing||player)
      }else if(!trace&&ready&&spec===shape(player.hero,0))trace=fanPreview(game,player,aim,unseen)
      if(trace){
        drawFanGuide(trace.legs,false)
        if(trace.motion?.trackedLegs&&player.fan?.x==null){
          fanStart=trace.legs[0]
          if(dist(player,fanStart)>.1)markStride(player,fanStart,true)
        }
        for(const {target,p,inside} of trace.trails)markStride(target,p,inside)
        const taken=occupied.concat(barControls),labels=[]
        const [px,py]=hudPoint(player)
        taken.push({left:px-.65*s,right:px+.65*s,top:py-1.9*s,bottom:py+.4*s})
        hud.save()
        hud.font='bold 12px HoK'
        hud.textAlign='center'
        hud.textBaseline='middle'
        if(player.fan&&!trace.motion?.trackedLegs&&!danger&&!aim&&!game.botPlayer){
          const plan=fanStep(game,player,unseen,null,null,trace.motion)
          if(plan){
            drawStep(plan.end,taken,'Step for return')
            for(const e of plan.added)ring(...screen(e),s*1.2,'#ffbde4',2)
          }
        }
        const held=queuedFan||ready&&spec===shape(player.hero,0)&&!player.fan
        const lines=[]
        function fanLabel(target,text,color,p=target){
          ring(...screen(p),s*1.45,color,2)
          const [x,y]=hudPoint(p)
          if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text,color})
          if(held){
            const line=target.hero.name+' · '+text
            if(target===game.input.castTarget)lines.unshift(line)
            else lines.push(line)
          }
        }
        for(const [target,entry] of trace.contacts){
          if(!target.hero||blastAim?.contacts.has(target))continue
          const hit=fanForecast(game,target,entry)
          const color=hit.lethal?'#ffab98':hit.count===2?'#ffdb83':hit.pass==='Out'?'#ffb7db':'#97ffea'
          fanLabel(target,fanCaption(hit),color,fanAnchor(target,entry))
        }
        for(const {target,p,inside} of trace.trails){
          if(inside||!strikeDash(target)||blastAim?.contacts.has(target))continue
          const [x,y]=hudPoint(p)
          if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:'Dash dodge',color:'#b5d9ec'})
          if(held)lines.push(target.hero.name+' dashes clear')
        }
        for(const target of trace.dodges)if(!blastAim?.contacts.has(target))
          fanLabel(target,'Takeoff dodge','#ffab98')
        if(lines.length)fanHint={text:lines[0],description:lines.join(' · ')}
        // Canvas draws the aiming arrow on this same layer. Paint the
        // badges after it, sharing space with Breeze when both are active.
        if(held||blastAim?.contacts.size)fanLabels=labels
        else aimMarkers(hud,labels,s*1.3,w,h,taken)
        hud.restore()
      }
    }
    if(flame){
      const {origin,aim,spec,draw,motion,plan,slot}=flame
      if(!draw&&origin!==player)markStride(player,origin,true)
      const taken=occupied.concat(barControls)
      if(blink){
        // Canvas paints the arrow on the same surface as the badges.
        // Keep the landing and its approach clear on narrow screens.
        drawAim(ctx,screen(player),s,aspect,game.input.shape,game.input.preview,player)
        const [x,y]=hudPoint(player),[a,b]=hudPoint(origin)
        taken.push({left:Math.min(x,a)-s,right:Math.max(x,a)+s,
          top:Math.min(y,b)-s,bottom:Math.max(y,b)+s})
      }
      const beam=slot===2
      if(beam){
        // The active channel already draws its own ground outline.
        if(!draw)drawBeamGuide({x:origin.x,y:origin.y,face:aim},false)
        const [px,py]=hudPoint(player)
        taken.push({left:px-.65*s,right:px+.65*s,top:py-1.9*s,bottom:py+.4*s})
        for(const {target,point,inside} of plan.trails)markStride(target,point,inside)
      }else{
        const guide=slot?{...spec,reach:plan.reach}:{...spec,fireballs:plan.lanes}
        ctx.save()
        if(draw)ctx.globalAlpha*=blink?.8:.55
        drawAim(ctx,screen(origin),s,aspect,guide,aim,origin)
        ctx.restore()
      }
      if(slot===1)drawCinderAim(plan,taken,markStride,origin,draw)
      else{
        const {lanes,contacts,positions}=plan,labels=[]
        const forecast=beam?brillianceForecast:barrageForecast
        const total=beam?plan.total:lanes.length
        if(!beam)markFlamePaths(motion,origin,aim,positions,markStride)
        hud.save()
        hud.font='bold 12px HoK'
        hud.textAlign='center'
        hud.textBaseline='middle'
        for(const [target,times] of contacts){
          const hit=forecast(game,player,target,times,draw)
          const color=hit.lethal?'#ffab98':hit.count===total?'#ffdb83':'#97ffea'
          ring(...screen(target),s*1.45,color,2)
          const [x,y]=hudPoint(target)
          if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:barrageCaption(hit),color})
        }
        aimMarkers(hud,labels,s*1.3,w,h,taken)
        hud.restore()
      }
    }
    if(pierce&&pierce!==sling&&!blink&&dist(player,pierce.origin)>.1)markStride(player,pierce.origin,true)
    if((blink&&!flame&&!shotGuide)||pierce?.draw){
      ctx.globalAlpha=.5
      drawAim(ctx,screen(blink?.origin||pierce?.origin||player),s,aspect,blink?.spec||pierce?.guide||shape(player.hero,0),blink?.v||pierce.v,player)
      ctx.globalAlpha=1
    }
    const sweep=marker?.sweep
    let attackHint
    const pool=marker?.sunpoolGuide,labels=[]
    if((sweep?.plan.kind==='thunder'||sweep?.plan.kind==='punch')&&
      (player.thunderWindup||game.input.attack||game.input.movePreview||game.input.precision&&!game.input.precision.pending)){
      attackHint=sweep.description
      for(const {target,p,inside} of sweep.trails??[])markStride(target,p,inside)
      if(sweep.chain?.length)drawBounceGuide(sweep.chain,ctx,hud,screen,hudPoint,ring,s,w,h,occupied.concat(barControls))
      if(sweep.interrupted){
        const [x,y]=hudPoint(player)
        labels.push({x,y,text:'Attack interrupted',color:'#ffab94'})
      }
      if(sweep.lost){
        const [x,y]=hudPoint(marker.engagement?.target??marker.target)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:sweep.plan.kind==='punch'?'Punch dodged':'Bolt dodged',color:'#ffab94'})
      }
      if(sweep.landings)for(const [target,p] of sweep.landings){
        if(sweep.chain?.some(link=>link.target===target))continue
        const [x,y]=hudPoint(p)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:sweep.plan.kind==='punch'?'Punch · Landing':'Wave · Landing',color:'#97ffea'})
      }
    }
    const bow=marker?.bow
    const lane=areas&&(sweep?.plan.kind==='feather'||sweep?.plan.kind==='strafe')?sweep:null
    const aimingAttack=game.input.attack||game.input.movePreview||game.input.precision&&!game.input.precision.pending
    const showSpearHits=sweep?.plan.kind==='spear'&&(aimingAttack||sweep.plan.draw)
    if(showSpearHits){
      for(const [target,count] of sweep.counts){
        if(!target.hero)continue
        const [x,y]=hudPoint(target)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:count===1?'1 hit':count+' hits',color:'#97ffea'})
      }
    }
    if(showSpearHits||
       sweep?.plan.kind==='cleave'||sweep?.plan.kind==='slam'&&(aimingAttack||player.mechJump)||
       (sweep?.plan.kind==='arc'||sweep?.plan.kind==='hammer')&&(aimingAttack||player.swingMotion?.contact>game.time)){
      for(const {target,p,inside} of sweep.trails??[])markStride(target,p,inside)
      attackHint=sweep.description
      if(sweep.landings)for(const p of sweep.landings.values()){
        const [x,y]=hudPoint(p)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:'Hit on landing',color:'#97ffea'})
      }
      if(sweep.bonus){
        const [x,y]=hudPoint(marker.engagement?.target??marker.target)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:sweep.bonus,color:'#ffe087'})
      }
      if(sweep.plan.warning){
        const [x,y]=hudPoint(sweep.interrupted?player:marker.engagement?.target??marker.target)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:sweep.plan.warning,color:'#ffab94'})
      }
    }
    if(pool&&(aimingAttack||lane?.plan.draw)){
      if(pool.target.hero&&pool.p!==pool.target)markStride(pool.target,pool.p,true)
      const [x,y]=hudPoint(pool.target)
      if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:'Sunpool · '+impactCountdown(pool.at,game.time),color:'#ffda83'})
    }
    if((bow||lane)&&(bow?.draw||lane?.plan.draw||aimingAttack)){
      const preview=bow||lane
      for(const {target,p,inside} of preview.trails??[])markStride(target,p,inside)
      const [x,y]=hudPoint(marker.engagement?.target??marker.target)
      const warning=bow?bow.warning:lane.plan.warning
      const text=warning||(bow?'Volley · '+(bow.targets.length+1)+' targets':
        lane.plan.kind==='strafe'&&lane.plan.count?'Strafe ×'+lane.plan.count:
        lane.plan.primary&&lane.targets.length?'Pierce ×'+(lane.targets.length+1):null)
      if(text&&x>=0&&x<=w&&y>=0&&y<=h)labels.unshift({x,y,text,color:warning?'#ffab94':'#97ffea'})
    }
    if(labels.length){
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      aimMarkers(hud,labels,s*1.35,w,h,occupied.concat(barControls))
      hud.restore()
    }
    if(!aim&&!shotGuide&&!hidden.has(player)&&player.hero.id===112&&barrageReady(player,t)){
      const from=screen(player)
      const target=lane?null:directionalAttack(game,barrageShape.reach,hidden)?.target
      ctx.save()
      ctx.globalAlpha=.34
      if(!range)drawAim(ctx,from,s,aspect,{kind:'self',reach:barrageShape.reach},player.face,player)
      if(target){
        const x=target.x-player.x,y=target.y-player.y
        ctx.globalAlpha=.55
        drawAim(ctx,from,s,aspect,barrageShape,{x,y},player)
      }
      ctx.restore()
    }
    if(!aim&&!range&&!hidden.has(player)&&player.hero.id===538){
      const form=spearForms[spearCount(player,game.time)]
      if(form){
        ctx.save()
        ctx.globalAlpha=.38
        drawAim(ctx,screen(player),s,aspect,{kind:'self',reach:form.reach},player.face,player)
        ctx.restore()
      }
    }
    if((strikeGuide?.landing||(player.hero.id===193||player.hero.id===167)&&player.empowered>t)&&!hidden.has(player)&&!aim&&!preview&&!game.input.precision){
      const staff=player.hero.id===167
      let guide=strikeGuide
      if(!guide){
        const dash=staff?staffGuide(game,hidden):tempestGuide(game,hidden)
        guide=dash?.target?.hero?heroDashGuide(game,dash,hidden):laneDashGuide(game,dash)
      }
      const start=guide?.origin??(player===game.player?attackScene(game).player:player),origin=screen(start)
      ctx.save()
      ctx.globalAlpha=.32
      if(!strikeGuide&&!range)drawAim(ctx,origin,s,aspect,{kind:'self',reach:staff?staffReach:tempestReach},null,player)
      if(guide&&!hidden.has(guide.target)){
        const {target}=guide,landing=strikeTimer?.forecast?.stop??guide.landing
        const v={x:landing.x-start.x,y:landing.y-start.y}
        const reach=Math.hypot(v.x,v.y)
        ctx.globalAlpha=.6
        if(reach>.25)drawAim(ctx,origin,s,aspect,{kind:'dash',reach,landing},v,start)
        if(target&&!strikeTimer)ring(...screen(target),s*1.25,'#ffda72',2)
      }
      ctx.restore()
    }
    if(player.hero.id===129&&!hidden.has(player)&&player.empowered>t&&!aim&&!range){
      ctx.save()
      ctx.globalAlpha=.38
      drawAim(ctx,screen(player),s,aspect,{kind:'self',reach:dianReach(player)},player.face,player)
      ctx.restore()
    }
    let healingAim,heartHint,stormHint
    const nextSearch=!reservedStorm&&!aim&&!danger&&player.meteorUntil>t?meteorAim(game,player):undefined
    function drawSearch(search){
      for(const {target,p,inside} of search.trails){
        markStride(target,p,inside)
        if(!inside)ring(...screen(target),1.5*s,'#ffab94',2)
      }
      if(search.origin!==player)markStride(player,search.origin,true)
    }
    function stormAnchor(search,e){
      return search.trails.find(t=>t.target===e&&t.inside)?.p??e
    }
    function reserveBody(taken,unit){
      const [x,y]=hudPoint(unit)
      taken.push({left:x-.75*s,right:x+.75*s,top:y-1.9*s,bottom:y+.45*s})
    }
    function drawOpening(search){
      stormHint=search.hint
      drawSearch(search)
      const labels=[],taken=occupied.concat(barControls)
      reserveBody(taken,player)
      for(const e of search.pool){
        const point=stormAnchor(search,e)
        ring(...screen(point),1.5*s,'#ff98d0',2)
        if(!e.hero)continue
        const [x,y]=hudPoint(point)
        if(x<0||x>w||y<0||y>h)continue
        reserveBody(taken,e)
        const hit=firstMeteor(game,player,e,search.at,search.contacts)
        const result=hit.protection||(hit.lethal?'KO':'−'+Math.round(hit.hpLoss)+' HP')
        labels.push({x,y,text:'First meteor · '+result,color:hit.lethal||hit.protection?'#ffab98':'#ffc1e5'})
      }
      if(labels.length)captionMarkers(stormHint,labels,taken)
    }
    function drawHearts(guide){
      const {slot,charm,target,volley,targets,last,charmHit,anchor,origin}=guide
      const labels=[],taken=occupied.concat(barControls)
      reserveBody(taken,player)
      if(origin){
        drawAim(ctx,screen(origin),s,aspect,shape(player.hero,slot),player.face,origin)
        if(origin!==player)markStride(player,origin,true)
      }
      if(volley&&!volley.canceled){
        // Keep the cast ring at release and show the wider first draw
        // around Daji's projected position when that heart launches.
        const first=volley.draws[0].origin
        ctx.save()
        ctx.setLineDash([5,5])
        ring(...screen(first===player?displayPoint(player):first),heartRadius*s,'#ff98d0b0')
        ctx.restore()
        if(!castCenter&&!origin&&last.origin!==player)markStride(player,last.origin,true)
      }
      if(charm&&target)ring(...screen(anchor(target)),1.8*s,charmHit?.out?'#ffab94':'#ffda72',3)
      const plan=!charm&&!origin&&!volley?.changed&&!danger&&!game.botPlayer&&player.ranks[2]&&
        !targets.some(strikeDash)&&heartStep(game,player,targets,lock)
      // A portrait chooses whose odds to show, never the actual rolls.
      // Use another visible hero if the requested one is offscreen.
      const focus=plan?.target||lock
      if(!targets.length&&volley?.canceled)heartHint={slot,text:'No target at cast'}
      for(const e of targets){
        const point=anchor(e)
        const out=volley?.changed&&!volley.draws.some(draw=>draw.pool.includes(e))
        const gold=charm||!out&&(targets.length===1||plan?.target===e)
        if(!charm)ring(...screen(point),1.5*s,out?'#ffab94':gold?'#ffda72':'#ff98d0',gold?3:2)
        if(volley?.position&&(e.hero||volley.changed))markStride(e,point===e?volley.position(e,last.at):point,last.pool.includes(e))
        if(!e.hero||!player.ranks[slot]||charm&&!charmHit)continue
        let [x,y]=hudPoint(point)
        // If the predicted dash exits the screen, keep the warning at
        // the visible hero instead of dropping it with the future pose.
        if(point!==e&&(x<0||x>w||y<0||y>h))[x,y]=hudPoint(e)
        if(x<0||x>w||y<0||y>h)continue
        reserveBody(taken,e)
        if(!charm&&labels.length){
          if(e!==focus)continue
          labels.length=0
        }
        const hit=charmHit??heartCaption(game,player,e,slot,targets.length,volley)
        if(hit.point)markStride(e,hit.point,!hit.out)
        heartHint={slot,text:e.hero.name+' · '+hit.text}
        labels.push({x,y,text:hit.text,color:hit.lethal||hit.out?'#ffab98':gold?'#ffda72':'#ffc1e5'})
      }
      if(labels.length){
        if(plan)drawStep(plan.end,taken,'Step to isolate')
        captionMarkers(heartHint?.text,labels,taken)
      }
    }
    function drawVault(){
      const point=vaultAnchor??game.input.castTarget
      if(!point)return
      ring(...screen(point),2*s,vault?.out||vaultHit?.blocked?'#ffab94':'#ffda72',3)
      if(vaultHit?.label)groundLabel(point,vaultHit.label,vaultHit.blocked?'#ffab94':'#ffe087',2*s)
    }
    if(reservedVault){
      const origin=vault.returnPoint??player
      drawAim(ctx,screen(origin),s,aspect,shape(player.hero,2),player.face,origin)
      drawVault()
    }
    if(reservedHearts)drawHearts(reservedHearts)
    if(nextSearch)drawSearch(nextSearch)
    if(reservedStorm){
      const {origin}=reservedStorm
      drawAim(ctx,screen(origin),s,aspect,shape(player.hero,2),player.face,origin)
      drawOpening(reservedStorm)
    }
    if(gearAim){
      if(gearAim.name!=='Mirror Domain')healingAim=gearAim
      const labels=[]
      for(const {target,caption,color} of gearAim.targets){
        if(!caption)continue
        const [x,y]=hudPoint(target)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:caption,color:color??gearAim.color})
      }
      if(gearAim.hint){
        const [x,y]=hudPoint(player)
        labels.push({x,y,text:gearAim.hint,color:'#ffe09c'})
      }
      if(labels.length){
        hud.save()
        hud.font='bold 12px HoK'
        hud.textAlign='center'
        hud.textBaseline='middle'
        aimMarkers(hud,labels,s*1.3,w,h,occupied.concat(barControls))
        hud.restore()
      }
    }
    function coverageRadius(name){
      return (name==='Tune'?2.2:name==='Heal'?1.6:1.65)*s
    }
    function drawCoverage(){
      const {name,targets}=healingAim
      const flux=name==='Time Flux',tune=name==='Tune'
      const taken=occupied.concat(barControls),labels=[]
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      for(const {target,amount,defense,point=target} of targets){
        const color=tune?'#ffe09c':flux&&amount?'#ffdc87':name==='Heal'?'#8effac':'#97ffea'
        if(point!==target&&dist(target,point)>.4)markStride(target,point,true)
        ring(...screen(point),coverageRadius(name),color,tune||flux&&amount?3:2)
        if(!amount&&!defense)continue
        const [x,y]=hudPoint(point)
        if(x<0||x>w||y<0||y>h)continue
        const text=defense?(amount?'+'+amount+' HP · ':'')+'+'+defense+' DEF':'+'+amount+(flux?' · '+healingAim.when:'')
        labels.push({x,y,text,color})
      }
      aimMarkers(hud,labels,s*(tune?1.7:1.3),w,h,taken)
      hud.restore()
    }
    if(reservedHeal){
      healingAim=reservedHeal
      const origin=healingAim.origin??player
      drawAim(ctx,screen(origin),s,aspect,shape(player.hero,game.input.bufferedSkill.i),null,origin)
      drawCoverage()
    }
    if(aim&&!echo&&!groundAim&&!impact&&!shotGuide&&!game.input.cancel&&game.input.shape!==burst){
      let spec=game.input.shape,direction=aim
      if(game.input.castError)spec={kind:'self',reach:spec.reach}
      if(spec===shape(player.hero,3,player.common)){
        if(player.common==='disrupt'){
          const tower=disruptTarget(game,player)
          if(tower)ring(...screen(tower),3*s,tower.team===player.team?'#63e4ff':'#ff8970',3)
        }else if((player.common==='stun'||player.common==='intimidate')&&canUseCommon(game,player)){
          for(const target of areaTargets(game,player,true))
            if(!target.hero)ring(...screen(target),1.1*s,'#ffdb83',2)
          const labels=[]
          for(const hit of controlTargets(game,player)){
            const {target}=hit
            const color=hit.immune?'#8deaff':hit.repeat?'#ffab98':hit.channel?'#86ffc9':'#ffdb83'
            ring(...screen(target),1.55*s,color,hit.channel?3:2)
            const [x,y]=hudPoint(target)
            if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:controlCaption(hit),color})
          }
          hud.save()
          hud.font='bold 12px HoK'
          hud.textAlign='center'
          hud.textBaseline='middle'
          aimMarkers(hud,labels,s*1.35,w,h,occupied.concat(barControls))
          hud.restore()
        }
      }
      if(finishers?.length||purifyAim?.allies.length||smiteAim?.window){
        const taken=occupied.concat(barControls)
        hud.save()
        hud.font='bold 12px HoK'
        hud.textAlign='center'
        hud.textBaseline='middle'
        if(smiteAim?.window){
          const {target,lethal,window:{text,color}}=smiteAim
          ring(...screen(target),1.85*s,lethal?'#ff6344':'#ffda72',3)
          const [x,y]=hudPoint(target)
          if(x>=0&&x<=w&&y>=0&&y<=h)aimMarkers(hud,[{x,y,text,color}],2*s,w,h,taken)
        }else if(purifyAim){
          for(const ally of purifyAim.allies){
            ring(...screen(ally),1.6*s,'#ff8970',3)
            const [x,y]=hudPoint(ally)
            if(x>=0&&x<=w&&y>=0&&y<=h)aimMarker(hud,x,y+1.35*s,'Blast','#ffab98',w,h,taken)
          }
        }else{
          const labels=[]
          for(const hit of finishers){
            const color=hit.lethal?'#ff6344':hit.withoutIce?'#ffdb83':hit.protection||hit.iceGrant?'#8deaff':'#ffdb83'
            ring(...screen(hit.target),(smiteAim?1.85:1.55)*s,color,hit.lethal?4:2)
            const [x,y]=hudPoint(hit.target)
            if(x<0||x>w||y<0||y>h)continue
            labels.push({x,y,text:hitOutcome(hit),color:hit.lethal?'#ffab98':color})
          }
          if(finish.warning){
            const [x,y]=hudPoint(player)
            if(x>=0&&x<=w&&y>=0&&y<=h)
              labels.push({x,y,text:finish.warning,color:finish.danger?'#ff9787':'#ffd385'})
          }
          aimMarkers(hud,labels,s*1.35,w,h,taken)
        }
        hud.restore()
      }else if(smiteAim)ring(...screen(smiteAim.target),1.85*s,smiteAim.lethal?'#ff6344':'#ffda72',3)
      const path=game.input.dashPath
      if(player.hero.id===193){
        const form=Number(player.armorUntil>t)
        if(spec===shape(player.hero,0)){
          const box=brand?.box??brandBoxes[form]
          spec={...spec,reach:brandDistance+box.front,width:box.radius}
        }else if(spec===shape(player.hero,1)&&path){
          const {reach,width}=tempestZones[form]
          spec={...spec,reach:reach-tempestDistance+Math.hypot(path.end.x-player.x,path.end.y-player.y),width}
        }
      }
      // A buffered dash can begin at the landing of the current move.
      const launch=split?.plan.held&&split.plan.center||sling?.planned&&sling.origin||moon?.plan.held&&moon.plan.origin||charge?.origin||whirl?.origin||brand?.origin||(player.hero.id===153||player.hero.id===537||player.hero.id===167||player.hero.id===538)&&path?.origin||player
      if(path){
        if(launch!==player&&dist(launch,player)>.1)ring(...screen(launch),s*.65,'#9defff',2)
        const length=Math.hypot(path.end.x-launch.x,path.end.y-launch.y)
        if(spec.trail)spec=cloudShape(length)
        if(spec===starShape)spec={...spec,reach:length+starburn.pass.hi-starburn.reach}
        spec={...spec,landing:path.end,sweep:path.sweep}
        if(player.hero.id===538&&length)direction={x:(path.end.x-launch.x)/length,y:(path.end.y-launch.y)/length}
        if(spec.kind==='dash'||path.v||player.hero.id===105){
          spec.reach=length
          if(length)direction={x:(path.end.x-launch.x)/length,y:(path.end.y-launch.y)/length}
        }
        if(path.victim)ring(...screen(path.victim),s*(path.victim.hero?1.65:1.25),advance?.color??'#ffda72',3)
      }else if(player.hero.id===166&&spec===shape(player.hero,0)){
        spec={kind:'self',reach:chargeReach}
        if(charge&&indicator)ring(...screen(launch),s*chargeReach,'#ffdb8399',1.5)
        if(charge)for(const e of charge.targets){
          if(!hidden.has(e))ring(...screen(e),s*(e.hero?1.5:1),'#ffda72',2)
        }
      }
      if(player.hero.id===114){
        const landing=player.claw&&spec===shape(player.hero,3,'flash')&&areas?.[0]?.origin
        const slot=landing||spec===shape(player.hero,1)?1:spec===shape(player.hero,2)?2:0
        const origin=smashPlan?.center||landing||player
        if(slot)for(const e of mechTargets(game,player,slot,smashPlan?.face||landing?.face||aim,origin)){
          if(hidden.has(e)||e.hero&&(mechAim||!landing&&slot===1&&game.settings.groupAim))continue
          ring(...screen(e),1.5*s,e.kind==='tower'||e.kind==='base'?'#ffda72':'#76ecff',2)
        }
      }
      if(openingSearch)drawOpening(openingSearch)
      if(player.hero.id===109){
        if(spec===shape(player.hero,1))drawHearts(heartGuide(game,1,game.input.castTarget))
        if(spec===shape(player.hero,2))drawHearts(heartGuide(game,2))
      }
      if(player.hero.id===174&&spec===shape(player.hero,2))drawVault()
      healingAim=healAim(game,spec)
      const aimCenter=openingSearch?.origin??healingAim?.origin??notes?.origin??fanStart??soul?.origin??roaring?.plan.origin??(pierce&&!pierce.draw?pierce.origin:launch)
      const flameGuide=flame&&(blink||flame.spec===spec)
      if((!sweepAim||player.hero.id===538)&&!tempest&&!flameGuide&&(!clock||clock.shot)&&!indicator&&spec.kind!=='sector'&&spec.kind!=='area'&&spec.kind!=='box')
        drawAim(ctx,screen(aimCenter),s,aspect,pierce?.spec===spec?pierce.guide:spec,direction,aimCenter,!!indicator)
      if(healingAim)drawCoverage()
      if(!notes&&player.hero.id===184&&!game.settings.leadAim&&spec===shape(player.hero,1)){
        const path=earwormChain(game,player,aim,e=>hidden.has(e))
        const first=path[0]?.target
        if(first)ring(...screen(first),s*(first.hero?1.65:1.18),'#ffda72',3)
        drawBounceGuide(path,ctx,hud,screen,hudPoint,ring,s,w,h,occupied.concat(barControls))
      }
      if(game.input.collision&&collisionIcon.naturalWidth){
        const [x,y]=screen(game.input.collision)
        const height=Math.max(24,Math.min(40,s*1.65))
        const width=height*collisionIcon.naturalWidth/collisionIcon.naturalHeight
        ctx.drawImage(collisionIcon,x-width/2,y-height,width,height)
      }
    }
    const returning=brandReturn(game)
    if(returning)groundLabel(player,returning,'#97ffea',1.7*s)
    const chain=brand?.path??notes?.path
    let chainTaken
    if(chain?.length){
      const first=chain[0].target
      ring(...screen(chain[0].position??first),s*(first.hero?1.65:1.18),'#ffda72',3)
      const taken=occupied.concat(barControls)
      for(const target of new Set([player,...chain.map(hit=>hit.target)])){
        const [x,y]=hudPoint(target)
        taken.push({left:x-s*.65,right:x+s*.65,top:y-s*1.8,bottom:y+s*.35})
      }
      drawBounceGuide(chain,ctx,hud,screen,hudPoint,ring,s,w,h,taken)
      chainTaken=taken
    }
    // Reserve the destination warning before fitting damage estimates.
    // A queued leap can land directly beneath an enemy health bar.
    const landingBadges=(landingPlan||pitAim)&&[]
    function landingBadge(plan,box){
      const {point,state}=plan
      const color=state==='clear'?'#93ffe2':state==='partial'?'#ffd282':'#ff9987'
      ring(...screen(point),s,color,2)
      // Keep the label beyond the tip when aiming up through our HP bar.
      const [,y]=hudPoint(point),[,py]=hudPoint(player)
      // Preserve the landing ring when the preferred row is occupied.
      occupied.push(box)
      const offset=y<py-s&&y>56?-Math.max(44,2*s):1.4*s
      for(const text of plan.labels)groundLabel(point,text,color,offset,landingBadges)
    }
    if(pitAim)landingBadge(pitAim,pitRing)
    if(landingPlan){
      landingBadge(landingPlan,landingRing)
      // Reserve the landing caption before placing any nearby ally badges.
      if(bombLanding)for(const ally of blastAllies(game,player,flashPoint)){
        const point=bombPoint(game,ally,player.bomb.until)
        ring(...screen(point),1.6*s,'#ff8970',3)
        groundLabel(point,'Blast','#ffab98',1.35*s)
      }
    }
    // Fit the incoming hits around the landing ring and the actual
    // warning plate. Both stay fixed when another bolt arrives.
    if(numbers&&landingBadges)drawNumbers(hud,game,hudPoint,occupied,w,h,s)
    const interruption=pierce?.interrupted&&pierce.interrupted.hero.name+' interrupts Oak Bolt'
    const piercingHints=interruption?[interruption]:[]
    const ice=iceAim&&[...iceAim.contacts,...iceAim.wave.values(),
      ...iceAim.dodges.map(target=>({target,label:'Takeoff dodge',color:'#b5d9ec'}))]
    if(pierce)for(const {target,p,inside,dodged} of pierce.trails)if(!dodged)markStride(target,p,inside)
    const leapMiss=pierce?.trails.find(h=>h.dodged)
    if(leapMiss)piercingHints.push(leapMiss.target.hero.name+' dodges')
    const dodges=leapMiss?[leapMiss.target]:notes?.dodge?[notes.dodge]:brand?.dodge?[brand.dodge]:shotGuide?.dodge?[shotGuide.dodge]:judgment?.dodges??clock?.dodges??blastAim?.dodges??sweepAim?.dodges??magma?.dodges??tremor?.dodges??tempest?.dodges
    const dashMiss=brand?.miss&&strikeDash(brand.miss.target)&&brand.miss
    const dashMisses=dashMiss?[dashMiss]:judgment?.misses??clock?.misses??blastAim?.misses??iceAim?.misses??sweepAim?.misses??tempest?.misses??advance?.misses??magma?.misses??tremor?.misses??pierce?.trails.filter(h=>!h.inside&&strikeDash(h.target))??[]
    if(fanLabels?.length||pierce||ice?.length||clock?.center||dashMisses.length||blastAim?.contacts.size||dodges?.length||blastAim?.shieldLabel||sweepAim?.contacts.size||tempest||whirl||magma?.contacts.length||tremor?.contacts.length||advance?.target){
      const taken=chainTaken??occupied.concat(barControls),labels=fanLabels??[]
      const reserve=(x,y)=>taken.push({left:x-s*.6,right:x+s*.6,top:y-1.8*s,bottom:y+s*.3})
      reserve(...hudPoint(player))
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      let first=true
      if(advance?.target){
        const {target,label,color,position}=advance,[x,y]=hudPoint(position??target)
        if(position)ring(...screen(position),1.4*s,color,2)
        if(x>=0&&x<=w&&y>=0&&y<=h){
          reserve(x,y)
          labels.push({x,y,text:label,color})
        }
      }else if(sweepAim||tempest||whirl||magma||tremor||blastAim)for(const hit of (sweepAim||tempest||whirl||magma||tremor||blastAim).contacts.values()){
        const {target,label,color,count,remaining,primary}=hit
        const anchor=strikeAnchor(hit)??target
        if(anchor!==target)ring(...screen(anchor),1.4*s,color,2)
        else if(primary!=null)markHero(target,primary)
        else if(game.settings.groupAim&&(smashPlan||moon&&target.hero&&(moon.plan.held||moon.plan.queued)))
          markHero(target,target===(moon?.plan.target??game.input.castTarget))
        else ring(...screen(anchor),s*(target.hero?1.4:.85),color,count===2?3:2)
        if(!target.hero&&target!==game.input.castTarget&&remaining>0)continue
        const [x,y]=hudPoint(anchor)
        if(x<0||x>w||y<0||y>h)continue
        reserve(x,y)
        if(anchor!==target&&target.hero)pointToContact(hud,x,y,color,w,h,taken)
        // Nearby contacts can stack several badges below the same hero.
        const text=(mechAim||spinAim)&&blastAim.contacts.size>1?target.hero.name+' · '+label:label
        labels.push({x,y,text,color})
      }
      else if(ice)for(const hit of ice){
        if(!hit.target.hero){
          ring(...screen(hit.target),s*.85,hit.color,2)
          if(hit.target!==game.input.castTarget&&hit.remaining>0)continue
        }
        if(hit.position)ring(...screen(hit.position),s*1.4,'#9aeaff',2)
        const [x,y]=hudPoint(hit.position??hit.target)
        if(x<0||x>w||y<0||y>h)continue
        const color=hit.lethal?'#ffab98':hit.protection?'#b5d9ec':
          hit.target===game.input.castTarget?'#ffda72':'#9aeaff'
        reserve(x,y)
        labels.push({x,y,text:hit.label??iceCaption(hit),color:hit.color??color})
      }
      else if(clock){
        const carrier=clock.target
        if(carrier&&!carrier.hero){
          const [x,y]=hudPoint(carrier)
          const name=carrier.kind==='minion'?'Minion':'Monster'
          if(x>=0&&x<=w&&y>=0&&y<=h)
            labels.push({x,y,text:name+' · '+(clock.instant?'KO':(clock.at-t).toFixed(1)+'s'),color:'#ffda72'})
        }
        for(const {target,hit,p} of clock.victims){
          const anchor=strikeDash(target)||target.halberd?p:target
          const color=target===carrier?'#ffda72':'#9aeaff'
          if(target!==carrier)ring(...screen(anchor),1.35*s,color,2)
          if(!hit)continue
          if(anchor!==target)reserve(...hudPoint(target))
          const [x,y]=hudPoint(anchor)
          if(x<0||x>w||y<0||y>h)continue
          reserve(x,y)
          labels.push({x,y,text:timeCaption(hit),color:hit.lethal?'#ffab98':hit.protection?'#b5d9ec':color})
        }
      }
      else if(pierce)for(const contact of pierce.contacts){
        const e=contact.target
        const gold=contact.sling?!!e.hero:!contact.recalling&&(contact.magic?e===game.input.castTarget:first)
        if(!contact.recalling)first=false
        const color=contact.recalling?'#b5d9ec':gold?'#ffda72':'#a3ffb7'
        const anchor=(strikeDash(e)||e.halberd)&&contact.p||e
        ring(...screen(anchor),s*(gold?1.6:1.2),color,gold?3:1.5)
        if(!e.hero||!player.ranks[pierce.slot??0])continue
        if(anchor!==e)reserve(...hudPoint(e))
        const [x,y]=hudPoint(anchor)
        if(x<0||x>w||y<0||y>h)continue
        const hit=piercingForecast(game,player,contact)
        const text=piercingCaption(contact,hit,t)
        if(contact.sling||strikeDash(e)||e.halberd&&anchor!==e){
          const pose=anchor===e?'':e.halberd?' · Landing':' · Dash path'
          piercingHints.push(e.hero.name+pose+' · '+text)
        }
        reserve(x,y)
        labels.push({x,y,text,color:hit.lethal?'#ffab98':color})
      }
      for(const {target,p} of dashMisses){
        const [x,y]=hudPoint(p)
        if(x<0||x>w||y<0||y>h)continue
        if(pierce)piercingHints.push(target.hero.name+' dashes clear')
        reserve(...hudPoint(target))
        labels.push({x,y,text:'Dash dodge',color:'#b5d9ec'})
      }
      if(dodges)for(const target of dodges){
        const [x,y]=hudPoint(target)
        if(x<0||x>w||y<0||y>h)continue
        reserve(x,y)
        labels.push({x,y,text:'Takeoff dodge',color:'#b5d9ec'})
      }
      if(tempest?.stop&&tempest.stop.at<tempest.dash.end){
        const [x,y]=hudPoint(tempest.stop.point)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:'Dash stops',color:'#ffab94'})
      }
      if(blastAim?.shieldLabel){
        const [x,y]=hudPoint(player)
        if(x>=0&&x<=w&&y>=0&&y<=h)labels.push({x,y,text:blastAim.shieldLabel,color:'#97ffea'})
      }
      // Ice contacts share a scan time. Keep the top-to-bottom draw
      // order here, while projectile labels follow the impact sequence.
      if(ice)labels.sort((a,b)=>a.y-b.y)
      if(clock&&labels.length)captionMarkers(clock.hint,labels,taken)
      else aimMarkers(hud,labels,s*1.3,w,h,taken)
      hud.restore()
    }
    if(rotations||strikeTimer){
      // The next target's feet can sit directly under the Flash arrow.
      // Reserve all the contact rings before placing the first timer.
      const taken=occupied.concat(barControls),labels=[]
      const reserve=point=>{
        const [x,y]=hudPoint(point)
        taken.push({left:x-s,right:x+s,top:y-1.65*s,bottom:y+.75*s})
      }
      if(flashPoint&&rotations){
        ring(...screen(flashPoint),s*rotations.radius,'#93ffe2',2)
        reserve(flashPoint)
      }
      reserve(player)
      for(const bar of sorted)if(bar.body)taken.push(bar.body)
      if(strikeGuide?.landing)reserve(strikeTimer?.forecast?.stop??strikeGuide.landing)
      if(strikeTimer)reserve(strikeTimer.point)
      const spins=rotations?.timers??[]
      const timers=strikeTimer?[...spins,strikeTimer].sort((a,b)=>a.at-b.at):spins
      for(const timer of timers){
        const {target,label,color}=timer
        if(timer!==strikeTimer&&target===strikeTimer?.target&&strikeTimer.forecast?.whirlFinish===timer.at)continue
        const [x,y]=hudPoint(target)
        if(x<0||x>w||y<0||y>h)continue
        reserve(target)
        if(timer===strikeTimer||target!==strikeTimer?.target)ring(...screen(target),s*1.25,color,1.5)
        labels.push({x,y,text:label,color})
      }
      // Draw all leader lines below the badges when several heroes stack.
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      aimMarkers(hud,labels,s*1.3,w,h,taken)
      hud.restore()
    }
    // Draw destination text above the target rings and their leaders.
    if(landingBadges?.length){
      hud.save()
      hud.font='bold 12px HoK'
      hud.textAlign='center'
      hud.textBaseline='middle'
      paintMarkers(hud,landingBadges)
      hud.restore()
    }
    drawEdges(edgeSlots,t)
    pass?.draw(projection)
    saveBarFrame(hidden)
    if(flat&&adaptive&&ending==null)adaptive.painted()
    let globalHint
    const shotResult=longShot??shotGuide?.recall
    if(shotResult?.forecast){
      const sources=new Set()
      for(const h of shotResult.prior??[])if(h.ordnance)sources.add(h.ordnance==='air'?'Air Support':'Blowfish Grenade')
      globalHint=shotResult.target.hero.name+' · '+shotCaption(shotResult.forecast)
      if(sources.size)globalHint+=' · Includes '+[...sources].join(' and ')
    }
    if(shotGuide?.dodge)globalHint=(globalHint?globalHint+' · ':'')+shotGuide.dodge.hero.name+' dodges'
    if(shotGuide?.interrupted)globalHint=shotGuide.interrupted.target.hero.name+' interrupts launch'
    const piercingHint=piercingHints.join(' · ')||undefined
    return {healing,healingAim,smiteAim,smiteIdle,afterCaption,timing,finish,pursuit,flashGuide:flashPoint&&landingPlan,pitHint:pitAim?.labels[0],
      tremorHint:tremor?.description,tremorFlash:flashPoint?tremor?.description:undefined,
      blastButton:soul?1:fanHint?0:piercingHint?(pierce.slot??0):blast?1:globalHint?(shotGuide.rocket?1:2):clock?(clock.ultimate?2:0):iceAim?.slot??mechAim?.plan.slot??spinAim?.plan.slot??blastAim?.plan.slot,blastHint:soul?.label??fanHint?.description??piercingHint??blast?.description??globalHint??clock?.description??iceAim?.description??blastAim?.description,magmaHint:magma?.description,whirlHint:whirl?.description??(!flashPoint?rotations?.description:undefined),
      whirlFlash:flashPoint?rotations?.description:undefined,
      noteHint:notes?.description,brandHint:brand?.description??returning,strikeGuide:strikeTimer??strikeGuide,moonHint:moon?.description,starHint:starAim?.description??roaring?.description,dashHint:moon||starAim||roaring?undefined:sweepAim?.description??tempest?.description??advance?.description,
      leapHint:leapHit?.hint,
      vaultHint:vaultHit?.label?vaultHit.label+' · '+vaultHit.hint:vaultHit?.hint,
      searchHint:scan?.description??stormHint,nextSearch:!danger&&scan&&!scan.held?scan.hint:nextSearch?.hint,
      heartHint,attackHint,echoHint:echo?.description,shotHint:shotResult?.forecast?shotCaption(shotResult.forecast):interruption??globalHint??clock?.hint??blast?.hint??leapHit?.hint??vaultHit?.hint??heartHint?.text??stormHint??(scan?.held?scan.hint:undefined)??notes?.hint??brand?.hint??iceAim?.hint??fanHint?.text??blastAim?.hint??(soul&&!soul.souls?soul.label:undefined)??sweepAim?.hint??tempest?.hint??advance?.hint??whirl?.hint??magma?.hint??tremor?.hint??charge?.hint??echo?.hint}
  }
  function dewIcon(y){
    const size=flowers?Math.max(23,s):Math.max(23,s*1.85)
    const lift=flowers?s*1.1+size:size*.86
    return {top:y-lift+(reduced.matches?0:Math.sin(game.time*3)*2),size}
  }
  function pickDew(x,y,touch){
    for(const d of game.dew){
      if(!d.tower.hp||d.tower.team!==player.team||d.ready>game.time)continue
      const [px,py]=hudPoint(d)
      if(px<0||px>w||py<0||py>h)continue
      const {top,size}=dewIcon(py)
      if(Math.hypot(px-x,top+size/2-y)<=Math.max(touch?22:0,size/2+2)&&inSight(game,d,player.team))return d
    }
    return null
  }
  // Input can advance the match between draws. Keep the circles from
  // the same displayed pose as the bars, in spawn order for tied picks.
  function rememberBody(u,dx,dy,small){
    const structure=u.kind==='tower'||u.kind==='base'
    const r=Math.max(11,s*(small?.9:structure||u.boss?2.2:1.35))
    const [x,y]=projection.project(dx,dy,small?.6:structure?2:1)
    const body=rememberHit(u,x,y,r)
    // The floating emitter can sit outside the trunk's hit circle, in
    // particular for side-lane towers seen near the top of the viewport.
    if(u.kind==='tower'&&models.get(u)?.visible){
      const core=defenseCore(u)
      const [px,py]=projection.project(dx+core.dx,dy+core.dy,core.height)
      rememberHit(u,px,py,Math.max(8,s*.7))
    }
    return body
  }
  function rememberHit(u,x,y,r){
    if(x< -r||x>w+r||y< -r||y>h+r)return
    const hit=bodies[bodyCount++]??={}
    hit.u=u;hit.life=u.life;hit.x=x;hit.y=y;hit.r2=r*r
    return hit
  }
  function pickEnemy(x,y,painted=false){
    const bar=pickBar(x,y,painted)
    if(bar)return bar
    let best=null,distance=Infinity
    for(let i=0;i<bodyCount;i++){
      const hit=bodies[i],dx=hit.x-x,dy=hit.y-y
      const d=dx*dx+dy*dy
      if(d<=hit.r2&&d<distance&&(painted||hit.u.life===hit.life&&game.canFocus(hit.u))){
        best=painted?hit:hit.u;distance=d
      }
    }
    return best
  }
  // A click belongs to the enemy that was drawn, even if another
  // command has already advanced the match. Copy the pooled hit record.
  function enemyContact(x,y){
    const hit=pickEnemy(x,y,true)
    return hit?{target:hit.u,life:hit.life}:null
  }
  function dispose(){
    reduced.removeEventListener('change',loadFieldLayers)
    if(disposed)return
    disposed=true
    signal?.removeEventListener('abort',dispose)
    closeLineup()
    hudObserver?.disconnect()
    pass?.dispose()
    groundLayer?.remove()
    inset?.dispose()
    surfaces.ice?.dispose()
    surfaces.stone?.dispose()
    lighting?.dispose()
    protection?.dispose()
    flowers?.dispose()
    drawShields?.dispose?.()
    effectStage?.dispose()
    for(const template of Object.values(props))disposeTree(template)
    disposeTree(scene)
    renderer?.dispose()
    renderer?.forceContextLoss?.()
  }
  // Mouse events and the viewport use CSS pixels. Undo the ground projection
  // before measuring a skill radius or passing a destination to pathfinding.
  function groundPoint(x,y){
    const delta=projection.offset(x,y)
    return {x:cx+delta.x,y:cy+delta.y}
  }
  function aim(x,y,origin=displayPoint(player)){
    const target=groundPoint(x,y)
    return {x:target.x-origin.x,y:target.y-origin.y}
  }
  const contextLost=()=>!!renderer?.getContext().isContextLost()
  const canFinish=(winner=game.winner)=>!!props['crystal'+(1-winner)]
  return {
    render,canFinish,contextLost,prepareIndicators,resize,observeHud,zoomBy,dispose,measureInfo,invalidateHud,
    pickEnemy,enemyContact,barContact,checkBarContacts,pickDew,pickSpirit,aim,groundPoint,positionCamera,groundDelta,groundOffset:(x,y)=>projection.offset(x,y),
    cameraCenter,captureStep,mapOrders:radar.orders,touchSample:adaptive?.touch,
    get cameraSpan(){return projection},get width(){return w},get height(){return h}
  }
}
