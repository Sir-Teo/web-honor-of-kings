import {targetable} from './targeting.js'
import {brush} from './vision.js'
import {golemState} from './jungle.js'
import {portalReach} from './portal.js'
import {bossName,nextPit,rallyWindow} from './river.js'
import {laneNames} from './shadow.js'
import {dist} from './kits.js'
import {roamRange} from './roaming.js'
import {laneShareRadius} from './farming.js'
import {rememberMessage} from './team-messages.js'

export const urgency=d=>d.kind==='base'?3:d.tier===1?2:1

export function threatenedStructure(g){
  let target
  for(const d of g.defenses){
    if(!d.hp||d.team!==g.player.team||!(d.underAttackUntil>g.time))continue
    if(!target||urgency(d)>urgency(target)||urgency(d)===urgency(target)&&
      d.underAttackUntil>target.underAttackUntil)target=d
  }
  return target
}

export const commands=[
  ['attack','Attack','j'],['retreat','Retreat','u'],
  ['gather','Assemble','i'],['caution','Caution','o']
]

export const reports=[['missing','Enemy missing','shift+j'],['coming','On my way','shift+u']]
export const signalChoices=[...commands,...reports]
export const specialSignals=['brush','buff','wounded',...reports.map(([type])=>type)]
// Notices share the radio and its cooldown. The squad keeps its last order.
export const latestSignal=g=>g.signalReport??g.call
export const signalCooling=g=>latestSignal(g)?.ready>g.time

export function signalIcon(call){
  if(call.brushWarning)return 'brush'
  if(call.type==='attack'&&call.objective?.kind==='golem')return 'buff'
  const ally=call.type==='gather'&&call.heroTarget
  if(ally&&ally.hp<=ally.max*.25)return 'wounded'
  return call.type
}

// Resolve public objectives before testing nearby visible hero markers.
function mapObjective(g,point,radius){
  let closest,gap=radius
  for(const u of [...g.defenses,...g.bosses,g.sprite,g.falcon]){
    if(u.sideObjective&&u.hp&&g.concealed(u,g.player.team))continue
    const pit=(u.boss||u.sideObjective)&&nextPit(g,u)
    if(!u.hp&&!(pit&&pit.seconds<=rallyWindow))continue
    const d=dist(pit?u.spawn:u,point)
    if(d<gap){closest=u;gap=d}
  }
  for(const camp of g.camps||[]){
    if(camp.kind!=='golem')continue
    const {seen,pit}=golemState(g,camp)
    if(!(seen&&!camp.returning)&&!(pit&&pit.seconds<=rallyWindow))continue
    const d=dist(pit?camp.spawn:camp,point)
    if(d<gap){closest=camp;gap=d}
  }
  return closest
}

const tracked=u=>u?.sideObjective||u?.kind==='golem'

export function objectiveName(g,u){
  if(u.kind==='golem')return golemState(g,u).name
  if(u.sideObjective)return u.wild.name
  if(u.boss)return bossName(u)
  if(u.kind==='base')return 'crystal'
  return laneNames[u.lane]+' Lane '+['','high ground','inner','outer'][u.tier]+' tower'
}

export function visibleTroop(g,u){
  return u?.kind==='minion'&&u.team===1-g.player.team&&u.hp>0&&
    laneNames[u.lane]&&!g.concealed(u,g.player.team)
}

// A wave request is about this deployment, even if two waves overlap.
// Include only the soldiers our team can already see.
function visibleSquad(g,m){
  const squad=[m]
  if(m.squad)for(const other of g.units){
    if(other!==m&&other.squad===m.squad&&visibleTroop(g,other))squad.push(other)
  }
  return squad
}

const atWave=(u,squad)=>squad.some(m=>dist(u,m)<=laneShareRadius)
const helperAtWave=(g,u,squad)=>u!==g.player&&u.team===g.player.team&&u.hp&&!u.recall&&!u.retreat&&atWave(u,squad)
export const waveIcon=m=>'assets/select-'+laneNames[m.lane].toLowerCase()+'-gold.png'
export const holdLabel=m=>'Wait for me · '+laneNames[m.lane]+' Lane'

export function canHoldWave(g,m){
  const p=g.player
  if(!m||g.practice||g.winner!==null||!p.hp||p.hero.lane!==laneNames[p.lane]+' Lane'||
    m.lane!==p.lane||m.flight||!g.units.includes(m)||!visibleTroop(g,m))return false
  const squad=visibleSquad(g,m)
  return !atWave(p,squad)&&g.heroes.some(u=>helperAtWave(g,u,squad))&&
    !(g.call?.holdWave&&g.time<g.call.until&&g.call.squad.includes(m))
}

