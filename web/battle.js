import {attackInput} from './attack-input.js'
import {movementInput} from './movement-input.js'
import {matchClock,tickRate,matchSecond,normalBatch,secondsLeft} from './match-clock.js'
import {loadingScreen} from './loading.js'
import {openingCheer,updateCheer} from './loading-cheer.js'
import {statusStrip} from './status-ui.js'
import {requestSkill} from './skill-buffer.js'
import {spiritDestination} from './vision-spirit.js'
import {heavyReady} from './lian-po.js'
import {shadowRank} from './gao.js'
import {endBanner,endingImages,bannerStart} from './end-banner.js'
import {resultCall,battleCalls} from './battle-audio.js'
import {heroVoice} from './voices.js'
import {battleGuide} from './battle-guide.js'
import {gankPing} from './signals.js'
import {skillTip} from './skill-tip.js'
import {skillUpgrades} from './upgrade.js'
import {practicePanel,updatePracticeDps} from './practice-ui.js'
import {changePracticeHero} from './practice.js'
import {comboHud} from './combo-ui.js'
import {startCombo} from './skill-combos.js'
import {showMvp} from './mvp.js'
import {matchWakeLock} from './display.js'
import {recastFraction} from './recast.js'
import {maxRank,maxLevel} from './skill-order.js'
import {matchKeys,actionKey,castMode,chargedSkill,mapSkill} from './match-keys.js'
import {dashGuide,collisionPoint} from './dash.js'
import {controlLock,castLockHint} from './control.js'
import {precisionControl} from './precision.js'
import {votePanel,bindVote} from './vote-panel.js'
import {riverPing} from './river-team.js'
import {defensePing} from './base-defense.js'
import {cameraDrag,scrollCamera} from './camera.js'
import {allyKeys,allyPortraits} from './allies.js'
import {signalPanel} from './signal-ui.js'
import {breakdown,bindRecaps} from './recap-ui.js'
import {respawnProgress,respawnSeconds} from './respawn.js'
import {recordMatch} from './history.js'
import {beginRecording,captureFrame} from './map-recording.js'
import {announcement,battleCaption} from './announcements.js'
import {pauseMenu} from './pause.js'
import {enemyPortraits} from './portraits.js'
import {beginCharge,cloudReach,spearForms,spearCount} from './ying.js'
import {beginPortal,cancelPortal,destination,teleportTarget,cancelTeleport} from './portal.js'
import {reportIcon} from './score-signals.js'
import {skillReports} from './skill-report-ui.js'
import {wheelRadius,wheelSkin,wheelDrag,wheelOrigin,wheelStart,movedFromPress,cancelGuard} from './skill-wheel.js'
import {skillFlashes} from './skill-flash.js'
import {unaimedSkill,shape,burst} from './aim.js'
import {loading,scoreboard,scoreDisplay,time as matchTime} from './match-ui.js'
import {liveScore} from './live-score.js'
import {healthSegments} from './health.js'
import {bindHealthWarning} from './health-warning.js'
import {lastHitHint} from './lane-impact.js'
import {commonSkills,canUseCommon,smiteDamage,smitePreview,executeMarker,flashLanding,disruptHint} from './common.js'
import {sound,configureAudio,unlock,stopSounds,voiced,skillAudio} from './audio.js'
import {quickBuy} from './quick-buy.js'
import {items} from './equipment.js'
import {settings,save,copyGear} from './lobby.js'
import {equipment} from './shop.js'
import {barrageReady} from './luban.js'
import {stacks as bowStacks} from './hou-yi.js'
import {nextBasicAt} from './attack-speed.js'
import {useActive,actives} from './active-items.js'
import {activateRoam,roamCooldown,roamDuration} from './roaming.js'
import {laneNames,summon} from './shadow.js'
import {Match,unit,recoveryCooldown} from './game.js'
import {recallDuration,recallProgress} from './recall.js'
import {field,crystalStart} from './field.js'
import {art} from './heroes.js'
import {stickMarkup,combatMarkup,applyTouchLayout,layoutFor,controlNodes,orientation,followZone,secondaryTap} from './touch-layout.js'

