import {steeringActive} from './stick-zone.js'
import {movementWheel as wheel} from './assets/joystick.js'
import {skillAnchors} from './assets/skill-anchors.js'

const {reference,extent,delta,anchor,offset,diameter}=wheel
// At the reference aspect the 240-unit wheel sits at 30% of the
// bottom-left input region. The prefab scales offsets by screen width.
function home(i){
  const ratio=extent[i]*anchor[i]
  const inset=(delta[i]*anchor[i]+offset[i])/reference[0]
  return 'calc('+100*ratio+'% + '+inset+' * var(--safe-width) - var(--stick-size) / 2)'
}
const style=[
  '--stick-x:'+home(0),'--stick-y:'+home(1),
  '--axis-width:calc(var(--safe-width) * '+diameter/reference[0]+')',
  '--axis-height:calc(var(--safe-height) * '+diameter/reference[1]+')',
  '--axis-portrait:calc(var(--b) * '+diameter/skillAnchors.diameter+')'
].join(';')

// Both joysticks use the same mirrored base and arc sprites, with
// different thumb, travel and border sizes in their respective panels.
export function axisMarkup(id,spec,style=''){
  const {diameter,indicator,indicatorOffset}=spec
  const percent=v=>100*v/diameter+'%'
  const sizes=[
    '--thumb-size:'+percent(spec.thumb),'--idle:'+spec.idle,
    '--arc-width:'+percent(indicator[0]),'--arc-height:'+percent(indicator[1]),
    '--arc-x:'+percent(indicatorOffset[0]),'--arc-y:'+percent(indicatorOffset[1])
  ].join(';')
  return '<div id="'+id+'" style="'+sizes+';'+style+'">'+
    '<img src="assets/cast-thumb.png" alt=""><div aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
    '<span aria-hidden="true"><b></b></span></div>'
}
export const stickMarkup=axisMarkup('stick',wheel,style)

export const floatingStick=mode=>mode==='follow'||mode==='visual'

// The two floating modes use the same physical origin. Fix Visual Only
// leaves the visible base at home while the hidden origin follows the drag.
export function stickDrag(rect,press,mode,deadZone=0){
  const homeX=rect.left+rect.width/2,homeY=rect.top+rect.height/2
  const floating=floatingStick(mode)
  let cx=floating?press.clientX:homeX,cy=floating?press.clientY:homeY
  let lastX=press.clientX,lastY=press.clientY
  const travel=rect.width*wheel.travel/diameter
  return e=>{
    // Ignore a repeated or subpixel-rounded lift. A flick can also end
    // at a new point before the browser delivers its first move.
    if(e.type==='pointerup'&&Math.hypot(e.clientX-lastX,e.clientY-lastY)<=.75)return null
    lastX=e.clientX
    lastY=e.clientY
    const dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy)
    const active=steeringActive(d,travel,deadZone,e.type==='pointerdown')
    const ratio=d>travel?travel/d:1
    const x=active?dx*ratio:0,y=active?dy*ratio:0
    if(floating&&d>travel){
      cx=e.clientX-x
      cy=e.clientY-y
    }
    return {active,x,y,left:mode==='follow'?cx-homeX:0,top:mode==='follow'?cy-homeY:0}
  }
}