// A manual camera pan should only offer the wave in view. Quick chat
// has no camera restriction and lists the closest eligible wave.
export function farmWave(g,point){
  let best,limit=point?7:Infinity
  for(const m of g.units){
    if(m.kind!=='minion'||m.lane!==g.player.lane||m.team===g.player.team)continue
    const d=dist(m,point||g.player)
    if(d<limit&&canHoldWave(g,m)){best=m;limit=d}
  }
  return best
}

// Stay free to escape and defend. Never freeze a minion, cancel a shot
// already in flight or interfere with a teammate's own movement order.
export function waitingForFarm(g,u,m){
  const c=g.call
  if(!c?.holdWave||c.responders.get(u)!==u.life||!c.squad.includes(m)||!liveCall(g)||
    u.hp<u.max*.5||u.heroCombat>g.time-3||u.recall||u.retreat)return false
  if(g.defenses.some(d=>d.hp&&(dist(m,d)<=d.range||d.team!==u.team&&dist(u,d)<=d.range)))return false
  return !g.heroes.some(h=>h.hp&&h.team!==u.team&&(dist(h,u)<=14||dist(h,m)<=12)&&!g.concealed(h,u.team))
}

function waveSignal(waveTarget){
  return {waveTarget,type:'attack',label:'Clear '+laneNames[waveTarget.lane]+' Lane wave'}
}

export function mapSignal(g,point,field=false){
  // The zoomed battlefield needs a tighter hit area than the minimap.
  const objective=mapObjective(g,point,field?2.2:5)
  // Prefer the objective when the hero marker overlaps its center.
  let gap=field?1.5:3.5
  if(objective)gap=Math.min(gap,dist(point,objective.hp?objective:objective.spawn)-.5)
  let heroTarget
  for(const u of g.heroes){
    if(!u.hp||g.concealed(u,g.player.team))continue
    const d=dist(point,u)
    if(d<gap){heroTarget=u;gap=d}
  }
  // Leave room around overlapping hero and objective markers.
  let troop,radius=Math.min(field?.9:2.5,gap-.35)
  for(const u of g.units){
    if(u.kind!=='minion')continue
    const d=dist(point,u)
    if(d<radius&&visibleTroop(g,u)){troop=u;radius=d}
  }
  if(troop)return waveSignal(troop)
  if(heroTarget){
    const ally=heroTarget.team===g.player.team
    return {heroTarget,type:ally?'gather':'attack',label:(ally?'Protect ':'Attack ')+heroTarget.hero.name}
  }
  if(!objective)return brush(point)
    ?{type:'caution',brushWarning:true,label:'Check the brush'}
    :{type:'caution',label:'Caution'}
  return objectiveCall(g,objective)
}

function objectiveCall(g,objective){
  if(!objective.hp){
    const pit=objective.kind==='golem'?golemState(g,objective).pit:nextPit(g,objective)
    return {objective,pit,type:'gather',label:'Assemble · '+pit.name+' in '+pit.seconds+'s'}
  }
  const defend=objective.team===g.player.team
  const locked=!defend&&!objective.boss&&!tracked(objective)&&g.locked(objective)
  const label=(locked?'Protected · ':defend?'Defend ':'Attack ')+objectiveName(g,objective)
  return {objective,type:defend?'gather':'attack',locked,label}
}

