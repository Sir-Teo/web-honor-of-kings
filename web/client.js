import {mechPose,mechDurations} from './mech-timing.js'
import {slamPose} from './wuyan.js'
import {gaoDuration,gaoCastElapsed} from './gao-motion.js'
import {cardPicker} from './card-picker.js'
import {hasCards} from './card-art.js'
import {windsDuration} from './traits.js'
import {lianPose,lianDurations} from './lian-po-timing.js'
import {tremorEnd} from './lian-po.js'
import {showPlayerRecord} from './player-record.js'
import {chooseOpponent} from './practice-ui.js'
import {chargeWindow,chargeDuration,chargePose,excaliburContact,excaliburDuration,excaliburPose,whirl,seal} from './arthur-timing.js'
import {banPick} from './ban-pick-ui.js'
import {syncFullscreen} from './display.js'
import {thunderDuration} from './devara-motion.js'
import {thunderSound} from './impact-audio.js'
import {heroTotals} from './history.js'
import {emblem} from './proficiency.js'
import {shotFraming,arcHeight} from './shot-stage.js'
import {matchKeys} from './match-keys.js'
import {heroViewer} from './hero-viewer.js'
import {portraitYaw,previewScale,releasePreview} from './lineup.js'
import {chooseAction,previewsPassive} from './hero-actions.js'
import {speaker} from './voices.js'
import {previewRecast,weaponDuration,hammerPose,garudaHeight} from './weapon-stage.js'
import {starElapsed} from './ying-motion.js'
import {spearCount,spearForms,gainWill} from './ying.js'
import {openWings} from './garuda-motion.js'
import {beamSegment,icePreview} from './ranged-stage.js'
import {hymnDuration,tuneDuration} from './cai-yan.js'
import {slamContact,slamDuration} from './liu-shan.js'
import {groundTempest,tempestPreviewDuration} from './kaizer.js'
import {kaizerCastTime,followTime} from './kaizer-motion.js'
import {previewRush,previewSwing,cleaveElapsed,dianCastElapsed,dianDuration} from './dian-motion.js'
import {maxRageReach} from './dian-wei.js'
import {staffRate,staffWindow,vaultPreviewDuration} from './wukong.js'
import {canvasStage} from './canvas-stage.js'
import {dajiDuration,dajiPose} from './daji-timing.js'
import {iceDuration,icePose} from './zhaojun-timing.js'
import {qiaoDuration,qiaoPose} from './qiao-timing.js'
import {oakDuration,oakPose,vaultDuration as yuDuration,vaultPose as yuPose} from './yu-timing.js'
import {stageEffects,stageFraming} from './stage-effects.js'
import {restClips,variedPose} from './locomotion.js'
import {loadEntrance,entrancePose} from './entrance.js'
import {teamPicker} from './team-picker.js'
import {teamStage} from './team-stage.js'
import {showSkillPreview} from './skill-preview-ui.js'
import {slashContact,sweepContact,leapDuration,leapPose,halberdDuration,slashPose} from './lu-bu.js'
import {gallery} from './gallery.js'
import {lanePicker,assigned,positions,laneSymbol} from './lanes.js'
import {shadowInfo} from './gao.js'
import {lightBody,shadowStage} from './lighting.js'
import {showAttributes} from './attributes-ui.js'
import {editArcana} from './arcana-ui.js'
import {passives,passiveIcon} from './passives.js'
import {commonSkills,selectedSpell} from './common.js'
import {chatButton,selectionChat} from './select-chat.js'
import {spellFor} from './loadouts.js'
import {chooseSpell,editLoadouts,loadoutLabel} from './loadout-ui.js'
import {sound,unlock,stopSounds,skillAudio,voiced} from './audio.js'
import {lobby,settings,save} from './lobby.js'
import {heroes,previewClips,draftPool,teamFor,matchTeams,art,cardArt,skillIcon,attackClips} from './heroes.js'
import {layeredPose,fadeBody,loadActor,motion,animate,wingCast,setArmor} from './models.js'
import * as T from './lib/three.module.min.js'

const root=document.querySelector('main'),dialog=document.querySelector('dialog')
// Recaps appear in both the live dialog and saved combat reports.
dialog.addEventListener('toggle',({target})=>{
  if(target.open&&target.matches('.recap .sources details')){
    target.scrollIntoView({block:'nearest'})
  }
},true)

