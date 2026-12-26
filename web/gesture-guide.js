import {earlierMoves,roundedLift} from './pointer-samples.js'
import {skillImage} from './heroes.js'
import {pointerDrag,wheelSkin,wheelStart,movedFromPress,edgeRatio,cancelGuard,skillPresentation} from './skill-wheel.js'

// Fit the three bootcamp clips to the selected wheel size. Position the
// hand relative to its first touch so the fingertip follows the same path
// in a compact settings panel as in the full-screen APK guide.
export function gestureFrame(clip,seconds,radius,target,edge){
  const row=clip.frames[Math.min(clip.frames.length-1,Math.floor(seconds*clip.rate))]
  const [scale,alpha,cancelAlpha,x,y,hx,hy,handAlpha,red]=row
  const dx=hx-clip.frames[0][5],dy=clip.frames[0][6]-hy
  const k=radius/105
  let handX=dx*k*.58,handY=dy*k*.58
  if(target){
    const end=clip.frames.at(-1)
    handX=dx/(end[5]-clip.frames[0][5])*(edge?radius*.67:target.x)
    handY=dy/(clip.frames[0][6]-end[6])*(edge?-radius*1.5:target.y)
  }
  return {scale,alpha,cancelAlpha,x:x*k,y:-y*k,handX,handY,handAlpha,cancel:red>.65}
}

