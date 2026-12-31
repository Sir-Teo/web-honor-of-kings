import {dewEvents,paintRecordedDew} from './dew-recording.js'
import {makeSpirits} from './vision-spirit.js'
import {restoreSpirits,spiritEvents} from './spirit-recording.js'
import {laneNames} from './shadow.js'
import {shadowPathsAt} from './shadow-recording.js'
import {stealLabel} from './economy.js'
import {art,skillImage} from './heroes.js'
import {recordedCoins} from './coin-recording.js'
import {revivalEvents,revivalMarkers,revivalStatus} from './replay-revival.js'
import {replayVision} from './replay-vision.js'
import {sightMask,paintSpirits,paintSpiritHolds,paintShadowPaths,coinMarkers,mapHeroPoint,unitMarker,signalPainter,portalPainter,flightPainter} from './minimap.js'
import {mapFlights} from './spell-recording.js'
import {portalAt,portalEvents} from './portal-recording.js'
import {signalsAt} from './signal-recording.js'
import {rallyEvent,rallyAt} from './rally-recording.js'
import {rallyReview,rallyRole} from './rally-review.js'
import {background} from './canvas-terrain.js'
import {loadReplay} from './replay-store.js'
import {replayEnding} from './replay-ending.js'
import {tickRate} from './match-clock.js'
import {frameAt,matchesReport} from './map-recording.js'

const sides=['blue','red']
const structures=['tower','base'].flatMap(k=>[k,'outline-'+k,'dying-'+k])
const iconsNeeded=['support-coin','golem','wild','overlord','overlord-dark','tyrant','tyrant-dark','storm','recall',
  'ring-green','ring-yellow','low-hp','vanguard','shadow','tempest',
  ...['ring','hp','troop','cannon','siege','super',...structures].flatMap(k=>sides.map(side=>k+'-'+side))]

async function loadMap(g,field,flights){
  const {portals,spirits,dew}=field??{}
  const icons={},portraits={}
  const load=async(path,group,key)=>{
    const img=group[key]=new Image()
    img.src=path
    await img.decode()
  }
  const [ground]=await Promise.all([background('eco'),
    ...[...iconsNeeded,...flights.icons].map(k=>load('assets/map-'+k+'.png',icons,k)),
    ...(field?.actors?.some(a=>a.changes?.sanctuary)?[load('assets/items/1337.png',icons,'sanctuary')]:[]),
    ...(dew?[load('assets/map-supply.png',icons,'supply')]:[]),
    ...(spirits?['watch-blue','watch-red','spirit-blue','spirit-red']:[]).map(k=>load('assets/map-'+k+'.png',icons,k)),
    ...(portals?['portal','exit','exit-lit']:[]).map(k=>load('assets/map-'+k+'.png',icons,k)),
    ...g.heroes.map(u=>load(art(u.hero),portraits,u.hero.id))])
  return {icons,portraits,ground:ground.image}
}

