import {vanguardWaves,tempestWaves} from './lane-data.js'
import {grantReign} from './reign.js'
import {awaken} from './awakening.js'
export {stormTick} from './awakening.js'
import {grantVanguard} from './shadow.js'
import {fighting,pursuitMargin,targetMargin} from './jungle.js'
import {basicReady} from './attack-speed.js'
import {advanceTime,secondsLeft,tickRate} from './match-clock.js'
import {awardXP} from './experience.js'
export {lightning} from './reign.js'
import {bondDuration} from './river-rewards.js'
import {riverActions} from './assets/river-actions.js'
import {targetable} from './targeting.js'
import {beginRiverAttack,advanceRiverAttack,canStartRiverMove} from './river-attacks.js'
import {dist} from './kits.js'
import {resolveSwipe,riverSwipe,riverCadence,riverBasicPower} from './monster-motion.js'
import {riverSites,sideSites} from './assets/terrain/camps.js'
import {bossStage,bossRewards} from './river-income.js'
import {showFarmGold} from './farming.js'
import {statsAt} from './unit-growth.js'
import {firstSpawn,shadowSpawn,stormSpawn,opening,tempest,phaseOf,fixedArrival} from './river-clock.js'

const location=({x,y})=>({x,y})

// Each life keeps its spawn stats even when the reward changes.
export function bossStats(buff,dark,time){
  const {row,at}=bossStage(buff,dark,time)
  const {hp,attack,armor,resist,range}=statsAt(row,at)
  return {max:hp,atk:attack,basicReach:range,speed:row.speed/1000,baseDefense:{armor,resist}}
}

export function setupRiver(g){
  function boss(buff,spawn,deadUntil){
    const stats=bossStats(buff,false,deadUntil)
    const b=g.add(2,'boss',spawn,stats.max,stats.atk,11)
    return Object.assign(b,stats,{buff,boss:true,hp:0,deadUntil,slamReady:0,specialReady:0,interval:riverCadence(buff),indomitable:Infinity})
  }
  g.paths=[null,null]
  g.vanguards=[0,0]
  g.tempestWaves=[false,false]
  g.bosses=['overlord','tyrant'].map(buff=>{
    const [site]=riverSites[buff],spawn=location(site)
    return Object.assign(boss(buff,spawn,firstSpawn),{spawn,homeFace:site.face})
  })
  g.pits=riverSites.storm.map(location)
  g.storm=boss('storm',g.pits[0],stormSpawn)
}

// A scheduled departure is not a defeat. Only a living boss plays Leave.
// Preserve witnessed deaths while cancelling unfinished attacks and locks.
function retire(g,b,at){
  if(b.retiredAt===at)return
  b.retiredAt=at
  if(b.hp){
    b.departedAt=at
    if(g.time<at+1&&!g.bosses.some(other=>other!==b&&other.departedAt===at))
      g.notice(at===opening.until?'Dark bosses at 10:00':'Tempest Dragon at 20:00')
    b.life++
    b.hp=0
    b.defeat=null
  }
  b.deadUntil=at===opening.until?shadowSpawn:stormSpawn
  b.aggro=b.search=b.threat=b.impact=b.retaliation=b.monsterStrike=b.burn=b.attackAt=null
  b.playerHit=b.busy=0
  g.shots=g.shots.filter(s=>s.u!==b&&s.v!==b)
}

function choosePit(g,b,pit){
  b.pitIndex=pit??g.pits.indexOf(g.sample(g.pits))
  b.spawn=g.pits[b.pitIndex]
  const site=riverSites.storm[b.pitIndex]
  b.homeFace=site.face
  b.pitSector=site.pursuit
}

