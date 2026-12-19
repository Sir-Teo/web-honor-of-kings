import {commands,mapSignal,sendSignal,signalIcon} from './signals.js'

function locationOn(el,x,y){
  const b=el.getBoundingClientRect()
  if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)
    return {x:100*(x-b.left)/b.width,y:100*(y-b.top)/b.height}
}

export function signalPanel(root,g,view,clear,signal){
  const mini=root.querySelector('#mini')
  mini.parentElement.insertAdjacentHTML('beforeend',`
    <button id="expandMap" title="M · Team signals" aria-label="Team signals">+</button>
    <aside id="quickSignals" hidden aria-hidden="true">
      ${commands.map(([type,name])=>`<span data-quick="${type}"><img src="assets/signal-${type}.png" alt="">${name}</span>`).join('')}
      <small></small>
    </aside>
    <section id="signalMap" hidden>
      <header>Team signals <span id="routeHint" hidden></span><button aria-label="Close signals">×</button></header>
      <canvas width="480" height="480" aria-label="Choose signal location"></canvas>
      <div>${commands.map(([type,name,key])=>`<button data-call="${type}">
        <img src="assets/signal-${type}.png" alt="">${name}<kbd>${key.toUpperCase()}</kbd>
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
  function draw(){
    const cooling=g.call?.ready>g.time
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
    pen.drawImage(mini,0,0,map.width,map.height)
  }
  function toggle(){
    if(!panel.hidden)return close()
    clear()
    instruction=root.classList.contains('desktop')?'Click to signal · Right-click to walk · Ctrl to attack-move · Shift to queue':touchHint
    preview(hint,null,instruction)
    choose('auto')
    panel.hidden=false
    draw()
  }
  function send(type,point){
    if(sendSignal(g,type,point))close()
    else if(!panel.hidden){
      if(g.call?.ready>g.time)preview(hint,null,'Wait a moment, then tap again')
      else close()
    }
  }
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
    if(!touchPress||finger||!panel.hidden)return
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
    if(point)g.order(point,null,e.shiftKey,e.ctrlKey)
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
  function key(k){
    if(k==='m'){toggle();return true}
    const command=commands.find(c=>c[2]===k)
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
  return {draw,close,key,get open(){return !panel.hidden}}
}
