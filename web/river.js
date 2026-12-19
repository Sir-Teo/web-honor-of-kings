import {disable} from './rewards.js'
import {controlDuration} from './boots.js'
import {dist} from './kits.js'

export function setupRiver(g){
  g.paths=[null,null]
  g.vanguards=[0,0]
  g.tempestWaves=[false,false]
  g.bosses=['overlord','tyrant'].map((buff,i)=>{
    const spawn=i?{x:67,y:71}:{x:33,y:29}
    const b=g.add(2,'boss',spawn,16000,320,11)
    return Object.assign(b,{spawn,buff,boss:true,hp:0,deadUntil:240,interval:1.6,indomitable:Infinity})
  })
  g.pits=g.bosses.map(b=>b.spawn)
  g.storm=Object.assign(g.add(2,'boss',g.pits[0],50000,760,11),{
    buff:'storm',boss:true,hp:0,deadUntil:1200,interval:1.7,indomitable:Infinity
  })
}

// Invalidate pending slams and projectiles before processing the next tick.
export function riverPhase(g){
  if(g.time<1200||g.bosses[0]===g.storm)return
  const retired=g.bosses
  for(const b of retired){b.hp=0;b.life++;b.aggro=b.impact=b.monsterStrike=null}
  g.units=g.units.filter(u=>!retired.includes(u))
  g.shots=g.shots.filter(s=>!retired.includes(s.u))
  g.bosses=[g.storm]
}

function spawnStorm(g,b){
  b.spawn=g.sample(g.pits)
  const hp=50000+2000*Math.floor((g.time-1200)/60)
  Object.assign(b,b.spawn,{max:hp,hp,defeat:null,aggro:null,slam:0,next:0,spawnedAt:g.time,action:'Born',busy:g.time+3.7,
    burn:null,charge:false,attackAt:null,impact:null,monsterStrike:null,face:{x:0,y:b.spawn.x<50?1:-1}})
  g.cue(b,'storm-born')
  g.notice('Tempest Dragon · '+(b.spawn.x<50?'Upper':'Lower')+' river')
}

function blessing(g,u){
  const fraction=Math.min(.5,.2+.015*Math.floor((g.time-1200)/30))
  u.stormShield=Math.round(u.max*fraction)
  u.refreshStorm=0
}

export function stormTick(g,u){
  if(!u.stormUntil)return
  if(g.time>=u.stormUntil){
    u.stormShield=u.stormUntil=0
    return
  }
  if(u.refreshStorm&&g.time>=u.refreshStorm)blessing(g,u)
  if(g.time<u.stormBolt)return
  u.stormBolt=g.time+.25
  const enemies=g.enemies(u,8).filter(e=>(e.hero||e.kind==='minion'||e.buff)&&!g.concealed(e,u.team))
  if(!enemies.length)return
  u.stormBolt=g.time+3
  g.cue(u,'reign')
  for(const e of enemies){
    g.effect('bolt',u,e,'#99eaff',.32,.55)
    if(!(e.indomitable>g.time||e.invulnerable>g.time))e.slow=Math.max(e.slow,g.time+1)
    g.hurt(u,e,e.max*(e.hero?.05:.2),false,true,true,'Storm Awakening')
  }
}

function claimStorm(g,u,b){
  b.deadUntil=g.time+180
  g.vanguards[u.team]=3
  g.tempestWaves[u.team]=true
  for(const h of g.heroes)if(h.team===u.team){
    h.gold+=170
    h.stormUntil=g.time+90
    h.stormBolt=g.time
    blessing(g,h)
  }
}

export function bossName(b){
  if(b.buff==='storm')return 'Tempest Dragon'
  return b.buff==='tyrant'?(b.dark?'Dark Tyrant':'Tyrant'):(b.dark?'Shadow Overlord':'Overlord')
}

// Fixed pits upgrade at ten minutes, even when the previous boss's
// respawn was later. The Tempest Dragon chooses its pit only at spawn.
export const rallyWindow=15
export function nextPit(g,b){
  if(b.hp||b===g.storm)return null
  if(b.sideObjective){
    const at=b.deadUntil
    if(at<=g.time||at===Infinity||b===g.sprite&&at>=600)return null
    return {at,seconds:Math.ceil(at-g.time),name:b.wild.name,life:b.life}
  }
  const upgrade=!b.dark&&b.deadUntil>=600
  const at=upgrade?600:b.deadUntil
  if(at>=1200||at<=g.time)return null
  const dark=b.dark||upgrade
  return {at,dark,seconds:Math.ceil(at-g.time),name:bossName({buff:b.buff,dark}),
    icon:b.buff+(dark?'-dark':''),life:b.life+(upgrade?1:0)}
}

