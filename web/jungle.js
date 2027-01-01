import {defeatVisible} from './vision.js'
import {campActions} from './assets/camp-actions.js'
import {campAction,lookingAround} from './monster-motion.js'
import {combatTables} from './assets/combat-tables.js'
import {baseReward,statsAt} from './unit-growth.js'
import {campSites} from './assets/terrain/camps.js'
import {soloGoldScale} from './farming.js'
import {monsterReward} from './hunting.js'
import {restore} from './kits.js'
import {routeLength} from './nav.js'
import {attackEdge} from './ground-route.js'
import {secondsLeft,advanceTime,tickRate} from './match-clock.js'
export const golemBuffDuration=campActions.behavior.buffs.duration/1000
export const huntRadius=12
export const campHomeRadius=campActions.behavior.homeRadius/1000
const retryDelay=campActions.behavior.retryScans/tickRate

// PVP_16 pursuit sectors have an origin offset from the spawn. Inside,
// the nearest edge is either the outer arc or one of the two radial lines.
export function pursuitMargin({x,y,dx,dy,radius,cos},p){
  const a=p.x-x,b=p.y-y
  const forward=a*dx+b*dy,across=b*dx-a*dy
  return Math.min(radius-Math.hypot(a,b),forward*Math.sqrt(1-cos*cos)-Math.abs(across)*cos)
}

export function targetMargin(camp,aggro=camp.aggro){
  const origin=camp.boss&&!camp.pitSector?camp:camp.spawn
  return (camp.boss?camp.range:huntRadius)-Math.hypot(aggro.x-origin.x,aggro.y-origin.y)
}

// A warning belongs to the player pulling a visible boss. Claws can still
// land outside the sector, so check the pursuer's position, not the hero's.
export function pitMargin(b){
  if(!b.aggro||!b.hp||b.returning)return Infinity
  const target=targetMargin(b)
  return b.moving&&b.pitSector?Math.min(target,pursuitMargin(b.pitSector,b)):target
}

export const campLocked=(m,t)=>m.action==='Atk1'&&t+1e-8<m.busy

export function leashRemaining(camp,aggro=camp.aggro){
  if(!aggro||camp.sideObjective||camp.boss)return Infinity
  const hit=camp.threat?.get(aggro)
  if(!aggro.hp||aggro.retired||hit&&hit.life!==aggro.life)return -Infinity
  return Math.min(targetMargin(camp,aggro),pursuitMargin(camp.sector,camp))
}

// The Lizard's on-hit passive shows its pursuit area. Save only
// whether the local player saw the cue, never the other attacker.
export function pursuitDisplay(g,m){
  if(!m.hp||m.returning||!campActions.behavior.pursuitDisplay.includes(m.buff))return false
  if(g.replay)return !!m.replayPursuit&&(g.visionTeam==null||g.visionTeam===g.player.team)
  return m.aggro===g.player||fighting(m,g.player,g.time)&&lookingAround(m,g.time)
}

// A group can be close to several edges. Keep the most urgent
// visible warning and its original boundary, including during a seek.
export function resetWarning(g,hidden,sight){
  const {player,replay}=g
  if(replay&&g.visionTeam!=null&&g.visionTeam!==player.team)return
  let unit,margin=1
  for(const group of [g.camps,g.bosses])for(const m of group){
    if(!m.hp||m.returning)continue
    if(replay){
      if(m.replayBoundary&&!hidden?.has(m))return {unit:m,boundary:m.replayBoundary}
      continue
    }
    if(m.aggro!==player)continue
    const left=m.boss?pitMargin(m):leashRemaining(m)
    if(left>=margin||(hidden?hidden.has(m):g.concealed(m,player.team,sight)))continue
    unit=m
    margin=left
  }
  if(!unit)return
  const boundary=targetMargin(unit)<=margin?
    {x:unit.spawn.x,y:unit.spawn.y,radius:unit.boss?unit.range:huntRadius}:
    unit.pitSector??unit.sector
  return {unit,boundary}
}

// Remember recent attackers so one hero dying or leaving does not reset a
// monster that the rest of the team is still fighting.
const threatTime=3
export const wakesCamp=(camp,u)=>!camp.holdsGround||Math.hypot(camp.x-u.x,camp.y-u.y)<=camp.range+1e-8
// The browser uses the walkable return marker for the Lizard's home
// region. Ignore small positional noise, including replay interpolation.
export const displacedFromHome=(m,point=m)=>!!m.den&&Math.hypot(point.x-m.spawn.x,point.y-m.spawn.y)>.01

