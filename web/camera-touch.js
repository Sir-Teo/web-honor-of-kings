import {cameraWheel as wheel,cameraShift as shift} from './assets/joystick.js'
import {axisMarkup} from './joystick.js'
import {holdControl,releaseControl} from './touch-layout.js'
import {wheelSkin} from './skill-wheel.js'
import {earlierMoves,trackTap} from './pointer-samples.js'

// Scale with the safe battle surface. Keep the control usable on small
// portrait screens, where the game's landscape anchors would be too small.
const unit='clamp(.55px,min(var(--safe-width) / '+wheel.reference[0]+',var(--safe-height) / '+wheel.reference[1]+'),1.6px)'
const length=value=>'calc(var(--camera-unit) * '+value+')'
const fieldStyle=[
  '--camera-unit:'+unit,'--camera-right:'+length(wheel.inset[0]),'--camera-top:'+length(wheel.inset[1]),
  'width:'+length(wheel.size[0]),'height:'+length(wheel.size[1])
].join(';')
const shiftStyle=[
  '--camera-unit:'+unit,'--eye-x:'+length(shift.inset[0]),'--eye-y:'+length(shift.inset[1]),
  '--eye-size:'+length(shift.size),'--eye-wheel:'+length(shift.diameter),
  '--eye-idle:'+shift.idle/255,'--eye-bg:'+shift.background/255
].join(';')
export const cameraMarkup='<div id="cameraArea" aria-hidden="true" style="'+fieldStyle+'">'+
  axisMarkup('cameraWheel',wheel,'width:'+length(wheel.diameter))+'</div>'+
  '<button id="cameraShift" hidden aria-label="Camera shift" title="Drag to shift the view. Tap to center." style="'+shiftStyle+'">'+
  wheelSkin('cameraBase')+'<img src="assets/camera-eye.png" alt=""></button>'

export function wheelVector(x,y,size){
  const d=Math.hypot(x,y),scale=size/wheel.diameter
  const travel=Math.min(d,wheel.travel*scale)
  const ux=x/(d||1),uy=y/(d||1)
  return {left:ux*travel,top:uy*travel,heading:d>=wheel.deadZone*scale&&d>0?{x:ux,y:uy}:null}
}

export function touchCamera(root,game,enabled){
  const area=root.querySelector('#cameraArea'),axis=area.firstElementChild
  const eye=root.querySelector('#cameraShift')
  const {input,settings}=game
  let size,home,press
  function pin(){
    // The dead zone and travel use the scale from the first touch.
    // Match the artwork to it while the safe area changes.
    if(home&&!area.style.position){
      holdControl(area,home)
      area.style.setProperty('--camera-unit',size/wheel.diameter+'px')
    }
    if(press&&!eye.style.position){
      holdControl(eye,press.box)
      eye.style.setProperty('--camera-unit',2*press.radius/shift.diameter+'px')
    }
  }
  function sync(){
    eye.hidden=!settings.cameraShift||settings.cameraMovement==='wheel'||!game.player.hp
    if(eye.hidden||root.classList.contains('desktop')){
      endShift()
      input.cameraOffset=null
    }
  }
  function start(x,y){
    if(press)return false
    const box=area.getBoundingClientRect()
    if(x<box.left||x>=box.right||y<box.top||y>=box.bottom)return false
    home=box
    size=axis.getBoundingClientRect().width
    const scale=size/wheel.diameter
    const limit=(v,i)=>Math.min(wheel.offsetMax[i]*scale,Math.max(wheel.offsetMin[i]*scale,v))
    // Clamp the visible base to the prefab's travel region. The finger's
    // first contact stays neutral even when the thumb is near an edge.
    const dx=limit(x-box.left-box.width/2,0),dy=limit(y-box.top-box.height/2,1)
    axis.style.transform='translate('+dx+'px,'+dy+'px)'
    axis.classList.add('engaged')
    return true
  }
  function turn(x,y){
    const {left,top,heading}=wheelVector(x,y,size)
    axis.firstChild.style.transform='translate('+left+'px,'+top+'px)'
    axis.classList.toggle('steering',!!heading)
    if(heading)axis.lastChild.style.transform='rotate('+Math.atan2(y,x)+'rad)'
    return heading
  }
  function hide(){
    home=null
    if(area.style.position)area.style.cssText=fieldStyle
    axis.classList.remove('engaged','steering')
    axis.firstChild.style.transform=''
  }
  eye.onpointerdown=e=>{
    if(e.button!==0||e.pointerType==='mouse'||!enabled()||press||input.camera||!game.player.hp)return
    const radius=eye.firstElementChild.getBoundingClientRect().width/2
    press={id:e.pointerId,x:e.clientX,y:e.clientY,radius,box:eye.getBoundingClientRect(),previous:input.cameraOffset}
    eye.setPointerCapture(press.id)
    eye.classList.add('engaged')
  }
  function checkDrag(e){
    if(!press.moved&&!trackTap(e,press,5))press.moved=true
  }
  function shiftView(e){
    if(press?.id!==e.pointerId)return
    // A drag can leave the tap radius and return in one browser event.
    // Use the whole path for the threshold and the last point for the view.
    if(!press.moved){
      earlierMoves(e,checkDrag)
      checkDrag(e)
      if(!press.moved)return
    }
    const dx=e.clientX-press.x,dy=e.clientY-press.y,d=Math.hypot(dx,dy)
    const length=Math.max(d,press.radius)
    const x=dx/length,y=dy/length
    input.cameraOffset={x,y}
    eye.lastElementChild.style.transform='translate('+x*press.radius+'px,'+y*press.radius+'px)'
  }
  function endShift(e){
    if(!press||e&&press.id!==e.pointerId)return
    if(e?.type==='pointerup'){
      shiftView(e)
      if(!press.moved)input.cameraOffset=null
    }else input.cameraOffset=press.previous
    press=null
    if(eye.style.position){
      eye.style.setProperty('--camera-unit',unit)
      releaseControl(eye)
    }
    eye.classList.remove('engaged')
    eye.lastElementChild.style.transform=''
  }
  sync()
  return {sync,start,turn,hide,shiftView,endShift,pin,get pointerId(){return press?.id}}
}
