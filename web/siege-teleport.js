import {dist} from './kits.js'
import {needsRetreat} from './difficulty.js'
import {safeOrigin,teleportPressure,teleportLanding,cancelTeleport,teleportDuration} from './portal.js'
import {portalForecast} from './portal-preview.js'
import {enemyRanges} from './tower-route.js'
import {rememberMessage} from './team-messages.js'

const icon='assets/skills/common-teleport.png'

function supported(g,u,c){
  const d=c.objective
  if(c!==g.call||g.time>=c.until||!d.hp||d.life!==c.life||g.locked(d)||g.winner!==null||
    !u.hp||u.retreat||u.recall||u.hp<u.max*.5||needsRetreat(u))return false
  for(const post of g.defenses)if(post.team===u.team&&(post.kind==='base'||post.tier===1)&&
    teleportPressure(g,post))return false
  return true
}

function escorted(g,u,d,point){
  let allies=0,defenders=0
  for(const h of g.heroes){
    if(h===u||!h.hp)continue
    const near=dist(h,d)<=d.range+5
    if(h.team===u.team){
      if(near&&!h.retreat&&!h.recall&&!h.teleport&&h.hp>=h.max*.3)allies++
    }else if((near||dist(h,point)<=11)&&!g.concealed(h,u.team))defenders++
  }
  return allies>0&&defenders<=allies
}

const troop=(m,u,d)=>m.team===u.team&&m.kind==='minion'&&m.hp&&!m.flight&&
  (d.kind==='base'||m.lane===d.lane)
const clear=(rings,d,p)=>p&&dist(p,d)<=14&&!rings.some(r=>r!==d&&dist(p,r)<=r.range)

function chooseTroop(g,u,d,wave){
  const rings=enemyRanges(g,u)
  let best,score=-Infinity
  for(const m of wave){
    if(m.teleportGuards)continue
    const {point,fog}=portalForecast(g,m,true,teleportDuration,u)
    if(fog||!clear(rings,d,point)||!escorted(g,u,d,point))continue
    // Favor the back line over a melee soldier about to reach the
    // tower's feet. Prefer healthier troops at similar distances.
    const value=dist(point,d)+m.hp/m.max
    if(value>score){score=value;best=m}
  }
  return best
}

// Check the real formation after movement, including the last channel
// tick. A replacement order, lost escort or exposed landing cancels
// through the same guard and cooldown path as a manual interruption.
export function reviewSiege(g){
  const {u,cast,call}=g.siegeTrip
  if(u.teleport!==cast)return
  const d=call.objective
  const point=teleportLanding(u,cast.v)
  if(!point||!supported(g,u,call)||!troop(cast.v,u,d)||!escorted(g,u,d,point)||
    !g.units.some(m=>troop(m,u,d)&&dist(m,d)<=d.range)||
    g.time>=cast.end&&!clear(enemyRanges(g,u),d,point))cancelTeleport(u)
}

// Start after this tick's march so the forecast and channel both span
// exactly 60 movement steps. Only acknowledge a successful cast.
export function updateSiege(g){
  const trip=g.siegeTrip
  if(trip){
    const {u,cast,call}=trip
    if(u.teleport===cast)return
    g.siegeTrip=null
    if(u.teleportedAt!==g.time){
      call.responders.delete(u)
      call.siegeCanceled={text:u.hero.name+' · Teleport canceled',image:icon,until:g.time+1.5}
      rememberMessage(g,'Teleport canceled',icon,u)
    }
    return
  }
  const c=g.call,d=c.objective,request=c.reinforcement,{u,life}=request
  if(u.life!==life||dist(u,d)<=30||c.until<=g.time+teleportDuration||!safeOrigin(g,u)||
    g.defenders?.has(u)||!supported(g,u,c)){
    delete c.reinforcement
    return
  }
  // An early ping is valid for this deployment only. Keep the bot
  // free to fight or defend until soldiers actually cross the ring.
  const wave=[]
  let members=0,cover=false
  for(const m of g.units){
    if(!troop(m,u,d)||request.squad&&request.squad!==m.squad)continue
    members++
    const gap=dist(m,d)-d.range
    if(gap<=5)wave.push(m)
    if(gap<=0)cover=true
  }
  if(request.squad&&members>=2&&(!cover||wave.length<2)){
    request.waiting=true
    return
  }
  delete c.reinforcement
  if(!cover||wave.length<2)return
  const v=chooseTroop(g,u,d,wave)
  if(!v||!g.useCommon(u,{destination:v}))return
  c.responders.set(u,u.life)
  g.siegeTrip={call:c,u,cast:u.teleport}
  rememberMessage(g,'Teleporting',icon,u)
}

export function siegeReply(g){
  const c=g.call,trip=g.siegeTrip
  if(!c||g.time>=c.until)return
  if(c.reinforcement?.waiting)return {text:c.reinforcement.u.hero.name+' · Waiting for minions',image:icon}
  if(c.siegeCanceled?.until>g.time)return c.siegeCanceled
  if(trip?.call===c&&trip.u.teleport===trip.cast)return {text:trip.u.hero.name+' · Teleporting',image:icon}
}
