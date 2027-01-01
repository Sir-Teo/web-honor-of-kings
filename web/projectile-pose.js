import {angelaActions} from './assets/angela-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'
import {caiYanActions} from './assets/cai-yan-actions.js'

function track({release,clip}){
  return {release:release/1000,duration:clip/1000}
}
const tracks={
  142:[track(angelaActions.barrage),track(angelaActions.cinders)],
  169:[null,track(houYiActions.afterglow),track({release:houYiActions.sunRelease,clip:houYiActions.sunClip})],
  184:[null,track(caiYanActions.note)]
}
export const projectileTrack=(id,slot)=>tracks[id]?.[slot]

// Preserve the sampled hand, book and bow positions through release.
// Fit only the follow-through to the remaining animation track.
export function projectilePose({release,duration},age,clip){
  if(age<=release)return age
  const length=(clip.rows.length-1)/clip.rate
  return release+(age-release)*(length-release)/(duration-release)
}
