import {routeOrder,awaitingSpawn} from './respawn.js'
import {mapRoutes} from './map-route.js'
import {signalAim,paintSignalAim} from './signal-aim.js'
import {holdControl,releaseControl} from './touch-layout.js'
import {earlierMoves,firstOutside,roundedLift} from './pointer-samples.js'
import {commands,mapSignal,sendSignal,signalIcon,latestSignal,signalCooling,signalChoices,reports} from './signals.js'

const commandArt=type=>'assets/'+(type==='caution'||reports.some(c=>c[0]===type)?'signal-':'ping-')+type+'.png'
const pages=[commands.slice(0,3),[...reports,commands[3]]]
const directArt=type=>type==='caution'?'assets/ping-alert.png':commandArt(type)

export const openingSignalIcons=pages[0].map(([type])=>directArt(type))

function locationOn(el,x,y,b=el.getBoundingClientRect()){
  if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)
    return {x:100*(x-b.left)/b.width,y:100*(y-b.top)/b.height}
}

export function signalPanel(root,g,view,clear,signal,walkMap,mapLayout,bindCommand,beforeRoute,beforeCommand,buttonIcon){
  const mini=root.querySelector('#mini')
  mini.parentElement.insertAdjacentHTML('beforeend',`
    <button id="expandMap" title="M · Team signals" aria-label="Team signals">+</button>
    <div id="directSignals" role="group" aria-label="Quick team signals" ${g.practice?'hidden':''}>
      ${pages[0].map(()=>'<button></button>').join('')}
      <small hidden></small>
    </div>
    <aside id="pingTarget" hidden aria-hidden="true">
      <canvas width="480" height="480"></canvas><i></i><small></small>
    </aside>
    <aside id="quickSignals" hidden aria-hidden="true">
      ${commands.map(([type,name])=>`<span data-quick="${type}"><img src="${commandArt(type)}" alt="">${name}</span>`).join('')}
      <small></small>
    </aside>
    <section id="signalMap" hidden>
      <nav aria-label="Map controls"><button data-map-tab="signals" aria-pressed="true">Team signals</button>
        <button data-map-tab="route" aria-pressed="false">Route<time hidden title="Time until respawn"></time></button></nav>
      <header><span id="routeHint" hidden></span><button aria-label="Close signals">×</button></header>
      <canvas width="480" height="480" aria-label="Choose signal location"></canvas>
      <div>${signalChoices.map(([type,name,key])=>`<button data-call="${type}">
        <img src="${commandArt(type)}" alt="">${name}<kbd>${key.toUpperCase()}</kbd>
      </button>`).join('')}</div>
      <small aria-live="polite">Hold to preview · Release to send</small>
    </section>`)
  const panel=root.querySelector('#signalMap'),map=panel.querySelector('canvas')
  const hint=panel.querySelector('small'),touchHint=hint.textContent
  const routeHint=panel.querySelector('#routeHint')
  let instruction=touchHint
  const pen=map.getContext('2d'),buttons=panel.querySelectorAll('[data-call]')
  let pointer,drag,selected,hover,canceledUntil=0
  // The expanded canvas can shrink under a held thumb. Check at layout
  // changes and again on lift, which may beat the resize notification.
  function mapChange(box){
    const now=map.getBoundingClientRect()
    if(['left','top','right','bottom'].some(edge=>Math.abs(now[edge]-box[edge])>.5))
      return 'Map moved · Tap again'
  }
  const routes=mapRoutes(panel,g,view.mapOrders,bindCommand,beforeRoute,close,locationOn,mapChange)
  for(const tab of panel.querySelectorAll('[data-map-tab]'))bindCommand(tab,()=>{
    if(panel.hidden||drag!=null)return
    hover=null
    choose('auto')
    routes.mode(tab.dataset.mapTab==='route')
    if(!routes.active)preview(hint,null,instruction)
    draw()
  })
  function choose(type){
    canceledUntil=0
    hint.classList.remove('changed')
    selected=type
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.call===type)
  }
  function close(){
    resetQuick()
    resetDirect()
    hover=null
    panel.hidden=true
    hint.classList.remove('changed')
    routes.mode(false)
    drag=null
  }
  function preview(el,call,fallback){
    const label=call?call.label:fallback
    if(el.textContent!==label)el.textContent=label
    const icon=call&&signalIcon(call)
    if(icon&&el.dataset.preview!==icon){
      el.dataset.preview=icon
      el.style.setProperty('--preview','url(assets/signal-'+icon+'.png)')
    }else if(!icon&&el.dataset.preview){
      delete el.dataset.preview
      el.style.removeProperty('--preview')
    }
  }
  const changed='Target changed · Slide to aim again'
  function showAim(aim,call){
    const blocked=!call||call.locked
    hint.classList.toggle('changed',!!(aim&&blocked))
    preview(hint,call,aim?changed:'Release to cancel')
  }
  function syncMap(){
    if(!target.hidden)targetPen.drawImage(mini,0,0,board.width,board.height)
    if(!panel.hidden){
      pen.drawImage(mini,0,0,map.width,map.height)
      routes.render(pen)
      if(drag){
        const call=drag.aim?.read()
        if(drag.aim)paintSignalAim(pen,drag.aim,call)
        if(!signalCooling(g))showAim(drag.aim,call)
        else preview(hint,null,'Signal cooling down')
      }
    }
  }
  function draw(){
    const cooling=signalCooling(g)
    direct.classList.toggle('cooling',cooling)
    if(cooling)direct.style.setProperty('--remaining',Math.ceil(360*(latestSignal(g).ready-g.time))+'deg')
    if(press&&(cooling||!direct.getClientRects().length))resetDirect()
    if(!quick.hidden){
      const {aim,command}=finger
      preview(caption,!cooling&&aim?.read(),cooling?'Signal cooling down':
        command?'Release to signal here':aim?changed:'Slide to a signal or the minimap')
    }
    if(panel.hidden)return
    const count=routeOrder(g)?.queue?.length||0
    routeHint.hidden=routes.active||!count
    if(routes.active)return
    if(count){
      const text=count+' queued · Backspace to undo'
      if(routeHint.textContent!==text)routeHint.textContent=text
    }
    if(!drag&&!cooling){
      if(g.time<canceledUntil)return
      hint.classList.remove('changed')
      preview(hint,selected==='auto'&&hover&&mapSignal(g,hover),instruction)
    }
  }
  const planButton=root.querySelector('#spawnRoute')
  function plan(){
    if(panel.hidden&&awaitingSpawn(g))toggle(true)
  }
  bindCommand(planButton,(e,life)=>{
    if(panel.hidden&&beforeRoute(e,false)&&life===g.player.life)plan()
  },()=>g.player.life)
  function toggle(plan=false){
    if(!panel.hidden)return close()
    clear()
    instruction=root.classList.contains('desktop')?'Click to signal · Right-click to walk · Ctrl to attack-move · Shift to queue':touchHint
    preview(hint,null,instruction)
    choose('auto')
    panel.hidden=false
    if(plan)routes.mode(true)
    draw()
    syncMap()
  }
  function send(type,point){
    if(sendSignal(g,type,point))close()
    else if(!panel.hidden){
      if(signalCooling(g))preview(hint,null,'Wait a moment, then tap again')
      else close()
    }
  }
  // Steering can advance several ticks between the last paint and lift.
  // A local call must mark the hero and start its cooldown at release.
  function releaseCall(e,type,point=g.player){
    if(beforeCommand(e))send(type,point)
  }
  // A second thumb can aim a call without releasing the stick. Keep pointer
  // capture on the original button and leave the other controls live.
  const direct=root.querySelector('#directSignals'),target=root.querySelector('#pingTarget')
  const pings=direct.querySelectorAll('button'),swapHint=direct.querySelector('small')
  const board=target.querySelector('canvas'),targetPen=board.getContext('2d')
  const marker=target.querySelector('i'),label=target.querySelector('small')
  let press,page=0
  function setPage(index){
    page=index
    direct.dataset.page=page
    pings.forEach((button,i)=>{
      const [type,name]=pages[page][i]
      button.dataset.ping=type
      button.setAttribute('aria-label',name+' signal')
      button.title=name+' here · Drag to mark the map · Swipe vertically for more signals'
      if(button.firstElementChild)button.firstElementChild.src=directArt(type)
      else button.append(buttonIcon(directArt(type)))
    })
  }
  setPage(0)
  function resetDirect(){
    if(!press)return
    press.button.classList.remove('aimingCall','dragCall')
    press=null
    releaseControl(target)
    target.hidden=true
    swapHint.hidden=true
  }
  function pin(){
    if(routes.active)routes.checkLayout()
    else if(drag)checkLayout()
    if(press?.box&&!target.style.position)holdControl(target,press.box)
    if(finger?.box&&!quick.style.position){
      holdControl(quick,finger.box)
      quick.style.height='auto' // The preview caption can wrap.
    }
  }
  // A drag onto the map cannot turn back into a tap or page swipe.
  // Include every sample, but only draw the final preview.
  function directMotion(e){
    const dx=Math.abs(e.clientX-press.x)
    if(dx>=18)press.map=true
    if(Math.hypot(dx,e.clientY-press.y)>=10)press.moved=true
  }
  function trackDirect(e){
    if(!press||e.pointerId!==press.id)return
    if(roundedLift(e,press.lastX,press.lastY))return press.point
    press.lastX=e.clientX
    press.lastY=e.clientY
    press.point=previewDirect(e)
    return press.point
  }
  function previewDirect(e){
    const {y,button}=press
    if(target.hidden){
      earlierMoves(e,directMotion)
      directMotion(e)
      if(!press.moved)return g.player
      // A vertical swipe stays on the button strip. Once the player has
      // reached out for the map, returning to the strip only cancels.
      if(!press.map){
        press.swap=Math.abs(y-e.clientY)>=24
        swapHint.textContent=press.swap?(page?'Attack · Retreat · Assemble':'Enemy missing · On my way · Caution'):'Release to cancel'
        swapHint.hidden=false
        return
      }
      press.swap=false
      swapHint.hidden=true
      target.hidden=false
      button.classList.add('dragCall')
      marker.style.backgroundImage='url('+button.firstElementChild.src+')'
      syncMap()
      press.box=board.getBoundingClientRect()
    }
    const point=locationOn(board,e.clientX,e.clientY,press.box)
    marker.hidden=!point
    if(point){
      marker.style.left=point.x+'%'
      marker.style.top=point.y+'%'
    }
    const message=press.name+(point?' · Release to send':' · Drag to the map or release to cancel')
    if(label.textContent!==message)label.textContent=message
    return point
  }
  pings.forEach((button,i)=>{
    button.onpointerdown=e=>{
      if(e.button!==0||e.pointerType==='mouse'||press||finger||!panel.hidden)return
      if(!beforeCommand(e)||signalCooling(g))return
      direct.classList.remove('cooling')
      press={id:e.pointerId,x:e.clientX,y:e.clientY,button,name:pages[page][i][1]}
      button.setPointerCapture(e.pointerId)
      button.classList.add('aimingCall')
    }
    button.onclick=e=>{if(!e.detail&&!press)releaseCall(e,button.dataset.ping)}
  })
  // A saved touch layout has priority. Preserve the position of the other
  // calls so that a moving or temporarily hidden button never reorders them.
  function fit(){
    if(!direct.getClientRects().length){resetDirect();return}
    const occupied=[...root.querySelectorAll('.positioned:not(.upgrade),.spell.s2,#attackTower')]
      .map(el=>el.getBoundingClientRect()).filter(r=>r.width)
    const boxes=[...pings].map(b=>b.getBoundingClientRect())
    pings.forEach((button,i)=>{
      const r=boxes[i]
      // Circular skill and signal targets can share bounding-box corners.
      const covered=occupied.some(b=>Math.hypot(
        r.left+r.width/2-b.left-b.width/2,r.top+r.height/2-b.top-b.height/2
      )<(r.width+b.width)/2)
      if(covered&&press?.button===button)resetDirect()
      button.style.visibility=covered?'hidden':''
    })
  }
  const size=new ResizeObserver(fit)
  size.observe(direct)
  signal.addEventListener('abort',()=>size.disconnect(),{once:true})
  // A finger dragging from + can share the minimap with a scouting finger.
  const expand=root.querySelector('#expandMap'),quick=root.querySelector('#quickSignals')
  const options=quick.querySelectorAll('span'),caption=quick.querySelector('small')
  let finger,timer,touchPress
  function resetQuick(){
    clearTimeout(timer)
    if(finger)mapLayout.release(finger.id)
    releaseControl(quick)
    finger=null
    quick.hidden=true
  }
  function trackQuick(e){
    const x=e.clientX,y=e.clientY
    // Keep the highlighted choice when the browser rounds the final lift.
    // releaseAim still checks the target against the live match.
    if(finger.box&&roundedLift(e,finger.lastX,finger.lastY))return
    if(!finger.dragged&&firstOutside(e,finger.x,finger.y,9))finger.dragged=true
    if(!finger.dragged&&quick.hidden&&e.timeStamp<finger.holdAt)return
    clearTimeout(timer)
    quick.hidden=false
    // Read all four targets together when the row opens. Highlight changes
    // and preview text should never force layout on the next pointer move.
    if(!finger.box){
      finger.box=quick.getBoundingClientRect()
      finger.targets=Array.from(options,option=>option.getBoundingClientRect())
    }
    const point=locationOn(mini,x,y,mapLayout.box)
    let command
    for(const [i,option] of options.entries()){
      // Adjacent commands share a boundary. Only the right-hand cell owns it.
      const b=finger.targets[i]
      const over=x>=b.left&&x<b.right&&y>=b.top&&y<b.bottom
      option.classList.toggle('over',over)
      if(over)command=option.dataset.quick
    }
    finger.aim=signalAim(g,'auto',!command&&point,finger.aim,mapLayout.box.width)
    finger.command=command
    finger.lastX=x;finger.lastY=y
  }
  expand.onpointerdown=e=>{
    touchPress=e.pointerType==='touch'
    if(!touchPress||finger||press||!panel.hidden)return
    finger={id:e.pointerId,x:e.clientX,y:e.clientY,holdAt:e.timeStamp+180}
    mapLayout.hold(e.pointerId)
    expand.setPointerCapture(e.pointerId)
    timer=setTimeout(()=>{quick.hidden=false;trackQuick(e)},Math.max(0,finger.holdAt-performance.now()))
  }
  // A toolbar can move the original button away from the captured
  // pointer. Keep tracking the same finger across the whole field.
  function finishSignal(e){
    if(drag?.id===e.pointerId){
      if(e.type==='pointerup'&&checkLayout())return
      if(e.type==='pointerup')trackMap(e)
      const {aim}=drag
      drag=null
      hint.classList.remove('changed')
      preview(hint,null,instruction)
      if(e.type==='pointerup'&&aim)releaseAim(e,aim)
      return
    }
    if(press?.id===e.pointerId){
      if(e.type!=='pointerup')return resetDirect()
      const {button}=press
      const point=trackDirect(e)
      if(press.swap)setPage(1-page)
      resetDirect()
      if(point)releaseCall(e,button.dataset.ping,point)
      return
    }
    if(finger?.id!==e.pointerId)return
    if(e.type!=='pointerup')return resetQuick()
    trackQuick(e)
    const {aim,command}=finger,tap=!finger.dragged&&e.timeStamp<finger.holdAt
    resetQuick()
    if(command)releaseCall(e,command)
    else if(aim)releaseAim(e,aim)
    else if(tap)toggle()
  }
  function releaseAim(e,aim){
    if(!beforeCommand(e))return
    if(aim.read())send(aim.type,aim.point)
    else if(panel.hidden)g.notice('Target changed · Signal canceled')
    else canceled('Target changed · Signal canceled')
  }
  function canceled(text){
    // A change on the final tick may never have reached the preview.
    canceledUntil=g.time+1.5
    hint.classList.add('changed')
    preview(hint,null,text)
  }
  function checkLayout(){
    const reason=mapChange(drag.box)
    if(!reason)return
    drag=null
    canceled(reason)
    return true
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    root.addEventListener(type,finishSignal,{capture:true,signal})
  expand.onclick=e=>{
    if(!touchPress||!e.detail)toggle()
  }
  panel.querySelector('header button').onclick=close
  panel.onpointerdown=e=>{if(e.target===panel||e.button===2)close()}
  map.onpointermove=e=>{
    if(!drag&&!routes.active&&e.pointerType==='mouse')hover=locationOn(map,e.clientX,e.clientY)
  }
  map.onpointerleave=()=>hover=null
  map.onpointerdown=e=>{
    if(e.button===0&&!routes.active)return startMap(e)
    if(e.pointerType!=='mouse'||e.button!==2)return
    const point=locationOn(map,e.clientX,e.clientY)
    if(routes.active){
      e.stopPropagation()
      if(point)routes.rightClick(e,point)
      return
    }
    if(point)walkMap(point,e)
    // Keep the larger map open while adding more stops.
    if(e.shiftKey)e.stopPropagation()
  }
  function startMap(e){
    if(e.button!==0||drag||panel.hidden||routes.active)return
    canceledUntil=0
    hover=null
    if(e.currentTarget!==map)choose(e.currentTarget.dataset.call)
    drag={id:e.pointerId,type:selected,box:map.getBoundingClientRect()}
    e.currentTarget.setPointerCapture(drag.id)
    trackMap(e)
  }
  function trackMap(e){
    const point=locationOn(map,e.clientX,e.clientY,drag.box)
    drag.aim=signalAim(g,drag.type,point,drag.aim,drag.box.width)
  }
  for(const b of buttons){
    b.onpointerdown=startMap
    b.onclick=e=>{if(!e.detail&&!drag)choose(b.dataset.call)}
  }
  root.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)trackMap(e)
    if(e.pointerType==='mouse')pointer=[e.clientX,e.clientY]
    else if(finger?.id===e.pointerId)trackQuick(e)
    else if(press?.id===e.pointerId)trackDirect(e)
  },{capture:true,signal})
  root.addEventListener('pointerleave',()=>pointer=null,{signal})
  function key(k,e){
    if(k==='escape'&&press){resetDirect();return true}
    if(k==='m'){toggle();return true}
    const command=(e.shiftKey&&reports.find(c=>c[2]==='shift+'+k))||commands.find(c=>c[2]===k)
    if(!panel.hidden){
      if(routeOrder(g)?.goal&&(k==='x'||g.player.hp&&['w','a','s','d'].includes(k))){
        close()
        return false
      }
      if(k==='escape')close()
      if(command&&!drag){
        routes.mode(false)
        choose(command[0])
      }
      return true
    }
    if(!command)return false
    let point=pointer&&locationOn(mini,...pointer)
    if(!point&&pointer&&document.elementFromPoint(...pointer)?.id==='overlay'){
      const offset=view.aim(...pointer)
      point={x:g.player.x+offset.x,y:g.player.y+offset.y}
    }
    releaseCall(e,command[0],point||g.player)
    return true
  }
  return {draw,syncMap,close,key,fit,pin,plan,get open(){return !panel.hidden||!target.hidden}}
}
