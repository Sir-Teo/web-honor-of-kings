import {attackControls} from './assets/attack-controls.js'
import {wheelControls} from './assets/wheel-controls.js'
import {skillPress,skillRecast,skillCursor as cursor} from './assets/skill-controls.js'
import {skillAnchors} from './assets/skill-anchors.js'

// Keep the height-matched native position inside the safe area. Bound the
// size by the skill sockets on portrait phones and wide desktop layouts.
export const castStyle=[
  '--recast-inset:'+50*(1-skillRecast.diameter/skillRecast.face)+'%',
  '--cancel-size:clamp(44px,calc(var(--safe-height) * '+cursor.cancel/cursor.height+'),calc(var(--b) * '+cursor.cancel/skillAnchors.diameter+'))',
  '--cancel-center:calc(var(--safe-height) * '+cursor.right/cursor.height+')',
  '--cancel-y:'+100*cursor.top/cursor.height+'%',
  '--thumb:'+100*cursor.thumb/cursor.size+'%',
  '--edge-width:'+100*cursor.edge[0]/cursor.size+'%',
  '--edge-height:'+100*cursor.edge[1]/cursor.size+'%'
].join(';')

// Multiply the sprite channels by Unity's Image.color without losing the
// dark bevel or the translucent ridges in the source texture.
function tint(name,[r,g,b]){
  return `<filter id="cast-${name}" color-interpolation-filters="sRGB"><feColorMatrix values="
    ${r/255} 0 0 0 0
    0 ${g/255} 0 0 0
    0 0 ${b/255} 0 0
    0 0 0 1 0"/></filter>`
}
export const castFilters=`<svg width="0" height="0" aria-hidden="true"><defs>
  ${tint('normal',cursor.normal)}${tint('active',cursor.active)}
</defs></svg>`

// Animate Present independently of the pointer region, skill upgrade and
// keyboard label. A short tap still plays the full release clip.
export function skillPresentation(button){
  const {pressed,frames,rate}=skillPress
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let animation
  return down=>{
    animation?.cancel()
    animation=null
    if(down==null||reduced.matches)return
    const scales=down?[1,pressed]:[pressed,1]
    animation=button.animate(scales.map(scale=>({'--skill-scale':String(scale)})),
      {duration:1000*frames/rate,fill:down?'forwards':'none'})
  }
}

