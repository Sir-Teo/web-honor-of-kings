import {attackScene} from './attack-landing.js'
import {blastSlot} from './area-aim.js'
import {combatRegions,attackFeedback,attackSlide} from './attack-buttons.js'
import {attackInput,cancelAttack} from './attack-input.js'
import {movementInput} from './movement-input.js'
import {matchClock,tickRate,matchSecond,normalBatch,tenthsLeft} from './match-clock.js'
import {loadingScreen} from './loading.js'
import {openingCheer,updateCheer} from './loading-cheer.js'
import {statusStrip} from './status-ui.js'
import {requestSkill,pendingCast,cancelCastRequest,skillWait,skillDelay,castOrigin} from './skill-buffer.js'
import {attacker} from './recap.js'
import {needsDew} from './dew.js'
import {inSight} from './vision.js'
import {spiritDestination,spiritVisible} from './vision-spirit.js'
import {heavyReady} from './lian-po.js'
import {shadowRank} from './gao.js'
import {endBanner,endingImages,bannerStart,endingDuration} from './end-banner.js'
import {resultCall,battleCalls} from './battle-audio.js'
import {heroVoice} from './voices.js'
import {battleGuide} from './battle-guide.js'
import {siegeReply} from './siege-teleport.js'
import {gankPing,heroReply,defenseReply,objectiveReply,waveReply} from './signals.js'
import {skillTip} from './skill-tip.js'
import {bindUpgradePreview} from './upgrade-preview.js'
import {skillRecommendation,skillUpgrades} from './upgrade.js'
import {enemyCastClock,castMenuKey} from './practice-cast-ui.js'
import {practicePanel,practiceClock,updatePracticeDps} from './practice-ui.js'
import {changePracticeHero,placeTargets} from './practice.js'
import {comboHud} from './combo-ui.js'
import {startCombo} from './skill-combos.js'
import {showMvp} from './mvp.js'
import {matchWakeLock} from './display.js'
import {recastFraction,recastOpening} from './recast.js'
import {learnHint,maxRank,maxLevel,autoSkills,skillDeadline} from './skill-order.js'
import {matchKeys,actionKey,typedKey,castMode,chargedSkill,mapSkill} from './match-keys.js'
import {chargeAim} from './charge-aim.js'
import {dashGuide,landingWarning} from './dash.js'
import {controlLock,castLockHint} from './control.js'
import {precisionControl,precisionHint} from './precision.js'
import {votePanel,bindVote} from './vote-panel.js'
import {riverPing} from './river-team.js'
import {defensePing} from './base-defense.js'
import {cameraDrag,fieldTapRadius,scrollCamera} from './camera.js'
import {cameraMarkup,touchCamera} from './camera-touch.js'
import {allyKeys,allyPortraits} from './allies.js'
import {openingSignalIcons,signalPanel} from './signal-ui.js'
import {breakdown,bindRecaps} from './recap-ui.js'
import {bindRecapGear} from './recap-gear.js'
import {respawnClock,respawnSeconds,awaitingSpawn,routeOrder} from './respawn.js'
import {respawnReadout} from './respawn-hud.js'
import {recordMatch} from './history.js'
import {beginRecording,captureFrame} from './map-recording.js'
import {announcement,battleCaption} from './announcements.js'
import {pauseMenu} from './pause.js'
import {enemyPortraits} from './portraits.js'
import {chargeRemaining,cloudShape,ultimateShape,chase} from './ying-timing.js'
import {beginCharge,cloudReach,spearForms,spearCount} from './ying.js'
import {portalMarkup,portalPicker} from './portal-picker.js'
import {interruptTravel} from './portal.js'
import {reportIcon} from './score-signals.js'
import {chatIcon,skillReports} from './skill-report-ui.js'
import {wheelRadius,wheelSkin,aimBuffer,sizeAimBuffer,skillTapRadius,minimapWheel,pointerDrag,wheelOrigin,wheelStart,movedFromPress,cancelGuard,cancelRadius,castStyle,castFilters,skillFeedback} from './skill-wheel.js'
import {skillFlashes} from './skill-flash.js'
import {manaHint} from './skill-mana.js'
import {skillReady} from './skill-ready.js'
import {instantBuff,unaimedSkill,shape,burst,indicatorSlot,targetedLeap,pendingSkillTarget} from './aim.js'
import {loading,scoreboard,scoreDisplay,time as matchTime} from './match-ui.js'
import {scoreInput} from './score-input.js'
import {healingForecast} from './recovery.js'
import {barPicker} from './bar-picker.js'
import {barTapMs,healthSegments} from './health.js'
import {bindHealthWarning} from './health-warning.js'
import {bindAttackHints} from './attack-hints.js'
import {bindAttackTiming} from './attack-timing.js'
import {commonSkills,commonActionLock,canUseCommon,disruptHint} from './common.js'
import {smitePress,smiteExpired} from './smite-aim.js'
import {sound,primeSound,configureAudio,unlock,stopSounds} from './audio.js'
import {samples,clips} from './sound-clips.js'
import {quickBuy,openingOfferIcons} from './quick-buy.js'
import {settings,save} from './settings.js'
import {copyGear} from './copy-build.js'
import {equipment,warmShop} from './shop.js'
import {barrageReady} from './luban.js'
import {iciclesReady} from './zhaojun.js'
import {stacks as bowStacks} from './hou-yi.js'
import {nextBasicAt,basicDeadline,skillRecoveryStart,attackTapWindow} from './attack-speed.js'
import {useActive} from './active-items.js'
import {activateRoam} from './roaming.js'
import {linkPartner} from './starburst.js'
import {summonMarkup,vanguardControls} from './vanguard-ui.js'
import {Match,unit} from './game.js'
import {recallDuration} from './recall.js'
import {recallReadout,channelStyle} from './recall-hud.js'
import {travelReadout} from './travel-hud.js'
import {field,crystalStart} from './field.js'
import {art,skillImage} from './heroes.js'
import {alternateIcons,skillForm,skillTitle,nextRecast,resolveTiming} from './skill-form.js'
import {earlierMoves,moveTime,roundedLift,tapSample,trackTap} from './pointer-samples.js'
import {stickDrag,floatingStick} from './joystick.js'
import {routeStop,openingWalk} from './route-stop.js'
import {objectiveReadout} from './objective-walk.js'
import {stickMarkup,combatMarkup,utilityFace,applyTouchLayout,fitTouchWidth,layoutFor,keepsPortraitArc,controlNodes,orientation,followZone,bindBattleTaps,holdControl,releaseControl,minimapLayout} from './touch-layout.js'

import {cooldownRing,skillReadout,utilityHud,utilityWarnings} from './combat-hud.js'
import {labelText,frameCounter,cooldownText,showSkillLabel} from './hud-text.js'

