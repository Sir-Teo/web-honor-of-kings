import {awaken} from './awakening.js'
export {stormTick} from './awakening.js'
import {grantVanguard} from './shadow.js'
import {fighting} from './jungle.js'
import {secondsLeft} from './match-clock.js'
import {awardXP} from './experience.js'
import {bossGold,reignDamage} from './river-rewards.js'
import {beginRiverAttack,advanceRiverAttack} from './river-attacks.js'
import {dist} from './kits.js'
import {riverSites} from './assets/terrain/camps.js'
import {firstSpawn,shadowSpawn,stormSpawn,opening,tempest,phaseOf,fixedArrival} from './river-clock.js'

const location=({x,y})=>({x,y})

export function setupRiver(g){
  g.paths=[null,null]
  g.vanguards=[0,0]
  g.tempestWaves=[false,false]
  g.bosses=['overlord','tyrant'].map(buff=>{
    const [site]=riverSites[buff],spawn=location(site)
    const b=g.add(2,'boss',spawn,16000,320,11)
    return Object.assign(b,{spawn,homeFace:site.face,buff,boss:true,hp:0,deadUntil:firstSpawn,interval:2,indomitable:Infinity})
  })
  g.pits=riverSites.storm.map(location)
  g.storm=Object.assign(g.add(2,'boss',g.pits[0],50000,760,11),{
    buff:'storm',boss:true,hp:0,deadUntil:stormSpawn,interval:1.7,indomitable:Infinity
  })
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
  b.aggro=b.impact=b.monsterStrike=b.burn=b.attackAt=null
  b.playerHit=b.busy=0
  g.shots=g.shots.filter(s=>s.u!==b&&s.v!==b)
}

function choosePit(g,b,pit){
  b.pitIndex=pit??g.pits.indexOf(g.sample(g.pits))
  b.spawn=g.pits[b.pitIndex]
  b.homeFace=riverSites.storm[b.pitIndex].face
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

export function bossHealth(buff,dark,time){
  if(buff!=='storm')return dark?32000:16000
  return 50000+2000*Math.floor(Math.max(0,time+1e-8-stormSpawn)/60)
}

export function spawnStorm(g,b,pit){
  if(b.pitIndex==null)choosePit(g,b,pit)
  const hp=bossHealth(b.buff,false,g.time)
  Object.assign(b,b.spawn,{max:hp,hp,defeat:null,aggro:null,slam:0,next:0,spawnedAt:g.time,action:'Idle',busy:0,
    burn:null,charge:false,attackAt:null,impact:null,monsterStrike:null,face:{...b.homeFace},indomitable:Infinity})
  g.cue(b,'storm-born')
  g.notice('Tempest Dragon · '+(b.spawn.x<50?'Upper':'Lower')+' river')
}

function claimStorm(g,u,b){
  if(!b.training)b.pitIndex=null
  b.deadUntil=g.time+tempest.respawn
  g.vanguards[u.team]=3
  g.tempestWaves[u.team]=true
  for(const h of g.heroes)if(h.team===u.team){
    h.gold+=bossGold(b.buff)
    awaken(h,g.time)
  }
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
    if(at<=g.time||at===Infinity||b===g.sprite&&at>=600)return null
    return {at,seconds:secondsLeft(at,g.time),name:b.wild.name,life:b.life}
  }
  const upgrade=!b.training&&!b.dark&&b.deadUntil>=opening.until
  const at=fixedArrival(b)
  if(at==null||at<=g.time)return null
  const dark=b.dark||upgrade
  return {at,dark,seconds:secondsLeft(at,g.time),name:bossName({buff:b.buff,dark}),
    icon:b.buff+(dark?'-dark':''),life:b.life+(upgrade?1:0)}
}

export function spawnRiverBoss(b){
  const site=riverSites[b.buff][b.dark?1:0]
  b.spawn=location(site)
  b.homeFace=site.face
  b.max=bossHealth(b.buff,b.dark)
  b.atk=b.dark?520:320
  Object.assign(b,b.spawn,{face:{...b.homeFace},hp:b.max,defeat:null,departedAt:null,retiredAt:null,aggro:null,slam:0,special:0,busy:0,next:0,action:'Idle',burn:null,attackAt:null,impact:null,monsterStrike:null,indomitable:Infinity})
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
    spawnRiverBoss(b)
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

export function riverTick(g,b,dt){
  const t=g.time,storm=b===g.storm
  if(g.practice&&!storm&&!g.bosses.includes(b))return
  // Practice and direct callers can advance one boss without a match tick.
  prepareBoss(g,b)
  if(!b.hp||storm&&b.spawnedAt===t)return
  // Resolve committed attacks before retargeting or resetting the pit.
  if(b.monsterStrike&&t>=b.monsterStrike.at){
    const {v,life,damage}=b.monsterStrike
    b.monsterStrike=null
    if(v.hp&&v.life===life&&dist(b,v)<=b.range){
      const scale=b.buff==='overlord'?1.2:b.dark?.8:1
      g.monsterHit(b,v,damage*scale)
    }
  }
  advanceRiverAttack(g,b)
  if(b.impact&&b.busy>t&&b.action?.startsWith('Spell'))return
  if(!b.aggro?.hp||dist(b,b.aggro)>b.range){
    b.aggro=nearestContender(g,b,b.range,u=>u.camp===b||fighting(b,u,t))
    if(!b.aggro){
      b.hp=Math.min(b.max,b.hp+dt*b.max*.1)
      b.slam=b.special=0
      return
    }
  }
  const enemy=b.aggro
  if(!b.slam){
    b.slam=t+11
    if(!storm)b.special=t+5
  }
  if(t>=b.slam&&(storm||b.hp>b.max/3)){
    b.slam=t+12
    beginRiverAttack(g,b,enemy,'slam')
  }else if(!storm&&b.special&&t>=b.special&&!b.monsterStrike){
    b.special=t+12
    beginRiverAttack(g,b,enemy,b.buff==='overlord'?'sweep':'pulse')
  }else g.attack(b,enemy)
}

export function claimBoss(g,u,b){
  b.aggro=b.impact=b.monsterStrike=null;b.deadUntil=g.time+phaseOf(b).respawn
  if(b===g.storm)return claimStorm(g,u,b)
  const tyrant=b.buff==='tyrant'
  for(const h of g.heroes)if(h.team===u.team){
    h.primalUntil=g.time+90
    h.primalEarly=!b.dark
    h.primalSource=b.buff
    h.gold+=bossGold(b.buff,b.dark)
    awardXP(g,h,b.dark?200:110)
    if(tyrant){h.reign=g.time+90;h.boltReady=0;h.darkReign=b.dark}
  }
  if(!tyrant){
    g.tempestWaves[u.team]=false
    g.vanguards[u.team]=2
    if(b.dark&&u.hero)grantVanguard(g,u)
  }
}
export function lightning(g,u,v){
  if(!(u.reign>g.time)||u.boltReady>g.time||v.kind==='tower'||v.kind==='base')return
  u.boltReady=g.time+3
  g.cue(u,'reign')
  const struck=new Set()
  let source=u
  for(let i=0;i<3&&v;i++){
    struck.add(v)
    g.effect('bolt',source,v,'#e0b4ff',.32,.45)
    if(v.hp)g.hurt(u,v,reignDamage(u,v.hero),true,false,true,'Lightning')
    source=v
    v=g.enemies(u,4,source).filter(e=>!struck.has(e)&&(e.hero||e.kind==='minion'||e.buff))
      .sort((a,b)=>dist(source,a)-dist(source,b))[0]
  }
}
