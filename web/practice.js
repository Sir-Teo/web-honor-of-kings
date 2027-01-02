import {grantReign} from './reign.js'
import {trainingPosition} from './respawn.js'
import {trainSpirit} from './vision-spirit.js'
import {awaken,awakened} from './awakening.js'
import {grantVanguard} from './shadow.js'
import {refreshGear,items,replaceRoamer} from './equipment.js'
import {heroes} from './heroes.js'
import {iceShield} from './zhaojun.js'
import {maxLevel,autoSkills,skillDeadline} from './skill-order.js'
import {canTeleport,commonSkills} from './common.js'
import {clearLine,nearGround,open} from './nav.js'
import {teleportTo,cancelPortal,cancelTeleport} from './portal.js'
import {endRecall} from './wukong.js'
import {nextPit,spawnRiverBoss,spawnStorm,bossName,riverPhase,riverTick} from './river.js'
import {riverSites} from './assets/terrain/camps.js'
import {phaseOf} from './river-clock.js'
import {beginRiverAttack,beginCounter,riverMoves} from './river-attacks.js'
import {dist} from './kits.js'
import {awakenCamp} from './jungle.js'
import {idleOpponent} from './practice-cast.js'
import {tickCombo,refreshHeroSkills} from './skill-combos.js'

// Keep the actual fountain for Recall. After a defeat the opponent needs
// to be reachable again even if AI and minion waves are both turned off.
export function practiceSpawn(u){
  Object.assign(u,trainingPosition(u),{lane:1,step:4,joinedWave:true,route:null})
}

export function beginPractice(g,botSpells,botLoadouts){
  g.practice={botSpells,botLoadouts,speed:1,ai:false,guard:new Set(),unlimited:new Set(),combo:null,previous:null,recentHits:[]}
  // Retain the initial combat state. The renderer and pack members keep
  // references to the same actors even when a drill is restarted.
  g.practice.fixedBosses=g.bosses
  g.practice.monsters=new Map([...g.camps,...g.bosses,g.storm].map(c=>[c,{...c}]))
  g.wave=Infinity
  for(const u of g.heroes){
    practiceSpawn(u)
    trainTo(g,u,4)
  }
  g.notice('Practice · Mid Lane')
}

function trainTo(g,u,level){
  const next=Math.min(level,maxLevel)
  u.points+=next-u.level
  u.level=next
  if(g.time&&u.hp)u.levelAt=g.time
  u.xp=0
  refreshGear(u)
  g.autoUpgrade(u)
}

function refreshSkills(u){
  refreshHeroSkills(u)
  u.commonReady=u.recoveryReady=0
}

function retireFighter(g,old){
  cancelPortal(g,old)
  cancelTeleport(old)
  old.hp=0
  old.life++
  old.retired=true
  old.onPurchase=null
  for(const key of ['guard','unlimited'])g.practice[key].delete(old)
  for(const other of g.heroes){
    other.attackers.delete(old)
    other.helpers.delete(old)
    if(other.lastAttacker===old)other.lastAttacker=null
  }
  for(const u of g.units)for(const key of ['bomb','burn','dagger','holyMark','mark']){
    if(u[key]?.owner===old)u[key]=null
  }
  // Passive targets never cast. Keep warnings from the main opponent.
  if(!old.puppet)g.warnings=g.warnings.filter(w=>w.team!==old.team)
  g.fx=g.fx.filter(f=>f.owner!==old&&f.caster!==old&&f.source!==old&&f.target!==old)
  for(const key of ['queue','pulseFields','shots','notes','noteTails','fireballs','cinders','daggers','dajiShots','feathers',
    'timeShots','timeFields','judgments','thunderWaves','sunArrows','oakBolts','bombs','strafes','rockets','airships','scouts']){
    g[key]=g[key].filter(a=>a.u!==old&&a.shot?.u!==old&&a.v!==old&&a.target!==old)
  }
}