export function riverPhase(g){
  if(g.practice?.river)return
  const t=g.time+1e-8,dragon=g.storm
  if(t<opening.until)return
  if(!dragon.hp&&dragon.pitIndex==null&&t>=dragon.deadUntil-tempest.entrance&&t<dragon.deadUntil)
    choosePit(g,dragon)
  if(g.bosses[0]===dragon)return
  for(const b of g.bosses){
    const {until}=phaseOf(b)
    if(t>=until)retire(g,b,until)
  }
  if(t<stormSpawn)return
  // Practice can return to the original pits after the dragon arrives.
  if(!g.practice)g.units=g.units.filter(u=>!g.bosses.includes(u))
  g.bosses=[g.storm]
}

export function spawnStorm(g,b,pit){
  if(b.pitIndex==null||pit!=null)choosePit(g,b,pit)
  b.seenCooldowns=null
  const stats=bossStats(b.buff,false,g.time)
  Object.assign(b,b.spawn,stats,{moving:false,returning:false,route:null,alertAt:null,hp:stats.max,defeat:null,aggro:null,search:null,threat:null,targetAttacks:0,slam:0,slamReady:0,specialReady:0,next:0,spawnedAt:g.time,action:'Idle',busy:0,
    burn:null,special:0,attackAt:null,impact:null,monsterStrike:null,face:{...b.homeFace},indomitable:Infinity})
  g.cue(b,'storm-born')
  g.notice('Tempest Dragon · '+(b.spawn.x<50?'Upper':'Lower')+' river')
}

function claimStorm(g,u,b){
  if(!b.training)b.pitIndex=null
  b.deadUntil=g.time+tempest.respawn
  g.vanguards[u.team]=tempestWaves
  g.tempestWaves[u.team]=true
  for(const h of g.heroes)if(h.team===u.team)awaken(h,g.time)
}

export function bossName(b){
  if(b.buff==='storm')return 'Tempest Dragon'
  return b.buff==='tyrant'?(b.dark?'Dark Tyrant':'Tyrant'):(b.dark?'Shadow Overlord':'Overlord')
}

// The random pit is never a rally target before the dragon is active.
export const rallyWindow=15
export function nextPit(g,b){
  if(b.hp||b===g.storm)return null
  if(b.sideObjective){
    const at=b.deadUntil
    if(at<=g.time||at===Infinity||b===g.sprite&&at>=sideSites.sprite.until)return null
    return {at,seconds:secondsLeft(at,g.time),name:b.wild.name,life:b.life}
  }
  const upgrade=!b.training&&!b.dark&&b.deadUntil>=opening.until
  const at=fixedArrival(b)
  if(at==null||at<=g.time)return null
  const dark=b.dark||upgrade
  return {at,dark,seconds:secondsLeft(at,g.time),name:bossName({buff:b.buff,dark}),
    icon:b.buff+(dark?'-dark':''),life:b.life+(upgrade?1:0)}
}

export function spawnRiverBoss(b,time){
  const site=riverSites[b.buff][b.dark?1:0]
  b.spawn=location(site)
  b.homeFace=site.face
  b.pitSector=site.pursuit
  b.seenCooldowns=null
  const stats=bossStats(b.buff,b.dark,time)
  Object.assign(b,b.spawn,stats,{moving:false,returning:false,route:null,alertAt:null,face:{...b.homeFace},hp:stats.max,defeat:null,retaliation:null,counterReady:0,departedAt:null,retiredAt:null,aggro:null,search:null,threat:null,targetAttacks:0,slam:0,slamReady:0,specialReady:0,special:0,busy:0,next:0,action:'Idle',burn:null,attackAt:null,impact:null,monsterStrike:null,indomitable:Infinity})
}

// Resolve arrivals before heroes pick targets. Keep combat in riverTick
// so a boss still takes just one turn, after the players have acted.
export function riverSpawns(g){
  for(const b of g.bosses)prepareBoss(g,b)
}

