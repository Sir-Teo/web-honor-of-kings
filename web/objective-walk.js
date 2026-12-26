import {objectivePlan,objectiveRadius} from './objective-route.js'
import {routeOrigin,awaitingSpawn,routeOrder} from './respawn.js'
import {travelSeconds} from './map-route.js'
import {impactTime,secondsLeft} from './match-clock.js'
import {nextPit,bossName} from './river.js'
import {arrivingSite} from './river-clock.js'
import {startObjectiveWalk} from './objective-progress.js'
import {objectiveDeparture} from './objective-status.js'
import {objectiveOrder} from './signals.js'
import {primarySignal} from './signal-recording.js'
import {campName} from './jungle.js'
import {inSight} from './vision.js'

// A public spawn and a visible monster are different destinations. An
// unobserved boss can move or reset without moving its route marker.
export function walkSite(g,b){
  const u=g.player
  if(!b||g.winner!==null||g.practice||g.botPlayer||g.replay||
     !u.hp&&!awaitingSpawn(g)||u.hp&&(u.recall||u.teleport||g.portal.channel?.u===u||u.moonUntil>g.time))return
  const boss=g.bosses.includes(b),golem=b.kind==='golem'
  if(!boss&&!golem&&b!==g.sprite&&b!==g.falcon)return
  const pit=golem?objectiveOrder(g,b)?.pit:nextPit(g,b)
  if(!b.hp&&(!pit||pit.seconds>30))return
  const seen=!!b.hp&&(boss?inSight(g,b,u.team):!g.concealed(b,u.team))
  if(seen&&b.returning||b.hp&&!seen&&!boss||golem&&!g.camps.includes(b))return
  const {x,y}=seen?b:pit&&boss?arrivingSite(b):b.spawn
  const name=pit?.name??(boss?bossName(b):golem?campName(b):b.wild.name)
  return {x,y,name,target:b,waiting:!seen,spawnAt:pit?.at,life:pit?.life??b.life,
    playerLife:u.life,dead:!u.hp}
}

export function sameSite(a,b){
  return !!a&&!!b&&a.target===b.target&&a.life===b.life&&a.spawnAt===b.spawnAt&&
    a.playerLife===b.playerLife&&a.dead===b.dead&&a.waiting===b.waiting&&a.signal===b.signal
}

// Only an actual team marker can offer a shortcut. Never infer the
// position of a fight from bot assignments or a private monster target.
export function rallySite(g){
  const {player:u,input}=g
  if(!u.hp||g.practice||g.replay||g.botPlayer||g.winner!==null||input.order||input.lock||
     input.aiming||input.movePreview||input.camera||!g.call&&!g.riverPing)return
  const signal=primarySignal(g)
  // Only the player's own Protect call offers a walk. Enemy marks and
  // automated signals can never move the player toward another hero.
  if(signal&&signal===g.call&&signal.type==='gather'&&signal.heroTarget){
    const ally=signal.heroTarget
    if(ally===u||ally.retired||ally.team!==u.team||!g.heroes.includes(ally)||u.recall||u.teleport||
      g.portal.channel?.u===u||u.moonUntil>g.time)return
    return {x:ally.x,y:ally.y,name:ally.hero.name,target:ally,life:ally.life,
      playerLife:u.life,assist:true,signal}
  }
  if(!signal?.objective||signal.type!=='attack'&&signal.type!=='gather')return
  const site=walkSite(g,signal.objective)
  if(site&&site.life===signal.life&&site.spawnAt===signal.spawnAt)return {...site,signal}
}

export function objectiveTrip(g,site,last){
  if(!site)return
  const u=routeOrigin(g),radius=objectiveRadius(g,site)
  if(Math.hypot(u.x-site.x,u.y-site.y)<=radius)return
  const live=g.defenses.filter(d=>d.hp&&d.team!==g.player.team).length
  const cached=last?.plan
  const reuse=cached&&sameSite(last.site,site)&&last.live===live&&last.radius===radius&&
    cached.from.x===u.x&&cached.from.y===u.y&&site.x===last.site.x&&site.y===last.site.y
  const plan=reuse?cached:objectivePlan(g,site)
  if(!plan)return
  const eta=travelSeconds(g,plan,false)
  if(!Number.isFinite(eta))return
  // The signal expires before movement runs on its final tick.
  if(site.assist&&impactTime(g.time,eta)+1e-8>=site.signal.until)return
  const departure=objectiveDeparture(site)
  if(departure!=null&&departure<=g.time+eta+1e-8)return
  const seconds=Math.ceil(eta)
  const delta=site.spawnAt!=null?seconds-secondsLeft(site.spawnAt,g.time):null
  const timing=delta==null?'':delta===0?'At spawn':Math.abs(delta)+'s '+(delta<0?'early':'after spawn')
  return {site,plan,seconds,timing,live,radius}
}