export function drawAggro(camp,u,t){
  // The first attack wakes a pack. Each member picks its own target
  // when it can act again. Side objectives use separate behavior trees.
  if(camp.sideObjective)camp.aggro=u
  else if((!camp.aggro?.hp||!camp.boss&&!fighting(camp,camp.aggro,t))&&
    (!camp.search||camp.boss||u.hp&&!u.retired&&!(u.untargetableUntil>t)&&targetMargin(camp,u)>=0)){
    if(!camp.aggro&&!camp.search&&!fighting(camp,u,t))camp.alertAt=t
    if(camp.boss)camp.targetAttacks=0
    // Lizard's idle branch plays a warning for an out-of-range hit.
    // Only an in-range hit can start the venom attack sequence.
    if(wakesCamp(camp,u)){
      camp.aggro=u
      camp.search=null
      if(camp.action==='Look')camp.action='Idle'
    }else if(!camp.aggro&&!lookingAround(camp,t)){
      camp.action='Look'
      camp.spellAt=t
      camp.alertAt=t
    }
  }
  camp.threat??=new Map()
  const past=camp.threat.get(u)
  if(past){past.life=u.life;past.at=t}
  else camp.threat.set(u,{life:u.life,at:t})
}
export function fighting(camp,u,t){
  const past=camp.threat?.get(u)
  return !!past&&u.hp>0&&!u.retired&&past.life===u.life&&past.at>t-threatTime
}
// The nearest-enemy check follows the attack counter in all three
// camp trees. Keep the current attacker on ties and never redirect an
// already committed swipe or projectile.
export function selectCampTarget(camp,t){
  const search=camp.search,old=camp.aggro??search?.target
  if(!old)return camp.returning||!displacedFromHome(camp)
  // Crossing the monster's own sector edge is a separate branch from
  // losing sight of a target. Only the latter gets a second search.
  if(pursuitMargin(camp.sector,camp)<0)return false
  const life=search?.life??camp.threat?.get(old)?.life??old.life
  const inside=old.hp>0&&!old.retired&&old.life===life&&targetMargin(camp,old)>=0
  if(inside&&camp.monsterStrike?.locked)return true
  const valid=inside&&!(old.untargetableUntil>t)
  if(valid&&!search&&(camp.monsterStrike||campLocked(camp,t)||!camp.threat||
    camp.threat.size===1&&camp.threat.has(old)))return true
  let best=valid?old:null
  let gap=valid?Math.hypot(old.x-camp.x,old.y-camp.y):Infinity
  for(const u of camp.threat?.keys()??[]){
    if(u===old||!fighting(camp,u,t)||u.untargetableUntil>t||targetMargin(camp,u)<0)continue
    const d=Math.hypot(u.x-camp.x,u.y-camp.y)
    if(camp.holdsGround&&d>camp.range+1e-8)continue
    if(!best||d<gap-1e-8||Math.abs(gap-d)<=1e-8&&best!==old&&u.hero.id<best.hero.id){
      best=u
      gap=d
    }
  }
  if(!best){
    // Node 175 increments the failed-search counter once. A second
    // query in the same simulation frame must not consume the retry.
    camp.aggro=null
    camp.search??={target:old,life,retryAt:advanceTime(t,retryDelay)}
    if(t+1e-8<camp.search.retryAt)return true
    camp.search=null
    return false
  }
  camp.search=null
  camp.aggro=best
  return true
}

// A ranged hero can hit across a bank or from beyond a monster's pursuit
// sector. Check where every member would have to stand to hit back.
export function wouldReset(camp,hero){
  if(!camp.sector)return false
  const outside=m=>{
    if(!m.hp||m.returning||m.holdsGround)return false
    const x=hero.x-m.x,y=hero.y-m.y,d=Math.hypot(x,y)
    if(d<=m.range)return false
    const edge=attackEdge(m,hero,m.range,d)
    return !edge||pursuitMargin(m.sector,edge)<.2
  }
  return camp.wild?camp.wild.pack.some(outside):outside(camp)
}

// Clear the boars on the crossing so the second buff is fresh for a side-lane fight.
export const openingRoute=['azure','lizard','cheetah','boar','crimson','firebeak']