export async function start(root,dialog,pick,leave,common,pool,home,botSpells,level,botLoadouts,opponent,session,drill){
  const g=session??new Match(pick,settings,(key,volume,pan)=>{
    if(!Object.hasOwn(samples,key))return
    sound(key,volume*.35,undefined,0,key==='born'||key==='revive'||!!clips[key],pan)
  },pool,botSpells,level,botLoadouts,opponent),p=g.player
  p.common=common
  beginRecording(g)
  if(drill)startCombo(g,drill.tier,drill.repeat)
  const spell=commonSkills[common]
  const events=new AbortController(),signal=events.signal
  const $=s=>root.querySelector(s)
  root.className='battle'
  const desktop=()=>root.classList.contains('desktop')
  root.classList.toggle('desktop',matchMedia('(pointer:fine)').matches)
  root.innerHTML=`<canvas id="world"></canvas><canvas id="overlay"></canvas>
    <div id="healthWarning" hidden aria-hidden="true"><i></i><i></i></div>
    <div id="hudOrigin" aria-hidden="true"></div>
    <div id="battleControls" style="${castStyle}" inert>
    <canvas id="aimInset" width="350" height="210" aria-label="Long-range aim" hidden></canvas>
    <button id="cameraMode" aria-label="Free camera" aria-pressed="false" aria-keyshortcuts="\` Home">Follow</button>
    ${cameraMarkup}
    <canvas id="mini" aria-label="Minimap. Drag to look around." width="240" height="240"></canvas>
    ${votePanel}
    <div id="allies" role="group" aria-label="${opponent?'Training':'Teammates'}">${opponent?'<button id="training" aria-label="Practice controls" aria-keyshortcuts="7" aria-haspopup="dialog" title="Practice controls (7)"><span>Practice</span><time></time><b></b><small></small></button><button id="practiceStep" hidden aria-keyshortcuts="." aria-label="Advance one tick" title="Advance 1/30 s (.)">Step<small></small></button><button id="comboHud" hidden aria-haspopup="dialog" aria-live="polite"></button>':''}</div>
    <div id="allyPeek" hidden aria-hidden="true"><b></b><span></span><small></small><em></em></div>
    <div id="selfHealth" hidden><b></b><span></span></div>
    <button id="portal" hidden>Teleport</button>
    ${portalMarkup}
    <button id="shop" aria-label="Equipment" title="Equipment (B)" aria-keyshortcuts="B"><b></b></button>
    <div id="purchaseArea" role="group" aria-label="Quick buy">
      <button id="quick" aria-keyshortcuts="V" hidden></button>
      <button id="quickAlt" aria-keyshortcuts="Shift+V" hidden></button>
      <button id="quickPlan" aria-keyshortcuts="Shift+B" aria-haspopup="dialog" hidden>
        <span class="planRing"><img alt=""></span>
        <span class="planInfo"><strong></strong><span><small>Need </small><b></b><small> gold</small></span></span>
      </button>
    </div>
    <button id="openingWalk" hidden aria-keyshortcuts="End">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20L19 5M7 5H19V17"/></svg>
      <strong></strong><small><span>Walk · </span><time></time></small>
    </button>
    <button id="score" aria-label="Scoreboard" aria-keyshortcuts="Tab" aria-haspopup="dialog"></button>
    <button id="pause" aria-label="Pause" aria-keyshortcuts="Escape" aria-haspopup="dialog"></button>
    <div id="targetInfo" role="group" aria-label="Target info" hidden></div>
    ${summonMarkup}
    <div id="portraits" role="group" aria-label="Enemy targets"></div>
    ${stickMarkup}
    ${castFilters}
    <div id="skillWheel" aria-hidden="true" hidden><img src="assets/cast-thumb.png" alt="">${wheelSkin('wheelBase')}${aimBuffer}<b>Cancel</b></div>
    <div id="cancelCast" aria-label="Cancel" hidden>${wheelSkin('wheelCancel')}
      <button id="cancelQueued" aria-keyshortcuts="Escape" hidden>Cancel</button></div>
    <button id="moon" class="utility" hidden data-key="N" aria-keyshortcuts="N" aria-label="Moonguard">${utilityFace()}</button>
    <button id="roam" class="utility" hidden data-key="Y" aria-keyshortcuts="Y">${utilityFace()}</button>
    <div id="dock"><div id="castHint"></div>
    <div id="vitals"><button id="combatStats" aria-label="Hero stats" aria-keyshortcuts="F2" title="Hero stats (F2)" data-key="F2"><img src="${art(pick)}" alt=""></button><div><strong></strong>
      <div class="health"><span></span><i></i><i></i><i></i><i></i></div>
      <div class="resource"><span></span></div></div></div>
    ${combatMarkup(pick,common,settings.advanced)}
    <div id="keys"><b></b> Move<br><span class="keyModes"><span><b>Right-click</b> Move / attack<br><b>X</b> Stop &nbsp; <b>Esc</b> Menu</span><span><b>Right-click</b> Cancel aim<br><b>X</b> Stop &nbsp; <b>Esc</b> Cancel</span><span><b>Right-click</b> Cancel cast<br><b>X</b> Stop &nbsp; <b>Esc</b> Cancel</span></span><span id="openingHint" hidden><br><b>End</b> <span>Follow guide</span></span><span id="cycleHint"><br><b>L</b> Cycle target</span><span id="watchKeys"><b>&#96;</b> Auto view<br><b>7 8 9 0</b> Watch ally<br><b>← →</b> Cycle allies<br><b>K</b> Death recap</span></div>
    </div><div id="announcement" role="status" aria-live="polite"></div><div id="status" style="${channelStyle}"><span></span><small id="scoreMessage" aria-live="polite" hidden><img hidden alt=""><b></b></small><small id="watchInfo"></small><div><button hidden id="deathRecap">Death recap</button><button hidden id="spawnRoute" aria-controls="signalMap">Route</button><button hidden id="spectate" aria-keyshortcuts="&#96;">Auto view</button></div></div><div id="buffs" role="group" aria-label="Active effects" aria-keyshortcuts="F3"></div>
    <aside id="effectInfo" hidden role="tooltip"><img alt=""><strong></strong><b></b><p></p><small></small></aside>
    </div>
    ${loading(g)}`
  const clock=matchClock(),movement=movementInput(g),attacks=attackInput(g.input)
  let view,drawUpgrade,raf,paused=true,last=performance.now(),mapOwner,mapMouse,joystick,aimOwner,mouseAim
  // Touch events can arrive after their timestamp's tick already ran.
  // Give them the next available tick without rewinding committed combat.
  // Input queues and tick boundaries share the same scaled milliseconds.
  // Gesture thresholds, camera motion and UI timers stay on wall time.
  // Speed changes only while paused, after clearing all queued gestures.
  let simulatedThrough=0,speed=g.practice?.speed??1
  const stamp=ms=>ms*speed
  const simulationTime=()=>Math.max(stamp(last),simulatedThrough)
  const inputTime=e=>Math.max(stamp(e.timeStamp),clock.tickEnd(simulationTime(),0))
  const attackPointers=attacks.pointers,held=new Set(),skills=[...root.querySelectorAll('.spell')]
  const skillImages=skills.map(b=>b.querySelector('img'))
  const shownForms=[]
  const shadow=$('#shadow')
  // Shadow shares the rank and cooldown artwork, but has no aim or upgrade slot.
  const ranked=shadow?[...skills,shadow]:skills
  const awake=matchWakeLock(navigator.wakeLock)
  signal.addEventListener('abort',awake.stop,{once:true})
  const updateWarning=bindHealthWarning($('#healthWarning'),g)
  const banners=$('#announcement')
  let recallAudio
  function stopRecall(){
    recallAudio?.abort()
    recallAudio=null
  }
  function quit(next=()=>leave(pick)){
    stopRecall()
    stopSounds()
    events.abort();cancelAnimationFrame(raf);dialog.close();next()
  }
  if(!session){
    primeSound('born')
    const attack=p.hero.id+'-attack'
    if(clips[attack])primeSound(attack)
  }
  const {dispose:disposeLoading,cheers}=loadingScreen($('.loading'),g,settings,signal)
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  $('.loading header button').onclick=()=>quit()
  // Prime skill controls, status and menu art alongside the battlefield. A missing icon
  // must never delay joining a match or trigger a full battlefield retry.
  const badges=[]
  if(pick.id===169)badges.push(16901,16911)
  if(pick.id===538)badges.push(53809)
  if(g.heroes.some(h=>h.hero.id===142))badges.push(14202)
  const panels=['score-center','score-blue','score-red','board-blue','board-red','victory','defeat']
  function primeImages(urls,keep){
    for(const src of urls){
      const image=new Image()
      image.fetchPriority='low'
      image.alt=''
      image.src=src
      keep?.set(src,image)
    }
  }
  // Keep the actual first-frame images. Rebuilding them after loading
  // can leave empty buttons even with a warm HTTP cache.
  const opening=new Map()
  function buttonIcon(src){
    const image=opening.get(src)
    if(image){
      opening.delete(src)
      // Retry a failed warmup once when the control actually appears.
      if(!image.complete||image.naturalWidth)return image
    }
    const icon=new Image()
    icon.alt=''
    icon.src=src
    return icon
  }
  const icons=openingOfferIcons(p,settings)
  if(!g.practice&&!desktop())icons.push(...openingSignalIcons,chatIcon)
  primeImages(icons,opening)
  primeImages([
    'assets/joystick-direction.png',
    ...['back','hp','lock'].map(key=>'assets/portrait-'+key+'.png'),
    ...['wheel','cancel','edge','edge-active'].map(key=>'assets/cast-'+key+'.png'),
    ...['notify-tower-blue','notify-crystal-blue','signal-gather','signal-attack','signal-coming'].map(key=>'assets/'+key+'.png'),
    ...panels.map(key=>'assets/'+key+'.png'),
    ...['dial','ring','meter','killer'].map(key=>'assets/recap-'+key+'.png'),
    ...badges.map(id=>'assets/status-'+id+'.png'),
    'assets/skills/'+pick.id+'-passive.png'
  ])
  // Loading can span an app switch. Keep that interruption even if the
  // user returns before the last model has finished loading.
  let interrupted=document.hidden,ready=false,started=!!session
  function suspend(){
    if(!ready)interrupted=true
    else if(!paused)options()
    else interruptTouches()
  }
  window.addEventListener('blur',suspend,{signal})
  window.addEventListener('pagehide',suspend,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()},{signal})
  const progress=$('.loading progress')
  try{
    view=await field(root,g,percent=>{
      if(signal.aborted)return
      progress.value=percent
      cheers?.progress(percent)
      $('.loading p').textContent='Loading battlefield · '+percent+'%'
    },(u,percent)=>{
      if(signal.aborted)return
      const card=$(`.lineup [data-team="${u.team}"][data-hero="${u.hero.id}"]`)
      const bar=card.querySelector('.heroProgress')
      bar.style.transform='scaleX('+percent/100+')'
      bar.setAttribute('aria-valuenow',percent)
      const spell=card.querySelector('span')
      if(percent<100){
        spell.dataset.percent=percent+'%'
        return
      }
      delete spell.dataset.percent
      card.setAttribute('aria-busy','false')
      return card.querySelector('.avatar')
    },signal)
    drawUpgrade=await skillUpgrades(ranked,reducedMotion)
  }catch(error){
    if(signal.aborted)return
    console.error(error)
    // Stop pending jobs from overwriting the failure message or a later draft.
    events.abort()
    progress.remove()
    $('.loading p').textContent='Battlefield could not load.'
    const retry=document.createElement('button')
    retry.className='gold'
    retry.textContent='Retry'
    retry.onclick=()=>loadBattle(pick,common,session)
    $('.loading footer').append(retry)
    retry.focus()
    return
  }
  if(signal.aborted)return
  const cheered=cheers?.complete
  disposeLoading()
  const hud=$('#battleControls')
  hud.inert=false
  $('.loading').remove();paused=false;last=performance.now()
  const radio=battleCalls(g)
  const coach=battleGuide(g,radio),quick=$('#quick'),status=$('#status span'),showCaption=battleCaption(status,g)
  let highlighted=null
  signal.addEventListener('abort',radio.stop,{once:true})
  g.onVoice=radio.hero
  const flashes=skillFlashes(g,reducedMotion)
  const updateReady=skillReady(g,reducedMotion)
  g.onCooldown=i=>flashes.start(ranked[i])
  p.onPurchase=id=>{if(p.hp)heroVoice(g,p,'buy-'+id)}
  let showingCheer=false
  function startPlaying(){
    if(settings.keepAwake&&!document.hidden)awake.start()
    if(!started){
      started=true
      if(cheered){
        openingCheer(g)
        showingCheer=true
      }
      g.cue(p,'born')
      g.onVoice('start')
    }
  }
  const wheel=$('#skillWheel'),cancel=$('#cancelCast'),hint=$('#castHint')
  const overlay=$('#overlay')
  // Give the field its own click target. Without it, Chrome redirects
  // touches just outside quick-buy and portrait buttons onto those buttons.
  // Pointer events already handle the gesture, including taps on bars.
  overlay.addEventListener('click',e=>e.preventDefault(),{signal})
  const statuses=statusStrip(root,g,signal)
  let lastCastPrompt
  function touchPrompt(){
    if(aimOwner==null||desktop()||g.input.cancel)return
    if(previewSlot===3)return {text:heldLock(3)||skillCostHint(3)}
    return delayHint(previewSlot,'Release')
  }
  function updateStatuses(prompt){
    lastCastPrompt=prompt
    statuses.update({
      movement:desktop()?bindings.move:'Steer',
      castLock:prompt?.text,queueSlot:prompt?.queueSlot
    })
  }
  const precision=precisionControl(g,view,$('#attack'),wheel,beforeAction,()=>portraits.cancelPresses())
  const cameraPanel=touchCamera(root,g,()=>!paused)
  const panField=cameraDrag(overlay,g,view,cameraPanel)
  const barChoices=barPicker(hud,g)
  let cameraLife=p.life,cameraDead=!p.hp
  let steering=null
  function endSteering(keepCapture=false,release){
    if(!steering)return
    const {id,active}=steering
    steering=null
    if(active){
      g.input.move={x:0,y:0}
      if(release)movement.record(inputTime(release),g.input.move,true)
      else movement.clear()
    }
    if(!keepCapture&&overlay.hasPointerCapture(id))overlay.releasePointerCapture(id)
  }
  const cameraMode=$('#cameraMode')
  function cameraHelp(){
    const edges=settings.cameraMovement==='off'?'':' or screen edges'
    cameraMode.title=`Toggle free camera (backquote). Use arrows${edges} to pan. Home follows your hero.`
  }
  cameraHelp()
  function setFreeCamera(on){
    const origin=view.cameraCenter()
    g.input.freeCamera=on?{...origin,origin}:null
    cameraMode.textContent=on?'Free':'Follow'
    cameraMode.setAttribute('aria-pressed',String(on))
  }
  function toggleCamera(){
    if(!paused&&p.hp&&desktop()&&!g.input.camera&&aimOwner==null&&picker.hidden&&!calls.open)
      setFreeCamera(!g.input.freeCamera)
  }
  cameraMode.onclick=()=>{cameraMode.blur();toggleCamera()}
  const allies=allyPortraits($('#allies'),g,$('#spectate'))
  const stopsBeam=i=>i===2&&pick.id===142&&p.beam>g.time
  const portraitCast=i=>i<3?!stopsBeam(i):common==='smite'&&p.jungle
  function activatePortrait(target,e,valid){
    const owner=aimOwner,life=target.life
    if(!beforeAction(e)||aimOwner!==owner||life!==target.life||!valid())return
    if(owner==='click'){
      if(portraitCast(previewSlot)&&g.input.shape!==burst){
        releaseSkill(previewSlot,null,target)
        stopAim()
      }
    }else if(owner==null&&g.tapPortrait(target))feedback.press('basic')
  }
  let previewSlot,heldRecast=false,gesture=null,shownCast=null,liftedMove=null,pressMark=null
  let adjustWheel,castTouch,castDragged,castGuard,cancelState,learning,lockNotice,commonNotice,skillNotice
  let cancelBox,shownQueue=null
  const cancelButton=$('#cancelQueued'),keyHints=$('#keys')
  // A command can cross the automatic upgrade deadline, either during
  // catch-up on press or while the player holds the skill wheel.
  function skillAction(i){
    if(i===3||p.ranks[i])return 'cast'
    return g.canUpgrade(p,i)?'learn':'locked'
  }
  function learnOnPress(i,action){
    if(p.ranks[i])return
    if(action==='learn')g.upgrade(p,i)
    else if(!g.canUpgrade(p,i)){
      lockNotice={i,until:g.time+2.4}
      nextHud=0
    }
  }
  function cancelLearning(){
    if(!learning)return
    learning=null
    tip.hide()
  }
  // An unlearned slot is a tap target, never an aim wheel. Inspecting or
  // learning it must leave buffered attacks, pursuit and steering intact.
  function trackLearning(e){
    const {i,action}=learning
    if(!learning.cancelled&&!tapSample(e,learning)){
      // Keep ownership through lift so Escape still dismisses this drag.
      learning.cancelled=true
      tip.hide()
    }
    if(e.type==='pointermove')return
    const activate=e.type==='pointerup'&&!learning.cancelled&&!tip.held(e.timeStamp)
    cancelLearning()
    if(activate&&beforeAction(e))learnOnPress(i,action)
  }
  function markedCast(target){
    return {skill:previewSlot,target,life:target?.life,mouse:mouseAim,gesture}
  }
  function samePoint(mark,aim){
    if(typeof aimOwner==='number')return aim===mark.gesture
    return mouseAim&&mark.mouse&&mouseAim[0]===mark.mouse[0]&&mouseAim[1]===mark.mouse[1]
  }
  function sameCast(i,aim,target){
    return shownCast&&!shownCast.autoAim&&aim&&!target&&i===shownCast.skill&&samePoint(shownCast,aim)
  }
  // Save the lock before advancing the clock. Even a quick press
  // can span a simulation step that clears a hidden or defeated hero.
  function castPress(i){
    if(i===3)return common==='smite'?smitePress(g):null
    const lock=g.input.lock
    if(!lock?.target.hero||indicatorSlot(pick.id)!==i&&!targetedLeap(pick.id,i))return null
    return {lock,skill:i,mouse:mouseAim,gesture:null}
  }
  function lostHeroLock(mark,aim,portrait){
    // Aimed leaps ignore the saved lock. A portrait is always explicit.
    if(!mark||portrait||aim&&targetedLeap(pick.id,mark.skill))return false
    if(g.lockedTarget()&&g.input.lock===mark.lock){
      // A strip or fan still follows the lock while the cursor moves.
      mark.mouse=mouseAim
      mark.gesture=gesture
      return false
    }
    // A fresh swipe can pick another enemy. Returning to the tap buffer
    // must never hand the old smart cast to an unmarked bystander.
    if(!aim)return true
    if(!samePoint(mark,aim))mark.redirected=true
    return !mark.redirected
  }
  const presses=skillFeedback(signal)
  function showCost(i){
    skillNotice={i,cost:true,until:g.time+1}
    nextHud=0
  }
  // Only a cast that passed the target checks reaches the mana check.
  // Keep the combat error when a target disappears on the same tick.
  g.onLowMana=showCost
  function releaseSkill(i,aim,target=portraits.target,move=liftedMove??g.input.move,tap=pressMark){
    skillNotice=null
    if(target&&(target===portraits.target&&portraits.expired||!g.portraitVisible(target))){
      g.notice('Target unavailable')
      return
    }
    // A final move, an explicit portrait or returning to the tap buffer
    // supersedes the last visible marker.
    const same=sameCast(i,aim,target)
    if(same&&shownCast.expired||i<3&&lostHeroLock(tap,aim,target))return g.notice('Target unavailable')
    if(i===3){
      cancelPursuit()
      g.input.bufferedSkill=g.input.bufferedAttack=null
      if(!aim&&common==='flash'&&settings.flashAim==='move'&&(move.x||move.y))aim=move
      if(common==='smite'&&!target){
        if(shownCast?.autoAim)tap??=shownCast
        const mark=aim?(same?shownCast:null):tap
        if(smiteExpired(g,mark))return g.notice('Target unavailable')
        target=mark?.target
      }
      if(!g.useCommon(p,target&&common==='smite'?{smiteUnit:target}:aim)){
        if(p.commonReady>g.time)return showCost(i)
        const reason=commonActionLock(p,g.time)
        if(reason){
          const name=common==='smite'&&p.jungle?'Smite Aura':spell.name
          commonNotice={reason,text:name+' blocked · '+reason}
          g.notice(commonNotice.text)
          nextHud=0
        }
      }
    }else{
      if(!requestSkill(g,i,aim,target,same?shownCast:null,move)){
        const delay=skillDelay(g,i)
        if(skillNotice)return
        if((delay||p.cd[i]>g.time||recastOpening(p,i,g.time)!=null)&&skillCostHint(i))return showCost(i)
        if(delay&&!delay.queue)skillNotice={i,reason:delay.reason,until:g.time+1}
        nextHud=0
      }
    }
  }
  const casting=i=>castMode(settings,pick.id,i)
  function desktopAim(i,owner){
    aimOwner=owner
    presses.press(casts[i],owner)
    casts[i].classList.add('aiming')
    castHint(i)
  }
  function startPreview(i,tap){
    skillNotice=null
    showQueuedCancel(null)
    g.input.previewAt=g.time
    // A drag can reveal Cancel before the next HUD refresh. Retire the
    // old tap target immediately, without touching kill or objective art.
    if(banners.firstElementChild?.classList.contains('teamAlert'))announce(null)
    statuses.close()
    tip.hide()
    g.input.bufferedSkill=null
    if(!instantBuff(pick,i))g.input.bufferedAttack=null
    cancelPursuit()
    previewSlot=i
    heldRecast=i===2&&(g.canRecast(p,i)||recastOpening(p,i,g.time)!=null)
    pressMark=tap
    keyHints.classList.add('casting')
    if(chargedSkill(pick.id,i))beginCharge(g,p)
    if(pick.id===110&&i===2&&p.volley){
      g.input.shape=burst
      g.input.preview=p.face
    }else g.input.shape=shape(pick,i,common)
  }
  function stopAim(){
    heldRecast=false
    presses.release(aimOwner)
    tip.hide()
    keyHints.classList.remove('casting')
    p.chargingAt=null
    if(typeof aimOwner==='string')root.querySelector('.aiming')?.classList.remove('aiming')
    pressMark=shownCast=gesture=adjustWheel=liftedMove=null
    g.input.dashPath=g.input.chargeGuide=null
    clearLandingWarning()
    describeTargetError()
    g.input.castTarget=g.input.skillIndicator=null
    g.input.castError=null
    g.input.castOrigin=null
    g.input.aiming=g.input.autoAim=false
    hint.textContent=''
    portraits.endAim();aimOwner=null;g.input.preview=null;g.input.cancel=false
    castGuard=null
    cancelState=null
    wheel.classList.remove('active','waiting','locked','canceling','tapAim','offsetTap')
    if(!wheel.hidden||!cancel.hidden)view.invalidateHud()
    wheel.hidden=true
    status.parentElement.style.removeProperty('--wheel-top')
    showQueuedCancel(null)
    cancel.hidden=true;cancel.classList.remove('active','waiting')
    releaseControl(cancel)
    if(cancelBox)status.parentElement.style.removeProperty('--aim-room')
    cancelBox=null
  }
  function clearCombat(keepStick=false,keepKeys=false){
    lockNotice=null
    endBarChoice()
    cancelLearning()
    endSteering()
    precision.clear()
    stopAim()
    attacks.clear();attackPointers.clear();feedback.clear();presses.clear()
    if(keepKeys){
      for(const key of held)if(!moveKeys.includes(key))held.delete(key)
    }else held.clear()
    g.input.bufferedSkill=g.input.bufferedAttack=null
    setAttackMode(null)
    if(keepStick&&joystick!=null||held.size)return
    movement.clear()
    resetStick()
  }
  function clear({keepRoute=false,keepStick=false,keepKeys=false}={}){
    live.close()
    statuses.close()
    comparison.hide()
    clearCombat(keepStick,keepKeys)
    panField.release()
    stopRecall()
    calls.close()
    reports?.close()
    allies.release()
    $('#portalMap').hidden=true
    if(!keepRoute||!g.input.order?.goal)g.input.order=null
    g.input.hover=g.input.dewHover=g.input.dewPress=g.input.spiritHover=g.input.movePreview=null
    endMapPan()
    mapMouse=mouseAim=null
  }
  function layout(useMouse){
    if(desktop()===useMouse)return
    clear()
    if(!useMouse){setFreeCamera(false);view.zoomBy(0)}
    setLayout(useMouse)
  }
  function setLayout(useMouse){
    root.classList.toggle('desktop',useMouse)
    cameraPanel.sync()
    reports?.close()
    reports?.fit()
    view.measureInfo()
    // Populate the newly visible panel before the next 100 ms HUD tick.
    if(useMouse)updateVitals(healingForecast(p,g.time,g))
    nextHud=0
  }
  let viewportWidth=innerWidth,viewportHeight=innerHeight,viewportRatio=devicePixelRatio,safeBounds
  // Browser layout can change before the resize notification. Reconcile
  // it before a new contact is recorded or a previous one is released.
  function checkViewport(e){
    if(e.pointerType==='mouse')return
    if(innerWidth!==viewportWidth||innerHeight!==viewportHeight)return resizeViewport()
    // A tap can finish before ResizeObserver runs. Check only lifts
    // that need a button hit test, never the stream of steering moves.
    if(e.type==='pointerup'&&safeBounds&&taps.tracksTap(e.pointerId)){
      const {x,y,width,height}=hud.getBoundingClientRect()
      if(x!==safeBounds.x||y!==safeBounds.y||width!==safeBounds.width||height!==safeBounds.height)
        pinActiveControls()
    }
  }
  for(const type of ['pointerdown','pointerup'])
    window.addEventListener(type,checkViewport,{signal,capture:true})
  // A trackpad can move while a finger is holding a skill, stick or map.
  // Passive handoff must not cancel a gesture or clear a movement order.
  const taps=bindBattleTaps(signal,root,dialog)
  const {contacts,interruptTouches,bindCommand}=taps
  const announce=announcement(banners,g,(button,send)=>{
    // A new structure or wave can replace the button under a held thumb.
    // Bind the original offer and validate the live match on release.
    bindCommand(button,e=>{
      if(aimOwner==null&&beforeCommand(e))send()
    })
  })
  const portraits=enemyPortraits($('#portraits'),g,activatePortrait,bindCommand)
  const dockPress=new WeakMap()
  function showDesktop(){
    if(!desktop()&&!contacts.size)setLayout(true)
  }
  function cancelPursuit(){
    if(g.input.order?.skill!=null)g.input.order=null
  }
  // The drag target is a button only after a skill has been released.
  // Keep the displayed request as the tap identity, even across a slow frame.
  function showQueuedCancel(request){
    if(request===shownQueue)return
    // Reserve the button's footprint before this paint. ResizeObserver
    // runs too late to protect labels on the first queued frame.
    if(!!shownQueue!==!!request)view.invalidateHud()
    shownQueue=request
    cancelButton.hidden=cancel.hidden=!request
    if(request){
      const i=request.i??request.skill
      cancelButton.setAttribute('aria-label','Cancel queued '+skillTitle(pick,i,skillForm(p,i,g.time)))
    }
  }
  function cancelPending(e,request=pendingCast(g.input)){
    // Settle all due ticks before canceling. A cast that already fired
    // cannot be undone, even if the HUD has not painted its cooldown yet.
    if(request&&beforeAction(e)&&cancelCastRequest(g,request)){
      showQueuedCancel(null)
      nextHud=0
    }
  }
  bindCommand(cancelButton,cancelPending,()=>shownQueue)
  function cancelWithRightClick(e){
    if(e.button===2&&learning){
      cancelLearning()
      e.preventDefault()
      e.stopPropagation()
      return true
    }
    if(e.button!==2||aimOwner==null&&!pendingCast(g.input))return false
    if(aimOwner==null)cancelPending(e)
    else{settleCharge(e);stopAim()}
    e.preventDefault()
    e.stopPropagation()
    return true
  }
  // A second button press is a pointermove, even when the skill button
  // has captured the pointer and the cursor is now over the battlefield.
  root.addEventListener('pointermove',e=>{
    if(paused)return
    if(e.pointerType==='touch'&&view.touchSample){
      const id=e.pointerId,now=performance.now()
      const drag=joystick===id||aimOwner===id||attackPointers.has(id)||precision.pointerId===id
      view.touchSample(drag?moveTime(e,now):e.timeStamp,now,drag)
    }
    if(barChoices.move(e))return
    if(joystick===e.pointerId)return move(e)
    if(mapOwner===e.pointerId)return pan(e)
    if(cameraPanel.pointerId===e.pointerId)return cameraPanel.shiftView(e)
    const mouse=e.pointerType==='mouse'
    if(mouse&&e.buttons&2&&cancelWithRightClick(e))return
    // A layout change can send the rest of a gesture to the field.
    // Route each sample by its original finger, just like the stick.
    if(learning?.id===e.pointerId)return trackLearning(e)
    if(aimOwner===e.pointerId)return aimMoves[previewSlot](e)
    if(precision.pointerId===e.pointerId)return precision.move(e)
    if(!mouse){
      if(attackPointers.has(e.pointerId))return slideAttack(e)
      return panField.move(e)
    }
    // Pointer-owned casts settle each sample on the captured button.
    if(typeof aimOwner==='string')settleCharge(e)
    // A concealed portrait can cause pointerleave without any movement.
    // Only a real cursor move can give up a keyboard cast's reserved slot.
    if(typeof aimOwner==='string'&&portraitCast(previewSlot)&&g.input.shape!==burst&&
       (portraits.target||e.target.closest('#portraits')))portraits.at(e.clientX,e.clientY)
  },{signal,capture:true})
  // On hybrid devices the hand doing the shopping need not be the one
  // steering. A layout switch here would clear movement before shop().
  function shoppingWhileMoving(e){
    return e.target.closest('#shop,#purchaseArea')&&
      (joystick!=null||moveKeys.some(k=>held.has(k))||g.input.order?.goal)
  }
  root.addEventListener('pointerdown',e=>{
    if(paused||cancelWithRightClick(e))return
    if(e.pointerType==='touch')view.touchSample?.(e.timeStamp)
    // Once a hold has opened the picker, the other thumb can start
    // steering. An undecided field tap still yields to the new press.
    if(e.pointerType!=='touch'||e.target!==stick)endBarChoice()
    panField.cancelTap()
    if(stickTap)stickTap.action=null
    if(tip.browsing)tip.hide()
    // Switching from the keyboard to a finger (or back to a mouse)
    // must not close the destination map underneath the new pointer.
    if(picker.contains(e.target)||e.target.closest('#signalMap')||shoppingWhileMoving(e))return
    const returning=e.pointerType==='touch'&&desktop()
    // A browser can snap a finger on the blank edge of the desktop dock
    // to the nearby Stats button. Check the actual contact before reflow.
    const hit=returning&&document.elementFromPoint(e.clientX,e.clientY)
    const fieldTouch=hit===overlay||hit?.id==='dock'
    // Touch browsers hit-test the compatibility click again after pointerup.
    // Keep click controls in place through that hit-test. Drag controls need
    // the new layout immediately to measure their touch radius.
    const button=e.target.closest('button')
    // On compact screens the desktop portrait can cover the resting
    // joystick. Capture a first drag there, but keep a still tap for Stats.
    if(returning&&p.hp&&hit?.closest('#combatStats')){
      const box=stick.getBoundingClientRect()
      const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
      if(Math.hypot(x,y)<=box.width/2){
        e.stopPropagation()
        layout(false)
        startStick(e,{activate:()=>options('Stats')},6)
        return
      }
    }
    if(returning&&!fieldTouch&&button?.onclick&&!button.onpointerdown)return
    if(returning&&button?.onpointerdown)dockPress.set(e,button.getBoundingClientRect())
    layout(e.pointerType==='mouse')
    // The browser hit-tested before the joystick became visible. Capture
    // this first drag on the stick so it moves the hero instead of the camera.
    if(fieldTouch&&document.elementFromPoint(e.clientX,e.clientY)===stick){
      e.stopPropagation()
      startStick(e)
      return
    }
    // Browsers can snap a field press to a button or send a press just
    // inside its curved rim to the field. Resolve only on pointerdown.
    if(e.pointerType!=='touch'||!p.hp||typeof aimOwner==='string'||returning&&!fieldTouch)return
    const surface=document.elementFromPoint(e.clientX,e.clientY)
    let nearby
    if(surface===overlay){
      // A second thumb can still attack while the first aims. A skill
      // that cannot take the wheel must not claim shared touch padding.
      nearby=(aimOwner==null?regionAt:attackRegionAt)(e.clientX,e.clientY)
      // A visible hero bar takes priority over invisible button padding.
      // Route it through the field so the joystick and pan still work.
      const tap=(nearby||button)&&fieldTap(e)
      if(tap){
        e.stopPropagation()
        combatPress(e,overlay,tap)
        return
      }
      if(!nearby)return
    }else{
      if(surface===e.target||e.target!==overlay&&!combatButtons.has(button))return
      nearby=surface?.closest('button')
      if(!combatButtons.has(nearby))return
    }
    if(nearby===button)return
    e.stopPropagation()
    if(nearby.classList.contains('spell'))nearby.onpointerdown(e)
    else combatPress(e,nearby)
  },{signal,capture:true})
  root.addEventListener('click',e=>{
    if(!paused&&desktop()&&!e.target.closest('#signalMap')&&!shoppingWhileMoving(e)&&
      (e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))layout(false)
  },{signal,capture:true})
  overlay.addEventListener('wheel',e=>{
    if(!desktop()||paused||endingAt!==null||g.input.camera||e.ctrlKey||e.metaKey||!e.deltaY)return
    e.preventDefault()
    view.zoomBy(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.height:1))
  },{signal,passive:false})
  root.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  const world=$('#world')
  let graphicsLost=false
  function syncResume(){
    const button=dialog.querySelector('.pauseMenu #resume')
    if(!button)return
    button.disabled=graphicsLost
    button.textContent=graphicsLost?'Restoring…':'Resume'
    if(graphicsLost)button.title='Waiting for the browser to restore graphics'
    else button.removeAttribute('title')
  }
  let liveMenu,finished=false
  function closeMenu(){
    liveMenu=null
    document.querySelector('dialog[open] .copyBuild')?.closest('dialog').close()
    document.querySelector('.shopPresets[open],.gearReplace[open],.heroReport[open]')?.close()
    dialog.close()
  }
  function resume(){
    if(graphicsLost||document.hidden)return options()
    if(g.winner!==null)return
    if(liveMenu){
      closeMenu()
      nextHud=0
      return
    }
    if(training&&speed!==g.practice.speed){
      speed=g.practice.speed
      clock.reset()
      practiceClock(training,stepButton,speed)
    }
    dialog.close();last=performance.now();nextHud=0;paused=false
    startPlaying()
    if(raf===null)scheduleFrame()
  }
  const recapButton=$('#deathRecap'),routeButton=$('#spawnRoute')
  const recapOpen=()=>dialog.open&&dialog.querySelector('.liveRecap')
  let updateRecapGear
  const countdown=()=>'Respawn in '+respawnClock(p,g.time)
  recapButton.onclick=()=>{
    if(paused||p.hp||p.sanctuary||!g.lastRecap)return
    clear()
    const event=g.combatLog.find(e=>e.recap===g.lastRecap)
    dialog.innerHTML=`<section class="liveRecap">
      <header><h2>Death recap</h2><span>${countdown()}</span><button aria-label="Close">×</button></header>
      ${breakdown(g.lastRecap,event)}
    </section>`
    bindRecaps(dialog)
    dialog.querySelector('.liveRecap header button').onclick=resume
    updateRecapGear=bindRecapGear(dialog,g,bindCommand,beforeCommand,shop)
    dialog.showModal()
  }
  function pauseMatch(){
    interruptTouches()
    if(liveMenu)closeMenu()
    paused=true
    clock.pause()
    countFrame()
    simulatedThrough=0
    awake.stop()
    radio.stop()
    clear()
    stopSounds()
  }
  function showScores(reveal=false){
    // The winning hit can land between input events and the next draw.
    // Only finishMatch() may transition from live scores to recorded results.
    if(g.winner!==null&&!finished)return
    const running=!g.practice&&g.winner===null
    if(running)clear({keepRoute:true})
    else if(!paused)pauseMatch()
    liveMenu=scoreboard(dialog,g,{running,reveal,copyGear,resume,again,beforeCommand,bindCommand,heroes:()=>quit(),home:()=>quit(home),
      drill:()=>{setFreeCamera(false);resume()}})
  }
  function loadBattle(hero,spell,match){
    const enemy=g.practice?g.heroes[1].hero:opponent
    quit(()=>start(root,dialog,hero,leave,spell,pool,home,g.practice?.botSpells??botSpells,g.difficulty,botLoadouts,enemy,match))
  }
  function again(){loadBattle(pick,common)}
  const training=$('#training'),stepButton=$('#practiceStep')
  const updateCast=training&&enemyCastClock(training,g)
  if(training){
    practiceClock(training,stepButton,speed)
    bindCommand(stepButton,advancePractice)
    // Practice replaces the four portrait slots with variable-width
    // controls. Leave the effect strip clear of the combo's next skill.
    const observer=new ResizeObserver(([entry])=>{
      // The strip has its own resize observer. Write on the next paint
      // so WebKit can deliver both measurements in separate passes.
      const width=Math.ceil(entry.contentRect.width)+6+'px'
      requestAnimationFrame(()=>{if(!signal.aborted)hud.style.setProperty('--training-width',width)})
    })
    observer.observe(training.parentElement)
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }
  if(training)training.onclick=()=>{
    pauseMatch()
    // Bind the new kit to fresh controls and models while the simulation
    // stays paused. Restart still creates a new match with the latest pick.
    function change(hero,spell,team){
      if(!changePracticeHero(g,hero,spell,team))return
      loadBattle(g.player.hero,g.player.common,g)
    }
    function targets(formation,motion){
      const count=g.heroes.length
      if(!placeTargets(g,formation,motion))return
      if(g.heroes.length!==count)loadBattle(g.player.hero,g.player.common,g)
      else{setFreeCamera(false);refreshShop();resume()}
    }
    practicePanel(dialog,g,{again,mini,change,targets,desktop,leave:()=>quit(),resume:jumped=>{
      if(jumped)setFreeCamera(false)
      refreshShop();resume()
    }})
  }
  function options(page='Skills'){
    if(g.winner!==null)return
    pauseMatch()
    let automatic=autoSkills(settings,p.hero.id)
    pauseMenu(dialog,g,desktop(),{page,resume,again,leave:()=>quit(),changed:name=>{
      if(name==='auto'||name==='autoByHero'){
        const enabled=autoSkills(settings,p.hero.id)
        if(enabled&&!automatic&&p.points)p.autoAt=skillDeadline(g.time)
        automatic=enabled
      }
      if(name==='sound'||name.endsWith('Volume')){configureAudio(settings);unlock()}
      if(name==='cameraElevation')view.zoomBy(0)
      if(name==='cameraMovement')cameraHelp()
      if(name==='cameraMovement'||name==='cameraShift')cameraPanel.sync()
      if(name==='targetInfo')view.measureInfo()
      if(name==='scoreGesture')live.configure()
      if(name==='skillLabels'&&!settings.skillLabels)
        for(const b of ranked)b.querySelector('.skillLabel')?.remove()
      if(name==='autoBuy')p.autoOrder=null
      if(name==='autoAttack'){
        g.input.autoTarget=null
        g.input.autoStopped=false
      }
      if(name==='skillIndicator')view.prepareIndicators()
      if(name==='preciseAttack'){
        if(settings.preciseAttack==='off'&&g.input.lock?.source==='precise')g.lockTarget(null)
        view.prepareIndicators()
      }
      if(name==='tapHealthBars'&&!settings.tapHealthBars&&g.input.lock?.source==='bar')g.lockTarget(null)
      if(name==='touchLayouts')syncTouch()
      if(name==='advanced'||name==='portraits'||name==='keyboard')syncButtons()
      if(name==='slideAttack'||name==='preciseAttack')syncSlide()
      save()
    }})
    syncResume()
  }
  const vanguard=vanguardControls($('#summon'),g,bindCommand,beforeAction)
  const {refresh:refreshShop,buy:buyOffer,inspect:inspectOffer}=quickBuy(root,g,settings,beforeCommand,bindCommand,shop,buttonIcon)
  function shop(initialRecipe){
    if(g.winner!==null)return
    // Keep only steering that already belongs to the field. An undecided
    // tap on a bar or the route stop must not fire through the catalog.
    if(g.practice)pauseMatch()
    else clear({keepRoute:true,keepStick:!stickTap,keepKeys:true})
    const onClose=()=>{refreshShop();resume()}
    const routeControls={bindCommand,beforeCommand,plan(){onClose();calls.plan()}}
    liveMenu=equipment(dialog,settings,{player:p,time:g.time,game:g,onSave:save,initialRecipe,
      liveClock:!g.practice&&matchTime,beforeCommand,routeControls,onClose})
  }
  dialog.addEventListener('cancel',e=>{
    e.preventDefault()
    const back=dialog.querySelector('.practicePicker footer button,.practiceMap button,.campGuide [data-back]')
    if(back)back.click()
    else resume()
  },{signal})
  // After a few repeated Escapes the browser closes the results anyway.
  // Bring them back instead of leaving a finished match with no way out.
  dialog.addEventListener('close',()=>{
    if(finished&&endingAt===null&&!dialog.open)showScores()
    else restoreCursor()
  },{signal})
  const updateScore=scoreDisplay($('#score'),g)
  const countFrame=frameCounter($('#frameRate'))
  const live=scoreInput($('#score'),$('#pause'),g,signal,()=>showScores(),()=>options('Settings'))
  // A flick with two fingers can suppress the next compatibility click.
  bindCommand($('#shop'),()=>shop())
  $('#combatStats').onclick=()=>options('Stats')
  const moon=$('#moon'),roam=$('#roam'),recall=$('#recall'),recovery=$('#recovery')
  // Use the physical key event's timestamp for shortcuts. Dispatching
  // a second synthetic click here would substitute its delivery time.
  const utilities=new Map()
  // The life ID advances on defeat. A press during the countdown has
  // the same ID as the next life, but cannot start a combat command.
  const activeLife=()=>p.hp?p.life:null
  function bindInspected(b,command,read){
    // The skill inspector owns the tap and consumes long presses.
    // Keep the original release time even when it forwards a second thumb.
    let press
    b.addEventListener('pointerdown',e=>{
      // The inspector accepts only the first finger on this button.
      // A second press must not replace its life or channel identity.
      if(!e.button&&(!press||press.up))press={id:e.pointerId,down:read()}
    },{capture:true,signal})
    // On a layout change the lift can land on the field. Keep the
    // timestamp with the original press before the inspector forwards it.
    document.addEventListener('pointerup',e=>{
      if(e.pointerId===press?.id)press.up=e
    },{capture:true,signal})
    for(const type of ['pointercancel','lostpointercapture']){
      document.addEventListener(type,e=>{
        if(e.pointerId===press?.id&&!press.up)press=null
      },{capture:true,signal})
    }
    b.onclick=e=>{
      const tap=press
      press=null
      if(tap?.up||!e.detail)command(tap?.up??e,tap?.down)
    }
  }
  function bindUtility(button,key,activate,read){
    const snapshot=()=>({life:activeLife(),value:read?.()})
    const use=(e,down=snapshot())=>{
      if(down.life===p.life&&!button.hidden&&!button.disabled&&beforeAction(e)){
        if(e.type==='keydown')presses.tap(button)
        activate(down.value)
      }
    }
    if(button===shadow)bindInspected(button,use,snapshot)
    else if(button===recall||button===recovery)bindCommand(button,use,snapshot,e=>{
      // Always allow the second Recall to cancel or board immediately.
      if(p.hp&&aimOwner==null&&!learning&&!(button===recall&&p.recall))return tip.inspectUtility(e)
    })
    else bindCommand(button,use,snapshot)
    utilities.set(key,use)
  }
  bindUtility(moon,'n',()=>{
    // Only Moonguard prevents casting. Other items can be used mid-aim.
    if(useActive(g,p)&&(!p.hp||p.moonUntil>g.time))stopAim()
  })
  bindUtility(roam,'y',()=>activateRoam(g,p))
  let roamHover=false
  roam.addEventListener('pointerenter',e=>{roamHover=e.pointerType==='mouse'},{signal})
  roam.addEventListener('pointerleave',()=>{roamHover=false},{signal})
  if(shadow)bindUtility(shadow,'t',()=>{
    if(g.shadow(p))attacks.discardTaps()
  })
  function startChannel(){
    // Due ticks have already run. Discard any older unsampled flick or
    // attack tap only after the channel starts successfully.
    movement.clear()
    attacks.clear()
    precision.clear()
    setAttackMode(null)
    g.input.bufferedAttack=null
    recallPrompt=''
  }
  let recallSequence=0,recallPrompt=''
  // A press meant to cancel or board can outlast a hit or arrival.
  // A second Recall in the same tick even has the same end time.
  bindUtility(recall,'f',down=>{
    if(down.sequence!==recallSequence||down.end!==p.recall||down.flight!==p.nimbus||down.travel)return
    if(p.recall)return g.toggleRecall(p)
    recallPrompt=channelHint('recall')
    nextHud=0
    if(!recallPrompt&&g.toggleRecall(p)){
      recallSequence++
      startChannel()
    }
  },()=>({sequence:recallSequence,end:p.recall,flight:p.nimbus,travel:!!p.teleport||g.portal.channel?.u===p}))
  bindUtility(recovery,'h',()=>g.recover(p))
  const mini=$('#mini'),walkButton=$('#openingWalk'),openingHint=$('#openingHint'),cycleHint=$('#cycleHint')
  function walkMap(point,e){
    if(beforeAction(e))view.mapOrders.walk(point,e)
  }
  // The command map is an overlay. The other thumb still steers.
  const mapLayout=minimapLayout(mini)
  function beforeRoute(e,walking){
    if(awaitingSpawn(g)){
      const life=p.life
      return beforeCommand(e)&&awaitingSpawn(g)&&p.life===life
    }
    if(!beforeAction(e))return false
    if(walking){
      if(joystick!=null||g.input.move.x||g.input.move.y)return 'Release movement controls first'
      if(p.moonUntil>g.time||p.teleport||g.portal.channel?.u===p)return 'Cannot move yet'
      movement.clear()
    }
    return true
  }
  const calls=signalPanel(root,g,view,()=>clear({keepRoute:true,keepStick:true}),signal,walkMap,mapLayout,bindCommand,beforeRoute,beforeCommand,buttonIcon)
  const portal=$('#portal'),picker=$('#portalMap')
  const reports=skillReports(root,g,view,signal,()=>!paused&&!liveMenu&&!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null,bindCommand,beforeAction,buttonIcon)
  const destinations=portalPicker(g,picker,mini,e=>!paused&&!channelHint()&&beforeAction(e),startChannel,channelHint,bindCommand)
  let spellMap=false
  function toggleMap(spell){
    g.input.bufferedSkill=null
    if(!picker.hidden&&spellMap===spell){picker.hidden=true;return}
    if(aimOwner!=null)stopAim()
    tip.hide()
    spellMap=spell
    picker.hidden=false
    destinations.open(spell)
    updatePortal()
    destinations.draw()
  }
  const laneTravel=()=>g.portal.channel?.u===p?g.portal.channel:null
  const travelPress=()=>({life:activeLife(),spell:p.teleport??null,lane:laneTravel()})
  // A held Cancel belongs to the original channel, even if a hit,
  // arrival or replacement occurs while catching up to the release.
  function travelCommand(e,spell,down=travelPress()){
    if(endingAt!==null||!beforeAction(e)||p.life!==down.life||
      down.spell!==(p.teleport??null)||down.lane!==laneTravel())return
    if(spell?down.spell:down.lane)interruptTravel(g,p,'Canceled')
    else if(spell?canUseCommon(g,p):g.portal.owner===p&&!p.teleport)toggleMap(spell)
  }
  bindCommand(portal,(e,down)=>travelCommand(e,false,down),travelPress)
  picker.querySelector('.travelCancel').onclick=()=>picker.hidden=true
  picker.oncontextmenu=e=>{e.preventDefault();picker.hidden=true}
  function channelHint(verb='teleport'){
    // A held steering or attack input would interrupt the channel on the
    // very next tick and spend Teleport's cancellation cooldown.
    if(joystick!=null&&(g.input.move.x||g.input.move.y))return 'Release the joystick to '+verb
    if(moveKeys.some(k=>held.has(k)))return 'Release '+bindings.move+' to '+verb
    if(steering?.active)return 'Release the right mouse button to '+verb
    if(attackPointers.size||precision.pointerId!=null||attackKeys())return 'Release Attack to '+verb
    return ''
  }
  function updatePortal(){
    const c=g.portal.channel
    portal.toggleAttribute('hidden',g.portal.owner!==p||!!p.teleport)
    if(!picker.hidden&&(spellMap?(!p.hp||p.commonReady>g.time):(portal.hidden||c)))picker.hidden=true
    if(!portal.hidden)labelText(portal,c?'Cancel · '+tenthsLeft(c.end,g.time)+'s':'Teleport')
  }
  function endMapPan(){
    mapLayout.release(mapOwner)
    mapOwner=g.input.camera=null
  }
  function mapPoint(e,box){
    box??=mini.getBoundingClientRect()
    return {x:100*(e.clientX-box.x)/box.width,y:100*(e.clientY-box.y)/box.height}
  }
  const onMap=i=>mapSkill(pick.id,i)
  // Keep this pointer separate from field hover, movement and beam steering.
  // Recompute the bearing as the player moves, even with a stationary mouse.
  function aimCursor(i){
    restoreCursor()
    if(!mapMouse||!onMap(i))return cursor(castOrigin(p,i,g.time))
    const point=mapPoint(mapMouse)
    const x=point.x-p.x,y=point.y-p.y
    return x||y?{...unit(x,y),distance:Math.hypot(x,y)}:null
  }
  function trackMapMouse(e){
    if(e.pointerType!=='mouse'||paused||contacts.size)return
    mapMouse={clientX:e.clientX,clientY:e.clientY}
  }
  mini.onpointerenter=trackMapMouse
  mini.onpointerleave=e=>{if(e.pointerType==='mouse')mapMouse=null}
  function pan(e){
    g.input.camera=mapPoint(e,mapLayout.box)
    if(g.input.freeCamera)g.input.freeCamera=g.input.camera
  }
  mini.onpointerdown=e=>{
    if(mapOwner!=null||paused)return
    if(e.pointerType==='mouse'&&e.button===0&&aimOwner==='click'&&onMap(previewSlot)){
      if(!beforeAction(e))return
      trackMapMouse(e)
      releaseSkill(previewSlot,aimCursor(previewSlot),null)
      stopAim()
      return
    }
    if(e.pointerType==='mouse'&&e.button===2){
      walkMap(mapPoint(e),e)
      return
    }
    allies.release()
    panField.release()
    // The captured thumb keeps its original map coordinates through a
    // toolbar resize, even before the browser delivers the resize event.
    if(e.pointerType!=='mouse')mapLayout.hold(e.pointerId)
    mapOwner=e.pointerId
    try{mini.setPointerCapture(mapOwner)}catch{}
    pan(e)
  }
  mini.onpointermove=e=>{
    trackMapMouse(e)
    if(mapOwner==null&&e.pointerType==='mouse'){
      mini.title=view.mapOrders.hit(mapPoint(e))?'Right-click or press End to follow the opening guide':''
    }
  }
  const stick=$('#stick')
  const stopRoute=routeStop(stick,g,beforeAction)
  const showOpening=openingWalk(walkButton,g,view.mapOrders,bindCommand,beforeRoute,()=>
    joystick==null&&aimOwner==null&&mapOwner==null&&!calls.open&&picker.hidden&&!dialog.open)
  // Measure travel and cancellation on the circular controls in CSS
  // pixels. Only the heading belongs on the tilted ground plane.
  function groundDirection(dx,dy){
    const {x,y}=view.groundDelta(dx,dy)
    return unit(x,y)
  }
  let dragStick,stickHome,stickTap
  const withinTap=e=>stickTap&&trackTap(e,stickTap,stickTap.radius)
  function resetStick(keepCapture=false){
    if(!keepCapture&&joystick!=null&&stick.hasPointerCapture(joystick))stick.releasePointerCapture(joystick)
    joystick=null
    dragStick=stickHome=stickTap=null
    releaseControl(stick)
    stick.classList.remove('steering','engaged')
    stick.lastChild.style.transform=''
    g.input.move={x:0,y:0}
    stick.style.transform=stick.style.pointerEvents=stick.firstChild.style.transform=''
  }
  function steerSample(e){
    if(withinTap(e))return
    stickTap=null
    const stickPoint=dragStick(e)
    const direction=stickPoint.active?groundDirection(stickPoint.x,stickPoint.y):{x:0,y:0}
    const origin=clock.tickEnd(simulationTime(),0)
    movement.record(Math.max(stamp(e.timeStamp),origin),direction,false,origin)
    g.input.move=direction
    return stickPoint
  }
  function move(e){
    if(e.pointerId!==joystick)return
    const starting=e.type==='pointerdown'||stickTap
    earlierMoves(e,steerSample)
    const point=steerSample(e)
    if(!point)return
    if(starting){
      stick.classList.add('engaged')
      // Keep other controls tappable when the floating circle crosses them.
      if(settings.stickMode==='follow')stick.style.pointerEvents='none'
    }
    const {x,y,left,top,active}=point
    stick.classList.toggle('steering',active)
    if(settings.stickMode==='follow')stick.style.transform='translate('+left+'px,'+top+'px)'
    stick.firstChild.style.transform='translate('+x+'px,'+y+'px)'
    if(active)stick.lastChild.style.transform='rotate('+Math.atan2(y,x)+'rad)'
  }
  function startStick(e,action,radius=fieldTapRadius){
    // An undecided tap must not reserve the joystick against a second thumb.
    if(stickTap&&joystick!==e.pointerId)resetStick()
    if(joystick!=null||paused||!p.hp)return
    liftedMove=null
    stickHome=stick.getBoundingClientRect()
    if(!action){
      action=stopRoute.tap(e)
      radius=6
    }
    if(action)stickTap={x:e.clientX,y:e.clientY,radius,action}
    dragStick=stickDrag(stickHome,e,settings.stickMode,settings.stickDeadZone)
    joystick=e.pointerId
    try{stick.setPointerCapture(joystick)}catch{}
    move(e)
  }
  stick.onpointerdown=startStick
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    root.addEventListener(type,e=>{
      if(e.pointerId===barChoices.pointerId)endBarChoice(e)
    },{capture:true,signal})
  }
  // WebKit can send the lift to the original field even after the
  // floating stick receives capture. Use the steering finger's ID.
  root.addEventListener('pointerup',e=>{
    if(!paused&&e.pointerType==='touch')view.touchSample?.(e.timeStamp)
    if(e.pointerId!==joystick)return
    if(e.target!==stick)e.stopPropagation()
    if(withinTap(e)){
      const {action}=stickTap
      resetStick()
      action?.activate(e)
      return
    }
    const at=inputTime(e),end=dragStick(e)
    const direction=end?.active?groundDirection(end.x,end.y):null
    if(direction)movement.record(at,direction)
    // Two simultaneous lifts can arrive stick first. Preserve the final
    // heading only for an already-held cast until its next preview.
    if(typeof aimOwner==='number'&&castTouch)
      liftedMove=end?direction:g.input.move
    resetStick()
    movement.record(at,keyDirection(),true)
  },{capture:true,signal})
  function cancelStick(e){
    if(e.pointerId!==joystick)return
    movement.clear()
    resetStick()
  }
  for(const type of ['pointercancel','lostpointercapture'])
    root.addEventListener(type,cancelStick,{capture:true,signal})
  function attackKeys(){
    if(settings.advanced&&held.has('z'))return 'minion'
    if(settings.advanced&&held.has('c'))return 'tower'
    return held.has('heroAttack')?'hero':held.has(' ')?'basic':null
  }
  function recordAttack(e,press,selection){
    const aim=desktop()?mouseAim:null
    const target=selection?.target??(press&&aim?view.pickEnemy(...aim):null)
    const direct=selection&&{target,life:selection.life,lock:g.input.lock}
    attacks.record(inputTime(e),attackKeys(),press,aim,target,e.pointerId,direct)
  }
  function yieldAttack(e){
    const id=precision.yieldToSkill()
    if(id==null)return
    // Transfer the hold at the skill's timestamp without a new press.
    attackPointers.set(id,{mode:'basic'})
    recordAttack(e)
  }
  function releaseAttack(e){
    const contact=attackPointers.get(e.pointerId)
    if(!contact)return
    if(e.type==='pointercancel'||e.type==='lostpointercapture')cancelAttack(contact,g.input)
    attackPointers.delete(e.pointerId)
    recordAttack(e)
  }
  const slideEnabled=()=>settings.advanced&&settings.slideAttack&&settings.preciseAttack==='off'
  const syncSlide=()=>$('#combat').classList.toggle('slideAttack',slideEnabled())
  function slideSample(e){
    const contact=attackPointers.get(e.pointerId)
    const mode=contact?.slide?.at(e,contact.mode)
    if(!mode)return
    contact.mode=mode
    g.input.bufferedSkill=null
    recordAttack(e,mode)
  }
  function slideAttack(e){
    const contact=attackPointers.get(e.pointerId)
    if(!contact?.slide)return
    const before=contact.mode
    earlierMoves(e,slideSample)
    slideSample(e)
    if(contact.mode!==before)feedback.press(contact.mode)
  }
  function fieldTap(e){
    if(e.pointerType!=='touch'||aimOwner!=null||precision.active||!p.hp)return
    const bar=barTap(e)
    if(bar)return bar
    const drop=view.pickDew(e.clientX,e.clientY,true)
    const spirit=!drop&&view.pickSpirit(e.clientX,e.clientY,true)
    if(!spirit&&!drop)return
    const life=p.life,ready=drop?.ready,state=spirit?.state,appeared=spirit?.appeared
    // A nearby teammate may collect the flower or wake the spirit while a
    // finger is down. Never redirect the gesture to a replacement pickup.
    const valid=()=>!paused&&p.hp&&p.life===life&&aimOwner==null&&!precision.active&&
      (drop?drop.tower.hp&&drop.ready===ready&&ready<=g.time&&inSight(g,drop,p.team):
        spirit.state===state&&spirit.appeared===appeared&&spiritVisible(g,spirit,p.team))
    return {valid,drop,activate(up){
      if(up.timeStamp-e.timeStamp>barTapMs||!valid()||!beforeAction(up)||!valid())return
      if(drop&&!needsDew(p)){g.notice('Health and mana full');return}
      const goal=drop||spiritDestination(spirit,p.team)
      if(!goal)return
      movement.clear()
      g.order(goal)
    }}
  }
  function commitBar(contact,up){
    if(paused||aimOwner!=null||precision.active||!contact.valid()||!beforeAction(up)||!contact.valid())return
    // Unlocking or saving a distant lock supersedes an older portrait
    // press even when the bar tap does not order a swing.
    portraits.cancelPresses()
    if(g.tapLock(contact.target,'bar'))feedback.press('basic')
  }
  function endBarChoice(e){
    const id=barChoices.pointerId
    if(id==null)return
    const contact=barChoices.release(e)
    if(stick.hasPointerCapture(id))stick.releasePointerCapture(id)
    if(contact)commitBar(contact,e)
  }
  function barTap(e){
    if(!settings.tapHealthBars)return
    // Take the painted bar at first contact. The camera and the target
    // may both have moved by the time this finger leaves the screen.
    const contact=view.barContact(e.clientX,e.clientY,e.timeStamp)
    if(!contact)return
    // A lost front bar cancels a quick tap. A hold can still open the
    // picker if two other targets from the original frame remain.
    const valid=()=>!paused&&aimOwner==null&&!precision.active&&
      (contact.valid()||contact.stack?.filter(c=>c.valid()).length>=2)
    const start=e.timeStamp
    return {bar:true,valid,start,stack:contact.stack,id:e.pointerId,x:e.clientX,y:e.clientY,activate(up){
      if(up.timeStamp-start<=barTapMs)commitBar(contact,up)
    }}
  }
  function combatPress(e,el=e.currentTarget,tap){
    if(el===overlay){
      if(floatingStick(settings.stickMode)&&e.pointerType==='touch'&&(joystick==null||stickTap)&&p.hp){
        const area=followZone(stick.parentElement.getBoundingClientRect(),stick.classList.contains('positioned')&&stick.getBoundingClientRect())
        if(e.clientX>=area.left&&e.clientX<area.right&&e.clientY>area.top&&e.clientY<=area.bottom){
          // A stationary tap can select a bar on open ground. A drag
          // still steers from this contact, even if it returns to the bar.
          startStick(e,tap??fieldTap(e))
          return
        }
      }
      if(panField.start(e,tap??fieldTap(e))){mouseAim=null;return}
      if(e.pointerType!=='mouse')return
      if(aimOwner==='click'&&e.button===0){
        if(!beforeAction(e))return
        mouseAim=[e.clientX,e.clientY]
        const selected=portraits.target&&portraits.at(e.clientX,e.clientY)
        releaseSkill(previewSlot,cursor(castOrigin(p,previewSlot,g.time)),selected)
        stopAim()
        return
      }
    }
    if(e.button===2){
      if(el!==overlay)return
      const contact=e.shiftKey||e.ctrlKey?null:view.enemyContact(e.clientX,e.clientY)
      if(!beforeAction(e))return
      const target=contact?.target
      if(target&&(contact.life!==target.life||!g.canFocus(target))){
        g.targetLost('Chase canceled')
        return
      }
      if(attackPointers.delete(e.pointerId)){
        attacks.clear()
        g.input.bufferedAttack=null
      }
      const ground=view.groundPoint(e.clientX,e.clientY)
      // A floating pickup icon projects past the actual collection radius.
      // Preserve enemy priority, attack-move and the player's queued route.
      const drop=!target&&!e.ctrlKey&&view.pickDew(e.clientX,e.clientY)
      const spirit=!target&&!drop&&!e.ctrlKey&&view.pickSpirit(e.clientX,e.clientY)
      const goal=drop||(spirit&&spiritDestination(spirit,p.team))
      movement.clear()
      g.order(goal||ground,target,e.shiftKey,e.ctrlKey)
      if(p.hp&&!target&&!e.shiftKey&&!e.ctrlKey){
        steering={id:e.pointerId,x:e.clientX,y:e.clientY,active:false}
        try{overlay.setPointerCapture(e.pointerId)}catch{}
      }
      return
    }
    if(e.button!==0||!p.hp)return
    // A second finger can attack without taking the skill's wheel.
    // A field tap or the aiming finger itself must not start an attack.
    if(aimOwner!=null&&(typeof aimOwner!=='number'||e.pointerType!=='touch'||aimOwner===e.pointerId||
       el===overlay))return
    const contact=el===overlay?view.enemyContact(e.clientX,e.clientY):null
    if(el===overlay&&e.shiftKey){
      const target=contact?.target
      if(!beforeAction(e)||target&&contact.life!==target.life)return
      g.input.bufferedSkill=null
      if(g.lockTarget(target===g.lockedTarget()?null:target))portraits.cancelPresses()
      return
    }
    if(pendingCast(g.input)){
      cancelPending(e)
      if(!p.hp||g.winner!==null)return
    }
    const mode=el.dataset.attack||'basic'
    feedback.press(mode)
    if(el.id==='attack'&&settings.preciseAttack!=='off'&&e.pointerType==='touch'){
      precision.start(e,aimOwner!=null)
      return
    }
    if(el===overlay){
      endSteering(true)
      mouseAim=[e.clientX,e.clientY]
    }
    const slide=e.pointerType==='touch'&&slideEnabled()
      ?attackSlide(attackButtons,e):null
    attackPointers.set(e.pointerId,{mode,slide})
    recordAttack(e,mode,el===overlay?g.input.lock||contact:null)
    try{el.setPointerCapture(e.pointerId)}catch{}
  }
  for(const el of [$('#attack'),overlay,...root.querySelectorAll('.aux')])el.onpointerdown=combatPress
  // Assistive activation can send a click with no pointer sequence.
  // Physical contacts already committed on press or lift, including
  // those whose compatibility click lands on a different HUD button.
  function standaloneTap(button,activate){
    button.addEventListener('click',e=>{
      if(e.defaultPrevented||e.detail||e.pointerType||paused||dialog.open||liveMenu)return
      if(aimOwner!=null||learning||precision.active||tip.inspecting||calls.open||reports?.open||!picker.hidden)return
      if(button.hidden||button.disabled||!button.isConnected)return
      activate(e)
    },{signal})
  }
  for(const button of [$('#attack'),...root.querySelectorAll('.aux')])standaloneTap(button,e=>{
    const mode=button.dataset.attack||'basic'
    if(mode!=='basic'&&!settings.advanced||!beforeAction(e))return
    if(pendingCast(g.input))cancelPending(e)
    feedback.press(mode)
    // A tap uses the current lock or filter, never a stale mouse hover.
    attacks.record(inputTime(e),attackKeys(),mode)
  })
  function finishBattlePointer(e){
    // A pinned minimap and its signal menu can have different owners.
    // Only the scouting finger may return the camera to the player.
    if(mapOwner===e.pointerId)return endMapPan()
    if(cameraPanel.pointerId===e.pointerId)return cameraPanel.endShift(e)
    allies.release(e.pointerId)
    if(e.pointerType!=='mouse')panField.release(e)
    if(learning?.id===e.pointerId)return trackLearning(e)
    if(e.pointerId===aimOwner&&e.type!=='pointerup')stopAim()
    // The field handles mouse chords separately, including recapture
    // when only one of the two buttons was released.
    if(e.pointerType==='mouse'&&e.target===overlay)return
    if(e.pointerId===precision.pointerId){
      if(e.type!=='pointerup')precision.lost(e)
      else if(precision.release(e))recordAttack(e,'basic',precision.releaseLock)
    }else if(attackPointers.has(e.pointerId)){
      if(e.type==='pointerup')slideAttack(e)
      releaseAttack(e)
    }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    root.addEventListener(event,finishBattlePointer,{capture:true,signal})
    overlay.addEventListener(event,e=>{
      if(e.pointerType!=='mouse')return
      // Chrome can drop capture when just one of two buttons is released.
      // Keep the remaining command attached until its own button comes up.
      if(event==='lostpointercapture'&&
          ((e.buttons&2)&&steering?.id===e.pointerId||(e.buttons&1)&&attackPointers.has(e.pointerId))){
        try{overlay.setPointerCapture(e.pointerId)}catch{}
        return
      }
      releaseAttack(e)
      panField.release(e)
      if(steering?.id===e.pointerId)endSteering(false,event==='pointerup'?e:null)
    },{signal})
  }
  overlay.onpointermove=e=>{
    if(e.pointerType!=='mouse')return
    if(panField.move(e))return
    if(!paused&&!contacts.size){
      showDesktop()
      fieldPointer=mouseAim=[e.clientX,e.clientY]
      attacks.move(stamp(e.timeStamp),mouseAim,clock.tickEnd(simulationTime(),0))
      // Only the first press and final release get pointerdown/up.
      // Let a new attack or move replace the previous mouse command.
      if(!(e.buttons&1))releaseAttack(e)
      if((e.buttons&3)===3&&(e.button===0||e.button===2)){
        combatPress(e)
        return
      }
    }
    if(steering?.id===e.pointerId){
      if(!(e.buttons&2))endSteering(false,e)
      else if(!steering.active&&Math.hypot(e.clientX-steering.x,e.clientY-steering.y)>=8){
        // Finish the click leg before switching to continuous steering.
        if(!beforeAction(e)){endSteering();return}
        steering.active=true
        g.input.order=null
        p.route=null
      }
      if(steering?.active)movement.record(inputTime(e),steerDirection())
    }
  }
  // A temporary teammate view must not turn an existing drag or beam.
  // Keep the player's screen position in Follow, or the fixed ground
  // under the cursor in Free. Pointer changes still steer in either mode.
  let heldView
  function steeringAim(continuing){
    if(!continuing)return cursor()
    const center=view.cameraCenter(),free=g.input.freeCamera
    return cursor({
      x:center.x-(free?free.x-p.x:heldView.x),
      y:center.y-(free?free.y-p.y:heldView.y)
    })
  }
  function steerDirection(){
    const d=steeringAim(heldView?.steering===steering)
    return d?.distance>.45?{x:d.x,y:d.y}:{x:0,y:0}
  }
  // A menu or button can cover a still cursor and disappear again. There is
  // no pointermove afterwards, so pick up the position here.
  // A click on that menu or button was not an aim, so wait for the mouse.
  let clicked,fieldPointer
  // Opening and closing a panel between paints can suppress the browser's
  // pointerenter entirely. Recover only a stationary, unclicked field aim.
  const forgetPointer=()=>{fieldPointer=null}
  window.addEventListener('blur',forgetPointer,{signal})
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)forgetPointer()},{signal})
  window.addEventListener('pointermove',e=>{
    if(fieldPointer&&(e.clientX!==fieldPointer[0]||e.clientY!==fieldPointer[1]))forgetPointer()
  },{signal,capture:true})
  function restoreCursor(){
    if(!mouseAim&&fieldPointer&&!paused&&desktop()&&!contacts.size&&picker.hidden&&
      !dialog.open&&document.elementFromPoint(...fieldPointer)===overlay)mouseAim=fieldPointer
  }
  window.addEventListener('pointerdown',e=>{
    forgetPointer()
    clicked=e.pointerType==='mouse'&&e.target!==overlay?[e.clientX,e.clientY]:null
  },{signal,capture:true})
  overlay.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||paused||contacts.size)return
    if(clicked?.[0]===e.clientX&&clicked[1]===e.clientY)return
    fieldPointer=mouseAim=[e.clientX,e.clientY]
  }
  overlay.onpointerleave=e=>{
    if(!paused&&typeof aimOwner==='string'&&e.pointerType==='mouse')settleCharge(e)
    mouseAim=null;g.input.hover=null
    attacks.move(stamp(e.timeStamp),null,clock.tickEnd(simulationTime(),0))
  }
  function cursor(origin){
    if(!mouseAim)return null
    const {x,y}=view.aim(...mouseAim,origin)
    return x||y?{...unit(x,y),distance:Math.hypot(x,y)}:null
  }
  const upgrades=[...root.querySelectorAll('.upgrade')]
  const comparison=bindUpgradePreview(g,hud,upgrades,taps,beforeCommand,
    ()=>!desktop()&&!learning&&!tip.inspecting&&!paused&&!liveMenu&&!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null)
  const commonButton=$("#common")
  commonButton.classList.toggle('smite',common==='smite')
  const casts=[...skills,commonButton],aimMoves=[]
  // The objective buttons now share the signal column. Cancel stays
  // in the same spot for the drag, including through a toolbar resize.
  function cancelTarget(){
    if(!castTouch)return cancel
    return cancelBox??=cancel.getBoundingClientRect()
  }
  function fitCancelLabel(){
    // The skill can sit against a cutout or stay pinned outside the
    // resized HUD. Clamp just the caption, keeping the aim origin fixed.
    const label=wheel.querySelector('b')
    label.style.setProperty('--from-left',parseFloat(wheel.style.left)-safeBounds.left+'px')
    label.style.setProperty('--from-top',parseFloat(wheel.style.top)-safeBounds.top+'px')
  }
  function refreshCancel(now){
    const state=castGuard.state(now)
    if(state==='waiting'){
      const fraction=castGuard.progress(now)
      wheel.style.setProperty('--cancel-progress',fraction)
      if(!wheel.classList.contains('edge'))cancel.style.setProperty('--cancel-progress',fraction)
    }
    if(state===cancelState)return
    if(state&&!cancelState&&castTouch)fitCancelLabel()
    cancelState=state
    g.input.cancel=state==='active'
    wheel.classList.toggle('canceling',!!state)
    for(const el of [wheel,cancel]){
      el.classList.toggle('active',g.input.cancel)
      el.classList.toggle('waiting',state==='waiting')
    }
    const label=wheel.querySelector('b'),text=state==='waiting'?'Hold to cancel':'Release to cancel'
    if(label.textContent!==text)label.textContent=text
  }
  for(const b of [shadow,common==='teleport'&&commonButton,recovery,recall,moon,roam]){
    if(b)b.addEventListener('pointerdown',e=>{
      if(!e.button&&aimOwner==null&&p.hp)presses.press(b,e.pointerId)
    },{signal})
  }
  casts.forEach((b,i)=>{
    if(i===3&&common==='teleport'){
      bindInspected(b,(e,down)=>travelCommand(e,true,down),travelPress)
      return
    }
    standaloneTap(b,e=>{
      const action=skillAction(i),tap=castPress(i)
      if(!beforeAction(e))return
      lockNotice=null
      presses.tap(b)
      if(action!=='cast')return learnOnPress(i,action)
      startPreview(i,tap)
      releaseSkill(i,null,null)
      stopAim()
    })
    let start,radius,edge,lastX,lastY,thumb
    b.onpointerdown=e=>{
      const action=skillAction(i)
      const tap=castPress(i)
      if(e.button!==0||!beforeAction(e)||action!=='cast'&&p.ranks[i])return
      if(aimOwner==='click'){
        const same=i===previewSlot
        stopAim()
        if(same)return
      }
      if(aimOwner!=null)return
      cancelLearning()
      lockNotice=null
      try{b.setPointerCapture(e.pointerId)}catch{}
      presses.press(b,e.pointerId)
      castTouch=e.pointerType!=='mouse'
      if(action!=='cast'){
        learning={i,action,id:e.pointerId,x:e.clientX,y:e.clientY}
        if(castTouch&&settings.holdSkillInfo)tip.hold(i,e.timeStamp)
        return
      }
      yieldAttack(e)
      // An instant press never owns the wheel. Releasing that finger
      // cannot fire twice or cancel another finger's next cast.
      if(castTouch&&settings.touchCast==='press'&&(i===3||p.ranks[i])&&unaimedSkill(pick,i,common)){
        statuses.close()
        tip.hide()
        releaseSkill(i,null,null)
        return
      }
      aimOwner=e.pointerId
      castGuard=cancelGuard(castTouch?settings.cancelDelay:0)
      start=wheelStart(e,dockPress.get(e)??b.getBoundingClientRect(),castTouch?wheelOrigin(settings,pick.id):'finger')
      lastX=start.startX;lastY=start.startY
      edge=castTouch&&settings.edgeCancel
      castDragged=false
      radius=wheelRadius(settings,pick.id,b.clientWidth,castTouch)
      adjustWheel=castTouch&&i<3&&minimapWheel(pick,i,settings.minimapAim)
      startPreview(i,tap)
      if(castTouch&&settings.holdSkillInfo&&!chargedSkill(pick.id,i)&&!heldRecast&&skillForm(p,i,g.time)?.mode!=='free')tip.hold(i,e.timeStamp)
    }
    function aimSample(e){
      if(e.pointerId!==aimOwner)return
      // A single dispatch can straddle the automatic dash. Commit it
      // with the last aim and Cancel state from before its deadline.
      if(p.chargingAt!=null)settleCharge(e)
      if(e.pointerId!==aimOwner||tip.blocksAim(e))return
      // A fresh portrait may appear under a stationary finger. Keep
      // the last preview for that point, including a pending cancel.
      const manual=movedFromPress(e,start,castTouch?settings.skillBuffer:undefined)
      // Preserve the visible Cancel or aim decision on a rounded lift.
      // A return inside the tap buffer still requests smart targeting.
      if(castDragged&&lastX===e.clientX&&lastY===e.clientY)return
      if(manual&&(castTouch||shownCast&&gesture)&&roundedLift(e,lastX,lastY))return
      lastX=e.clientX;lastY=e.clientY
      if(!castDragged){
        if(!manual)return
        tip.hide()
        castDragged=true
        // Reserve the wheel and Cancel before the first drag frame.
        // ResizeObserver runs after the world labels have been placed.
        view.invalidateHud()
        cancel.hidden=!!edge
        if(castTouch){
          wheel.style.left=start.x+'px'
          wheel.style.top=start.y+'px'
          wheel.style.width=radius*2+'px'
          sizeAimBuffer(wheel,skillTapRadius(settings.skillBuffer),start)
          wheel.classList.toggle('edge',!!edge)
          wheel.hidden=false
          fitWheelCaption()
        }
      }
      const x=manual?e.clientX-start.x:0,y=manual?e.clientY-start.y:0
      const target=manual&&!edge?cancelTarget():null
      const raw=pointerDrag(e,x,y,radius,edge,target)
      // A resize can move a portrait under the held Cancel circle before
      // the next layout pass. The dashed wheel still allows portrait aim.
      const overCancel=castTouch&&!edge&&raw.cancel
      const dragTarget=manual&&!overCancel&&portraitCast(i)&&g.input.shape!==burst
        ?portraits.at(e.clientX,e.clientY,castTouch):portraits.select(null,overCancel)
      // A gold Cancel meter still allows the shot to fire. Keep the
      // fine minimap heading until the sampled hold actually completes.
      const wasActive=adjustWheel&&castGuard.state(e.timeStamp)==='active'
      castGuard.move(manual&&!dragTarget&&raw.cancel,e.timeStamp)
      const drag=adjustWheel?adjustWheel(raw,mapOwner!=null&&contacts.has(mapOwner),{
        wasActive,active:castGuard.state(e.timeStamp)==='active'
      }):raw
      thumb=drag
      gesture=!manual?null:{...groundDirection(drag.x,drag.y),fraction:drag.fraction}
    }
    aimMoves[i]=e=>{
      thumb=null
      earlierMoves(e,aimSample)
      aimSample(e)
      if(e.pointerId!==aimOwner||!castDragged)return
      // The full path determines continuous dwell and minimap steering.
      // Update the HUD once, even if the last sample was stationary.
      refreshCancel(e.timeStamp)
      if(castTouch&&thumb){
        wheel.firstChild.style.transform='translate('+thumb.x+'px,'+thumb.y+'px)'
        wheel.classList.toggle('locked',!!portraits.target)
        wheel.classList.toggle('tapAim',!gesture)
      }
    }
  })
  // WebKit can deliver pointerup to the field when the first touch moves
  // the desktop skill dock. Match the initiating finger before hit testing
  // the newly exposed controls, even if the button has pointer capture.
  root.addEventListener('pointerup',e=>{
    if(!finishAim(e,e.pointerId))return
    const i=previewSlot
    if(!casts[i].contains(e.target))e.stopPropagation()
    // A quick flick can end between delivered moves. Sample the last
    // position only if simulation catch-up left this cast in progress.
    aimMoves[i](e)
    if(g.input.cancel||tip.held(e.timeStamp)){stopAim();return}
    if(!castTouch&&!castDragged&&casting(i)==='click')return desktopAim(i,'click')
    else releaseSkill(i,gesture)
    stopAim()
  },{capture:true,signal})
  const hotkeys='qerg'
  const basic=$('#attack')
  const attackButtons={basic,minion:$('#lastHit'),tower:$('#attackTower')}
  const combatButtons=new Set([...Object.values(attackButtons),...skills])
  const feedback=attackFeedback(attackButtons,reducedMotion,signal)
  const updateAttackHints=bindAttackHints(g,attackButtons,reducedMotion,describeControl)
  const updateAttackTiming=bindAttackTiming(attackButtons,describeControl)
  const regionAt=combatRegions(attackButtons,skills)
  const attackRegionAt=combatRegions(attackButtons,[])
  const updateCombo=training&&comboHud($('#comboHud'),g,{A:basic,1:skills[0],2:skills[1],3:skills[2],4:shadow},()=>{
    training.click()
    dialog.querySelector('#comboToggle').click()
  })
  // Changing the target filter should never erase the current empowered
  // form. Keep both parts of the accessible name in sync, even between ticks.
  let attackForm='',attackGlow=false
  function attackLabel(mode){
    const label=mode==='hero'?'Attack heroes only':'Attack'
    basic.setAttribute('aria-label',attackForm?label+' · '+attackForm:label)
  }
  function updateAttackForm(hits){
    let name='',index=0
    switch(pick.id){
      case 166:if(p.charge>g.time)name='Valiant Charge';break
      case 537:
        if(p.thunderHit>g.time){name='Wish of the Living';index=1}
        break
      case 129:if(p.empowered>g.time)name='Cleave';break
      case 193:if(p.empowered>g.time)name='Blade Tempest dash';break
      case 167:if(p.empowered>g.time)name='The Great Sage';break
      case 114:if(p.slam>g.time)name='Overcharge!';break
      case 117:if(p.hammer>g.time)name='Storm and Stress';break
      case 105:if(heavyReady(p))name='Heavy strike';break
      case 112:if(barrageReady(p,g.time))name='Suppressive Fire';break
      case 152:if(iciclesReady(p,g.time))name='Three icicles';break
      case 174:if(p.nextBolt>g.time)name='Extra bolt';break
      case 169:{
        const triple=hits===3,volley=p.multi>g.time
        if(triple)name=volley?'Triple Shot and Arrow Volley':'Triple Shot'
        else if(volley)name='Arrow Volley'
        break
      }
      case 538:
        index=spearCount(p,g.time)
        name=spearForms[index]?.name||''
        break
    }
    if(!p.hp){name='';index=0}
    if(index!==shownForm){
      shownForm=index
      basic.style.backgroundImage=index?'url("'+attackIcons[index].src+'")':''
    }
    const glow=!!name&&(!p.hurricane||basicDeadline(p)<=g.time+attackTapWindow+1e-8)
    if(glow!==attackGlow){
      attackGlow=glow
      basic.classList.toggle('empowered',glow)
    }
    if(name===attackForm)return false
    attackForm=name
    attackLabel(g.input.attackMode)
    return true
  }
  let displayedAttack=null
  function setAttackMode(mode){
    g.input.attackMode=mode
    g.input.attack=!!mode
    if(displayedAttack===mode)return
    const button=key=>key==='hero'?basic:attackButtons[key]
    button(displayedAttack)?.classList.remove('held')
    button(mode)?.classList.add('held')
    basic.dataset.key=mode==='hero'?'Heroes':'Space'
    attackLabel(mode)
    displayedAttack=mode
  }
  const auxiliary=[$('#lastHit'),$('#attackTower')]
  const controls=[
    ...skills.map((button,i)=>[button,'skill',i]),
    ...Object.values(attackButtons).map(button=>[button,'attack']),
    [commonButton,'common'],[moon,'item'],[recall],[recovery],[roam],[shadow]
  ].filter(([button])=>button).map(([button,action,i])=>({button,action,i,reason:'',queued:false}))
  function blocked(action,i){
    if(i===2&&pick.id===142&&g.canRecast(p,i))return ''
    if(action==='common')return commonActionLock(p,g.time)
    return controlLock(p,g.time,action)
  }
  function describeControl(button){
    const rank=button.classList.contains('rankedSkill')?button.lastElementChild.textContent:''
    const finish=button.dataset.crystal
    const description=[button.dataset.queueHint||button.dataset.blocked,button.dataset.manaHint,button.dataset.recastHint,finish,button.dataset.interrupt,button.dataset.precisionHint||button.dataset.timingHint,button.dataset.lastHit,button.dataset.towerRisk,button.dataset.approach,button.dataset.targetHint,button.dataset.terrainHint,button.dataset.swingHint,button.dataset.echoHint,button.dataset.noteHint,button.dataset.brandHint,button.dataset.chargeHint,button.dataset.dashHint,button.dataset.moonHint,button.dataset.starHint,button.dataset.blastHint,button.dataset.magmaHint,button.dataset.tremorHint,button.dataset.whirlHint,button.dataset.vaultHint,button.dataset.heartHint,button.dataset.searchHint,button.dataset.landingHint,button.dataset.riverHint,rank,button.dataset.learning,button.dataset.smiteTarget,button.dataset.damage,button.dataset.smiteHint,button.dataset.aidHint].filter(Boolean).join(' · ')
    if(description)button.setAttribute('aria-description',description)
    else button.removeAttribute('aria-description')
  }
  function updateLocks(queuedSkill){
    const clock=skillWait(g)
    keyHints.classList.toggle('queued',queuedSkill!=null)
    const target=queuedSkill!=null&&pendingSkillTarget(g)
    const description=queuedSkill!=null?['Queued',target&&attacker(target),clock?.reason,clock&&clock.wait+' remaining',clock?.expires&&'Recast may expire'].filter(Boolean).join(' · '):''
    for(const state of controls){
      const {button,action,i}=state
      const reason=p.hp?blocked(action,i):''
      if(action==='common'&&commonNotice&&(reason!==commonNotice.reason||p.commonReady>g.time)){
        if(g.message===commonNotice.text)g.until=0
        commonNotice=null
        nextHud=0
      }
      const queued=action==='skill'&&queuedSkill===i
      const progress=queued?clock?.fraction:undefined
      if(progress!==state.progress){
        state.progress=progress
        if(progress!=null)button.style.setProperty('--queue-turn',progress.toFixed(4)+'turn')
        else button.style.removeProperty('--queue-turn')
      }
      const hint=queued?description:undefined
      if(reason===state.reason&&hint===state.queueHint)continue
      if(hint!==state.queueHint){
        state.queueHint=hint
        if(hint)button.dataset.queueHint=hint
        else delete button.dataset.queueHint
        if(queued&&clock)button.firstChild.dataset.queueWait=clock.expires?'At risk':clock.wait
        else delete button.firstChild.dataset.queueWait
      }
      if(queued!==state.queued){
        state.queued=queued
        button.toggleAttribute('data-queued',queued)
        nextHud=0
      }
      if(reason!==state.reason){
        state.reason=reason
        if(reason)button.dataset.blocked=reason
        else delete button.dataset.blocked
      }
      describeControl(button)
    }
  }
  function heldLock(i){
    const action=i===3?'common':'skill'
    const reason=blocked(action,i)
    return reason&&(castLockHint(p,g.time,action)||reason)
  }
  function skillCostHint(i){
    if(i<3&&skillForm(p,i,g.time)?.mode)return ''
    const opening=nextRecast(p,i,g.time)
    if(opening)return opening.hint
    const end=i===3?p.commonReady:p.cd[i]
    const left=cooldownText(end,g.time,settings.skillDecimals)
    if(left)return 'Cooling down · '+left+'s'
    return i<3?manaHint(p,i):''
  }
  function delayHint(i,confirm){
    const cost=skillCostHint(i)
    if(cost)return {text:cost}
    const delay=skillDelay(g,i)
    if(!delay)return
    if(!delay.queue)return {text:delay.wait?delay.reason+' · Locked '+delay.wait:heldLock(i)||delay.reason}
    if(g.input.castError)return {text:g.input.castError}
    if(delay.expires)return {text:(skillForm(p,i,g.time)?.label||'Free cast')+' may expire'}
    const landing=i===2&&p.star?.returning?' for landing':''
    return {queueSlot:i,text:confirm+' to queue'+landing+(delay.wait?' · '+delay.wait:'')}
  }
  function castHint(i){
    const form=i<3?skillForm(p,i,g.time):undefined
    const confirm=aimOwner==='click'?'Left-click':'Release'
    const reason=i===3?heldLock(i)||skillCostHint(i)||g.input.castError||(terrainWarning?.blocked&&terrainWarning.text):
      delayHint(i,confirm)?.text||(!form?.mode&&g.input.castError)
    const name=i===3?(common==='smite'&&p.jungle?'Smite Aura':spell.name):skillTitle(pick,i,form)
    const action=form?.action??(form?.mode==='free'?'spend 6 Resolve':g.input.skillIndicator?.approach!=null?'approach and cast':'cast')
    const timer=p.chargingAt!=null?'Auto in '+chargeRemaining(p,g.time)+' · ':''
    const warning=terrainWarning?terrainWarning.text+' · ':timer
    const where=onMap(i)?(mapMouse?'Minimap':'Aim on field or map'):name
    // A stationary mouse press with click confirmation enters aiming
    // on release. Dragging that same button commits on release instead.
    const clickPending=typeof aimOwner==='number'&&!castDragged&&casting(i)==='click'
    const prompt=g.input.cancel?'Release to cancel':clickPending?'Release to aim':
      reason||warning+confirm+' to '+action+' · Right-click to cancel'
    const text=where+' · '+prompt
    if(hint.textContent!==text)hint.textContent=text
  }
  const touchNodes=controlNodes(root)
  function fitSafeArea(){
    const box=hud.getBoundingClientRect()
    if(safeBounds&&(box.x!==safeBounds.x||box.y!==safeBounds.y||box.width!==safeBounds.width||box.height!==safeBounds.height))
      endBarChoice()
    safeBounds=box
    if(castTouch&&cancelState)fitCancelLabel()
    fitTouchWidth(hud,safeBounds.width)
  }
  function syncTouch(){
    const layout=layoutFor(settings.touchLayouts,orientation(),pick.id)
    applyTouchLayout(touchNodes,layout)
    hud.classList.toggle('portraitArc',!shadow&&keepsPortraitArc(layout))
    calls.fit()
    reports?.fit()
  }
  fitSafeArea()
  syncTouch()
  const tip=skillTip(g,$('#dock'),casts,upgrades,shadow,basic,taps,signal)
  let bindings
  function syncButtons(){
    bindings=matchKeys(settings)
    $('#keys > b').textContent=bindings.move
    for(const [button,key,title] of [
      [attackButtons.minion,bindings.minion,'Attack minions and monsters'],
      [attackButtons.tower,bindings.tower,'Attack towers and crystal'],
      [recall,bindings.recall,'Recall to base'],
      [recovery,bindings.recovery,'Recover health and mana for 5s'],
      [commonButton,bindings.common,commonButton.getAttribute('aria-label')]
    ]){
      button.dataset.key=key
      button.setAttribute('aria-keyshortcuts',key)
      if(button!==commonButton)button.title=key+' · '+title
    }
    skills.forEach((b,i)=>{
      const key=bindings.skills[i]
      b.querySelector('small').textContent=key
      b.setAttribute('aria-keyshortcuts',key)
    })
    $('#combat').classList.toggle('advanced',settings.advanced)
    syncSlide()
    if(settings.advanced)basic.before(...auxiliary)
    else for(const b of auxiliary)b.remove()
    cycleHint.hidden=!settings.portraits||!openingHint.hidden
    if(!settings.portraits&&g.input.lock?.source==='portrait')g.lockHero(null)
    portraits.update(false)
  }
  const labels=new Map([[basic,'Space'],[$('#shop'),'B'],[$('#score'),'Tab']])
  for(const [button,key] of labels)if(button)button.dataset.key=key
  syncButtons()
  basic.setAttribute('aria-keyshortcuts','Space Shift+Space F4')
  let shownForm=0
  function preloadIcon(src){
    const image=new Image()
    image.src=src
    return image
  }
  alternateIcons(pick.id).forEach(preloadIcon)
  if(!g.practice){
    for(const icon of ['tower-red','crystal-red','overlord','tyrant','overlord-dark','tyrant-dark','storm'])
      preloadIcon('assets/notify-'+icon+'.png')
    for(const icon of ['guard-blue','skills/common-smite','signal-smite-cooldown'])
      preloadIcon('assets/'+icon+'.png')
  }
  const attackIcons=pick.id===538?spearForms.map((form,i)=>form&&preloadIcon('assets/skills/538-attack'+i+'.png')):
    pick.id===537?[null,preloadIcon('assets/skills/537-passive.png')]:null
  upgrades.forEach((button,i)=>{
    button.setAttribute('aria-keyshortcuts',i+1)
    button.dataset.key=i+1
  })
  const pressedKeys=new Map()
  window.addEventListener('keydown',e=>{
    if(endingAt!==null&&!e.repeat&&['Escape','Enter',' '].includes(e.key)){
      e.preventDefault()
      results()
      return
    }
    if(e.key==='Control'&&!paused&&!liveMenu&&!e.metaKey&&!e.altKey)held.add('control')
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='F2'&&!liveMenu&&!e.shiftKey&&endingAt===null){
      if(e.repeat)return
      if(paused){
        if(dialog.open&&dialog.querySelector('.pauseMenu > dl:not([hidden])'))resume()
      }else if(!recapOpen()){
        showDesktop()
        options('Stats')
      }
      return
    }
    if(paused||liveMenu){
      // In WebKit a mouse click can leave focus outside the command panel.
      if(dialog.open&&!e.repeat&&!document.querySelector('.shopPresets[open],.gearReplace[open]')){
        if(dialog.querySelector('.equipment')&&actionKey(e,settings)==='b'){e.preventDefault();resume();return}
        if(liveMenu?.stopRoute&&actionKey(e,settings)==='x'){e.preventDefault();liveMenu.stopRoute(e);return}
        const selector={t:'.battleShop:not(.showTree) #shopLayout',p:'#shopPresets',
          y:'.battleShop .gearMsg',k:'.battleShop #keyGear'}[typedKey(e,settings)]
        const command=selector&&dialog.querySelector(selector)
        if(command?.getClientRects().length){e.preventDefault();command.click()}
      }
      if(g.practice&&dialog.open&&!e.repeat){
        const key=typedKey(e,settings)
        const casts=dialog.querySelector('.castMenu')
        if(casts)return castMenuKey(casts,key,e)
        if(key==='k')dialog.querySelector('#comboToggle')?.click()
        if(key==='c')dialog.querySelector('#enemyCast')?.click()
        if(/^[1-5]$/.test(key)){
          const button=dialog.querySelector('.practiceCommands:not([hidden]) .practiceSpeed button[aria-keyshortcuts="'+key+'"]')
          if(button){e.preventDefault();button.click()}
        }
        const command={h:'#changeHero',e:'#changeEnemy',t:'[data-targets]',j:'[data-jungle]',r:'[data-river]',v:'[data-spirits]'}[key]
        if(command)dialog.querySelector('.practiceCommands:not([hidden]) '+command)?.click()
      }
      return
    }
    const k=actionKey(e,settings)
    if(destinations.key(k,e)){e.preventDefault();return}
    if(speed===0&&(k==='.'||e.code==='Period')){
      e.preventDefault()
      if(!e.repeat)advancePractice(e)
      return
    }
    if(e.code&&!e.repeat)pressedKeys.set(e.code,k)
    if(e.shiftKey&&!reports?.open&&!recapOpen()&&!calls.open&&picker.hidden&&aimOwner==null&&vote.key(k,e.repeat)){
      e.preventDefault()
      return
    }
    if(reports?.key(k,e)){e.preventDefault();return}
    // Enter opens chat. While chat is unavailable it must not press the HUD
    // button that kept focus after a click, such as a purchase.
    if(k==='enter'&&!reports?.open&&!calls.open&&!recapOpen()&&picker.hidden)e.preventDefault()
    if(!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null&&!contacts.size&&p.hp&&tip.key(k,e.repeat)){
      if(k==='f4'){showDesktop();statuses.close()}
      e.preventDefault()
      return
    }
    if(!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null){
      // F3 pins the current list, even between the regular HUD refreshes.
      if(k==='f3'&&!e.repeat)updateStatuses(touchPrompt())
      if(statuses.key(k,e.repeat)){
        e.preventDefault()
        return
      }
    }
    if(k==='backspace'&&endingAt===null&&routeOrder(g)?.goal){
      // A held key must not empty the route or interrupt the current leg.
      e.preventDefault()
      if(!e.repeat&&beforeRoute(e,false))routeOrder(g)?.queue?.pop()
      return
    }
    if(k==='end'&&!recapOpen()&&picker.hidden&&aimOwner==null&&(showOpening.focusLabel()||view.mapOrders.available()||view.mapOrders.campPlan||view.mapOrders.rallyPlan)){
      e.preventDefault()
      if(!e.repeat&&(showOpening.focusLabel()?showOpening.useFocus(e):view.mapOrders.rallyPlan?showOpening.followRally(e):
          view.mapOrders.campPlan?showOpening.followCamp(e):beforeAction(e)&&view.mapOrders.follow())){
        calls.close()
        showDesktop()
      }
      return
    }
    if(e.shiftKey&&k==='i'&&!calls.open){
      e.preventDefault()
      if(!e.repeat&&!recapOpen()&&picker.hidden&&aimOwner==null)$('#announcement .teamAlert')?.click()
      return
    }
    if(!recapOpen()&&!e.repeat&&calls.key(k,e)){e.preventDefault();return}
    if(k==='k'&&!p.hp){
      if(!e.repeat)recapOpen()?resume():recapButton.click()
      return
    }
    if(recapOpen())return
    if(!p.hp&&(e.code==='Backquote'||k==='`')){
      e.preventDefault()
      if(!e.repeat&&!$('#spectate').hidden)$('#spectate').click()
      return
    }
    if(p.hp&&(e.code==='Backquote'||k==='`'||k==='home')){
      e.preventDefault()
      if(!e.repeat){
        if(k==='home')setFreeCamera(false)
        else{layout(true);toggleCamera()}
      }
      return
    }
    if(g.input.freeCamera&&k.startsWith('arrow'))e.preventDefault()
    if(k==='tab'||k===' '||e.code==='Space'||k==='escape')e.preventDefault()
    if(e.repeat)return
    if(g.practice&&(k==='7'||k==='8')){
      training.click()
      if(k==='8')dialog.querySelector('#enemyCast')?.click()
      return
    }
    const teammate=allyKeys.indexOf(k)
    if(teammate>=0){
      if(picker.hidden&&aimOwner==null)allies.follow(teammate,k)
      return
    }
    if(!p.hp&&(k==='arrowleft'||k==='arrowright')){
      e.preventDefault()
      allies.cycle(k==='arrowleft'?-1:1)
      return
    }
    if(k==='escape'&&learning)return cancelLearning()
    if(k==='escape'&&g.input.spectator){allies.stop();return}
    if(k==='p'&&!portal.hidden){travelCommand(e,false);return}
    if(k==='escape'&&!picker.hidden){picker.hidden=true;return}
    if(k==='g'&&common==='teleport'){showDesktop();presses.tap(commonButton);travelCommand(e,true);return}
    if(k==='escape'&&(p.teleport||laneTravel())){travelCommand(e,!!p.teleport);return}
    if(k==='escape'&&pendingCast(g.input))return cancelPending(e)
    if(k==='escape'){
      if(aimOwner==null)options()
      else{settleCharge(e);stopAim()}
      return
    }
    const moving=moveKeys.includes(k)
    if(!p.hp&&(moving||k===' '||k==='z'||k==='c'))return
    if(moving){endSteering();layout(true)}
    const attackKey=k===' '||settings.advanced&&(k==='z'||k==='c')
    if(attackKey&&pendingCast(g.input)){
      cancelPending(e)
      if(!p.hp||g.winner!==null)return
    }
    held.add(k)
    if(moving&&joystick==null){
      liftedMove=null
      movement.record(inputTime(e),keyDirection())
    }
    if(k===' '){
      showDesktop()
      // Keep the chosen filter until Space is released, even when Shift
      // comes up first or the press ends between simulation ticks.
      if(e.shiftKey)held.add('heroAttack')
      recordAttack(e,e.shiftKey?'hero':'basic')
    }
    if(settings.advanced&&(k==='z'||k==='c'))recordAttack(e,k==='z'?'minion':'tower')
    if(attackKey)feedback.press(k==='z'?'minion':k==='c'?'tower':'basic')
    if(['1','2','3'].includes(k)&&beforeCommand(e))g.upgrade(p,Number(k)-1)
    if(!e.repeat&&['4','5','6'].includes(k))vanguard.key(Number(k)-4,e)
    if(k==='l'&&settings.portraits&&beforeAction(e)&&portraits.cycle()){
      // A held Unlock must not turn into a swing after switching targets.
      // Leave steering, camera drags and unrelated pickup taps intact.
      endBarChoice()
      if(panField.pendingTap?.bar)panField.cancelTap()
      if(stickTap?.action?.bar)stickTap.action=null
    }
    if(k==='x'&&beforeCommand(e)){
      endSteering()
      portraits.cancelPresses()
      endBarChoice()
      panField.cancelTap()
      if(stickTap)stickTap.action=null
      for(const key of [' ','heroAttack','z','c'])held.delete(key)
      attackPointers.clear();attacks.clear();feedback.clear()
      precision.clear();g.stopAttacks();stopAim()
    }
    if(k==='b')e.shiftKey?inspectOffer(e):shop()
    if(k==='v')buyOffer(e.shiftKey?1:0,e)
    utilities.get(k)?.(e)
    if(k==='tab')live.press(e.shiftKey,e.timeStamp)
    if(k==='shift')live.shift(true)
    const i=hotkeys.indexOf(k)
    if(i<0||!p.hp)return
    const action=skillAction(i)
    const tap=castPress(i)
    if(!beforeAction(e))return
    showDesktop()
    if(aimOwner==='click'){
      const same=i===previewSlot
      stopAim()
      if(same&&!e.shiftKey)return
    }
    if(aimOwner!=null)return
    cancelLearning()
    lockNotice=null
    if(action!=='cast')return learnOnPress(i,action)
    yieldAttack(e)
    const aim=aimCursor(i)
    const portrait=portraitCast(i)&&desktop()&&!(pick.id===110&&i===2&&p.volley)?portraits.hovered():null
    // Ying needs the full key hold to determine her dash range.
    if(casting(i)==='press'&&!e.shiftKey){
      presses.tap(casts[i])
      releaseSkill(i,aim,portrait,undefined,tap)
      return
    }
    portraits.select(portrait)
    startPreview(i,tap)
    g.input.preview=i===3&&common==='flash'?g.flashAim(p,aim):aim||p.face
    desktopAim(i,casting(i)==='click'&&desktop()&&!e.shiftKey?'click':k)
  },{signal})
  window.addEventListener('keyup',e=>{
    // Shift or Option can change the character before the key comes up.
    const k=pressedKeys.get(e.code)??actionKey(e,settings)
    pressedKeys.delete(e.code)
    if(e.key==='Meta'){
      // macOS sends no keyup for letters released while Command is down.
      const walking=moveKeys.some(key=>held.has(key))
      held.clear();pressedKeys.clear()
      // Cancel only keyboard holds. A finger or a click-to-cast
      // selection can still be active when Command comes up.
      for(const key of allyKeys)allies.release(key)
      live.cancelKey()
      if(typeof aimOwner==='string'&&aimOwner!=='click')stopAim()
      if(walking&&joystick==null&&p.hp)movement.record(inputTime(e),keyDirection(),true)
      recordAttack(e)
      return
    }
    if(k==='tab')live.release(e.timeStamp)
    if(k==='shift')live.shift(false)
    allies.release(k)
    const moving=moveKeys.includes(k)&&joystick==null&&p.hp
    const prior=moving&&aimOwner!=null&&keyDirection()
    const released=held.delete(k)
    if(released&&moving){
      const next=keyDirection()
      if(prior&&!next.x&&!next.y)liftedMove=prior
      movement.record(inputTime(e),next,true)
    }
    if(k===' ')held.delete('heroAttack')
    if(released&&(k===' '||k==='z'||k==='c'))recordAttack(e)
    if(!finishAim(e,k))return
    const i=hotkeys.indexOf(k),aim=aimCursor(i)
    releaseSkill(i,aim)
    stopAim()
  },{signal})
  const vitals=$('#vitals')
  const info=vitals.querySelector('strong')
  const hp=vitals.querySelector('.health'),resource=vitals.querySelector('.resource')
  const healthStrips=hp.querySelectorAll('i')
  resource.hidden=!p.maxMana&&![105,537].includes(pick.id)
  function updateVitals(forecast){
    labelText(info,pick.name+' · Lv. '+p.level)
    const {general,veil,total,preview}=healthSegments(p,g.time,true,forecast)
    const parts=[p.hp,general,veil,preview]
    healthStrips.forEach((strip,i)=>{strip.style.width=100*parts[i]/total+'%'})
    labelText(hp.firstChild,Math.ceil(p.hp)+' / '+p.max)
    if(resource.hidden)return
    resource.style.setProperty('--fill',(p.maxMana?100*p.mana/p.maxMana:pick.id===537?(p.resolve||0)*100/6:p.spirit)+'%')
    labelText(resource.firstChild,p.maxMana?Math.floor(p.mana)+' / '+p.maxMana:pick.id===537?'Resolve '+(p.resolve||0)+' / 6':'Spirit '+Math.floor(p.spirit))
  }
  // A held common skill can extend above the utility row on short
  // phones. The wheel stays fixed while the safe area can move.
  function fitWheelCaption(){
    if(wheel.hidden||previewSlot!==3||!safeBounds)return
    const radius=parseFloat(wheel.style.width)/2
    const top=parseFloat(wheel.style.top)-safeBounds.top-radius-6
    status.parentElement.style.setProperty('--wheel-top',top+'px')
  }
  function pinActiveControls(){
    if(desktop())return
    for(const contact of attackPointers.values())contact.slide?.resize()
    live.pin()
    taps.pinTaps()
    portraits.pin(castTouch&&cancelBox)
    cameraPanel.pin()
    mapLayout.pin()
    calls.pin()
    if(stickHome&&!stick.style.position)holdControl(stick,stickHome)
    fitWheelCaption()
    if(castTouch&&cancelBox){
      if(!cancel.style.position)holdControl(cancel,cancelBox)
      // A toolbar can raise the message stack into the held circle.
      // Keep the original touch radius relative to the new safe area.
      if(safeBounds&&innerWidth<=innerHeight){
        const edge=cancelBox.left+cancelBox.width/2-cancelRadius(cancelBox.width)
        status.parentElement.style.setProperty('--aim-room',edge-safeBounds.left-4+'px')
      }
    }
  }
  // Update the layout before measuring the space left for health bars.
  // A change of origin alone leaves the playable width unchanged.
  view.observeHud(portraits,()=>{
    fitSafeArea()
    pinActiveControls()
    // The skills can move without resizing the signal column.
    calls.fit()
    reports?.fit()
  })
  function resizeViewport(){
    endBarChoice()
    const sameSize=viewportWidth===innerWidth&&viewportHeight===innerHeight
    const redraw=!sameSize||viewportRatio!==devicePixelRatio
    const toolbar=!desktop()&&viewportWidth===innerWidth&&
      (viewportHeight>=viewportWidth)===(innerHeight>=innerWidth)
    viewportWidth=innerWidth
    viewportHeight=innerHeight
    viewportRatio=devicePixelRatio
    // ResizeObserver runs after the animation frame. Fit the score and
    // effects rows before view.resize() measures obstacles for that draw.
    fitSafeArea()
    if(sameSize||toolbar){
      // Keep comparisons and double taps, but disarm a timer that could pause play.
      live.cancelPanelHold()
      pinActiveControls()
    }else{
      // A lift can land on a different button after a layout switch.
      // Cancel the original contacts before applying the new sockets.
      interruptTouches()
      clear()
    }
    syncTouch()
    if(redraw)view.resize()
    else view.measureInfo()
  }
  window.addEventListener('resize',resizeViewport,{signal})
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  const moveKeys=['w','a','s','d']
  const keyDirection=()=>unit(axis('d','a'),axis('s','w'))
  const attackRing=cooldownRing(basic)
  const warnUtilities=utilityWarnings(g,recall,recovery,describeControl)
  const updateUtilities=utilityHud(g,{commonButton,moon,roam,recovery,recall,skills},describeControl,flashes,updateReady)
  const showRecommendation=skillRecommendation(reducedMotion,settings.quality)
  let lastShotHint,lastPursuit
  let recommendation
  const shownRanks=[]
  let shownPoints,shownLevel
  function updateRank(i,rank,acc){
    drawUpgrade(i,rank,g.time,acc)
    if(shownRanks[i]===rank)return
    shownRanks[i]=rank
    nextHud=0
    const limit=i===3?4:maxRank(maxLevel,i)
    const button=ranked[i],ring=button.lastElementChild
    ring.dataset.rank=rank
    ring.style.setProperty('--learned',rank/limit*360+'deg')
    ring.textContent='Rank '+rank+' of '+limit
    describeControl(button)
  }
  // Keep the pointer and mask on the same simulation frame. A recast can
  // temporarily hide the cooldown without changing its original duration.
  const sweeps=ranked.map(button=>cooldownRing(button,true))
  const readouts=skills.map((button,i)=>skillReadout(g,button,upgrades[i],i,describeControl))
  function updateSkills(acc,queued,keyboard){
    // A level or point change must refresh the hit targets on this frame.
    if(shownPoints!==p.points||shownLevel!==p.level){
      shownPoints=p.points
      shownLevel=p.level
      nextHud=0
    }
    for(let i=0;i<ranked.length;i++){
      updateRank(i,i===3?shadowRank(p):p.ranks[i],acc)
      const end=i===3?p.shadowReady:p.cd[i]
      const duration=i===3?p.shadowDuration:p.cdDuration[i]
      const form=i<3?skillForm(p,i,g.time):undefined
      if(form!==shownForms[i]){
        if(form?.icon!==shownForms[i]?.icon)skillImages[i].src=skillImage(pick,i,form)
        shownForms[i]=form
        const name=skillTitle(pick,i,form)
        skills[i].setAttribute('aria-label',form?.mode==='free'?name+' · Free cast':name)
        reports?.refreshSkill(i)
        nextHud=0
      }
      if(i===3)labelText(shadow.firstChild,cooldownText(p.shadowReady,g.time,settings.skillDecimals)||'')
      const opening=form?.mode==='free'?(queued===i?null:resolveTiming(g,i)):nextRecast(p,i,g.time)
      const lowMana=i<3&&readouts[i](form,queued===i,keyboard,bindings.skills[i],opening)
      if(sweeps[i](form?.mode?0:end-g.time,duration))nextHud=0
      updateReady(ranked[i],end,form?.mode||opening,acc,lowMana)
    }
  }
  const vote=bindVote($('#vote'),g,reducedMotion,signal)
  let shownHits
  let lastLinkCount=0,lastStretch=false
  let lastSecond=-1,lastRespawn=null,nextHud=0,endingAt=null,banner,lastRecast=0,lastChargeTick=null,lastApproach,approachButton,lastTravel
  function describeApproach(plan){
    const button=plan?.mode?attackButtons[plan.mode]??basic:skills[plan?.slot]
    if(approachButton&&approachButton!==button){
      delete approachButton.dataset.approach
      describeControl(approachButton)
    }
    approachButton=button
    if(button&&button.dataset.approach!==plan.text){
      button.dataset.approach=plan.text
      describeControl(button)
    }
  }
  let playResult,crystalAudio
  function results(spotlight=false){
    crystalAudio?.abort()
    endingAt=null
    banner?.remove()
    banner=null
    $('#skipEnding')?.remove()
    playResult()
    if(spotlight&&!g.practice&&settings.mvpPlayback!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      showMvp(g,p.team,()=>showScores(true))
    else showScores(spotlight)
  }
  function finishMatch(now){
    recordMatch(g)
    finished=true
    pauseMatch()
    playResult=resultCall(g.winner,signal)
    if(dialog.open)dialog.close()
    if(!view.canFinish()||matchMedia('(prefers-reduced-motion: reduce)').matches)return results()
    endingAt=now
    crystalAudio=new AbortController()
    sound('crystal-break',.35,crystalAudio.signal,crystalStart,true)
    root.classList.add('ending')
    banner=endBanner(root,g.winner)
    root.insertAdjacentHTML('beforeend','<button id="skipEnding">Skip ›</button>')
    $('#skipEnding').onclick=()=>results()
    $('#skipEnding').focus()
    view.render(0)
  }
  // A delayed frame can deliver a new heading or Cancel crossing after
  // Cloudchaser already expired. Resolve the deadline with the previous
  // gesture first. Ordinary pointer moves never advance the simulation.
  function settleCharge(e){
    if(p.chargingAt==null)return
    const elapsed=(stamp(e.timeStamp)-clock.tickEnd(simulationTime(),0))/1000
    if(g.time+elapsed+1e-8>=p.chargingAt+chase.hold)beforeAction(e)
  }
  // A stalled render or a key release can advance several ticks at once.
  // Finish on the actual deadline and consume the gesture just once.
  function tickCharge(deadline){
    if(!p.hp||p.stun>g.time||p.silence>g.time||g.winner!==null)stopAim()
    else if(g.time+1e-8>=p.chargingAt+chase.hold){
      if(castGuard)refreshCancel(deadline)
      // An automatic release uses the tick's sampled heading. A lift
      // delivered after the deadline may already be waiting for the draw.
      if(!g.input.cancel)releaseSkill(previewSlot,typeof aimOwner==='string'?aimCursor(previewSlot):gesture,
        portraits.target,g.input.move)
      stopAim()
    }
  }
  // A defeat can happen between draws or inside a catch-up batch. Drop
  // holds once, before any revival tick, without closing spectator tools.
  let combatLife=p.life
  function syncCombatLife(){
    const life=activeLife()
    if(life===combatLife)return false
    const ended=combatLife!=null
    combatLife=life
    // The countdown hides the touch joystick. Restore it on the first
    // playable draw instead of waiting for the next 100 ms HUD update.
    nextHud=0
    // Pans started in combat or spectator mode end with that view.
    // A finger still on the minimap must not drag the next life's camera.
    if(mapOwner!=null)endMapPan()
    if(ended&&g.input.freeCamera)setFreeCamera(false)
    if(ended)clearCombat()
    return ended
  }
  function simulate(steps,through,liveAim){
    syncCombatLife()
    let mode=attacks.current(attackKeys())
    const liveHover=g.input.hover
    let point=liveAim,hover=liveHover
    g.input.aiming=aimOwner!=null
    const batchStart=steps>=normalBatch?performance.now():0
    for(let i=0;i<steps;i++){
      if(i===steps-1)view.captureStep()
      const move=g.input.move
      const deadline=clock.tickEnd(through,steps-i-1)
      const action=attacks.sample(deadline,mode,g.input)
      const direct=g.input.attackPressed?action.direct:null
      if(g.input.attackPressed){
        // Picked against the actual displayed bars on press. Game rules
        // still check range, visibility, filters and locks at attack time.
        g.input.hover=action.target?.life===action.life?action.target:null
      }else if(g.input.attack){
        const aim=action?.aim
        if(point!==aim){
          point=aim
          hover=aim?view.pickEnemy(...aim):null
        }
        g.input.hover=hover
      }
      let owner=g.input.attackPressed?action.owner:null
      const wallDeadline=speed?deadline/speed:performance.now()
      if(precision.active)owner=precision.sample(wallDeadline)||owner
      g.input.move=movement.sample(deadline,move)
      g.tick(1/tickRate,direct??owner?.direct)
      portraits.afterStep()
      if(settings.tapHealthBars)view.checkBarContacts()
      if(aimOwner!=null&&previewSlot===3&&common==='smite'){
        smiteExpired(g,pressMark)
        smiteExpired(g,shownCast)
      }else if(shownCast?.target&&!shownCast.expired){
        // A marked enemy can leave sight or the aimed region and return
        // between paints. Check the displayed aim before a lift can fire.
        if(g.resolveCast(p,previewSlot,g.input.preview,null,shownCast).error)shownCast.expired=true
      }
      if(owner&&g.input.bufferedAttack)owner.buffer=g.input.bufferedAttack
      if(precision.active)precision.afterStep()
      // A lift can advance several steps before the next draw. Never
      // let an expired follow-up restart the original ultimate, even
      // with Practice cooldowns off. A held Spin may still become Sweep.
      if(heldRecast&&!g.canRecast(p,2)&&recastOpening(p,2,g.time)==null){
        if(p.hp&&!g.input.cancel)g.targetLost('Cast canceled','Recast ended')
        stopAim()
      }
      if(aimOwner!=null&&chargedSkill(pick.id,previewSlot)){
        if(p.chargingAt!=null)tickCharge(wallDeadline)
        // Holding through cooldown, mana recovery or a lock can make
        // Cloudchaser available between draws. Count only playable ticks.
        else if(!g.input.cancel&&!p.recall&&!p.teleport&&g.portal.channel?.u!==p&&g.winner===null)beginCharge(g,p)
      }
      g.input.move=move
      g.input.sampledFlick=false
      if(syncCombatLife())mode=null
      captureFrame(g)
    }
    // The HUD and hover use the live physical hold between simulation batches.
    g.input.hover=liveHover
    setAttackMode(mode||(precision.held?'basic':null))
    if(steps>=normalBatch)clock.measured(steps,performance.now()-batchStart)
  }

  function advancePractice(e){
    if(speed!==0||!beforeCommand(e))return
    // All pending edges share a frozen timestamp. Consume them exactly
    // once, even when several step requests arrive before the next draw.
    simulate(1,0,mouseAim)
    precision.refresh()
    nextHud=0
  }

  // Resolve queued movement, attacks and income before spending resources.
  // Gear and skill points are available even while waiting to respawn.
  function beforeCommand(e){
    if(paused||g.winner!==null)return false
    const prior=simulationTime(),at=inputTime(e)
    const steps=clock.beforeCommand((at-prior)/1000)
    simulatedThrough=Math.max(prior,at)
    // A key press and a tap can arrive inside the same simulation tick.
    // Use the current heading even when no movement step is due yet.
    if(joystick==null)g.input.move=steering?.active?steerDirection():keyDirection()
    if(steps){
      const life=p.life
      simulate(steps,simulatedThrough)
      if(!p.hp||p.life!==life||g.winner!==null)stopAim()
    }
    previewFlick()
    return g.winner===null
  }
  function previewFlick(){
    g.input.flick=g.input.move.x||g.input.move.y?undefined:movement.flick(speed?clock.tickEnd(simulationTime(),-1):0)
  }
  function finishAim(e,owner){
    // beforeAction may already have finished a charge during catch-up.
    return aimOwner===owner&&!paused&&beforeAction(e)&&aimOwner===owner
  }
  function beforeAction(e){
    const life=p.life
    return !!p.hp&&beforeCommand(e)&&p.life===life&&!!p.hp
  }
  function describeTargetError(error){
    const button=skills[previewSlot]
    if(!button||button.dataset.targetHint===error)return
    if(error)button.dataset.targetHint=error
    else delete button.dataset.targetHint
    describeControl(button)
  }
  let terrainWarning,terrainButton
  function clearLandingWarning(){
    g.input.collision=null
    terrainWarning=null
    if(!terrainButton)return
    delete terrainButton.dataset.terrainHint
    describeControl(terrainButton)
    terrainButton=null
  }
  function updatePreview(raw){
    liftedMove=null
    // Stop has no target. The live beam already shows its actual heading.
    if(stopsBeam(previewSlot)){
      g.input.preview=null
      return
    }
    const dragTarget=portraits.target
    g.input.autoAim=!raw&&!dragTarget
    if(previewSlot===3&&common==='smite'&&dragTarget){
      g.input.preview={...p.face,smiteUnit:dragTarget}
      g.input.castError=portraits.expired||!g.portraitVisible(dragTarget)?'Target unavailable':
        Math.hypot(p.x-dragTarget.x,p.y-dragTarget.y)>spell.radius?'Out of range':null
    }else if(previewSlot===3&&common==='smite'){
      // Preserve a lock that entered cast range during a stationary hold.
      if(!raw&&!pressMark)pressMark=smitePress(g)
      const mark=raw?(sameCast(previewSlot,raw,null)?shownCast:null):pressMark
      g.input.preview=raw||p.face
      g.input.castError=smiteExpired(g,mark)?'Target unavailable':null
    }else if(previewSlot===3||g.input.shape===burst){
      g.input.castError=null
      g.input.preview=previewSlot===3&&common==='flash'?g.flashAim(p,raw):raw||p.face
    }
    else{
      const lost=lostHeroLock(pressMark,raw,dragTarget)
      let result=lost?{error:'Target lost · Aim again'}:
        portraits.expired?{error:'Target unavailable'}:g.resolveCast(p,previewSlot,raw,dragTarget)
      const marked=!lost&&!g.input.cancel&&(result.indicator||raw&&!dragTarget&&targetedLeap(pick.id,previewSlot))
      // A fresh draw may update the best visible candidate. If the
      // previous mark became invalid, require a new gesture instead of
      // silently handing the cast to the next enemy under a still finger.
      if(marked&&sameCast(previewSlot,raw,dragTarget)&&shownCast.target&&
         (shownCast.expired||shownCast.life!==shownCast.target.life||
          result.target!==shownCast.target&&g.resolveCast(p,previewSlot,raw,null,shownCast).error)){
        shownCast.expired=true
        result={error:'Target lost · Aim again'}
      }else shownCast=marked?markedCast(result.target):null
      g.input.castTarget=result.target
      g.input.skillIndicator=result.indicator
      const charge=pick.id===166&&previewSlot===0
      g.input.chargeGuide=charge&&!result.error&&!g.input.cancel?chargeAim(g,result.v,!!result.aim):null
      g.input.dashPath=charge?g.input.chargeGuide?.path:!result.error&&dashGuide(g,p,previewSlot,result.v,!!result.aim)
      g.input.castError=result.error
      describeTargetError(g.input.cancel?undefined:result.error)
      g.input.preview=result.error?p.face:!result.aim&&(g.input.shape.kind==='area'||pick.id===142&&previewSlot===0)
        ?{...result.v,distance:result.range}:result.aim||result.v
    }
    const warning=!g.input.cancel&&!g.input.castError&&(previewSlot!==3||canUseCommon(g,p))&&
      landingWarning(p,previewSlot,g.input,settings.collisionWarning,g.time)
    if(!warning)return clearLandingWarning()
    g.input.collision=warning.point
    if(terrainWarning?.text!==warning.text){
      terrainWarning=warning
      terrainButton=casts[previewSlot]
      terrainButton.dataset.terrainHint=warning.text
      describeControl(terrainButton)
    }
  }
  function scheduleFrame(){
    raf=requestAnimationFrame(frame)
  }
  function frame(now){
    // Suspend the loop after the current frame. Live reports and shops
    // keep ticking, as does the crystal sequence at the end of a match.
    const pendingResult=!finished&&g.winner!==null
    if(paused&&endingAt===null&&!pendingResult){raf=null;return}
    scheduleFrame()
    if(pendingResult)return finishMatch(now)
    if(endingAt!==null){
      const age=(now-endingAt)/1000
      if(age>=bannerStart)playResult()
      if(age>=endingDuration)results(true)
      else{view.render(age);banner.draw(age)}
      return
    }
    if(settings.showFps)countFrame(now)
    const seconds=Math.max(0,(now-last)/1000)
    const prior=simulationTime()
    last=Math.max(last,now)
    const {steps,remainder:acc}=clock.advance((stamp(now)-prior)/1000)
    const elapsed=Math.min(.16,seconds)
    if(joystick==null)g.input.move=keyDirection()
    if(steering&&(!p.hp||g.input.move.x||g.input.move.y))endSteering()
    if(steering?.active)g.input.move=steerDirection()
    g.input.beamAim=p.beam>g.time&&desktop()?steeringAim(heldView?.beam===p.beam):null
    g.input.hover=desktop()&&mouseAim?view.pickEnemy(...mouseAim):null
    const scanning=desktop()&&held.has('control')&&mouseAim&&aimOwner==null&&
      !steering&&!g.input.camera&&!calls.open&&picker.hidden&&!contacts.size
    const picking=desktop()&&mouseAim&&p.hp&&!g.input.hover&&aimOwner==null&&!scanning
    g.input.dewHover=picking?view.pickDew(...mouseAim):null
    g.input.spiritHover=picking&&!g.input.dewHover?view.pickSpirit(...mouseAim):null
    simulate(steps,simulationTime(),mouseAim)
    previewFlick()
    if(steps)precision.refresh()
    if(training){updateCast();updatePracticeDps(training.lastElementChild,g)}
    if(speed===0){
      const readout=stepButton.lastElementChild,text=g.time.toFixed(2)+'s'
      if(readout.textContent!==text)readout.textContent=text
    }
    if(p.recall>g.time&&!p.nimbus&&!recallAudio){
      recallAudio=new AbortController()
      sound('recall',.35,recallAudio.signal,Math.max(0,recallDuration-(p.recall-g.time)))
    }else if((!p.recall||p.nimbus)&&recallAudio)stopRecall()
    if(aimOwner!=null&&(!p.hp||g.input.shape===burst&&!p.volley))stopAim()
    if(cancelState==='waiting')refreshCancel()
    if(pick.id===538&&aimOwner!=null){
      if(p.chargingAt!=null){
        if(p.stun>g.time||p.silence>g.time)stopAim()
        else g.input.shape=cloudShape(cloudReach(p,g.time))
      }else if(previewSlot===2){
        // During the windup the next playable cast is a Spin.
        g.input.shape=ultimateShape(p,recastOpening(p,2,g.time)??g.time)
      }
    }
    const keyboard=typeof aimOwner==='string'
    if(!p.hp&&g.input.freeCamera)setFreeCamera(false)
    if(cameraLife!==p.life||(!p.hp)!==cameraDead){
      cameraLife=p.life
      cameraDead=!p.hp
      panField.release()
      cameraPanel.sync()
    }
    allies.sync()
    panField.update(now)
    if(stickTap?.action?.valid?.()===false)stickTap.action=null
    const tap=panField.pendingTap??stickTap?.action
    g.input.dewPress=panField.pendingTap?.drop??stickTap?.action?.drop
    if(barChoices.pointerId!=null){
      if(!p.hp||aimOwner!=null||precision.active)endBarChoice()
      else barChoices.refresh()
    }else if(barChoices.open(tap,now)){
      // Retain capture for the picker finger, including a hold inside
      // the floating stick zone. Free the joystick for a separate press.
      if(tap===panField.pendingTap)panField.release()
      else resetStick(true)
    }
    if(g.input.freeCamera&&picker.hidden&&!calls.open&&aimOwner==null){
      const pointer=g.input.attack||p.beam>g.time?null:mouseAim
      const speed=settings.cameraMovement==='off'?null:settings.panSpeed
      scrollCamera(g.input,held,pointer,view,elapsed,speed)
    }
    // The touch wheel already gives a world direction. Resolve it before
    // following the aim so the camera never follows the previous frame.
    // A mouse cursor needs the updated projection before picking a target.
    // The hold deadline uses the same input clock as pointerup. Clear the
    // targeting overlay before the first frame that shows the description.
    const reading=aimOwner!=null&&tip.held(now)
    if(reading){
      g.input.cancel=true
      g.input.preview=g.input.castTarget=g.input.skillIndicator=g.input.dashPath=g.input.chargeGuide=null
      clearLandingWarning()
      describeTargetError()
    }
    const previewing=aimOwner!=null&&!reading
    if(previewing&&!keyboard)updatePreview(gesture)
    const followAim=previewing&&!stopsBeam(previewSlot)&&settings.followSkills&&!portraits.target&&(keyboard?!!mouseAim:!!gesture)
    // Match the projection on screen until the first frame back, including
    // pointer events and catch-up ticks after the shortcut was released.
    if(g.input.camera?.hero)heldView??={...view.aim(view.width/2,view.height/2),steering,beam:p.beam}
    else heldView=null
    g.input.castOrigin=followAim?castOrigin(p,previewSlot,g.time):null
    view.positionCamera(elapsed,keyboard?mouseAim:null,followAim,speed?acc:null)
    const request=pendingCast(g.input),queued=request?.i??request?.skill
    showQueuedCancel(request&&p.hp&&!desktop()&&aimOwner==null&&!dialog.open&&!calls.open&&picker.hidden?request:null)
    updateLocks(queued)
    if(previewing&&keyboard)updatePreview(aimCursor(previewSlot))
    if(previewing&&(keyboard||!castTouch))castHint(previewSlot)
    // Render the map at the picker resolution only while it is expanded.
    const mapSize=calls.open||!picker.hidden?480:240
    if(mini.width!==mapSize){
      mini.width=mini.height=mapSize
      mini.getContext('2d').scale(mapSize/240,mapSize/240)
    }
    if(g.winner!==null)return finishMatch(now)
    if(scanning&&!g.input.attack&&p.hp&&!(p.moonUntil>g.time)&&!recapOpen()){
      const scan=g.attackMoveScan()
      g.input.movePreview=scan
      const name=scan.target?.hero?.name
      const text='Right-click to attack-move · '+(name||(scan.target?'Target in range':'No target in range'))
      if(hint.textContent!==text)hint.textContent=text
    }else if(g.input.movePreview){
      g.input.movePreview=null
      if(aimOwner==null)hint.textContent=''
    }
    g.input.inspectRoam=!!(p.roam?.skill&&aimOwner==null&&!calls.open&&picker.hidden&&!liveMenu&&
      !recapOpen()&&(roamHover&&desktop()||taps.holding(roam)))
    const mouse=desktop()
    showOpening(mouse)
    // A hit can open or close the effects row. Reserve its new footprint
    // before drawing bars, even on the frame that awards the last hit.
    const hits=pick.id===169?bowStacks(p,g.time):p.hits
    const attackChanged=updateAttackForm(hits)||shownHits!==hits
    shownHits=hits
    // A held skill can start or finish waiting between HUD updates.
    // Place its effects chip before this frame's world health bars.
    const prompt=touchPrompt()
    const promptChanged=prompt?.text!==lastCastPrompt?.text||prompt?.queueSlot!==lastCastPrompt?.queueSlot
    if(attackChanged||promptChanged){
      updateStatuses(prompt)
      view.invalidateHud()
    }
    const {healing,healingAim,smiteAim,smiteIdle,afterCaption,timing,finish:finisherGuide,shotHint,attackHint,echoHint,noteHint,brandHint,strikeGuide,dashHint,moonHint,starHint,blastButton,blastHint,magmaHint,tremorHint,tremorFlash,whirlHint,whirlFlash,leapHint,vaultHint,heartHint,searchHint,nextSearch,pursuit:walkPlan,flashGuide,pitHint}=view.render(undefined,previews=>updateAttackHints(steps,acc,previews))
    describeApproach(walkPlan)
    for(let i=0;i<skills.length;i++){
      const hint=i===previewSlot?pitHint:undefined,button=skills[i]
      if(button.dataset.riverHint===hint)continue
      if(hint)button.dataset.riverHint=hint
      else delete button.dataset.riverHint
      describeControl(button)
    }
    if(flashGuide){
      const hint=flashGuide.labels.join(' · ')
      if(commonButton.dataset.landing!==flashGuide.state)commonButton.dataset.landing=flashGuide.state
      if(commonButton.dataset.landingHint!==hint){
        commonButton.dataset.landingHint=hint
        describeControl(commonButton)
      }
    }else if(commonButton.dataset.landing){
      delete commonButton.dataset.landing
      delete commonButton.dataset.landingHint
      describeControl(commonButton)
    }
    allies.preview(healingAim)
    // A stationary hold follows live priorities on each paint. Keep the
    // last visible recipient through any catch-up ticks on pointerup.
    // Quick taps and blind casts have no painted target to reserve.
    if(previewing&&previewSlot===3&&common==='smite'){
      if(portraits.target||g.input.cancel||g.input.autoAim&&pressMark)shownCast=null
      else if(smiteAim){
        shownCast=markedCast(smiteAim.target)
        shownCast.autoAim=g.input.autoAim
      }else if(!g.input.castError){
        // During a stun retain the ring until control returns or the aim moves.
        const still=g.input.autoAim?shownCast?.autoAim:sameCast(previewSlot,g.input.preview,null)
        if(!still||canUseCommon(g,p))shownCast=null
      }
    }
    updateWarning(acc)
    if(recapOpen()){
      if(p.hp)resume()
      else{
        labelText(dialog.querySelector('.liveRecap header span'),countdown())
        updateRecapGear?.()
      }
    }else updateRecapGear=null
    // A high refresh rate can paint the same simulation tick several times.
    const fraction=recastFraction(p,g.time)
    if(fraction!==lastRecast){
      if(fraction)skills[2].style.setProperty('--recast',(100*fraction).toFixed(2)+'%')
      else skills[2].style.removeProperty('--recast')
      lastRecast=fraction
    }
    // The shared attack ring, empowered glow and status row follow the
    // simulation tick that releases a shot or consumes an enhancement.
    const actor=p.sweepDash?.attackPose?attackScene(g).player:p
    const recovery=p.hp?skillRecoveryStart(actor,g.time):undefined
    const due=!p.hp?0:recovery!=null?basicDeadline(actor):nextBasicAt(actor)
    attackRing(due-g.time,due-(recovery??p.attackAt))
    updateAttackTiming(timing)
    stopRoute.update(mouse)
    updateSkills(acc,queued,mouse)
    if(basic.dataset.swingHint!==attackHint){
      if(attackHint)basic.dataset.swingHint=attackHint
      else delete basic.dataset.swingHint
      describeControl(basic)
    }
    if(pick.id===537&&skills[2].dataset.echoHint!==echoHint){
      if(echoHint)skills[2].dataset.echoHint=echoHint
      else delete skills[2].dataset.echoHint
      describeControl(skills[2])
    }
    if(pick.id===184&&skills[1].dataset.noteHint!==noteHint){
      if(noteHint)skills[1].dataset.noteHint=noteHint
      else delete skills[1].dataset.noteHint
      describeControl(skills[1])
    }
    if(pick.id===193&&skills[0].dataset.brandHint!==brandHint){
      if(brandHint)skills[0].dataset.brandHint=brandHint
      else delete skills[0].dataset.brandHint
      describeControl(skills[0])
    }
    if(pick.id===538&&skills[0].dataset.moonHint!==moonHint){
      if(moonHint)skills[0].dataset.moonHint=moonHint
      else delete skills[0].dataset.moonHint
      describeControl(skills[0])
    }
    if(pick.id===538&&skills[2].dataset.starHint!==starHint){
      if(starHint)skills[2].dataset.starHint=starHint
      else delete skills[2].dataset.starHint
      describeControl(skills[2])
    }
    const dashButton=pick.id===153?skills[2]:pick.id===105||pick.id===537?skills[0]:pick.id===193||pick.id===167||pick.id===538?skills[1]:null
    if(dashButton&&dashButton.dataset.dashHint!==dashHint){
      if(dashHint)dashButton.dataset.dashHint=dashHint
      else delete dashButton.dataset.dashHint
      describeControl(dashButton)
    }
    if(pick.id===105){
      for(const [button,hint] of [[skills[2],tremorHint],[commonButton,tremorFlash]]){
        if(button.dataset.tremorHint===hint)continue
        if(hint)button.dataset.tremorHint=hint
        else delete button.dataset.tremorHint
        describeControl(button)
      }
    }
    const blastIndex=blastButton??blastSlot(pick.id)
    const usesFlashHint=pick.id===110||pick.id===117||pick.id===114||pick.id===123
    if(pick.id===118||pick.id===152||pick.id===153||pick.id===537||usesFlashHint||blastIndex!=null)for(let i=0;i<(usesFlashHint?4:3);i++){
      const button=i===3?commonButton:skills[i],hint=i===blastIndex?blastHint:undefined
      if(button.dataset.blastHint===hint)continue
      if(hint)button.dataset.blastHint=hint
      else delete button.dataset.blastHint
      describeControl(button)
    }
    if(pick.id===105&&skills[1].dataset.magmaHint!==magmaHint){
      if(magmaHint)skills[1].dataset.magmaHint=magmaHint
      else delete skills[1].dataset.magmaHint
      describeControl(skills[1])
    }
    if(pick.id===166){
      const strikeButton=attackButtons[strikeGuide?.mode]??basic
      for(const button of [skills[0],basic,...auxiliary]){
        const hint=button===skills[0]?g.input.chargeGuide?.description:button===strikeButton?strikeGuide?.description:undefined
        if(button.dataset.chargeHint===hint)continue
        if(hint)button.dataset.chargeHint=hint
        else delete button.dataset.chargeHint
        describeControl(button)
      }
      if(skills[1].dataset.whirlHint!==whirlHint){
        if(whirlHint)skills[1].dataset.whirlHint=whirlHint
        else delete skills[1].dataset.whirlHint
        describeControl(skills[1])
      }
      if(commonButton.dataset.whirlHint!==whirlFlash){
        if(whirlFlash)commonButton.dataset.whirlHint=whirlFlash
        else delete commonButton.dataset.whirlHint
        describeControl(commonButton)
      }
    }
    if(pick.id===106||pick.id===112){
      const button=skills[2],hint=searchHint??nextSearch
      if(button.dataset.searchHint!==hint){
        if(hint)button.dataset.searchHint=hint
        else delete button.dataset.searchHint
        describeControl(button)
        nextHud=0
      }
    }
    if(pick.id===109)for(const slot of [1,2]){
      const button=skills[slot],hint=heartHint?.slot===slot?heartHint.text:undefined
      if(button.dataset.heartHint===hint)continue
      if(hint)button.dataset.heartHint=hint
      else delete button.dataset.heartHint
      describeControl(button)
    }
    if((pick.id===166||pick.id===129)&&skills[2].dataset.landingHint!==leapHint){
      if(leapHint)skills[2].dataset.landingHint=leapHint
      else delete skills[2].dataset.landingHint
      describeControl(skills[2])
    }
    if(pick.id===174&&skills[2].dataset.vaultHint!==vaultHint){
      if(vaultHint)skills[2].dataset.vaultHint=vaultHint
      else delete skills[2].dataset.vaultHint
      describeControl(skills[2])
    }
    const smiteHint=aimOwner!=null&&previewSlot===3?smiteAim:smiteIdle??undefined
    const {canFly,recallChanged,effectsChanged,aid,aidChanged}=updateUtilities(mouse,bindings,smiteHint,acc,finisherGuide)
    // Keep the portrait and effect strip in step with the field even
    // when a pulse, break or range warning falls between HUD refreshes.
    const tether=linkPartner(g,p),linkCount=tether?.link.left??0,stretch=!!tether?.warning
    if(recallChanged||aidChanged||linkCount!==lastLinkCount||stretch!==lastStretch)nextHud=0
    lastLinkCount=linkCount
    lastStretch=stretch
    flashes.paint()
    // Copy the freshly projected minimap before throttling DOM text updates.
    calls.syncMap()
    updatePortal()
    destinations.draw()
    // The normal HUD interval spans three combat ticks. Refresh the
    // effect strip on each charge tick and once more on release or cancel.
    // Shadow's reveal can move by a fraction of a second on re-entry.
    // Its timer and the bar must agree even when Practice pauses mid-step.
    const chargeTick=p.oak||p.chargingAt!=null||p.rising>g.time||p.detected||p.shadowRefill?g.time:null
    const approaching=g.input.cancel?null:g.input.skillIndicator?.approach??(g.input.order?.skill!=null?g.input.order:null)
    if(now>=nextHud||effectsChanged||attackChanged||chargeTick!==lastChargeTick||approaching!==lastApproach||promptChanged){
      lastChargeTick=chargeTick
      lastApproach=approaching
      if(effectsChanged||!attackChanged&&!promptChanged)updateStatuses(prompt)
    }
    const second=matchSecond(g.time)
    // A change of aim or vision must retire the old forecast in the
    // same paint, even while the match clock is paused in Practice.
    const heldSkill=aimOwner!=null&&!g.input.cancel?skills[previewSlot]:null
    const itemHint=g.input.inspectRoam&&aid?.item&&
      (aid.target===p?aid.reason:aid.reason+' · '+aid.target.hero.name)
    const smiteError=previewing&&!keyboard&&previewSlot===3&&common==='smite'&&!g.input.cancel&&g.input.castError
    const lostAim=precision.targetLost&&'Target lost · Aim again'
    const attackAim=!lostAim&&precisionHint(g)
    const aimDescription=(lostAim||attackAim)?.replace('\n',' · ')
    if(basic.dataset.precisionHint!==aimDescription){
      if(aimDescription)basic.dataset.precisionHint=aimDescription
      else delete basic.dataset.precisionHint
      describeControl(basic)
    }
    // A common spell can change from prevention to a control break on
    // one tick. Keep the held caption on the same frame as the button.
    const aimingCommon=aimOwner!=null&&previewSlot===3&&!g.input.cancel
    const commonHint=aimingCommon&&(common==='cleanse'||common==='stun'||common==='intimidate')&&commonButton.dataset.damage
    // A compact or paged effects strip can hide the instruction. Keep it
    // readable in the field caption only when the strip has no text.
    const delay=prompt?.text&&!$('#buffs .caption[data-effect="castLock"]')&&prompt.text
    let failed
    if(skillNotice){
      const {i,cost,reason,until}=skillNotice
      const block=!cost&&skillDelay(g,i)
      const why=cost?skillCostHint(i):block&&!block.queue&&block.reason===reason&&reason
      if(!p.hp||g.time>=until||!why)skillNotice=null
      else failed='Cast blocked · '+why
    }
    // A queued shot has two clocks. Keep the time to impact visible
    // when the passive icon forces the queue cue out of the effects strip.
    const combined=shotHint&&delay&&prompt.queueSlot!=null&&shotHint+'\n'+delay
    const terrain=previewing&&!keyboard&&!prompt?.text&&terrainWarning?.text
    const follow=heldRecast&&heldSkill&&!keyboard&&!prompt?.text&&heldSkill.dataset.recastHint
    const recastHint=follow&&g.input.shape===burst&&shotHint&&follow+'\n'+shotHint
    const aimForecast=lostAim||attackAim||combined||delay||terrain||failed||recastHint||follow||shotHint||itemHint||smiteError||commonHint||(heldSkill?.dataset.block?heldSkill.dataset.aidHint:undefined)
    const channeling=p.teleport||laneTravel()
    if(recallPrompt){
      const prompt=p.hp&&!p.recall&&!channeling?channelHint('recall'):''
      if(prompt!==recallPrompt)nextHud=0
      recallPrompt=prompt
    }
    const travel=channeling||(g.travelHint?.until>g.time?g.travelHint:null)
    // A fractional deadline can change the countdown between HUD
    // updates, even when the match clock still shows the same second.
    const remaining=p.hp?null:respawnSeconds(p.deadUntil,g.time)
    const preciseClock=remaining!==null&&remaining<=3
    // Report a lost target on the same paint that removes the check,
    // and retire the caption as soon as the next tap is accepted.
    const pursuit=!g.input.order&&g.pursuitHint?.until>g.time?g.pursuitHint.text:''
    const refresh=now>=nextHud||lastSecond!==second||remaining!==lastRespawn||aimForecast!==lastShotHint||
      pursuit!==lastPursuit||travel!==lastTravel||!!((channeling||preciseClock)&&steps)
    lastPursuit=pursuit
    lastTravel=travel
    lastShotHint=aimForecast
    refreshShop(refresh,!mouse&&!!(view.mapOrders.campPlan||view.mapOrders.rallyPlan||showOpening.focusLabel()),now)
    tip.update(now,mouse&&aimOwner==null&&!contacts.size&&!dialog.open&&p.hp,refresh)
    comparison.update(now,refresh)
    if(refresh)recommendation=upgrades[g.suggestedSkill(p)]
    showRecommendation(recommendation,g.time,acc,recommendation&&autoSkills(settings,p.hero.id)?p.autoAt:null)
    if(!refresh)return afterCaption?.()
    lastSecond=second
    lastRespawn=remaining
    nextHud=now+100
    warnUtilities()
    vote.update()
    allies.update(aid,healing??null,tether)
    const offer=showOpening.focusLabel()||showOpening.rallyLabel()||showOpening.campLabel(),opening=!!offer||view.mapOrders.available()
    // End and the Walk button can switch to a camp or a teammate.
    // Teach the lane shortcut only while it would follow this guide.
    const laneWalk=opening&&!offer&&(mouse||!walkButton.hidden&&walkButton.style.visibility!=='hidden')
    const mapHelp='Minimap. Drag to look around.'+(mouse?
      ' Right-click to walk. Ctrl-right-click to attack-move. Shift-right-click to add a stop.'+
        (laneWalk?' Right-click the opening badge or press End to follow the guide.':''):
      laneWalk?' Tap Walk to follow the opening guide.':'')
    if(mini.getAttribute('aria-label')!==mapHelp){
      mini.setAttribute('aria-label',mapHelp)
      if(mouse&&laneWalk)mini.setAttribute('aria-keyshortcuts','End')
      else mini.removeAttribute('aria-keyshortcuts')
    }
    const guideCaption=offer||'Follow guide'
    if(openingHint.lastElementChild.textContent!==guideCaption)openingHint.lastElementChild.textContent=guideCaption
    if(openingHint.hidden===opening){
      openingHint.hidden=!opening
      cycleHint.hidden=opening||!settings.portraits
      if(!opening)mini.title=''
    }
    calls.draw()
    reports?.update()
    const threat=radio.update()
    const alerts=!calls.open&&picker.hidden&&aimOwner==null&&!recapOpen()&&!reports?.open
    announce(alerts?threat:null,alerts)
    if(desktop())updateVitals(healing?.get(p))
    updateScore()
    live.update()
    liveMenu?.()
    vanguard.refresh()
    if(settings.skillLabels){
      for(let i=0;i<skills.length;i++)showSkillLabel(skills[i],p,i,shownForms[i])
      if(shadow)showSkillLabel(shadow,p,'shadow')
    }
    if(training)updateCombo(desktop(),bindings,attackIcons?.[shownForm])
    const channel=p.nimbus?'Nimbus Cloud':canFly?(desktop()?bindings.recall+' again to fly':'Tap Recall to fly'):'Recalling'
    const waiting=respawnReadout(g)
    root.classList.toggle('respawning',waiting?.kind==='spawn')
    root.classList.toggle('reviving',waiting?.kind==='revive')
    if(waiting){
      status.parentElement.style.setProperty('--remaining',waiting.remaining*100+'%')
      status.toggleAttribute('data-soon',preciseClock)
      status.toggleAttribute('data-risk',!!waiting.danger)
    }else if(status.hasAttribute('data-soon')||status.parentElement.style.getPropertyValue('--remaining')){
      status.parentElement.style.removeProperty('--remaining')
      status.removeAttribute('data-soon')
      status.removeAttribute('data-risk')
    }
    routeButton.toggleAttribute('hidden',!awaitingSpawn(g))
    const objective=objectiveReadout(g)
    if(!routeButton.hidden){
      const plan=routeOrder(g)
      routeButton.classList.toggle('planned',!!plan)
      const count=plan?plan.queue.length+1:0
      const label=plan?'Edit respawn route · '+count+(count===1?' stop':' stops')+
        (plan.objectiveWalk&&objective?' · '+objective.text:''):'Plan a route for respawn'
      if(routeButton.title!==label){
        routeButton.title=label
        routeButton.setAttribute('aria-label',label)
      }
    }
    recapButton.toggleAttribute('hidden',!!p.hp||!!p.sanctuary||!g.lastRecap)
    const message=$('#scoreMessage')
    const radioReport=g.scoreMessage?.until>g.time?g.scoreMessage:heroReply(g)||defenseReply(g)||objectiveReply(g)||waveReply(g)||siegeReply(g)
    const walk=alerts&&!dialog.open&&!banners.firstElementChild&&!radioReport?objective:null
    const report=radioReport||(!p.hp&&walk)
    const walkText=innerWidth<500&&walk?.compact||walk?.text
    if(walk&&!p.hp){
      if(message.dataset.walk!==walk.state)message.dataset.walk=walk.state
      if(message.getAttribute('aria-live')!=='off')message.setAttribute('aria-live','off')
    }else if(message.dataset.walk){
      delete message.dataset.walk
      message.setAttribute('aria-live','polite')
    }
    message.toggleAttribute('hidden',!report)
    if(showingCheer)showingCheer=updateCheer(message,g,reducedMotion)
    const text=(radioReport?.text||(!p.hp&&walkText))||''
    const badge=message.firstElementChild,messageLabel=message.lastElementChild
    if(messageLabel.textContent!==text){
      // Keep each teammate with their estimate if a phone needs two lines.
      if(radioReport?.parts?.length===2){
        const [first,second]=radioReport.parts.map(part=>{
          const span=document.createElement('span')
          span.className='callMember'
          span.textContent=part
          return span
        })
        messageLabel.replaceChildren(first,' · ',second)
      }else messageLabel.textContent=text
    }
    const icon=report?.image||report?.icon
    if(icon&&badge.dataset.icon!==String(icon)){
      badge.dataset.icon=icon
      badge.src=report.image||reportIcon(icon)
    }
    if(badge.hidden===!!icon)badge.hidden=!icon
    const aimHint=aimForecast||aimingCommon&&common==='disrupt'&&disruptHint(g,p)
    // A level-up on the kill tick can otherwise replace the reward
    // before its first frame. Keep targeting and recall prompts first.
    const highlight=g.controlHighlight?.until>g.time?g.controlHighlight.text:''
    const rally=defensePing(g)||riverPing(g)||gankPing(g)
    const rallyText=innerWidth<500&&rally?.compact?rally.compact:rally?.label
    const journey=travelReadout(g)
    const returning=journey??recallReadout(g,channel)
    if(lockNotice&&(lockNotice.until<=g.time||p.ranks[lockNotice.i]||g.canUpgrade(p,lockNotice.i)))lockNotice=null
    const locked=lockNotice&&skills[lockNotice.i].getAttribute('aria-describedby')!=='skillTip'&&learnHint(p,lockNotice.i)
    const notice=!p.hp?waiting?.text:aimHint||recallPrompt||(p.recall||journey?returning?.text:
      highlight||returning?.text||locked||(g.until>g.time?g.message:rallyText||pursuit||nextSearch))
    const guideHint=coach(mouse,!quick.hidden,!!(p.hp&&notice)||!!threat||calls.open||!picker.hidden||aimOwner!=null||recapOpen()||!message.hidden,laneWalk)
    const target=guideHint?.target?$(guideHint.target):null
    if(highlighted!==target){
      highlighted?.classList.remove('lessonTarget')
      target?.classList.add('lessonTarget')
      highlighted=target
    }
    const walking=p.hp&&walk&&!notice&&!guideHint?.text
    const caption=notice||guideHint?.text||(walking?walkText:'')
    showCaption(caption,highlight&&caption===highlight?g.controlHighlight:null)
    status.toggleAttribute('data-search',!!caption&&caption===nextSearch)
    status.toggleAttribute('data-shot-queue',!!combined&&caption===combined||!!recastHint&&caption===recastHint)
    status.toggleAttribute('data-shot-aim',!!shotHint&&caption===shotHint)
    status.toggleAttribute('data-attack-aim',!!attackAim&&caption===attackAim)
    if(walking){
      if(status.dataset.walk!==walk.state)status.dataset.walk=walk.state
      status.toggleAttribute('data-late',!!walk.late)
    }else if(status.dataset.walk){
      delete status.dataset.walk
      status.removeAttribute('data-late')
    }
    const shown=returning&&caption===returning.text
    const kind=shown&&(journey?'travel':'recall')
    if(kind!=='travel'&&status.dataset.travel)delete status.dataset.travel
    if(kind!=='recall'&&status.dataset.recall)delete status.dataset.recall
    if(kind&&status.dataset[kind]!==returning.state)status.dataset[kind]=returning.state
    if(shown&&returning.progress!=null)status.style.setProperty('--elapsed',returning.progress*100+'%')
    else status.style.removeProperty('--elapsed')
    status.parentElement.classList.toggle('pursuitEnded',!!lostAim&&caption===lostAim||!!pursuit&&caption===pursuit)
    status.parentElement.classList.toggle('lesson',!!guideHint?.text)
    status.parentElement.classList.toggle('roamHint',!!itemHint&&caption===itemHint)
    afterCaption?.()
  }
  // Three.js restores its renderer first. Keep the simulation and input
  // paused until the player can see the field and chooses to resume.
  function lost(){
    if(endingAt!==null)return results()
    if(g.winner!==null)return
    graphicsLost=true
    if(!paused)options()
    else syncResume()
  }
  world.addEventListener('webglcontextlost',lost,{signal})
  world.addEventListener('webglcontextrestored',()=>{
    if(!graphicsLost)return
    view.resize()
    view.render()
    graphicsLost=false
    syncResume()
  },{signal})
  ready=true
  if(view.contextLost())lost()
  if(!paused&&!interrupted)startPlaying()
  // Paint the initial HUD before the pause overlay. With zero elapsed
  // time the simulation stays at the fountain until an explicit Resume.
  frame(last)
  // The two quick buys can appear immediately. Keep the full catalog
  // and result artwork out of the opening model and map transfers.
  warmShop()
  primeImages(endingImages)
  if(interrupted&&!paused)options()
  return g
}
