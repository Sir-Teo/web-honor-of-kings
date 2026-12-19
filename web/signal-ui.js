import {commands,sendSignal} from './signals.js'

function locationOn(el,x,y){
  const b=el.getBoundingClientRect()
  if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)
    return {x:100*(x-b.left)/b.width,y:100*(y-b.top)/b.height}
}

export function signalPanel(root,g,view,clear,signal){
  const mini=root.querySelector('#mini')
  root.insertAdjacentHTML('beforeend',`
    <button id="expandMap" title="M · Team signals" aria-label="Team signals">+</button>
    <section id="signalMap" hidden>
      <header>Team signals <button aria-label="Close signals">×</button></header>
      <canvas width="480" height="480" aria-label="Choose signal location"></canvas>
      <div>${commands.map(([type,name,key])=>`<button data-call="${type}">
        <img src="assets/signal-${type}.png" alt="">${name}<kbd>${key.toUpperCase()}</kbd>
      </button>`).join('')}</div>
      <small>Tap an objective or choose a signal</small>
    </section>`)
  const panel=root.querySelector('#signalMap'),map=panel.querySelector('canvas')
  const hint=panel.querySelector('small'),touchHint=hint.textContent
  let instruction=touchHint
  const pen=map.getContext('2d'),buttons=panel.querySelectorAll('[data-call]')
  let pointer,drag,selected
  function choose(type){
    selected=type
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.call===type)
  }
  function close(){
    panel.hidden=true
    drag=null
  }
  function draw(){
    if(panel.hidden)return
    if(!(g.call?.ready>g.time)&&hint.textContent!==instruction)hint.textContent=instruction
    pen.drawImage(mini,0,0,map.width,map.height)
  }
  function toggle(){
    if(!panel.hidden)return close()
    clear()
    instruction=root.classList.contains('desktop')?'Click to signal · Right-click to walk · Shift + right-click to add a stop':touchHint
    hint.textContent=instruction
    choose('auto')
    panel.hidden=false
    draw()
  }
  function send(type,point){
    if(sendSignal(g,type,point))close()
    else if(!panel.hidden){
      if(g.call?.ready>g.time)hint.textContent='Wait a moment, then tap again'
      else close()
    }
  }
  root.querySelector('#expandMap').onclick=toggle
  panel.querySelector('header button').onclick=close
  panel.onpointerdown=e=>{if(e.target===panel||e.button===2)close()}
  map.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button!==2)return
    const point=locationOn(map,e.clientX,e.clientY)
    if(point)g.order(point,null,e.shiftKey)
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