// The first actor owns the shared respawn timer and pursuit sector.
const packs=[
  [['cheetah','Cheetah'],['cub','Cheetah Cub']],
  [['lizard','Lizard']],
  [['spiketail','Spiketail Beast']],
  [['boar','Tusked Boar'],['piglet','Little Boar']],
  [['firebeak','Fire Beak']],
  [['bear','Mountain Bear']]
]

function placeCamp(g,side,buff,pack){
  const {x,y,face,respawn,sector,arrival,den}=campSites[side][buff]
  const spawn={x,y}
  const action=campAction(buff)
  const row=combatTables.camps[buff]
  const {hp,attack,range}=statsAt(row,30)
  const u=g.add(2,pack?'wild':'golem',spawn,hp,attack,range)
  Object.assign(u,{buff,side,spawn,den,holdsGround:campActions.behavior.stationary.includes(buff),speed:row.speed/1000,face:{...face},homeFace:face,hp:0,deadUntil:30,
    campArrival:arrival??pack[0].campArrival,
    interval:action.duration/1000,respawn:respawn??pack[0].respawn,sector:sector??pack[0].sector})
  g.camps.push(u)
  return u
}

export function setupJungle(g){
  g.camps=[]
  g.campHeals=[]
  // Preserve the four golem slots used by map calls and objective clocks.
  for(const side of [0,1])for(const buff of ['azure','crimson'])
    placeCamp(g,side,buff)
  for(const side of [0,1])for(const group of packs){
    const pack=[]
    for(const [buff,name] of group){
      const u=placeCamp(g,side,buff,pack)
      u.wild={name,base:combatTables.camps[buff].hp,pack,small:pack.length>0}
      pack.push(u)
    }
  }
}

// Keep combat stats fixed for this life, including a leash reset.
export function awakenCamp(u,t,arrival=false){
  const {hp,attack,armor,resist}=statsAt(combatTables.camps[u.buff],t)
  u.max=hp
  u.atk=attack
  u.baseDefense={armor,resist}
  // The display phase has already consumed most or all of the passive.
  // Late simulation updates must not grant a fresh window at first sight.
  const remaining=campActions.behavior.spawnResist[u.buff]/1000-u.campArrival.duration
  const until=advanceTime(u.deadUntil,remaining)
  u.indomitable=arrival&&until>t?until:0
  Object.assign(u,u.spawn,{face:{...u.homeFace},hp:u.max,aggro:null,search:null,threat:null,alertAt:null,returning:false,action:'Idle',defeat:null,monsterStrike:null,attackAt:null,busy:0})
}

// Quote rewards at the time of the kill. The existing share calculation
// takes a solo price, so include the last-hit bonus without rounding twice.
export function campReward(m,time){
  const {gold,xp}=baseReward(combatTables.camps[m.buff],time)
  return {gold:gold*soloGoldScale,xp}
}

const healing=campActions.behavior.healing
export const campHealAmount=healing.amount
// Keep friendly returns out of the incoming damage and dodge forecasts.
// The reward belongs to one life even when an earlier attack lands late.
export function advanceCampHeals(g,dt){
  const t=g.time
  let kept=0
  for(const orb of g.campHeals){
    const {v,life,speed,flyAt,expires,trail}=orb
    if(!v.hp||v.life!==life)continue
    const start=Math.max(flyAt,t-dt)
    const step=speed*Math.max(0,Math.min(t,expires)-start)
    const dx=v.x-orb.x,dy=v.y-orb.y,left=Math.hypot(dx,dy)
    if(t>flyAt&&left<=step+1e-8){
      restore(g,v,healing.amount)
      continue
    }
    if(t>=expires)continue
    if(step){
      trail.push({t:start,x:orb.x,y:orb.y})
      while(trail.length&&trail[0].t<t-1)trail.shift()
      orb.x+=dx*step/left
      orb.y+=dy*step/left
      orb.sampledAt=t
    }
    g.campHeals[kept++]=orb
  }
  g.campHeals.length=kept
}

export function payCamp(g,u,v){
  // Life advances before rewards. Only the last witnessed kill of an
  // original allied pack can offer the player the next opening stop.
  if(u===g.player&&u.hero.lane==='Jungle'&&v.side===u.team&&v.life===2&&g.time<120&&
     v.defeat?.visible&&(!v.wild||v.wild.pack.every(m=>!m.hp))){
    const buff=v.wild?.pack[0].buff??v.buff
    g.openingClear={buff,at:g.time,life:u.life}
  }
  const {gold,xp}=campReward(v,g.time)
  if(u.hp&&u.hero&&healing.actors.includes(v.buff)){
    g.campHeals.push({campHeal:true,u:v,v:u,life:u.life,x:v.x,y:v.y,height:1,
      speed:healing.speed/1000,flyAt:g.time,sampledAt:g.time,expires:advanceTime(g.time,healing.flight/1000),trail:[]})
  }
  return monsterReward(g,u,v,gold,xp)
}

