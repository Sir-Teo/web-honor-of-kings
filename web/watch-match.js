import {placeSightPin} from './vision-pin.js'
import {field} from './field.js'
import {defeatVisible} from './vision.js'
import {soundRecorder} from './sound-recording.js'
import {replayAudio} from './replay-audio.js'
import {actorIcon,bannerFeed} from './objective-banners.js'
import {watchGame,observerView,actionHero} from './watch-game.js'
import {matchClock,tickRate,secondsLeft} from './match-clock.js'
import {art,skillImage} from './heroes.js'
import {skillForm,skillTitle} from './skill-form.js'
import {commonSkills} from './common.js'
import {time} from './match-ui.js'
import {items,wealth} from './equipment.js'
import {teamGold,showGoldLead} from './economy.js'
import {matchWakeLock} from './display.js'

const sides=['Blue','Red']
const key=i=>(i+1)%10
const kda=u=>[u.kills,u.deaths,u.assists].join(' / ')
const compact=n=>n<1000?n:(n/1000).toFixed(1)+'k'
const coins=new Intl.NumberFormat('en-US')
const rateOptions=[1,2,4,8,.5]
function write(node,value){
  if(node.textContent!==String(value))node.textContent=value
}
function roster(g,team){
  return `<section class="watchTeam" aria-label="${sides[team]} team" data-team="${team}">${g.heroes.map((u,i)=>
    team!==u.team?'':`<button title="${u.hero.name} (${key(i)})" aria-label="Follow ${u.hero.name}" aria-keyshortcuts="${key(i)}" data-follow="${i}">
    <img src="${art(u.hero)}" alt=""><b></b><small></small><i></i></button>`).join('')}</section>`
}
function stats(g){
  const gold=teamGold(g)
  return sides.map((name,team)=>{
    const members=g.heroes.filter(u=>u.team===team)
    const towers=g.defenses.filter(d=>d.kind==='tower'&&d.team!==team&&!d.hp).length
    return `<section data-team="${team}"><h3>${name} · ${g.score[team]} kills <small>${towers} towers · ${gold[team].toLocaleString('en-US')} gold</small></h3>
      ${members.map(u=>`<button data-observe="${g.heroes.indexOf(u)}">
      <img src="${art(u.hero)}" alt=""><span>${u.hero.name}<small>Lv. ${u.level} · ${u.hero.lane}</small></span>
      <span>${kda(u)}<small>${wealth(u).toLocaleString('en-US')} gold</small></span>
      <span class="watchGear">${u.bag.map(i=>`<img src="${items[i].icon}" alt="${items[i].name}" title="${items[i].name}">`).join('')}</span>
      </button>`).join('')}</section>`
  }).join('')
}