function prepareBoss(g,b){
  const t=g.time
  if(b===g.storm){
    if(!b.hp&&t+1e-8>=b.deadUntil)spawnStorm(g,b)
    return
  }
  if(!b.training&&t+1e-8>=shadowSpawn&&!b.dark){
    b.life++;b.hp=0;b.dark=true;b.deadUntil=shadowSpawn
  }
  if(!b.training&&t+1e-8>=phaseOf(b).until){
    retire(g,b,phaseOf(b).until)
    return
  }
  if(!b.hp){
    if(t+1e-8<b.deadUntil)return
    spawnRiverBoss(b,t)
    const call=g.call
    if(call?.objective===b&&call.spawnAt===b.deadUntil&&call.life===b.life&&call.until>t){
      call.type='attack'
      call.label='Attack '+bossName(b)
      call.at=t
      delete call.spawnAt
    }
    if(b.deadUntil!==firstSpawn&&b.deadUntil!==shadowSpawn)g.notice(bossName(b)+' has returned')
    else if(b===g.bosses[0])g.notice(b.dark?'Shadow Overlord and Dark Tyrant have arrived':'Overlord and Tyrant have arrived')
  }
}

// Only resolve an unclaimed portal or a boss without a valid target.
// Hero ID breaks exact distance ties without favoring the first team listed.
export function nearestContender(g,site,range,eligible){
  let best=null
  for(const u of g.heroes){
    if(!u.hp)continue
    const d=dist(u,site)
    if(d>range||d===range&&best&&best.hero.id<=u.hero.id)continue
    if(eligible&&!eligible(u))continue
    best=u;range=d
  }
  return best
}

function returnToPit(g,b,dt){
  b.hp=Math.min(b.max,b.hp+dt*b.max*.1)
  const leaving=b.search||b.returning||b.slam||b.action!=='Idle'
  b.slam=b.special=0
  b.alertAt=b.threat=b.search=null
  if(b.busy>g.time)return
  // Node 246 checks the home radius before starting a return. Once
  // walking, finish the route even after entering the home radius.
  if(b.pitSector&&(b.returning||dist(b,b.spawn)>=riverActions.behavior.homeRadius/1000-1e-8)){
    b.returning=true
    b.action='Idle'
    g.walkTo(b,b.spawn,dt)
    if(dist(b,b.spawn)>1e-6)return
  }
  b.returning=false
  b.moving=false
  b.route=null
  if(leaving&&b.homeFace){
    b.face=b.homeFace
    b.action='Idle'
  }
}

// The spawner limits the monster's feet. Its target may stand outside
// the sector while still within reach of a claw across the bank.
function pursueInPit(g,b,enemy,dt){
  if(!b.pitSector||!dt)return
  const {x,y}=b
  b.action='Idle'
  g.walkTo(b,enemy,dt,false,b.basicReach)
  if(pursuitMargin(b.pitSector,b)>=0&&dist(b,{x,y})>1e-8)return
  // Reject the step beyond the edge and return along walkable ground.
  b.x=x;b.y=y
  b.moving=false
  b.returning=true
  b.route=b.aggro=b.threat=null
  b.targetAttacks=0
  b.slam=b.special=0
}

// BTMonsterBossPassive chooses between a shuffled spell selector and
// the basic fallback. Only draw when there is a real choice. Polling
// during pursuit or recovery must not reroll the next committed action.
function selectSpell(g,b,distance){
  const t=g.time,special=b.buff==='overlord'?'sweep':'pulse'
  const slam=canStartRiverMove(b,'slam',t,distance)
  const other=canStartRiverMove(b,special,t,distance)
  if(!slam&&!other)return
  if(distance<=b.basicReach+1e-8&&basicReady(b,t)){
    const {spellWeight,basicWeight}=riverActions.behavior
    if(g.riverRoll(spellWeight+basicWeight)>=spellWeight)return
  }
  if(!other)return 'slam'
  if(!slam)return special
  // Overlord's first slot is Sweep. Tyrant and Tempest use Slam.
  const first=g.riverRoll(2)===0
  return first===(b.buff==='overlord')?special:'slam'
}

