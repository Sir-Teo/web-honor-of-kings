import {bossName} from './river.js'
import {laneNames} from './shadow.js'
import {dist} from './kits.js'

export const commands=[
  ['attack','Attack','j'],['retreat','Retreat','u'],
  ['gather','Assemble','i'],['caution','Caution','o']
]

// Only snap to public map objectives. An empty tap remains a caution ping.
function mapObjective(g,point){
  let closest,gap=5
  for(const u of [...g.defenses,...g.bosses]){
    if(!u.hp)continue
    const d=dist(u,point)
    if(d<gap){closest=u;gap=d}
  }
  return closest
}

function objectiveName(u){
  if(u.boss)return bossName(u)
  if(u.kind==='base')return 'crystal'
  return laneNames[u.lane]+' Lane '+['','high ground','inner','outer'][u.tier]+' tower'
}

// Snapshot responders so a late arrival or respawn can't inherit an old call.
export function sendSignal(g,type,point){
  const objective=type==='auto'?mapObjective(g,point):null
  const defend=objective?.team===g.player.team
  if(type==='auto')type=!objective?'caution':defend?'gather':'attack'
  const command=commands.find(([key])=>key===type)
  if(!command||g.winner!==null||g.call?.ready>g.time||
    !Number.isFinite(point.x)||!Number.isFinite(point.y))return false
  if(objective)point=objective
  const bound=n=>Math.min(98,Math.max(2,n))
  const fallback=type==='retreat'||type==='caution'
  const call={x:bound(point.x),y:bound(point.y),type,at:g.time,ready:g.time+1,
    until:g.time+(type==='retreat'?4:type==='caution'?2:7)}
  if(objective){
    if(!defend&&!objective.boss&&g.locked(objective)){
      g.notice('Protected · '+objectiveName(objective))
      return false
    }
    call.objective=objective
    call.life=objective.life
    call.label=(defend?'Defend ':'Attack ')+objectiveName(objective)
  }
  const allies=g.heroes.filter(u=>u!==g.player&&u.team===g.player.team&&u.hp&&!u.recall&&
    dist(u,call)<=(fallback?16:34))
  // Let a nearby Smite carrier help secure the pit, even with two laners closer.
  const cost=u=>dist(u,call)-(objective?.boss&&u.common==='smite'&&u.commonReady<=call.until?10:0)
  allies.sort((a,b)=>cost(a)-cost(b))
  call.responders=new Map(allies.slice(0,fallback?4:2).map(u=>[u,u.life]))
  g.call=call
  g.notice(call.label||command[1]+'!')
  return true
}

export function liveCall(g){
  const c=g.call
  return !!c&&g.time<c.until&&(!c.objective||c.objective.hp>0&&c.objective.life===c.life)
}

export function activeCall(g,u){
  const c=g.call
  return liveCall(g)&&c.responders.has(u)&&c.responders.get(u)===u.life?c:null
}

export function signalTarget(g,u,call){
  if(call.objective){
    const target=call.objective
    if(call.type==='attack')return g.canFocus(target)&&dist(target,u)<=14?target:null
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
