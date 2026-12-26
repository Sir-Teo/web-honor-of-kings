import {defeatVisible} from './vision.js'
import {campAction} from './monster-motion.js'
import {campSites} from './assets/terrain/camps.js'
import {monsterReward} from './hunting.js'
import {clearLine,routeLength} from './nav.js'
import {matchSecond,secondsLeft} from './match-clock.js'
export const golemBuffDuration=70
export const huntRadius=12

// PVP_16 pursuit sectors have an origin offset from the spawn. Inside,
// the nearest edge is either the outer arc or one of the two radial lines.
export function pursuitMargin({x,y,dx,dy,radius,cos},p){
  const a=p.x-x,b=p.y-y
  const forward=a*dx+b*dy,across=b*dx-a*dy
  return Math.min(radius-Math.hypot(a,b),forward*Math.sqrt(1-cos*cos)-Math.abs(across)*cos)
}

export function targetMargin(camp){
  const {spawn,aggro}=camp
  return huntRadius-Math.hypot(aggro.x-spawn.x,aggro.y-spawn.y)
}

export function leashRemaining(camp){
  const {aggro}=camp
  if(!aggro||camp.sideObjective||camp.boss)return Infinity
  if(!aggro.hp)return -Infinity
  return Math.min(targetMargin(camp),pursuitMargin(camp.sector,camp))
}

// Remember recent attackers so one hero dying or leaving does not reset a
// monster that the rest of the team is still fighting.
const threatTime=3
export function drawAggro(camp,u,t){
  camp.aggro=u
  camp.threat??=new Map()
  const past=camp.threat.get(u)
  if(past){past.life=u.life;past.at=t}
  else camp.threat.set(u,{life:u.life,at:t})
}
export function fighting(camp,u,t){
  const past=camp.threat?.get(u)
  return !!past&&u.hp>0&&!u.retired&&past.life===u.life&&past.at>t-threatTime
}
export function passAggro(camp,t){
  const old=camp.aggro
  for(const u of camp.threat?.keys()||[])if(u!==old&&fighting(camp,u,t)){
    camp.aggro=u
    if(leashRemaining(camp)>=0)return true
  }
  camp.aggro=old
  return false
}

// A ranged hero can hit across a bank or from beyond a monster's pursuit
// sector. Check where every member would have to stand to hit back.
export function wouldReset(camp,hero){
  if(!camp.sector)return false
  const outside=m=>{
    if(!m.hp||m.returning)return false
    const x=hero.x-m.x,y=hero.y-m.y,d=Math.hypot(x,y)
    if(d<=m.range)return false
    if(!clearLine(m,hero))return true
    const step=(d-m.range+.25)/d
    return pursuitMargin(m.sector,{x:m.x+x*step,y:m.y+y*step})<.2
  }
  return camp.wild?camp.wild.pack.some(outside):outside(camp)
}

const golemHP=6000
// Clear the boars on the crossing so the second buff is fresh for a side-lane fight.
export const openingRoute=['azure','lizard','cheetah','boar','crimson','firebeak']

// Species, display name, estimated base health, attack, gold and XP.
// Keep the solo lizard's camp economy together after removing the hatchling.
const camps=[
  [['cheetah','Cheetah',2640,90,40,60],['cub','Cheetah Cub',1100,60,40,45]],
  [['lizard','Lizard',3578,150,81,110]],
  [['spiketail','Spiketail Beast',4400,160,51,100]],
  [['boar','Tusked Boar',2112,100,40,55],['piglet','Little Boar',670,44,19,25]],
  [['firebeak','Fire Beak',3740,135,58,105]],
  [['bear','Mountain Bear',4100,150,58,105]]
]

function placeCamp(g,side,buff,base,attack,pack){
  const {x,y,face,respawn,sector,arrival}=campSites[side][buff]
  const spawn={x,y}
  const action=campAction(buff)
  const range=buff==='lizard'?5:action.speed?4:pack?2.5:3.5
  const u=g.add(2,pack?'wild':'golem',spawn,base,attack,range)
  if(buff==='lizard')u.speed=2
  Object.assign(u,{buff,side,spawn,face:{...face},homeFace:face,hp:0,deadUntil:30,
    campArrival:arrival??pack[0].campArrival,
    interval:action.duration/1000,respawn:respawn??pack[0].respawn,sector:sector??pack[0].sector})
  g.camps.push(u)
  return u
}

export function setupJungle(g){
  g.camps=[]
  // Preserve the four golem slots used by map calls and objective clocks.
  for(const side of [0,1])for(const buff of ['azure','crimson'])
    placeCamp(g,side,buff,golemHP,190)
  for(const side of [0,1])for(const group of camps){
    const pack=[]
    for(const [buff,name,base,attack,gold,xp] of group){
      const u=placeCamp(g,side,buff,base,attack,pack)
      u.wild={name,base,gold,xp,pack,small:pack.length>0}
      pack.push(u)
    }
  }
}

// The boar pack resists physical damage but is vulnerable to spells.
export function awakenCamp(u,t){
  const growth=Math.max(0,Math.floor((t-30)/30))
  const boar=u.buff==='boar'||u.buff==='piglet'
  u.max=u.wild?Math.round(u.wild.base*(1+growth*.08)):golemHP+growth*320
  u.baseDefense=boar?{armor:420,resist:60}:{armor:210,resist:150}
  Object.assign(u,u.spawn,{face:{...u.homeFace},hp:u.max,aggro:null,returning:false,action:'Idle',defeat:null,monsterStrike:null,attackAt:null})
}

// Estimate growth from the match clock at death, independent of the
// number of clears. Opening rewards hold through 1:29. Side objectives
// and river bosses have their own tables.
export function campReward(m,time){
  const {gold,xp}=m.wild??{gold:102,xp:120}
  const steps=Math.max(0,Math.floor(matchSecond(time)/30)-2)
  return {
    gold:Math.round(gold*(1+.30*Math.min(steps,22)/22)),
    xp:Math.round(xp*(1+1.25*Math.min(steps,18)/18))
  }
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
  return monsterReward(g,u,v,gold,xp)
}

export function claimWild(g,u,v){
  const {name,pack}=v.wild
  const earned=payCamp(g,u,v)
  v.aggro=null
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
