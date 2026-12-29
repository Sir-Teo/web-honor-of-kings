import {tickRate,impactTime} from './match-clock.js'
import {takeoffTick,halberdLandingPoint} from './lu-bu.js'
import {qiaoActions} from './assets/qiao-actions.js'
import {fanOrigin} from './assets/shot-origins.js'

const {fan,wind,storm}=qiaoActions
export const fanRelease=fan.release/1000,fanSpeed=fan.speed/1000,fanHeight=fan.height/1000
export const fanDistance=fan.distance/1000,fanWidth=fan.width/2000,fanFront=fan.depth/2000
export const windWarning=wind.warning/1000,windRelease=wind.release/1000
export const windHit=(wind.release+wind.delay)/1000
export const windBloom=(wind.release+wind.bloom)/1000,windEnd=windBloom+wind.lifetime/1000
export const windActive=wind.active/1000,windRadius=wind.radius/1000
export const windScans=Math.ceil(windActive*tickRate)
export const windLast=windHit+(windScans-1)/tickRate

export const windLaunch=1.5
export function windZone(center,start){
  return {x:center.x,y:center.y,radius:windRadius,at:start+windHit,lastScan:start+windLast}
}

// A target can enter on any remaining scan. Untargetability skips a
// scan, while invulnerability or Shroud consumes the one contact.
export function windContact(t,zone,u,positionAt){
  if(zone.strike?.u.retired||zone.struck?.has(u)||zone.at<=t+1e-8)return
  const last=zone.lastScan??zone.at,lift=takeoffTick(u,t)
  for(let n=0;n<windScans&&zone.at+n/tickRate<=last+1e-8;n++){
    const at=impactTime(t,zone.at+n/tickRate-t)
    if(u.untargetableUntil>at)continue
    // Lu Bu is stationary during windup, then absent until his
    // destination becomes eligible before the landing tick's scan.
    const land=halberdLandingPoint(u,at)
    if(at>=lift&&!land)continue
    if(positionAt||u.halberd){
      const p=land??(u.halberd?u:positionAt(at)),dx=p.x-zone.x,dy=p.y-zone.y
      if(dx*dx+dy*dy>zone.radius*zone.radius)continue
    }
    return at
  }
}

export const stormRelease=storm.release/1000,stormRadius=storm.radius/1000,stormDuration=storm.duration/1000
export const stormInterval=storm.interval/1000,stormLimit=storm.limit,meteorHit=storm.hit/1000
export const stormSearches=Math.ceil(stormDuration/stormInterval)
export const qiaoRecovery=[fan.recovery/1000,wind.recovery/1000,stormRelease]
export const qiaoDuration=[fan.clip/1000,wind.clip/1000,(storm.release+storm.clip)/1000]

// Align the handle's first forward frame with the projectile launch,
// then play the rest of the clip over the remaining action time.
export function qiaoPose(slot,age,clip){
  const length=(clip.rows.length-1)/clip.rate
  if(slot===2)return Math.max(0,age-stormRelease)*length/(qiaoDuration[2]-stormRelease)
  if(slot===1)return age*length/qiaoDuration[1]
  const cue=fanOrigin[0]/clip.rate
  return age<=fanRelease?age*cue/fanRelease:
    cue+(age-fanRelease)*(length-cue)/(qiaoDuration[0]-fanRelease)
}
