import {movementWheel} from './assets/joystick.js'

// The pad and the in-match stick use the same fraction of full thumb travel.
// A rounded initial press may land just off center. Preserve fine turns after it.
export const maxStickZone=40
export function steeringActive(distance,travel,percent,press){
  const threshold=travel*Math.max(movementWheel.deadZone/movementWheel.travel,percent/100)
  return distance>Math.max(threshold,press?.75:1e-5)
}

export const stickZoneRow=`<div class="stickZone">
  <div class="stickTrial" aria-hidden="true">
    <div class="stickPad"><i></i></div>
    <span>Stopped</span>
  </div>
  <label for="stickDeadZone">Joystick dead zone
    <output for="stickDeadZone"></output>
    <input id="stickDeadZone" type="range" name="stickDeadZone" min="0" max="${maxStickZone}" step="1"
      aria-label="Joystick dead zone" aria-describedby="stickZoneHelp">
    <small id="stickZoneHelp">Drag the dot to test. Increase the blue area to ignore small movements near the center.</small>
  </label>
</div>`

export function bindStickZone(panel){
  const row=panel.querySelector('.stickZone'),input=row.querySelector('input')
  const pad=row.querySelector('.stickPad'),dot=pad.firstElementChild
  const out=row.querySelector('output'),state=pad.nextElementSibling
  let owner,center,x=0,y=0
  function show(){
    const moving=steeringActive(Math.hypot(x,y),1,input.valueAsNumber,false)
    pad.classList.toggle('moving',moving)
    state.textContent=moving?'Moving':'Stopped'
    dot.style.left=50+50*x+'%'
    dot.style.top=50+50*y+'%'
  }
  function update(){
    const percent=input.valueAsNumber
    out.textContent=percent?percent+'%':'Off'
    input.setAttribute('aria-valuetext',percent?percent+'% of thumb travel':'Off')
    input.style.setProperty('--level',100*percent/maxStickZone+'%')
    pad.style.setProperty('--zone',percent+'%')
    show()
  }
  function move(e){
    if(e.pointerId!==owner)return
    const dx=e.clientX-center.x,dy=e.clientY-center.y
    const scale=Math.max(center.radius,Math.hypot(dx,dy))
    x=dx/scale
    y=dy/scale
    show()
  }
  pad.onpointerdown=e=>{
    if(owner!=null||e.button!==0)return
    const rect=pad.getBoundingClientRect()
    center={x:rect.left+rect.width/2,y:rect.top+rect.height/2,radius:rect.width/2}
    owner=e.pointerId
    pad.setPointerCapture(owner)
    move(e)
  }
  pad.onpointermove=move
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(e.pointerId!==owner)return
    owner=null
    x=y=0
    show()
  }
  input.addEventListener('input',update)
  update()
}
