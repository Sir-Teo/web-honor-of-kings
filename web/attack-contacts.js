import {nextSwing} from './heroes.js'
import {barrageReady,strafeContact,barrageShape} from './luban.js'
import {featherBox,featherCovers} from './garuda.js'
import {inPunchRange} from './devara.js'
import {laneContacts} from './lane-impact.js'
import {basicBlocked} from './strikes.js'
import {advanceTime,tickRate} from './match-clock.js'

export const piercing=(u,t)=>u.hero.id===110||u.hero.id===112&&barrageReady(u,t)

// Order contacts as the live hitboxes do. A feather sweeps near to far,
// while a Strafe round visits units in spawn order within a single tick.
export function attackContacts(g,u,v,d,t=g.time,hidden,swing){
  const line=piercing(u,t)
  const hits=[]
  function add(target,along){
    const ticks=laneContacts(g,u,target,along,t)?.at
    if(!ticks)return
    let at=ticks.map(n=>advanceTime(t,n/tickRate))
    // Strafe and the three icicles repeat the same damage. Remove blocked
    // rounds before sorting so another unit can spend the one weapon roll
    // first. Yu's two hands have different effects and must keep their slots.
    if(at.length>1&&(u.hero.id===112||u.hero.id===152))
      at=at.filter(time=>!basicBlocked(u,target,time))
    if(at.length)hits.push({target,along,at})
  }
  if(!line){
    add(v,d)
    return hits
  }
  const dir=d?{x:(v.x-u.x)/d,y:(v.y-u.y)/d}:u.face
  const feather=u.hero.id===110?featherBox(swing??nextSwing(u,t)):null
  const {reach,width}=feather||barrageShape
  const shot={start:u,v:dir,release:t,distance:0,seen:new Set()}
  for(const e of g.enemies(u,Math.hypot(reach,width+Math.abs(feather?.side??0))+(feather?1e-7:1e-8))){
    const x=e.x-u.x,y=e.y-u.y,along=x*dir.x+y*dir.y
    if(feather){
      if(!featherCovers(along,x*dir.y-y*dir.x-feather.side,reach,width))continue
    }else if(strafeContact(shot,e)==null)continue
    if(hidden?hidden.has(e):g.concealed(e,u.team))continue
    add(e,along)
  }
  return hits.sort((a,b)=>a.at[0]-b.at[0]||(feather?a.along-b.along:0))
}

// One weapon roll belongs to the first landed contact, even if another
// enemy was selected. Structures never spend it. Enhanced thunder at
// distance has no primary contact and cannot apply weapon effects.
export function weaponContact(g,u,hits,t=g.time){
  for(const hit of hits){
    const {target:v,at:[at]}=hit
    if(hit.secondary||hit.slam&&v.shroud>at||v.kind==='tower'||v.kind==='base'||
       g.practice?.guard.has(v)||basicBlocked(u,v,at))continue
    if(u.hero.id===537&&u.thunderHit>t&&!inPunchRange(u,v,t))continue
    return hit
  }
}
