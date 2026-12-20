import {wheelControls} from './assets/wheel-controls.js'

const presets={quick:78,normal:110,precise:155}
export const wheelModes=[...Object.keys(presets),'custom']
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

// The tap threshold always starts at contact, even when a player presses
// the edge of a fixed button. Only aiming and edge cancellation use its center.
export function wheelStart(e,rect,origin){
  return {startX:e.clientX,startY:e.clientY,
    x:origin==='fixed'?rect.left+rect.width/2:e.clientX,
    y:origin==='fixed'?rect.top+rect.height/2:e.clientY}
}
export function movedFromPress(e,start){
  return Math.hypot(e.clientX-start.startX,e.clientY-start.startY)>dragThreshold
}

// The APK stores one lower-left quarter of each circular control.
export const wheelSkin=name=>`<span class="wheelSkin ${name}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`
export const dragThreshold=10
export const edgeRatio=1.35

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
    }
  }
}

export function wheelDrag(x,y,radius,edge,cancelDistance,cancelWidth){
  const d=Math.hypot(x,y)
  const scale=radius/Math.max(d,radius)
  return {x:x*scale,y:y*scale,fraction:Math.min(1,d/radius),
    cancel:edge?d>radius*edgeRatio:cancelDistance<=cancelWidth*.65}
}
