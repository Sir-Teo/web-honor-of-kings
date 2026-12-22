import {consortYuActions} from './assets/consort-yu-actions.js'

const {oak,vault}=consortYuActions
export const oakRelease=oak.release/1000,oakLock=oak.recovery/1000,oakDuration=oak.duration/1000
export const vaultContact=vault.contact/1000,vaultLanding=vault.landing/1000
const takeoff=vault.takeoff/1000,arrival=vault.arrival/1000,retreat=vault.retreat/1000
const phase=(t,start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)))
export const vaultApproach=t=>phase(t,takeoff,arrival)
export const vaultReturn=t=>phase(t,retreat,vaultLanding)
export const vaultRelease=(i,count)=>vault.releases[count-1][i]/1000

// Animation time in seconds. Preserve the bow drop at frame 30, the
// ultimate's contact at frame 9 and the landing at frame 36. Fit the
// airborne poses to the return, then play the recovery at native speed.
export const oakPose=t=>t<=oakRelease?t/oakRelease:
  1+1.5*phase(t,oakRelease,oakDuration)
export const vaultDuration=vaultLanding+(50-36)/30
export const vaultPose=t=>t<vaultContact?t:t<vaultLanding?
  vaultContact+(36/30-vaultContact)*phase(t,vaultContact,vaultLanding):
  36/30+t-vaultLanding