export async function watchMatch(root,dialog,setup,back){
  const g=watchGame(setup),scene=observerView(g)
  const controller=new AbortController(),{signal}=controller
  const clock=matchClock()
  const awake=matchWakeLock(navigator.wakeLock)
  const cues=[]
  const sources=g.settings.sound?soundRecorder(g,cues):null
  const mixer=sources&&replayAudio(cues,g.settings,undefined,true)
  root.className='watchMatch'
  root.innerHTML=`<canvas data-layer="world"></canvas><canvas data-layer="overlay"></canvas>
    <canvas data-layer="mini" width="240" height="240" aria-label="Pan on the minimap"></canvas>
    <canvas hidden data-layer="aimInset" width="350" height="210"></canvas>
    <div class="watchPin" hidden></div>
    <div class="watchHUD" hidden>
      <button class="watchScore" aria-keyshortcuts="S" title="Scoreboard (S)" aria-label="Scoreboard" aria-haspopup="dialog">
        <span data-team="0"><small></small><b></b></span>
        <strong class="watchClock"><time></time><em></em></strong>
        <span data-team="1"><small></small><b></b></span>
      </button>
      <button class="watchVision" aria-keyshortcuts="V" title="Cycle vision (V)" aria-label="Vision: Both teams">
        <img src="assets/stealth-visible.png" alt=""><span>Both</span>
      </button>
      <div class="watchFeed" role="status" hidden></div>
      ${roster(g,0)}${roster(g,1)}
      <section class="watchDeck">
        <button class="watchFocus" aria-label="Center on hero" title="Center on hero (Home)" aria-keyshortcuts="Home">
          <span><strong></strong><small></small></span>
          <span class="watchKit"><span class="watchStamp" hidden></span><span class="watchSkills">${'<i><img alt=""><b></b></i>'.repeat(4)}</span></span>
        </button>
        <div class="watchActions">
          <button class="watchAuto" aria-keyshortcuts="A" title="Automatically follow fights (A)" aria-pressed="false"><img src="assets/watch-camera.png" alt="">Auto</button>
          <button class="watchPause" aria-keyshortcuts="Space"></button>
          <button class="watchStep" aria-keyshortcuts="." title="Pause and advance 1/30 s (.)">Step</button>
          <button class="watchRate" aria-keyshortcuts="X" title="Playback speed (X)">1×</button>
        </div>
      </section>
      <button class="watchResult" hidden></button>
    </div>
    <div class="watchLoading"><div><h2>Watch 5v5</h2><p>Ten bots · ${g.difficulty} AI · No match record</p>
      <progress max="100" aria-label="Loading battlefield"></progress></div></div>
    <button class="watchExit" aria-keyshortcuts="Escape" title="Return to Hero Selection (Esc)">‹ Draft</button>`
  const $=s=>root.querySelector(s)
  const exit=$('.watchExit'),loading=$('.watchLoading'),progress=$('progress')
  const world=$('[data-layer=world]'),overlay=$('[data-layer=overlay]'),mini=$('[data-layer=mini]')
  const feed=$('.watchFeed'),nextEvent=bannerFeed(g)
  let lastEvent
  function announce(){
    const event=nextEvent()
    if(lastEvent===event)return
    lastEvent=event
    feed.hidden=!event
    view.invalidateHud()
    if(!event)return
    const {team,by}=event.event||event
    const icon=actorIcon(by,team)
    const actor=g.heroes.find(u=>u.hero.name===by&&u.team===team)
    const src=icon?'assets/'+icon+'.png':actor&&art(actor.hero)
    const label=event.fallen?'Ace':event.icon?.startsWith('notify-tower')?'Tower down':event.title
    const victim=event.victim?art(event.victim):event.icon?'assets/'+event.icon+'.png':null
    feed.dataset.team=team
    feed.innerHTML=(src?'<img src="'+src+'" alt="'+by+'">':'')+'<strong>'+label+'</strong>'+
      (victim?'<img src="'+victim+'" alt="'+(event.victim?.name??event.detail)+'">':'')
  }
  const buttons=[...root.querySelectorAll('[data-follow]')]
  const score=$('.watchScore'),focus=$('.watchFocus'),skills=[...focus.querySelectorAll('i')]
  const lead=$('.watchClock em')
  const auto=$('.watchAuto'),pause=$('.watchPause'),rate=$('.watchRate'),step=$('.watchStep')
  const result=$('.watchResult'),vision=$('.watchVision')
  const pin=$('.watchPin'),stamp=$('.watchStamp')
  const hold={x:g.player.x,y:g.player.y}
  function unseen(u){
    if(scene.visionTeam==null||u.team===scene.visionTeam)return false
    return u.hp?scene.concealed(u):!defeatVisible(scene,u.defeat)
  }
  function lastLabel(u){
    const p=scene.sighting(u)
    return p?'Last seen at '+time(p.at):'Out of sight'
  }
  let view,request,previous,paused=false,speed=0,selected=g.player,nextCut=0,automatic=false,point
  let drag=null,miniBox=null,fieldDrag=null,failed=false,graphicsLost=false,nextHud=0
  function clearDrags(){
    drag=miniBox=null
    if(fieldDrag){
      fieldDrag=null
      overlay.classList.remove('panning')
    }
  }
  function syncAwake(){
    if(!paused&&!graphicsLost&&!dialog.open&&!document.hidden&&g.winner==null&&g.settings.keepAwake)awake.start()
    else awake.stop()
  }
  function close(){
    clearDrags()
    awake.stop()
    controller.abort()
    cancelAnimationFrame(request)
    mixer?.stop()
    sources?.finish()
    scene.onReplayAsset=null
    view?.dispose()
    if(dialog.open)dialog.close()
  }
  exit.onclick=()=>{close();back()}
  function fail(e){
    if(signal.aborted||failed)return
    failed=true
    clearDrags()
    awake.stop()
    mixer?.stop()
    console.error(e)
    cancelAnimationFrame(request)
    loading.hidden=false
    loading.innerHTML='<div><h2>Battlefield unavailable</h2><p>Return to the draft to try again.</p></div>'
  }
  function updateClock(){
    mixer?.stop()
    clock.reset()
    previous=null
    nextHud=0
    const finished=g.winner!=null
    pause.disabled=finished||graphicsLost
    step.disabled=finished||graphicsLost
    write(pause,graphicsLost?'Restoring…':paused?'Play':'Pause')
    pause.title=graphicsLost?'Waiting for the browser to restore graphics':(paused?'Play':'Pause')+' (Space)'
    write(rate,rateOptions[speed]+'×')
    syncAwake()
    schedule()
  }
  function choose(u){
    if(u!==selected&&unseen(u)&&!scene.sighting(u))return
    automatic=false
    point=null
    selected=u
    nextHud=0
    if(!unseen(u))Object.assign(hold,{x:u.x,y:u.y})
    auto.setAttribute('aria-pressed','false')
    schedule()
  }
  function scoreboard(){
    if(!view||dialog.open||failed)return
    clearDrags()
    const finished=g.winner!=null
    dialog.innerHTML=`<section class="watchBoard"><header><h2>${finished?sides[g.winner]+' victory':'Watch 5v5'} · ${time(g.time)}</h2>
      <button autofocus aria-label="Close scoreboard">×</button></header>
      <div>${stats(g)}</div><footer><small>Ten bots · ${g.difficulty} AI · No match record</small>
      ${finished?'<button class="watchAgain">Watch again</button>':''}<button class="gold">${finished?'Draft':'Back'}</button></footer></section>`
    const done=()=>dialog.close()
    dialog.querySelector('header button').onclick=done
    dialog.querySelector('.gold').onclick=finished?exit.onclick:done
    for(const b of dialog.querySelectorAll('[data-observe]')){
      const u=g.heroes[b.dataset.observe]
      if(unseen(u)){
        b.disabled=!scene.sighting(u)
        b.title=lastLabel(u)
      }
      b.onclick=()=>{choose(u);done()}
    }
    if(finished)dialog.querySelector('.watchAgain').onclick=()=>{close();watchMatch(root,dialog,setup,back)}
    dialog.addEventListener('close',()=>{updateClock();score.focus({preventScroll:true})},{once:true,signal})
    mixer?.stop()
    awake.stop()
    dialog.showModal()
  }
  function show(now=performance.now(),force=false){
    const u=selected,lost=unseen(u),spot=lost&&scene.sighting(u)
    placeSightPin(view,pin,point?null:spot)
    if(!force&&now<nextHud)return
    nextHud=now+100
    const t=g.time
    const clock=paused&&g.winner==null?time(t)+'.'+String(Math.floor((t+1e-8)*100)%100).padStart(2,'0'):time(t)
    write(score.querySelector('time'),clock)
    const gold=teamGold(g)
    const margin=showGoldLead(lead,gold)
    for(const team of [0,1]){
      const node=score.children[team*2]
      write(node.firstChild,coins.format(gold[team]))
      write(node.lastChild,g.score[team])
    }
    const description=clock+'. '+sides.map((side,i)=>side+' '+g.score[i]+' kills, '+coins.format(gold[i])+' gold').join('. ')+'. Gold lead '+margin
    if(score.getAttribute('aria-description')!==description)score.setAttribute('aria-description',description)
    for(const [i,b] of buttons.entries()){
      const h=g.heroes[i],active=h===selected&&!point
      const hidden=unseen(h)
      const seenAt=hidden?scene.sighting(h)?.at:null
      if(b.classList.contains('missing')!==hidden||b.seenAt!==seenAt){
        b.seenAt=seenAt
        b.classList.toggle('missing',hidden)
        b.disabled=hidden&&seenAt==null
        b.title=hidden?h.hero.name+' · '+lastLabel(h):h.hero.name+' ('+key(i)+')'
        b.setAttribute('aria-label',hidden?b.title:'Follow '+h.hero.name)
      }
      b.classList.toggle('down',!h.hp)
      if(b.getAttribute('aria-pressed')!==String(active))b.setAttribute('aria-pressed',active)
      const pct=Math.ceil(h.hp*100/h.max)+'%'
      if(b.lastChild.style.width!==pct)b.lastChild.style.width=pct
      write(b.querySelector('b'),h.hp?'':secondsLeft(h.deadUntil,t))
      write(b.querySelector('small'),h.level)
    }
    if(focus.dataset.team!==String(u.team))focus.dataset.team=u.team
    write(focus.querySelector('strong'),u.hero.name)
    focus.classList.toggle('outOfSight',lost)
    write(focus.querySelector('small'),point?'Resume follow':lost?'Out of sight':!u.hp?'Respawn · '+secondsLeft(u.deadUntil,t)+'s':
      u.recall?'Recall · '+secondsLeft(u.recall,t)+'s':kda(u)+' · '+compact(wealth(u)))
    stamp.hidden=!lost
    if(lost){
      write(stamp,spot?'Last seen '+time(spot.at):'No sighting')
      return
    }
    skills.forEach((slot,i)=>{
      const img=slot.firstChild,form=i===3?null:skillForm(u,i,t)
      const src=i===3?'assets/skills/common-'+u.common+'.png':skillImage(u.hero,i,form)
      if(img.getAttribute('src')!==src)img.src=src
      const name=i===3?commonSkills[u.common].name:skillTitle(u.hero,i,form)
      if(slot.title!==name)slot.title=img.alt=name
      const remaining=secondsLeft(i===3?u.commonReady:u.cd[i],t)
      write(slot.lastChild,i<3&&!u.ranks[i]?'–':form?.mode?'':remaining||'')
    })
  }
  function schedule(){
    if(!request&&!signal.aborted&&!failed&&!graphicsLost&&view&&!dialog.open&&!document.hidden)
      request=requestAnimationFrame(frame)
  }
  function tick(){
    view.captureStep()
    g.tick(1/tickRate)
    scene.observe()
    sources?.capture()
    if(automatic&&(g.time>=nextCut||!selected.hp&&g.heroes.some(h=>h.hp&&(scene.visionTeam==null||h.team===scene.visionTeam)))){
      const target=actionHero(g,selected,scene.visionTeam)
      nextCut=g.time+(target===selected ? .5 : 4)
      if(target!==selected)nextHud=0
      selected=target
    }
  }
  function loseContext(){
    if(signal.aborted||failed)return
    graphicsLost=true
    clearDrags()
    cancelAnimationFrame(request)
    request=0
    if(g.winner==null)paused=true
    updateClock()
  }
  function frame(now){
    request=0
    if(document.hidden||dialog.open||signal.aborted||failed||graphicsLost)return
    try{
      if(view.contextLost()){loseContext();return}
      const delta=previous==null?0:Math.max(0,(now-previous)/1000)
      previous=now
      const {steps,remainder}=clock.advance(paused?0:delta*rateOptions[speed])
      const start=performance.now()
      for(let i=0;i<steps&&g.winner==null;i++)tick()
      clock.measured(steps,performance.now()-start)
      announce()
      // An enemy can disappear into fog during a manual follow. Hold the
      // last known position until sight returns, even through a respawn.
      const lost=unseen(selected)
      if(!lost)Object.assign(hold,{x:selected.x,y:selected.y})
      scene.input.spectator=lost?null:selected
      scene.input.camera=point||(lost?scene.sighting(selected)??hold:{x:selected.x,y:selected.y,origin:selected})
      view.positionCamera(delta,null,false,paused?undefined:remainder)
      mixer?.update(g.time,paused||g.winner!=null?0:rateOptions[speed],point||lost?null:selected,scene.audioView,scene.visionTeam)
      show(now,paused||g.winner!=null)
      view.render()
      if(g.winner!=null){
        if(result.hidden){
          result.hidden=false
          write(result,sides[g.winner]+' victory · Results')
          pause.disabled=rate.disabled=step.disabled=auto.disabled=true
          awake.stop()
          scoreboard()
        }
      }else if(!paused)schedule()
    }catch(e){fail(e)}
  }
  score.onclick=result.onclick=scoreboard
  pause.onclick=()=>{if(graphicsLost)return;paused=!paused;updateClock()}
  step.onclick=()=>{if(graphicsLost)return;paused=true;tick();updateClock()}
  rate.onclick=()=>{speed=(speed+1)%rateOptions.length;updateClock()}
  auto.onclick=()=>{
    if(automatic){choose(selected);return}
    point=null
    automatic=true
    nextCut=g.time+3
    nextHud=0
    selected=actionHero(g,selected,scene.visionTeam)
    auto.setAttribute('aria-pressed','true')
    schedule()
  }
  vision.onclick=()=>{
    const team=scene.visionTeam==null?0:scene.visionTeam===0?1:null
    scene.setVision(team)
    const label=team==null?'Both':sides[team]
    vision.dataset.team=team??''
    vision.lastElementChild.textContent=label
    vision.setAttribute('aria-label','Vision: '+label+(team==null?' teams':' team'))
    if(automatic){
      selected=actionHero(g,selected,team)
      nextCut=g.time+3
    }
    nextHud=0
    view.invalidateHud()
    schedule()
  }
  focus.onclick=()=>choose(selected)
  buttons.forEach((b,i)=>b.onclick=()=>choose(g.heroes[i]))
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
  function pan(e){
    const box=miniBox??mini.getBoundingClientRect()
    choose(selected)
    point={x:clamp(100*(e.clientX-box.left)/box.width,0,100),y:clamp(100*(e.clientY-box.top)/box.height,0,100)}
  }
  mini.onpointerdown=e=>{
    if(drag!=null||e.button!==0)return
    clearDrags()
    try{mini.setPointerCapture(e.pointerId)}catch{}
    drag=e.pointerId
    miniBox=mini.getBoundingClientRect()
    pan(e)
  }
  mini.onpointermove=e=>{if(e.pointerId===drag)pan(e)}
  mini.onpointerup=mini.onpointercancel=mini.onlostpointercapture=e=>{
    if(e.pointerId===drag){drag=null;miniBox=null}
  }
  overlay.onpointerdown=e=>{
    if(fieldDrag||drag!=null||e.button!==0||!view)return
    try{overlay.setPointerCapture(e.pointerId)}catch{}
    fieldDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  }
  overlay.onpointermove=e=>{
    if(fieldDrag?.id!==e.pointerId||!view)return
    if(!fieldDrag.moved&&Math.hypot(e.clientX-fieldDrag.x,e.clientY-fieldDrag.y)<6)return
    if(!fieldDrag.moved){
      fieldDrag.moved=true
      overlay.classList.add('panning')
      const center=view.cameraCenter()
      choose(selected)
      point={x:center.x,y:center.y}
    }
    const start=view.groundOffset(fieldDrag.x,fieldDrag.y)
    const end=view.groundOffset(e.clientX,e.clientY)
    const {width,height}=view.cameraSpan
    point.x=clamp(point.x+start.x-end.x,width/2,100-width/2)
    point.y=clamp(point.y+start.y-end.y,height/2,100-height/2)
    fieldDrag.x=e.clientX;fieldDrag.y=e.clientY
    schedule()
  }
  overlay.onpointerup=overlay.onpointercancel=overlay.onlostpointercapture=e=>{
    if(fieldDrag?.id===e.pointerId){
      fieldDrag=null
      overlay.classList.remove('panning')
    }
  }
  world.addEventListener('webglcontextlost',loseContext,{signal})
  world.addEventListener('webglcontextrestored',()=>{
    if(!graphicsLost||signal.aborted||failed)return
    graphicsLost=false
    view?.resize()
    view?.render()
    updateClock()
  },{signal})
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return
    const k=e.key.toLowerCase()
    if(dialog.open)return
    const control=k==='escape'?exit:!view||failed?null:/^[0-9]$/.test(k)?buttons[(Number(k)+9)%10]:
      {' ':pause,'.':step,x:rate,a:auto,v:vision,home:focus,s:score}[k]
    if(!control)return
    e.preventDefault()
    if(!e.repeat||control===step)control.click()
  },{signal})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      clearDrags()
      if(view&&g.winner==null)paused=true
    }
    updateClock()
  },{signal})
  try{
    view=await field(root,scene,n=>{progress.value=n},undefined,signal)
    if(signal.aborted)return
    const resize=new ResizeObserver(()=>{miniBox=null;view.resize();schedule()})
    resize.observe(root)
    signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
    scene.onReplayAsset=schedule
    loading.hidden=true
    $('.watchHUD').hidden=false
    view.invalidateHud()
    if(view.contextLost())loseContext()
    else updateClock()
  }catch(e){fail(e)}
}