export async function start(root,dialog,pick,leave,common,pool,home,botSpells,level,botLoadouts,opponent,session,drill){
  const g=session??new Match(pick,settings,(key,volume,pan)=>{
    if(/^\d/.test(key)&&!(key.endsWith('-attack')?voiced.has(Number(key.split('-')[0])):skillAudio(Number(key.split('-')[0]))))return
    sound(key,volume*.35,undefined,0,false,pan)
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
    <div id="battleControls" inert>
    <canvas id="aimInset" width="350" height="210" aria-label="Long-range aim" hidden></canvas>
    <button id="cameraMode" aria-label="Free camera" aria-pressed="false" aria-keyshortcuts="\` Home" title="Toggle free camera (backquote). Use arrows or screen edges to pan. Home follows your hero.">Follow</button>
    <canvas id="mini" aria-keyshortcuts="End" aria-label="Drag to look around. Right-click to walk. Right-click the opening badge or press End to follow the lane guide. Ctrl-right-click to attack-move. Shift-right-click to add a stop." width="240" height="240"></canvas>
    ${votePanel}
    <div id="allies" role="group" aria-label="${opponent?'Training':'Teammates'}">${opponent?'<button id="training" aria-label="Practice controls" aria-keyshortcuts="7" aria-haspopup="dialog" title="Practice controls (7)">Practice<small></small></button><button id="comboHud" hidden aria-haspopup="dialog" aria-live="polite"></button>':''}</div>
    <button id="portal" hidden>Teleport</button>
    <section id="portalMap" hidden>
      <b>Select an allied tower or minion</b>
      <canvas width="480" height="480" aria-label="Teleport destination"></canvas>
      <button>Cancel</button>
    </section>
    <button id="shop" aria-label="Equipment" title="Equipment (B)" aria-keyshortcuts="B"><b></b></button>
    <div id="purchaseArea" role="group" aria-label="Quick buy">
      <button id="quick" aria-keyshortcuts="V" hidden></button>
      <button id="quickAlt" aria-keyshortcuts="Shift+V" hidden></button>
    </div>
    <button id="score" aria-label="Scoreboard" aria-keyshortcuts="Tab" title="Tap for the report or hold for live scores"></button><button id="pause" aria-label="Pause"></button>
    <section id="summon" hidden aria-label="Summon Shadow Vanguard">
      <div><img src="assets/map-overlord-dark.png" alt="">Vanguard <b></b></div>
      ${laneNames.map((name,i)=>`<button data-lane="${i}"><kbd>${4+i}</kbd>${name}</button>`).join('')}
    </section>
    <div id="portraits" role="group" aria-label="Enemy targets"></div>
    ${stickMarkup}
    <div id="skillWheel" aria-hidden="true" hidden><img src="assets/stick.png" alt="">${wheelSkin('wheelBase')}<b>Cancel</b></div>
    <div id="cancelCast" aria-label="Cancel" hidden>${wheelSkin('wheelCancel')}</div>
    <button id="moon" hidden data-key="N" aria-keyshortcuts="N" aria-label="Moonguard"><span></span></button>
    <button id="roam" hidden data-key="Y" aria-keyshortcuts="Y"><span></span></button>
    <div id="dock"><div id="castHint"></div>
    <div id="vitals"><button id="combatStats" aria-label="Hero stats" aria-keyshortcuts="F2" title="Hero stats (F2)" data-key="F2"><img src="${art(pick)}" alt=""></button><div><strong></strong>
      <div class="health"><span></span><i></i><i></i><i></i><i></i></div>
      <div class="resource"><span></span></div></div></div>
    ${combatMarkup(pick,common,settings.advanced)}
    <div id="keys"><b></b> Move<br><span class="keyModes"><span><b>Right-click</b> Move / attack<br><b>X</b> Stop &nbsp; <b>Esc</b> Menu</span><span><b>Right-click</b> Cancel aim<br><b>X</b> Stop &nbsp; <b>Esc</b> Cancel</span></span><span id="openingHint" hidden><br><b>End</b> Follow guide</span><span id="cycleHint"><br><b>L</b> Cycle target</span><span id="watchKeys"><b>&#96;</b> Auto view<br><b>7 8 9 0</b> Watch ally<br><b>← →</b> Cycle allies<br><b>K</b> Death recap</span></div>
    </div><div id="announcement" role="status" aria-live="polite"></div><div id="status"><span></span><small id="scoreMessage" aria-live="polite" hidden><img hidden alt=""><b></b></small><small id="watchInfo"></small><div><button hidden id="deathRecap">Death recap</button><button hidden id="spectate" aria-keyshortcuts="&#96;">Auto view</button></div></div><div id="buffs" role="group" aria-label="Active effects" aria-keyshortcuts="F3"></div>
    <aside id="effectInfo" hidden role="tooltip"><img alt=""><strong></strong><b></b><p></p><small></small></aside>
    </div>
    ${loading(g)}`
  const clock=matchClock(),movement=movementInput(g),attacks=attackInput()
  let view,drawUpgrade,raf,paused=true,last=performance.now(),mapOwner,mapMouse,joystick,aimOwner,mouseAim
  // Touch events can arrive after their timestamp's tick already ran.
  // Give them the next available tick without rewinding committed combat.
  let simulatedThrough=0
  const simulationTime=()=>Math.max(last,simulatedThrough)
  const inputTime=e=>Math.max(e.timeStamp,clock.tickEnd(simulationTime(),0))
  const attackPointers=new Map(),held=new Set(),skills=[...root.querySelectorAll('.spell')]
  const skillImages=skills.map(b=>b.querySelector('img'))
  const shadow=$('#shadow')
  // Shadow shares the rank and cooldown artwork, but has no aim or upgrade slot.
  const ranked=shadow?[...skills,shadow]:skills
  const awake=matchWakeLock(navigator.wakeLock)
  signal.addEventListener('abort',awake.stop,{once:true})
  const updateScore=scoreDisplay($('#score'),g)
  const updateWarning=bindHealthWarning($('#healthWarning'),g)
  const live=liveScore($('#score'),g,signal,()=>showScores())
  const announce=announcement($('#announcement'),g)
  let recallAudio
  function stopRecall(){
    recallAudio?.abort()
    recallAudio=null
  }
  function quit(next=()=>leave(pick)){
    stopRecall()
    stopSounds()
    events.abort();cancelAnimationFrame(raf);view?.dispose();dialog.close();next()
  }
  const {dispose:disposeLoading,cheers}=loadingScreen($('.loading'),g,settings,signal)
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  $('.loading header button').onclick=()=>quit()
  // Prime optional status and menu art alongside the battlefield. A missing icon
  // must never delay joining a match or trigger a full battlefield retry.
  const badges=[]
  if(pick.id===169)badges.push(16901,16911)
  if(pick.id===538)badges.push(53809)
  if(g.heroes.some(h=>h.hero.id===142))badges.push(14202)
  const panels=['score-center','score-blue','score-red','board-blue','board-red','victory','defeat']
  for(const src of [
    ...endingImages,...panels.map(key=>'assets/'+key+'.png'),
    ...['dial','ring','meter','killer'].map(key=>'assets/recap-'+key+'.png'),
    ...badges.map(id=>'assets/status-'+id+'.png'),
    'assets/skills/'+pick.id+'-passive.png',...items.map(item=>item.icon)
  ]){
    const image=new Image()
    image.fetchPriority='low'
    image.src=src
  }
  // Loading can span an app switch. Keep that interruption even if the
  // user returns before the last model has finished loading.
  let interrupted=document.hidden,ready=false,started=!!session
  function suspend(){
    if(!ready)interrupted=true
    else if(!paused)options()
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
    })
    drawUpgrade=await skillUpgrades(ranked)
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
  if(signal.aborted){view.dispose();return}
  const cheered=cheers?.complete
  disposeLoading()
  $('#battleControls').inert=false
  $('.loading').remove();paused=false;last=performance.now()
  const radio=battleCalls(g)
  const coach=battleGuide(g,radio),quick=$('#quick'),status=$('#status span'),showCaption=battleCaption(status,g)
  let highlighted=null
  signal.addEventListener('abort',radio.stop,{once:true})
  g.onVoice=radio.hero
  const updateFlashes=skillFlashes(g,ranked)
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
      g.onVoice('start')
    }
  }
  const wheel=$('#skillWheel'),cancel=$('#cancelCast'),hint=$('#castHint')
  const overlay=$('#overlay')
  const statuses=statusStrip(root,g,signal)
  const precision=precisionControl(g,view,$('#attack'),wheel)
  const panField=cameraDrag(overlay,g,view)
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
  const portraitCast=i=>i<3||common==='smite'&&p.jungle
  const portraits=enemyPortraits($('#portraits'),g,(target,e)=>{
    if(aimOwner!=='click')return false
    if(!beforeAction(e))return true
    if(portraitCast(previewSlot)&&g.input.shape!==burst&&g.portraitVisible(target)){
      releaseSkill(previewSlot,null,target)
      stopAim()
    }
    return true
  })
  let previewSlot,dragTarget=null,gesture=null
  let castTouch,castDragged,castGuard,cancelState
  function releaseSkill(i,aim,target=dragTarget){
    if(i===3){
      g.input.bufferedSkill=g.input.bufferedAttack=null
      if(!aim&&common==='flash'&&settings.flashAim==='move'){
        // A keyboard chord can arrive before the next movement update.
        const keys=joystick==null&&keyDirection()
        if(keys&&(keys.x||keys.y))aim=keys
        // Touch releases in the same frame can clear the stick first.
        // Keep the displayed heading until the next preview update.
        else if(i===previewSlot&&aimOwner!=null&&g.input.autoAim&&!g.input.move.x&&!g.input.move.y)
          aim=g.input.preview
      }
      g.useCommon(p,target&&common==='smite'?{smiteUnit:target}:aim)
    }else requestSkill(g,i,aim,target)
  }
  const casting=i=>castMode(settings,pick.id,i)
  function desktopAim(i,owner){
    aimOwner=owner
    casts[i].classList.add('aiming')
    castHint(i)
  }
  function startPreview(i){
    g.input.previewAt=g.time
    statuses.close()
    tip.hide()
    g.input.bufferedSkill=g.input.bufferedAttack=null
    previewSlot=i
    $('#keys').classList.add('casting')
    if(chargedSkill(pick.id,i))beginCharge(g,p)
    if(pick.id===110&&i===2&&p.volley){
      g.input.shape=burst
      g.input.preview=p.face
    }else g.input.shape=shape(pick,i,common)
  }
  function stopAim(){
    tip.hide()
    $('#keys').classList.remove('casting')
    p.chargingAt=null
    if(typeof aimOwner==='string')root.querySelector('.aiming')?.classList.remove('aiming')
    gesture=null
    g.input.dashPath=null
    g.input.collision=null
    g.input.castTarget=null
    g.input.castError=null
    g.input.autoAim=false
    hint.textContent=''
    dragTarget=null;aimOwner=null;g.input.preview=null;g.input.cancel=false
    castGuard=null
    cancelState=null
    wheel.classList.remove('active','waiting','locked')
    wheel.hidden=true
    cancel.hidden=true;cancel.classList.remove('active','waiting')
  }
  function clear(keepRoute=false){
    live.close()
    statuses.close()
    endSteering()
    precision.clear()
    stopAim()
    panField.release()
    stopRecall()
    calls.close()
    reports?.close()
    allies.release()
    $('#portalMap').hidden=true
    if(!keepRoute||!g.input.order?.goal)g.input.order=null
    g.input.hover=g.input.dewHover=g.input.spiritHover=g.input.movePreview=null
    movement.clear();attacks.clear();held.clear();attackPointers.clear()
    g.input.camera=mapOwner=mapMouse=mouseAim=null
    g.input.bufferedSkill=g.input.bufferedAttack=null
    setAttackMode(null)
    g.input.move={x:0,y:0}
    resetStick()
  }
  function layout(useMouse){
    if(desktop()===useMouse)return
    clear()
    if(!useMouse){setFreeCamera(false);view.zoomBy(0)}
    setLayout(useMouse)
  }
  function setLayout(useMouse){
    root.classList.toggle('desktop',useMouse)
    reports?.close()
    reports?.fit()
    // Populate the newly visible panel before the next 100 ms HUD tick.
    if(useMouse)updateVitals()
    nextHud=0
  }
  // A trackpad can move while a finger is holding a skill, stick or map.
  // Passive handoff must not cancel a gesture or clear a movement order.
  const contacts=new Set()
  const dockPress=new WeakMap()
  for(const type of ['pointerup','pointercancel'])
    window.addEventListener(type,e=>contacts.delete(e.pointerId),{signal,capture:true})
  window.addEventListener('blur',()=>contacts.clear(),{signal})
  function showDesktop(){
    if(!desktop()&&!contacts.size)setLayout(true)
  }
  function cancelWithRightClick(e){
    if(e.button!==2||aimOwner==null&&!g.input.bufferedSkill)return false
    g.input.bufferedSkill=null
    stopAim()
    e.preventDefault()
    e.stopPropagation()
    return true
  }
  // A second button press is a pointermove, even when the skill button
  // has captured the pointer and the cursor is now over the battlefield.
  root.addEventListener('pointermove',e=>{
    if(!paused&&e.pointerType==='mouse'&&(e.buttons&2))cancelWithRightClick(e)
  },{signal,capture:true})
  root.addEventListener('pointerdown',e=>{
    if(paused||cancelWithRightClick(e))return
    if(tip.browsing)tip.hide()
    const returning=e.pointerType==='touch'&&desktop()
    if(e.pointerType!=='mouse')contacts.add(e.pointerId)
    // A browser can snap a finger on the blank edge of the desktop dock
    // to the nearby Stats button. Check the actual contact before reflow.
    const hit=returning&&document.elementFromPoint(e.clientX,e.clientY)
    const fieldTouch=hit===overlay||hit?.id==='dock'
    // Touch browsers hit-test the compatibility click again after pointerup.
    // Keep click controls in place through that hit-test. Drag controls need
    // the new layout immediately to measure their touch radius.
    const button=e.target.closest('button')
    if(returning&&!fieldTouch&&button?.onclick&&!button.onpointerdown)return
    if(returning&&button?.onpointerdown)dockPress.set(e,button.getBoundingClientRect())
    layout(e.pointerType==='mouse')
    // The browser hit-tested before the joystick became visible. Capture
    // this first drag on the stick so it moves the hero instead of the camera.
    if(fieldTouch&&document.elementFromPoint(e.clientX,e.clientY)===stick){
      e.stopPropagation()
      startStick(e)
    }
  },{signal,capture:true})
  root.addEventListener('click',e=>{
    if(!paused&&desktop()&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))layout(false)
  },{signal,capture:true})
  overlay.addEventListener('wheel',e=>{
    if(!desktop()||paused||endingAt!==null||g.input.camera||e.ctrlKey||e.metaKey||!e.deltaY)return
    e.preventDefault()
    view.zoomBy(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?overlay.clientHeight:1))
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
  let liveMenu
  function closeMenu(){
    liveMenu=null
    document.querySelector('dialog[open] .copyBuild')?.closest('dialog').close()
    document.querySelector('.shopPresets[open],.heroReport[open]')?.close()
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
    dialog.close();last=performance.now();nextHud=0;paused=false
    startPlaying()
  }
  const recapButton=$('#deathRecap')
  const recapOpen=()=>dialog.open&&dialog.querySelector('.liveRecap')
  const countdown=()=>(p.sanctuary?"Sage's Sanctuary · Reviving in ":'Respawn in ')+respawnSeconds(p.deadUntil,g.time)
  recapButton.onclick=()=>{
    if(paused||p.hp||p.sanctuary||!g.lastRecap)return
    clear()
    const event=g.combatLog.find(e=>e.recap===g.lastRecap)
    dialog.innerHTML=`<section class="liveRecap">
      <header><h2>Death recap</h2><span>${countdown()}</span><button aria-label="Close">×</button></header>
      ${breakdown(g.lastRecap,event)}
    </section>`
    bindRecaps(dialog)
    dialog.querySelector('button').onclick=resume
    dialog.showModal()
  }
  function pauseMatch(){
    if(liveMenu)closeMenu()
    paused=true
    clock.pause()
    simulatedThrough=0
    awake.stop()
    radio.stop()
    clear()
    stopSounds()
  }
  function showScores(reveal=false){
    const running=!g.practice&&g.winner===null
    if(running)clear(true)
    else if(!paused)pauseMatch()
    liveMenu=scoreboard(dialog,g,{running,reveal,copyGear,resume,again,heroes:()=>quit(),home:()=>quit(home),
      drill:()=>{setFreeCamera(false);resume()}})
  }
  function loadBattle(hero,spell,match){
    quit(()=>start(root,dialog,hero,leave,spell,pool,home,botSpells,g.difficulty,botLoadouts,opponent,match))
  }
  function again(){loadBattle(pick,common)}
  const training=$('#training')
  if(training)training.onclick=()=>{
    pauseMatch()
    // Bind the new kit to fresh controls and models while the simulation
    // stays paused. Restart still creates a new match with the latest pick.
    function change(hero,spell){
      if(!changePracticeHero(g,hero,spell))return
      loadBattle(hero,spell,g)
    }
    practicePanel(dialog,g,{again,mini,change,desktop,leave:()=>quit(),resume:jumped=>{
      if(jumped)setFreeCamera(false)
      refreshShop();resume()
    }})
  }
  function options(page='Skills'){
    pauseMatch()
    pauseMenu(dialog,g,desktop(),{page,resume,again,leave:()=>quit(),changed:name=>{
      if(name==='sound'||name.endsWith('Volume')){configureAudio(settings);unlock()}
      if(name==='cameraElevation')view.zoomBy(0)
      if(name==='autoBuy')p.autoOrder=null
      if(name==='autoAttack')g.input.autoStopped=false
      if(name==='preciseAttack'&&!settings.preciseAttack&&g.input.lock?.precise)g.lockTarget(null)
      if(name==='touchLayouts')syncTouch()
      if(name==='advanced'||name==='portraits'||name==='keyboard')syncButtons()
      save()
    }})
    syncResume()
  }
  const summonPanel=$('#summon')
  const laneButtons=[...summonPanel.querySelectorAll('button')]
  laneButtons.forEach((button,i)=>{
    button.onclick=()=>{if(!paused&&summon(g,p,i))summonPanel.hidden=true}
    button.onpointerup=secondaryTap
  })
  const {refresh:refreshShop,buy:buyOffer}=quickBuy(root,g,settings,beforeCommand)
  function shop(){
    // Keep a route to a ground destination, but release held combat inputs
    // while focus belongs to the shop. Practice still freezes the field.
    if(g.practice)pauseMatch()
    else clear(true)
    liveMenu=equipment(dialog,settings,{player:p,time:g.time,game:g,onSave:save,
      liveClock:!g.practice&&matchTime,beforeCommand,onClose:()=>{refreshShop();resume()}})
  }
  dialog.addEventListener('cancel',e=>{
    e.preventDefault()
    const back=dialog.querySelector('.practicePicker footer button,.practiceMap button')
    if(back)back.click()
    else resume()
  },{signal})
  $('#pause').onclick=()=>options();$('#shop').onclick=shop
  $('#combatStats').onclick=()=>options('Stats')
  const moon=$('#moon'),roam=$('#roam'),recall=$('#recall'),recovery=$('#recovery')
  // Use the physical key event's timestamp for shortcuts. Dispatching
  // a second synthetic click here would substitute its delivery time.
  const utilities=new Map()
  function bindUtility(button,key,activate){
    button.onpointerup=secondaryTap
    const use=e=>{
      if(!button.hidden&&!button.disabled&&beforeAction(e))activate()
    }
    button.onclick=use
    utilities.set(key,use)
  }
  bindUtility(moon,'n',()=>{if(useActive(g,p))stopAim()})
  bindUtility(roam,'y',()=>activateRoam(g,p))
  if(shadow)bindUtility(shadow,'t',()=>g.shadow(p))
  bindUtility(recall,'f',()=>g.toggleRecall(p))
  bindUtility(recovery,'h',()=>g.recover(p))
  const mini=$('#mini'),openingHint=$('#openingHint'),cycleHint=$('#cycleHint')
  function walkMap(point,e){
    if(beforeAction(e))view.mapOrders.walk(point,e)
  }
  const calls=signalPanel(root,g,view,()=>clear(true),signal,walkMap)
  const portal=$('#portal'),picker=$('#portalMap'),map=picker.querySelector('canvas')
  const reports=skillReports(root,g,view,signal,()=>!paused&&!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null)
  view.observeHud()
  const pen=map.getContext('2d')
  let spellMap=false
  function toggleMap(spell){
    g.input.bufferedSkill=null
    if(!picker.hidden&&spellMap===spell){picker.hidden=true;return}
    if(aimOwner!=null)stopAim()
    spellMap=spell
    picker.querySelector('b').textContent=spell?'Choose an allied tower, ruin, crystal or minion':'Select an allied tower or minion'
    picker.hidden=false
    updatePortal()
    drawPortalMap()
  }
  function toggleTeleport(){
    if(paused||endingAt!==null)return
    if(p.teleport){cancelTeleport(p);return}
    if(canUseCommon(g,p))toggleMap(true)
  }
  portal.onclick=()=>{
    if(g.portal.channel?.u===p){cancelPortal(g,p);return}
    if(g.portal.owner===p)toggleMap(false)
  }
  picker.querySelector('button').onclick=()=>picker.hidden=true
  picker.oncontextmenu=e=>{e.preventDefault();picker.hidden=true}
  function updatePortal(){
    const c=g.portal.channel
    portal.hidden=g.portal.owner!==p||!!p.teleport
    if(spellMap?(!p.hp||p.commonReady>g.time):(portal.hidden||c))picker.hidden=true
    if(!portal.hidden)portal.textContent=c?'Cancel · '+(c.end-g.time).toFixed(1)+'s':'Teleport'
  }
  function drawPortalMap(){
    if(picker.hidden)return
    pen.drawImage(mini,0,0,map.width,map.height)
    for(const v of g.units)if(spellMap?teleportTarget(p,v):destination(p,v)){
      const tower=v.kind!=='minion'
      pen.beginPath()
      pen.arc(v.x*4.8,v.y*4.8,tower?14:9,0,2*Math.PI)
      pen.strokeStyle=!v.hp?'#ccd4ed':tower?'#ffda77':'#96ffff';pen.lineWidth=3;pen.stroke()
    }
  }
  map.onclick=e=>{
    if(picker.hidden||paused)return
    const box=map.getBoundingClientRect()
    const x=(e.clientX-box.x)*100/box.width,y=(e.clientY-box.y)*100/box.height
    let target,best=6
    for(const v of g.units)if(spellMap?teleportTarget(p,v):destination(p,v)){
      const distance=Math.hypot(v.x-x,v.y-y)
      if(distance<best){target=v;best=distance}
    }
    if(target&&(spellMap?g.useCommon(p,{destination:target}):beginPortal(g,p,target)))picker.hidden=true
  }
  function mapPoint(e){
    const box=mini.getBoundingClientRect()
    return {x:100*(e.clientX-box.x)/box.width,y:100*(e.clientY-box.y)/box.height}
  }
  const onMap=i=>mapSkill(pick.id,i)
  // Keep this pointer separate from field hover, movement and beam steering.
  // Recompute the bearing as the player moves, even with a stationary mouse.
  function aimCursor(i){
    if(!mapMouse||!onMap(i))return cursor()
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
    if(mapOwner!==e.pointerId)return
    g.input.camera=mapPoint(e)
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
    mapOwner=e.pointerId;mini.setPointerCapture(mapOwner);pan(e)
  }
  mini.onpointermove=e=>{
    trackMapMouse(e)
    if(mapOwner==null&&e.pointerType==='mouse'){
      mini.title=view.mapOrders.hit(mapPoint(e))?'Right-click or press End to follow the opening guide':''
    }
    pan(e)
  }
  mini.onlostpointercapture=e=>{
    if(mapOwner===e.pointerId)mapOwner=g.input.camera=null
  }
  const stick=$('#stick')
  const offset=(e,el)=>{
    const r=el.getBoundingClientRect()
    return [e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2]
  }
  // Measure travel and cancellation on the circular controls in CSS
  // pixels. Only the heading belongs on the tilted ground plane.
  function groundDirection(dx,dy){
    const {x,y}=view.groundDelta(dx,dy)
    return unit(x,y)
  }
  let origin,stickHome,travel
  function resetStick(){
    if(joystick!=null&&stick.hasPointerCapture(joystick))stick.releasePointerCapture(joystick)
    joystick=null
    stick.classList.remove('steering')
    g.input.move={x:0,y:0}
    stick.style.transform=stick.style.pointerEvents=stick.firstChild.style.transform=''
  }
  function move(e){
    if(e.pointerId!==joystick)return
    const x=e.clientX-origin.x,y=e.clientY-origin.y,d=Math.hypot(x,y),v=unit(x,y)
    // A centered tap may be rounded to an adjacent device pixel. Once
    // dragging, accept every direction right up to the exact center.
    const active=d>(e.type==='pointerdown'?.75:1e-5)
    stick.classList.toggle('steering',active)
    const direction=active?groundDirection(x,y):{x:0,y:0}
    movement.record(inputTime(e),direction)
    g.input.move=direction
    const r=Math.min(d,travel)
    if(origin!==stickHome){
      // Keep the center stationary during fine turns. Carry it only when
      // the thumb exceeds full travel, avoiding rounding drift on reversal.
      if(d>travel){
        origin.x=e.clientX-v.x*r
        origin.y=e.clientY-v.y*r
      }
      stick.style.transform='translate('+(origin.x-stickHome.x)+'px,'+(origin.y-stickHome.y)+'px)'
    }
    stick.firstChild.style.transform='translate('+v.x*r+'px,'+v.y*r+'px)'
  }
  function startStick(e){
    if(joystick!=null||paused||!p.hp)return
    const rect=stick.getBoundingClientRect()
    stickHome={x:rect.x+rect.width/2,y:rect.y+rect.height/2}
    origin=settings.stickMode==='follow'?{x:e.clientX,y:e.clientY}:stickHome
    travel=stick.clientWidth*.42
    joystick=e.pointerId
    stick.setPointerCapture(joystick)
    // Keep other controls tappable when the floating circle crosses them.
    if(origin!==stickHome)stick.style.pointerEvents='none'
    move(e)
  }
  stick.onpointerdown=startStick
  stick.onpointermove=move
  stick.onpointerup=e=>{
    if(e.pointerId!==joystick)return
    resetStick()
    movement.record(inputTime(e),keyDirection(),true)
  }
  stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId!==joystick)return
    movement.clear()
    resetStick()
  }
  function heldAttack(precisionHeld=false){
    let mode=settings.advanced&&(held.has('z')?'minion':held.has('c')?'tower':null)
    for(const choice of attackPointers.values())if(choice!=='basic')mode=choice
    if(!mode&&held.has('heroAttack'))mode='hero'
    if(!mode&&(precisionHeld||attackPointers.size||held.has(' ')))mode='basic'
    return mode||null
  }
  function releaseAttack(e){
    if(attackPointers.delete(e.pointerId))attacks.record(inputTime(e),heldAttack())
  }
  function combatPress(e){
    const el=e.currentTarget
    if(el===overlay){
      if(settings.stickMode==='follow'&&e.pointerType==='touch'&&joystick==null&&p.hp){
        const area=followZone(overlay.getBoundingClientRect(),stick.classList.contains('positioned')&&stick.getBoundingClientRect())
        if(e.clientX>=area.left&&e.clientX<area.right&&e.clientY>area.top&&e.clientY<=area.bottom){
          startStick(e)
          return
        }
      }
      if(panField.start(e)){mouseAim=null;return}
      if(e.pointerType!=='mouse')return
      if(aimOwner==='click'&&e.button===0){
        if(!beforeAction(e))return
        mouseAim=[e.clientX,e.clientY]
        releaseSkill(previewSlot,cursor(),null)
        stopAim()
        return
      }
    }
    if(e.button===2){
      if(el.id!=='overlay'||!beforeAction(e))return
      if(attackPointers.delete(e.pointerId)){
        attacks.clear()
        g.input.bufferedAttack=null
      }
      const ground=view.groundPoint(e.clientX,e.clientY)
      const target=e.shiftKey||e.ctrlKey?null:view.pickEnemy(e.clientX,e.clientY)
      // A floating pickup icon projects past the actual collection radius.
      // Preserve enemy priority, attack-move and the player's queued route.
      const drop=!target&&!e.ctrlKey&&view.pickDew(e.clientX,e.clientY)
      const spirit=!target&&!drop&&!e.ctrlKey&&view.pickSpirit(e.clientX,e.clientY)
      const goal=drop||(spirit&&spiritDestination(spirit,p.team))
      movement.clear()
      g.order(goal||ground,target,e.shiftKey,e.ctrlKey)
      if(p.hp&&!target&&!e.shiftKey&&!e.ctrlKey){
        steering={id:e.pointerId,x:e.clientX,y:e.clientY,active:false}
        overlay.setPointerCapture(e.pointerId)
      }
      return
    }
    if(e.button!==0||aimOwner!=null)return
    g.input.bufferedSkill=null
    if(el===overlay&&e.shiftKey){
      const target=view.pickEnemy(e.clientX,e.clientY)
      g.lockTarget(target===g.lockedTarget()?null:target)
      return
    }
    if(el.id==='attack'&&settings.preciseAttack&&e.pointerType==='touch'){
      precision.start(e)
      return
    }
    if(el===overlay){
      endSteering(true)
      mouseAim=[e.clientX,e.clientY]
    }
    const mode=el.dataset.attack||'basic'
    attackPointers.set(e.pointerId,mode)
    attacks.record(inputTime(e),heldAttack(),mode)
    el.setPointerCapture(e.pointerId)
  }
  for(const el of [$('#attack'),overlay,...root.querySelectorAll('.aux')]){
    el.onpointerdown=combatPress
    if(el!==overlay){
      el.onpointerup=e=>{
        if(el.id==='attack'&&precision.release(e))attacks.record(inputTime(e),heldAttack(),'basic')
        releaseAttack(e)
      }
      el.onlostpointercapture=e=>{precision.lost(e);releaseAttack(e)}
    }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    overlay.addEventListener(event,e=>{
      // Chrome can drop capture when just one of two buttons is released.
      // Keep the remaining command attached until its own button comes up.
      if(event==='lostpointercapture'&&e.pointerType==='mouse'&&
          ((e.buttons&2)&&steering?.id===e.pointerId||(e.buttons&1)&&attackPointers.has(e.pointerId))){
        overlay.setPointerCapture(e.pointerId)
        return
      }
      releaseAttack(e)
      panField.release(e)
      if(steering?.id===e.pointerId)endSteering(false,event==='pointerup'?e:null)
    },{signal})
  overlay.onpointermove=e=>{
    if(panField.move(e))return
    if(e.pointerType==='mouse'&&!paused&&!contacts.size){
      showDesktop()
      mouseAim=[e.clientX,e.clientY]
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
  function steerDirection(){
    const d=cursor()
    return d?.distance>.45?{x:d.x,y:d.y}:{x:0,y:0}
  }
  $('#overlay').onpointerleave=()=>{mouseAim=null;g.input.hover=null}
  function cursor(){
    if(!mouseAim)return null
    const {x,y}=view.aim(...mouseAim)
    return x||y?{...unit(x,y),distance:Math.hypot(x,y)}:null
  }
  const upgrades=[...root.querySelectorAll('.upgrade')]
  upgrades.forEach((b,i)=>{
    b.onclick=e=>{if(beforeCommand(e))g.upgrade(p,i)}
    b.onpointerup=secondaryTap
  })
  const commonButton=$("#common")
  commonButton.classList.toggle('smite',common==='smite')
  const casts=[...skills,commonButton]
  function refreshCancel(){
    const state=castGuard.state()
    if(state===cancelState)return
    cancelState=state
    g.input.cancel=state==='active'
    for(const el of [wheel,cancel]){
      el.classList.toggle('active',g.input.cancel)
      el.classList.toggle('waiting',state==='waiting')
    }
    const label=wheel.querySelector('b'),text=state==='waiting'?'Hold to cancel':'Cancel'
    if(label.textContent!==text)label.textContent=text
  }
  casts.forEach((b,i)=>{
    if(i===3&&common==='teleport'){
      b.onclick=toggleTeleport
      return
    }
    let start,radius,edge
    b.onpointerdown=e=>{
      if(e.button!==0||!beforeAction(e))return
      if(aimOwner==='click'){
        const same=i===previewSlot
        stopAim()
        if(same)return
      }
      if(aimOwner!=null)return
      precision.yieldToSkill(attackPointers)
      b.setPointerCapture(e.pointerId)
      castTouch=e.pointerType!=='mouse'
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
      edge=castTouch&&settings.edgeCancel
      castDragged=false
      radius=wheelRadius(settings,pick.id,b.clientWidth,castTouch)
      startPreview(i)
      if(castTouch&&settings.holdSkillInfo&&!chargedSkill(pick.id,i)&&!g.canRecast(p,i))tip.hold(i)
    }
    b.onpointermove=e=>{
      if(e.pointerId!==aimOwner||tip.reading)return
      const x=e.clientX-start.x,y=e.clientY-start.y
      const d=Math.hypot(x,y)
      if(!castDragged){
        if(!movedFromPress(e,start))return
        tip.hide()
        castDragged=true
        cancel.hidden=!!edge
        if(castTouch){
          wheel.style.left=start.x+'px'
          wheel.style.top=start.y+'px'
          wheel.style.width=radius*2+'px'
          wheel.classList.toggle('edge',!!edge)
          wheel.hidden=false
        }
      }
      const [cx,cy]=offset(e,cancel)
      dragTarget=portraitCast(i)&&g.input.shape!==burst?portraits.at(e.clientX,e.clientY):null
      const drag=wheelDrag(x,y,radius,edge,Math.hypot(cx,cy),cancel.clientWidth)
      castGuard.move(!dragTarget&&drag.cancel)
      refreshCancel()
      if(castTouch){
        wheel.firstChild.style.transform='translate('+drag.x+'px,'+drag.y+'px)'
        wheel.classList.toggle('locked',!!dragTarget)
      }
      gesture=d<3?null:{...groundDirection(x,y),fraction:drag.fraction}
    }
    b.onlostpointercapture=e=>{if(e.pointerId===aimOwner)stopAim()}
  })
  // WebKit can deliver pointerup to the field when the first touch moves
  // the desktop skill dock. Match the initiating finger before hit testing
  // the newly exposed controls, even if the button has pointer capture.
  root.addEventListener('pointerup',e=>{
    if(e.pointerId!==aimOwner||paused||!beforeAction(e))return
    const i=previewSlot
    if(!casts[i].contains(e.target))e.stopPropagation()
    if(castGuard&&castDragged)refreshCancel()
    if(g.input.cancel||tip.reading){stopAim();return}
    if(i<3&&!p.ranks[i])g.upgrade(p,i)
    else if(!castTouch&&!castDragged&&casting(i)==='click')desktopAim(i,'click')
    else releaseSkill(i,gesture)
  },{capture:true,signal})
  $('#portraits').onpointermove=e=>{
    if(typeof aimOwner==='string'&&portraitCast(previewSlot)&&g.input.shape!==burst)dragTarget=portraits.at(e.clientX,e.clientY)
  }
  $('#portraits').onpointerleave=()=>{if(typeof aimOwner==='string')dragTarget=null}
  const hotkeys='qerg'
  const basic=$('#attack')
  const attackButtons={basic,minion:$('#lastHit'),tower:$('#attackTower')}
  const updateCombo=training&&comboHud($('#comboHud'),g,{A:basic,1:skills[0],2:skills[1],3:skills[2],4:shadow},()=>{
    training.click()
    dialog.querySelector('#comboToggle').click()
  })
  function setAttackMode(mode){
    const previous=g.input.attackMode
    if(previous===mode)return
    const button=key=>key==='hero'?basic:attackButtons[key]
    button(previous)?.classList.remove('held')
    button(mode)?.classList.add('held')
    basic.dataset.key=mode==='hero'?'Heroes':'Space'
    basic.setAttribute('aria-label',mode==='hero'?'Attack heroes only':'Attack')
    g.input.attackMode=mode
    g.input.attack=!!mode
  }
  const auxiliary=[$('#lastHit'),$('#attackTower')]
  const controls=[
    ...skills.map((button,i)=>[button,'skill',i]),
    ...Object.values(attackButtons).map(button=>[button,'attack']),
    [commonButton,'common'],[moon,'item'],[recall],[recovery],[roam],[shadow]
  ]
  function blocked(action,i){
    if(i===2&&pick.id===142&&g.canRecast(p,i))return ''
    return controlLock(p,g.time,action)
  }
  function describeControl(button){
    const rank=button.classList.contains('rankedSkill')?button.lastElementChild.textContent:''
    const description=[button.hasAttribute('data-queued')?'Queued':button.dataset.blocked,rank,button.dataset.damage].filter(Boolean).join(' · ')
    if(description)button.setAttribute('aria-description',description)
    else button.removeAttribute('aria-description')
  }
  function updateLocks(){
    for(const [button,action,i] of controls){
      if(!button)continue
      const reason=p.hp?blocked(action,i):''
      const queued=action==='skill'&&g.input.bufferedSkill?.i===i
      if((button.dataset.blocked||'')===reason&&button.hasAttribute('data-queued')===queued)continue
      if(button.hasAttribute('data-queued')!==queued)nextHud=0
      button.toggleAttribute('data-queued',queued)
      if(reason)button.dataset.blocked=reason
      else delete button.dataset.blocked
      describeControl(button)
    }
  }
  function heldLock(i){
    const action=i===3?'common':'skill'
    return blocked(action,i)&&castLockHint(p,g.time,action)
  }
  function castHint(i){
    const ready=i===3?p.commonReady:p.cd[i]
    const reason=heldLock(i)||
      (g.canRecast(p,i)?null:ready>g.time?'Cooling down':i<3&&p.mana<pick.cost[i]?'Not enough mana':g.input.castError)||
      (i===3&&common==='flash'&&!flashLanding(p,g.input.preview)?'No room to Flash':'')
    const name=g.input.shape===burst?'Burst':i===3?(common==='smite'&&p.jungle?'Smite Aura':spell.name):pick.skills[i][0]
    const confirm=aimOwner==='click'?'Left-click':'Release'
    const warning=g.input.collision?'Short landing · ':''
    const where=onMap(i)?(mapMouse?'Minimap':'Aim on field or map'):name
    const text=where+' · '+(reason||warning+confirm+' to cast · Right-click to cancel')
    if(hint.textContent!==text)hint.textContent=text
  }
  const touchNodes=controlNodes(root)
  function syncTouch(){
    applyTouchLayout(touchNodes,layoutFor(settings.touchLayouts,orientation(),pick.id))
    calls.fit()
    reports?.fit()
  }
  syncTouch()
  const tip=skillTip(g,$('#dock'),casts,upgrades,shadow,basic)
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
    if(settings.advanced)basic.before(...auxiliary)
    else for(const b of auxiliary)b.remove()
    cycleHint.hidden=!settings.portraits||!openingHint.hidden
    if(!settings.portraits&&!g.input.lock?.precise)g.lockHero(null)
    portraits.update(false,null)
  }
  const labels=new Map([[basic,'Space'],[$('#shop'),'B'],[$('#score'),'Tab']])
  for(const [button,key] of labels)if(button)button.dataset.key=key
  syncButtons()
  basic.setAttribute('aria-keyshortcuts','Space Shift+Space F4')
  let shownForm=0
  const spearIcons=pick.id===538?spearForms.map((form,i)=>{
    if(!form)return null
    const image=new Image()
    image.src='assets/skills/538-attack'+i+'.png'
    return image
  }):null
  upgrades.forEach((button,i)=>{
    button.setAttribute('aria-keyshortcuts',i+1)
    button.dataset.key=i+1
  })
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
      if(dialog.open&&!e.repeat&&!document.querySelector('.shopPresets[open]')){
        if(liveMenu&&dialog.querySelector('.equipment')&&actionKey(e,settings)==='b'){e.preventDefault();resume();return}
        const selector={t:'.battleShop:not(.showTree) #shopLayout',p:'#shopPresets',
          y:'.battleShop .gearMsg',k:'.battleShop #keyGear'}[e.key.toLowerCase()]
        const command=selector&&dialog.querySelector(selector)
        if(command?.getClientRects().length){e.preventDefault();command.click()}
      }
      if(g.practice&&dialog.open&&!e.repeat){
        const key=e.key.toLowerCase()
        if(key==='k')dialog.querySelector('#comboToggle')?.click()
        if(key==='h'||key==='j'){
          const command=key==='h'?'#changeHero':'[data-jungle]'
          dialog.querySelector('.practiceCommands:not([hidden]) '+command)?.click()
        }
      }
      return
    }
    const k=actionKey(e,settings)
    if(e.shiftKey&&!reports?.open&&!recapOpen()&&!calls.open&&picker.hidden&&aimOwner==null&&vote.key(k,e.repeat)){
      e.preventDefault()
      return
    }
    if(reports?.key(k,e.repeat)){e.preventDefault();return}
    if(!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null&&!contacts.size&&p.hp&&tip.key(k,e.repeat)){
      if(k==='f4'){showDesktop();statuses.close()}
      e.preventDefault()
      return
    }
    if(!recapOpen()&&picker.hidden&&!calls.open&&aimOwner==null&&statuses.key(k,e.repeat)){
      e.preventDefault()
      return
    }
    if(k==='backspace'&&endingAt===null&&g.input.order?.goal){
      // A held key must not empty the route or interrupt the current leg.
      e.preventDefault()
      if(!e.repeat&&beforeAction(e))g.input.order?.queue?.pop()
      return
    }
    if(k==='end'&&!recapOpen()&&picker.hidden&&aimOwner==null&&view.mapOrders.available()){
      e.preventDefault()
      if(!e.repeat&&beforeAction(e)&&view.mapOrders.follow()){calls.close();showDesktop()}
      return
    }
    if(e.shiftKey&&k==='i'&&!calls.open){
      e.preventDefault()
      if(!e.repeat&&!recapOpen()&&picker.hidden&&aimOwner==null)$('#announcement .teamAlert')?.click()
      return
    }
    if(!recapOpen()&&!e.repeat&&calls.key(k,e.shiftKey)){e.preventDefault();return}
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
    if(k==='tab'||e.code==='Space'||k==='escape')e.preventDefault()
    if(e.repeat)return
    if(g.practice&&k==='7'){$('#training').click();return}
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
    if(k==='escape'&&g.input.spectator){allies.stop();return}
    if(k==='p'&&!portal.hidden){portal.click();return}
    if(k==='escape'&&!picker.hidden){picker.hidden=true;return}
    if(k==='g'&&common==='teleport'){showDesktop();toggleTeleport();return}
    if(k==='escape'&&p.teleport){cancelTeleport(p);return}
    if(k==='escape'&&g.portal.channel?.u===p){cancelPortal(g,p);return}
    if(k==='escape'&&g.input.bufferedSkill){g.input.bufferedSkill=null;return}
    if(k==='escape'){if(aimOwner!=null)stopAim();else options();return}
    const moving=moveKeys.includes(k)
    if(moving){endSteering();layout(true)}
    held.add(k)
    if(moving&&joystick==null&&p.hp)movement.record(inputTime(e),keyDirection())
    if(k===' '){
      showDesktop()
      // Keep the chosen filter until Space is released, even when Shift
      // comes up first or the press ends between simulation ticks.
      if(e.shiftKey)held.add('heroAttack')
      attacks.record(inputTime(e),heldAttack(),e.shiftKey?'hero':'basic')
    }
    if(settings.advanced&&(k==='z'||k==='c'))attacks.record(inputTime(e),heldAttack(),k==='z'?'minion':'tower')
    if(k===' '||settings.advanced&&(k==='z'||k==='c'))g.input.bufferedSkill=null
    if(['1','2','3'].includes(k)&&beforeCommand(e))g.upgrade(p,Number(k)-1)
    if(!summonPanel.hidden&&['4','5','6'].includes(k))laneButtons[Number(k)-4].click()
    if(k==='l'&&settings.portraits)portraits.cycle()
    if(k==='x'&&beforeCommand(e)){
      endSteering()
      for(const key of [' ','heroAttack','z','c'])held.delete(key)
      attackPointers.clear();attacks.clear()
      precision.clear();g.stopAttacks();stopAim()
    }
    if(k==='b')shop()
    if(k==='v')buyOffer(e.shiftKey?1:0,e)
    utilities.get(k)?.(e)
    if(k==='tab')live.press(e.shiftKey)
    if(k==='shift')live.shift(true)
    const i=hotkeys.indexOf(k)
    if(i<0||!p.hp||!beforeAction(e))return
    showDesktop()
    if(aimOwner==='click'){
      const same=i===previewSlot
      stopAim()
      if(same&&!e.shiftKey)return
    }
    if(aimOwner!=null)return
    if(i<3&&!p.ranks[i]){g.upgrade(p,i);return}
    precision.yieldToSkill(attackPointers)
    const aim=aimCursor(i)
    const portrait=portraitCast(i)&&desktop()&&!(pick.id===110&&i===2&&p.volley)?portraits.hovered():null
    // Ying needs the full key hold to determine her dash range.
    if(casting(i)==='press'&&!e.shiftKey){
      releaseSkill(i,aim,portrait)
      return
    }
    dragTarget=portrait
    startPreview(i)
    g.input.preview=i===3&&common==='flash'?g.flashAim(p,aim):aim||p.face
    desktopAim(i,casting(i)==='click'&&desktop()&&!e.shiftKey?'click':k)
  },{signal})
  window.addEventListener('keyup',e=>{
    const k=actionKey(e,settings)
    if(k==='tab')live.release()
    if(k==='shift')live.shift(false)
    allies.release(k)
    const released=held.delete(k)
    if(released&&moveKeys.includes(k)&&joystick==null&&p.hp)
      movement.record(inputTime(e),keyDirection(),true)
    if(k===' ')held.delete('heroAttack')
    if(released&&(k===' '||k==='z'||k==='c'))attacks.record(inputTime(e),heldAttack())
    if(paused||aimOwner!==k||!beforeAction(e))return
    const i=hotkeys.indexOf(k),aim=aimCursor(i)
    releaseSkill(i,aim)
    stopAim()
  },{signal})
  const vitals=$('#vitals')
  const info=vitals.querySelector('strong')
  const hp=vitals.querySelector('.health'),resource=vitals.querySelector('.resource')
  const healthStrips=hp.querySelectorAll('i')
  resource.hidden=!p.maxMana&&![105,537].includes(pick.id)
  function updateVitals(){
    info.textContent=pick.name+' · Lv. '+p.level
    const {general,veil,total,preview}=healthSegments(p,g.time)
    const parts=[p.hp,general,veil,preview]
    healthStrips.forEach((strip,i)=>{strip.style.width=100*parts[i]/total+'%'})
    hp.firstChild.textContent=Math.ceil(p.hp)+' / '+p.max
    resource.style.setProperty('--fill',(p.maxMana?100*p.mana/p.maxMana:pick.id===537?(p.resolve||0)*100/6:p.spirit)+'%')
    resource.firstChild.textContent=p.maxMana?Math.floor(p.mana)+' / '+p.maxMana:pick.id===537?'Resolve '+(p.resolve||0)+' / 6':'Spirit '+Math.floor(p.spirit)
  }
  window.addEventListener('resize',()=>{clear();syncTouch();view.resize()},{signal})
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  const moveKeys=['w','a','s','d']
  const keyDirection=()=>unit(axis('d','a'),axis('s','w'))
  function cooldownRing(button,left,duration){
    if(left>0&&duration>0){
      button.style.setProperty('--progress',Math.max(0,100*(1-left/duration)).toFixed(2)+'%')
      button.classList.add('recharging')
    }else if(button.classList.contains('recharging')){
      button.classList.remove('recharging')
      button.style.removeProperty('--progress')
    }
  }
  function updateRank(i,rank,limit){
    drawUpgrade(i,rank,g.time)
    const button=ranked[i],ring=button.lastElementChild
    if(ring.dataset.rank===String(rank))return
    ring.dataset.rank=rank
    ring.style.setProperty('--learned',rank/limit*360+'deg')
    ring.textContent='Rank '+rank+' of '+limit
    describeControl(button)
  }
  // Keep the pointer and mask on the same simulation frame. A recast can
  // temporarily hide the cooldown without changing its original duration.
  const sweeps=ranked.map(()=>null)
  function updateSweeps(){
    for(let i=0;i<ranked.length;i++){
      const left=(i===3?p.shadowReady:p.cd[i])-g.time
      const duration=i===3?p.shadowDuration:p.cdDuration[i]
      const turn=left>0&&duration>0&&(i===3||!g.canRecast(p,i))?Math.max(0,1-left/duration):null
      if(turn===sweeps[i])continue
      const b=ranked[i]
      if(turn===null||sweeps[i]===null){
        b.classList.toggle('recharging',turn!==null)
        nextHud=0
      }
      if(turn===null)b.style.removeProperty('--sweep')
      else b.style.setProperty('--sweep',turn.toFixed(5)+'turn')
      sweeps[i]=turn
    }
  }
  const vote=bindVote($('#vote'),g,reducedMotion,signal)
  let lastSecond=-1,nextHud=0,endingAt=null,banner,lastRecast=0,lastChargeTick=null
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
  function finish(now){
    recordMatch(g)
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
  function simulate(steps,through,mode){
    setAttackMode(mode)
    g.input.aiming=aimOwner!=null
    const batchStart=steps>=normalBatch?performance.now():0
    for(let i=0;i<steps;i++){
      if(i===steps-1)view.captureStep()
      const move=g.input.move
      const deadline=clock.tickEnd(through,steps-i-1)
      attacks.sample(deadline,mode,g.input)
      g.input.move=movement.sample(deadline,move)
      g.tick(1/tickRate)
      g.input.move=move
      if(!p.hp){movement.clear();attacks.clear()}
      captureFrame(g)
    }
    // The HUD and hover use the live physical hold between simulation batches.
    g.input.attackMode=mode
    g.input.attack=!!mode
    if(steps>=normalBatch)clock.measured(steps,performance.now()-batchStart)
  }

  // Resolve queued movement, attacks and income before spending resources.
  // Gear and skill points are available even while waiting to respawn.
  function beforeCommand(e){
    if(paused||g.winner!==null)return false
    const prior=simulationTime(),at=inputTime(e)
    const steps=clock.beforeCommand((at-prior)/1000)
    simulatedThrough=Math.max(prior,at)
    if(steps){
      const life=p.life
      if(joystick==null)g.input.move=keyDirection()
      if(steering?.active)g.input.move=steerDirection()
      simulate(steps,simulatedThrough,heldAttack(precision.update()))
      if(!p.hp||p.life!==life||g.winner!==null)stopAim()
    }
    return g.winner===null
  }
  function beforeAction(e){
    const life=p.life
    return !!p.hp&&beforeCommand(e)&&p.life===life&&!!p.hp
  }
  function frame(now){
    raf=requestAnimationFrame(frame)
    if(endingAt!==null){
      const age=(now-endingAt)/1000
      if(age>=bannerStart)playResult()
      if(age>=2.65)results(true)
      else{view.render(age);banner.draw(age)}
      return
    }
    if(paused)return
    const seconds=Math.max(0,(now-last)/1000)
    const prior=simulationTime()
    last=Math.max(last,now)
    const {steps,remainder:acc}=clock.advance((now-prior)/1000)
    const elapsed=Math.min(.16,seconds)
    if(joystick==null)g.input.move=keyDirection()
    if(steering&&(!p.hp||g.input.move.x||g.input.move.y))endSteering()
    if(steering?.active)g.input.move=steerDirection()
    g.input.beamAim=p.beam>g.time&&desktop()?cursor():null
    g.input.hover=desktop()&&mouseAim?view.pickEnemy(...mouseAim):null
    const scanning=desktop()&&held.has('control')&&mouseAim&&aimOwner==null&&
      !steering&&!g.input.camera&&!calls.open&&picker.hidden&&!contacts.size
    const picking=desktop()&&mouseAim&&p.hp&&!g.input.hover&&aimOwner==null&&!scanning
    g.input.dewHover=picking?view.pickDew(...mouseAim):null
    g.input.spiritHover=picking&&!g.input.dewHover?view.pickSpirit(...mouseAim):null
    const mode=heldAttack(precision.update())
    simulate(steps,simulationTime(),mode)
    if(training)updatePracticeDps(training.lastElementChild,g)
    if(p.recall>g.time&&!p.nimbus&&!recallAudio){
      recallAudio=new AbortController()
      sound('recall',.35,recallAudio.signal,Math.max(0,recallDuration-(p.recall-g.time)))
    }else if((!p.recall||p.nimbus)&&recallAudio)stopRecall()
    if(joystick!=null&&!p.hp)resetStick()
    if(aimOwner!=null&&(!p.hp||g.input.shape===burst&&!p.volley))stopAim()
    if(cancelState==='waiting')refreshCancel()
    if(pick.id===538&&aimOwner!=null){
      if(p.chargingAt!=null)g.input.shape={kind:'line',reach:cloudReach(p,g.time)+1,width:2}
      else if(previewSlot===2)
        g.input.shape=p.star?.returnAt>g.time?{kind:'self',reach:5}:shape(pick,2)
    }
    const keyboard=typeof aimOwner==='string'
    if(!p.hp&&g.input.freeCamera)setFreeCamera(false)
    allies.sync()
    if(g.input.freeCamera&&picker.hidden&&!calls.open&&aimOwner==null){
      const pointer=g.input.attack||p.beam>g.time?null:mouseAim
      scrollCamera(g.input,held,pointer,view,overlay.clientWidth,overlay.clientHeight,elapsed,settings.panSpeed)
    }
    view.positionCamera(elapsed,keyboard?mouseAim:null,settings.followSkills&&!dragTarget&&(keyboard?!!mouseAim:!!gesture),acc)
    updateLocks()
    if(aimOwner!=null&&!tip.reading){
      const raw=keyboard?aimCursor(previewSlot):gesture
      g.input.autoAim=!raw&&!dragTarget
      if(previewSlot===3&&common==='smite'&&dragTarget){
        g.input.preview={...p.face,smiteUnit:dragTarget}
        g.input.castError=!g.portraitVisible(dragTarget)?'Target unavailable':
          Math.hypot(p.x-dragTarget.x,p.y-dragTarget.y)>spell.radius?'Out of range':null
      }else if(previewSlot===3||g.input.shape===burst){
        g.input.castError=null
        g.input.preview=previewSlot===3&&common==='flash'?g.flashAim(p,raw):raw||p.face
      }
      else{
        const result=g.resolveCast(p,previewSlot,raw,dragTarget)
        g.input.castTarget=result.target
        g.input.dashPath=!result.error&&dashGuide(g,p,previewSlot,result.v,!!result.aim)
        g.input.castError=result.error
        g.input.preview=result.error?p.face:!result.aim&&(g.input.shape.kind==='area'||pick.id===142&&previewSlot===0)
          ?{...result.v,distance:result.range}:result.aim||result.v
      }
      g.input.collision=settings.collisionWarning&&!g.input.cancel&&!g.input.castError
        ?collisionPoint(p,previewSlot,g.input):null
      if(keyboard)castHint(previewSlot)
    }
    portraits.update(aimOwner!=null,dragTarget)
    // Render the map at the picker resolution only while it is expanded.
    const mapSize=calls.open||!picker.hidden?480:240
    if(mini.width!==mapSize){
      mini.width=mini.height=mapSize
      mini.getContext('2d').scale(mapSize/240,mapSize/240)
    }
    if(g.winner!==null)return finish(now)
    if(scanning&&!mode&&p.hp&&!(p.moonUntil>g.time)&&!recapOpen()){
      const scan=g.attackMoveScan()
      g.input.movePreview=scan
      const name=scan.target?.hero?.name
      const text='Right-click to attack-move · '+(name||(scan.target?'Target in range':'No target in range'))
      if(hint.textContent!==text)hint.textContent=text
    }else if(g.input.movePreview){
      g.input.movePreview=null
      if(aimOwner==null)hint.textContent=''
    }
    view.render()
    updateWarning(acc)
    if(recapOpen()){
      if(p.hp)resume()
      else dialog.querySelector('.liveRecap header span').textContent=countdown()
    }
    // Keep the short Spin window and its transition to Sweep in sync with input.
    const fraction=recastFraction(p,g.time)
    if(fraction||lastRecast){
      if(fraction)skills[2].style.setProperty('--recast',(100*fraction).toFixed(2)+'%')
      else skills[2].style.removeProperty('--recast')
      if(!fraction||fraction>lastRecast)nextHud=0
      lastRecast=fraction
    }
    updateSweeps()
    updateFlashes()
    // Copy the freshly projected minimap before throttling DOM text updates.
    calls.syncMap()
    drawPortalMap()
    // The normal HUD interval spans three combat ticks. Refresh the
    // effect strip on each charge tick and once more on release or cancel.
    const chargeTick=p.oak||p.chargingAt!=null?g.time:null
    if(now>=nextHud||chargeTick!==lastChargeTick){
      lastChargeTick=chargeTick
      statuses.update({
        movement:desktop()?bindings.move:'Steer',
        castLock:aimOwner!=null&&!desktop()&&!g.input.cancel&&heldLock(previewSlot)
      })
    }
    // A last-hit window can be shorter than the text HUD interval.
    if(settings.advanced){
      const target=settings.lastHitHints&&p.hp?g.auxiliaryTarget('minion'):null
      attackButtons.minion.classList.toggle('empowered',!!target&&lastHitHint(g,target))
    }
    const second=matchSecond(g.time)
    if(now<nextHud&&lastSecond===second)return
    lastSecond=second
    nextHud=now+100
    vote.update()
    allies.update()
    const opening=view.mapOrders.available()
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
    if(desktop())updateVitals()
    updateScore()
    live.update()
    refreshShop()
    liveMenu?.()
    updatePortal()
    summonPanel.hidden=!(p.hp&&p.summonUntil>g.time)
    if(!summonPanel.hidden)summonPanel.querySelector('b').textContent=secondsLeft(p.summonUntil,g.time)+'s'
    const suggested=g.suggestedSkill(p)
    skills.forEach((b,i)=>{
      if(pick.id===537&&i<2){
        const img=skillImages[i]
        const src=`assets/skills/537-${i}${p.legacyUntil>g.time?'-legacy':''}.png`
        if(img.getAttribute('src')!==src)img.src=src
      }
      const extra=g.canRecast(p,i)
      if(pick.id===538&&i===2){
        const mode=extra?(p.star.returnAt>g.time?'circle':'sweep'):''
        const img=skillImages[i]
        const src='assets/skills/538-2'+(mode?'-'+mode:'')+'.png'
        if(img.getAttribute('src')!==src)img.src=src
        b.setAttribute('aria-label',mode==='circle'?'Roaring Sun · Spin':mode?'Roaring Sun · Sweep':'Starburn')
      }
      const cd=extra?0:secondsLeft(p.cd[i],g.time)
      const empty=!extra&&p.mana<pick.cost[i]
      b.classList.toggle('extra',!!extra)
      b.classList.toggle('empty',empty)
      const upgrade=upgrades[i]
      upgrade.hidden=!g.canUpgrade(p,i)
      b.classList.toggle('locked',!p.ranks[i]&&upgrade.hidden)
      upgrade.classList.toggle('suggested',suggested===i)
      if(suggested===i&&g.settings.auto!==false)upgrade.dataset.seconds=secondsLeft(p.autoAt,g.time)+'s'
      else if(upgrade.hasAttribute('data-seconds'))delete upgrade.dataset.seconds
      updateRank(i,p.ranks[i],maxRank(maxLevel,i))
      const fallback=desktop()?bindings.skills[i]:['I','II','III'][i]
      b.firstChild.textContent=extra?(pick.id===538?'':pick.id===142?'Stop':i===2?'Burst':'Free'):!p.ranks[i]?(!upgrade.hidden?fallback:'Lv. '+Math.max(p.level+1,p.skillOrder.indexOf(i)+1)):cd>0?cd:empty?'MP':skillImages[i]?'':fallback
      if(g.input.bufferedSkill?.i===i)b.firstChild.textContent='Queued'
      b.classList.toggle('cool',cd>0||!p.ranks[i])
      b.classList.toggle('letter',b.firstChild.textContent===bindings.skills[i])
    })
    tip.update(now,desktop()&&aimOwner==null&&!contacts.size&&!dialog.open&&p.hp)
    if(aimOwner!=null&&tip.reading){
      g.input.cancel=true
      g.input.preview=g.input.castTarget=g.input.dashPath=g.input.collision=null
    }
    if(common==='execute')commonButton.classList.toggle('empowered',g.heroes.some(v=>executeMarker(g,v)?.lethal))
    if(common==='teleport'){
      const name=p.teleport?'Cancel Teleport':'Teleport'
      commonButton.classList.toggle('channel',!!p.teleport)
      if(commonButton.getAttribute('aria-label')!==name){
        commonButton.setAttribute('aria-label',name)
      }
    }
    cooldownRing(commonButton,p.teleport?0:p.commonReady-g.time,p.commonDuration)
    const remaining=secondsLeft(p.commonReady,g.time)
    if(common==='smite'){
      const aimed=aimOwner!=null&&previewSlot===3
      const preview=aimed&&g.input.cancel?null:smitePreview(g,p,aimed&&!g.input.autoAim?g.input.preview:null)
      const damage=Math.floor(preview?.damage??smiteDamage(p))
      commonButton.textContent=remaining>0?remaining:damage
      const name=p.jungle?'Smite Aura':'Smite'
      if(commonButton.getAttribute('aria-label')!==name)commonButton.setAttribute('aria-label',name)
      const detail=damage+' damage'+(preview?.target.hero?' · '+preview.target.hero.name:'')+(preview?.lethal?' · Lethal':'')
      if(commonButton.dataset.damage!==detail){
        commonButton.dataset.damage=detail
        describeControl(commonButton)
      }
      commonButton.classList.toggle('empowered',!!preview?.lethal)
    }else commonButton.textContent=p.teleport?'Cancel':remaining>0?remaining:spell.name
    commonButton.classList.toggle('cool',remaining>0&&!p.teleport)
    const active=p.roam?.skill
    roam.hidden=!active
    const guard=p.activeItem,skill=actives[guard]
    moon.hidden=!guard
    if(guard){
      moon.classList.toggle('paired',!!active)
      moon.setAttribute('aria-label',skill.name)
      moon.title=(desktop()?'N · ':'')+skill.name+' · '+skill.text
      moon.style.backgroundImage='url(assets/items/'+guard+'.png)'
      const left=Math.max(0,(p[skill.ready]||0)-g.time)
      cooldownRing(moon,left,75)
      moon.classList.toggle('cool',left>0)
      moon.firstChild.textContent=secondsLeft(left)||''
    }
    if(active){
      const seconds=roamCooldown(g,p)
      cooldownRing(roam,seconds,roamDuration(g,p))
      const left=secondsLeft(seconds)
      roam.title=(desktop()?'Y · ':'')+active.name+' — '+active.text
      roam.setAttribute('aria-label',active.name)
      roam.style.backgroundImage='url(assets/items/'+p.roam.id+'.png)'
      roam.classList.toggle('cool',left>0)
      roam.firstChild.textContent=left||''
      if(active.name==='Starburst')roam.dataset.charges=p.stars??2
      else delete roam.dataset.charges
    }
    if(shadow){
      updateRank(3,shadowRank(p),4)
      shadow.firstChild.textContent=secondsLeft(p.shadowReady,g.time)||''
    }
    // All three attack commands share one timer. Use the actual interval
    // after haste, slows and hero-specific adjustments to the swing.
    const basicAt=nextBasicAt(p)
    cooldownRing(basic,p.hp?basicAt-g.time:0,basicAt-p.attackAt)
    if(pick.id===166){
      const ready=p.charge>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Valiant Charge':'Attack')
    }
    if(pick.id===537){
      const ready=p.thunderHit>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Wish of the Living':'Attack')
    }
    if(pick.id===129){
      const ready=p.empowered>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Cleave':'Attack')
    }
    if(pick.id===193||pick.id===167){
      const ready=p.empowered>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',!ready?'Attack':pick.id===167?'Attack · The Great Sage':'Attack · Blade Tempest dash')
    }
    if(pick.id===114){
      const ready=p.slam>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Overcharge!':'Attack')
    }
    if(pick.id===117){
      const ready=p.hammer>g.time
      basic.classList.toggle('empowered',ready&&!p.hurricane)
      basic.setAttribute('aria-label',ready?'Attack · Storm and Stress':'Attack')
    }
    if(pick.id===105||pick.id===112){
      const ready=pick.id===105?heavyReady(p):barrageReady(p)
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',!ready?'Attack':pick.id===105?'Attack · Heavy strike':'Attack · Suppressive Fire')
    }
    if(pick.id===538){
      const count=spearCount(p,g.time)
      const form=spearForms[count]
      if(count!==shownForm){
        shownForm=count
        basic.style.backgroundImage=form?'url("'+spearIcons[count].src+'")':''
        basic.classList.toggle('empowered',!!form)
        basic.setAttribute('aria-label',form?'Attack · '+form.name:'Attack')
      }
    }
    if(pick.id===169){
      const triple=bowStacks(p,g.time)===3,volley=p.multi>g.time
      const form=Number(triple)+2*Number(volley)
      if(form!==shownForm){
        shownForm=form
        basic.classList.toggle('empowered',!!form)
        basic.setAttribute('aria-label',['Attack','Attack · Triple Shot','Attack · Arrow Volley',
          'Attack · Triple Shot and Arrow Volley'][form])
      }
    }
    if(pick.id===152){
      const count=(p.hits||0)%3,ready=count===2
      if(shownForm!==count){
        shownForm=count
        basic.classList.toggle('empowered',ready)
        basic.setAttribute('aria-label',ready?'Attack · Three icicles':'Attack')
      }
    }
    if(training)updateCombo(desktop(),bindings,spearIcons?.[shownForm])
    cooldownRing(recovery,p.recoveryReady-g.time,recoveryCooldown)
    const left=secondsLeft(p.recoveryReady,g.time)
    recovery.classList.toggle('cool',left>0)
    recovery.classList.toggle('active',p.recoverUntil>g.time)
    recovery.textContent=left>0?left:''
    recall.classList.toggle('channel',p.recall>g.time)
    const canFly=pick.id===167&&p.recall>g.time&&!p.nimbus&&Math.hypot(p.x-p.spawn.x,p.y-p.spawn.y)>=1
    const label=canFly?'Ride Nimbus Cloud':p.nimbus?'Cancel flight':p.recall?'Cancel recall':'Recall'
    recall.title=bindings.recall+' · '+label
    recall.setAttribute('aria-label',label)
    if(p.recall>g.time)recall.style.setProperty('--progress',100*recallProgress(p,g.time)+'%')
    const channel=p.nimbus?'Nimbus Cloud':canFly?(desktop()?bindings.recall+' again to fly':'Tap Recall to fly'):'Recalling'
    root.classList.toggle('respawning',!p.hp&&!p.sanctuary)
    if(!p.hp&&!p.sanctuary)$('#status').style.setProperty('--remaining',respawnProgress(p,g.time)*100+'%')
    recapButton.hidden=!!p.hp||!!p.sanctuary||!g.lastRecap
    const message=$('#scoreMessage')
    message.hidden=!(g.scoreMessage?.until>g.time)
    if(showingCheer)showingCheer=updateCheer(message,g,reducedMotion)
    const text=message.hidden?'':g.scoreMessage.text
    const badge=message.firstElementChild,messageLabel=message.lastElementChild
    if(messageLabel.textContent!==text)messageLabel.textContent=text
    const icon=!message.hidden&&(g.scoreMessage.image||g.scoreMessage.icon)
    if(icon&&badge.dataset.icon!==icon){
      badge.dataset.icon=icon
      badge.src=g.scoreMessage.image||reportIcon(icon)
    }
    if(badge.hidden===!!icon)badge.hidden=!icon
    const targeting=aimOwner!=null&&previewSlot===3&&common==='disrupt'&&!g.input.cancel
    // A level-up on the kill tick can otherwise replace the reward
    // before its first frame. Keep targeting and recall prompts first.
    const highlight=g.controlHighlight?.until>g.time?g.controlHighlight.text:''
    const rally=defensePing(g)||riverPing(g)||gankPing(g)
    const rallyText=innerWidth<500&&rally?.compact?rally.compact:rally?.label
    const notice=!p.hp?countdown():targeting?disruptHint(g,p):p.recall?channel+' · '+secondsLeft(p.recall,g.time):
      highlight||(g.until>g.time?g.message:rallyText||'')
    const guideHint=coach(desktop(),!quick.hidden,!!(p.hp&&notice)||!!threat||calls.open||!picker.hidden||aimOwner!=null||recapOpen()||!message.hidden)
    const target=guideHint?.target?$(guideHint.target):null
    if(highlighted!==target){
      highlighted?.classList.remove('lessonTarget')
      target?.classList.add('lessonTarget')
      highlighted=target
    }
    const caption=notice||guideHint?.text||''
    showCaption(caption,highlight&&caption===highlight?g.controlHighlight:null)
    status.parentElement.classList.toggle('lesson',!!guideHint?.text)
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
  if(interrupted&&!paused)options()
}
