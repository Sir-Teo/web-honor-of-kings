import {Box3,Vector3} from './lib/three.module.min.js'
import {yingFraming} from './ying-motion.js'

// Measure the skinned body and its equipment in camera space, excluding
// detached skill effects. Keep the same fit throughout an idle loop.
function measure(model,rig,camera){
  const box=new Box3(),point=new Vector3()
  model.updateMatrixWorld(true)
  for(const mesh of rig.children){
    if(!mesh.isSkinnedMesh||!mesh.visible)continue
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      box.expandByPoint(point)
    }
  }
  return {yaw:model.rotation.y,box}
}

const forms={105:'Heavy',110:'Wings',193:'Armor',537:'Legacy'}

// In selection the team and loadout share the screen with the hero. Fit
// the weapon too, allowing a small shift for an off-center silhouette.
export function selectionFit({min,max},camera,portrait,expanded=false){
  const halfWidth=camera.right,mid=(camera.top+camera.bottom)/2
  const width=expanded?.74:portrait?.7:.77
  const shift=expanded?1:.24
  const height=expanded?2.904:portrait?2.36:2.71
  const zoom=Math.min(expanded?1.35:1.22,height/(max.y-min.y),
    2*width*halfWidth/(max.x-min.x),
    (width+shift)*halfWidth/Math.max(max.x,-min.x))
  const edge=width*halfWidth/zoom
  const x=Math.max(max.x-edge,Math.min(0,min.x+edge))/halfWidth
  // Keep the sole on the podium as the camera backs up.
  const floor=expanded?Math.max(.74,(max.y-min.y)*zoom/1.65-.88):.79
  return {zoom,x,y:(mid-min.y)/1.65-floor/zoom}
}

// These four idle variations all end on frame 181. Open the camera for
// the weapon arc, then blend back into the exact same resting view.
export function restFit(view,id,pose,camera){
  if(!pose||pose.name==='Idle')return view
  const aspect=camera.right/1.65
  const frame=pose.elapsed*30
  let shot=yingFraming(pose,aspect)
  if(!shot){
    const halberd=id===123
    const span=halberd?Math.max(5.4,5.5/aspect):Math.max(4.95,3.6/aspect)
    const p=Math.max(0,Math.min(1,(frame+9)/10,((halberd?190:117)-frame)/17))
    const weight=p*p*(3-2*p)
    shot={zoom:3.3/(3.3+(span-3.3)*weight),rise:(span-3.3)*.37*weight,weight}
  }
  const keep=1-shot.weight
  const mid=(camera.top+camera.bottom)/2
  const zoom=1/(1/shot.zoom+keep*(1/view.zoom-1))
  return {zoom,x:view.x*keep,y:(mid-1.35-shot.rise)/1.65+keep*(view.y-(mid-1.35)/1.65)}
}

