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

const sides=['Blue','Red']
const key=i=>(i+1)%10
const kda=u=>[u.kills,u.deaths,u.assists].join(' / ')
const compact=n=>n<1000?n:(n/1000).toFixed(1)+'k'
const rateOptions=[1,2,4,8,.5]
function write(node,value){
  if(node.textContent!==String(value))node.textContent=value
}
function roster(g,team){
  return `<section class="watchTeam" aria-label="${sides[team]} team" data-team="${team}">${g.heroes.map((u,i)=>
    team!==u.team?'':`<button title="${u.hero.name} (${key(i)})" aria-label="Follow ${u.hero.name}" aria-keyshortcuts="${key(i)}" data-follow="${i}">
    <img src="${art(u.hero)}" alt=""><b></b><small></small><i></i></button>`).join('')}</section>`
}
function side(g,team){
  const members=g.heroes.filter(u=>u.team===team)
  return {members,gold:members.reduce((n,u)=>n+wealth(u),0),
    towers:g.defenses.filter(d=>d.kind==='tower'&&d.team!==team&&!d.hp).length}
}

function stats(g){
  return sides.map((name,team)=>{
    const {members,gold,towers}=side(g,team)
    return `<section data-team="${team}"><h3>${name} · ${g.score[team]} kills <small>${towers} towers · ${gold.toLocaleString('en-US')} gold</small></h3>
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
        <span data-team="0"><small></small><b></b></span><time></time><span data-team="1"><small></small><b></b></span>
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
  const exit=$('.watchExit'),loading=$('.watchLoading'),progress=$('progress'),mini=$('[data-layer=mini]')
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
  let view,request,previous,paused=false,speed=0,selected=g.player,nextCut=0,automatic=false,point,drag,failed=false
  function close(){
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
    write(pause,paused?'Play':'Pause')
    pause.title=(paused?'Play':'Pause')+' (Space)'
    write(rate,rateOptions[speed]+'×')
    schedule()
  }
  function choose(u){
    if(u!==selected&&unseen(u)&&!scene.sighting(u))return
    automatic=false
    point=null
    selected=u
    if(!unseen(u))Object.assign(hold,{x:u.x,y:u.y})
    auto.setAttribute('aria-pressed','false')
    schedule()
  }
  function scoreboard(){
    if(!view||dialog.open||failed)return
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
    dialog.showModal()
  }
  function show(){
    const t=g.time
    write(score.querySelector('time'),paused&&g.winner==null?time(t)+'.'+String(Math.floor((t+1e-8)*100)%100).padStart(2,'0'):time(t))
    for(const team of [0,1]){
      const node=score.children[team*2]
      write(node.firstChild,compact(side(g,team).gold))
      write(node.lastChild,g.score[team])
    }
    for(const [i,b] of buttons.entries()){
      const u=g.heroes[i],active=u===selected&&!point
      const hidden=unseen(u)
      const seenAt=hidden?scene.sighting(u)?.at:null
      if(b.classList.contains('missing')!==hidden||b.seenAt!==seenAt){
        b.seenAt=seenAt
        b.classList.toggle('missing',hidden)
        b.disabled=hidden&&seenAt==null
        b.title=hidden?u.hero.name+' · '+lastLabel(u):u.hero.name+' ('+key(i)+')'
        b.setAttribute('aria-label',hidden?b.title:'Follow '+u.hero.name)
      }
      b.classList.toggle('down',!u.hp)
      if(b.getAttribute('aria-pressed')!==String(active))b.setAttribute('aria-pressed',active)
      const pct=Math.ceil(u.hp*100/u.max)+'%'
      if(b.lastChild.style.width!==pct)b.lastChild.style.width=pct
      write(b.querySelector('b'),u.hp?'':secondsLeft(u.deadUntil,t))
      write(b.querySelector('small'),u.level)
    }
    const u=selected
    if(focus.dataset.team!==String(u.team))focus.dataset.team=u.team
    write(focus.querySelector('strong'),u.hero.name)
    const lost=unseen(u)
    focus.classList.toggle('outOfSight',lost)
    write(focus.querySelector('small'),point?'Resume follow':lost?'Out of sight':!u.hp?'Respawn · '+secondsLeft(u.deadUntil,t)+'s':
      u.recall?'Recall · '+secondsLeft(u.recall,t)+'s':kda(u)+' · '+compact(wealth(u)))
    const spot=lost&&scene.sighting(u)
    stamp.hidden=!lost
    placeSightPin(view,pin,point?null:spot)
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
    if(!request&&!signal.aborted&&!failed&&view&&!dialog.open&&!document.hidden)request=requestAnimationFrame(frame)
  }
  function tick(){
    view.captureStep()
    g.tick(1/tickRate)
    scene.observe()
    sources?.capture()
    if(automatic&&(g.time>=nextCut||!selected.hp&&g.heroes.some(h=>h.hp&&(scene.visionTeam==null||h.team===scene.visionTeam)))){
      const target=actionHero(g,selected,scene.visionTeam)
      nextCut=g.time+(target===selected ? .5 : 4)
      selected=target
    }
  }
  function frame(now){
    request=0
    if(document.hidden||dialog.open||signal.aborted||failed)return
    try{
      if(view.contextLost())throw Error('Graphics context lost')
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
      show()
      view.render()
      if(g.winner!=null){
        if(result.hidden){
          result.hidden=false
          write(result,sides[g.winner]+' victory · Results')
          pause.disabled=rate.disabled=step.disabled=auto.disabled=true
          scoreboard()
        }
      }else if(!paused)schedule()
    }catch(e){fail(e)}
  }
  score.onclick=result.onclick=scoreboard
  pause.onclick=()=>{paused=!paused;updateClock()}
  step.onclick=()=>{paused=true;tick();updateClock()}
  rate.onclick=()=>{speed=(speed+1)%rateOptions.length;updateClock()}
  auto.onclick=()=>{
    if(automatic){choose(selected);return}
    point=null
    automatic=true
    nextCut=g.time+3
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
    view.invalidateHud()
    schedule()
  }
  focus.onclick=()=>choose(selected)
  buttons.forEach((b,i)=>b.onclick=()=>choose(g.heroes[i]))
  function pan(e){
    const box=mini.getBoundingClientRect()
    const clamp=n=>Math.min(100,Math.max(0,100*n))
    choose(selected)
    point={x:clamp((e.clientX-box.left)/box.width),y:clamp((e.clientY-box.top)/box.height)}
  }
  mini.onpointerdown=e=>{
    if(drag!=null||e.button!==0)return
    mini.setPointerCapture(e.pointerId)
    drag=e.pointerId
    pan(e)
  }
  mini.onpointermove=e=>{if(e.pointerId===drag)pan(e)}
  mini.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null}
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
    if(document.hidden&&view&&g.winner==null)paused=true
    updateClock()
  },{signal})
  try{
    view=await field(root,scene,n=>{progress.value=n},undefined,signal)
    if(signal.aborted)return
    const resize=new ResizeObserver(()=>{view.resize();schedule()})
    resize.observe(root)
    signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
    scene.onReplayAsset=schedule
    loading.hidden=true
    $('.watchHUD').hidden=false
    view.invalidateHud()
    updateClock()
  }catch(e){fail(e)}
}
