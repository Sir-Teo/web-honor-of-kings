import {alliedAdvances,approaching} from './wave-approach.js'
import {needsRetreat} from './difficulty.js'
import {assignWave,updateWave,clearTarget,waveInRange} from './wave-response.js'
import {brush} from './vision.js'
import {golemState} from './jungle.js'
import {safeOrigin} from './portal.js'
import {assignDefense,updateDefense,defenseReach,defenseTarget} from './defense-response.js'
import {fillDefenseTravel,updateDefenseTravel} from './defense-travel.js'
import {advanceTime,secondsLeft,tickRate} from './match-clock.js'
import {bossName,nextPit,rallyWindow} from './river.js'
import {arrivingSite,knownPit} from './river-clock.js'
import {laneNames} from './shadow.js'
import {dist} from './kits.js'
import {assignHeroes,updateHeroes,heroReplyText} from './hero-response.js'
import {laneShareRadius} from './farming.js'
import {smiteResponse} from './objective-smite.js'
import {assignObjective,updateObjective,guardTarget} from './objective-response.js'
import {rememberMessage} from './team-messages.js'
import {signalCooling} from './signal-clock.js'
export {latestSignal,signalCooling} from './signal-clock.js'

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
export const specialSignals=['brush','buff','wounded','invade',...reports.map(([type])=>type)]

export function signalIcon(call){
  if(call.invasion)return 'invade'
  if(call.brushWarning)return 'brush'
  if(call.type==='attack'&&call.objective?.kind==='golem')return 'buff'
  const ally=call.type==='gather'&&call.heroTarget
  if(ally&&ally.hp<=ally.max*.25)return 'wounded'
  return call.type
}

// The dark variants use slightly different ground coordinates. Only
// consult the arrival site once a fixed spawn has been validated.
const orderPoint=(g,u)=>u.boss?(u.hp?knownPit(g,u):arrivingSite(u)):u.hp?u:u.spawn

// Resolve public objectives before testing nearby visible hero markers.
function mapObjective(g,point,radius){
  let closest,gap=radius
  for(const u of g.defenses){
    if(!u.hp)continue
    const d=dist(u,point)
    if(d<gap){closest=u;gap=d}
  }
  for(const u of [...g.bosses,g.sprite,g.falcon,...(g.camps||[])]){
    if(!u?.boss&&!tracked(u)||!objectiveOrder(g,u))continue
    const d=dist(orderPoint(g,u),point)
    if(d<gap){closest=u;gap=d}
  }
  return closest
}

const tracked=u=>u?.sideObjective||u?.kind==='golem'

// A menu order identifies one life or one advertised spawn. Map taps may
// resolve by proximity, but an explicit command must never fall back to one.
export function objectiveOrder(g,target){
  if(!target||target.returning&&(!target.boss||knownPit(g,target)===target))return null
  let pit
  if(target.kind==='golem'){
    if(!g.camps.includes(target))return null
    const state=golemState(g,target)
    if(target.hp&&!state.seen)return null
    pit=state.pit
  }else{
    if(target.sideObjective){
      if(target!==g.sprite&&target!==g.falcon||target.hp&&g.concealed(target,g.player.team))return null
    }else if(!g.bosses.includes(target))return null
    pit=nextPit(g,target)
  }
  if(!target.hp&&!(pit?.seconds<=rallyWindow))return null
  return {type:'objective',target,life:pit?.life??target.life,spawnAt:pit?.at,pit}
}

export function currentObjective(g,choice){
  const live=objectiveOrder(g,choice?.target)
  return !!live&&live.life===choice.life&&live.spawnAt===choice.spawnAt
}

export function objectiveName(g,u){
  if(u.kind==='golem')return golemState(g,u).name
  if(u.sideObjective)return u.wild.name
  if(u.boss)return bossName(u)
  if(u.kind==='base')return 'crystal'
  return laneNames[u.lane]+' Lane '+['','high ground','inner','outer'][u.tier]+' tower'
}