// Keep the match and the other fighter. Replace the actor so callbacks and
// targeted attacks on the former hero cannot act on the new one.
export function changePracticeHero(g,hero,common,team=0){
  const mode=g.practice
  if(!mode||g.winner!==null||(team!==0&&team!==1)||!heroes.includes(hero)||
    !Object.hasOwn(commonSkills,common))return false
  const old=g.heroes[team]
  if(g.heroes.some(u=>u.team===team&&u.hero.id===hero.id))return false
  // A mirror still has two independent spells. Keep the bot choice local
  // to this session and its restarts, without editing the lobby loadouts.
  if(team)mode.botSpells={...mode.botSpells,[hero.id]:common}
  mode.enemyCast=null
  if(team)delete mode.lastEnemySkill
  const p=g.makeHero(hero,team,0,team?mode.botSpells:null,mode.botLoadouts)
  p.trainingSpot=old.trainingSpot
  practiceSpawn(p)
  if(old.hp){
    const near=open(old.x,old.y)?{x:old.x,y:old.y}:nearGround(old.x,old.y,8)
    const spot=near&&open(near.x,near.y)?near:{x:p.x,y:p.y}
    Object.assign(p,{...spot,face:{...old.face}})
  }
  for(const key of ['level','xp','kills','deaths','assists','damage','damageTo','taken','healing','structureDamage','fights'])
    p[key]=old[key]
  p.common=common
  p.life=old.life+1
  p.spawnedAt=g.time
  p.gold=old.gold+old.bag.reduce((sum,i)=>sum+items[i].price,0)
  replaceRoamer(old,p)
  p.points=p.level-1
  p.autoAt=skillDeadline(g.time)
  refreshGear(p)
  p.hp=p.max
  if(hero.id===152)iceShield(p)
  p.practiceFrom=old.practiceFrom
  for(const key of ['guard','unlimited'])if(mode[key].has(old))mode[key].add(p)
  retireFighter(g,old)
  if(mode.combo)mode.combo.finished=true
  g.units[g.units.indexOf(old)]=g.heroes[team]=p
  if(!team){
    g.player=p
    mode.drill=null
    delete mode.pitTrial
    g.lastRecap=null
    g.incoming=[]
    g.protectionLog=[]
    g.controlSpans=[]
  }
  g.input={move:{x:0,y:0},attack:false,aim:null}
  if(team||autoSkills(g.settings,p.hero.id))g.autoUpgrade(p)
  g.notice((team?'Enemy · ':'')+hero.name+' · Level '+p.level)
  return true
}

// Fixed points on open ground in Mid Lane. The triangle fits a single
// Frigid Prison, but aiming directly at one of its corners misses two.
export const targetSpots={
  solo:[[52,48]],
  pair:[[50.7,46.7],[53.3,49.3]],
  triangle:[[51,50],[51,46],[54.2,48]],
  line:[[50,50],[52,48],[54,46]],
  arc:[[48.3,49],[50.85,53.27],[50.7,50.4]]
}

// Distances from the starting marks to either end of each open stretch.
// The eastern bank cuts across the far side of Triangle and Line.
const across={solo:[7,7],pair:[6.5,6.5],triangle:[5.5,2],line:[4,4],arc:[5.5,5.5]}
function targetRoute(formation,motion,[x,y]){
  const side=motion==='strafe'
  const ends=side?across[formation]:[3,4.5]
  const points=ends.map((d,i)=>{
    const step=(i?d:-d)*Math.SQRT1_2
    return {x:x+step,y:y+(side?step:-step)}
  })
  return {points,index:0}
}

export function walkTarget(g,u,dt){
  const route=g.practice.patrol?.routes.get(u.trainingSpot)
  if(!route||u.stun>g.time||u.fearUntil>g.time)return
  // A knockback can push a target off its track. Walk back around
  // terrain without giving it combat AI or evasion behaviour.
  if(dist(u,route.points[route.index])<1e-6)route.index^=1
  const end=route.points[route.index],d=dist(u,end)
  if(!clearLine(u,end))g.walkTo(u,end,dt)
  else g.walk(u,{x:(end.x-u.x)/d,y:(end.y-u.y)/d},dt,d)
}

