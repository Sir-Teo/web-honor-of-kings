import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashLanding} from '../web/common.js'
import {fortifyStructure} from '../web/attack-speed.js'
import {defenseFlight,nextShotPower} from '../web/structures.js'
import {incomingHits} from '../web/team-aid.js'
import {leavingDefenseRange,towerDanger} from '../web/tower-danger.js'
import {rideNimbus} from '../web/wukong.js'
import {advanceTime} from '../web/match-clock.js'
import {dist} from '../web/kits.js'
import {clearLine,open} from '../web/nav.js'
import {battlefieldActions} from '../web/assets/battlefield-actions.js'
import {fountains} from '../web/assets/terrain/fountain.js'

const dt=1/30
function setup(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{auto:false},null,heroes,null,'Standard',null,heroes[1])
  const u=g.player,d=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
  g.bot=()=>{}
  Object.assign(u,{x:d.x-6,y:d.y+6})
  const step=n=>{while(n-->0)g.tick(dt)}
  const cover=(hp=470,gap=6)=>g.add(0,'minion',{x:d.x-gap,y:d.y},hp,20,10)
  return {g,d,u,step,cover,warn:landing=>towerDanger(g,landing)}
}

test('the shot clock counts down to commitment, separate from the bolt already following the player',()=>{
  const {g,d,u,warn,step}=setup()
  assert.equal(warn().at,dt)
  step(1)
  const {at,exit}=warn()
  assert.equal(at,31/30)
  assert.equal(d.focus,u)
  assert.equal(defenseFlight(g.shots,u)?.label,'Tower shot incoming')
  assert.ok(exit&&exit.x<0&&exit.y>0)
  g.input.move=exit
  step(5)
  assert.equal(warn(),undefined)
  assert.equal(d.focus,null)
  assert.equal(d.chain,0)
  assert.equal(defenseFlight(g.shots,u)?.label,'Tower shot incoming')
  step(29)
  assert.equal(defenseFlight(g.shots,u)?.label,'Tower shot incoming')
  step(2)
  assert.ok(u.hp<u.max)
  assert.equal(d.attackAt,dt)
})

test('fractional cooldowns and Fortify use the same firing tick and chain as combat',()=>{
  for(const duration of [.37,.8,0]){
    const {g,d,u,step,warn}=setup()
    g.time=7674/30
    step(1)
    if(duration)fortifyStructure(d,g.time,duration)
    const ticks=duration===0?30:duration===.37?19:15
    const at=(7675+ticks)/30
    assert.equal(warn().at,at)
    step(ticks-1)
    assert.equal(warn().at,at)
    assert.equal(d.chain,1)
    step(1)
    assert.equal(d.attackAt,at)
    assert.equal(d.chain,2)
    assert.equal(g.shots.at(-1).v,u)
    assert.equal(g.shots.at(-1).damage,d.atk*1.6)
  }
})

test('the warning and final step agree even if a hero joins after the tower',()=>{
  for(const late of [true,false]){
    const {g,d,u,step,warn}=setup()
    if(late)g.units.push(...g.units.splice(g.units.indexOf(u),1))
    const gap=(d.range-.04)/Math.SQRT2
    Object.assign(u,{x:d.x-gap,y:d.y+gap})
    assert.ok(warn().exit)
    g.input.move={x:-Math.SQRT1_2,y:Math.SQRT1_2}
    step(1)
    assert.ok(!d.focus&&!g.shots.some(s=>s.u===d))
    assert.ok(dist(u,d)>d.range)
  }
})

test('the warning checks a pursuing minion at the firing tick without moving it',()=>{
  for(const ticks of [1,6])for(const leaving of [false,true]){
    const {g,d,u,step,warn}=setup()
    const gap=(d.range+(leaving?-1:1)*(ticks-.5)*3.5*dt)*Math.SQRT1_2
    const m=g.add(0,'minion',{x:d.x-gap,y:d.y+gap},1500,50,2.2)
    Object.assign(m,{lane:1,step:5,squad:{},skin:'warrior0'})
    g.bot=(v,dt)=>{if(v===m)Match.prototype.bot.call(g,v,dt)}
    d.next=ticks*dt
    const attacker=g.heroes.find(v=>v.team===d.team)
    const offset=leaving?-3:3
    Object.assign(attacker,{x:m.x+offset,y:m.y-offset})
    m.retaliation={attacker,life:attacker.life,until:2}
    if(leaving)d.focus=m
    const before={...m}
    const threat=warn()
    assert.deepEqual({...m},before)
    assert.equal(!!threat,leaving)
    if(leaving){
      assert.equal(threat.at,ticks*dt)
      assert.ok(threat.cover)
    }
    step(ticks)
    assert.equal(dist(d,m)>d.range,leaving)
    assert.ok(d.focus===(leaving?u:m))
    assert.ok(g.shots.some(s=>s.u===d&&s.v===d.focus))
  }
})

test('a hidden defender cannot change the forecast of incoming cover',()=>{
  const {g,d,warn}=setup()
  const gap=(d.range+.04)*Math.SQRT1_2
  const m=g.add(0,'minion',{x:d.x-gap,y:d.y+gap},1500,50,2.2)
  Object.assign(m,{lane:1,step:5,squad:{},skin:'warrior0'})
  const hidden=g.heroes.find(v=>v.team===d.team)
  const target=g.add(d.team,'minion',{x:m.x+3,y:m.y-3},1000,50,2.2)
  Object.assign(target,{lane:1,step:4,stun:2})
  assert.equal(warn(),undefined)
  Object.assign(hidden,{x:m.x-.5,y:m.y+.5,hiddenUntil:2})
  m.retaliation={attacker:hidden,life:hidden.life,until:2}
  assert.ok(g.concealed(hidden,m.team))
  assert.equal(warn(),undefined)
  hidden.hiddenUntil=0
  assert.ok(!g.concealed(hidden,m.team))
  assert.equal(warn().at,dt)
})

test('instant Disrupt removes the next lock but keeps the incoming bolt on the same tick',()=>{
  const {g,d,u,step,warn}=setup()
  u.common='disrupt'
  step(1)
  assert.ok(d.focus===u&&warn().locked)
  const t=g.time
  const bolt=defenseFlight(g.shots,u,t)
  assert.ok(bolt?.at<d.next)
  assert.ok(g.useCommon(u))
  assert.equal(g.time,t)
  assert.equal(d.stun,advanceTime(t,2))
  assert.equal(warn(),undefined)
  assert.deepEqual(defenseFlight(g.shots,u,t),bolt)
  step(30)
  assert.ok(u.hp<u.max)
  assert.equal(warn().at,d.stun)
})