export function visibleTroop(g,u){
  return u?.kind==='minion'&&!u.flight&&u.team===1-g.player.team&&u.hp>0&&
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
  if(objective)gap=Math.min(gap,dist(point,orderPoint(g,objective))-.5)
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
  const call=objectiveCall(g,objective)
  if(objective.boss&&objective.hp)call.site=knownPit(g,objective)
  return call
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

// An informational marker has a fixed location and never replaces a
// live order. Store no reference to an enemy in the marker or its history.
export function locationReport(g,type,point,label,icon=type){
  if(g.winner!==null||signalCooling(g)||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false
  const bound=n=>Math.min(98,Math.max(2,n))
  const call={x:bound(point.x),y:bound(point.y),type,label,at:g.time,ready:g.time+1,until:g.time+3}
  if(point===g.player)call.local=true
  if(icon==='invade')call.invasion=true
  if(icon==='brush')call.brushWarning=true
  g.signalReport=call
  g.recordSignal?.()
  rememberMessage(g,label,'assets/signal-'+signalIcon(call)+'.png')
  g.notice(label)
  return true
}

// Snapshot a single distant volunteer. The normal two local slots and
// existing high-ground assignments take precedence.
function requestSiege(g,c){
  if(g.practice||g.botPlayer||c.responders.size>=2||c.objective.team===g.player.team)return
  const trip=g.siegeTrip
  if(trip){
    // Repeating the marker must not restart the spell or spend another one.
    if(trip.call.objective===c.objective&&trip.call.life===c.life){
      trip.call=c
      c.responders.set(trip.u,trip.u.life)
    }
    return
  }
  const helper=g.heroes.find(u=>u!==g.player&&u.team===g.player.team&&u.common==='teleport'&&
    dist(u,c)>34&&!g.defenders?.has(u)&&!needsRetreat(u)&&safeOrigin(g,u))
  if(!helper)return
  const run=alliedAdvances(g).get(c.objective)
  if(!run||!approaching(run))return
  c.reinforcement={u:helper,life:helper.life,squad:run.seconds?run.m.squad:null}
}

function newCall(g,type,point){
  const bound=n=>Math.min(98,Math.max(2,n))
  return {x:bound(point.x),y:bound(point.y),type,at:g.time,ready:advanceTime(g.time,1),
    until:advanceTime(g.time,type==='retreat'?4:type==='caution'?2:7)}
}

function candidates(g,call){
  const fallback=call.type==='retreat'||call.type==='caution'
  const clearing=call.waveTarget&&!call.holdWave
  return g.heroes.filter(u=>u!==g.player&&u!==call.heroTarget&&u.team===g.player.team&&u.hp&&!u.recall&&
    (clearing?call.squad.some(m=>dist(u,m)<=34):dist(u,call)<=(fallback?16:34)))
    .sort((a,b)=>dist(a,call)-dist(b,call))
}

// Run the actual route and availability checks on a temporary call. The
// scoreboard must never dispatch a bot or consume the player's cooldown.
export function protectCount(g,ally){
  const call=newCall(g,'gather',ally)
  call.heroTarget=ally
  assignHeroes(g,call,candidates(g,call))
  return call.responders.size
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
    if(!g.heroes.includes(point)||point.team!==g.player.team||!point.hp)return false
    auto={type:'gather',heroTarget:point,label:'Protect '+point.hero.name}
  }else if(type==='objective'){
    if(g.defenses.includes(point)?!point.hp:!objectiveOrder(g,point))return false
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
  if(objective)point=orderPoint(g,objective)
  if(reports.includes(command)&&!auto?.holdWave)return locationReport(g,type,point,command[1]+'!')
  const fallback=type==='retreat'||type==='caution'
  const call=newCall(g,type,point)
  if(point===g.player&&!auto)call.local=true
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
  const secure=objective?.boss||tracked(objective)
  const clearing=waveTarget&&!call.holdWave
  const allies=secure?[]:candidates(g,call)
  if(heroTarget)assignHeroes(g,call,allies)
  else if(clearing)assignWave(g,call,allies)
  else if((objective?.kind==='tower'||objective?.kind==='base')&&objective.team===g.player.team){
    assignDefense(g,call,allies)
    fillDefenseTravel(g,call)
  }else{
    const responders=call.holdWave?allies.filter(u=>helperAtWave(g,u,call.squad)):
      allies.slice(0,fallback?4:2)
    call.responders=new Map(responders.map(u=>[u,u.life]))
  }
  if(secure){
    call.dispatched=new Set()
    call.replyUntil=g.time+3
    assignObjective(g,call)
  }
  if(type==='attack'&&(objective?.kind==='tower'||objective?.kind==='base'))requestSiege(g,call)
  g.signalReport=null
  // Show the new responders immediately. Older health and equipment
  // reports remain in team chat even when they leave the field display.
  if(heroTarget&&g.scoreMessage)g.scoreMessage=null
  g.call=call
  g.recordSignal?.()
  rememberMessage(g,call.label||command[1]+'!',call.holdWave?waveIcon(waveTarget):'assets/signal-'+signalIcon(call)+'.png')
  if(call.smite&&!g.practice){
    const {text,image}=smiteResponse(g,call.smite)
    rememberMessage(g,text,image,call.smite)
  }
  g.notice(call.label||command[1]+'!')
  return true
}

// The map marker confirms a sent signal, even when no bot can get
// there. Show the actual assignment separately for its first three seconds.
export function heroReply(g){
  const c=g.call
  if(!c?.arrivals||g.practice||g.botPlayer||g.signalReport||g.time>=c.replyUntil||!liveCall(g))return
  return {text:heroReplyText(g,c),image:'assets/signal-'+signalIcon(c)+'.png'}
}

// The map reply and the held teammate portrait use the same arrival zone.
// Keep the portrait current even after the short reply has faded.
function responding(g,c,u){
  return g.winner==null&&c===g.call&&u.hp&&!u.recall&&!u.retreat&&activeCall(g,u)===c
}

export function defenseStatus(g,c,u){
  if(!c?.defenseArrivals||!responding(g,c,u))return
  const route=c.portalHelper===u?'Portal ':c.teleportHelper===u?'Teleport ':''
  if(!route&&dist(u,c)<=defenseReach(g,c,u))return 'nearby'
  const at=c.defenseArrivals.get(u)
  // The bot can first cast on the next tick. Avoid briefly displaying a
  // whole extra second while keeping the exact landing time for dispatch.
  const start=route&&!u.teleport&&g.portal.channel?.u!==u?g.time+1/tickRate:g.time
  return at<c.until?route+'~'+Math.max(1,secondsLeft(at,start))+'s':'delayed'
}

export function waveStatus(g,c,u){
  if(!c?.waveArrivals||!responding(g,c,u)||u.teleport||g.portal.channel?.u===u)return
  if(waveInRange(g,c,u))return 'in range'
  const at=c.waveArrivals.get(u)
  return at<c.until?'~'+Math.max(1,secondsLeft(at,g.time))+'s':'delayed'
}

// The scoreboard keeps showing who is responding after the short reply
// fades. Both views check life and vision between simulation steps.
function assignedTeam(g,read){
  const c=g.call
  if(g.winner!=null||g.practice||g.botPlayer||g.replay||!liveCall(g))return
  const members=[]
  for(const u of c.responders.keys()){
    const status=read(g,c,u)
    if(status)members.push({name:u.hero.name,status})
  }
  return members
}

export function waveTeam(g){
  if(g.call?.waveArrivals)return assignedTeam(g,waveStatus)
}

export function defenseTeam(g){
  if(g.call?.defenseArrivals)return assignedTeam(g,defenseStatus)
}

function teamReply(team,image){
  if(!team)return
  const parts=team.map(({name,status})=>name+' '+status)
  return {text:parts.join(' · ')||'No allies available',parts,image}
}

export function defenseReply(g){
  const c=g.call
  if(!c?.defenseArrivals||g.signalReport||!(c.replyUntil>g.time))return
  return teamReply(defenseTeam(g),'assets/signal-'+signalIcon(c)+'.png')
}

export function waveReply(g){
  const c=g.call
  if(!c?.waveArrivals||g.signalReport||!(c.replyUntil>g.time))return
  return teamReply(waveTeam(g),waveIcon(c.waveTarget))
}

function assignment(c,image){
  const names=[]
  for(const [u,life] of c.responders)
    if(u.life===life&&u.hp&&!u.recall&&!u.retreat)names.push(u.hero.name)
  return {text:names.length?'Assigned · '+names.join(' + '):'No allies available',image}
}

export function objectiveReply(g){
  const c=g.call
  if(!c?.dispatched||g.practice||!(c.replyUntil>g.time)||!liveCall(g))return
  return smiteReply(g)||assignment(c,'assets/signal-'+signalIcon(c)+'.png')
}

// Recheck cooldown and life on screen. Chat retains the original reply.
export function smiteReply(g){
  const c=g.call,u=c?.smite
  if(!u||g.practice||!(c.replyUntil>g.time)||!u.hp||u.retreat||u.recall||u.teleport||
    g.portal.channel?.u===u||c.responders.get(u)!==u.life||!liveCall(g))return
  const {text,image}=smiteResponse(g,u)
  return {text:u.hero.name+' · '+text,image}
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
export function trackCall(g,beforeBots=false){
  const c=g.call
  if(!c||g.time>=c.until)return
  if(c.defenseArrivals){
    if(!liveCall(g)){c.until=g.time;return}
    // Release interrupted channels before choosing replacements on foot.
    updateDefenseTravel(g,c,beforeBots)
    updateDefense(g,c)
    fillDefenseTravel(g,c,beforeBots)
    return
  }
  if(c.waveTarget){
    c.squad=c.squad.filter(m=>visibleTroop(g,m))
    if(!c.squad.length){c.until=g.time;return}
    c.waveTarget=c.squad[0]
  }
  if(c.dispatched&&liveCall(g))updateObjective(g,c)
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
  if(c.waveArrivals)updateWave(g,c)
  if(c.arrivals)updateHeroes(g,c)
}

export function activeCall(g,u){
  const c=g.call
  // Waiting is a constraint on attacks, never a destination or a reason
  // to decline a defensive rotation.
  return !c?.holdWave&&liveCall(g)&&c.responders.has(u)&&c.responders.get(u)===u.life?c:null
}

export function signalTarget(g,u,call){
  if(call.waveTarget){
    if(call.holdWave||!liveCall(g))return null
    return clearTarget(g,u,call)
  }
  if(call.heroTarget){
    if(!liveCall(g))return null
    if(call.type==='attack')return dist(u,call.heroTarget)<=14?call.heroTarget:null
    // Prefer a threat the responder can hurt. If all visible enemies are
    // protected, stay with the nearest one to time its recovery.
    const threats=g.heroes.filter(e=>e.team!==u.team&&dist(e,call)<=10&&dist(e,u)<=14&&g.canFocus(e))
    threats.sort((a,b)=>dist(a,call)-dist(b,call))
    return threats.find(e=>g.canPressure(u,e))||threats[0]||null
  }
  if(call.objective){
    const target=call.objective
    const threat=guardTarget(g,u,call)
    if(threat)return threat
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