export function targetLineup(g){
  const picks=g.heroes.slice(1).map(u=>u.hero)
  // Keep current targets when changing formation. Only use distinct
  // models without passive barriers, so each hit is easy to measure.
  for(const id of [169,142,174,166]){
    if(picks.length===3)break
    if(id!==g.player.hero.id&&!picks.some(h=>h.id===id))picks.push(heroes.find(h=>h.id===id))
  }
  return picks
}

export function canPlaceTargets(g){
  return !!g.practice&&g.winner===null&&g.heroes.every(u=>!u.hp||canTeleport(g,u))
}

export function placeTargets(g,formation,motion='still'){
  const mode=g.practice,clear=formation==='clear'
  if(!mode||g.winner!==null)return false
  if(!['still','strafe','advance'].includes(motion))return false
  if(clear?g.heroes.length===2&&!mode.formation:!Object.hasOwn(targetSpots,formation)||!canPlaceTargets(g))return false
  delete mode.patrol
  mode.enemyCast=null
  delete mode.pitTrial
  const spots=clear?[]:targetSpots[formation]
  const count=clear?2:spots.length+1
  if(mode.combo)mode.combo.finished=true
  while(g.heroes.length>count){
    const u=g.heroes.pop()
    retireFighter(g,u)
    g.units.splice(g.units.indexOf(u),1)
  }
  g.input={move:{x:0,y:0},attack:false,aim:null}
  const enemy=g.heroes[1]
  if(clear){
    enemy.trainingSpot=null
    delete mode.formation
    g.notice('Targets cleared')
    return true
  }
  const lineup=targetLineup(g)
  while(g.heroes.length<count){
    const i=g.heroes.length-1
    const u=g.makeHero(lineup[i],1,i,mode.botSpells,mode.botLoadouts)
    u.puppet=true
    u.spawnedAt=g.time
    trainTo(g,u,enemy.level)
    g.heroes.push(u)
    g.units.push(u)
  }
  mode.formation=formation
  idleOpponent(g)
  if(motion!=='still'){
    mode.patrol={motion,routes:new Map(spots.map(p=>[p,targetRoute(formation,motion,p)]))}
  }
  if(mode.zone)g.scouts=g.scouts.filter(z=>z!==mode.zone)
  mode.zone=null
  for(const [i,u] of g.heroes.entries()){
    if(i)u.trainingSpot=spots[i-1]
    endRecall(u)
    practiceCommand(g,u,'restore')
    practiceSpawn(u)
    u.teleportedAt=g.time
    u.observed=null
    u.moving=false
    const to=i?g.player:{x:52,y:48}
    const d=Math.hypot(to.x-u.x,to.y-u.y)
    u.face={x:(to.x-u.x)/d,y:(to.y-u.y)/d}
  }
  g.notice((spots.length===1?'Solo target':spots.length+' targets')+' · Mid Lane')
  return true
}

export function refreshPractice(g){
  tickCombo(g)
  // Only remove cooldowns. Movement locks and active channels still run.
  for(const u of g.practice.unlimited)if(u.hp)refreshSkills(u)
}

export function practiceCommand(g,u,command){
  const mode=g.practice
  if(!mode||g.winner!==null||!g.heroes.includes(u))return false
  switch(command){
    case 'resetDamage':mode.combo=mode.previous=null;mode.recentHits.length=0;break
    case 'level':trainTo(g,u,u.level+1);break
    case 'max':trainTo(g,u,maxLevel);break
    case 'gold':u.gold+=10000;break
    case 'restore':
      if(!u.hp)g.respawn(u)
      u.hp=u.max
      refreshSkills(u)
      break
    case 'guard':
    case 'unlimited':{
      const set=mode[command]
      if(set.has(u))set.delete(u)
      else set.add(u)
      if(set===mode.unlimited&&set.has(u))refreshSkills(u)
      break
    }
    case 'ai':
      mode.enemyCast=null
      if(mode.ai)idleOpponent(g)
      else{
        delete mode.patrol
        mode.ai=true
      }
      break
    case 'waves':g.wave=Number.isFinite(g.wave)?Infinity:g.time;break
    default:return false
  }
  return true
}

