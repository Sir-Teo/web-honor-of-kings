import {spiritDestination} from './vision-spirit.js'
import {endBanner,endingImages} from './end-banner.js'
import {shadowThreat} from './shadow-warning.js'
import {shadowRemaining} from './gao.js'
import {gankPing} from './signals.js'
import {skillTip} from './skill-tip.js'
import {guardSpeed} from './fountain.js'
import {protectionPercent,towerPenalty} from './structures.js'
import {vanguardBoosted,vanguardWait} from './arthur.js'
import {practicePanel,updatePracticeDps} from './practice-ui.js'
import {matchWakeLock} from './display.js'
import {recastFraction} from './recast.js'
import {maxRank,maxLevel} from './skill-order.js'
import {matchKeys,actionKey,castMode,chargedSkill} from './match-keys.js'
import {dashGuide,collisionPoint} from './dash.js'
import {controlLock,castLockHint} from './control.js'
import {speaker} from './voices.js'
import {windSpeed} from './boots.js'
import {precisionControl} from './precision.js'
import {voteDuration} from './surrender.js'
import {riverPing} from './river-team.js'
import {mechSpeed} from './liu-shan.js'
import {spinSpeed} from './wuyan.js'
import {cameraDrag,scrollCamera} from './camera.js'
import {sanctuaryStatus} from './sanctuary.js'
import {allyKeys,allyPortraits} from './allies.js'
import {signalPanel} from './signal-ui.js'
import {breakdown,bindRecaps} from './recap-ui.js'
import {respawnProgress,respawnSeconds} from './respawn.js'
import {arenaDefense} from './lu-bu.js'
import {frostPenalty,shieldStatus} from './zhaojun.js'
import {recordMatch} from './history.js'
import {announcement} from './announcements.js'
import {pauseMenu} from './pause.js'
import {enemyPortraits} from './portraits.js'
import {stacks as bowStacks} from './hou-yi.js'
import {beginCharge,chargeLevel,spearForms,spearCount} from './ying.js'
import {beginPortal,cancelPortal,destination,teleportTarget,cancelTeleport} from './portal.js'
import {reportIcon} from './score-signals.js'
import {wheelRadius} from './skill-wheel.js'
import {shape,burst} from './aim.js'
import {loading,scoreboard,scoreDisplay} from './match-ui.js'
import {lastHitDamage} from './strikes.js'
import {commonSkills,canUseCommon,smiteDamage,smitePreview,executeMarker,flashLanding,disruptHint} from './common.js'
import {sound,configureAudio,unlock,stopSounds,voiced,skillAudio} from './audio.js'
import {matchBuild} from './loadouts.js'
import {recommend,purchase,items,indexOf} from './equipment.js'
import {settings,save,copyGear} from './lobby.js'
import {equipment} from './shop.js'
import {barrageReady} from './luban.js'
import {useActive,actives} from './active-items.js'
import {activateRoam,roamCooldown,roamDuration} from './roaming.js'
import {laneNames,summon,onPath} from './shadow.js'
import {Match,unit,recoveryCooldown} from './game.js'
import {recallDuration,recallProgress} from './recall.js'
import {field,crystalStart} from './field.js'
import {art} from './heroes.js'
import {stickMarkup,combatMarkup,applyTouchLayout,layoutFor,controlNodes,orientation,followZone} from './touch-layout.js'

