import {confirmation as clip} from './assets/match-confirm.js'
import {art} from './heroes.js'

export const confirmationSeconds=(clip.fill.length-1)/clip.rate

function team(red,pick){
  const slots=clip.slots.slice(red?5:0,red?10:5)
  return `<div class="readyTeam ${red?'red':'blue'}" aria-label="${red?'5 opponents':'You and 4 allies'}">
    ${slots.map((x,i)=>{
      const own=!red&&!i
      return `<div class="readyPlayer${own?' own':''}" style="--slot:${x}">
        <img alt="" src="${own?art(pick):'assets/match-player-'+(red?'red':'blue')+'.png'}">
        <span>${own?'You':'AI'}</span>
      </div>`
    }).join('')}
  </div>`
}

function entrance(panel){
  if(!panel.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const animate=(selector,opacity,scale)=>{
    // Strip transparent lead-in frames so the local lobby responds immediately.
    const start=Math.max(0,opacity.findIndex(n=>n>0)-1)
    const end=opacity.findLastIndex((v,i)=>v!==1||scale&&scale[i]!==1)+1
    const frames=opacity.slice(start,end+1).map((value,i)=>scale?
      {opacity:value,transform:'scale('+scale[start+i]+')'}:{opacity:value})
    for(const node of panel.querySelectorAll(selector))
      node.animate(frames,{duration:(end-start)*1000/clip.rate})
  }
  animate('.readyMap',clip.arena)
  animate('.readyFrame',clip.frame)
  animate('.readyTeam',clip.players)
  animate('.readyCount',clip.count)
  animate('.readyClock',clip.clock)
  animate('.readyAccept',clip.show,clip.button)
}

export function confirmMatch(dialog,trigger,pick,level,competitive,enter){
  const panel=document.createElement('section')
  panel.className='matchConfirm'
  panel.setAttribute('aria-labelledby','readyTitle')
  panel.innerHTML=`<div class="readyBoard">
    <div class="readyHeading"><h2 id="readyTitle">Match found</h2>
      <span>5v5 · ${level} AI · ${competitive?'Draft':'Hero Selection'}</span></div>
    <div class="readyArena" aria-hidden="true">
      <img class="readyMap" src="assets/match-map.png" alt="">
      <img class="readyFrame" src="assets/match-diamond.png" alt="">
      <img class="readyOrbit" src="assets/match-orbit.png" alt="">
    </div>
    ${team(false,pick)}${team(true,pick)}
    <div class="readyStatus">
      <div class="readyClock" role="timer" aria-label="Seconds remaining"></div>
      <div class="readyCount">9 / 10 ready</div>
    </div>
    <div class="readyAction">
      <button class="readyAccept" aria-keyshortcuts="Enter">Confirm</button>
      <button class="readyCancel" aria-keyshortcuts="Escape">Cancel</button>
    </div>
  </div>`
  dialog.replaceChildren(panel)
  const timer=panel.querySelector('.readyClock'),accept=panel.querySelector('.readyAccept')
  const cancel=panel.querySelector('.readyCancel')
  const start=performance.now()
  const elapsed=()=>(performance.now()-start)/1000
  const ring=panel.querySelector('.readyOrbit')
  let request,closed=false,previous
  function finish(confirmed){
    if(closed)return
    closed=true
    cancelAnimationFrame(request)
    dialog.removeEventListener('cancel',escape)
    if(!panel.isConnected)return
    dialog.close()
    panel.remove()
    if(confirmed&&elapsed()<confirmationSeconds)enter()
    else trigger.focus({preventScroll:true})
  }
  function escape(e){
    e.preventDefault()
    finish(false)
  }
  function update(){
    if(!dialog.open||!panel.isConnected)return finish(false)
    const age=elapsed()
    if(age>=confirmationSeconds)return finish(false)
    const seconds=String(Math.ceil(confirmationSeconds-age))
    if(timer.textContent!==seconds)timer.textContent=seconds
    const index=Math.floor(age*clip.rate)
    if(previous!==clip.fill[index]){
      previous=clip.fill[index]
      ring.style.setProperty('--sweep',previous*360+'deg')
    }
    request=requestAnimationFrame(update)
  }
  dialog.addEventListener('cancel',escape)
  accept.onclick=()=>finish(true)
  cancel.onclick=()=>finish(false)
  panel.onkeydown=e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      const next=e.target===accept?cancel:accept
      next.focus()
    }
    if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
  }
  dialog.showModal()
  accept.focus({preventScroll:true})
  update()
  entrance(panel)
}
