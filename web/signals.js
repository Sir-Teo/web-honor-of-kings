import {bossName,nextPit,rallyWindow} from './river.js'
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
    const pit=u.boss&&nextPit(g,u)
    if(!u.hp&&!(pit&&pit.seconds<=rallyWindow))continue
    const d=dist(pit?u.spawn:u,point)
    if(d<gap){closest=u;gap=d}
  }
  return closest
}

function objectiveName(u){
  if(u.boss)return bossName(u)
  if(u.kind==='base')return 'crystal'
  return laneNames[u.lane]+' Lane '+['','high ground','inner','outer'][u.tier]+' tower'
}

export function mapSignal(g,point){
  const objective=mapObjective(g,point)
  if(!objective)return {type:'caution',label:'Caution'}
  if(!objective.hp){
    const pit=nextPit(g,objective)
    return {objective,pit,type:'gather',label:'Assemble · '+pit.name+' in '+pit.seconds+'s'}
  }
  const defend=objective.team===g.player.team
  const locked=!defend&&!objective.boss&&g.locked(objective)
  const label=(locked?'Protected · ':defend?'Defend ':'Attack ')+objectiveName(objective)
  return {objective,type:defend?'gather':'attack',locked,label}
}

// Snapshot responders so a late arrival or respawn can't inherit an old call.
export function sendSignal(g,type,point){
  const auto=type==='auto'?mapSignal(g,point):null
  const objective=auto?.objective
  if(auto)type=auto.type
  const command=commands.find(([key])=>key===type)
  if(!command||g.winner!==null||g.call?.ready>g.time||
    !Number.isFinite(point.x)||!Number.isFinite(point.y))return false
  if(objective)point=auto.pit?objective.spawn:objective
  const bound=n=>Math.min(98,Math.max(2,n))
  const fallback=type==='retreat'||type==='caution'
  const call={x:bound(point.x),y:bound(point.y),type,at:g.time,ready:g.time+1,
    until:g.time+(type==='retreat'?4:type==='caution'?2:7)}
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
  if(!c||g.time>=c.until)return false
  if(c.spawnAt)return nextPit(g,c.objective)?.at===c.spawnAt
  return !c.objective||c.objective.hp>0&&c.objective.life===c.life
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
