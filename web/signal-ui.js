import {commands,mapSignal,sendSignal,signalIcon,latestSignal,signalCooling,signalChoices,reports} from './signals.js'

const commandArt=type=>'assets/'+(type==='caution'||reports.some(c=>c[0]===type)?'signal-':'ping-')+type+'.png'
const pages=[commands.slice(0,3),[...reports,commands[3]]]

function locationOn(el,x,y){
  const b=el.getBoundingClientRect()
  if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)
    return {x:100*(x-b.left)/b.width,y:100*(y-b.top)/b.height}
}

export function signalPanel(root,g,view,clear,signal){
  const mini=root.querySelector('#mini')
  mini.parentElement.insertAdjacentHTML('beforeend',`
    <button id="expandMap" title="M · Team signals" aria-label="Team signals">+</button>
    <div id="directSignals" role="group" aria-label="Quick team signals" ${g.practice?'hidden':''}>
      ${pages[0].map(()=>'<button><img alt=""></button>').join('')}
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
      <header>Team signals <span id="routeHint" hidden></span><button aria-label="Close signals">×</button></header>
      <canvas width="480" height="480" aria-label="Choose signal location"></canvas>
      <div>${signalChoices.map(([type,name,key])=>`<button data-call="${type}">
        <img src="${commandArt(type)}" alt="">${name}<kbd>${key.toUpperCase()}</kbd>
      </button>`).join('')}</div>
      <small>Tap a hero, objective or signal</small>
    </section>`)
  const panel=root.querySelector('#signalMap'),map=panel.querySelector('canvas')
  const hint=panel.querySelector('small'),touchHint=hint.textContent
  const routeHint=panel.querySelector('#routeHint')
  let instruction=touchHint
  const pen=map.getContext('2d'),buttons=panel.querySelectorAll('[data-call]')
  let pointer,drag,selected,hover
  function choose(type){
    selected=type
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.call===type)
  }
  function close(){
    resetQuick()
    resetDirect()
    hover=null
    panel.hidden=true
    drag=null
  }
  function preview(el,point,fallback){
    const call=point&&mapSignal(g,point)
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
  function syncMap(){
    if(!target.hidden)targetPen.drawImage(mini,0,0,board.width,board.height)
    if(!panel.hidden)pen.drawImage(mini,0,0,map.width,map.height)
  }
  function draw(){
    const cooling=signalCooling(g)
    direct.classList.toggle('cooling',cooling)
    if(cooling)direct.style.setProperty('--remaining',Math.ceil(360*(latestSignal(g).ready-g.time))+'deg')
    if(press&&(cooling||!direct.getClientRects().length))resetDirect()
    if(!quick.hidden){
      const {point,command}=finger
      preview(caption,!cooling&&point,cooling?'Signal cooling down':
        command?'Release to signal here':'Slide to a signal or the minimap')
    }
    if(panel.hidden)return
    const count=g.input.order?.queue?.length||0
    routeHint.hidden=!count
    if(count){
      const text=count+' queued · Backspace to undo'
      if(routeHint.textContent!==text)routeHint.textContent=text
    }
    if(!cooling)preview(hint,selected==='auto'&&hover,instruction)
  }
  function toggle(){
    if(!panel.hidden)return close()
    clear()
    instruction=root.classList.contains('desktop')?'Click to signal · Right-click to walk · Ctrl to attack-move · Shift to queue':touchHint
    preview(hint,null,instruction)
    choose('auto')
    panel.hidden=false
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
      button.firstElementChild.src=type==='caution'?'assets/ping-alert.png':commandArt(type)
    })
  }
  setPage(0)
  function resetDirect(){
    if(!press)return
    press.button.classList.remove('aimingCall','dragCall')
    press=null
    target.hidden=true
    swapHint.hidden=true
  }
  function trackDirect(e){
    if(!press||e.pointerId!==press.id)return
    const {x,y,button}=press
    if(target.hidden){
      const dx=Math.abs(x-e.clientX),dy=Math.abs(y-e.clientY)
      if(!press.moved&&Math.hypot(dx,dy)<10)return g.player
      press.moved=true
      // A vertical swipe stays on the button strip. Once the player has
      // reached out for the map, returning to the strip only cancels.
      if(dx<18){
        press.swap=dy>=24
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
    }
    const point=locationOn(board,e.clientX,e.clientY)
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
      if(e.button!==0||e.pointerType==='mouse'||press||finger||!panel.hidden||signalCooling(g))return
      press={id:e.pointerId,x:e.clientX,y:e.clientY,button,name:pages[page][i][1]}
      button.setPointerCapture(e.pointerId)
      button.classList.add('aimingCall')
    }
    button.onpointermove=trackDirect
    button.onpointerup=e=>{
      if(press?.id!==e.pointerId)return
      const point=trackDirect(e)
      if(press.swap)setPage(1-page)
      resetDirect()
      if(point)send(button.dataset.ping,point)
    }
    button.onpointercancel=button.onlostpointercapture=e=>{
      if(press?.id===e.pointerId)resetDirect()
    }
    button.onclick=e=>{if(!e.detail&&!press)send(button.dataset.ping,g.player)}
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
  // Capture only the finger that started on +. Opening the full map clears
  // movement, so quick signals must go straight to the same command handler.
  const expand=root.querySelector('#expandMap'),quick=root.querySelector('#quickSignals')
  const options=quick.querySelectorAll('span'),caption=quick.querySelector('small')
  let finger,timer,touchPress
  function resetQuick(){
    clearTimeout(timer)
    finger=null
    quick.hidden=true
  }
  function trackQuick(e){
    const x=e.clientX,y=e.clientY
    if(Math.hypot(x-finger.x,y-finger.y)>9)finger.dragged=true
    if(!finger.dragged&&quick.hidden)return
    clearTimeout(timer)
    quick.hidden=false
    const point=locationOn(mini,x,y)
    let command
    for(const option of options){
      const over=!!locationOn(option,x,y)
      option.classList.toggle('over',over)
      if(over)command=option.dataset.quick
    }
    finger.point=point
    finger.command=command
    if(command)return [command,g.player]
    if(point)return ['auto',point]
  }
  expand.onpointerdown=e=>{
    touchPress=e.pointerType==='touch'
    if(!touchPress||finger||press||!panel.hidden)return
    finger={id:e.pointerId,x:e.clientX,y:e.clientY}
    expand.setPointerCapture(e.pointerId)
    timer=setTimeout(()=>{quick.hidden=false;trackQuick(e)},180)
  }
  expand.onpointermove=e=>{
    if(finger?.id===e.pointerId)trackQuick(e)
  }
  expand.onpointerup=e=>{
    if(finger?.id!==e.pointerId)return
    const target=trackQuick(e),tap=!finger.dragged&&quick.hidden
    resetQuick()
    if(target)send(...target)
    else if(tap)toggle()
  }
  expand.onlostpointercapture=expand.onpointercancel=e=>{
    if(finger?.id===e.pointerId)resetQuick()
  }
  expand.onclick=e=>{
    if(!touchPress||!e.detail)toggle()
  }
  panel.querySelector('header button').onclick=close
  panel.onpointerdown=e=>{if(e.target===panel||e.button===2)close()}
  map.onpointermove=e=>{
    if(e.pointerType==='mouse')hover=locationOn(map,e.clientX,e.clientY)
  }
  map.onpointerleave=()=>hover=null
  map.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button!==2)return
    const point=locationOn(map,e.clientX,e.clientY)
    if(point)view.mapOrders.walk(point,e)
    // Keep the larger map open while adding more stops.
    if(e.shiftKey)e.stopPropagation()
  }
  map.onclick=e=>{
    const point=locationOn(map,e.clientX,e.clientY)
    if(point)send(selected,point)
  }
  for(const b of buttons){
    b.onpointerdown=e=>{
      if(e.button!==0||drag!=null)return
      drag=e.pointerId
      b.setPointerCapture(drag)
      choose(b.dataset.call)
    }
    b.onpointerup=e=>{
      if(e.pointerId!==drag)return
      drag=null
      const point=locationOn(map,e.clientX,e.clientY)
      if(point)send(selected,point)
    }
    b.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null}
    b.onclick=()=>choose(b.dataset.call)
  }
  root.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse')pointer=[e.clientX,e.clientY]
  },{signal})
  root.addEventListener('pointerleave',()=>pointer=null,{signal})
  function key(k,shift=false){
    if(k==='escape'&&press){resetDirect();return true}
    if(k==='m'){toggle();return true}
    const command=(shift&&reports.find(c=>c[2]==='shift+'+k))||commands.find(c=>c[2]===k)
    if(!panel.hidden){
      if(g.input.order?.goal&&['w','a','s','d','x'].includes(k)){
        close()
        return false
      }
      if(k==='escape')close()
      if(command)choose(command[0])
      return true
    }
    if(!command)return false
    let point=pointer&&locationOn(mini,...pointer)
    if(!point&&pointer&&document.elementFromPoint(...pointer)?.id==='overlay'){
      const offset=view.aim(...pointer)
      point={x:g.player.x+offset.x,y:g.player.y+offset.y}
    }
    send(command[0],point||g.player)
    return true
  }
  return {draw,syncMap,close,key,fit,get open(){return !panel.hidden||!target.hidden}}
}