let pick=heroes[0]
for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true)
document.addEventListener('fullscreenchange',syncFullscreen)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSounds()})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.closest('#combat,.roster,.skills,.viewSkills,.viewActions,.confirm'))return
  if(b.id==='play')sound('start')
  else sound('button')
},true)
function help(){
  const keys=matchKeys(settings),spells=keys.skills.split('').join(', ')+' or '+keys.common
  const cast=settings.quickCast?`Press ${spells} to cast at the cursor. Hold Shift first to preview.`:
    settings.clickCast?`Select a skill with ${spells}, then left-click to cast. Right-click to cancel.`:
    `Hold ${spells} to aim with the mouse. Release to cast or right-click to cancel.`
  dialog.innerHTML=`<section class="howTo">
    <header><h2>5v5 · How to play</h2><button class="gold">Close</button></header>
    <div class="topics">
      <label><img src="assets/settings-voice.png" alt=""><span>Battle guide<small>Get spoken tips and control hints in 5v5.</small></span>
        <input type="checkbox" name="battleGuide" aria-label="5v5 battle guide"></label>
      <details name="howTo"><summary><img src="assets/lobby-battle.png" alt="">Movement and combat</summary>
        <p>Drag the left joystick to move. Hold Attack and drag a skill to aim. Release to cast. Drag farther to place area skills at greater range, or release over Cancel to stop. Tap + or press 1, 2, 3 to upgrade a skill. Auto-upgrade spends unused points after six seconds.</p>
        <p>Keyboard and mouse<br>Move with ${keys.move} or right-click the ground. Right-click an enemy to chase and attack. Press L to cycle enemy portraits. X stops pursuit and clears your lock. Hold left click or Space to attack in range. Hold Shift + Space to target only heroes. With minion and tower buttons enabled, ${keys.minion} targets minions and monsters. ${keys.tower} targets exposed structures.<br>${cast} In Settings, choose a hero to customize casting for each skill. Charged skills always cast on release. Tap a suggested item to buy it, or press V for the first and Shift + V for the second. B opens the shop, ${keys.recall} recalls, ${keys.recovery} uses Recovery, Esc pauses and Tab opens the scoreboard. Hold Tab or the score for a live view while moving. In the scoreboard use 1–5 to switch panels, arrows to move, Enter to inspect and S for team signals.</p>
        <p>Tap an enemy portrait in battle to lock attacks. Tap again to release or drag a skill to a portrait to aim it once. Follow allied minions down a lane. Break the towers in order and destroy the red crystal.</p>
      </details>
      <details name="howTo"><summary><img src="assets/ping-chat.png" alt="">Team chat</summary>
        <p>During 5v5 hero selection, tap the chat icon or press J to share lanes and spells with allies. In Draft, open History to review pick and ban requests. Confirm on the board to help an ally.</p>
        <p>In battle, tap chat or press Enter. Tap an order or press its number. Nearby bots can protect you, retreat or attack. Defend a threatened tower, clear a visible wave or gather at a river objective when those choices appear.</p>
        <p>Drag the chat icon onto a skill to share its status. Drag it onto the score to report team gold or onto the gold bag to share the next item in your build. On desktop press Enter, then a skill key, Tab or B. To report a specific item, select it in Equipment and press Y or tap the send icon. Press → while chat is open to read recent calls, ← for orders and Esc to close.</p>
      </details>
      <details name="howTo"><summary><img src="assets/map-recall.png" alt="">Map, healing and recall</summary>
        <p>Drag the minimap or swipe the battlefield to look around. On desktop, drag with the middle button or hold Alt and drag. Release to return. Adjust camera speed and skill tracking in Settings. Allies share vision. Brush hides you until you attack, are scouted or an enemy enters the same patch.</p>
        <p>Use Recovery to restore health and mana over 5 seconds. Taking a hit interrupts it. Recall for 7 seconds to return to your fountain. Stay still and avoid combat. At 1:00, Healing Dew blooms behind each friendly outer tower. Walk over the flower for five pulses of health and mana. Enemy heroes and towers can interrupt the healing. Dew grows back in 75s. Check Objectives for each lane’s timer.</p>
      </details>
      <details name="howTo"><summary><img src="assets/select-jungle.png" alt="">Jungle and river objectives</summary>
        <p>Jungle camps spawn at 0:30. Clear entire packs for gold and experience. Ordinary camps return 70 seconds after the last kill. Golems return after 90 seconds. Azure restores mana and reduces cooldowns. Crimson adds a slow and burn to attacks. Defeat a hero carrying a buff to steal it.</p>
        <p>Defeat the Fire Falcon in Farm Lane for 20 gold per ally. Step outside the red circle before its wings push you back. From 1:00 to 10:00, defeat the Teleportation Sprite in Clash Lane and enter its circle. Tap Teleport or press P, then choose a friendly tower or minion. Stand still for three seconds.</p>
        <p>At 4:00, defeat Tyrant in the lower river for chain lightning or Overlord in the upper river for two waves of Vanguards. When a Vanguard defeats a minion far from allies, your team shares the gold. At 10:00, the Shadow Overlord grants its slayer a Vanguard summon. Tap Clash, Mid or Farm, or press 4, 5 or 6 within 60 seconds. Follow the path for damage reduction and stronger attacks on structures. At 20:00 the Tempest Dragon replaces both bosses in one river pit. Defeat it for shields, lightning and Vanguard waves that disable towers.</p>
      </details>
      <details name="howTo"><summary><img src="assets/lobby-heroes.png" alt="">Hero selection and loadouts</summary>
        <p>Tap the heading or press / to find a hero. Tap the hero name or press I for your record. Switch tabs with the arrow keys. In landscape, scroll the grid or use the arrow keys. Open the full gallery with the tab beside the grid.</p>
        <p>Tap Team view or press Y to see your five heroes. Tap your hero or press 1 to choose your lane. Tap an ally or press 2–5 to edit the team. Return with Hero view, Y or Escape.</p>
        <p>Tap the hero model or press Space to preview attacks. Drag or hold Shift and press the left or right arrow to rotate. Press 0 to face forward. Open View with C for a larger model. Press 1 for full body and 2 for close-up, or pinch or scroll to zoom. Press Escape to return. Choose the passive icon or press P. Tap its name or press D to compare levels 1, 8 and 15 with and without Arcana. Use the same controls on active skills to compare ranks.</p>
        <p>Tap your lane or press L and choose a position. Confirm lane updates the team. Use Swap with or press S to trade lanes and keep all ten heroes. Keep lane lets you try other heroes in that position. Lane badges mark recommended heroes. Open Loadouts with B to prepare equipment, Arcana and a common skill together.</p>
        <p>Tap the heart or press F to save a favorite. Tap a teammate or press H during hero selection to choose bots for both teams. Select a bot and choose its common skill. Use Swap lanes to trade positions with another bot on that team. Choose Gear to preview its equipment. A star marks the lane default. Tap Matchup or press S to compare attributes with the opposing laner. Choose Skills to compare abilities at the selected level.</p>
      </details>
      <details name="howTo"><summary><img src="assets/bp-vs.png" alt="">Draft and lane choices</summary>
        <p>For a ready check before Start Battle or Draft, enable 5v5 match confirmation under Settings → Battle. Confirm within 30 seconds or press Escape to return to the lobby.</p>
        <p>Tap Draft or press D to play 5v5 with bans and alternating picks. Open Want to play (P) before bans to save three heroes. Tap their portraits or press Q, W or E to select one. Choose an allied slot, then select Show pick. On desktop, use the arrow keys for heroes, 1–5 for your slot, F to switch first pick and Enter to confirm.</p>
        <p>In the lobby, press L or tap Lane Pre-pick to choose two lanes in order. Tap a portrait to set your starting hero. Fill takes the remaining lane. Hero lane lets your pick decide.</p>
      </details>
      <details name="howTo"><summary><img src="assets/practice-light.png" alt="">Practice controls</summary>
        <p>Tap Practice or press X in the lobby to choose a hero and opponent. You can also start Practice from Heroes. Open Practice in battle with 7 to adjust levels, cooldowns, gold and enemy AI.</p>
      </details>
    </div></section>`
  const guide=dialog.querySelector('[name=battleGuide]')
  guide.checked=settings.battleGuide
  guide.onchange=()=>{
    settings.battleGuide=guide.checked
    save()
  }
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.showModal()
}
window.addEventListener('keydown',e=>{
  if(!root.classList.contains('lobby')||dialog.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.key.toLowerCase()
  if(key==='l')root.querySelector('#prepick').click()
  if(key==='d')root.querySelector('#banPick').click()
  if(key==='x')root.querySelector('#solo').click()
  if(key==='enter'&&e.target===document.body){
    e.preventDefault()
    root.querySelector('#play').click()
  }
})
function home(){lobby(root,dialog,pick,draft,help)}
function draft(library=false,setup){
  if(setup)pick=setup.pick
  if(setup?.competitive)return banPick(root,dialog,setup,settings,save,home,async (lineup,dispose)=>{
    const {start}=await import('./battle.js')
    dispose()
    pick=heroes.find(h=>h.id===lineup.pick.id)
    sound('start')
    start(root,dialog,lineup.pick,()=>draft(false,{pick,competitive:true}),spellFor(lineup.pick,settings),
      lineup.pool,home,{},settings.difficulty,{})
  })
  const practice=!!setup?.practice
  const totals=heroTotals()
  const level=setup?.difficulty??settings.difficulty
  let pool=setup?.pool??draftPool(),botSpells=setup?.botSpells??{},botLoadouts=setup?.botLoadouts??{}
  root.className='draft'
  root.innerHTML=`<header><button class="back">‹ Lobby</button><button class="browse" aria-haspopup="dialog" aria-label="Browse heroes by lane" aria-keyshortcuts="/" title="Browse heroes (/)">${practice?'Practice':library?'Heroes':'Hero Selection'}</button><section class="heroTools">${library?'':'<button id="heroStats" aria-label="Matchup" aria-keyshortcuts="S" aria-haspopup="dialog" title="Compare teams (S)"><img src="assets/stats.png" alt=""><span>Matchup</span></button>'}<button class="heart" aria-keyshortcuts="F"></button><button class="help" aria-label="Controls"></button></section></header>
  <div class="stage" role="button" tabindex="0" aria-keyshortcuts="Space Shift+ArrowLeft Shift+ArrowRight 0" aria-label="Preview basic attack" title="Tap to attack · Drag or Shift + ←/→ to rotate · 0 to face front"></div>
  <div class="selectionTools"><div class="poseTools"><button id="heroActions" aria-keyshortcuts="V" aria-haspopup="dialog" title="Hero actions (V)" hidden>Actions ▾</button><button id="heroCards" title="Loading cards (U)" aria-label="Loading cards" aria-keyshortcuts="U" aria-haspopup="dialog" hidden><img alt=""><span>Cards</span></button><button id="heroView" title="View hero (C)" aria-keyshortcuts="C" aria-label="View hero" aria-expanded="false" aria-controls="heroViewer" hidden><img src="assets/viewer-camera.png" alt=""><span>View</span></button></div>
  <div class="draftSetup"><button id="loadoutPick" aria-keyshortcuts="B" aria-haspopup="dialog" title="Loadouts (B)"></button>${library?'<button id="heroStats" aria-haspopup="dialog" aria-keyshortcuts="S" title="Attributes (S)"><img src="assets/stats.png" alt="">Attributes</button>':'<button id="commonPick" aria-haspopup="dialog" aria-keyshortcuts="G" title="Common skills (G)"></button>'}<button id="arcanaPick" aria-haspopup="dialog" aria-keyshortcuts="A" title="Arcana (A)"><img src="assets/arcana-slot.png" alt="">Arcana</button></div></div><aside class="team"></aside><section class="bio"></section>
  <footer><nav class="roster" aria-label="Heroes">${heroes.map(h=>`<button><img src="${art(h)}" alt="">${totals[h.id]?emblem(totals[h.id]):''}<span>${h.name}</span></button>`).join('')}</nav>
  <button id="expandRoster" aria-label="Show all heroes" aria-haspopup="dialog" title="Browse heroes (/)"></button>
  ${practice?`<div class="confirm"><button id="practice" class="gold" aria-keyshortcuts="X Enter" aria-haspopup="dialog">Opponent ›</button></div>`:
    library?`<div class="libraryActions"><div class="confirm"><button class="gold">Select hero</button></div>
    <button id="practice" aria-haspopup="dialog" aria-keyshortcuts="X" title="Practice (X)"><img src="assets/practice-light.png" alt="">Practice</button></div>`:
    `<div class="confirm"><button class="gold">Confirm<span> · ${level} AI</span></button><small>5v5 · ${level} AI</small></div>`}</footer>`
  root.querySelector('.help').onclick=help
  const favorite=root.querySelector('.heart')
  const saved=settings.favorites
  const roster=root.querySelector('.roster')
  const cards=new Map(heroes.map((h,i)=>[h,roster.children[i]]))
  let ordered=heroes
  function markFavorites(){
    const active=saved.includes(pick.id)
    favorite.setAttribute('aria-pressed',active)
    favorite.setAttribute('aria-label','Favorite '+pick.name)
    favorite.title=(active?'Remove from favorites':'Add to favorites')+' (F)'
    for(const [hero,button] of cards)button.classList.toggle('saved',saved.includes(hero.id))
  }
  function toggle(h){
    const i=saved.indexOf(h.id)
    if(i===-1)saved.push(h.id)
    else saved.splice(i,1)
    save()
    markFavorites()
  }
  favorite.onclick=()=>toggle(pick)
  let fixedLane=setup?.fixedLane||''
  const browse=search=>gallery(dialog,pick,saved,toggle,i=>{
    const selected=cards.get(heroes[i])
    selected.click()
    selected.focus({preventScroll:true})
  },search,search?'':fixedLane,totals)
  root.querySelector('.browse').onclick=()=>browse(false)
  const expand=root.querySelector('#expandRoster')
  expand.onclick=()=>browse(false)
  const gridOpen=()=>expand.offsetWidth>0
  const arcanaPick=root.querySelector('#arcanaPick')
  arcanaPick.onclick=()=>editArcana(dialog,pick,settings.arcana,save)
  const heroStats=root.querySelector('#heroStats')
  const commonPick=root.querySelector('#commonPick')
  const loadoutPick=root.querySelector('#loadoutPick')
  let assignment=setup?.assignment??pick
  const current=()=>spellFor(assignment,settings)
  if(!library&&!practice){
    root.querySelector('.back').insertAdjacentHTML('afterend',chatButton)
    const left=document.createElement('span')
    left.className='selectionLeft'
    root.querySelector('header').prepend(left)
    left.append(root.querySelector('.back'),root.querySelector('.selectChatOpen'))
    selectionChat(root,dialog,()=>({
      me:{hero:assignment,lane:assignment.lane,spell:current()},
      allies:teamFor(assignment,pool).slice(1).map(hero=>({hero,lane:hero.lane,spell:selectedSpell(hero,botSpells)}))
    }))
  }
  heroStats.onclick=()=>showAttributes(dialog,assignment,settings,library?null:{
    teams:matchTeams(assignment,pool),playerSpell:current(),botSpells,botLoadouts
  })
  function showChoice(){
    loadoutPick.innerHTML=loadoutLabel(assignment,settings)
    if(commonPick)commonPick.innerHTML=`<img alt="" src="assets/skills/common-${current()}.png">`+commonSkills[current()].name+' ▾'
  }
  if(commonPick)commonPick.onclick=()=>chooseSpell(dialog,current(),key=>{
    settings.spells[pick.id]=key
    save();showChoice();updateTeam()
  })
  loadoutPick.onclick=()=>editLoadouts(dialog,assignment,settings,()=>{
    save();showChoice()
    if(!library)updateTeam()
  })
  roster.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||gridOpen())return
    e.preventDefault()
    roster.scrollLeft+=e.deltaY*(e.deltaMode===1?32:1)
  },{passive:false})
  function cycleHero(step){
    const i=(ordered.indexOf(pick)+step+ordered.length)%ordered.length
    roster.children[i].click()
    if(!viewer.active())roster.children[i].focus({preventScroll:true})
  }
  function draftKeys(e){
    if(e.defaultPrevented||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='j'&&!e.repeat&&!viewer.active())root.querySelector('.selectChatOpen')?.click()
    if(teamView&&!viewer.active()){
      if(k==='y'||k==='escape'&&teamView.active()){
        e.preventDefault()
        if(!e.repeat)teamView.toggle()
        return
      }
      if(teamView.active()){
        if(/^[1-5]$/.test(k)){
          if(!e.repeat)teamView.slots[Number(k)-1].click()
          return
        }
        if(k===' '&&(e.target===document.body||roster.contains(e.target))){
          e.preventDefault()
          if(!e.repeat){teamView.toggle();previewAttack()}
          return
        }
        if(/^[qertpcvd0]$/.test(k)||e.shiftKey&&k.startsWith('arrow'))teamView.toggle()
      }
    }
    const skillKey=staffReady(performance.now())&&e.target.closest?.('.skills,.viewSkills')
    if((k===' '&&(e.target===document.body||roster.contains(e.target)||e.target===stage||skillKey))||(k==='enter'&&e.target===stage)){
      e.preventDefault()
      if(!e.repeat)previewAttack()
      return
    }
    if(k==='0'){
      turn=0
    }else if((k==='arrowup'||k==='arrowdown')&&gridOpen()){
      e.preventDefault()
      // Wrap within a column, even if the last row has a single hero.
      const at=ordered.indexOf(pick),column=at%2
      const last=column+2*Math.floor((ordered.length-1-column)/2)
      const next=at+(k==='arrowup'?-2:2)
      cycleHero((next<0?last:next>last?column:next)-at)
    }else if(k==='arrowright'||k==='arrowleft'){
      e.preventDefault()
      const step=k==='arrowright'?1:-1
      if(e.shiftKey)turn+=step*Math.PI/12
      else cycleHero(step)
    }else if(!e.repeat){
      if(viewer.key(k))return
      const index=(pick.id===153?'qertp':'qerp').indexOf(k)
      if(index>=0)root.querySelectorAll('.skills button')[index].click()
      if(k==='/'){e.preventDefault();browse(true);return}
      if(k==='i')bio.querySelector('.recordOpen').click()
      if(k==='d')bio.querySelector('#skillDetails').click()
      if(k==='f')favorite.click()
      if(k==='v'&&!actions.hidden)actions.click()
      if(k==='u'&&!cardButton.hidden&&!teamView?.active())cardButton.click()
      if(k==='b')loadoutPick.click()
      if(k==='g')commonPick?.click()
      if(k==='h')root.querySelector('.ally')?.click()
      if(k==='l')root.querySelector('#lanePick')?.click()
      if(k==='a')arcanaPick.click()
      if(k==='s')heroStats.click()
      if(k==='x'&&library)root.querySelector('#practice').click()
      if(k==='escape')root.querySelector('.back').click()
      if(k==='enter'&&(e.target===document.body||roster.contains(e.target))){
        e.preventDefault()
        root.querySelector('.confirm button').click()
      }
    }
  }
  window.addEventListener('keydown',draftKeys)
  let entrance
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const vertical=matchMedia('(orientation: portrait)')
  function releaseHero(){
    entrance=null
    if(!model)return
    releasePreview(model)
    model=null
  }
  function dispose(){
    window.removeEventListener('keydown',draftKeys)
    revision++;observer.disconnect();rosterObserver.disconnect();renderer?.setAnimationLoop(null)
    teamView?.dispose();releaseHero();lighting?.dispose();renderer?.dispose()
  }
  root.querySelector('.back').onclick=()=>{stopSounds();dispose();home()}
  const stage=root.querySelector('.stage'),bio=root.querySelector('.bio')
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-.3,.1,50)
  camera.position.z=9
  let shadowAt=Infinity
  let renderer,model,idle,preview,played,drag,turn=0,revision=0
  try{
    renderer=new T.WebGLRenderer({antialias:settings.quality!=='eco',alpha:true})
    renderer.localClippingEnabled=true
    renderer.setPixelRatio(Math.min(settings.quality==='eco'?1:2,devicePixelRatio))
  }catch{
    renderer=canvasStage(settings.quality,settings.shadows)
  }
  const lighting=settings.shadows&&renderer.isWebGLRenderer?shadowStage(scene,renderer,settings.quality,true):null
  const stageHeight=settings.quality==='eco'?0:1.35
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    camera.right=1.65*w/h;camera.left=-camera.right;camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  const revealPick=()=>cards.get(pick).scrollIntoView({block:'nearest',inline:'nearest'})
  const rosterObserver=new ResizeObserver(revealPick)
  rosterObserver.observe(roster)
  const actions=root.querySelector('#heroActions')
  const cardButton=root.querySelector('#heroCards')
  function syncCard(){
    cardButton.hidden=!hasCards(pick.id)
    if(!cardButton.hidden)cardButton.querySelector('img').src=cardArt(pick)||art(pick)
  }
  cardButton.onclick=()=>cardPicker(dialog,pick,()=>{
    syncCard()
    if(!model&&!teamView?.active())showPortrait(pick)
  })
  let chargeUntil=0,valiantPreview=false
  const viewer=heroViewer(root,stage,actions,cycleHero,reduced,on=>{
    // A late skill download must not overwrite a manually selected rig.
    request++
    entrance?.reset();entrance=null
    preview=followUps=skillSlot=recast=null
    chargeUntil=0
    armorAt=on?performance.now():Infinity
    viewer.skill(-1)
    stopSounds()
  })
  const teamView=library?null:teamStage(root,stage,renderer,settings.quality,reduced,resize,on=>{
    request++
    entrance?.reset();entrance=null
    preview=followUps=skillSlot=recast=drag=null
    chargeUntil=0
    armorAt=shadowAt=Infinity
    hint(false)
    stopSounds()
    if(!on&&!model)showPortrait(pick)
  })
  function showPortrait(h){
    const portrait=cardArt(h)
    stage.innerHTML=`<img class="${portrait?'':'avatar'}" src="${portrait||art(h)}" alt="${h.name}">`
  }
  let showPassive
  const will={}
  const readyForm=now=>pick.id===538&&skillSlot!=null?spearCount(will,now/1000):0
  actions.onclick=()=>chooseAction(dialog,pick,playAction)
  async function playAction(action,rate=1){
    stage.focus({preventScroll:true})
    viewer.skill(-1)
    if(action==='Attack')return previewAttack()
    viewer.releaseForm()
    if(attackClips(pick.id).includes(action))return previewAttack(action)
    const token=++request
    entrance?.reset();entrance=null
    preview=followUps=skillSlot=recast=null
    chargeUntil=0
    shadowAt=armorAt=Infinity
    stopSounds()
    if(action==='Idle')return
    const n=pick.id===538?spearForms.findIndex(form=>form?.clip===action):-1
    const exitName=spearForms[n]?.exit
    const [clip,exit]=await Promise.all([motion(pick.id,action),exitName&&motion(pick.id,exitName)]).catch(()=>[])
    if(!clip||token!==request||!model||!stage.isConnected)return
    entrance=entrancePose(model,pick.id,clip,performance.now(),action,idle,rate,exit)
    entrance.manual=true
    if(n>0)sound('538-spear'+n)
    if(previewsPassive(pick.id,action,true))showPassive()
  }
  let press,attackIndex,axeExtension=0,combo=0,request=0
  let recast,skillStart=0,skillSlot=null,legacyPreview=false,suitPreview=false
  const staffReady=now=>pick.id===167&&skillSlot!=null&&now-skillStart<staffWindow*1000
  const prompt=document.createElement('span')
  prompt.className='staffPrompt'
  prompt.setAttribute('aria-hidden','true')
  function hint(staff,n=0,charge=false){
    const ready=!!(staff||n||charge),key=charge?'charge':String(n)
    if(ready===prompt.isConnected&&(!ready||prompt.dataset.form===key))return
    const form=spearForms[n]
    if(ready){
      prompt.dataset.form=key
      const icon=form?'skills/538-attack'+n:'attack'
      prompt.innerHTML=`<img alt="" src="assets/${icon}.png">${form?.name||'Strike'}<kbd>Space</kbd>`
      stage.append(prompt)
    }
    else prompt.remove()
    stage.setAttribute('aria-label',charge?'Preview Valiant Charge attack':form?'Preview '+form.name:ready?'Preview empowered staff attack':'Preview basic attack')
  }
  const formActive=id=>pick.id===id&&(viewer.held()||performance.now()>=armorAt&&performance.now()<armorAt+8000)
  async function previewAttack(action){
    const form=spearForms[readyForm(performance.now())]
    if(!action&&form)return playAction(form.clip)
    if(!action&&staffReady(performance.now()))return playAction('Atk4_2',staffRate)
    if(!action&&pick.id===105&&viewer.held())action='Atk1_Suit'
    viewer.skill(-1)
    const token=++request,sequence=attackClips(pick.id)
    const charged=!action&&pick.id===166&&performance.now()<chargeUntil
    const suit=!action&&formActive(193),legacy=!action&&formActive(537)
    const index=action?sequence.indexOf(action):combo++%sequence.length
    const clip=await motion(legacy?'legacy':pick.id,sequence[index]+(suit?'_Suit':''))
    if(token!==request||!stage.isConnected)return
    chargeUntil=0
    valiantPreview=charged
    shadowAt=Infinity;followUps=null;legacyPreview=legacy
    if(!suit&&!legacy&&!viewer.held())armorAt=Infinity
    attackIndex=index;suitPreview=suit;skillSlot=null;preview=clip;played=performance.now()
    if(previewsPassive(pick.id,sequence[index],!!action))showPassive()
    axeExtension=pick.id===129&&action?maxRageReach:0
    if(voiced.has(pick.id))sound(pick.id===537?thunderSound(index,legacy):pick.id+'-attack')
  }
  stage.onpointerdown=e=>{
    if(viewer.down(e)){drag=press=null;return}
    if(e.button!==0||drag!=null)return
    stage.setPointerCapture(e.pointerId)
    press=e;drag=e.clientX
  }
  stage.onpointerup=e=>{
    viewer.up(e)
    if(press?.pointerId===e.pointerId&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<6)previewAttack()
    press=null
  }
  stage.onpointermove=e=>{
    if(viewer.move(e)||press?.pointerId!==e.pointerId||drag==null)return
    turn+=(e.clientX-drag)*.014
    drag=e.clientX
  }
  stage.onlostpointercapture=stage.onpointercancel=e=>{
    viewer.up(e)
    if(!press||press.pointerId===e.pointerId)drag=press=null
  }
  let armorAt=Infinity,armoredIdle,followUps
  renderer.setAnimationLoop(now=>{
    if(teamView?.active())return teamView.draw(now)
    if(!model)return
    let t=(now-played)/1000
    // Carry the fractional frame into the next clip on slower devices.
    let progress=0
    const lian=pick.id===105&&skillSlot!=null&&skillSlot<3
    const hammerCombo=pick.id===117&&skillSlot===0
    const mech=pick.id===114&&skillSlot!=null
    const mechStrike=()=>mech&&(skillSlot===1?'Spell2':!skillSlot&&!followUps?.length?'Spell1_atk':null)
    const starCombo=pick.id===538&&skillSlot===2
    const yu=pick.id===174&&(skillSlot===0||skillSlot===2)
    const song=pick.id===184&&(skillSlot===0||skillSlot===2)
    // Keep Luban's last streak and Cai Yan's hit flash on screen through
    // the end of the effect without slowing or looping the attack.
    const settle=skillSlot!=null?0:pick.id===112&&attackIndex===2?.25:
      pick.id===184&&attackIndex===3?.2:0
    const valiant=pick.id===166&&skillSlot==null&&attackIndex!=null&&valiantPreview
    const excalibur=pick.id===166&&skillSlot===2
    const daji=pick.id===109&&skillSlot!=null&&skillSlot<3
    const gao=pick.id===153&&skillSlot!=null&&skillSlot<3
    const gaoSlot=()=>skillSlot===2&&!followUps?.length?3:skillSlot
    const dian=pick.id===129&&skillSlot>0&&skillSlot<3
    const halberd=pick.id===123&&skillSlot!=null&&skillSlot<3
    const wang=pick.id===152&&skillSlot!=null&&skillSlot<3
    const qiao=pick.id===106&&skillSlot!=null&&skillSlot<3
    while(preview){
      const length=(preview.rows.length-1)/preview.rate
      const approach=pick.id===167&&skillSlot===1&&followUps?.length
      const rush=pick.id===129&&skillSlot===0
      const duration=pick.id===537&&skillSlot==null&&attackIndex!=null?
        thunderDuration(length,legacyPreview,attackIndex):
        song?(skillSlot===0?hymnDuration:tuneDuration):
        valiant?chargeDuration:
        excalibur?excaliburDuration:
        daji?dajiDuration[skillSlot]:
        halberd?(skillSlot===2?(followUps?.length?leapDuration:length):halberdDuration[skillSlot]):
        gao?gaoDuration[gaoSlot()]:
        dian?dianDuration[skillSlot]:
        wang?iceDuration[skillSlot]:
        qiao?qiaoDuration[skillSlot]:
        yu?(skillSlot===0?oakDuration:yuDuration):
        lian?lianDurations[skillSlot]:
        mechStrike()?mechDurations[mechStrike()]:
        mech&&skillSlot===2?mechDurations.Spell3:
        pick.id===167&&skillSlot===1?vaultPreviewDuration(followUps.length):
        pick.id===193&&skillSlot===1?tempestPreviewDuration(followUps.length):
        rush?(followUps.length?previewRush:previewSwing):
        beamSegment(pick.id,skillSlot,followUps?.length)?.duration??weaponDuration(pick.id,skillSlot,followUps?.length)??length
      if(t<duration+settle){
        progress=t/(duration+settle)
        // Wukong's approach and Garuda's sustained barrage sample their
        // in-place loops at the original rate until the next phase begins.
        // A divide/multiply round trip can put an exact release frame
        // just before the effect starts when the clip plays at 1x.
        if(duration!==length&&!valiant&&!excalibur&&!daji&&!qiao&&!wang&&!gao&&!dian&&!halberd&&!yu&&!approach&&!rush&&!hammerCombo&&!starCombo&&!song&&!mech&&!lian&&!(pick.id===110&&skillSlot===2&&followUps?.length===1))t=progress*length
        break
      }
      preview=followUps?.shift()||null
      if(preview){played+=duration*1000;t-=duration}
      if(starCombo&&preview&&t<.15&&!document.hidden)sound('538-3')
    }
    // Frame the full axe or mech at the peak of each jump.
    const jump=mech&&skillSlot===0&&preview&&followUps?.length===0
    const windup=mech&&skillSlot===0&&preview&&followUps?.length===1
    const pull=jump?Math.min(1,Math.max(0,(1.2-t)*2)):windup?Math.min(1,Math.max(0,t*2-1.6)):0
    const aspect=camera.right/1.65
    const expanded=viewer.active()
    const opening=entrance&&!preview&&(entrance.manual||!reduced.matches)&&entrance.frame(now,aspect,
      turn+(expanded?portraitYaw[pick.id]??-.3:-.3),expanded)
    if(entrance&&!opening){
      entrance.reset()
      entrance=null
    }
    camera.position.x=opening?-opening.x:0
    const wings=model.openWing&&preview&&skillSlot===2&&
      openWings(recast?.clip??['Spell3_3','Spell3_2','Spell3_1'][followUps.length],t)
    const armored=viewer.held()||wings||now>=armorAt&&now<armorAt+8000||
      !!preview&&skillSlot!=null&&(suitPreview||legacyPreview&&skillSlot===1)
    if(pick.id===193)model.warriorAge=viewer.held()?2+(now-armorAt)/1000%7:1+(now-armorAt)/1000
    const resting=model.rest&&!armored&&!opening&&!preview&&!reduced.matches&&(shadowAt===Infinity||now>=shadowAt+4300)
    if(model.rest&&!resting)model.rest.cycle=null
    const pose=resting&&variedPose(model.rest,pick.id,'Idle',now/1000)
    const arthurField=pick.id===166&&(skillSlot===1&&t<whirl.duration||excalibur&&t<excaliburContact+seal.duration)
    const attacking=preview&&skillSlot==null&&attackIndex!=null
    const airSupport=pick.id===112&&skillSlot===2&&t<14
    const slamEnd=skillSlot===1?2.15:skillSlot===2?tremorEnd:0
    const slam=pick.id===105&&t<slamEnd
    const slamTilt=slam?(reduced.matches?1:Math.max(0,Math.min(1,t*5,(slamEnd-t)*2))):0
    // Look down onto Kaizer’s flat strokes. From the usual three-quarter
    // view the rising stroke is almost exactly edge-on.
    const sword=pick.id===193&&(attacking||preview&&skillSlot===1)
    // View the staff, axe and hammer arcs at an angle, including on Low where
    // an edge-on camera completely hides the ground rings.
    const arc=attacking&&!reduced.matches&&arcHeight(pick.id,attackIndex)
    const tilt=arc?Math.min(1,progress*9,(1-progress)*5):0
    // Soul Impact travels parallel to the floor. Low normally views it
    // edge-on, so lift the camera as the palms meet and ease back on fade.
    const soul=pick.id===109&&preview&&skillSlot===0?
      (reduced.matches?1:Math.max(0,Math.min(1,t*2.5,(1.45-t)*3))):0
    // Oak Bolt travels almost directly at the default camera. Follow
    // the draw from the side while preserving the player's manual turn.
    const oak=pick.id===174&&preview&&skillSlot===0&&!reduced.matches?
      Math.max(0,Math.min(1,(t-.15)*2.4,(oakDuration-t)*3)):0
    // Rise during Gao's windup so the flat landing blades face the
    // camera. Keep the view steady through their staggered releases.
    const bladePhase=pick.id===153&&preview&&skillSlot===2&&!reduced.matches?
      Math.max(0,Math.min(1,followUps?.length?progress:(.94-t)*2)):0
    const blades=bladePhase*bladePhase*(3-2*bladePhase)
    const crossbow=pick.id===174&&attacking&&!reduced.matches?
      Math.max(0,Math.min(1,progress*8,(1-progress)*5)):0
    const winds=pick.id===174&&skillSlot===1&&t<windsDuration
    const windTilt=winds?(reduced.matches?1:Math.max(0,Math.min(1,t*5,(windsDuration-t)*3))):0
    const goldHeight=pick.id===110?garudaHeight(skillSlot,t,stageHeight,reduced.matches):undefined
    const gold=goldHeight!=null
    const warrior=pick.id===193&&(armored||preview&&skillSlot===2)
    const landingView=halberd&&skillSlot===2&&preview
    const height=landingView?1.35:gold?goldHeight:
      sword?2.4:warrior?1.65:arc?stageHeight+(arc-stageHeight)*tilt:
      stageHeight+(2.5-stageHeight)*windTilt+(2.8-stageHeight)*soul+(2.1-stageHeight)*oak+(3.1-stageHeight)*slamTilt+(4.5-stageHeight)*blades
    if(camera.position.y!==height){
      camera.position.y=height
      camera.lookAt(camera.position.x,0,0)
    }
    const ice=pick.id===152&&icePreview(skillSlot,t)
    const atRest=!opening&&!preview&&!arthurField&&!airSupport&&!ice&&!slam&&!gold&&!winds
    const portrait=expanded||sword||atRest&&!armored
    model.rotation.y=turn+(portrait?portraitYaw[pick.id]??-.3:-.3)-.57*(oak+crossbow)
    const slot=preview||arthurField||airSupport||ice||slam||gold||winds?skillSlot:null
    const baseFrame=opening||stageFraming(pick.id,slot,t,aspect,pull,followUps?.length,attacking,vertical.matches)
    const framing=attacking?shotFraming(pick.id,attackIndex,aspect,model.rotation.y,model.scale.y,progress,baseFrame,axeExtension):baseFrame
    const zoom=framing?framing.zoom:1-.48*pull
    const rise=(framing?framing.rise:1.6*pull)-.18*blades
    if(camera.view?.enabled)camera.clearViewOffset()
    if(camera.zoom!==zoom||camera.top!==3+rise){
      // Keep the floor at the bottom of the preview as the frustum expands.
      camera.zoom=zoom
      camera.top=3+rise
      camera.bottom=-.3+rise
      camera.updateProjectionMatrix()
    }
    if(model.suit)setArmor(model,armored,viewer.held()||reduced.matches?undefined:(now-armorAt)/1000)
    const alternate=armored&&(!!model.transformed||!!model.openWing)
    const showing=preview&&(!model.transformed||legacyPreview===alternate)
    const clip=showing?preview:armored?armoredIdle:idle
    // Keep the effects on match time while fitting the casting poses.
    const kaizerCast=pick.id===193&&preview&&(skillSlot===0||skillSlot===1&&followUps.length)
    let sampleTime=song&&preview?progress*(clip.rows.length-1)/clip.rate:t
    if(preview&&lian)sampleTime=lianPose(skillSlot,t)
    if(preview&&mechStrike())sampleTime=mechPose(mechStrike(),t,clip)
    if(valiant&&preview)sampleTime=chargePose(t,clip)
    if(excalibur&&preview)sampleTime=excaliburPose(t,clip)
    if(daji&&preview)sampleTime=dajiPose(skillSlot,t,clip)
    if(halberd&&skillSlot===0&&preview)sampleTime=slashPose(t)
    if(halberd&&skillSlot===2&&preview&&followUps?.length)sampleTime=leapPose(t)
    if(gao&&preview)sampleTime=gaoCastElapsed(gaoSlot(),t,clip)
    if(wang&&preview)sampleTime=icePose(skillSlot,t,clip)
    if(qiao&&preview)sampleTime=qiaoPose(skillSlot,t,clip)
    if(yu&&preview)sampleTime=skillSlot===0?oakPose(t):yuPose(t)
    if(starCombo&&preview)sampleTime=starElapsed(followUps?.length,t,clip)
    if(pick.id===117&&skillSlot===1&&preview)sampleTime=slamPose(t,clip)
    // Attacking on landing interrupts Spell1. Only the empowered swing
    // fits the whole clip to the attack window.
    if(hammerCombo&&preview&&!followUps.length)sampleTime=hammerPose(progress)*(clip.rows.length-1)/clip.rate
    if(pick.id===193&&preview&&skillSlot===1&&!followUps.length)sampleTime=followTime(progress,suitPreview,clip)
    if(kaizerCast)sampleTime=kaizerCastTime(skillSlot,suitPreview,
      skillSlot===0?t:progress*tempestPreviewDuration(1),clip)
    if(pick.id===129&&preview&&skillSlot!=null)
      sampleTime=skillSlot===0&&!followUps.length?cleaveElapsed(t,previewSwing,clip):dianCastElapsed(skillSlot,t,clip)
    if(pose?.weight!=null)layeredPose(model,idle,model.rest.clips[pose.name],pose)
    else if(model.openWing&&viewer.held()&&preview)wingCast(model,armoredIdle,(now-armorAt)/1000,preview,t)
    else if(!opening)animate(model,pose?model.rest.clips[pose.name]:clip,pose?pose.elapsed:clip===preview?Math.max(0,sampleTime):alternate?(now-armorAt)/1000:now/1000,alternate,!!preview&&settle>0)
    if(model.dashRoot&&preview&&skillSlot===1&&!followUps.length)
      groundTempest(model.dashRoot.position,sampleTime*clip.rate,suitPreview)
    if(model.transformed&&model.lastLegacy!==alternate){
      model.lastLegacy=alternate
      bio.querySelectorAll('.skills img').forEach((img,i)=>{
        if(i<2){
          img.src='assets/skills/537-'+i+(alternate?'-legacy':'')+'.png'
          root.querySelectorAll('.viewSkills img')[i].src=img.src
        }
      })
    }
    if(pick.id===153)fadeBody(model,1-.64*Math.max(0,Math.min(1,(now-shadowAt)/1500,(4300+shadowAt-now)/500)))
    viewer.frame(camera,model,pick,aspect,now,atRest&&portrait,pose?.transition||pose)
    // Area effects can outlast the casting pose.
    const lingering=winds||starCombo||ice||slam||[166,118,106,109,110,537].includes(pick.id)||skillSlot===1&&[142,184].includes(pick.id)||airSupport||
      pick.id===114&&skillSlot===0&&followUps?.length===0&&t<slamContact+slamDuration
    const powered=staffReady(now)
    // Let the effect carry over to basic attack previews. Switching away
    // before contact must not give the next attack an enchanted weapon.
    if(pick.id===123){
      if(skillSlot===0||skillSlot===2){
        const at=skillStart+1000*(skillSlot===0?slashContact:sweepContact)
        if(now>=at)model.enchantAt=at
      }
      model.enchantAge=model.enchantAt==null?null:(now-model.enchantAt)/1000
    }
    hint(powered,readyForm(now),now<chargeUntil)
    model.showSkill?.(opening?.spear?3:preview||lingering?skillSlot:null,opening?.spear?.t??(valiant||pick.id===193&&skillSlot===1?sampleTime:t),aspect,followUps?.length,camera,progress,
      (now-skillStart)/1000,opening?.spear||recast,attacking?attackIndex:null,suitPreview,powered||!!(attacking&&valiantPreview),
      pick.id===105&&viewer.held()?(now-armorAt)/1000:null,axeExtension)
    renderer.render(scene,camera)
  })
  function showSpell(badge,key){
    badge.style.backgroundImage='url(assets/skills/common-'+key+'.png)'
    badge.title=commonSkills[key].name
    badge.setAttribute('aria-label',badge.title)
  }
  function markLane(){
    const position=positions.find(([lane])=>lane===fixedLane)
    if(position)roster.style.setProperty('--branch','url(assets/branch-'+position[1]+'.png)')
    // Move the buttons themselves so tab, arrow and swipe order agree.
    ordered=position?[...heroes].sort((a,b)=>Number(b.lane===fixedLane)-Number(a.lane===fixedLane)):heroes
    for(const hero of ordered){
      const button=cards.get(hero),recommended=hero.lane===fixedLane
      button.classList.toggle('laneMatch',recommended)
      button.title=recommended?'Recommended for '+fixedLane:''
      roster.append(button)
    }
    revealPick()
  }
  function updateTeam(){
    const allies=teamFor(assignment,pool)
    root.querySelector('.team').innerHTML='<h3><button aria-haspopup="dialog" aria-keyshortcuts="H">TEAM SETUP ▾</button></h3>'+allies.map((ally,i)=>
      `<button class="ally" style="--lane-icon:url(${laneSymbol(ally.lane,!i)})" aria-haspopup="dialog" aria-label="Edit teams · ${ally.name} · ${ally.lane}" title="Team setup (H)"><span><img src="${art(ally)}" alt="${ally.name}"><i class="draftSpell" role="img"></i></span><div>${i?ally.name:'You'}<small>${ally.lane}</small></div></button>`).join('')
    root.querySelector('.team h3 button').onclick=()=>root.querySelector('.ally').click()
    root.querySelectorAll('.ally').forEach((button,i)=>{
      button.onclick=()=>teamPicker(dialog,assignment,pool,allies[i],(next,spells,loadouts,player)=>{
        pool=next;botSpells=spells;botLoadouts=loadouts
        if(assignment.lane!==player.lane){
          assignment=player
          if(fixedLane){fixedLane=player.lane;markLane()}
          showChoice()
        }
        updateTeam()
        const targets=teamView.active()?teamView.slots:root.querySelectorAll('.ally')
        targets[i].focus({preventScroll:true})
      },botSpells,settings,botLoadouts)
    })
    const spells=allies.map((ally,i)=>i?selectedSpell(ally,botSpells):current())
    root.querySelectorAll('.draftSpell').forEach((badge,i)=>showSpell(badge,spells[i]))
    teamView.refresh(allies,spells)
    const lane=bio.querySelector('#lanePick')
    lane.textContent=assignment.lane+' ▾'
    lane.title=fixedLane?'Keep lane enabled · Change lane (L)':'Choose lane (L)'
    lane.classList.toggle('fixedLane',!!fixedLane)
    lane.onclick=()=>lanePicker(dialog,pick,assignment.lane,pool,settings,(name,keep,next)=>{
      if(next)pool=next
      fixedLane=keep?name:''
      markLane()
      assignment=assigned(pick,name)
      updateTeam();showChoice()
    },!!fixedLane,botSpells)
  }
  async function select(h){
    hint(false)
    if(assignment.id!==h.id)assignment=assigned(h,fixedLane)
    const token=++revision,selection=++request
    chargeUntil=0
    skillSlot=null;legacyPreview=false;shadowAt=Infinity;combo=0;followUps=null;armorAt=Infinity;pick=h;markFavorites();showChoice();syncCard();turn=0;preview=null
    for(const [hero,b] of cards)b.setAttribute('aria-pressed',hero===pick)
    revealPick()
    if(library)root.querySelector('.team').innerHTML=
      `<h3>BASE STATS</h3><div class="stats">Health <b>${h.hp}</b>Attack <b>${h.atk}</b>Mana <b>${h.mana||'—'}</b>Range <b>${h.range>5?'Ranged':'Melee'}</b></div>`
    const [passive,effect]=passives[h.id]
    const skills=h.id===153?[...h.skills,['Shadow',24,shadowInfo]]:h.skills
    bio.innerHTML=`<h1 class="${h.name.length>10?'long':''}"><button class="recordOpen" aria-haspopup="dialog" aria-keyshortcuts="I" title="Your record (I)" aria-label="Your record with ${h.name}">${h.name}</button></h1><div class="role">${h.role} &nbsp; · &nbsp; ${library?h.lane:'<button id="lanePick" aria-keyshortcuts="L" aria-haspopup="dialog" title="Choose lane (L)"></button>'}</div><div class="skills">${skills.map(([name],i)=>`<button title="${name}" aria-label="${name}" aria-keyshortcuts="${'QERT'[i]}">${skillIcon(h,i)}</button>`).join('')}<button class="passive" aria-keyshortcuts="P" title="Passive · ${passive}" aria-label="Passive · ${passive}">${passiveIcon(h)}</button></div><div id="description" aria-live="polite"></div>`
    if(!library)updateTeam()
    bio.querySelector('.recordOpen').onclick=()=>showPlayerRecord(dialog,assignment,settings,
      library?null:()=>bio.querySelector('#lanePick').click())
    const buttons=bio.querySelectorAll('.skills button')
    function info(i){
      const [name,cd,desc]=skills[i]||[passive,null,effect]
      const detail=i===skills.length?'Passive':cd+'s base'+(i<3&&h.mana?' · '+h.cost[i]+' MP':'')
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
      bio.querySelector('#description').innerHTML=`<button id="skillDetails" aria-haspopup="dialog" aria-keyshortcuts="D" title="Skill details (D)"><b>${name}</b><small>${detail}</small> ›</button><p>${desc}</p>`
      bio.querySelector('#skillDetails').onclick=()=>showSkillPreview(dialog,h,i,settings,save,library?drill=>{
        dialog.close()
        chooseOpponent(dialog,pick,current(),(b,enemy,spell)=>launch(b,enemy,spell,drill))
      }:undefined)
      bio.querySelector('#description').scrollTop=0
    }
    // Update the details without triggering the passive button's stop action.
    showPassive=()=>info(skills.length)
    info(0)
    viewer.select(h,buttons)
    buttons.forEach((b,i)=>b.onclick=async()=>{
      if(i>=2)viewer.releaseForm()
      const job=++request
      entrance?.reset();entrance=null
      info(i)
      viewer.skill(i)
      stopSounds()
      shadowAt=i===3&&h.id===153?performance.now():Infinity
      if(i>=3){
        if(h.id===123&&model)model.enchantAt=performance.now()
        skillSlot=null;preview=followUps=null;armorAt=Infinity
        sound('button')
        return
      }
      const suit=i<2&&formActive(193),legacy=i<2&&formActive(537)
      const again=i===2&&skillSlot===2&&!recast&&previewRecast(h.id,(performance.now()-skillStart)/1000)
      sound(again&&h.id===538?'538-3':legacy?'537-legacy-'+i:skillAudio(h.id)?h.id+'-'+i:'select')
      const sequence=again?[again.clip]:previewClips(h,i,suit)
      const [clip,...follow]=await Promise.all(sequence.map(a=>motion(legacy?'legacy':h.id,a)))
      if(job===request&&token===revision&&b.getAttribute('aria-pressed')==='true'){
        followUps=follow.length?follow:null
        if(skillSlot==null)will.stacks=0
        recast=again;skillSlot=i;preview=clip;skillStart=played=performance.now()
        if(h.id===166&&i===0)chargeUntil=played+chargeWindow*1000
        if(h.id===538)gainWill(will,played/1000)
        legacyPreview=legacy;suitPreview=suit
        if(!suit&&!legacy&&!viewer.held())armorAt=again?Infinity:i!==2?Infinity:h.id===193?played+1000:h.id===537?played+1500:Infinity
      }
    })
    releaseHero()
    actions.hidden=true
    stage.setAttribute('aria-busy','true')
    if(!teamView?.active())showPortrait(h)
    try{
      const show=loadEntrance(h.id,reduced.matches||teamView?.active())
      const [body,clip,suitIdle]=await Promise.all([loadActor(h.id,settings.quality,!!renderer.isWebGLRenderer,true),motion(h.id,'Idle'),h.id===193||h.id===105?motion(h.id,'Idle_Suit'):h.id===537?motion('legacy','Idle'):h.id===110?motion(110,'Spell3_2'):null])
      if(revision!==token){releasePreview(body);return}
      model=body;idle=clip;armoredIdle=suitIdle
      if(!reduced.matches&&restClips(h.id,'Idle').length){
        body.rest={clips:{Idle:clip},anticipate:.3}
        for(const key of restClips(h.id,'Idle'))motion(h.id,key).then(rest=>{
          body.rest.clips[key]=rest
        }).catch(console.warn)
      }
      model.scale.multiplyScalar(previewScale(h.id))
      lightBody(model,settings.quality)
      scene.add(model)
      stageEffects(body,h.id,settings.quality).then(draw=>{body.showSkill=draw}).catch(console.warn)
      if(!teamView?.active())stage.replaceChildren(renderer.domElement)
      actions.hidden=false
      viewer.ready(true)
      stage.setAttribute('aria-busy','false')
      if(show)show.then(entry=>{
        if(entry&&revision===token&&request===selection&&!reduced.matches)
          entrance=entrancePose(body,h.id,entry,performance.now())
      })
      return
    }catch(e){console.error(e)}
    if(revision===token)stage.setAttribute('aria-busy','false')
  }
  for(const [h,b] of cards)b.onclick=()=>{
    stopSounds()
    sound([105,142,169].includes(h.id)?h.id+'-select':'select')
    speaker(h.id,settings)('select')
    select(h)
  }
  if(fixedLane)markLane()
  select(pick)
  if(!practice)root.querySelector('.confirm button').onclick=e=>{
    if(library){stopSounds();sound('select');dispose();draft();return}
    launch(e.currentTarget)
  }
  if(library)root.querySelector('#practice').onclick=()=>chooseOpponent(dialog,pick,current(),launch)
  async function launch(b,opponent,spell=current(),drill){
    stopSounds();sound('select')
    b.disabled=true;b.textContent='Loading…'
    try{
      const {start}=await import('./battle.js')
      if(!b.isConnected||opponent&&!dialog.open)return
      dialog.close()
      dispose()
      start(root,dialog,assignment,last=>{
        if(opponent&&last)pick=heroes.find(h=>h.id===last.id)
        draft(!!opponent,practice?{pick,practice}:undefined)
      },spell,pool,home,botSpells,level,botLoadouts,opponent,null,drill)
    }catch(err){console.error(err);b.textContent='Retry';b.disabled=false}
  }
}
home()
