import {liuShanActions} from './assets/liu-shan-actions.js'

const {slam,claw,spin}=liuShanActions
export const empowerDuration=liuShanActions.empower/1000
export const slamLaunch=slam.launch/1000,clawStun=claw.stun/1000
export const spinSlowDuration=spin.slow.duration/1000
export const slamContact=slam.contact/1000,slamRecovery=slam.recovery/1000
export const slamRadius=slam.radius/1000,slamForward=slam.forward/1000
export const clawStart=claw.trail/1000,clawContact=claw.contact/1000,clawRecovery=claw.recovery/1000
export const clawShape={kind:'box',reach:(claw.forward+claw.depth/2)/1000,
  offset:claw.forward/1000,width:claw.width/2000,depth:claw.depth/2000}

export const clawArea={lo:clawShape.offset-clawShape.depth,hi:clawShape.reach,width:clawShape.width}

export const spinStart=spin.start/1000,spinDuration=spin.duration/1000,spinEnd=spinStart+spinDuration
export const spinInterval=spin.interval/1000,spinRadius=spin.radius/1000,spinTicks=spin.hits
export const mechPulseAt=(cast,index)=>cast.start+spinStart+spinInterval*index
export const slowEvery=spin.slowInterval/spin.interval
export const slowingPulse=index=>index%slowEvery===0
export const mechDurations={Spell1_atk:slam.clip/1000,Spell2:claw.clip/1000,Spell3:spin.clip/1000}
export const ahead=(p,v,offset)=>({x:p.x+v.x*offset,y:p.y+v.y*offset})

// On the playable model the fists meet on frame 14 and land on frame 20.
// Fit both sides of each contact to the action, preserving the full tail.
export function mechPose(name,age,clip){
  const jump=name==='Spell1_atk',contact=jump?slamContact:clawContact
  const frame=jump?20:14,last=clip.rows.length-1
  const at=age<contact?frame*age/contact:
    frame+(last-frame)*(age-contact)/(mechDurations[name]-contact)
  return at/clip.rate
}