test('Disrupt, unfinished recovery, control and recall are checked against the firing tick',()=>{
  const {g,d,u,step,warn}=setup()
  d.stun=2
  assert.equal(warn(),undefined)
  step(30)
  assert.equal(warn().at,2)
  assert.ok(warn().exit)
  u.stun=1.99
  assert.equal(warn().exit,undefined)
  u.recall=2
  assert.equal(warn().at,2) // The current stun will break Recall.
  u.stun=0
  assert.equal(warn(),undefined)
  u.recall=0
  d.busy=2.01
  step(1)
  assert.equal(warn().at,61/30)
  step(29)
  assert.equal(d.focus,u)
  assert.equal(d.attackAt,undefined)
  assert.equal(warn().at,61/30)
  step(1)
  assert.equal(d.attackAt,61/30)
})

test('last minion warning survives the gap between its defeat and the tower switching to a hero',()=>{
  const {g,d,u,step,warn,cover}=setup()
  const m=cover()
  step(1)
  assert.equal(d.focus,m)
  const first=warn()
  assert.ok(first.cover&&first.exit)
  assert.equal(first.at,31/30)
  step(20)
  assert.ok(warn().cover&&m.hp)
  step(1)
  assert.equal(m.hp,0)
  assert.equal(warn().cover,false)
  assert.equal(warn().at,first.at)
  step(9)
  assert.equal(d.attackAt,first.at)
  assert.equal(d.focus,u)
  assert.equal(d.chain,1)
})

function movingCover(g,d,u,dir,gap,speed){
  g.wave=Infinity
  Object.assign(d,{x:55,y:47})
  Object.assign(u,{x:48,y:47,next:50})
  const m=Object.assign(g.add(u.team,'minion',{x:d.x-gap,y:d.y},450,20,1.2),{
    lane:1,step:5,skin:'warrior0',speed,moving:true,next:100
  })
  const attacker=g.heroes.find(v=>v.team===d.team)
  Object.assign(attacker,{x:m.x+dir*5,y:m.y,revealed:100})
  m.retaliation={attacker,life:attacker.life,until:g.time+2}
  g.bot=(v,dt)=>{if(v===m)Match.prototype.bot.call(g,v,dt)}
  return m
}

test('Last minion follows the wave through a fortified tower charge and flight',()=>{
  const sweep=process.env.COVER_SWEEP==='1'
  const gaps=sweep?Array.from({length:25},(_,i)=>1.25+i*.25):[2.5,4]
  for(const dir of [-1,1])for(const speed of sweep?[2,3.5,4.95]:[3.5])
    for(const gap of gaps)for(const elapsed of sweep?[0,5,9,12]:[0,9]){
      const {g,d,u,step,warn}=setup()
      const m=movingCover(g,d,u,dir,gap,speed)
      fortifyStructure(d,g.time,2)
      step(1)
      const shot=g.shots.find(s=>s.u===d)
      assert.ok(shot?.v===m)
      step(elapsed)
      const state=()=>[g.time,g.seed,d.focus===m,d.next,m.x,m.y,m.hp,m.retaliation?.until,
        shot.x,shot.y,shot.height,shot.done,shot.towerPath.length]
      const before=state(),threat=warn(),covered=!!m.hp&&dist(m,d)<=d.range
      assert.deepEqual(state(),before)
      step(15-elapsed)
      const key=JSON.stringify({dir,speed,gap,elapsed})
      assert.equal(!!threat,d.focus===u,key)
      assert.equal(!!threat?.cover,covered&&d.focus===u,key)
      if(threat)assert.equal(threat.at,d.attackAt,key)
    }
})

test('a Vanguard gains or loses Shadow Path protection where the bolt lands',()=>{
  for(const entering of [false,true]){
    const {g,d,u,warn,step}=setup()
    const m=movingCover(g,d,u,1,4,5)
    Object.assign(m,{vanguard:true,siege:true,skin:'vanguard',hp:244})
    const x=m.x+(entering?4.5:-3.5)
    g.paths[0]={team:0,until:2,points:[{x,y:40},{x,y:55}]}
    fortifyStructure(d,g.time,2)
    step(1)
    const threat=warn()
    step(15)
    assert.equal(!!m.hp,entering)
    assert.equal(d.focus===u,!entering)
    assert.equal(!!threat?.cover,!entering)
  }
})

test('visible lane fire follows moving cover and survives a fallen archer',()=>{
  const {speed,depth}=battlefieldActions.arrow
  for(const dir of [-1,1])for(const late of [0,1]){
    const {g,d,u,warn,step}=setup()
    const m=movingCover(g,d,u,dir,4,3.5)
    const a=g.add(1,'minion',{x:99,y:99},0,500,6)
    a.hp=0
    Object.assign(d,{focus:m,next:8*dt})
    const gap=(8+late)*speed/1000*dt+dir*7*3.5*dt+depth/2000
    const shot={u:a,v:m,life:m.life,x:m.x+gap,y:m.y,speed:speed/1000,hitRadius:depth/2000,damage:700}
    g.shots.push(shot)
    const start=[m.x,m.hp,shot.x]
    assert.equal(!!warn()?.cover,!late)
    assert.deepEqual([m.x,m.hp,shot.x],start)
    step(8)
    assert.equal(!m.hp,!late)
    assert.ok(d.focus===(late?m:u))
  }
})

test('cover warnings ignore fog, an uncommitted draw and an expired shell',()=>{
  const {g,d,u,warn,cover}=setup()
  const m=cover(50,4),a=g.add(1,'minion',{x:99,y:99},700,190,7)
  Object.assign(d,{x:55,y:47,focus:m,next:1})
  Object.assign(u,{x:48,y:47})
  Object.assign(m,{x:51,y:47})
  const {speed,depth}=battlefieldActions.shell
  const s={u:a,v:m,life:m.life,x:65,y:m.y,damage:190,speed:speed/1000,hitRadius:depth/2000}
  g.shots.push(s)
  assert.equal(warn(),undefined)
  s.x=55
  a.windup=s
  assert.equal(warn(),undefined)
  a.windup=null
  s.expires=.1
  assert.equal(warn(),undefined)
  s.expires=1
  assert.ok(warn()?.cover)
  m.baseDefense={armor:2500}
  assert.equal(warn(),undefined)
})

test('a fallen defense can still remove moving cover on the last acquisition tick',()=>{
  for(const kind of ['tower','base'])for(const dir of [-1,1])for(const late of [0,1]){
    const {g,d,u,warn,step}=setup()
    const m=movingCover(g,d,u,dir,4,3.5)
    Object.assign(d,{focus:m,next:8*dt})
    const other=g.defenses.find(a=>a!==d&&a.team===d.team&&a.kind===kind)
    other.hp=0
    // The eighth hit check sees seven completed walks.
    const speed=kind==='base'?30:15
    const gap=(8+late)*speed*dt+dir*7*3.5*dt
    const bolt={u:other,v:m,life:m.life,x:m.x+gap,y:m.y,speed,damage:500}
    g.shots.push(bolt)
    assert.equal(!!warn()?.cover,!late)
    assert.equal(m.hp,450)
    step(8)
    assert.equal(!m.hp,!late)
    assert.ok(d.focus===(late?m:u))
  }
})