export function riverTick(g,b,dt){
  const t=g.time
  const storm=b===g.storm
  if(storm&&!b.hp){
    if(t>=b.deadUntil)spawnStorm(g,b)
    return
  }
  if(!storm&&t>=600&&!b.dark){
    b.life++;b.hp=0;b.dark=true;b.deadUntil=600
  }
  if(!b.hp){
    if(t<b.deadUntil)return
    b.max=b.dark?32000:16000
    b.atk=b.dark?520:320
    Object.assign(b,b.spawn,{hp:b.max,defeat:null,aggro:null,slam:0,busy:0,next:0,action:'Idle',burn:null,attackAt:null,impact:null,monsterStrike:null})
    const call=g.call
    if(call?.objective===b&&call.spawnAt===b.deadUntil&&call.life===b.life&&call.until>t){
      call.type='attack'
      call.label='Attack '+bossName(b)
      call.at=t
      delete call.spawnAt
    }
    if(b===g.bosses[0])g.notice(b.dark?'Shadow Overlord and Dark Tyrant have arrived':'Overlord and Tyrant have arrived')
  }
  // Resolve committed attacks before retargeting or resetting the pit.
  if(b.monsterStrike&&t>=b.monsterStrike.at){
    const {v,life,damage}=b.monsterStrike
    b.monsterStrike=null
    if(v.hp&&v.life===life&&dist(b,v)<=b.range)g.monsterHit(b,v,damage)
  }
  const zone=b.impact
  if(zone&&!zone.hit&&t>=zone.at){
    zone.hit=true
    for(const v of g.heroes)if(v.hp&&dist(v,zone)<=zone.radius){
      g.monsterHit(b,v,1.8*b.atk,true)
      if(v.hp&&!(v.indomitable>t||v.invulnerable>t))disable(g,b,v,t+(storm?1:.8)*controlDuration(v,t))
    }
  }
  if(!b.aggro?.hp||dist(b,b.aggro)>b.range){
    b.aggro=g.heroes.find(u=>u.hp&&dist(u,b)<=b.range&&u.camp===b)
    if(!b.aggro){
      b.hp=Math.min(b.max,b.hp+dt*b.max*.1)
      b.slam=0
      return
    }
  }
  const enemy=b.aggro
  if(!b.slam)b.slam=t+11
  if(t>=b.slam){
    b.slam=t+12
    b.charge=storm&&!b.charge
    g.cue(b,b.buff+(b.charge?'-charge':'-slam'))
    b.spellAt=t
    b.action=b.charge?'Spell2':'Spell1';b.busy=t+(storm?2:1.6)
    b.monsterStrike=null
    const dx=enemy.x-b.x,dy=enemy.y-b.y,d=Math.hypot(dx,dy)
    if(d)b.face={x:dx/d,y:dy/d}
    b.impact={x:enemy.x,y:enemy.y,radius:storm?6:5,at:t+1,hit:false}
  }else g.attack(b,enemy)
}

export function claimBoss(g,u,b){
  b.aggro=b.impact=b.monsterStrike=null;b.deadUntil=g.time+(b.dark?210:240)
  if(b===g.storm)return claimStorm(g,u,b)
  const tyrant=b.buff==='tyrant'
  for(const h of g.heroes)if(h.team===u.team){
    if(b.dark)h.primalUntil=g.time+90
    h.gold+=b.dark?120:70;h.xp+=b.dark?200:110
    if(tyrant){h.reign=g.time+90;h.boltReady=0;h.darkReign=b.dark}
  }
  if(!tyrant){
    g.vanguards[u.team]=2
    if(b.dark&&u.hero){u.summonAt=g.time;u.summonUntil=g.time+60}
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
    if(v.hp)g.hurt(u,v,(20+10*u.level)*(v.hero?1:3)*(u.darkReign?1.5:1),true,false,false,'Lightning')
    source=v
    v=g.enemies(u,5,source).filter(e=>!struck.has(e)&&(e.hero||e.kind==='minion'||e.buff))
      .sort((a,b)=>dist(source,a)-dist(source,b))[0]
  }
}