// The preview owns its geometry and animation clock. Switching the camera
// only changes the stage bounds and the existing orthographic projection.
export function heroViewer(root,stage,actions,cycle,reduced,changeForm){
  const toggle=root.querySelector('#heroView')
  const panel=document.createElement('section')
  panel.id='heroViewer'
  panel.hidden=true
  panel.innerHTML=`<div class="viewerTop">
    <button class="leaveView" aria-keyshortcuts="Escape">‹ Back</button>
    <div><button aria-label="Previous hero" aria-keyshortcuts="ArrowLeft">‹</button>
      <strong aria-live="polite"></strong>
      <button aria-label="Next hero" aria-keyshortcuts="ArrowRight">›</button></div>
    <button class="viewActions" aria-keyshortcuts="V" aria-haspopup="dialog">Actions ▾</button>
    </div>
    <div class="viewerBottom">
      <div class="viewZoom">
        <button aria-pressed="true" aria-keyshortcuts="1" aria-label="Full body" title="Full body (1)"><img src="assets/viewer-body.png" alt=""><span>Full body</span></button>
        <button aria-pressed="false" aria-keyshortcuts="2" aria-label="Close-up" title="Close-up (2)"><img src="assets/viewer-close.png" alt=""><span>Close-up</span></button>
      </div>
      <button class="viewForm" aria-pressed="false" aria-keyshortcuts="3" hidden></button>
      <small>Drag to rotate · Tap to attack</small>
      <div class="viewSkills"></div>
    </div>`
  root.append(panel)
  const [back,prev,next,more,full,close,form]=panel.querySelectorAll('button')
  const icons=panel.querySelector('.viewSkills')
  const head=new Vector3(),origin=new Vector3(),touches=new Map()
  let podium
  let target=0,blend=0,last=0,pinch=0,fromKeyboard
  const fits=new Map()
  const vertical=matchMedia('(orientation: portrait)')
  const active=()=>!panel.hidden
  const held=()=>form.getAttribute('aria-pressed')==='true'
  function switchForm(on){
    form.setAttribute('aria-pressed',on)
    changeForm(on)
    stage.focus({preventScroll:true})
  }
  const releaseForm=()=>{if(held())switchForm(false)}
  form.onclick=()=>switchForm(!held())
  function zoom(value){
    target=Math.max(0,Math.min(1,value))
    full.setAttribute('aria-pressed',target===0)
    close.setAttribute('aria-pressed',target===1)
  }
  function show(on,keyboard=false){
    if(on&&toggle.hidden)return
    if(!on)releaseForm()
    panel.hidden=!on
    root.classList.toggle('viewing',on)
    toggle.setAttribute('aria-expanded',on)
    zoom(0)
    blend=last=pinch=0
    touches.clear()
    if(on){
      fromKeyboard=keyboard
      stage.focus({preventScroll:true})
    }
    else{
      root.style.removeProperty('--podium')
      podium=null
      const card=root.querySelector('.roster [aria-pressed=true]')
      card.scrollIntoView({block:'nearest',inline:'nearest'})
      const focus=fromKeyboard||toggle.hidden?card:toggle
      focus.focus({preventScroll:true})
    }
  }
  toggle.onclick=()=>show(true)
  back.onclick=()=>show(false)
  more.onclick=()=>actions.click()
  prev.onclick=()=>cycle(-1)
  next.onclick=()=>cycle(1)
  full.onclick=()=>zoom(0)
  close.onclick=()=>zoom(1)

  function skill(i){
    for(const [index,button] of [...icons.children].entries())
      button.setAttribute('aria-pressed',index===i)
  }
  function select(hero,buttons){
    fits.clear()
    const label=forms[hero.id]
    form.hidden=!label
    form.setAttribute('aria-pressed',false)
    form.textContent=label||''
    form.title=label?'Keep '+label+' on display (3)':''
    panel.querySelector('strong').textContent=hero.name
    icons.replaceChildren()
    for(const [i,button] of [...buttons].entries()){
      if(button.classList.contains('passive'))continue
      const item=button.cloneNode(true)
      item.onclick=()=>button.click()
      icons.append(item)
    }
    skill(-1)
    ready(false)
  }
  function ready(loaded){
    toggle.hidden=!loaded
    more.disabled=!loaded
    for(const button of [close,full,form,...icons.children])button.disabled=!loaded
  }
  function key(k){
    if(k==='c'){show(!active(),true);return true}
    if(!active())return false
    if(k==='escape')show(false)
    else if(k==='1'||k==='2')zoom(k==='1'?0:1)
    else if(k==='3'&&!form.hidden&&!form.disabled)form.click()
    else if(k==='+'||k==='=')zoom(target+.2)
    else if(k==='-')zoom(target-.2)
    else if(k==='v'&&!more.disabled)actions.click()
    else if('qertp'.includes(k))return false
    return true
  }
  stage.addEventListener('wheel',e=>{
    if(!active()||e.ctrlKey||e.metaKey)return
    e.preventDefault()
    zoom(target-e.deltaY*(e.deltaMode===1?16:1)/450)
  },{passive:false})
  function distance(){
    const [a,b]=touches.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  function down(e){
    if(!active()||e.pointerType!=='touch')return false
    touches.set(e.pointerId,e)
    if(touches.size<2)return false
    stage.setPointerCapture(e.pointerId)
    pinch=distance()
    return true
  }
  function move(e){
    if(!touches.has(e.pointerId))return false
    touches.set(e.pointerId,e)
    if(touches.size<2)return false
    const d=distance()
    zoom(target+(d-pinch)/Math.max(100,stage.clientWidth*.3))
    pinch=d
    return true
  }
  function up(e){touches.delete(e.pointerId)}
  function frame(camera,model,hero,aspect,now,idle,pose){
    const expanded=active()
    if(!expanded&&!idle)return
    const dt=Math.min(.1,(now-last)/1000)
    last=now
    blend=!expanded||reduced.matches?target:target+(blend-target)*Math.exp(-dt*14)
    if(Math.abs(blend-target)<.001)blend=target
    const rig=model.transformed?.visible?model.transformed:model.base||model
    camera.updateMatrixWorld()
    let wide=Math.min(camera.zoom,aspect*.98),x=0,y=0
    if(idle){
      // Each form has its own silhouette. Reuse its framing when toggling
      // back so a different sample of the idle loop cannot shift the zoom.
      const form=hero.id===105&&held()?'heavy':rig.suit?.visible?rig.suit:rig.openWing?.visible?rig.openWing:rig
      let fit=fits.get(form)
      if(!fit||fit.yaw!==model.rotation.y&&(!pose||pose.name==='Idle')){
        fit=measure(model,rig,camera)
        if(form==='heavy')fit.box.max.y+=.38
        fits.set(form,fit)
      }
      const view=selectionFit(fit.box,camera,vertical.matches,expanded)
      ;({zoom:wide,x,y}=restFit(view,hero.id,pose,camera))
    }
    const portrait=Math.min([112,114,184].includes(hero.id)?1.75:2.45,aspect*3.45)
    camera.zoom=wide+(portrait-wide)*blend
    camera.updateProjectionMatrix()
    const weight=camera.zoom*(1-blend)
    if(blend)rig.getObjectByName('Bip001 Head').getWorldPosition(head).project(camera)
    camera.setViewOffset(2,2,x*weight+head.x*blend,y*weight+(.19-head.y)*blend,2,2)
    if(expanded){
      // Use the projected ground, even for heroes hovering above it.
      // Stop panning once the floor is below the close-up frame.
      const floor=(1-origin.set(0,0,0).project(camera).y)*.5
      const next=Math.round(Math.max(.78,Math.min(1.18,floor))*1000)/1000
      if(next!==podium){
        podium=next
        root.style.setProperty('--podium',podium)
      }
    }
  }
  return {active,select,ready,skill,key,down,move,up,frame,held,releaseForm}
}