export function gestureGuide(box,edgeSetting,read){
  const guide=document.createElement('details')
  guide.className='gestureGuide'
  guide.innerHTML=`<summary>Try touch aiming</summary>
    <div class="gestureLesson">
    <div class="gestureChoices"><button type="button">Skill 1</button><button type="button">Skill 2</button><button type="button">Cancel drag</button></div>
    <div class="gestureField">
      <div class="gestureTarget" aria-hidden="true">${wheelSkin('wheelCancel')}</div>
      <button type="button" class="gestureSkill"><img alt="" draggable="false"></button>
      <div class="gestureWheel" aria-hidden="true">${wheelSkin('wheelBase')}<img src="assets/stick.png" alt=""></div>
      <div class="gestureHand" aria-hidden="true"><img alt="" draggable="false">${wheelSkin('wheelShine')}</div>
    </div>
    <div class="gestureHint" role="status"></div></div>`
  box.querySelector('.cancelDelay').after(guide)
  const [first,second,cancel]=guide.querySelectorAll('.gestureChoices button')
  const field=guide.querySelector('.gestureField'),hint=guide.querySelector('.gestureHint')
  const skill=field.querySelector('button'),target=field.querySelector('.gestureTarget')
  const present=skillPresentation(skill)
  const wheel=field.querySelector('.gestureWheel'),hand=field.querySelector('.gestureHand')
  let slot=0,lesson='first',data,loading,raf,drag,radius,goal,edge,label
  const move=(el,x,y)=>el.style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`
  function paint({scale=1,x=0,y=0,alpha=1,cancel=false,waiting=false,cancelAlpha=1,handAlpha=0,handX=0,handY=0}={}){
    skill.firstChild.style.transform=`scale(${scale})`
    wheel.classList.toggle('active',cancel)
    target.classList.toggle('active',cancel)
    wheel.classList.toggle('waiting',waiting)
    target.classList.toggle('waiting',waiting)
    target.style.opacity=cancelAlpha
    wheel.style.opacity=alpha
    move(wheel.lastChild,x,y)
    hand.style.opacity=handAlpha
    move(hand,handX,handY)
  }
  function stop(){
    present()
    cancelAnimationFrame(raf)
    if(drag&&skill.hasPointerCapture(drag.id))skill.releasePointerCapture(drag.id)
    drag=null
  }
  function reset(){
    stop()
    if(!guide.open||!field.clientWidth)return
    const {hero,percent,delay}=read()
    edge=edgeSetting.checked
    // Preserve the selected ratio even on short screens by scaling the
    // entire example until the full cancellation boundary fits.
    const room=Math.min(field.clientWidth*.35,field.clientHeight*.38)
    const size=Math.min(54,field.clientWidth*.19,field.clientHeight*.23,room/(edge?edgeRatio:1)*100/percent)
    radius=size*percent/100
    goal={x:field.clientWidth*.42,y:-field.clientHeight*.44,width:size*1.08}
    skill.style.width=size+'px'
    move(wheel,0,0)
    wheel.style.width=radius*2+'px'
    hand.style.width=size*1.56*(data?.[lesson].handScale??.8)/.8+'px'
    target.style.width=goal.width+'px'
    move(target,goal.x,goal.y)
    target.hidden=edge
    wheel.classList.toggle('edge',edge)
    label=hero.name+' · '+hero.skills[slot][0]
    skill.setAttribute('aria-label','Drag to aim '+label)
    skill.firstChild.src=skillImage(hero,slot)
    const zone=edge?'past the dashed ring':'over ×'
    hint.textContent=label+' · Drag to aim. '+(delay?'Hold '+zone+' for '+delay+' ms to cancel.':'Release '+zone+' to cancel.')
    for(const [i,b] of [first,second,cancel].entries())
      b.setAttribute('aria-pressed',String(lesson===['first','second','cancel'][i]))
    paint()
  }
  function play(){
    reset()
    if(!data||!guide.open||!field.clientWidth)return
    const clip=data[lesson],start=performance.now()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    function draw(now){
      if(!field.isConnected||!field.clientWidth||!guide.open)return
      const time=reduced?1.1:Math.max(0,(now-start)/1000)
      if(time*clip.rate>=clip.frames.length){paint();return}
      paint(gestureFrame(clip,time,radius,lesson==='cancel'?goal:null,edge))
      if(!reduced)raf=requestAnimationFrame(draw)
    }
    draw(start)
  }
  guide.ontoggle=()=>{
    if(!guide.open){stop();return}
    reset()
    field.parentElement.scrollIntoView({block:'nearest'})
    if(data){play();return}
    if(loading)return
    hand.firstChild.src='assets/wheel-hand.png'
    loading=fetch('assets/gesture.json').then(r=>r.json()).then(clips=>{data=clips;if(!drag)play()})
      .catch(()=>{loading=null}) // Manual dragging works without the demo.
  }
  first.onclick=()=>{slot=0;lesson='first';play()}
  second.onclick=()=>{slot=1;lesson='second';play()}
  cancel.onclick=()=>{lesson='cancel';play()}
  // Chromium can suppress the next button click after a fast swipe,
  // even with touch-action:none. Only consume drags on the practice skill.
  skill.addEventListener('touchmove',e=>{
    if(drag&&e.cancelable)e.preventDefault()
  },{passive:false})
  skill.onpointerdown=e=>{
    if(drag||e.button!==0)return
    reset()
    skill.setPointerCapture(e.pointerId)
    const rect=skill.getBoundingClientRect()
    const {origin,delay,buffer}=read()
    drag={id:e.pointerId,buffer,guard:cancelGuard(delay),...wheelStart(e,rect,origin)}
    move(wheel,drag.x-rect.left-rect.width/2,drag.y-rect.top-rect.height/2)
    present(true)
  }
  function showDrag(){
    if(!drag||!guide.open||!field.isConnected)return
    const state=drag.guard.state(),waiting=state==='waiting'
    if(waiting)(edge?wheel:target).style.setProperty('--cancel-progress',drag.guard.progress())
    paint({...drag.aim,cancel:state==='active',waiting})
    const text=waiting?'Hold to cancel':state?'Release to cancel':drag.range?label+' · '+drag.range+'% of wheel radius':'Tap · Auto aim'
    if(hint.textContent!==text)hint.textContent=text
    if(waiting)raf=requestAnimationFrame(showDrag)
  }
  function aimSample(e){
    const manual=movedFromPress(e,drag,drag.buffer)
    if(manual&&e.pointerType!=='mouse'&&drag.lastX!=null&&roundedLift(e,drag.lastX,drag.lastY))return
    drag.lastX=e.clientX
    drag.lastY=e.clientY
    if(drag.range==null&&!manual)return
    const x=manual?e.clientX-drag.x:0,y=manual?e.clientY-drag.y:0
    const aim=pointerDrag(e,x,y,radius,edge,manual?target:null)
    drag.guard.move(manual&&aim.cancel,e.timeStamp)
    drag.aim=aim
    drag.range=Math.round(aim.fraction*100)
  }
  skill.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    earlierMoves(e,aimSample)
    aimSample(e)
    if(drag.range==null)return
    cancelAnimationFrame(raf)
    showDrag()
  }
  skill.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return
    skill.onpointermove(e)
    const {guard,range}=drag
    const cancel=guard.state(e.timeStamp)==='active'
    cancelAnimationFrame(raf)
    drag=null
    present(false)
    move(wheel,0,0)
    paint()
    hint.textContent=cancel?'Canceled · Drag again to practice':range?label+' · Released at '+range+'%':'Tap · Auto aim'
  }
  skill.onlostpointercapture=skill.onpointercancel=e=>{if(e.pointerId===drag?.id)reset()}
  skill.onclick=e=>{if(!e.detail)play()}
  edgeSetting.addEventListener('change',reset)
  new ResizeObserver(()=>{
    if(guide.open&&field.clientWidth&&(goal?.x!==field.clientWidth*.42||goal?.y!==-field.clientHeight*.44))reset()
  }).observe(field)
  return reset
}