export const targetVisionSeconds=30
export function practiceTeleport(g,x,y,u=g.player,scout=false){
  if(!g.practice||g.winner!==null||!g.heroes.includes(u)||!canTeleport(g,u))return false
  const dest=nearGround(x,y,3)
  if(!dest)return false
  g.practice.enemyCast=null
  if(u===g.player)delete g.practice.pitTrial
  endRecall(u)
  if(u===g.player)g.input.order=g.input.bufferedAttack=null
  else{
    // A fixed patch of sight lets the player practice long shots. Moving
    // the opponent again replaces only this scout, never a skill's vision.
    const mode=g.practice
    delete mode.patrol
    if(mode.zone)g.scouts=g.scouts.filter(z=>z!==mode.zone)
    mode.zone=null
    if(scout){
      mode.zone={...dest,team:g.player.team,range:8,until:g.time+targetVisionSeconds}
      g.scouts.push(mode.zone)
    }
  }
  u.moving=false
  teleportTo(g,u,dest)
  return true
}

// Cancel the old attempt before reusing an actor. In particular, the
// player keeps the same life on teleport so old missiles could follow.
function resetMonsters(g,members){
  g.fx=g.fx.filter(f=>f.kind!=='campSwipe'||!members.includes(f.owner))
  g.campHeals=g.campHeals.filter(s=>!members.includes(s.u))
  g.shots=g.shots.filter(s=>!members.includes(s.u)&&!members.includes(s.v))
  g.queue=g.queue.filter(job=>!members.includes(job.u))
  if(members.includes(g.input.lock?.target)||members.includes(g.input.autoTarget?.target))g.lockTarget(null)
  if(members.includes(g.input.order?.target))g.input.order=null
  if(members.includes(g.call?.objective))g.call=null
  for(const h of g.heroes)if(members.includes(h.camp))h.camp=null
  for(const member of members){
    const initial=g.practice.monsters.get(member),life=member.life+1
    for(const key of Object.keys(member))if(!Object.hasOwn(initial,key))member[key]=undefined
    Object.assign(member,initial,{life})
  }
}

function resetCamps(g,members){
  resetMonsters(g,members)
  for(const c of members){
    c.deadUntil=g.time
    if(c.wild)delete c.wild.observedClear
    awakenCamp(c,g.time)
  }
}

export function refreshCamps(g){
  if(!g.practice||g.winner!==null)return false
  resetCamps(g,g.camps)
  g.notice('All jungle camps refreshed')
  return true
}

export function practiceCamp(g,c){
  if(!g.practice||!g.camps.includes(c)||c.wild?.small)return false
  const {spawn,homeFace}=c
  if(!practiceTeleport(g,spawn.x+3.9*homeFace.x,spawn.y+3.9*homeFace.y))return false
  resetCamps(g,c.wild?.pack??[c])
  g.player.face={x:-homeFace.x,y:-homeFace.y}
  g.lockTarget(null)
  return true
}

export function drillLock(g,b){
  if(!g.practice||!g.bosses.includes(b))return 'Practice only'
  if(!canTeleport(g,g.player))return g.player.hp?'Finish your current action first':'Revive first'
  if(b.training)return ''
  if(b===g.storm)return b.hp?'':'Wait for Tempest Dragon to spawn'
  if((!b.hp&&!nextPit(g,b))||g.time+5>=phaseOf(b).until)return 'Wait for the next river phase'
  return ''
}

const validMove=(b,kind)=>kind==='slam'||kind==='counter'&&b.buff!=='storm'||kind===({overlord:'sweep',tyrant:'pulse',storm:'pulse'})[b.buff]