test('only lethal bolts arriving by the next acquisition count, including a same-tick kill',()=>{
  for(const distance of [3,3.1]){
    const {g,d,u,step,warn,cover}=setup()
    const m=cover(330,distance)
    m.siege=true
    fortifyStructure(d,0,2)
    step(1)
    assert.equal(!!warn()?.cover,distance===3)
    step(15)
    assert.equal(d.focus,distance===3?u:m)
    assert.equal(m.hp===0,distance===3)
  }
})

test('Teleport protects the last minion through the channel end tick, then the next bolt can kill it',()=>{
  for(const distance of [6,6.1]){
    const {g,d,u,step,warn,cover}=setup()
    const m=cover(470,distance)
    u.common='teleport'
    assert.ok(g.useCommon(u,{destination:m}))
    // After the charge, these bolts land on tick 60 or 61.
    d.next=39/30
    step(39)
    assert.equal(d.focus,m)
    const warned=!!warn()?.cover
    step(21)
    assert.equal(m.teleportGuards,0)
    assert.equal(m.hp,m.max)
    step(9)
    assert.equal(m.hp===0,distance===6.1)
    assert.equal(warned,m.hp===0)
    assert.equal(d.focus,m.hp?m:u)
  }
})

test('Vanguards, fresh lives, immune minions and extra cover suppress a premature warning',()=>{
  const {g,d,step,warn,cover}=setup()
  const m=cover(300)
  step(1)
  m.siege=m.vanguard=true
  assert.equal(warn(),undefined)
  m.vanguard=false
  assert.ok(warn().cover)
  m.life++
  assert.equal(warn(),undefined)
  m.life--
  m.immune=2
  assert.equal(warn(),undefined)
  m.immune=0
  const spare=cover(400,8)
  assert.equal(warn(),undefined)
  step(30)
  assert.equal(d.focus,spare)
  assert.equal(g.shots.at(-1).v,spare)
})

test('a nearer ally takes priority, but provoking a defender changes focus immediately',()=>{
  const {g,d,u,step,warn,cover}=setup()
  const m=cover()
  const ally=g.add(0,'hero',{x:d.x-3,y:d.y},5000,10,8)
  ally.hero=u.hero
  g.units.pop()
  step(1)
  g.units.push(ally)
  assert.equal(d.focus,m)
  assert.equal(warn(),undefined)
  const defender=g.heroes[1]
  Object.assign(defender,{x:d.x-2,y:d.y})
  g.hurt(u,defender,100)
  assert.equal(d.focus,u)
  assert.ok(warn().locked)
  assert.equal(warn().at,d.next)
})

function allyDash(id,enter=false,base=false){
  const {g,d:tower,u,step,warn}=setup()
  const d=base?g.bases[1]:tower
  const ticks=id===123?25:9
  Object.assign(d,{x:49-d.range+(enter?-1:1),y:50,next:ticks/30})
  Object.assign(u,{x:d.x+d.range-.7,y:51})
  const ally=g.makeHero(heroes.find(h=>h.id===id),0,1)
  Object.assign(ally,{x:49,y:50,ranks:[1,1,1]})
  g.heroes.push(ally)
  g.units.push(ally)
  if(!enter)d.focus=ally
  const v={x:enter?-1:1,y:0,distance:4}
  if(id===167)g.add(1,'minion',{x:ally.x+v.x*1.7,y:50},5000,0,1)
  if(id===166){
    ally.charge=4
    g.attack(ally,g.add(1,'minion',{x:ally.x+v.x*3,y:50},5000,0,1))
    assert.ok(ally.chargeDash)
  }else assert.ok(g.cast(ally,id===123?2:id===105||id===537?0:1,v))
  return {g,d,u,ally,step,warn,ticks}
}

test('a committed dash or takeoff drops allied cover before the tower or crystal fires',()=>{
  for(const id of [193,537,166,105,167,123]){
    const {g,d,u,ally,step,warn,ticks}=allyDash(id,false,id===537||id===167)
    const risk=warn()
    assert.ok(risk?.switching&&!risk.cover&&!risk.locked)
    assert.equal(risk.at,ticks/30)
    assert.ok(d.focus===ally&&ally.x===49)
    step(ticks)
    assert.ok(d.focus===u&&d.attackAt===risk.at)
    assert.ok(g.shots.some(s=>s.u===d&&s.v===u))
  }
})

test('a closer arriving ally, spare soldier or stopped dash prevents a false handoff warning',()=>{
  for(const kind of ['enter','spare','stop']){
    const {g,d,ally,step,warn,ticks}=allyDash(193,kind==='enter')
    const target=kind==='spare'?g.add(0,'minion',{x:d.x+2,y:d.y},5000,0,1):ally
    if(kind==='stop')ally.stun=.4
    assert.equal(warn(),undefined)
    step(ticks)
    assert.ok(d.focus===target&&g.shots.some(s=>s.u===d&&s.v===target))
  }
})

function allyVolley(base=false){
  const {g,d:tower,u,step,warn}=setup(174)
  const d=base?g.bases[1]:tower
  g.wave=Infinity
  g.time=60
  if(base)for(const other of g.defenses)if(other!==d&&other.team===d.team)other.hp=0
  Object.assign(u,{x:d.x-6,y:d.y+5,next:100})
  const ally=g.makeHero(heroes.find(h=>h.id===193),0,1)
  Object.assign(ally,{x:d.x-5,y:d.y,hp:2000,max:4000})
  g.heroes.push(ally)
  g.units.push(ally)
  step(1)
  const {at}=defenseFlight(g.shots,ally,g.time)
  assert.ok(d.focus===ally&&at<d.next)
  return {g,d,u,ally,at,step,warn}
}

test('a visible enemy arrow can remove the defending teammate after the tower shot lands',()=>{
  for(const visible of [false,true]){
    const {g,d,u,ally,at,step,warn}=allyVolley()
    const enemy=g.heroes.find(h=>h.team!==u.team)
    const tower=g.shots.find(s=>s.u===d)
    ally.hp=tower.damage+40
    Object.assign(enemy,{x:ally.x-3,y:ally.y,revealed:visible?70:0,hiddenUntil:70})
    const arrow={u:enemy,v:ally,life:ally.life,handX:0,x:enemy.x,y:enemy.y,
      speed:30,damage:250,flyAt:at}
    g.shots.push(arrow)
    assert.equal(!!warn()?.switching,visible)
    assert.ok(!arrow.done)
    step(30)
    assert.equal(ally.hp,0)
    assert.ok(d.focus===u)
  }
})