// Stop shows the time for the entire queue. The objective clock follows
// only the first leg, including any remaining respawn or movement lock.
export function objectiveReadout(g){
  if(g.replay||g.winner!==null||g.botPlayer)return
  const t=g.time,order=routeOrder(g),site=order?.objectiveWalk
  if(!site){
    const result=g.walkResult
    if(!result||result.life!==g.player.life||t>=result.until)return
    if(result.state==='ended')return result
    if(result.at>t)return {state:'waiting',text:result.site.name+' · Spawns in '+secondsLeft(result.at,t)+'s'}
    return
  }
  const path=order.path??g.player.route
  const eta=travelSeconds(g,{stops:[{goal:order.goal,path}]},false)
  if(!Number.isFinite(eta))return
  const seconds=Math.ceil(eta),until=objectiveDeparture(site)
  const event=site.assist?'Protect · '+secondsLeft(site.signal.until,t)+'s left':
    site.spawnAt>t?'Spawns in '+secondsLeft(site.spawnAt,t)+'s':
    until!=null&&until>t&&until-t<=30?'Leaves in '+secondsLeft(until,t)+'s':''
  const travel=site.name+' · ~'+seconds+'s away'
  return {state:'active',text:event?travel+' · '+event:travel,
    compact:event?travel+'\n'+event:travel,late:until!=null&&t+eta>=until-1e-8}
}

// The scoreboard keeps ticking while a finger is down. Refresh the walk
// from the hero's current origin, never substitute a new life or spawn.
export function objectiveWalks(g,resume,beforeCommand,bindCommand){
  const trips=new Map(),bound=new WeakSet()
  function button(unit,key){
    key=String(key)
    const previous=trips.get(key)
    const trip=objectiveTrip(g,walkSite(g,unit),previous)
    if(!trip){trips.delete(key);return ''}
    // A timer or equipment change updates the estimate. A replacement
    // site retires the press even if the original later comes back.
    trip.offer=sameSite(previous?.site,trip.site)?previous.offer:trip.site
    trips.set(key,trip)
    const {site,seconds,timing}=trip,action=site.dead?'Route':'Walk'
    const label=(site.dead?'Plan return to ':'Walk to ')+site.name+', about '+seconds+'s'+
      (site.dead?' including respawn':'')+(timing?', '+timing:'')
    return '<button data-walk="'+key+'" aria-label="'+label+'" title="'+label+'">'+
      '<b>'+action+' ~'+seconds+'s</b>'+(timing?'<small>'+timing+'</small>':'')+'</button>'
  }
  function bind(report){
    for(const el of report.querySelectorAll('[data-walk]')){
      // displayTable reuses the same button across scoreboard refreshes.
      if(bound.has(el))continue
      bound.add(el)
      const offer=()=>trips.get(el.dataset.walk)?.offer
      const read=()=>!el.disabled&&{site:offer(),order:routeOrder(g)}
      function activate(e,start){
        if(!start?.site||el.disabled||!report.contains(el)||!el.getClientRects().length||
           !beforeCommand(e)||start.site!==offer()||start.order!==routeOrder(g))return
        const now=walkSite(g,start.site.target)
        if(!sameSite(start.site,now))return
        const trip=objectiveTrip(g,now)
        if(!trip)return
        startObjectiveWalk(g,trip)
        resume()
      }
      bindCommand(el,activate,read)
      // Space activates on keyup, unlike Enter or an assistive click.
      let space
      el.onkeydown=e=>{
        if(e.key!==' ')return
        e.preventDefault()
        if(!e.repeat)space=read()
      }
      el.onblur=()=>space=null
      el.onkeyup=e=>{
        if(e.key!==' ')return
        e.preventDefault()
        const start=space
        space=null
        activate(e,start)
      }
    }
  }
  return {button,bind}
}