function enterPit(g,b,site,kind){
  // The dragon's centered slam reaches five units.
  const distance=b===g.storm&&kind==='slam'?3:5.5
  const side=site.x<50?-1:1
  if(!practiceTeleport(g,site.x+distance*side,site.y))return false
  g.player.face={x:-side,y:0}
  g.lockTarget(null)
  return true
}

function startEncounter(g,b,kind){
  b.deadUntil=g.time
  if(!kind){
    g.notice(bossName(b)+' · Attack to engage',b)
    return
  }
  b.face={x:b.spawn.x<50?-1:1,y:0}
  b.next=g.time+1
  // Let the normal combat system take over if the player attacks. A
  // passive player gets just one move, even after a failed dodge.
  const p=g.player,life=p.life
  const stage=b===g.storm?2:b.dark?1:0,pit=stage===2?b.pitIndex:Number(b.buff==='tyrant')
  const trial=g.practice.pitTrial={stage,pit,life,hits:0,blocked:0,loss:0}
  g.later(b,1,()=>{
    if(g.practice.pitTrial!==trial)return
    if(!b.hp||!p.hp||p.life!==life||dist(b,p)>b.range){
      delete g.practice.pitTrial
      return
    }
    if(kind==='counter'){
      beginCounter(g,b,p)
      trial.zone=b.retaliation
    }else{
      beginRiverAttack(g,b,p,kind)
      trial.zone=b.impact
    }
  })
  g.notice(bossName(b)+' · '+riverMoves[kind])
  // Hand over to the field countdown when the windup begins.
  if(g.settings.shotWarnings!==false)g.until=g.time+1
}

// The scoreboard only restarts its selected boss, keeping the schedule.
export function practiceBoss(g,b,kind){
  if(drillLock(g,b)||!kind||!validMove(b,kind)||!enterPit(g,b,b.spawn,kind))return false
  const {training,pitIndex}=b,dark=nextPit(g,b)?.dark??b.dark
  resetMonsters(g,[b])
  b.training=training
  if(b===g.storm)spawnStorm(g,b,pitIndex)
  else spawnRiverBoss(Object.assign(b,{dark}),g.time)
  startEncounter(g,b,kind)
  return true
}

export function practiceSpirit(g,s){
  if(!g.practice||!g.spirits.includes(s))return false
  const ally=s.team===g.player.team
  const target=ally?s.trigger:s.path.at(-1)
  // Stand clear of the wake trigger. For a dispel, put the player in
  // the same brush but outside the contact circle on either side lane.
  const dx=ally?(s.lane===0?3:-4):1.85,dy=ally?-2:0
  if(!practiceTeleport(g,target.x+dx,target.y+dy))return false
  g.lockTarget(null)
  const d=Math.hypot(dx,dy)
  g.player.face={x:-dx/d,y:-dy/d}
  trainSpirit(g,s)
  g.notice(ally?'Move onto the blue spirit':'Stay on the red spirit for 1.5s')
  return true
}

// Practice grants only the selected reward. Keep the hero in place and
// leave the river, team payout and Primal Bond untouched.
export function practiceReign(g,stage){
  if(!g.practice||stage!==0&&stage!==1||!canTeleport(g,g.player)||g.player.reign>g.time)return false
  grantReign(g.player,g.time,stage===1)
  return true
}

export function practiceAwakening(g){
  if(!g.practice||!canTeleport(g,g.player)||awakened(g.player,g.time))return false
  awaken(g.player,g.time)
  return true
}

// The summon drill leaves both pits and the ordinary wave schedule alone.
export function canPracticeVanguard(g){
  const p=g.player
  return !!g.practice&&canTeleport(g,p)&&!(p.summonUntil>g.time||g.paths[p.team]?.until>g.time)
}
export function practiceVanguard(g){
  if(!canPracticeVanguard(g))return false
  grantVanguard(g,g.player)
  return true
}