test('a lethal defense bolt removes allied cover except when the current life survives',()=>{
  for(const mode of ['lethal','revive','destiny','shield','spare']){
    const {g,d,u,ally,step,warn}=allyVolley(mode==='revive')
    ally.hp=100
    if(mode==='shield')Object.assign(ally,{shield:2000,shieldUntil:d.next})
    if(mode==='revive')ally.defenseItems=new Set([1337])
    if(mode==='destiny')ally.weapons=new Set([1127])
    if(mode==='spare')g.add(0,'minion',{x:d.x-4,y:d.y},5000,0,1)
    const risk=warn()
    assert.ok(ally.hp===100&&!ally.curtainReady&&!ally.revives)
    const exposed=mode==='lethal'||mode==='revive'
    assert.equal(!!risk?.switching,exposed)
    if(exposed)assert.equal(risk.at,d.next)
    step(30)
    assert.equal(g.shots.some(s=>s.u===d&&s.v===u),exposed)
    assert.equal(d.focus===u,exposed)
    if(mode==='destiny')assert.equal(ally.hp,1)
    if(mode==='revive')assert.ok(ally.sanctuary)
  }
})

test('attached Crimson damage can remove tower cover with or without an incoming bolt',()=>{
  for(const mode of ['alone','bolt','shield','destiny','immune','invulnerable','late']){
    const {g,d,u,ally,step,warn}=allyVolley()
    const enemy=g.heroes.find(h=>h.team!==u.team)
    enemy.hiddenUntil=70
    const shot=g.shots.find(s=>s.u===d)
    if(mode!=='bolt')g.shots.length=0
    ally.hp=mode==='bolt'?shot.damage+5:5
    const burn=ally.burn={owner:enemy,next:mode==='late'?d.next+dt:d.next,left:1}
    if(mode==='shield')Object.assign(ally,{shield:1000,shieldUntil:70})
    if(mode==='destiny')ally.weapons=new Set([1127])
    if(mode==='immune')ally.immune=70
    if(mode==='invulnerable')ally.invulnerable=70
    const exposed=['alone','bolt','immune'].includes(mode)
    const alert=warn()
    assert.equal(!!alert?.switching,exposed,mode)
    if(exposed)assert.equal(alert.at,d.next)
    assert.equal(burn.left,1)
    assert.ok(!ally.curtainReady)
    step(30)
    assert.equal(d.focus===u,exposed,mode)
    assert.equal(ally.hp===0,exposed,mode)
  }
})

test('Crimson damage after an ally returns cannot restore tower cover',()=>{
  for(const delay of [-dt,0,dt]){
    const {g,d,u,ally,step,warn}=allyVolley()
    g.shots.length=0
    ally.recall=advanceTime(g.time,.5)
    ally.burn={owner:g.heroes.find(h=>h.team!==u.team),next:advanceTime(ally.recall,delay),left:1}
    const alert=warn()
    step(30)
    assert.equal(d.focus===u,delay>0)
    assert.equal(!!alert?.switching,d.focus===u)
  }
})

test('an attached burn can cancel Recall on the last tick of the tower forecast',()=>{
  for(const mode of ['shield','immune','invulnerable','late']){
    const {g,d,u,warn,step}=setup()
    Object.assign(d,{focus:u,next:1})
    u.recall=1
    u.burn={owner:g.heroes.find(h=>h.team!==u.team),next:mode==='late'?1+dt:1,left:1}
    if(mode==='shield')Object.assign(u,{shield:1000,shieldUntil:2})
    if(mode==='immune')u.immune=2
    if(mode==='invulnerable')u.invulnerable=2
    const exposed=mode==='shield'||mode==='immune'
    assert.equal(!!warn()?.locked,exposed,mode)
    step(30)
    assert.equal(d.focus===u,exposed,mode)
  }
})

test('tower lock sees Recall after the bolt, including a shield or immunity on the same tick',()=>{
  for(const mode of ['before','tie','shield','immune','silence']){
    const {d,u,ally,at,step,warn}=allyVolley()
    ally.recall=advanceTime(at,mode==='before'||mode==='silence'?-1/30:0)
    if(mode==='shield')Object.assign(ally,{shield:2000,shieldUntil:d.next})
    if(mode==='immune')ally.immune=d.next
    if(mode==='silence')ally.silence=at
    const exposed=mode==='before'||mode==='immune'
    assert.equal(!!warn()?.switching,exposed)
    step(30)
    assert.equal(d.focus===u,exposed)
  }
})

test('the suggested route avoids visible hazards and uses reachable ground',()=>{
  const {g,d,u,step,warn}=setup()
  step(1)
  const initial=warn().exit
  const hazard={team:1,x:u.x+initial.x*.45,y:u.y+initial.y*.45,radius:.27,at:1}
  g.warnings.push(hazard)
  const exit=warn().exit
  assert.ok(exit)
  assert.ok(exit.x*initial.x+exit.y*initial.y<.86)
  const end={x:u.x+exit.x*exit.d,y:u.y+exit.y*exit.d}
  assert.ok(clearLine(u,end)&&open(end.x,end.y))
  assert.ok(dist(end,d)>d.range&&dist(end,hazard)>hazard.radius)
  g.input.move=exit
  step(10)
  assert.equal(d.focus,null)
})

test('Flash checks the real endpoint and warns when entering a new tower from outside',()=>{
  const {g,d,u,warn,step}=setup()
  step(1)
  const right=flashLanding(u,{x:1,y:0}),left=flashLanding(u,{x:-1,y:0})
  assert.equal(warn(right).flash.label,'In tower range')
  assert.equal(warn(left).flash.label,'Leaves tower range')
  assert.equal(warn(left).exit,undefined)
  Object.assign(u,left)
  const enters=warn(flashLanding(u,{x:1,y:0}))
  assert.equal(enters.flash.clear,false)
  assert.equal(enters.d,undefined)
  d.hp=0
  assert.equal(warn(right),undefined)
  assert.equal(defenseFlight(g.shots,u)?.label,'Tower shot incoming')
})

test('overlapping tower and crystal ranges prioritize the earliest shot and check both Flash endpoints',()=>{
  const {g,u,warn}=setup()
  const base=g.bases[1],high=g.defenses.find(d=>d.team&&d.tier===1&&d.lane===1)
  Object.assign(u,{x:85,y:15})
  base.focus=high.focus=u
  base.next=.5
  high.next=.7
  assert.equal(warn().d,base)
  high.next=.4
  assert.equal(warn().d,high)
  assert.equal(warn(base).flash.label,'In crystal range')
  assert.equal(warn(high).flash.label,'In tower range')
  Object.assign(u,{x:base.x,y:base.y})
  assert.deepEqual(warn(fountains[1]).flash,{clear:false,label:'Enemy fountain'})
})