export function skillFeedback(signal){
  const owners=new Map(),animations=new Map()
  function play(button,down){
    if(!animations.has(button))animations.set(button,skillPresentation(button))
    animations.get(button)(down)
  }
  function press(button,id){
    owners.set(id,button)
    play(button,true)
  }
  function release(id){
    const button=owners.get(id)
    if(!button)return
    owners.delete(id)
    tap(button)
  }
  function clear(){
    owners.clear()
    for(const reset of animations.values())reset()
    animations.clear()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(event,e=>release(e.pointerId),{capture:true,signal})
  signal.addEventListener('abort',clear,{once:true})
  function tap(button){
    if(![...owners.values()].includes(button))play(button,false)
  }
  return {press,release,tap,clear}
}

const presets={quick:78,normal:110,precise:155}
const wheelModes=[...Object.keys(presets),'custom']
export const validMode=mode=>wheelModes.includes(mode)
export const radiusPercent=value=>Number.isInteger(value)&&value>=65&&value<=175?value:presets.normal

export function wheelPercent(settings,id){
  const entry=settings.aimByHero?.[id]
  const local=validMode(entry?.mode)
  const mode=local?entry.mode:settings.skillWheel
  if(!validMode(mode))return presets.normal
  return mode==='custom'?radiusPercent(local?entry.radius:settings.skillRadius):presets[mode]
}

export function wheelRadius(settings,id,width,touch){
  return width*(touch?wheelPercent(settings,id):presets.normal)/100
}

export const validOrigin=value=>wheelControls.origins.includes(value)
export function wheelOrigin(settings,id){
  const local=settings.aimByHero?.[id]?.origin
  if(validOrigin(local))return local
  return validOrigin(settings.wheelOrigin)?settings.wheelOrigin:'finger'
}

// Preserve both the initial contact and the center of a fixed wheel.
export function wheelStart(e,rect,origin){
  return {startX:e.clientX,startY:e.clientY,
    x:origin==='fixed'?rect.left+rect.width/2:e.clientX,
    y:origin==='fixed'?rect.top+rect.height/2:e.clientY}
}

// Draw the actual touch thresholds, independent of wheel travel. A
// fixed wheel accepts a tap at its center or at the first contact.
const dragThreshold=10
export const skillTapRadius=(buffer=attackControls.buffer.preset)=>dragThreshold*buffer/attackControls.buffer.preset
export const aimBuffer='<span class="aimBuffer" aria-hidden="true"></span>'
export function sizeAimBuffer(wheel,radius,start){
  const x=start?start.startX-start.x:0,y=start?start.startY-start.y:0
  wheel.style.setProperty('--tap-size',2*radius+'px')
  wheel.style.setProperty('--tap-x',x+'px')
  wheel.style.setProperty('--tap-y',y+'px')
  wheel.classList.toggle('offsetTap',Math.hypot(x,y)>=1)
  wheel.classList.remove('tapAim')
}

// A release back inside the buffer is a smart tap, even after a long
// swipe. A stationary press on the rim must also remain a tap.
export function movedFromPress(e,start,buffer){
  const radius=skillTapRadius(buffer)
  return Math.hypot(e.clientX-start.startX,e.clientY-start.startY)>radius&&
    (start.x===start.startX&&start.y===start.startY||Math.hypot(e.clientX-start.x,e.clientY-start.y)>radius)
}

// The APK stores one lower-left quarter of each circular control.
export const wheelSkin=name=>`<span class="wheelSkin ${name}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`
export const edgeRatio=1.35

// The APK names both modes and the skills that benefit. The response
// curve is a browser calibration. Use angular displacement from the
// starting heading, so repeated pointer events never accumulate drift.
const fineLimit=1-Math.cos(Math.PI/12)
export function minimapWheel(hero,slot,mode){
  const skills=wheelControls.minimapAim.skills[hero.id]
  if(mode==='direct'||!skills?.includes(slot===hero.skills.length-1?'ultimate':slot+1))return
  let previous,anchor
  return (drag,holdingMap,{wasActive=false,active=drag.cancel}={})=>{
    // An armed cancellation breaks the heading even when no frame
    // was painted between the deadline and leaving the zone.
    if(wasActive)anchor=previous=null
    if(!drag.fraction||active){
      previous=anchor=null
      return drag
    }
    // Either finger can arrive first. Keep the chosen heading if the map
    // finger lifts before the cast finger. Returning to the buffer resets it.
    if(!anchor&&holdingMap)anchor=previous||drag
    if(!anchor)return previous=drag
    const length=Math.hypot(drag.x,drag.y)
    const scale=length/Math.hypot(anchor.x,anchor.y)
    const x=anchor.x*scale,y=anchor.y*scale
    const turn=1-(drag.x*x+drag.y*y)/(length*length)
    if(turn>=fineLimit)return anchor=drag
    // A small correction travels one third as far. Blend back to direct
    // steering by 15 degrees and preserve the physical thumb radius.
    const t=Math.max(0,turn/fineLimit)
    const gain=(1+2*t*t*(3-2*t))/3
    const dx=x+(drag.x-x)*gain,dy=y+(drag.y-y)*gain
    const k=length/Math.hypot(dx,dy)
    return {...drag,x:dx*k,y:dy*k}
  }
}

export function cancelDelay(ms){
  return Number.isInteger(ms)&&ms>=wheelControls.minimum&&ms<=wheelControls.maximum?ms:0
}

// Use the same clock in a live match and in the paused practice panel.
// Repeated moves inside the zone must not restart the timer.
export function cancelGuard(ms){
  const delay=cancelDelay(ms)
  let deadline=null
  return {
    move(inside,now=performance.now()){
      if(!inside)deadline=null
      else deadline??=now+delay
    },
    state(now=performance.now()){
      return deadline==null?'':now<deadline?'waiting':'active'
    },
    progress(now=performance.now()){
      if(deadline==null)return 0
      return !delay||now>=deadline?1:Math.max(0,1-(deadline-now)/delay)
    }
  }
}

// Use the live element or its saved, fractional touch bounds.
// Dragging past the wheel never needs to measure the hidden Cancel button.
export function pointerDrag(e,x,y,radius,edge,target){
  if(edge||!target)return wheelDrag(x,y,radius,edge,Infinity,0)
  const {left,top,width,height}=target.getBoundingClientRect?.()??target
  const distance=Math.hypot(e.clientX-left-width/2,e.clientY-top-height/2)
  return wheelDrag(x,y,radius,edge,distance,width)
}

// Keep the full Cancel tap target in place. A queued ground marker
// can be under either edge, even with no visible enemy at its center.
export function cancelCaption(box,[x,y],radius,actor){
  const dx=x-box.left-box.width/2,dy=y-box.top-box.height/2
  if(Math.hypot(dx,dy)>=box.width/2+radius)return
  // The upper caption puts its × on the left rim. A hero passing
  // down that edge can cover the × and the lower label at once.
  if(actor&&dx<0&&-dx<radius+box.width*.35&&dy>0&&dy<box.height*.25+radius&&
     Math.hypot(actor[0]-box.left-box.width*.14,actor[1]-box.top-box.height*.09)<box.width*.25)return 'icon'
  // A distant landing ring can graze the rim without reaching the
  // caption. Keep the upper half clear for the hero still taking off.
  if(dy>0&&actor&&cancelCaption(box,actor,0)==='bottom'){
    if(Math.abs(dx)>radius+box.width*.35)return 'bottom'
    // When the actor covers the top line and the predicted marker
    // covers the bottom line, leave both visible with a rim icon.
    if(Math.abs(dx)<box.width*.25&&dy>box.height*.2&&dy<box.height*.25+radius&&
       Math.abs(actor[0]-box.left-box.width/2)<box.width*.25&&
       actor[1]<box.top+box.height*.4)return 'icon'
  }
  return dy>0?'top':'bottom'
}

export const cancelRadius=width=>width*.65

export function wheelDrag(x,y,radius,edge,cancelDistance,cancelWidth){
  const d=Math.hypot(x,y)
  const scale=radius/Math.max(d,radius)
  return {x:x*scale,y:y*scale,fraction:Math.min(1,d/radius),
    cancel:edge?d>radius*edgeRatio:cancelDistance<=cancelRadius(cancelWidth)}
}
