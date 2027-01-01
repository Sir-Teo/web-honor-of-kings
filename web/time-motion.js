import {sunBinActions} from './assets/sun-bin-actions.js'

const throws=[sunBinActions.bomb,null,sunBinActions.lapse]
export const timeDuration=throws.map(cast=>cast&&(cast.start+cast.clip)/1000)

// The first forward frame of the two-handed throw and the left hand's
// furthest reach are visual cues. Pin them to the action's launch event.
export function timePose(slot,age,clip){
  const {start,release,clip:span}=throws[slot]
  const hand=slot===0?8:6
  const t=age*1000
  if(t<=start)return 0
  if(t<=release)return hand*(t-start)/(release-start)/clip.rate
  const tail=Math.min(1,(t-release)/(start+span-release))
  return (hand+tail*(clip.rows.length-1-hand))/clip.rate
}
