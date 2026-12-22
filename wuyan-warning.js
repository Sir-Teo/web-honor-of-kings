import {warningClips} from './assets/wuyan-warning.js'
import {shockAndAwe} from './wuyan.js'

// The nontransparent rim reaches pixel 241 in each mirrored quadrant.
export const warningExtent=shockAndAwe.width*256/241

export function warningFrame(enemy,age){
  const clip=enemy?warningClips.enemy:warningClips.ally
  const frame=Math.max(0,age*clip.rate),i=Math.floor(frame)
  const alpha=({opacity})=>i>=opacity.length-1?opacity.at(-1):
    opacity[i]+(opacity[i+1]-opacity[i])*(frame-i)
  return {rim:alpha(clip.rim),fill:alpha(clip.fill)}
}

// Both meshes share one origin. The rim quadrant spans 0.1 local units.
export function warningLayers(place,enemy,age){
  const clip=enemy?warningClips.enemy:warningClips.ally
  const {rim,fill}=warningFrame(enemy,age)
  const scale=warningExtent/.1
  // The substitute additive trail is brighter than the masked gold fill.
  place('warning',.13,scale*clip.fill.scale/clip.rim.scale,enemy?fill:fill*.34).material.color.fromArray(clip.fill.tint)
  place(enemy?'enemyRim':'rim',.15,scale,rim).material.color.fromArray(clip.rim.tint)
}
