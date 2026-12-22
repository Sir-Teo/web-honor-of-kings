import {stealLabel} from './economy.js'
import {art,skillImage} from './heroes.js'
import {recordedCoins} from './coin-recording.js'
import {coinMarkers,mapHeroPoint,unitMarker,signalPainter,portalPainter,flightPainter} from './minimap.js'
import {mapFlights} from './spell-recording.js'
import {portalAt,portalEvents} from './portal-recording.js'
import {signalsAt} from './signal-recording.js'
import {background} from './canvas-terrain.js'
import {loadReplay} from './replay-store.js'
import {frameAt,matchesReport} from './map-recording.js'

const sides=['blue','red']
const structures=['tower','base'].flatMap(k=>[k,'outline-'+k,'dying-'+k])
const iconsNeeded=['support-coin','golem','wild','overlord','overlord-dark','tyrant','tyrant-dark','storm','recall',
  'ring-green','ring-yellow','low-hp','vanguard','shadow','tempest',
  ...['ring','hp','troop','cannon','siege','super',...structures].flatMap(k=>sides.map(side=>k+'-'+side))]

async function loadMap(g,portals,flights){
  const icons={},portraits={}
  const load=async(path,group,key)=>{
    const img=group[key]=new Image()
    img.src=path
    await img.decode()
  }
  const [ground]=await Promise.all([background('eco'),
    ...[...iconsNeeded,...flights.icons].map(k=>load('assets/map-'+k+'.png',icons,k)),
    ...(portals?['portal','exit','exit-lit']:[]).map(k=>load('assets/map-'+k+'.png',icons,k)),
    ...g.heroes.map(u=>load(art(u.hero),portraits,u.hero.id))])
  return {icons,portraits,ground:ground.image}
}

const replaySize=360
async function mapRenderer(canvas,g,{icons,portraits,ground},field,flights){
  const ctx=canvas.getContext('2d'),size=replaySize
  const view={player:{team:0},input:{},replay:true},signals=field?.signals
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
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
  return (frame,time,selected,gates)=>{
    view.time=time
    ctx.drawImage(ground,0,0,size,size)
    coinMarkers(ctx,icons['support-coin'],recordedCoins(field?.pickups,time,selected),size)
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
      max:255,recall:u.recall?Infinity:0}))
    view.input.spectator=actors[selected]
    for(const [i,u] of actors.entries())if(u.hp&&i!==selected)marker(u,colors[u.team])
    const focus=actors[selected]
    if(focus.hp){
      const r=19,p=mapHeroPoint(focus,size)
      ctx.drawImage(icons['ring-yellow'],9,9,66,66,p.x*size/100-r,p.y*size/100-r,2*r,2*r)
      marker(focus,colors[2])
    }
    if(gates)for(const cast of gates.channels)portal.exit(cast)
    if(field?.portals)for(const f of field.portals.arrivals)if(time>=f.at&&time<f.until)portal.arrival(f)
    flights.draw(time,flight)
    if(paint)for(const c of signalsAt(signals,time,actors))paint(c,time)
  }
}

function lineup(g,team){
  return `<div class="trackSide ${sides[team]}">
    <div><span>${team?'Red':'Blue'} team</span><b>0</b></div>
    ${g.heroes.map(({hero,team:t},i)=>t!==team?'':`<button data-track="${i}" title="Highlight ${hero.name}">
      <img src="${art(hero)}" alt=""><span><strong>${hero.name}</strong><small></small><i></i></span></button>`).join('')}
  </div>`
}