const replaySize=360
async function mapRenderer(canvas,g,{icons,portraits,ground},field,flights){
  const ctx=canvas.getContext('2d'),size=replaySize
  const view={player:{team:0},input:{},replay:true},signals=field?.signals
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(field?.spirits)Object.assign(view,{spirits:makeSpirits(),heroes:g.heroes})
  const marker=unitMarker(ctx,icons,portraits,view,reduced,size)
  const portal=portalPainter(ctx,icons,size,view,reduced)
  const flight=flightPainter(ctx,icons,size,view,reduced)
  const pending=[]
  const paint=signals&&signalPainter(ctx,icons,size,reduced,pending)
  await Promise.allSettled(pending)
  // Keep the backing store stable while the report moves between orientations.
  canvas.width=canvas.height=2*size
  ctx.scale(2,2)
  const colors=['#6edcff','#ff847c','#ffe398']
  let mask
  return (frame,time,selected,gates)=>{
    view.time=time
    view.visionTeam=frame.team
    view.units=frame.units
    view.scouts=frame.scouts
    ctx.drawImage(ground,0,0,size,size)
    if(frame.sight){
      mask??=sightMask(size)
      mask.prepare(frame.sight)
      ctx.globalAlpha=.6
      ctx.drawImage(mask.fog,0,0,size,size)
      ctx.globalAlpha=1
    }
    if(field?.shadowPaths)paintShadowPaths(ctx,shadowPathsAt(field.shadowPaths,time),view.player.team,size/100)
    if(!frame.heroes[selected].missing)coinMarkers(ctx,icons['support-coin'],recordedCoins(field?.pickups,time,selected),size)
    if(field?.dew)paintRecordedDew(ctx,icons.supply,field.dew,time,size,frame.sight)
    if(gates?.open)portal.entrance(gates,gates.ready)
    for(const d of frame.defenses)if(d.hp)marker({...d,max:255},colors[d.team])
    for(const u of frame.markers){
      if(u.team<2)marker({...u,mapType:u.kind,kind:'minion'},colors[u.team])
      else if(u.kind==='wild'||u.kind==='golem')marker({...u,wild:{}},colors[2])
      else{
        const r=u.kind==='storm'?16:13
        ctx.drawImage(icons[u.kind],u.x*size/100-r,u.y*size/100-r,r*2,r*2)
      }
    }
    const actors=frame.heroes.map((u,i)=>({...u,hero:g.heroes[i].hero,team:g.heroes[i].team,
      hp:u.hpFraction,max:1,recall:u.recall?Infinity:0}))
    view.heroes=actors
    if(view.spirits){
      restoreSpirits(view,field.spirits,time)
      paintSpirits(ctx,icons,view,size/100)
    }
    const focus=actors[selected]
    view.input.spectator=focus.missing?null:focus
    for(const [i,u] of actors.entries())if(u.hp&&!u.missing&&i!==selected)marker(u,colors[u.team])
    if(focus.lastSeen){
      const {x,y}=focus.lastSeen
      ctx.save()
      ctx.beginPath()
      ctx.arc(x*size/100,y*size/100,12,0,2*Math.PI)
      ctx.fillStyle='#07192fc4';ctx.fill()
      ctx.strokeStyle='#ffda8d';ctx.setLineDash([4,3]);ctx.lineWidth=2;ctx.stroke()
      ctx.restore()
    }
    if(focus.hp&&!focus.missing){
      const r=19,p=mapHeroPoint(focus,size)
      ctx.drawImage(icons['ring-yellow'],9,9,66,66,p.x*size/100-r,p.y*size/100-r,2*r,2*r)
      marker(focus,colors[2])
    }
    revivalMarkers(ctx,icons.sanctuary,frame,time,size,selected)
    if(view.spirits)paintSpiritHolds(ctx,icons,view,size/100)
    if(gates)for(const cast of gates.channels)portal.exit(cast)
    if(field?.portals)for(const f of field.portals.arrivals)if(time>=f.at&&time<f.until)portal.arrival(f)
    flights.draw(time,flight)
    if(paint&&frame.team!==1)for(const c of signalsAt(signals,time,actors))paint(c,time)
  }
}

function lineup(g,team){
  return `<div class="trackSide ${sides[team]}">
    <div><span>${team?'Red':'Blue'} team</span><b>0</b></div>
    ${g.heroes.map(({hero,team:t},i)=>t!==team?'':`<button data-track="${i}" title="Highlight ${hero.name}">
      <img src="${art(hero)}" alt=""><span><strong>${hero.name}</strong><small></small><i></i></span></button>`).join('')}
  </div>`
}

const precise=(clock,t)=>clock(t)+'.'+String(Math.floor((t+1e-8)*100)%100).padStart(2,'0')