export function claimWild(g,u,v){
  const {name,pack}=v.wild
  const earned=payCamp(g,u,v)
  v.aggro=v.search=null
  v.deadUntil=Infinity
  if(pack.every(m=>!m.hp)){
    for(const m of pack)m.deadUntil=g.time+v.respawn
    pack[0].wild.observedClear=v.defeat?.visible
    if(g.botPlayer)pack[0].wild.redClear=v.defeat?.redVisible
  }
  if(u===g.player){
    g.cue(u,'gold')
    g.notice(name+' · +'+earned+' gold')
  }
}

// Only the last kill starts a pack timer. Seeing one member die must
// not disclose a later clear in fog, even if a scout visits afterwards.
export function campSeconds(g,camp){
  if(camp.hp||camp.wild?.small||!Number.isFinite(camp.deadUntil))return 0
  if(camp.wild){
    const observed=g.visionTeam===1?camp.wild.redClear:camp.wild.observedClear
    if(!observed&&!(g.botPlayer&&g.replay&&g.visionTeam==null))return 0
  }else if(camp.deadUntil!==30&&!defeatVisible(g,camp.defeat))return 0
  return secondsLeft(camp.deadUntil,g.time)
}

// The map and the nearby field hint include the public opening time
// for every pack. Later clears follow the minimap's vision rules.
export function knownCampSeconds(g,camp){
  return g.time<30&&camp.deadUntil===30?secondsLeft(30,g.time):campSeconds(g,camp)
}

export const campName=camp=>camp.wild?.name??(camp.buff==='azure'?'Azure Golem':'Crimson Golem')

export function firstCamp(g,u){
  return g.camps.find(c=>c.side===u.team&&c.buff==='azure')
}

// Bound lookahead to the final three packs of the opening circuit. A
// nearest-only choice can send the jungler all the way across mid twice.
function circuitStart(u,camps){
  const legs=camps.map((a,i)=>camps.map((b,j)=>i===j?0:routeLength(a,b)))
  let best,cost=Infinity
  for(const [i,j,k] of [[0,1,2],[1,2,0],[2,0,1]]){
    const finish=Math.min(legs[i][j]+legs[j][k],legs[i][k]+legs[k][j])
    const trip=routeLength(u,camps[i])+finish
    if(trip<cost){best=camps[i];cost=trip}
  }
  return best
}

export function jungleTarget(g,u){
  const nearest=(best,c)=>!best||Math.hypot(u.x-c.x,u.y-c.y)<Math.hypot(u.x-best.x,u.y-best.y)?c:best
  // Killing one pack member triggers a new choice even if its mate is still attacking.
  const available=g.camps.filter(c=>c.side===u.team&&c.hp&&!c.returning)
  const fighting=available.filter(c=>c.aggro===u).reduce(nearest,null)
  if(fighting)return fighting
  const objective=u.hp>u.max*.65&&g.bosses.filter(b=>b.hp&&!b.returning).reduce(nearest,null)
  if(objective)return objective
  if(u.level<4){
    for(const buff of openingRoute){
      const camp=available.find(c=>c.buff===buff)
      if(camp)return camp
    }
  }
  // Finish the first circuit before doubling back to respawned packs.
  // A retreat can otherwise strand the far corner for several rotations.
  const first=available.filter(c=>c.life===1)
  if(first.length===3&&first.every(c=>c.wild&&!c.wild.small)){
    const next=circuitStart(u,first)
    if(next)return next
  }
  const pool=first.length?first:available
  return pool.filter(c=>!c.wild).reduce(nearest,null)||pool.reduce(nearest,null)
}

// The initial spawn is public. Subsequent countdowns require a witnessed
// clear, just like the minimap. Never distinguish hidden deaths from fog.
export function golemState(g,camp){
  const name=campName(camp)
  const seconds=campSeconds(g,camp)
  const pit=seconds?{at:camp.deadUntil,seconds,name,life:camp.life}:null
  const seen=!!camp.hp&&!g.concealed(camp,g.player.team)
  return {name,pit,seen}
}