// Practice owns the river schedule only. Changing stage replaces both
// pits together. Retrying within a stage leaves the other fight intact.
export function practiceRiver(g,stage,pit,kind=null){
  const mode=g.practice
  if(!mode||![0,1,2].includes(stage)||![0,1].includes(pit))return false
  const storm=stage===2,b=storm?g.storm:mode.fixedBosses[pit]
  const site=riverSites[b.buff][storm?pit:stage]
  if((kind!==null&&!validMove(b,kind))||!enterPit(g,b,site,kind))return false
  const change=stage!==mode.river?.stage
  resetMonsters(g,change?[...mode.fixedBosses,g.storm]:[b])
  mode.river={stage,pit}
  g.bosses=storm?[g.storm]:mode.fixedBosses
  if(storm){
    for(const boss of mode.fixedBosses)boss.deadUntil=Infinity
    b.training=true
    spawnStorm(g,b,pit)
  }else{
    g.storm.deadUntil=Infinity
    for(const boss of g.bosses)if(change||boss===b){
      spawnRiverBoss(Object.assign(boss,{training:true,dark:stage===1,deadUntil:g.time}),g.time)
    }
  }
  startEncounter(g,b,kind)
  return true
}

export function restoreRiverClock(g){
  if(!g.practice?.river||g.winner!==null)return false
  delete g.practice.river
  delete g.practice.pitTrial
  g.bosses=g.practice.fixedBosses
  resetMonsters(g,[...g.bosses,g.storm])
  riverPhase(g)
  for(const boss of g.bosses)riverTick(g,boss,0)
  g.notice('River bosses follow the match clock')
  return true
}

export const comboGap=5

export const recentHitLimit=30
export function recordPracticeHit(g,attacker,target,hit,type,cause,critical,layers,result){
  if(attacker.team===target.team)return
  const mode=g.practice,t=g.time
  // Keep individual shield contacts even when they never start a DPS
  // combo. No unit references survive a swap or expose a hidden opponent.
  const dealt=attacker===g.player,other=dealt?target:attacker
  if((dealt||target===g.player)&&!g.concealed(other,g.player.team)){
    const log=mode.recentHits
    if(log.length===recentHitLimit)log.shift()
    log.push({at:t,dealt,from:attacker.hero.id,to:target.hero.id,cause,hp:hit,type,critical,layers,result})
  }
  if(hit<=0)return
  // The scoreboard keeps each side's damageTo across swaps. Also keep
  // the source picks, since the current opponent may not have dealt it.
  const incoming=(target.practiceFrom??={})[attacker.hero.id]??=[0,0,0]
  incoming[type]+=hit
  if(attacker!==g.player)return
  // Only outgoing damage enters combos. Stop the clock on the last hit.
  let c=mode.combo
  const id=target.hero.id,prior=c?.targets.get(id)
  if(!c||c.finished||t-c.end>=comboGap||prior&&prior.life!==target.life||c.sourceLife!==attacker.life){
    mode.previous=c
    c=mode.combo={start:t,hero:attacker.hero.name,heroId:attacker.hero.id,opponent:target.hero.name,
      actions:new Map(),targets:new Map(),sourceLife:attacker.life,total:0,hits:0,split:[0,0,0]}
  }
  let victim=c.targets.get(id)
  if(!victim){
    victim={life:target.life,total:0,hits:0,split:[0,0,0],crits:0}
    c.targets.set(id,victim)
  }
  victim.total+=hit
  victim.hits++
  victim.split[type]+=hit
  if(critical)victim.crits++
  c.end=t
  c.hits++
  c.total+=hit
  c.split[type]+=hit
  // Aggregate by action instead of retaining an unbounded hit log while
  // a player chains casts with cooldowns disabled.
  let action=c.actions.get(cause)
  if(!action){
    action={total:0,hits:0,crits:0,split:[0,0,0]}
    c.actions.set(cause,action)
  }
  action.total+=hit
  action.hits++
  if(critical)action.crits++
  action.split[type]+=hit
}

export const comboDps=c=>Math.round(c.total/Math.max(1,c.end-c.start))
