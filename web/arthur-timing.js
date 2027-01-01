import {arthurActions} from './assets/arthur-actions.js'

const {charge,excalibur}=arthurActions
export const chargePrime=charge.prime/1000,whirlTrigger=arthurActions.whirl.trigger/1000
export const chargeOffset=charge.offset/1000
export const chargeWindow=charge.window/1000,chargeDistance=charge.distance/1000
export const chargeDash=charge.dash/1000,chargeContact=charge.contact/1000,chargeRecovery=charge.recovery/1000
export const excaliburReach=excalibur.reach/1000
export const sealLaunch=arthurActions.seal.launch/1000
export const leapStart=excalibur.start/1000,leapDuration=excalibur.dash/1000,leapOffset=excalibur.offset/1000
export const excaliburContact=excalibur.contact/1000,excaliburRecovery=excalibur.recovery/1000
export const excaliburDuration=excalibur.clip/1000,chargeDuration=charge.clip/1000
const field=a=>({radius:a.radius/1000,duration:a.duration/1000,scan:a.scan/1000,
  repeat:a.repeat/1000,limit:a.limit??Infinity})
export const whirl=field(arthurActions.whirl),seal=field(arthurActions.seal)
export const launchWindow=arthurActions.seal.launchWindow/1000

// Align the sword with each action event and preserve the follow-through.
function swordPose(age,clip,frame,contact,duration){
  const cue=frame/clip.rate,length=(clip.rows.length-1)/clip.rate
  return age<=contact?age*cue/contact:cue+(age-contact)*(length-cue)/(duration-contact)
}
export const chargeFrame=10
export const chargePose=(age,clip)=>swordPose(age,clip,chargeFrame,chargeContact,chargeDuration)
export const excaliburPose=(age,clip)=>swordPose(age,clip,11,excaliburContact,excaliburDuration)