test('a crystal fires at the predicted tick and its bolt still lands after escape',()=>{
  const {g,u,warn,step}=setup()
  const base=g.bases[1]
  Object.assign(u,{x:base.x-base.range+.5,y:base.y})
  for(const d of g.defenses)if(d.team&&d.kind==='tower')d.hp=0
  step(1)
  assert.equal(warn().d,base)
  assert.equal(warn().at,31/30)
  g.input.move=warn().exit
  step(6)
  assert.equal(warn(),undefined)
  assert.equal(defenseFlight(g.shots,u)?.label,'Crystal shot incoming')
  step(36)
  assert.ok(u.hp<u.max)
})

test('no live guidance for disabled warnings, replays, dead heroes or finished matches',()=>{
  const {g,u,warn,step}=setup()
  step(1)
  for(const [obj,key,value] of [[g.settings,'shotWarnings',false],[g,'replay',true],[u,'hp',0],[g,'winner',0]]){
    const original=obj[key]
    obj[key]=value
    assert.equal(warn(u),undefined)
    obj[key]=original
  }
})

test('holding the suggested heading keeps every full step clear of the adjacent high ground tower',()=>{
  const {g,u,warn,step}=setup()
  const inner=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===2)
  const high=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===1)
  Object.assign(u,{x:74.23848723989957,y:26.862276916856054})
  Object.assign(inner,{focus:u,next:1})
  const {d,exit}=warn()
  assert.equal(d,inner)
  assert.ok(exit)
  g.input.move=exit
  for(let i=0;i<30;i++){
    step(1)
    assert.ok(dist(u,high)>high.range)
    assert.equal(high.attackAt,undefined)
  }
  assert.ok(dist(u,d)>d.range)
  assert.equal(d.attackAt,undefined)
})

function flyBy(gap,age=.65){
  const scene=setup(167),{g,d,u}=scene
  for(const other of g.defenses)if(other!==d)other.hp=0
  const r=dist(d,u.spawn)
  Object.assign(u,{x:d.x+(d.x-u.spawn.x)*gap/r,y:d.y+(d.y-u.spawn.y)*gap/r,recall:5})
  assert.ok(rideNimbus(u,g.time-age))
  return scene
}

function intercept(g,d,rider){
  g.shots.push({u:d,v:rider,life:rider.life,x:rider.x-1,y:rider.y,speed:35,damage:500})
}

test('a shot interrupts Recall before a lock, including when fully shielded',()=>{
  for(const mode of ['hit','shield','immune','silence']){
    const {g,d,u,warn,step}=setup()
    Object.assign(d,{focus:u,next:.2})
    u.recall=.2
    if(mode==='silence')u.silence=.3
    else intercept(g,d,u)
    if(mode==='shield')Object.assign(u,{shield:2000,shieldUntil:1})
    if(mode==='immune')u.immune=.5
    const exposed=mode!=='immune'
    assert.equal(!!warn()?.locked,exposed)
    step(6)
    assert.equal(d.focus===u,exposed)
    assert.equal(d.attackAt===.2,exposed)
  }
})

test('a grounded cloud can keep a tower lock or avoid crossing the boundary entirely',()=>{
  for(const gap of [-7.6,9.4])for(const blocked of [false,true]){
    const {g,d,u,step,warn}=flyBy(gap)
    if(gap<0)d.focus=u
    d.next=7/30
    intercept(g,d,u)
    if(blocked)u.immune=.5
    const exposed=gap<0?!blocked:blocked
    assert.equal(!!warn(),exposed)
    assert.equal(leavingDefenseRange(g,d),!exposed)
    assert.ok(u.nimbus)
    step(7)
    assert.equal(!!u.nimbus,blocked)
    assert.equal(d.focus===u,exposed)
    assert.equal(d.attackAt===7/30,exposed)
  }
})

test('a stopped allied Nimbus cannot take a shot that would target the player',()=>{
  const {g,d,u,step,warn}=setup()
  const ally=g.makeHero(heroes.find(h=>h.id===167),0,1)
  g.heroes.push(ally)
  g.units.push(ally)
  const r=dist(d,ally.spawn)
  Object.assign(ally,{x:d.x+(d.x-ally.spawn.x)*11.5/r,y:d.y+(d.y-ally.spawn.y)*11.5/r,recall:5})
  assert.ok(rideNimbus(ally,-.65))
  d.next=7/30
  assert.equal(warn(),undefined)
  intercept(g,d,ally)
  assert.equal(warn().at,d.next)
  step(7)
  assert.ok(!ally.nimbus&&d.focus===u)
})

test('a tower acquires Nimbus after the firing step, including an entry after cooldown',()=>{
  for(const [gap,ticks] of [[-8.8,0],[-7.6,1],[9.4,3],[10.4,7],[12.2,14]]){
    const {g,d,u,warn,step}=flyBy(gap,0)
    const state=()=>[g.time,g.seed,d.focus,d.next,u.x,u.y,u.nimbus.safe.x,u.nimbus.safe.y]
    const before=state(),risk=warn()
    assert.deepEqual(state(),before)
    if(!ticks){
      assert.equal(risk,undefined)
      step(10)
      assert.ok(!d.focus)
      continue
    }
    assert.equal(risk.at,ticks/30)
    assert.equal(risk.exit,undefined)
    step(ticks-1)
    assert.ok(!d.focus)
    assert.equal(warn().at,risk.at)
    step(1)
    assert.equal(d.attackAt,risk.at)
    assert.ok(d.focus===u)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
    if(gap>0){
      const follow=warn()
      assert.ok(follow.locked&&follow.d===d)
      assert.equal(follow.at,advanceTime(risk.at,1))
    }else assert.equal(warn(),undefined)
    assert.equal(defenseFlight(g.shots,u)?.label,'Tower shot incoming')
  }
})

test('Nimbus respects a disabled tower, acceleration, vision, and a Flash away from an approaching ring',()=>{
  const {g,u,d,step,warn}=flyBy(10.4,0)
  const away=flashLanding(u,{x:1,y:-1})
  assert.deepEqual(warn(away),{flash:{clear:true,label:'Avoids tower lock'}})
  assert.equal(warn(flashLanding(u,{x:-1,y:1})).flash.clear,false)
  assert.equal(warn().at,7/30)
  d.stun=.8
  const risk=warn()
  assert.equal(risk.at,.8)
  step(24)
  assert.equal(d.attackAt,risk.at)
  assert.ok(d.focus===u)
  const far=flyBy(15)
  assert.equal(far.warn(),undefined)
  far.step(3)
  assert.equal(far.warn().at,6/30)
  g.settings.shotWarnings=false
  assert.equal(warn(),undefined)
})