// Snapshot responders so a late arrival or respawn can't inherit an old call.
export function sendSignal(g,type,point){
  if(type==='wave'&&(!g.units.includes(point)||!visibleTroop(g,point)))return false
  // A named target in quick chat is unambiguous even with a second
  // marker directly on top of it. Recheck the target at the moment of use.
  let auto
  if(type==='holdWave'){
    if(!canHoldWave(g,point))return false
    auto={waveTarget:point,type:'coming',holdWave:true,label:holdLabel(point)}
  }else if(type==='protect'){
    if(point!==g.player||!point.hp)return false
    auto={type:'gather',heroTarget:point,label:'Protect '+point.hero.name}
  }else if(type==='objective'){
    if(g.bosses.includes(point)){
      if(!point.hp&&!(nextPit(g,point)?.seconds<=rallyWindow))return false
    }else if(!g.defenses.includes(point)||point.team!==g.player.team||!point.hp)return false
    auto=objectiveCall(g,point)
  }else if(type==='auto'||type==='field')auto=mapSignal(g,point,type==='field')
  else if(type==='wave')auto=waveSignal(point)
  if(type==='field'&&auto.type==='caution'&&!auto.brushWarning)return false
  const waveTarget=auto?.waveTarget
  if(waveTarget)point=waveTarget
  const objective=auto?.objective,heroTarget=auto?.heroTarget
  if(auto)type=auto.type
  const command=signalChoices.find(([key])=>key===type)
  if(!command||g.winner!==null||signalCooling(g)||
    !Number.isFinite(point.x)||!Number.isFinite(point.y))return false
  if(heroTarget)point=heroTarget
  if(objective)point=auto.pit?objective.spawn:objective
  const bound=n=>Math.min(98,Math.max(2,n))
  const fallback=type==='retreat'||type==='caution'
  const call={x:bound(point.x),y:bound(point.y),type,at:g.time,ready:g.time+1,
    until:g.time+(type==='retreat'?4:type==='caution'?2:7)}
  if(point===g.player&&!auto)call.local=true
  if(reports.includes(command)&&!auto?.holdWave){
    call.until=g.time+3
    call.label=command[1]+'!'
    g.signalReport=call
    g.recordSignal?.()
    rememberMessage(g,call.label,'assets/signal-'+signalIcon(call)+'.png')
    g.notice(call.label)
    return true
  }
  if(waveTarget){
    call.waveTarget=waveTarget
    call.label=auto.label
    call.squad=visibleSquad(g,waveTarget)
    if(auto.holdWave){
      call.holdWave=true
      call.senderLife=g.player.life
      call.waiting=new Map()
    }
  }
  if(auto?.brushWarning){
    call.brushWarning=true
    call.label=auto.label
  }
  if(objective){
    if(auto.locked){
      g.notice(auto.label)
      return false
    }
    call.objective=objective
    call.life=auto.pit?.life??objective.life
    if(auto.pit){
      call.spawnAt=auto.pit.at
      call.until=call.spawnAt+7
    }
    call.label=auto.label
  }
  if(heroTarget){
    call.heroTarget=heroTarget
    call.life=heroTarget.life
    call.label=auto.label
  }
  const allies=g.heroes.filter(u=>u!==g.player&&u!==heroTarget&&u.team===g.player.team&&u.hp&&!u.recall&&
    dist(u,call)<=(fallback?16:34))
  // A ready Smite helps secure a pit. On a Protect call, keep a
  // healthy aura holder close enough to cover the named teammate.
  const protect=heroTarget?.team===g.player.team&&type==='gather'
  const cost=u=>{
    const d=dist(u,call)
    if(protect&&u.roam?.aura&&!u.retreat&&u.hp>=u.max*.5&&!(u.stun>g.time))
      return Math.max(0,d-roamRange)
    return (objective?.boss||tracked(objective))&&u.common==='smite'&&u.commonReady<=call.until?d-10:d
  }
  allies.sort((a,b)=>cost(a)-cost(b))
  const responders=call.holdWave?allies.filter(u=>helperAtWave(g,u,call.squad)):allies.slice(0,fallback?4:2)
  call.responders=new Map(responders.map(u=>[u,u.life]))
  if(objective?.kind==='tower'&&objective.team===g.player.team&&allies.length<2&&g.portal.open){
    const helper=g.heroes.filter(u=>u!==g.player&&u.team===objective.team&&u.lane!==objective.lane&&
      !call.responders.has(u)&&portalReach(g,u))
      .sort((a,b)=>dist(a,g.sprite.spawn)-dist(b,g.sprite.spawn))[0]
    if(helper){
      call.portalHelper=helper
      call.responders.set(helper,helper.life)
    }
  }
  g.signalReport=null
  g.call=call
  g.recordSignal?.()
  rememberMessage(g,call.label||command[1]+'!',call.holdWave?waveIcon(waveTarget):'assets/signal-'+signalIcon(call)+'.png')
  g.notice(call.label||command[1]+'!')
  return true
}

export function liveCall(g){
  const c=g.call
  if(!c||g.time>=c.until)return false
  if(c.holdWave&&(!g.player.hp||c.senderLife!==g.player.life||
    c.squad.some(m=>visibleTroop(g,m)&&dist(m,g.player)<=laneShareRadius)))return false
  if(c.waveTarget)return c.squad.some(m=>visibleTroop(g,m))
  if(c.heroTarget)return c.heroTarget.hp>0&&c.heroTarget.life===c.life&&!g.concealed(c.heroTarget,g.player.team)
  if(tracked(c.objective)){
    const u=c.objective
    if(u.life!==c.life)return false
    if(c.spawnAt)return c.spawnAt===u.deadUntil
    return u.hp>0&&!u.returning&&!g.concealed(u,g.player.team)
  }
  if(c.spawnAt)return nextPit(g,c.objective)?.at===c.spawnAt
  return !c.objective||c.objective.hp>0&&c.objective.life===c.life
}

