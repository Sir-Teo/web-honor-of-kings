import {advanceTime,tickRate} from './match-clock.js'
import {gaoActions} from './assets/gao-actions.js'
import {slingOrigin} from './assets/shot-origins.js'

const {split,sling,strike}=gaoActions
export const splitRadius=split.radius/1000,splitStart=split.contact/1000,splitSelect=split.select/1000
export const slingRelease=sling.release/1000,slingDistance=sling.distance/1000
export const slingBox={radius:sling.width/2000,front:sling.depth/2000}
export const slingReach=slingDistance+slingBox.front
export const strikeReach=(strike.advance-strike.retreat)/1000,strikeRetreat=strike.retreat/1000
export const strikeWidth=strike.width/2000,strikeFront=strike.depth/1000
export const strikeActive=strike.active/1000
export const strikeLaunch=strike.dash/1000,strikeTravel=strike.travel/1000
export const gaoRecovery=[split,sling,strike].map(a=>a.recovery/1000)
export const gaoDuration=[split.clip,sling.clip,strike.dash,strike.clip-strike.dash].map(ms=>ms/1000)

// The cursor is the center of the APK box. Keep its rear half on
// the firing side of the muzzle, including during the first few steps.
export const slingBack=(p,step=0)=>Math.min(slingBox.front,Math.max(0,slingDistance-p.left+step))
export function slingAlong(p,e){
  const x=e.x-p.x,y=e.y-p.y
  const along=x*p.v.x+y*p.v.y
  return along>=-slingBack(p)-1e-8&&Math.abs(x*p.v.y-y*p.v.x)<=p.width+1e-8?along:Infinity
}

// The hand socket was sampled on frame seven. Fit that frame to the
// release event, then finish the remaining frames on the action clock.
export function gaoCastElapsed(slot,age,clip){
  const duration=gaoDuration[slot],last=clip.rows.length-1
  const t=Math.max(0,Math.min(duration,age))
  if(slot!==1)return last*t/duration/clip.rate
  const frame=slingOrigin[0]
  return (t<slingRelease?frame*t/slingRelease:
    frame+(last-frame)*(t-slingRelease)/(duration-slingRelease))/clip.rate
}

export function strikePoint(p,t){
  const forward=t>=p.launch
  const a=forward?p.origin:p.start,b=forward?p.end:p.origin
  const progress=forward?(t-p.launch)/strikeTravel:
    ((t-p.launch)*1000+strike.dash-strike.start)/strike.lift
  const k=Math.max(0,Math.min(1,progress))
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}
}

// Each scan starts at the previous cursor and extends past the caster.
export function strikeBox(p,length){
  return {origin:{x:p.x,y:p.y},v:p.v,lo:0,hi:length+p.front,width:p.width}
}

export const strikeStep=(p,point)=>Math.min(p.left,Math.hypot(point.x-p.x,point.y-p.y))

export function advanceCursor(p,length){
  p.x+=length*p.v.x;p.y+=length*p.v.y;p.left-=length
}

// Advance a private copy from the last contact scan. The stationary
// box remains at the landing through the end of the active window.
export function strikeFrames(t,p,landed,wait=0){
  const {u}=p,tail=landed
  const frames=[],cursor={x:p.x,y:p.y,left:p.left,v:p.v,front:p.front,width:p.width}
  for(let n=wait+1;;n++){
    const at=advanceTime(t,n/tickRate)
    if(at+1e-8>=p.until||!landed&&u.stun>at)break
    if(at+1e-8<p.launch)continue
    const point=landed?p.end:strikePoint(p,at)
    const length=landed?0:strikeStep(cursor,point)
    frames.push({at,n,queued:landed,point:tail?u:point,...strikeBox(cursor,length)})
    if(at+1e-8>=p.finish){
      landed=true
      cursor.x=p.end.x;cursor.y=p.end.y
    }else advanceCursor(cursor,length)
  }
  return frames
}