test('a tower cannot reuse a shot taken on cover before a Nimbus crossing',()=>{
  for(const waiting of [true,false]){
    const {g,u,d,step,warn,cover}=flyBy(11.5)
    const m=cover(100,5)
    // A previously committed bolt eliminates cover on tick two.
    g.shots.push({u:d,v:m,life:m.life,x:m.x-1,y:m.y,speed:15,damage:500})
    if(waiting)d.next=.1
    const risk=warn()
    assert.equal(risk?.at,waiting ? .1 : undefined)
    assert.equal(m.hp,100)
    step(3)
    assert.equal(m.hp,0)
    assert.equal(d.attackAt,waiting ? .1 : dt)
    assert.equal(d.focus===u,waiting)
  }
})

test('walking into sight forecasts acquisition after the crossing step, with cover and same-tick reversals',()=>{
  for(const kind of ['tower','base']){
    const {g,u,d,step,warn}=setup()
    const source=kind==='base'?g.bases[1]:d
    for(const other of g.defenses)if(other!==source&&other.team)other.hp=0
    Object.assign(source,{x:50+source.range,y:48})
    Object.assign(u,{x:49,y:48})
    g.settings.autoAttack=false
    g.input.move.x=1
    const before=[u.x,u.y,u.runDistance,g.time,g.seed]
    const risk=warn()
    assert.ok(risk?.d===source)
    assert.deepEqual([u.x,u.y,u.runDistance,g.time,g.seed],before)
    assert.ok(risk.route.x>=50)
    assert.equal(risk.exit,undefined)
    g.input.move.x=-1
    assert.equal(warn(),undefined)
    g.input.move.x=1
    const m=g.add(0,'minion',{x:52,y:48},4000,0,0)
    assert.equal(warn(),undefined)
    m.hp=0
    assert.equal(warn().at,risk.at)
    step(Math.round(risk.at*30)-1)
    assert.ok(!source.focus)
    step(1)
    assert.equal(source.focus,u)
    assert.equal(source.attackAt,risk.at)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

test('a final step can clear the next tower lock while the committed bolt keeps following',()=>{
  for(const [margin,clear] of [[.05,true],[.18,false]]){
    const {g,u,d,step,warn}=setup()
    const gap=(d.range-margin)*Math.SQRT1_2
    Object.assign(u,{x:d.x-gap,y:d.y+gap})
    step(1)
    d.next=d.busy=g.time+dt
    const bolt=g.shots[0]
    assert.equal(warn().d,d)
    g.input.move={x:-Math.SQRT1_2,y:Math.SQRT1_2}
    assert.equal(!warn(),clear)
    step(1)
    assert.equal(d.focus===u,!clear)
    assert.ok(g.shots.includes(bolt))
    assert.equal(g.shots.length,clear?1:2)
  }
})

test('the next power and firing timer use the same tick across a growth boundary',()=>{
  for(const [key,deadline] of [['next',59.99],['busy',59.99],['stun',59.99],['next',59.95]]){
    const {g,d,u,step,warn}=setup()
    g.time=59.9
    Object.assign(d,{focus:u,chain:1,next:g.time,[key]:deadline})
    const expected=nextShotPower(d,g.time)
    const at=warn().at
    assert.equal(expected,Math.round((at===60?513:510)*1.6))
    step(Math.round((at-g.time)*30))
    assert.equal(d.attackAt,at)
    assert.equal(Math.round(g.shots.find(s=>s.u===d).damage),expected)
  }
})

function tempestRing(x,crystal=false){
  const scene=setup(193)
  const {g,u}=scene,d=crystal?g.bases[1]:scene.d
  // Keep the practice opponent outside the cuts so they cannot provoke a switch.
  Object.assign(g.heroes[1],{x:65,y:40})
  for(const other of g.defenses)if(other!==d&&other.team)other.hp=0
  Object.assign(d,{x:50+d.range,y:48})
  Object.assign(u,{x,y:48,ranks:[1,1,1]})
  g.settings.autoAttack=false
  return {...scene,d}
}

function startTempest(g,u,v,follow){
  if(follow){
    u.empowered=4
    g.attack(u,null,v)
  }else assert.ok(g.cast(u,1,v))
  assert.ok(u.tempestDash)
}

test('the range countdown follows both Blade Tempest steps and the empowered attack into sight',()=>{
  for(const crystal of [false,true])for(const [x,ticks,follow] of [[49,5],[crystal?46.6:47,crystal?16:14],[49,3,true]]){
    const {g,d,u,step,warn}=tempestRing(x,crystal)
    startTempest(g,u,{x:1,y:0},follow)
    // At 3.4 units beyond crystal range the defense is still in fog.
    if(crystal&&x<47){
      assert.equal(warn(),undefined)
      step(6)
    }
    const before=[g.time,g.seed,u.x,u.y,u.tempestDash,d.focus,d.next]
    const risk=warn()
    assert.equal(risk.at,ticks/30)
    assert.equal(risk.exit,undefined)
    assert.deepEqual([g.time,g.seed,u.x,u.y,u.tempestDash,d.focus,d.next],before)
    step(ticks-1-Math.round(g.time*30))
    assert.ok(!d.focus)
    assert.equal(warn().at,risk.at)
    step(1)
    assert.equal(d.attackAt,risk.at)
    assert.equal(d.focus,u)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
    assert.ok(g.shots.some(s=>s.u===d&&s.v===u))
  }
})

test('a dash clearing tower range cancels the next lock but leaves a fired bolt in play',()=>{
  for(const locked of [false,true]){
    const {g,d,u,step,warn}=tempestRing(51)
    if(locked)step(1)
    d.next=g.time+9/30
    assert.equal(warn().d,d)
    assert.ok(g.cast(u,1,{x:-1,y:0}))
    assert.equal(warn(),undefined)
    assert.ok(leavingDefenseRange(g,d))
    step(10)
    assert.ok(!d.focus&&dist(d,u)>d.range)
    assert.equal(defenseFlight(g.shots,u)?.label,locked?'Tower shot incoming':undefined)
    step(40)
    assert.equal(u.hp<u.max,locked)
  }
})

test('tower acquisition respects a cancelled dash and a soldier already taking fire',()=>{
  for(const interrupted of [false,true]){
    const {g,d,u,step,warn}=tempestRing(49)
    assert.ok(g.cast(u,1,{x:1,y:0}))
    assert.equal(warn().at,5/30)
    if(interrupted)u.stun=1
    else g.add(u.team,'minion',{x:52,y:48},6000,0,0)
    assert.equal(warn(),undefined)
    step(15)
    assert.equal(d.focus?.kind,interrupted?undefined:'minion')
    assert.ok(!g.shots.some(s=>s.u===d&&s.v===u))
  }
})

test('a held joystick resumes after either Tempest landing, but a spent flick does not',()=>{
  for(const follow of [false,true])for(const enter of [false,true])for(const early of [false,true]){
    const v={x:enter?1:-1,y:0}
    // Land a tenth of a unit from the boundary. One walking step crosses it.
    const {g,d,u,step,warn}=tempestRing(50-v.x*(follow?3.7:4.1))
    startTempest(g,u,v,follow)
    const end=follow?9:18,ready=early?end:end+6
    d.next=ready/30
    g.input.move=v
    step(end-1)
    assert.ok(u.tempestDash)
    const expected=enter?Math.max(end+1,ready)/30:early?end/30:undefined
    const risk=warn()
    assert.equal(risk?.at,expected)
    g.input.move={x:0,y:0}
    g.input.flick=v
    assert.equal(warn()?.at,enter?undefined:d.next)
    g.input.flick=null
    g.input.move=v
    step(1)
    assert.ok(!u.tempestDash)
    if(ready>end||enter)assert.equal(warn()?.at,expected)
    step(Math.max(1,ready-end))
    assert.equal(d.attackAt,expected)
    if(enter)assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

function dashAtTower(id,dir,held,bolt){
  const {g,d,u,step,warn}=setup(id)
  g.wave=Infinity
  Object.assign(u,{x:49,y:50,ranks:[1,1,1],hp:5000,max:5000})
  Object.assign(d,{x:u.x-(bolt?7:d.range-dir),y:50,next:bolt?0:6*dt})
  if(bolt){
    g.attack(d,u)
    d.next=100
  }
  if(id===537)assert.ok(g.cast(u,0,{x:dir,y:0}))
  else{
    if(id===166)u.charge=4
    else u.empowered=4
    const target=g.add(1,'minion',{x:u.x+dir*(id===166?3:5),y:50},5000,1,1)
    g.attack(u,target)
    assert.ok(u.staffDash||u.chargeDash)
  }
  g.input.move.x=held
  return {g,d,u,step,warn}
}

test('towers acquire on the dash crossing tick and drop shots avoided by dashing out',()=>{
  for(const id of [166,167,537])for(const dir of [-1,1]){
    const {g,d,u,step,warn}=dashAtTower(id,dir,0,false)
    const predicted=warn()
    if(dir<0){
      assert.equal(predicted.at,6*dt)
      assert.ok(dist(predicted.route,d)<=d.range)
      assert.equal(predicted.exit,undefined)
    }else assert.equal(predicted,undefined)
    step(5)
    assert.ok(!d.focus)
    step(1)
    assert.equal(d.focus===u,dir<0)
    assert.equal(d.attackAt===g.time,dir<0)
  }
})

test('incoming bolt and ally aid clocks follow the dash, interrupted landing and first held step',()=>{
  for(const id of [166,167,537])for(const held of [-1,0,1])for(const stopped of [false,true]){
    const {g,d,u,step}=dashAtTower(id,-1,held,true)
    if(stopped)u.stun=.4
    const hp=u.hp
    const forecast=()=>defenseFlight(g.shots,u,g.time,[],g).at
    const at=forecast()
    step(3)
    assert.equal(forecast(),at)
    if(at<=g.time+.9)assert.equal(incomingHits(g,u).find(hit=>hit.u===d)?.at,at)
    step(Math.round(at/dt)-4)
    assert.equal(u.hp,hp)
    step(1)
    assert.equal(g.time,at)
    assert.ok(u.hp<hp)
  }
})

function hammerAtTower(dir,spin,wall,held,released){
  const {g,d,u,step,warn}=setup(117)
  g.wave=Infinity
  Object.assign(u,{x:wall?44:48,y:wall?41:50,ranks:[1,1,1]})
  const distance=released?7:d.range+2*dir
  Object.assign(d,{x:u.x+distance*dir,y:u.y,next:0})
  if(released)g.attack(d,u)
  else if(dir<0)Object.assign(d,{focus:u,chain:2})
  d.next=released?100:(spin?16:12)/30
  if(spin)assert.ok(g.cast(u,2))
  assert.ok(g.cast(u,0,{x:1,y:0}))
  g.input.move.x=held
  return {g,d,u,step,warn}
}

test('Storm and Stress changes a traveling bolt ETA through walls, control and spin stacks',()=>{
  for(const [dir,spin,wall,held,stop,ticks] of [
    [1,false,false,0,false,16],[-1,false,false,0,false,30],[-1,false,false,1,false,38],
    [1,true,true,-1,false,19],[-1,true,true,1,false,33],[1,true,false,1,true,20]
  ]){
    const {g,d,u,step}=hammerAtTower(dir,spin,wall,held,true)
    if(stop)u.stun=.25
    const state=()=>[u.x,u.y,u.hurricane?.speed,u.hurricane?.count,u.hammerDash?.end]
    const before=state(),arrival=()=>defenseFlight(g.shots,u,g.time,[],g)?.at
    assert.equal(arrival(),ticks/30)
    assert.deepEqual(state(),before)
    step(3)
    assert.equal(arrival(),ticks/30)
    if(ticks<=30)assert.equal(incomingHits(g,u)?.find(hit=>hit.u===d)?.at,ticks/30)
    step(ticks-4)
    assert.ok(g.shots.some(s=>s.u===d&&!s.done))
    step(1)
    assert.ok(!g.shots.some(s=>s.u===d&&!s.done))
  }
})

test('Storm and Stress can drop a lock, then reacquire at base power on a held reversal',()=>{
  for(const [spin,wall,held,ticks] of [[false,false,0,0],[false,false,-1,20],[false,true,-1,17],[true,true,-1,20]]){
    const {u,d,step,warn}=hammerAtTower(-1,spin,wall,held,false)
    const risk=warn()
    if(ticks){
      assert.ok(risk?.reset)
      assert.equal(risk.at,ticks/30)
    }else assert.equal(risk,undefined)
    step(12)
    assert.ok(!d.focus&&!d.chain&&!d.attackAt)
    if(ticks){
      step(ticks-12)
      assert.ok(d.focus===u&&d.chain===1&&d.attackAt===risk.at)
    }
  }
  const {u,d,step,warn}=hammerAtTower(1,true,true,0,false)
  assert.equal(warn().at,16/30)
  step(16)
  assert.ok(d.focus===u&&d.attackAt===16/30)
})

test('tower shots track Burst Ram, Cloudchaser, Leap of Fury, Starburn and Furious Advance through landing',()=>{
  for(const [id,slot] of [[105,0],[538,1],[129,2],[538,2],[167,1]])for(const dir of [-1,1]){
    const {g,d,u,step}=setup(id)
    g.wave=Infinity
    Object.assign(u,{x:48,y:50,hp:5000,max:5000,ranks:[1,1,1]})
    Object.assign(g.heroes.find(enemy=>enemy.team!==u.team),{x:u.x+5*dir,y:u.y,revealed:20})
    Object.assign(d,{x:u.x-7,y:u.y,next:0})
    g.attack(d,u)
    d.next=100
    assert.ok(g.cast(u,slot,{x:dir,y:0,distance:5}))
    g.input.move.x=-dir
    const contact=()=>defenseFlight(g.shots,u,g.time,[],g)?.at
    const at=contact()
    assert.ok(at>0&&at<2)
    step(3)
    assert.equal(contact(),at)
    if(id===167){
      step(6)
      assert.ok(u.leap)
      assert.equal(contact(),at)
    }
    step(Math.round((at-g.time)/dt)-1)
    assert.ok(g.shots.some(s=>s.u===d&&!s.done))
    step(1)
    assert.equal(g.time,at)
    assert.ok(!g.shots.some(s=>s.u===d&&!s.done))
  }
})

test('Furious Advance can enter a scouted tower beyond walking range on the vault or first steps',()=>{
  for(const [gap,tick] of [[8.05,22],[8.6,25]]){
    const g=new Match(heroes.find(h=>h.id===167),{autoAttack:false,autoBuy:false})
    const u=g.player,d=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
    g.bot=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:48,y:50,ranks:[1,1,1]})
    Object.assign(d,{x:u.x-d.range-gap,y:u.y,next:6*dt})
    Object.assign(g.heroes[5],{x:u.x-5,y:u.y,revealed:20})
    assert.ok(g.cast(u,1,{x:-1,y:0,distance:5}))
    g.input.move.x=-1
    assert.equal(towerDanger(g),undefined,'the tower is still in fog')
    Object.assign(g.heroes[1],{x:d.x,y:d.y+d.range+.5})
    const warning=towerDanger(g)
    assert.equal(warning.at,tick/30)
    assert.ok(dist(d,warning.route)<=d.range)
    for(let n=1;n<tick;n++)g.tick(dt)
    assert.notEqual(d.focus,u)
    g.tick(dt)
    assert.equal(d.focus,u)
    assert.equal(d.attackAt,warning.at)
  }
})

test('released hero arrows follow moving cover and stop on the actual impact tick',()=>{
  for(const dir of [-1,1])for(const late of [0,1]){
    const {g,d,u,warn,step}=setup()
    const m=movingCover(g,d,u,dir,4,3.5)
    const a=m.retaliation.attacker
    Object.assign(d,{focus:m,next:8*dt})
    const gap=(8+late)*12*dt+dir*7*3.5*dt+1
    const shot={u:a,v:m,life:m.life,x:m.x+gap,y:m.y,speed:12,handX:0,hitRadius:1,damage:700}
    g.shots.push(shot)
    const before=[m.hp,m.x,shot.x]
    assert.equal(!!warn()?.cover,!late)
    assert.deepEqual([m.hp,m.x,shot.x],before)
    step(8)
    assert.equal(!m.hp,!late)
    assert.ok(d.focus===(late?m:u))
  }
})

test('a triple arrow reads remaining HP per shaft and respects an active Teleport guard',()=>{
  const {g,d,warn,cover,step}=setup()
  const m=cover(320,4),a=g.heroes.find(h=>h.team)
  a.weapons=new Set([1138])
  Object.assign(d,{focus:m,next:4*dt})
  const shot={u:a,v:m,life:m.life,x:m.x+2,y:m.y,speed:12,handX:0,hitRadius:1,
    arrows:[{damage:100},{damage:100},{damage:100}],damage:300}
  g.shots.push(shot)
  assert.ok(warn()?.cover)
  const ally=g.heroes.find(h=>!h.team)
  m.teleportGuards=1
  ally.teleport={v:m,end:3*dt}
  assert.equal(warn(),undefined)
  ally.teleport=null
  m.teleportGuards=0
  m.baseDefense={armor:600}
  assert.equal(warn(),undefined)
  m.baseDefense={armor:0}
  step(4)
  assert.equal(m.hp,0)
  assert.equal(d.focus,g.player)
})

test('automatic Storm lightning can take a live tower lock from a healthy wave before the firing tick',()=>{
  for(const mode of ['ready','due','cooldown','gone','shields','hidden','guard','untargetable','immune','invulnerable']){
    const {g,u,d,step,warn,cover}=setup()
    const m=cover(5000),v=g.heroes.find(h=>h.team===d.team)
    d.focus=m
    d.next=6*dt
    Object.assign(v,{x:u.x+1,y:u.y-1,revealed:1})
    Object.assign(u,{stormUntil:mode==='gone'?d.next:90,stormBolt:mode==='ready'?0:mode==='cooldown'?7*dt:d.next})
    if(mode==='hidden')Object.assign(v,{revealed:0,hiddenUntil:1})
    if(mode==='guard')g.practice.guard.add(v)
    if(mode==='shields')Object.assign(v,{shield:5000,shieldUntil:9})
    if(mode==='untargetable')v.untargetableUntil=1
    if(mode==='immune')v.immune=1
    if(mode==='invulnerable')v.invulnerable=1
    const expected=['ready','due','shields','immune'].includes(mode)
    const state=()=>[u.stormBolt,u.stormUntil,v.hp,v.shield,m.hp,d.focus===m,g.fx.length,g.seed]
    const before=state(),risk=warn()
    assert.deepEqual(state(),before,mode)
    assert.equal(!!risk,expected,mode)
    if(expected){
      assert.equal(risk.stormAt,mode==='ready'?dt:d.next,mode)
      assert.equal(risk.at,d.next)
    }
    step(6)
    assert.equal(d.focus===u,expected,mode)
    assert.ok(g.shots.some(s=>s.u===d&&s.v===(expected?u:m)),mode)
  }
})

test('an earlier Storm discharge spent on a soldier cannot pull tower focus a second time',()=>{
  for(const soldier of [true,false]){
    const {g,u,d,step,warn,cover}=setup()
    const m=cover(5000),v=g.heroes.find(h=>h.team===d.team)
    Object.assign(v,{x:u.x+1,y:u.y-1,revealed:1,untargetableUntil:4*dt})
    Object.assign(u,{stormUntil:90,stormBolt:0})
    d.focus=m
    d.next=6*dt
    if(soldier)g.add(d.team,'minion',v,5000,0,0)
    const risk=warn()
    assert.equal(!!risk,!soldier)
    if(risk)assert.equal(risk.stormAt,4*dt)
    step(6)
    assert.equal(d.focus===u,!soldier)
  }
})
