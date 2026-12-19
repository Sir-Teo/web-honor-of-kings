import {Box3,Vector3} from './lib/three.module.min.js'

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

const forms={110:'Wings',193:'Armor',537:'Legacy'}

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
  const head=new Vector3(),touches=new Map()
  let target=0,blend=0,last=0,pinch=0,fromKeyboard
  const fits=new Map()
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
  function frame(camera,model,hero,aspect,now,idle){
    if(!active())return
    const dt=Math.min(.1,(now-last)/1000)
    last=now
    blend=reduced.matches?target:target+(blend-target)*Math.exp(-dt*14)
    if(Math.abs(blend-target)<.001)blend=target
    const rig=model.transformed?.visible?model.transformed:model.base||model
    camera.updateMatrixWorld()
    let wide=Math.min(camera.zoom,aspect*.98),x=0,y=0
    if(idle){
      // Each form has its own silhouette. Reuse its framing when toggling
      // back so a different sample of the idle loop cannot shift the zoom.
      const form=rig.suit?.visible?rig.suit:rig.openWing?.visible?rig.openWing:rig
      let fit=fits.get(form)
      if(!fit||fit.yaw!==model.rotation.y){
        fit=measure(model,rig,camera)
        fits.set(form,fit)
      }
      const {min,max}=fit.box
      const half=(camera.top-camera.bottom)/2
      wide=Math.min(1.35,1.76*half/(max.y-min.y),1.66*camera.right/(max.x-min.x))
      // Center the torso where possible. Only move it sideways when a
      // long weapon would otherwise extend beyond the edge of the stage.
      const limit=.83*camera.right/wide
      x=Math.max(max.x-limit,Math.min(0,min.x+limit))/camera.right
      // Rest the feet on the podium unless the head needs more space.
      const floor=Math.max(.74,(max.y-min.y)*wide/half-.88)
      y=((camera.top+camera.bottom)/2-min.y)/half-floor/wide
    }
    const portrait=Math.min([112,114,184].includes(hero.id)?1.75:2.45,aspect*3.45)
    camera.zoom=wide+(portrait-wide)*blend
    camera.updateProjectionMatrix()
    const weight=camera.zoom*(1-blend)
    if(blend)rig.getObjectByName('Bip001 Head').getWorldPosition(head).project(camera)
    camera.setViewOffset(2,2,x*weight+head.x*blend,y*weight+(.19-head.y)*blend,2,2)
  }
  return {active,select,ready,skill,key,down,move,up,frame,held,releaseForm}
}