export async function showMapReplay(report,g,clock){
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
    images=await loadMap(g,track.field?.portals,flights)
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
  const events=[
    ...g.combatLog.map(e=>({at:e.at,name:e.by+' → '+e.victim.name})),
    ...g.objectives.map(e=>({at:e.time,name:e.by+' · '+e.name+stealLabel(e)})),
    ...portalEvents(track.field?.portals,g.heroes),
    ...flights.events,
    ...(Array.isArray(signals?.events)?signals.events:[])
      .filter(e=>Number.isFinite(e?.at)&&typeof e.name==='string')
      .map(e=>({at:e.at,name:'Team · '+e.name,signal:true}))
  ].sort((a,b)=>a.at-b.at)
  events.forEach(({at,name},i)=>jump.add(new Option(clock(at)+'  '+name,String(i))))
  jump.disabled=!events.length
  let selected=g.heroes.indexOf(g.player),time=0,playing=false,last,request,frame
  const dialog=report.closest('dialog')
  const toggle=root.querySelector('.trackView'),stage=root.querySelector('.trackField')
  const controller=new AbortController()
  const {signal}=controller
  let field,returnButton,focusLabel
  function stopFollowing(){
    if(!followShot)return
    followShot=null
    jump.value=''
  }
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
        if(flights.events.length){
          returnButton=document.createElement('button')
          returnButton.className='trackReturn'
          returnButton.innerHTML='<img alt=""><span></span>'
          returnButton.onclick=()=>{
            stopFollowing()
            render()
            play.focus({preventScroll:true})
          }
          stage.append(returnButton)
        }
      }catch(error){
        if(!signal.aborted)unavailable(error)
        return
      }
      toggle.disabled=false
    }
    const show=stage.hidden
    if(!show)field.listen(Number(speed.value),false)
    root.classList.toggle('fieldView',show)
    stage.hidden=!show
    canvas.hidden=show
    toggle.textContent=show?'Map':'3D'
    toggle.title=show?'Return to map (F)':'Follow selected hero in 3D (F)'
    toggle.setAttribute('aria-pressed',String(show))
    toggle.focus({preventScroll:true})
    render()
  }
  function onVisibility(){
    if(document.hidden)setPlaying(false)
  }
  function render(){
    frame=frameAt(track,time)
    const gates=portalAt(track.field,time)
    let actors
    if(stage.hidden)draw(frame,time,selected,gates)
    else{
      try{
        const point=followShot?.camera(time)
        actors=field.draw(time,selected,point)
        if(returnButton){
          returnButton.hidden=!point
          if(point&&returnButton.title!==followShot.name){
            const {hero}=g.heroes[selected]
            returnButton.title=followShot.name
            returnButton.firstElementChild.src=skillImage(hero,followShot.slot)
            returnButton.lastElementChild.textContent='Back to '+hero.name
          }
        }
        if(actors)field.listen(Number(speed.value),playing)
      }
      catch(error){unavailable(error)}
    }
    slider.value=time
    const label=clock(time)+' / '+clock(g.time)
    if(timer.textContent!==label){
      timer.textContent=label
      slider.setAttribute('aria-valuetext',label)
    }
    score.forEach((node,i)=>{if(node.textContent!==String(frame.score[i]))node.textContent=frame.score[i]})
    for(const card of cards){
      const {button,i,status,bar}=card
      const {hp,recall,level,max=255}=actors?.[i]??frame.heroes[i]
      const fraction=Math.min(1,hp/max)
      const cast=gates?.channels.find(c=>c.caster===i)
      const action=cast?(cast.lane?'Portal':'Teleport'):(actors?recall>time:recall)?'Recalling':null
      const text='Lv. '+level+' · '+(!hp?'Defeated':action||Math.ceil(fraction*100)+'%')
      if(status.textContent!==text){
        status.textContent=text
        button.classList.toggle('down',!hp)
        if(action&&hp)button.dataset.channel=cast?(cast.lane?'portal':'teleport'):'recall'
        else delete button.dataset.channel
        button.setAttribute('aria-label',g.heroes[i].hero.name+' · '+text)
      }
      if(card.fraction!==fraction){
        card.fraction=fraction
        bar.style.transform='scaleX('+fraction+')'
      }
      const active=String(i===selected)
      if(button.getAttribute('aria-pressed')!==active)button.setAttribute('aria-pressed',active)
      if(i===selected&&focusLabel&&!stage.hidden){
        const label=button.getAttribute('aria-label')
        if(focusLabel.textContent!==label)focusLabel.textContent=label
      }
    }
  }
  function setPlaying(value){
    playing=value
    play.textContent=value?'Pause':time>=g.time?'Restart':'Play'
    cancelAnimationFrame(request)
    document.removeEventListener('visibilitychange',onVisibility)
    if(value){
      document.addEventListener('visibilitychange',onVisibility)
      if(time>=g.time)time=0
      last=performance.now()
      request=requestAnimationFrame(advance)
    }else field?.listen(Number(speed.value),false)
  }
  function advance(now){
    if(!root.isConnected||!dialog.open||document.hidden||document.querySelector('.mvpView[open]'))return setPlaying(false)
    time=Math.min(g.time,time+Math.max(0,now-last)*Number(speed.value)/1000)
    last=now
    render()
    if(time>=g.time)setPlaying(false)
    else request=requestAnimationFrame(advance)
  }
  function seek(t){
    time=Math.max(0,Math.min(g.time,t))
    setPlaying(false)
    jump.value=''
    render()
  }
  play.onclick=()=>setPlaying(!playing)
  speed.onchange=()=>{if(!stage.hidden)field.listen(Number(speed.value),playing)}
  slider.oninput=()=>seek(+slider.value)
  jump.onchange=()=>{
    if(jump.value==='')return
    const index=jump.value,event=events[+index]
    followShot=event.camera?event:null
    if(event.caster!=null)selected=event.caster
    const exact=event.signal||event.caster!=null
    seek(exact?event.at:event.at-4)
    if(exact)jump.value=index
    else setPlaying(true)
  }
  for(const {button,i} of cards)button.onclick=()=>{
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
      if(u.hp&&d<best){best=d;selected=i;stopFollowing()}
    })
    render()
  }
  root.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select'))return
    if(e.key.toLowerCase()==='m'&&!stage.hidden){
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
  seek(0)
}