// Update on simulation ticks, independent of the camera or expanded map.
// Losing vision ends pursuit permanently, even if the enemy reappears.
export function trackCall(g){
  const c=g.call
  if(!c||g.time>=c.until)return
  // Stop a remote responder from walking across the map if it loses the portal.
  const helper=c.portalHelper
  if(helper&&!helper.teleport&&!helper.portalRotation&&g.portal.channel?.u!==helper&&!portalReach(g,helper)){
    c.responders.delete(helper)
    c.portalHelper=null
  }
  if(c.waveTarget){
    c.squad=c.squad.filter(m=>visibleTroop(g,m))
    if(!c.squad.length){c.until=g.time;return}
    c.waveTarget=c.squad[0]
  }
  const marker=c.waveTarget||c.heroTarget||(tracked(c.objective)&&c.objective)
  if(!marker)return
  if(!liveCall(g)){c.until=g.time;return}
  // Keep an advance rally on the public spawn point until the team sees it.
  if(c.spawnAt){
    if(!marker.hp||g.concealed(marker,g.player.team))return
    delete c.spawnAt
    c.type='attack'
    c.label='Attack '+objectiveName(g,marker)
    c.at=g.time
  }
  c.x=marker.x
  c.y=marker.y
}

export function activeCall(g,u){
  const c=g.call
  // Waiting is a constraint on attacks, never a destination or a reason
  // to decline a defensive rotation.
  return !c?.holdWave&&liveCall(g)&&c.responders.has(u)&&c.responders.get(u)===u.life?c:null
}

// Removing the attacking wave restores the structure's damage reduction.
// Keep fighting local to the defense instead of chasing beyond the gate.
function defenseTarget(g,u,d){
  let best,cost=Infinity
  for(const e of g.units){
    if(e.team!==1-u.team||(!e.hero&&e.kind!=='minion')||e.flight||
       !targetable(e,g.time)||e.invulnerable>g.time||e.immune>g.time)continue
    const gap=dist(e,d)
    if(gap>d.range+2||dist(e,u)>14||g.concealed(e,u.team))continue
    const score=(gap>d.range?40:0)+(e.hero?20:0)+dist(e,u)+e.hp/e.max
    if(cost>score){best=e;cost=score}
  }
  return best??null
}

export function signalTarget(g,u,call){
  if(call.waveTarget){
    if(call.holdWave||!liveCall(g))return null
    return call.squad.find(m=>visibleTroop(g,m)&&dist(u,m)<=14)||null
  }
  if(call.heroTarget){
    if(!liveCall(g))return null
    if(call.type==='attack')return dist(u,call.heroTarget)<=14?call.heroTarget:null
    // Intercept visible enemy heroes around the ally, ignoring jungle camps.
    const threats=g.heroes.filter(e=>e.team!==u.team&&dist(e,call)<=10&&dist(e,u)<=14&&g.canFocus(e))
    return threats.sort((a,b)=>dist(a,call)-dist(b,call))[0]||null
  }
  if(call.objective){
    const target=call.objective
    if(call.spawnAt)return null
    if(call.type==='attack')return g.canFocus(target)&&dist(target,u)<=14?target:null
    if(target.team===u.team&&(target.kind==='base'||target.kind==='tower'))return defenseTarget(g,u,target)
    const threats=g.enemies(u,target.range,call).filter(e=>e.team!==2&&g.canFocus(e)&&dist(e,u)<=14)
    return threats.sort((a,b)=>dist(a,target)-dist(b,target))[0]||null
  }
  if(call.type==='attack'){
    const enemies=g.enemies(u,5,call).filter(e=>g.canFocus(e)&&dist(e,u)<=14)
    enemies.sort((a,b)=>dist(a,call)-dist(b,call))
    if(enemies.length)return enemies[0]
  }
  return g.target(u,Math.max(5,u.range))
}

// A bot's call identifies a visible target without taking over the
// player's command, cooldown or responders.
export function gankPing(g){
  if(liveCall(g))return
  for(const u of g.heroes){
    if(!u.gank||u===g.player||u.team!==g.player.team||g.time>=u.gank.until)continue
    const v=u.gank.heroTarget
    if(v.hp&&v.life===u.gank.life&&!g.concealed(v,u.team))return u.gank
  }
}