export async function start(root,dialog,pick,leave,common,pool,home,botSpells,level,botLoadouts,opponent){
  const g=new Match(pick,settings,(key,volume,pan)=>{
    if(/^\d/.test(key)&&!(key.endsWith('-attack')?voiced.has(Number(key.split('-')[0])):skillAudio(Number(key.split('-')[0]))))return
    sound(key,volume*.35,undefined,0,false,pan)
  },pool,botSpells,level,botLoadouts,opponent),p=g.player
  p.common=common
  const spell=commonSkills[common]
  const events=new AbortController(),signal=events.signal
  const $=s=>root.querySelector(s)
  root.className='battle'
  const desktop=()=>root.classList.contains('desktop')
  root.classList.toggle('desktop',matchMedia('(pointer:fine)').matches)
  root.innerHTML=`<canvas id="world"></canvas><canvas id="overlay"></canvas>
    <div id="battleControls">
    <button id="cameraMode" aria-label="Free camera" aria-pressed="false" aria-keyshortcuts="\` Home" title="Toggle free camera (backquote). Use arrows or screen edges to pan. Home follows your hero.">Follow</button>
    <canvas id="mini" aria-keyshortcuts="End" aria-label="Drag to look around. Right-click to walk. Right-click the opening badge or press End to follow the lane guide. Ctrl-right-click to attack-move. Shift-right-click to add a stop." width="240" height="240"></canvas>
    <div id="vote" hidden>
      <span role="status"><b></b><small></small></span><div>${'<i></i>'.repeat(5)}</div><progress max="${voteDuration}"></progress>
    </div>
    <div id="allies" role="group" aria-label="${opponent?'Training':'Teammates'}">${opponent?'<button id="training" aria-label="Practice controls" aria-keyshortcuts="7" aria-haspopup="dialog" title="Practice controls (7)">Practice<small></small></button>':''}</div>
    <button id="portal" hidden>Teleport</button>
    <section id="portalMap" hidden>
      <b>Select an allied tower or minion</b>
      <canvas width="480" height="480" aria-label="Teleport destination"></canvas>
      <button>Cancel</button>
    </section>
    <button id="shop" aria-label="Equipment"></button>
    <div id="purchaseArea"><button id="quick" hidden></button></div>
    <button id="score" aria-label="Scoreboard"></button><button id="pause" aria-label="Pause"></button>
    <section id="summon" hidden aria-label="Summon Shadow Vanguard">
      <div><img src="assets/map-overlord-dark.png" alt="">Vanguard <b></b></div>
      ${laneNames.map((name,i)=>`<button data-lane="${i}"><kbd>${4+i}</kbd>${name}</button>`).join('')}
    </section>
    <div id="portraits" role="group" aria-label="Enemy targets"></div>
    ${stickMarkup}
    <div id="skillWheel" aria-hidden="true" hidden><img src="assets/stick.png" alt=""><b>Cancel</b></div>
    <div id="cancelCast" hidden>Cancel</div>
    <button id="moon" hidden data-key="N" aria-keyshortcuts="N" aria-label="Moonguard"><span></span></button>
    <button id="roam" hidden data-key="Y" aria-keyshortcuts="Y"><span></span></button>
    <div id="dock"><div id="castHint"></div>
    <div id="vitals"><button id="combatStats" aria-label="Hero stats" aria-keyshortcuts="F2" title="Hero stats (F2)" data-key="F2"><img src="${art(pick)}" alt=""></button><div><strong></strong><div class="health"><span></span></div><div class="resource"><span></span></div></div></div>
    ${combatMarkup(pick,common,settings.advanced)}
    <div id="keys"><b></b> Move<br><span class="keyModes"><span><b>Right-click</b> Move / attack<br><b>X</b> Stop &nbsp; <b>Esc</b> Menu</span><span><b>Right-click</b> Cancel aim<br><b>X</b> Stop &nbsp; <b>Esc</b> Cancel</span></span><span id="openingHint" hidden><br><b>End</b> Follow guide</span><span id="cycleHint"><br><b>L</b> Cycle target</span><span id="watchKeys"><b>&#96;</b> Auto view<br><b>7 8 9 0</b> Watch ally<br><b>← →</b> Cycle allies<br><b>K</b> Death recap</span></div>
    </div><div id="announcement" role="status" aria-live="polite"></div><div id="status"><span></span><small id="scoreMessage" aria-live="polite" hidden><img hidden alt=""><b></b></small><small id="watchInfo"></small><div><button hidden id="deathRecap">Death recap</button><button hidden id="spectate" aria-keyshortcuts="&#96;">Auto view</button></div></div><div id="buffs"></div>
    </div>
    ${loading(g)}`
  let view,raf,paused=true,last=performance.now(),acc=0,mapOwner,joystick,pendingAttack,aimOwner,mouseAim
  const attackPointers=new Map(),held=new Set(),skills=[...root.querySelectorAll('.spell')]
  const awake=matchWakeLock(navigator.wakeLock)
  signal.addEventListener('abort',awake.stop,{once:true})
  const updateScore=scoreDisplay($('#score'),g)
  const announce=announcement($('#announcement'),g)
  let recallAudio
  function stopRecall(){
    recallAudio?.abort()
    recallAudio=null
  }
  function quit(next=leave){
    stopRecall()
    stopSounds()
    events.abort();cancelAnimationFrame(raf);view?.dispose();dialog.close();next()
  }
  $('.loading button').onclick=()=>quit()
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
  let interrupted=document.hidden,ready=false,started=false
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
      $('.loading p').textContent='Loading battlefield · '+percent+'%'
    },(u,percent)=>{
      if(signal.aborted)return
      const card=$(`.lineup [data-team="${u.team}"][data-hero="${u.hero.id}"]`)
      const bar=card.querySelector('.heroProgress')
      bar.style.transform='scaleX('+percent/100+')'
      bar.setAttribute('aria-valuenow',percent)
      if(percent<100)return
      card.setAttribute('aria-busy','false')
      return card.querySelector('.avatar')
    })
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
    retry.onclick=again
    $('.loading footer').append(retry)
    retry.focus()
    return
  }
  if(signal.aborted){view.dispose();return}
  $('.loading').remove();paused=false;last=performance.now()
  g.onVoice=speaker(pick.id,settings)
  function startPlaying(){
    if(settings.keepAwake&&!document.hidden)awake.start()
    if(!started){
      started=true
      g.onVoice('start')
    }
  }
  const wheel=$('#skillWheel'),cancel=$('#cancelCast'),hint=$('#castHint')
  const overlay=$('#overlay')
  const precision=precisionControl(g,view,$('#attack'),wheel)
  const panField=cameraDrag(overlay,g,view)
  let steering=null
  function endSteering(keepCapture=false){
    if(!steering)return
    const {id,active}=steering
    steering=null
    if(active)g.input.move={x:0,y:0}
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
  const portraits=enemyPortraits($('#portraits'),g,target=>{
    if(aimOwner!=='click')return false
    if(portraitCast(previewSlot)&&g.input.shape!==burst&&g.portraitVisible(target)){
      releaseSkill(previewSlot,null,target)
      stopAim()
    }
    return true
  })
  let previewSlot,dragTarget=null,gesture=null
  function releaseSkill(i,aim,target=dragTarget){
    g.input.bufferedAttack=null
    if(i===3)g.useCommon(p,target&&common==='smite'?{smiteUnit:target}:aim)
    else g.cast(p,i,aim,target)
  }
  const casting=i=>castMode(settings,pick.id,i)
  function desktopAim(i,owner){
    aimOwner=owner
    casts[i].classList.add('aiming')
    castHint(i)
  }
  function startPreview(i){
    tip.hide()
    g.input.bufferedAttack=null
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
    wheel.hidden=true
    cancel.hidden=true;cancel.classList.remove('active')
  }
  function clear(keepRoute=false){
    endSteering()
    precision.clear()
    stopAim()
    panField.release()
    stopRecall()
    calls.close()
    allies.release()
    $('#portalMap').hidden=true
    if(!keepRoute||!g.input.order?.goal)g.input.order=null
    g.input.hover=g.input.dewHover=g.input.spiritHover=g.input.movePreview=null
    held.clear();attackPointers.clear();g.input.camera=mapOwner=pendingAttack=mouseAim=null
    g.input.bufferedAttack=null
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
    // Populate the newly visible panel before the next 100 ms HUD tick.
    if(useMouse)updateVitals()
    nextHud=0
  }
  // A trackpad can move while a finger is holding a skill, stick or map.
  // Passive handoff must not cancel a gesture or clear a movement order.
  const contacts=new Set()
  for(const type of ['pointerup','pointercancel'])
    window.addEventListener(type,e=>contacts.delete(e.pointerId),{signal,capture:true})
  window.addEventListener('blur',()=>contacts.clear(),{signal})
  function showDesktop(){
    if(!desktop()&&!contacts.size)setLayout(true)
  }
  function cancelWithRightClick(e){
    if(e.button!==2||aimOwner==null)return false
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
    const returning=e.pointerType==='touch'&&desktop()
    if(e.pointerType!=='mouse')contacts.add(e.pointerId)
    // Touch browsers hit-test the compatibility click again after pointerup.
    // Keep click controls in place through that hit-test. Drag controls need
    // the new layout immediately to measure their touch radius.
    const button=e.target.closest('button')
    if(returning&&button?.onclick&&!button.onpointerdown)return
    layout(e.pointerType==='mouse')
    // The browser hit-tested before the joystick became visible. Capture
    // this first drag on the stick so it moves the hero instead of the camera.
    if(returning&&e.target===overlay&&document.elementFromPoint(e.clientX,e.clientY)===stick){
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
  function resume(){
    if(graphicsLost||document.hidden)return options()
    if(g.winner!==null)return
    dialog.close();last=performance.now();paused=false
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
    paused=true
    awake.stop()
    clear()
    stopSounds()
  }
  function showScores(){
    pauseMatch()
    scoreboard(dialog,g,{copyGear,resume,again,heroes:()=>quit(),home:()=>quit(home)})
  }
  function again(){
    quit(()=>start(root,dialog,pick,leave,common,pool,home,botSpells,g.difficulty,botLoadouts,opponent))
  }
  const training=$('#training')
  if(training)training.onclick=()=>{
    pauseMatch()
    practicePanel(dialog,g,{again,mini,leave:()=>quit(),resume:jumped=>{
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
    button.onpointerup=e=>{
      if(e.pointerType==='touch'&&!e.isPrimary&&button.contains(document.elementFromPoint(e.clientX,e.clientY)))button.click()
    }
  })
  const quick=$('#quick')
  let suggestion,orderTarget
  function refreshShop(){
    $('#shop').innerHTML='Shop<br>'+Math.floor(p.gold)
    const offer=recommend(p,matchBuild(p,settings))
    const order=p.autoOrder
    if(order&&order.i===offer?.i&&order.cost===offer.cost){
      const remaining=Math.max(1,Math.ceil(order.at-g.time))+'s'
      if(quick.dataset.seconds!==remaining)quick.dataset.seconds=remaining
    }else if(quick.hasAttribute('data-seconds'))delete quick.dataset.seconds
    if(offer?.i===suggestion?.i&&offer?.cost===suggestion?.cost&&p.preorder===orderTarget)return
    suggestion=offer
    orderTarget=p.preorder
    quick.classList.toggle('ordered',!!orderTarget)
    quick.hidden=!offer
    if(!offer)return
    const item=items[offer.i]
    quick.title=p.preorder?'Preordered · '+items[indexOf(p.preorder)].name+' · '+item.note:item.note
    quick.setAttribute('aria-label',`Buy ${item.name} for ${offer.cost} gold`)
    quick.innerHTML=`<img src="${item.icon}" alt=""><span><span>${item.name}</span><b>${offer.cost} gold</b></span>`
  }
  // A second finger tapping while the joystick is held won't emit a click.
  quick.onpointerup=e=>{
    if(e.pointerType==='touch'&&!e.isPrimary&&quick.contains(document.elementFromPoint(e.clientX,e.clientY)))quick.click()
  }
  quick.onclick=()=>{
    if(!paused&&suggestion&&purchase(p,suggestion.i))refreshShop()
  }
  function shop(){
    pauseMatch()
    equipment(dialog,settings,{player:p,time:g.time,onSave:save,onClose:()=>{refreshShop();resume()}})
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();resume()},{signal})
  $('#score').onclick=showScores
  $('#pause').onclick=()=>options();$('#shop').onclick=shop
  $('#combatStats').onclick=()=>options('Stats')
  const moon=$('#moon')
  moon.onpointerup=e=>{
    if(e.pointerType==='touch'&&!e.isPrimary&&moon.contains(document.elementFromPoint(e.clientX,e.clientY)))moon.click()
  }
  moon.onclick=()=>{if(useActive(g,p))stopAim()}
  const roam=$('#roam')
  roam.onpointerup=e=>{
    if(e.pointerType==='touch'&&!e.isPrimary&&roam.contains(document.elementFromPoint(e.clientX,e.clientY)))roam.click()
  }
  roam.onclick=()=>activateRoam(g,p)
  const shadow=$('#shadow')
  if(shadow)shadow.onclick=()=>g.shadow(p)
  $('#recall').onclick=()=>g.toggleRecall(p)
  const recovery=$('#recovery')
  recovery.onclick=()=>g.recover(p)
  const mini=$('#mini'),openingHint=$('#openingHint'),cycleHint=$('#cycleHint')
  const calls=signalPanel(root,g,view,()=>clear(true),signal)
  const portal=$('#portal'),picker=$('#portalMap'),map=picker.querySelector('canvas')
  const pen=map.getContext('2d')
  let spellMap=false
  function toggleMap(spell){
    if(!picker.hidden&&spellMap===spell){picker.hidden=true;return}
    if(aimOwner!=null)stopAim()
    spellMap=spell
    picker.querySelector('b').textContent=spell?'Choose an allied tower, ruin, crystal or minion':'Select an allied tower or minion'
    picker.hidden=false
    updatePortal()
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
  function pan(e){
    if(mapOwner!==e.pointerId)return
    g.input.camera=mapPoint(e)
    if(g.input.freeCamera)g.input.freeCamera=g.input.camera
  }
  mini.onpointerdown=e=>{
    if(mapOwner!=null||paused)return
    if(e.pointerType==='mouse'&&e.button===2){
      view.mapOrders.walk(mapPoint(e),e)
      return
    }
    allies.release()
    panField.release()
    mapOwner=e.pointerId;mini.setPointerCapture(mapOwner);pan(e)
  }
  mini.onpointermove=e=>{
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
    stick.classList.toggle('steering',d>=5)
    g.input.move=d<5?{x:0,y:0}:v
    const r=Math.min(d,travel)
    if(origin!==stickHome){
      // Carry the base along once the thumb reaches full travel.
      origin.x=e.clientX-v.x*r
      origin.y=e.clientY-v.y*r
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
  stick.onlostpointercapture=e=>{if(e.pointerId===joystick)resetStick()}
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
        mouseAim=[e.clientX,e.clientY]
        releaseSkill(previewSlot,cursor(),null)
        stopAim()
        return
      }
    }
    if(e.button===2){
      if(el.id!=='overlay')return
      if(attackPointers.delete(e.pointerId)){
        pendingAttack=null
        g.input.bufferedAttack=null
      }
      const {x,y}=view.aim(e.clientX,e.clientY)
      const target=e.shiftKey||e.ctrlKey?null:view.pickEnemy(e.clientX,e.clientY)
      // A floating pickup icon projects past the actual collection radius.
      // Preserve enemy priority, attack-move and the player's queued route.
      const drop=!target&&!e.ctrlKey&&view.pickDew(e.clientX,e.clientY)
      const spirit=!target&&!drop&&!e.ctrlKey&&view.pickSpirit(e.clientX,e.clientY)
      const goal=drop||(spirit&&spiritDestination(spirit,p.team))
      g.order(goal||{x:p.x+x,y:p.y+y},target,e.shiftKey,e.ctrlKey)
      if(p.hp&&!target&&!e.shiftKey&&!e.ctrlKey){
        steering={id:e.pointerId,x:e.clientX,y:e.clientY,active:false}
        overlay.setPointerCapture(e.pointerId)
      }
      return
    }
    if(e.button!==0||aimOwner!=null)return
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
    pendingAttack=el.dataset.attack||'basic'
    attackPointers.set(e.pointerId,pendingAttack)
    el.setPointerCapture(e.pointerId)
  }
  for(const el of [$('#attack'),overlay,...root.querySelectorAll('.aux')]){
    el.onpointerdown=combatPress
    if(el.id==='attack')el.onpointerup=e=>{if(precision.release(e))pendingAttack='basic'}
    if(el!==overlay)el.onlostpointercapture=e=>{precision.lost(e);attackPointers.delete(e.pointerId)}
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
      attackPointers.delete(e.pointerId)
      panField.release(e)
      if(steering?.id===e.pointerId)endSteering()
    },{signal})
  overlay.onpointermove=e=>{
    if(panField.move(e))return
    if(e.pointerType==='mouse'&&!paused&&!contacts.size){
      showDesktop()
      mouseAim=[e.clientX,e.clientY]
      // Only the first press and final release get pointerdown/up.
      // Let a new attack or move replace the previous mouse command.
      if(!(e.buttons&1))attackPointers.delete(e.pointerId)
      if((e.buttons&3)===3&&(e.button===0||e.button===2)){
        combatPress(e)
        return
      }
    }
    if(steering?.id===e.pointerId){
      if(!(e.buttons&2))endSteering()
      else if(!steering.active&&Math.hypot(e.clientX-steering.x,e.clientY-steering.y)>=8){
        steering.active=true
        g.input.order=null
        p.route=null
      }
    }
  }
  $('#overlay').onpointerleave=()=>{mouseAim=null;g.input.hover=null}
  function cursor(){
    if(!mouseAim)return null
    const {x,y}=view.aim(...mouseAim)
    return x||y?{...unit(x,y),distance:Math.hypot(x,y)}:null
  }
  const upgrades=[...root.querySelectorAll('.upgrade')]
  upgrades.forEach((b,i)=>{
    b.onclick=()=>{if(!paused)g.upgrade(p,i)}
    b.onpointerup=e=>{
      if(e.pointerType==='touch'&&!e.isPrimary&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))b.click()
    }
  })
  const commonButton=$("#common")
  commonButton.classList.toggle('smite',common==='smite')
  const casts=[...skills,commonButton]
  casts.forEach((b,i)=>{
    if(i===3&&common==='teleport'){
      b.onclick=toggleTeleport
      return
    }
    let originX,originY,radius,touch,edge,dragging
    b.onpointerdown=e=>{
      if(e.button!==0)return
      if(aimOwner==='click'){
        const same=i===previewSlot
        stopAim()
        if(same)return
      }
      if(aimOwner!=null)return
      precision.yieldToSkill(attackPointers)
      aimOwner=e.pointerId;b.setPointerCapture(aimOwner)
      originX=e.clientX;originY=e.clientY
      touch=e.pointerType!=='mouse'
      edge=touch&&settings.edgeCancel
      dragging=false
      radius=wheelRadius(settings,pick.id,b.clientWidth,touch)
      startPreview(i)
      if(touch&&settings.holdSkillInfo&&!chargedSkill(pick.id,i)&&!g.canRecast(p,i))tip.hold(i)
    }
    b.onpointermove=e=>{
      if(e.pointerId!==aimOwner||tip.reading)return
      const x=e.clientX-originX,y=e.clientY-originY
      const d=Math.hypot(x,y)
      if(!dragging){
        if(d<=10)return
        tip.hide()
        dragging=true
        cancel.hidden=!!edge
        if(touch){
          wheel.style.left=originX+'px'
          wheel.style.top=originY+'px'
          wheel.style.width=radius*2+'px'
          wheel.classList.toggle('edge',!!edge)
          wheel.hidden=false
        }
      }
      const [cx,cy]=offset(e,cancel)
      dragTarget=portraitCast(i)&&g.input.shape!==burst?portraits.at(e.clientX,e.clientY):null
      g.input.cancel=!dragTarget&&(edge?d>radius*1.35:Math.hypot(cx,cy)<=cancel.clientWidth*.65)
      if(touch){
        const scale=radius/Math.max(d,radius)
        wheel.firstChild.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
        wheel.classList.toggle('active',g.input.cancel)
        wheel.classList.toggle('locked',!!dragTarget)
      }
      cancel.classList.toggle('active',g.input.cancel)
      gesture=d<3?null:{...unit(x,y),fraction:Math.min(1,d/radius)}
    }
    b.onpointerup=e=>{
      if(e.pointerId!==aimOwner||paused)return
      if(g.input.cancel||tip.reading){stopAim();return}
      if(i<3&&!p.ranks[i])g.upgrade(p,i)
      else if(!touch&&!dragging&&casting(i)==='click')desktopAim(i,'click')
      else releaseSkill(i,gesture)
    }
    b.onlostpointercapture=e=>{if(e.pointerId===aimOwner)stopAim()}
  })
  $('#portraits').onpointermove=e=>{
    if(typeof aimOwner==='string'&&portraitCast(previewSlot)&&g.input.shape!==burst)dragTarget=portraits.at(e.clientX,e.clientY)
  }
  $('#portraits').onpointerleave=()=>{if(typeof aimOwner==='string')dragTarget=null}
  const hotkeys='qerg'
  const recall=$('#recall'),basic=$('#attack')
  const attackButtons={basic,minion:$('#lastHit'),tower:$('#attackTower')}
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
    const rank=button.classList.contains('spell')?button.lastElementChild.textContent:''
    const description=[button.dataset.blocked,rank,button.dataset.damage].filter(Boolean).join(' · ')
    if(description)button.setAttribute('aria-description',description)
    else button.removeAttribute('aria-description')
  }
  function updateLocks(){
    for(const [button,action,i] of controls){
      if(!button)continue
      const reason=p.hp?blocked(action,i):''
      if((button.dataset.blocked||'')===reason)continue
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
    const text=name+' · '+(reason||warning+confirm+' to cast · Right-click to cancel')
    if(hint.textContent!==text)hint.textContent=text
  }
  const touchNodes=controlNodes(root)
  function syncTouch(){
    applyTouchLayout(touchNodes,layoutFor(settings.touchLayouts,orientation(),pick.id))
  }
  syncTouch()
  const tip=skillTip(g,$('#dock'),casts,upgrades,shadow)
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
  const labels=new Map([[basic,'Space'],[$('#shop'),'B'],[$('#score'),'Tab'],[shadow,'T']])
  for(const [button,key] of labels)if(button)button.dataset.key=key
  syncButtons()
  const attackHint='Hold left click or Space to attack · Shift + Space for heroes only · Shift-click to lock'
  basic.title=attackHint
  basic.setAttribute('aria-keyshortcuts','Space Shift+Space')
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
      results(true)
      return
    }
    if(e.key==='Control'&&!paused&&!e.metaKey&&!e.altKey)held.add('control')
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='F2'&&!e.shiftKey&&endingAt===null){
      if(e.repeat)return
      if(paused){
        if(dialog.open&&dialog.querySelector('.pauseMenu > dl:not([hidden])'))resume()
      }else if(!recapOpen()){
        showDesktop()
        options('Stats')
      }
      return
    }
    if(paused)return
    const k=actionKey(e,settings)
    if(k==='backspace'&&endingAt===null&&g.input.order?.goal){
      // A held key must not empty the route or interrupt the current leg.
      e.preventDefault()
      if(!e.repeat)g.input.order.queue.pop()
      return
    }
    if(k==='end'&&!recapOpen()&&picker.hidden&&aimOwner==null&&view.mapOrders.available()){
      e.preventDefault()
      if(!e.repeat&&view.mapOrders.follow()){calls.close();showDesktop()}
      return
    }
    if(!recapOpen()&&!e.repeat&&calls.key(k)){e.preventDefault();return}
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
    if(k==='escape'){if(aimOwner!=null)stopAim();else options();return}
    if(['w','a','s','d'].includes(k)){endSteering();layout(true)}
    held.add(k)
    if(k===' '){
      showDesktop()
      // Keep the chosen filter until Space is released, even when Shift
      // comes up first or the press ends between simulation ticks.
      if(e.shiftKey)held.add('heroAttack')
      pendingAttack=e.shiftKey?'hero':'basic'
    }
    if(settings.advanced&&(k==='z'||k==='c'))pendingAttack=k==='z'?'minion':'tower'
    if(['1','2','3'].includes(k))g.upgrade(p,Number(k)-1)
    if(!summonPanel.hidden&&['4','5','6'].includes(k))laneButtons[Number(k)-4].click()
    if(k==='l'&&settings.portraits)portraits.cycle()
    if(k==='x'){
      endSteering()
      for(const key of [' ','heroAttack','z','c'])held.delete(key)
      attackPointers.clear();pendingAttack=null
      precision.clear();g.stopAttacks();stopAim()
    }
    if(k==='b')shop()
    if(k==='v'&&!quick.hidden)quick.click()
    if(k==='n'&&!moon.hidden)moon.click()
    if(k==='y'&&!roam.hidden)roam.click()
    if(k==='t')shadow?.click()
    if(k==='f')recall.click()
    if(k==='h')recovery.click()
    if(k==='tab')showScores()
    const i=hotkeys.indexOf(k)
    if(i<0||!p.hp)return
    showDesktop()
    if(aimOwner==='click'){
      const same=i===previewSlot
      stopAim()
      if(same&&!e.shiftKey)return
    }
    if(aimOwner!=null)return
    if(i<3&&!p.ranks[i]){g.upgrade(p,i);return}
    precision.yieldToSkill(attackPointers)
    const aim=cursor()
    const portrait=portraitCast(i)&&desktop()&&!(pick.id===110&&i===2&&p.volley)?portraits.hovered():null
    // Ying needs the full key hold to determine her dash range.
    if(casting(i)==='press'&&!e.shiftKey){
      releaseSkill(i,aim,portrait)
      return
    }
    dragTarget=portrait
    startPreview(i)
    g.input.preview=aim||p.face
    desktopAim(i,casting(i)==='click'&&desktop()&&!e.shiftKey?'click':k)
  },{signal})
  window.addEventListener('keyup',e=>{
    const k=actionKey(e,settings)
    allies.release(k)
    held.delete(k)
    if(k===' ')held.delete('heroAttack')
    if(paused||aimOwner!==k)return
    const i=hotkeys.indexOf(k),aim=cursor()
    releaseSkill(i,aim)
    stopAim()
  },{signal})
  const vitals=$('#vitals')
  const info=vitals.querySelector('strong')
  const hp=vitals.querySelector('.health'),resource=vitals.querySelector('.resource')
  resource.hidden=!p.maxMana&&![105,537].includes(pick.id)
  function updateVitals(){
    info.textContent=pick.name+' · Lv. '+p.level
    hp.style.setProperty('--fill',100*p.hp/p.max+'%')
    hp.firstChild.textContent=Math.ceil(p.hp)+' / '+p.max
    resource.style.setProperty('--fill',(p.maxMana?100*p.mana/p.maxMana:pick.id===537?(p.resolve||0)*100/6:p.spirit)+'%')
    resource.firstChild.textContent=p.maxMana?Math.floor(p.mana)+' / '+p.maxMana:pick.id===537?'Resolve '+(p.resolve||0)+' / 6':'Spirit '+Math.floor(p.spirit)
  }
  window.addEventListener('resize',()=>{clear();syncTouch();view.resize()},{signal})
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  function cooldownRing(button,left,duration){
    if(left>0&&duration>0){
      button.style.setProperty('--progress',Math.max(0,100*(1-left/duration)).toFixed(2)+'%')
      button.classList.add('recharging')
    }else if(button.classList.contains('recharging')){
      button.classList.remove('recharging')
      button.style.removeProperty('--progress')
    }
  }
  const vote=$('#vote')
  function updateVote(){
    const v=g.vote
    vote.hidden=!v
    if(!v)return
    const text=v.failedAt!=null?'Vote failed':'Surrender'
    const count=v.failedAt!=null?'':' · '+v.ballots.filter(Boolean).length+'/4'
    if(vote.firstElementChild.textContent!==text+count){
      vote.querySelector('b').textContent=text
      vote.querySelector('small').textContent=count
    }
    vote.querySelectorAll('i').forEach((slot,i)=>{
      slot.classList.toggle('yes',v.ballots[i]===true)
      slot.textContent=i>=v.ballots.length?'':v.ballots[i]?'✓':'×'
    })
    vote.lastElementChild.value=v.failedAt!=null?0:Math.max(0,voteDuration-g.time+v.start)
  }
  let nextHud=0,endingAt=null,banner,lastRecast=0
  function results(skipped=false){
    if(skipped)stopSounds()
    endingAt=null
    banner?.remove()
    banner=null
    $('#skipEnding')?.remove()
    showScores()
    if(g.winner===0)sound('clear')
  }
  function finish(now){
    recordMatch(g)
    pauseMatch()
    if(dialog.open)dialog.close()
    if(!view.canFinish()||matchMedia('(prefers-reduced-motion: reduce)').matches)return results()
    endingAt=now
    sound('crystal-break',.35,signal,crystalStart,true)
    root.classList.add('ending')
    banner=endBanner(root,g.winner)
    root.insertAdjacentHTML('beforeend','<button id="skipEnding">Skip ›</button>')
    $('#skipEnding').onclick=()=>results(true)
    $('#skipEnding').focus()
    view.render(0)
  }
  function frame(now){
    raf=requestAnimationFrame(frame)
    if(endingAt!==null){
      const age=(now-endingAt)/1000
      if(age>=2.65)results()
      else{view.render(age);banner.draw(age)}
      return
    }
    if(paused)return
    const elapsed=Math.min(.16,(now-last)/1000)
    acc+=elapsed;last=now
    if(joystick==null)g.input.move=unit(axis('d','a'),axis('s','w'))
    if(steering&&(!p.hp||g.input.move.x||g.input.move.y))endSteering()
    if(steering?.active){
      const direction=cursor()
      if(direction?.distance>.45)g.input.move={x:direction.x,y:direction.y}
    }
    g.input.beamAim=p.beam>g.time&&desktop()?cursor():null
    g.input.hover=desktop()&&mouseAim?view.pickEnemy(...mouseAim):null
    const scanning=desktop()&&held.has('control')&&mouseAim&&aimOwner==null&&
      !steering&&!g.input.camera&&!calls.open&&picker.hidden&&!contacts.size
    const picking=desktop()&&mouseAim&&p.hp&&!g.input.hover&&aimOwner==null&&!scanning
    g.input.dewHover=picking?view.pickDew(...mouseAim):null
    g.input.spiritHover=picking&&!g.input.dewHover?view.pickSpirit(...mouseAim):null
    const special=settings.advanced&&(held.has('z')?'minion':held.has('c')?'tower':null)
    // Keep even a short tap until the simulation has consumed it.
    let mode=special
    for(const choice of attackPointers.values())if(choice!=='basic')mode=choice
    if(pendingAttack&&pendingAttack!=='basic')mode=pendingAttack
    const precisionHeld=precision.update()
    if(!mode&&held.has('heroAttack'))mode='hero'
    if(!mode&&(precisionHeld||attackPointers.size||held.has(' ')||pendingAttack))mode='basic'
    setAttackMode(mode)
    g.input.aiming=aimOwner!=null
    while(acc>=1/30){
      g.input.attackPressed=!!pendingAttack&&pendingAttack===mode
      g.tick(1/30)
      pendingAttack=null
      acc-=1/30
    }
    if(training)updatePracticeDps(training.lastElementChild,g)
    if(p.recall>g.time&&!p.nimbus&&!recallAudio){
      recallAudio=new AbortController()
      sound('recall',.35,recallAudio.signal,Math.max(0,recallDuration-(p.recall-g.time)))
    }else if((!p.recall||p.nimbus)&&recallAudio)stopRecall()
    if(joystick!=null&&!p.hp)resetStick()
    if(aimOwner!=null&&(!p.hp||g.input.shape===burst&&!p.volley))stopAim()
    if(pick.id===538&&aimOwner!=null){
      if(p.chargingAt!=null)g.input.shape={kind:'line',reach:5+3*chargeLevel(p,g.time),width:2}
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
    view.positionCamera(elapsed,keyboard?mouseAim:null,settings.followSkills&&!dragTarget&&(keyboard?!!mouseAim:!!gesture))
    updateLocks()
    if(aimOwner!=null&&!tip.reading){
      const raw=keyboard?cursor():gesture
      g.input.autoAim=!raw&&!dragTarget
      if(previewSlot===3&&common==='smite'&&dragTarget){
        g.input.preview={...p.face,smiteUnit:dragTarget}
        g.input.castError=!g.portraitVisible(dragTarget)?'Target unavailable':
          Math.hypot(p.x-dragTarget.x,p.y-dragTarget.y)>spell.radius?'Out of range':null
      }else if(previewSlot===3||g.input.shape===burst){
        g.input.castError=null
        g.input.preview=raw||p.face
      }
      else{
        const result=g.resolveCast(p,previewSlot,raw,dragTarget)
        g.input.castTarget=result.target
        g.input.dashPath=!result.error&&dashGuide(g,p,previewSlot,result.v,!!result.aim)
        g.input.castError=result.error
        g.input.preview=result.error?p.face:!result.aim&&g.input.shape.kind==='area'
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
    if(now<nextHud)return
    nextHud=now+100
    updateVote()
    allies.update()
    const opening=view.mapOrders.available()
    if(openingHint.hidden===opening){
      openingHint.hidden=!opening
      cycleHint.hidden=opening||!settings.portraits
      if(!opening)mini.title=''
    }
    calls.draw()
    announce()
    if(desktop())updateVitals()
    updateScore()
    refreshShop()
    updatePortal()
    summonPanel.hidden=!(p.hp&&p.summonUntil>g.time)
    if(!summonPanel.hidden)summonPanel.querySelector('b').textContent=Math.ceil(p.summonUntil-g.time)+'s'
    const suggested=g.suggestedSkill(p)
    skills.forEach((b,i)=>{
      if(pick.id===537&&i<2){
        const img=b.querySelector('img')
        const src=`assets/skills/537-${i}${p.legacyUntil>g.time?'-legacy':''}.png`
        if(img.getAttribute('src')!==src)img.src=src
      }
      const extra=g.canRecast(p,i)
      if(pick.id===538&&i===2){
        const mode=extra?(p.star.returnAt>g.time?'circle':'sweep'):''
        const img=b.querySelector('img')
        const src='assets/skills/538-2'+(mode?'-'+mode:'')+'.png'
        if(img.getAttribute('src')!==src)img.src=src
        b.setAttribute('aria-label',mode==='circle'?'Roaring Sun · Spin':mode?'Roaring Sun · Sweep':'Starburn')
      }
      const remaining=extra?0:p.cd[i]-g.time
      cooldownRing(b,remaining,p.cdDuration[i])
      const cd=Math.ceil(remaining)
      const empty=!extra&&p.mana<pick.cost[i]
      b.classList.toggle('extra',!!extra)
      b.classList.toggle('empty',empty)
      const upgrade=upgrades[i]
      upgrade.hidden=!g.canUpgrade(p,i)
      b.classList.toggle('locked',!p.ranks[i]&&upgrade.hidden)
      upgrade.classList.toggle('suggested',suggested===i)
      if(suggested===i&&g.settings.auto!==false)upgrade.dataset.seconds=Math.ceil(p.autoAt-g.time)+'s'
      else if(upgrade.hasAttribute('data-seconds'))delete upgrade.dataset.seconds
      const ring=b.lastElementChild,rank=p.ranks[i]
      if(ring.dataset.rank!==String(rank)){
        const limit=maxRank(maxLevel,i)
        ring.dataset.rank=rank
        ring.style.setProperty('--learned',rank/limit*360+'deg')
        ring.textContent='Rank '+rank+' of '+limit
        describeControl(b)
      }
      const fallback=desktop()?bindings.skills[i]:['I','II','III'][i]
      b.firstChild.textContent=extra?(pick.id===538?'':pick.id===142?'Stop':i===2?'Burst':'Free'):!p.ranks[i]?(!upgrade.hidden?fallback:'Lv. '+Math.max(p.level+1,p.skillOrder.indexOf(i)+1)):cd>0?cd:empty?'MP':b.children.length===4?'':fallback
      b.classList.toggle('cool',cd>0||!p.ranks[i])
      b.classList.toggle('letter',b.firstChild.textContent===bindings.skills[i])
    })
    tip.update(now,desktop()&&aimOwner==null&&!contacts.size&&!dialog.open&&p.hp)
    if(aimOwner!=null&&tip.reading){
      g.input.cancel=true
      g.input.preview=g.input.castTarget=g.input.dashPath=g.input.collision=null
    }
    if(settings.advanced){
      const target=settings.lastHitHints&&p.hp?g.auxiliaryTarget('minion'):null
      attackButtons.minion.classList.toggle('empowered',!!target&&target.hp<=lastHitDamage(g,target))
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
    const remaining=Math.ceil(p.commonReady-g.time)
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
      moon.firstChild.textContent=Math.ceil(left)||''
    }
    if(active){
      const seconds=roamCooldown(g,p)
      cooldownRing(roam,seconds,roamDuration(g,p))
      const left=Math.ceil(seconds)
      roam.title=(desktop()?'Y · ':'')+active.name+' — '+active.text
      roam.setAttribute('aria-label',active.name)
      roam.style.backgroundImage='url(assets/items/'+p.roam.id+'.png)'
      roam.classList.toggle('cool',left>0)
      roam.firstChild.textContent=left||''
      if(active.name==='Starburst')roam.dataset.charges=p.stars??2
      else delete roam.dataset.charges
    }
    if(shadow){
      cooldownRing(shadow,p.shadowReady-g.time,p.shadowDuration)
      shadow.lastElementChild.textContent=p.shadowReady>g.time?Math.ceil(p.shadowReady-g.time):''
    }
    $('#buffs').innerHTML=['azure','crimson','reign','stormUntil','primalUntil','wounded','dread','legacyUntil','enchant','hiddenUntil','fade'].filter(k=>p[k]>g.time)
      .map(k=>`<span class="${k}">${k==='hiddenUntil'?'Stealth':k==='legacyUntil'?'Legacy':k==='stormUntil'?'Storm':k==='primalUntil'?'Primal Bond':k} ${Math.ceil(p[k]-g.time)}s</span>`).join('')
    if(aimOwner!=null&&!desktop()&&!g.input.cancel){
      const lock=heldLock(previewSlot)
      if(lock)$('#buffs').insertAdjacentHTML('afterbegin',`<span>${lock}</span>`)
    }
    for(const [key,label] of [['smiteSpeed','+30%'],['smiteSlow','−30%']]){
      if(p[key]>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="bow ${key}"><img src="assets/skills/common-smite.png" alt="Smite Aura">${label} speed · ${Math.ceil((p[key]-g.time)*10)/10}s</span>`)
    }
    const penalty=towerPenalty(g,p)
    if(penalty)$('#buffs').insertAdjacentHTML('afterbegin',`<span class="danger towerPenalty"><img src="assets/notify-tower-red.png" alt="Enemy tower">Damage dealt −${protectionPercent(penalty)}</span>`)
    const respawnBoost=guardSpeed(p,g.time)
    if(respawnBoost)$('#buffs').insertAdjacentHTML('beforeend',`<span class="bow">Base Guard +${Math.ceil(respawnBoost*100)}% · ${Math.ceil(p.baseGuardUntil-g.time)}s</span>`)
    if(common!=='smite'&&spell.timer&&p[spell.timer]>g.time){
      const left=p[spell.timer]-g.time
      $('#buffs').insertAdjacentHTML('beforeend',`<span class="bow"><img src="assets/skills/common-${common}.png" alt="">${spell.name} ${left<2?Math.ceil(left*10)/10:Math.ceil(left)}s</span>`)
    }
    for(const [key,label] of [['traceUntil','Traceless'],['counterUntil','Countersiege'],['scarSlow','Frostscar'],['bloodUntil','Blood Fury'],['impactSlow','Impact'],['skyUntil','Dispel'],['daybreakUntil','Daybreak'],['maimSlow','Maim'],['moonUntil','Moonguard'],['curtainUntil','Dark Curtain'],['imperil','Imperil'],['coldUntil','Cold Steel'],['shockUntil','Frost Shock'],['rallyUntil','Rally'],['mirrorUntil','Revealed'],['guardUntil','Intimidate'],['weakenedUntil','Weakened'],['charge','Charge'],['whirlUntil','Whirl'],['nextBolt','Extra bolt'],['shadowSpeed','Attack speed'],['vaultSpeed','Attack speed'],['stormStrike','Storm Strike']]){
      if(p[key]>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>${label} ${Math.ceil(p[key]-g.time)}s</span>`)
    }
    if(p.hp&&windSpeed(p,g.time))$('#buffs').insertAdjacentHTML('beforeend','<span>Divine Wind</span>')
    const warning=p.hiddenUntil>g.time&&!g.concealed(p,1-p.team)?'Visible to enemies':
      p.detected?'Revealed in '+Math.ceil(shadowRemaining(p,g.time))+'s':
      ['','Shadow nearby','Shadow close','Shadow very close'][shadowThreat(g,p)]
    if(warning)$('#buffs').insertAdjacentHTML('beforeend',`<span class="danger">${warning}</span>`)
    if(p.hp&&p.defenseItems?.has(1337))$('#buffs').insertAdjacentHTML('beforeend',`<span>Revive · ${sanctuaryStatus(p,g.time)}</span>`)
    if(p.tempestUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Tempest ×${p.tempestCount} · ${Math.ceil(p.tempestUntil-g.time)}s</span>`)
    if(p.lightUntil>g.time&&p.lightShield>0)$('#buffs').insertAdjacentHTML('beforeend',`<span>Firstlight · ${Math.ceil(p.lightUntil-g.time)}s</span>`)
    if(p.iceUntil>g.time&&p.iceBarrier>0)$('#buffs').insertAdjacentHTML('beforeend',`<span>Ice Armor · ${Math.ceil(p.iceUntil-g.time)}s</span>`)
    if(p.manaShieldUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Mana Shield · ${Math.ceil(p.manaShieldUntil-g.time)}s</span>`)
    if(p.excaliburUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Excalibur ×${p.excaliburStacks} · ${Math.ceil(p.excaliburUntil-g.time)}s</span>`)
    if(p.purgeUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Purge ×${p.purgeStacks} · ${Math.ceil(p.purgeUntil-g.time)}s</span>`)
    if(p.master?.until>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Savagery ${Math.ceil(p.master.until-g.time)}s</span>`)
    if(p.sparks)$('#buffs').insertAdjacentHTML('beforeend',`<span>Spark ${p.sparks}/3</span>`)
    if(p.punisherHeal)$('#buffs').insertAdjacentHTML('beforeend','<span>Mortal Punisher</span>')
    if(p.veil)$('#buffs').insertAdjacentHTML('beforeend',`<span>Mist Veil ${Math.ceil(p.veil)}</span>`)
    if(p.fearlessUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Fearless ×${p.fearless}</span>`)
    if(p.guardHeal)$('#buffs').insertAdjacentHTML('beforeend','<span>Guardian</span>')
    if(p.dagger)$('#buffs').insertAdjacentHTML('beforeend',`<span class="danger">Sling ${Math.ceil(p.dagger.until-g.time)}s</span>`)
    if(p.jungle?.limit)$('#buffs').insertAdjacentHTML('beforeend',`<span>Hunter ${p.hunts}/${p.jungle.limit}</span>`)
    // All three attack commands share one timer. Use the actual interval
    // after haste, slows and hero-specific adjustments to the swing.
    cooldownRing(basic,p.hp?p.next-g.time:0,p.next-p.attackAt)
    if(pick.id===537){
      const ready=p.thunderHit>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Wish of the Living':'Attack')
      if(p.rising>g.time)$('#buffs').insertAdjacentHTML('beforeend','<span>Ascending</span>')
      if(ready)$('#buffs').insertAdjacentHTML('beforeend',`<span>Enhanced ${Math.ceil(p.thunderHit-g.time)}s</span>`)
      if(g.canRecast(p,0)||g.canRecast(p,1))$('#buffs').insertAdjacentHTML('beforeend','<span>Free cast</span>')
    }
    if(pick.id===129){
      const ready=p.empowered>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Cleave':'Attack')
      const buffs=$('#buffs')
      if(p.rageEnd>g.time)buffs.insertAdjacentHTML('beforeend',`<span>Rage ${p.rage}/6 · ${Math.ceil(p.rageEnd-g.time)}s</span>`)
      if(p.outburst>g.time)buffs.insertAdjacentHTML('beforeend',`<span>+${200*p.intensity}% attack speed · ${Math.ceil(p.outburst-g.time)}s</span>`)
      if(p.fury>g.time)buffs.insertAdjacentHTML('beforeend',`<span>Fury ${Math.ceil(p.fury-g.time)}s</span>`)
    }
    if(pick.id===193){
      const ready=p.empowered>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Blade Tempest dash':'Attack')
      for(const [key,label] of [['summoning','Summoning'],['armorUntil','Armor'],['brand','Vortex Brand'],['empowered','Dash']]){
        if(p[key]>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>${label} ${Math.ceil(p[key]-g.time)}s</span>`)
      }
    }
    if(pick.id===114){
      const ready=p.slam>g.time
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Overcharge!':'Attack')
      if(ready)$('#buffs').insertAdjacentHTML('beforeend',`<span>Slam ${Math.ceil(p.slam-g.time)}s</span>`)
      if(p.overcharge>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Speed +${Math.ceil(100*mechSpeed(p,g.time))}%</span>`)
      if(p.mechSpin)$('#buffs').insertAdjacentHTML('beforeend',`<span>Spin ${(p.mechSpin.start+3-g.time).toFixed(1)}s</span>`)
    }
    if(pick.id===117){
      const ready=p.hammer>g.time
      basic.classList.toggle('empowered',ready&&!p.hurricane)
      basic.setAttribute('aria-label',ready?'Attack · Storm and Stress':'Attack')
      if(p.hurricane)$('#buffs').insertAdjacentHTML('beforeend',`<span>Speed +${Math.round(100*spinSpeed(p))}% · Shield ${Math.ceil(p.spinBarrier||0)}</span>`)
      if(ready)$('#buffs').insertAdjacentHTML('beforeend',`<span>Hammer ${Math.ceil(p.hammer-g.time)}s</span>`)
    }
    if(pick.id===112){
      const ready=barrageReady(p)
      basic.classList.toggle('empowered',ready)
      basic.setAttribute('aria-label',ready?'Attack · Suppressive Fire':'Attack')
      $('#buffs').insertAdjacentHTML('beforeend',`<span>${ready?'Suppressive Fire':'Barrage '+(p.hits||0)+'/4'}</span>`)
    }
    if(p.oak)$('#buffs').insertAdjacentHTML('beforeend',`<span>Oak Bolt ${Math.floor(100*(g.time-p.oak.start)*p.oak.rate)}%</span>`)
    if(pick.id===105){
      if(p.tremor)$('#buffs').insertAdjacentHTML('beforeend','<span>Tremor '+(p.tremor.stage+1)+' / 3 · '+(desktop()?bindings.move:'Steer')+'</span>')
      else if(p.ramHits===2)$('#buffs').insertAdjacentHTML('beforeend','<span>Heavy strike ready</span>')
    }
    if(pick.id===538){
      const count=spearCount(p,g.time)
      const form=spearForms[count]
      if(count!==shownForm){
        shownForm=count
        basic.style.backgroundImage=form?'url("'+spearIcons[count].src+'")':''
        basic.classList.toggle('empowered',!!form)
        basic.setAttribute('aria-label',form?'Attack · '+form.name:'Attack')
        basic.title=form?form.name+' · '+attackHint:attackHint
      }
      if(form)$('#buffs').insertAdjacentHTML('beforeend',`<span class="spear"><img src="assets/status-53809.png" alt="">${count} · ${form.name} ${Math.ceil(p.willUntil-g.time)}s</span>`)
      if(p.chargingAt!=null)$('#buffs').insertAdjacentHTML('beforeend',`<span>Charge ${Math.floor(100*chargeLevel(p,g.time))}%</span>`)
    }
    if(p.arena?.until>g.time){
      const defense=arenaDefense(p,g.time)
      $('#buffs').insertAdjacentHTML('beforeend',`<span>${defense?'Defenses +'+defense:'Outside ring'} · ${Math.ceil(p.arena.until-g.time)}s</span>`)
    }
    if(pick.id===166&&p.hp>0&&p.hp<p.max&&vanguardBoosted(p,g.time)){
      const wait=vanguardWait(p,g.time).toFixed(1)
      $('#buffs').insertAdjacentHTML('beforeend',`<span class="effectStatus heal"><img src="assets/skills/166-passive.png" alt="Holy Vanguard">2× Heal · ${wait}s</span>`)
    }
    if(pick.id===152){
      const count=(p.hits||0)%3,ready=count===2
      if(shownForm!==count){
        shownForm=count
        basic.classList.toggle('empowered',ready)
        basic.setAttribute('aria-label',ready?'Attack · Three icicles':'Attack')
        basic.title=ready?'Three icicles · '+attackHint:attackHint
      }
      if(p.hp){
        const {amount,wait}=shieldStatus(p,g.time)
        const label=amount?'Shield '+amount+(wait?' · '+wait+'s':''):'Shield in '+wait+'s'
        const icicles=count?`<b>${ready?'Icicles ready':'Icicles 1 / 3'}</b>`:''
        $('#buffs').insertAdjacentHTML('beforeend',`<span class="effectStatus frozenHeart"><img src="assets/skills/152-passive.png" alt="Frozen Heart"><b>${label}</b>${icicles}</span>`)
      }
    }
    if(p.songEnd>g.time||p.tuneEnd>g.time){
      const labels=[]
      if(p.songEnd>g.time)labels.push('Hymn '+Math.ceil(p.songEnd-g.time)+'s')
      if(p.tuneEnd>g.time)labels.push('Tune '+Math.ceil(p.tuneEnd-g.time)+'s')
      $('#buffs').insertAdjacentHTML('beforeend',`<span class="bow song"><img src="assets/skills/184-0.png" alt="">${labels.map(label=>`<b>${label}</b>`).join('')}</span>`)
    }
    if(p.wardEnd>g.time&&pick.id!==184)$('#buffs').insertAdjacentHTML('beforeend',`<span>Defense +${Math.round(p.ward)}</span>`)
    if(p.flux?.until>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="bow"><img src="assets/skills/118-1.png" alt="">Time Flux · ${(p.flux.until-g.time).toFixed(1)}s</span>`)
    if(p.frostEnd>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Chill −${Math.ceil(100*frostPenalty(p,g.time))}%</span>`)
    if(pick.id===167){
      for(const [key,label] of [['empowered','Staff ready'],['shroud','Shroud'],['leapSpeed','Furious Advance']]){
        if(p[key]>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>${label} ${Math.ceil(p[key]-g.time)}s</span>`)
      }
    }
    if(pick.id===169){
      const count=bowStacks(p,g.time)
      if(count)$('#buffs').insertAdjacentHTML('beforeend',`<span class="bow"><img src="assets/status-16901.png" alt="">${count===3?'Triple Shot':count+' / 3'} · ${Math.ceil(p.chastiseUntil-g.time)}s</span>`)
      if(p.multi>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="effectStatus"><img src="assets/status-16911.png" alt="">Volley ${Math.ceil(p.multi-g.time)}s</span>`)
    }
    if(p.volley)$('#buffs').insertAdjacentHTML('beforeend',`<span class="bow"><img src="assets/skills/110-2.png" alt="">${p.volley.left} arrows</span>`)
    if(p.wingSpeed>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Wing speed ${Math.ceil(p.wingSpeed-g.time)}s</span>`)
    if(p.blazeUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="effectStatus"><img src="assets/status-14202.png" alt="">Speed +${2*p.blaze}%</span>`)
    if(p.burningUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="effectStatus"><img src="assets/status-14202.png" alt="">Burning ×${p.burning}</span>`)
    if(onPath(g,p))$('#buffs').insertAdjacentHTML('beforeend','<span>Shadow Path '+Math.ceil(g.paths[p.team].until-g.time)+'s</span>')
    cooldownRing(recovery,p.recoveryReady-g.time,recoveryCooldown)
    const left=Math.ceil(p.recoveryReady-g.time)
    recovery.classList.toggle('cool',left>0)
    recovery.classList.toggle('active',p.recoverUntil>g.time)
    recovery.textContent=left>0?left:''
    if(p.hp&&p.healSpeed>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="heal"><img src="assets/skills/common-heal.png" alt="Heal">+15% speed ${Math.ceil(p.healSpeed-g.time)}s</span>`)
    if(p.recoverUntil>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span>Recovery ${Math.ceil(p.recoverUntil-g.time)}s</span>`)
    for(const [key,label] of [['dewUntil','Dew'],['sharedDewUntil','Shared']]){
      if(p[key]>g.time)$('#buffs').insertAdjacentHTML('beforeend',`<span class="heal dew"><img src="assets/skills/dew.png" alt="Healing Dew">${label} ${Math.ceil(p[key]-g.time)}s</span>`)
    }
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
    const text=message.hidden?'':g.scoreMessage.text
    const badge=message.firstElementChild,messageLabel=message.lastElementChild
    if(messageLabel.textContent!==text)messageLabel.textContent=text
    const icon=!message.hidden&&g.scoreMessage.icon
    if(icon&&badge.dataset.icon!==icon){
      badge.dataset.icon=icon
      badge.src=reportIcon(icon)
    }
    if(badge.hidden===!!icon)badge.hidden=!icon
    const targeting=aimOwner!=null&&previewSlot===3&&common==='disrupt'&&!g.input.cancel
    $('#status span').textContent=!p.hp?countdown():targeting?disruptHint(g,p):p.recall?channel+' · '+Math.ceil(p.recall-g.time):g.until>g.time?g.message:(riverPing(g)||gankPing(g))?.label||''
  }
  // Three.js restores its renderer first. Keep the simulation and input
  // paused until the player can see the field and chooses to resume.
  function lost(){
    if(endingAt!==null)return results(true)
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
