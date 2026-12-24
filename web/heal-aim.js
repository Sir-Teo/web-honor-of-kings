import {shape} from './aim.js'
import {healAmount,healTargets} from './common.js'
import {restorePreview} from './kits.js'
import {songPreview} from './cai-yan.js'
import {fluxCovers} from './sun-bin.js'
import {fluxEstimate} from './team-aid.js'

// The field and teammate portraits share one set of recipients per paint.
// Keep zeroes in range. Tune can still protect a full-health teammate
// and Flux still grants movement speed before any projectiles arrive.
export function healAim(g,spec){
  const p=g.player
  if(!p.hp||g.input.cancel||g.input.castError||!spec)return
  if(p.common==='heal'&&spec===shape(p.hero,3,'heal')){
    const targets=healTargets(g,p).map(target=>({target,amount:restorePreview(target,healAmount(target),g.time)}))
    return {name:'Heal',targets}
  }
  if(p.hero.id===184){
    if(spec===shape(p.hero,0))return {name:'Hymn',targets:songPreview(g,p,0)}
    if(spec===shape(p.hero,2))return {name:'Tune',targets:songPreview(g,p,2)}
  }
  if(p.hero.id===118&&spec===shape(p.hero,1)){
    const targets=g.heroes.filter(h=>fluxCovers(p,h)).map(target=>({target,amount:fluxEstimate(g,p,target)}))
    return {name:'Time Flux',targets}
  }
}
