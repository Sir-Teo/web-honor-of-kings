import {capeAction} from './assets/blazing-cape.js'
import {advanceTime} from './match-clock.js'
import {applyImperil} from './kits.js'

export const capeRadius=capeAction.radius/1000
export const capeInterval=capeAction.interval/1000
export const capePower=(u,v)=>u.max*(v.hero?.015:.03)

// Scan after displacement and released shots, before either team walks.
// A time jump skips old pulses instead of hitting once per catch-up tick.
export function capeTick(g,u,dt){
  const t=g.time
  u.capeAt??=advanceTime(t,capeInterval-dt)
  if(t+1e-8<u.capeAt)return
  const elapsed=Math.floor((t-u.capeAt+1e-8)/capeInterval)
  u.capeAt=advanceTime(u.capeAt,(elapsed+1)*capeInterval)
  u.capePulse=t
  for(const v of g.enemies(u,capeRadius)){
    if(v.kind==='tower'||v.kind==='base'||g.damageBlocked(v,false))continue
    applyImperil(v,t,1331)
    g.hurt(u,v,capePower(u,v),true,false,true,'Conflagration')
  }
}