export function reviewControls(hit,clock,back){
  const tools=document.createElement('div')
  tools.className='reviewTools'
  tools.innerHTML=`<button class="toRecap" type="button" aria-keyshortcuts="4">‹ Recap</button>
    <button type="button" data-step="-1" aria-label="Previous frame" title="Previous frame (,)" aria-keyshortcuts="," disabled></button>
    <div><strong></strong><span></span></div>
    <button type="button" data-step="1" aria-label="Next frame" title="Next frame (.)" aria-keyshortcuts="." disabled></button>
    <button type="button" class="watchHit" title="Watch up to four seconds before impact" disabled>Watch hit</button>`
  const points=n=>n<.5?'<1':Math.round(n).toLocaleString('en-US')
  const outcome=hit.amount?'−'+points(hit.amount)+' HP':hit.result==='destiny'?'Saved':
    hit.layers?points(Object.values(hit.layers).reduce((n,v)=>n+v,0))+' absorbed':'Blocked'
  tools.querySelector('strong').textContent=precise(clock,hit.at)+' · '+outcome
  const action=tools.querySelector('span')
  action.title=action.textContent=hit.source+' · '+hit.cause
  tools.querySelector('.toRecap').onclick=back
  return tools
}

export async function showMapReplay(report,g,clock,review){
  const root=document.createElement('div')
  root.className='mapReplay'
  root.setAttribute('role','region')
  root.setAttribute('aria-label','Match replay')
  root.textContent='Loading replay…'
  report.replaceChildren(root)
  let track,images,flights,followShot
  try{
    track=await loadReplay(g.replayKey)
    if(!matchesReport(track,g))throw Error()
    if(!root.isConnected)return
    flights=mapFlights(track.field,g.heroes)
    images=await loadMap(g,track.field,flights)
  }catch{
    root.textContent='Replay unavailable on this device'
    return
  }
  if(!root.isConnected)return
  root.innerHTML=`<div class="trackStage">
    ${lineup(g,0)}<canvas aria-label="Both teams on the battlefield"></canvas>
    <div class="trackField" hidden></div>${lineup(g,1)}
  </div>
  <div class="trackTools">
    <button class="trackPlay" aria-keyshortcuts="Space" title="Play or pause (Space)"></button>
    ${track.field?.version===1?'<button class="trackView" aria-pressed="false" aria-keyshortcuts="F" title="Follow selected hero in 3D (F)">3D</button>':''}
    <span></span>
    <input type="range" min="0" max="${g.time}" value="0" step="any" aria-label="Match time">
    <select aria-label="Playback speed">${[.5,1,2,4,8,16].map(v=>`<option value="${v}" ${v===1?'selected':''}>${v}×</option>`).join('')}</select>
    <select aria-label="Jump to event"><option value="">Jump to event</option></select>
  </div>`
  const canvas=root.querySelector('canvas'),signals=track.field?.signals
  const draw=await mapRenderer(canvas,g,images,track.field,flights)
  if(!root.isConnected)return
  const play=root.querySelector('.trackPlay'),slider=root.querySelector('input')
  const timer=root.querySelector('.trackTools span'),[speed,jump]=root.querySelectorAll('select')
  const score=root.querySelectorAll('.trackSide b')
  const cards=[...root.querySelectorAll('[data-track]')].map(button=>({
    button,i:+button.dataset.track,status:button.querySelector('small'),bar:button.querySelector('i')
  }))
  const ending=replayEnding(root,g,track.sites,watchFinish)
  const events=[
    ...g.combatLog.map(e=>({at:e.at,name:e.by+' → '+e.victim.name})),
    ...g.objectives.map(e=>({at:e.time,deciding:e===ending.event,name:e.by+' · '+e.name+stealLabel(e)+(e.name==='Shadow Vanguard'&&laneNames[e.lane]?' · '+laneNames[e.lane]:'')})),
    ...dewEvents(track.field?.dew,g.heroes),
    ...spiritEvents(track.field?.spirits,g.heroes),
    ...portalEvents(track.field?.portals,g.heroes),
    ...flights.events,
    ...revivalEvents(track.field,g.heroes),
    ...(Array.isArray(signals?.events)?signals.events:[])
      .filter(e=>Number.isFinite(e?.at)&&typeof e.name==='string')
      .map(e=>({at:e.at,name:'Team · '+e.name,signal:true,...rallyEvent(signals,e,g.heroes)}))
  ].sort((a,b)=>a.at-b.at)
  events.forEach(({at,name},i)=>jump.add(new Option(clock(at)+'  '+name,String(i))))
  jump.disabled=!events.length
  let selected=g.heroes.indexOf(g.player),time=0,playing=false,last,request,frame
  const dialog=report.closest('dialog')
  const toggle=root.querySelector('.trackView'),stage=root.querySelector('.trackField')
  const controller=new AbortController()
  const {signal}=controller
  let field,returnButton,focusLabel,stopAt
  function stopFollowing(){
    if(!followShot)return
    followShot=null
    jump.value=''
  }
  function releaseCamera(){
    stopFollowing()
    render()
    play.focus({preventScroll:true})
  }
  const reviewOrder=rallyReview(root,g,clock,seek,releaseCamera)
  const vision=replayVision(root,g,track,clock,team=>{
    if(team===1&&followShot?.signal)stopFollowing()
    events.forEach((event,i)=>{
      if(!event.revival)return
      const option=jump.options[i+1]
      option.disabled=option.hidden=team!=null&&!(event.sight&(1<<team))
      if(option.hidden&&jump.value===String(i))jump.value=''
    })
    render()
  },at=>{
    stopFollowing()
    seek(at)
    play.focus({preventScroll:true})
  })
  const observer=new MutationObserver(()=>{
    if(!root.isConnected||!dialog.open){
      observer.disconnect()
      controller.abort()
      setPlaying(false)
      field?.dispose()
    }
  })
  observer.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
  function unavailable(error){
    console.warn(error)
    cancelEnding()
    field?.dispose()
    field=null
    stage.hidden=true
    stage.replaceChildren()
    canvas.hidden=false
    root.classList.remove('fieldView')
    toggle.setAttribute('aria-pressed','false')
    toggle.disabled=true
    toggle.textContent='N/A'
    toggle.title='3D unavailable on this device'
    draw(frame,time,selected,portalAt(track.field,time))
  }
  if(toggle)toggle.onclick=async()=>{
    if(!field){
      setPlaying(false)
      toggle.disabled=true
      toggle.textContent='…'
      try{
        const {replayStage}=await import('./replay-stage.js')
        if(signal.aborted)return
        field=await replayStage(stage,g,track.field,n=>toggle.textContent=n+'%',unavailable,signal)
        if(signal.aborted)return field.dispose()
        focusLabel=document.createElement('div')
        focusLabel.className='trackFocus'
        stage.append(focusLabel)
        if(ending.focus||events.some(e=>e.camera)){
          returnButton=document.createElement('button')
          returnButton.className='trackReturn'
          returnButton.innerHTML='<img alt=""><span></span>'
          returnButton.onclick=releaseCamera
          stage.append(returnButton)
        }
      }catch(error){
        if(!signal.aborted)unavailable(error)
        return
      }
      toggle.disabled=false
    }
    const show=stage.hidden
    if(!show){
      cancelEnding()
      field.listen(Number(speed.value),false)
    }
    root.classList.toggle('fieldView',show)
    stage.hidden=!show
    canvas.hidden=show
    toggle.textContent=show?'Map':'3D'
    toggle.title=show?'Return to map (F)':'Follow selected hero in 3D (F)'
    toggle.setAttribute('aria-pressed',String(show))
    toggle.focus({preventScroll:true})
    render()
  }
  function cancelEnding(){
    if(ending.age==null)return
    ending.reset()
    setPlaying(false)
    ending.update(time)
  }
  function onVisibility(){
    if(document.hidden)setPlaying(false)
  }
  function render(){
    ending.update(time)
    const team=vision?.team
    const order=team===1?null:rallyAt(signals,time)
    reviewOrder(followShot,order,time)
    frame=frameAt(track,time)
    const gates=portalAt(track.field,time)
    const point=vision?vision.update(frame,time,selected,stage.hidden?null:followShot):
      stage.hidden?null:followShot?.camera(time)
    let actors
    if(stage.hidden)draw(frame,time,selected,gates)
    else{
      try{
        actors=field.draw(time,selected,point,ending.age,team)
        if(returnButton){
          returnButton.hidden=!point
          if(point&&returnButton.title!==followShot.name){
            const {hero}=g.heroes[selected]
            returnButton.title=followShot.name
            returnButton.firstElementChild.src=followShot.icon??skillImage(hero,followShot.slot)
            returnButton.lastElementChild.textContent='Back to '+hero.name
          }
        }
        if(actors)field.listen(Number(speed.value),playing&&time<g.time)
      }
      catch(error){unavailable(error)}
    }
    slider.value=time
    const label=(review?precise(clock,time):clock(time))+' / '+clock(g.time)
    if(timer.textContent!==label){
      timer.textContent=label
      slider.setAttribute('aria-valuetext',label)
    }
    score.forEach((node,i)=>{if(node.textContent!==String(frame.score[i]))node.textContent=frame.score[i]})
    for(const card of cards){
      const {button,i,status,bar}=card
      const {hp,recall,level,max=255}=actors?.[i]??frame.heroes[i]
      const fraction=actors?Math.min(1,hp/max):frame.heroes[i].hpFraction
      const cast=gates?.channels.find(c=>c.caster===i)
      const action=cast?(cast.lane?'Portal':'Teleport'):(actors?recall>time:recall)?'Recalling':null
      const fallen=frame.heroes[i]
      const {missing,lastSeen}=fallen
      const text=missing?(lastSeen?'Seen '+clock(lastSeen.at):'Out of sight'):
        !hp?revivalStatus(fallen,time):'Lv. '+level+' · '+(action||Math.ceil(fraction*100)+'%')
      const role=missing?null:rallyRole(order,i)
      if(status.textContent!==text||card.role!==role?.text){
        card.role=role?.text
        if(role)button.dataset.duty=role.icon
        else delete button.dataset.duty
        button.classList.toggle('missing',!!missing)
        button.disabled=!!missing&&!lastSeen
        button.title=missing?g.heroes[i].hero.name+' · '+text:'Highlight '+g.heroes[i].hero.name+(role?' · '+role.text:'')
        status.textContent=text
        button.classList.toggle('down',!hp&&!missing&&!fallen.sanctuary)
        if(!missing&&!hp&&fallen.sanctuary)button.dataset.channel='sanctuary'
        else if(action&&hp&&!missing)button.dataset.channel=cast?(cast.lane?'portal':'teleport'):'recall'
        else delete button.dataset.channel
        button.setAttribute('aria-label',g.heroes[i].hero.name+' · '+text+(role?' · '+role.text:''))
      }
      if(card.fraction!==fraction){
        card.fraction=fraction
        bar.style.transform='scaleX('+fraction+')'
      }
      const active=String(i===selected)
      if(button.getAttribute('aria-pressed')!==active)button.setAttribute('aria-pressed',active)
      if(i===selected&&focusLabel&&!stage.hidden){
        const label=g.heroes[i].hero.name+' · '+text
        if(focusLabel.textContent!==label)focusLabel.textContent=label
      }
    }
  }
  function setPlaying(value){
    playing=value
    play.textContent=value?'Pause':time>=g.time&&!ending.active?'Restart':'Play'
    cancelAnimationFrame(request)
    document.removeEventListener('visibilitychange',onVisibility)
    if(value){
      document.addEventListener('visibilitychange',onVisibility)
      if(time>=g.time&&!ending.active){
        ending.reset()
        if(followShot===ending.focus)stopFollowing()
        time=0
        render()
      }
      last=performance.now()
      request=requestAnimationFrame(advance)
    }else field?.listen(Number(speed.value),false)
  }
  function advance(now){
    if(!root.isConnected||!dialog.open||document.hidden||document.querySelector('.mvpView[open]'))return setPlaying(false)
    const dt=Math.max(0,now-last)*Number(speed.value)/1000
    time=Math.min(stopAt??g.time,time+dt)
    last=now
    if(time===g.time&&stopAt==null)ending.advance(field,dt)
    render()
    if(time>=(stopAt??g.time)&&!ending.active){
      stopAt=null
      setPlaying(false)
    }else request=requestAnimationFrame(advance)
  }
  function seek(t){
    ending.reset()
    stopAt=null
    time=Math.max(0,Math.min(g.time,t))
    setPlaying(false)
    jump.value=''
    render()
  }
  function watchFinish(){
    followShot=ending.focus
    seek(g.time-4)
    setPlaying(true)
    play.focus({preventScroll:true})
  }
  play.onclick=()=>setPlaying(!playing)
  speed.onchange=()=>{if(!stage.hidden)field.listen(Number(speed.value),playing&&time<g.time)}
  slider.oninput=()=>seek(+slider.value)
  jump.onchange=()=>{
    if(jump.value===''||jump.selectedOptions[0]?.disabled)return
    const index=jump.value,event=events[+index]
    if(event.deciding)return watchFinish()
    followShot=event.camera&&!(event.signal&&vision?.team===1)?event:null
    if(event.caster!=null)selected=event.caster
    const exact=event.signal||event.caster!=null
    seek(exact?event.at:event.at-4)
    if(exact)jump.value=index
    else setPlaying(true)
  }
  for(const {button,i} of cards)button.onclick=()=>{
    cancelEnding()
    stopFollowing()
    selected=i
    button.focus({preventScroll:true})
    render()
  }
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*100/rect.width,y=(e.clientY-rect.top)*100/rect.height
    let best=7
    frame.heroes.forEach((u,i)=>{
      const p=mapHeroPoint(u,replaySize)
      const d=Math.hypot(x-p.x,y-p.y)
      if(u.hp&&!u.missing&&d<best){best=d;selected=i;stopFollowing()}
    })
    render()
  }
  root.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select'))return
    if(e.key.toLowerCase()==='v'&&vision){
      e.preventDefault()
      if(!e.repeat)vision.toggle.click()
    }else if(e.key.toLowerCase()==='m'&&!stage.hidden){
      e.preventDefault()
      if(!e.repeat)stage.querySelector('.trackAudio')?.click()
    }else if(e.key.toLowerCase()==='f'&&toggle){
      e.preventDefault()
      if(!e.repeat)toggle.click()
    }else if(e.key===' '){
      e.preventDefault()
      if(!e.repeat)play.click()
    }else if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault()
      seek(e.key==='Home'?0:e.key==='End'?g.time:time+(e.key==='ArrowRight'?5:-5))
    }
  }
  seek(review?.at??0)
  if(review){
    const {tools,at}=review
    const watch=tools.querySelector('.watchHit')
    // Playback can be between simulation samples. Step to the adjacent
    // tick on the requested side, including after changing the speed.
    function step(direction){
      const tick=direction>0?Math.floor(time*tickRate+1e-8)+1:Math.ceil(time*tickRate-1e-8)-1
      seek(tick/tickRate)
    }
    for(const button of tools.querySelectorAll('[data-step]')){
      button.disabled=false
      button.onclick=()=>step(Number(button.dataset.step))
    }
    dialog.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||
        e.target.matches('select')||!root.isConnected||!dialog.open)return
      if(e.key===','||e.key==='.'){
        e.preventDefault()
        step(e.key==='.'?1:-1)
      }
    },{signal})
    watch.disabled=at<=0
    watch.onclick=()=>{
      stopFollowing()
      seek(at-4)
      stopAt=at
      setPlaying(true)
      play.focus({preventScroll:true})
    }
    if(document.activeElement===dialog.querySelector('[data-panel="5"]'))play.focus({preventScroll:true})
  }
}
