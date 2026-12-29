import {dist} from './kits.js'
import {needsRetreat} from './difficulty.js'
import {advanceTime,tickRate} from './match-clock.js'
import {open} from './nav.js'
import {portalTowerLoss} from './portal-impact.js'
import {portalArrival,teleportDuration,portalReach,teleportResponder,teleportLanding,
  travelBreak,travelArrow} from './portal.js'

const portal='portalHelper',spell='teleportHelper'
const channel=(g,u)=>u.teleport||(g.portal.channel?.u===u?g.portal.channel:null)
const closes=g=>Math.min(600,g.sprite.deadUntil)

function available(g,c,u,life){
  if(u.life!==life||!u.hp||u.retired||u.recall||u.retreat||needsRetreat(u)||u.portalRotation)return false
  const post=g.defenders?.get(u)
  return post?.life!==life||!post.order.objective.hp||post.order.objective===c.objective
}

// The portal takes ownership after the walk step. A newly arrived
// defender can only begin channeling on the following bot turn.
function estimate(g,c,u,mode,beforeBots){
  const d=c.objective,t=g.time,next=beforeBots?0:1
  if(mode===spell){
    if(!teleportResponder(g,u,d)||!teleportLanding(u,d))return
    if(portalTowerLoss(g,d,advanceTime(t,next/tickRate),beforeBots))return
    const end=advanceTime(t,teleportDuration+next/tickRate)
    if(end<c.until&&!travelArrow(g,u,end))return end
    return
  }
  if(d.kind!=='tower'||u.lane===d.lane||!portalReach(g,u)||!open(d.x,d.y))return
  const end=portalArrival(g,u,next)
  if(end<Math.min(c.until,closes(g))&&!travelArrow(g,u,end)&&!portalTowerLoss(g,d,end,beforeBots))return end
}

function active(g,c,u,ch){
  if(ch.v!==c.objective||ch.end>=c.until||dist(u,ch)>.1||travelBreak(g,u,!!u.teleport))return false
  if(u.teleport)return !!teleportLanding(u,ch.v)
  return g.portal.open&&g.portal.owner===u&&g.portal.ready<=g.time&&ch.end<closes(g)&&open(ch.v.x,ch.v.y)
}

function enroll(g,c,u,mode,at){
  c[mode]=u
  c.travelReserve.delete(u)
  c.defenseReserve.delete(u)
  c.responders.set(u,u.life)
  c.defenseArrivals.set(u,at)
  c.replyUntil=Math.min(c.until,g.time+3)
}

// Snapshot willing allies. A late respawn or an interrupted helper
// cannot inherit a vacant seat. Keep a single remote reinforcement.
export function fillDefenseTravel(g,c,beforeBots=false){
  if(g.practice||g.botPlayer)return
  const initial=!c.travelReserve
  if(initial)c.travelReserve=new Map()
  if(!initial&&(c.responders.size>=2||c.portalHelper||c.teleportHelper||!c.travelReserve.size))return
  let best
  for(const u of g.heroes){
    if(u===g.player||u.team!==c.objective.team||c.responders.has(u))continue
    if(!available(g,c,u,initial?u.life:c.travelReserve.get(u)))continue
    const ch=channel(g,u)
    if(ch&&!active(g,c,u,ch))continue
    const lane=ch?null:estimate(g,c,u,portal,beforeBots)
    const mode=ch?(u.teleport?spell:portal):lane?portal:spell
    const at=ch?.end??lane??estimate(g,c,u,spell,beforeBots)
    if(at==null)continue
    if(initial)c.travelReserve.set(u,u.life)
    const priority=ch?0:lane?1:2
    if(!best||priority<best.priority||priority===best.priority&&at<best.at)
      best={u,mode,at,priority,ch}
  }
  if(best&&c.responders.size<2){
    enroll(g,c,best.u,best.mode,best.at)
    c.travelChannel=best.ch
  }
}

// Run before refilling local seats. Once the channel ends successfully
// the defense planner takes over the walk and combat at the destination.
export function updateDefenseTravel(g,c,beforeBots=false){
  const mode=c.portalHelper?portal:spell,u=c[mode]
  if(!u)return
  const ch=channel(g,u),prior=c.travelChannel
  const alive=u.hp&&u.life===c.responders.get(u)
  if(alive&&ch&&(!prior||ch===prior)&&active(g,c,u,ch)){
    c.travelChannel=ch
    c.defenseArrivals.set(u,ch.end)
    return
  }
  if((!prior||prior.towerLost)&&!ch&&available(g,c,u,c.responders.get(u))){
    const at=estimate(g,c,u,mode,beforeBots)
    if(at!=null){
      c.defenseArrivals.set(u,at)
      return
    }
    // A new lethal shot can leave time to guard the destination with
    // the same volunteer's spell before looking for a reserve.
    if(mode===portal&&(prior?.towerLost||portalTowerLoss(g,c.objective,c.defenseArrivals.get(u),beforeBots))){
      const rescue=estimate(g,c,u,spell,beforeBots)
      if(rescue!=null){
        c[mode]=c.travelChannel=null
        enroll(g,c,u,spell,rescue)
        return
      }
    }
  }
  c[mode]=c.travelChannel=null
  if(alive&&prior&&u.teleportedAt>=prior.end&&dist(u,c.objective)<2){
    c.travelReserve.clear()
    return
  }
  c.responders.delete(u)
  c.defenseArrivals.delete(u)
  c.replyUntil=Math.min(c.until,g.time+3)
  c.nextDefenseFill=g.time
}