export function riverTick(g,b,dt){
  const t=g.time,storm=b===g.storm
  if(g.practice&&!storm&&!g.bosses.includes(b))return
  // Practice and direct callers can advance one boss without a match tick.
  prepareBoss(g,b)
  b.moving=false
  if(!b.hp||storm&&b.spawnedAt===t)return
  // Resolve committed attacks before retargeting or resetting the pit.
  if(b.monsterStrike&&t>=b.monsterStrike.at){
    const {v,life,damage,pure}=b.monsterStrike
    b.monsterStrike=null
    const power=riverBasicPower(b,damage)
    if(riverSwipe(b))resolveSwipe(g,b,power,pure)
    else if(v.hp&&v.life===life&&dist(b,v)<=b.range)g.monsterHit(b,v,power,undefined,pure)
  }
  advanceRiverAttack(g,b)
  const locked=b.busy>t+1e-8
  if(b.impact&&locked&&b.action?.startsWith('Spell'))return
  const recovering=b.monsterStrike||locked&&b.action?.startsWith('Atk')
  if(b.returning)return returnToPit(g,b,dt)
  const current=b.aggro
  // A bot's route is not an attack. Only drawAggro starts a fight in
  // these single-monster pits. Search for replacements while engaged.
  const search=b.search
  if(!current&&!search)return returnToPit(g,b,dt)
  const valid=current&&targetable(current,t)&&!current.retired&&targetMargin(b,current)>=0
  if(!valid||!recovering&&b.targetAttacks>=riverActions.behavior.retarget){
    b.targetAttacks=0
    b.aggro=nearestContender(g,b,b.range+dist(b,b.spawn),u=>
      (u===current||u===search?.target&&u.life===search.life||u.camp===b||fighting(b,u,t))&&
      !u.retired&&targetable(u,t)&&targetMargin(b,u)>=0)
    if(!b.aggro){
      // Keep the encounter through the first empty scan. A second
      // poll at the same simulation time cannot exhaust this retry.
      b.search??={target:current,life:current.life,retryAt:advanceTime(t,riverActions.behavior.retryScans/tickRate)}
      if(recovering||t+1e-8<b.search.retryAt)return
      return returnToPit(g,b,dt)
    }
  }
  b.search=null
  const enemy=b.aggro
  if(!b.slam){
    // Opening delays are estimates. A full reset restarts the opener
    // without shortening the cooldown of a move that was already cast.
    b.slam=advanceTime(t,11)
    b.special=advanceTime(t,5)
  }
  // Aggro may change while the committed swing finishes its recovery.
  if(recovering)return
  const distance=dist(b,enemy),spell=selectSpell(g,b,distance)
  if(spell)beginRiverAttack(g,b,enemy,spell)
  else if(distance>b.basicReach+1e-8)return pursueInPit(g,b,enemy,dt)
  else{
    g.attack(b,enemy)
    if(!b.monsterStrike)return
  }
  b.targetAttacks++
}

export function claimBoss(g,u,b,steal=0){
  const {team,last}=bossRewards(b.buff,b.dark,g.time)
  for(const h of g.heroes)if(h.team===u.team){
    const {gold,xp}=h===u?last:team
    h.gold+=gold
    awardXP(g,h,xp)
    if(h===g.player){
      if(h===u&&steal)g.effect('gold',h,h,'#ffdf79',1.7,1,'+'+(gold+steal)+'g').curve='kill'
      else showFarmGold(g,u,b,gold)
    }
  }
  b.aggro=b.search=b.threat=b.impact=b.retaliation=b.monsterStrike=null;b.deadUntil=g.time+phaseOf(b).respawn
  if(b===g.storm)return claimStorm(g,u,b)
  const tyrant=b.buff==='tyrant'
  for(const h of g.heroes)if(h.team===u.team){
    h.primalUntil=advanceTime(g.time,bondDuration)
    h.primalEarly=!b.dark
    h.primalSource=b.buff
    if(tyrant)grantReign(h,g.time,b.dark)
  }
  if(!tyrant){
    g.tempestWaves[u.team]=false
    g.vanguards[u.team]=vanguardWaves
    if(b.dark&&u.hero)grantVanguard(g,u)
  }
}
