import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashLanding} from '../web/common.js'
import {flashThreat,landingGuide} from '../web/flash-danger.js'
import {towerDanger} from '../web/tower-danger.js'
import {impactCountdown} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const north={x:0,y:-1},south={x:0,y:1}
function duel(id,slot,ticks,inside=true){
  const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(a,{x:45,y:50,revealed:30})
  Object.assign(u,{x:id===117||id===114?48:52,y:inside?50:54,hp:8000,max:8000,common:'flash'})
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:7}))
  if(a.beamShot)a.beamShot.fixed=true
  const step=n=>{while(n-->0)g.tick(1/30)}
  step(ticks)
  return {g,u,a,step}
}

for(const [id,slot,age,hazard,escape] of [
  [106,0,10,'In fan path','Clears fan'],
  [142,0,6,'Fireballs ×5','Clears fireballs'],
  [142,1,6,'Cinders stun','Clears vortex'],
  [142,2,5,'In beam','Clears beam'],
  [117,2,4,'In spin','Clears spin'],
  [114,2,5,'In spin','Clears spin']
]){
  test('Flash agrees with the first live contact for '+hazard+' ('+id+')',()=>{
    for(const clear of [true,false]){
      const {g,u,step}=duel(id,slot,age,clear)
      const dir=clear?south:north
      const point=flashLanding(u,dir)
      const {x,y,hp}=u,seed=g.seed,units=[...g.units]
      const warning=flashThreat(g,point)
      assert.equal(warning?.label,clear?escape:hazard)
      assert.equal(warning.clear,clear)
      const plan=landingGuide(g,point)
      assert.deepEqual(plan.labels,[clear?escape:hazard+' · '+impactCountdown(warning.at,g.time)])
      assert.equal(plan.state,clear?'clear':'danger')
      assert.deepEqual([u.x,u.y,u.hp,g.seed],[x,y,hp,seed])
      assert.ok(units.every((e,i)=>g.units[i]===e))
      assert.equal(u.commonReady,0)
      assert.ok(g.useCommon(u,dir))
      assert.deepEqual([u.x,u.y],[point.x,point.y])
      for(let i=0;i<105&&g.time<warning.at;i++){
        assert.equal(u.hp,hp)
        step(1)
      }
      assert.equal(g.time,warning.at)
      assert.equal(u.hp===hp,clear)
      if(clear){
        step(100)
        assert.equal(u.hp,hp)
      }
    }
  })
}

test('once hit on the outbound pass, a Flash cannot be hit twice on that leg or disclose a hidden return',()=>{
  const {g,u,a,step}=duel(106,0,22)
  assert.ok(a.fan.seen.has(u))
  const point=flashLanding(u,{x:1,y:0})
  const plan=flashThreat(g,point)
  assert.ok(plan&&!plan.clear&&plan.at>g.time)
  Object.assign(a,{revealed:0,hiddenUntil:20})
  assert.equal(flashThreat(g,point),undefined)
  a.revealed=20
  assert.ok(g.useCommon(u,point.face))
  const hp=u.hp
  while(g.time<plan.at){assert.equal(u.hp,hp);step(1)}
  assert.ok(u.hp<hp)
})

test('the destination moves the intercept, keeps the earlier blocker and never invents a second player',()=>{
  const {g,u,a}=duel(142,0,6,false)
  const point=flashLanding(u,north)
  const ally=g.makeHero(hero(117),u.team,1)
  Object.assign(ally,{x:50,y:50,hp:9000,max:9000,revealed:10})
  g.heroes.push(ally);g.units.push(ally)
  assert.equal(flashThreat(g,point),undefined)
  ally.x=54
  assert.equal(flashThreat(g,point).label,'Fireballs ×5')
  Object.assign(a,{revealed:0,hiddenUntil:10})
  assert.equal(flashThreat(g,point).label,'Fireballs ×5')
  assert.ok(g.fireballs.every(p=>p.seen.size===0))
})

test('a hazard at the destination takes precedence over clearing a different hazard',()=>{
  const {g,u,a}=duel(142,2,5)
  const point=flashLanding(u,south)
  const warning=g.warn(a,point,1,.6,'prison')
  assert.deepEqual(landingGuide(g,point).labels,['In Prison · 0.6s'])
  warning.x=0
  const d=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  Object.assign(d,{x:point.x,y:point.y+7})
  const tower=towerDanger(g,point)
  assert.deepEqual(landingGuide(g,point,tower).labels,['In tower range'])
  u.y=54
  const reverse=flashLanding(u,north)
  const plan=landingGuide(g,reverse,towerDanger(g,reverse))
  assert.equal(plan.state,'danger')
  assert.equal(plan.labels.length,1)
  assert.match(plan.labels[0],/^In beam · /)
})

test('a hidden channel, canceled cast or disabled warnings leave no Flash hint',()=>{
  const {g,u,a}=duel(142,2,5,false)
  const point=flashLanding(u,north)
  assert.equal(landingGuide(g,null),undefined)
  assert.ok(flashThreat(g,point))
  g.settings.shotWarnings=false
  assert.equal(landingGuide(g,point),undefined)
  g.settings.shotWarnings=true
  u.recall=g.time+.01
  assert.ok(flashThreat(g,point))
  Object.assign(a,{revealed:0,hiddenUntil:20})
  assert.equal(flashThreat(g,point),undefined)
  a.revealed=20
  u.invulnerable=10
  assert.equal(flashThreat(g,point),undefined)
  u.invulnerable=0
  g.practice.guard.add(u)
  assert.equal(flashThreat(g,point),undefined)
})

function meleeScene(id,d=2){
  const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(id))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const [h,u]=g.heroes
  Object.assign(u,{x:50-d,y:50,revealed:10})
  Object.assign(h,{x:50,y:50,revealed:10,common:'flash'})
  return {g,h,u,step:()=>g.tick(1/30)}
}

test('Flash checks the live contact of each melee attacker on either side of its lock',()=>{
  for(const pick of heroes.filter(a=>!a.ranged||a.id===537))for(const speed of [0,200]){
    for(const clear of [true,false]){
      const {g,h,u,step}=meleeScene(pick.id)
      u.bonus.speed=speed
      g.attack(u,h)
      const {hp,x,y}=h,seed=g.seed,charge=u.critCharge
      const direction={x:clear?1:-1,y:0}
      const dest=flashLanding(h,direction)
      const cue=flashThreat(g,dest)
      assert.equal(cue?.label,clear?'Clears melee':'In melee reach',pick.name)
      assert.equal(cue.clear,clear)
      assert.equal(landingGuide(g,dest).state,clear?'clear':'danger')
      assert.deepEqual([h.hp,h.x,h.y,g.seed,u.critCharge],[hp,x,y,seed,charge])
      assert.ok(g.units.includes(h))
      assert.ok(g.useCommon(h,direction))
      while(g.time<cue.at){
        assert.equal(h.hp,hp)
        step()
      }
      assert.equal(g.time,cue.at)
      assert.equal(h.hp===hp,clear,pick.name)
    }
  }
})

test('Flash checks secondary melee hits against the original victim, attack heading and life',()=>{
  for(const id of [105,117,123,167,193,537]){
    const {g,h,u,step}=meleeScene(id)
    h.y=55
    const minion=Object.assign(g.add(0,'minion',{x:50,y:50},2000,0,1),{stun:5,lane:0})
    if(id===117)u.hammer=1
    g.attack(u,minion)
    u.face={x:-1,y:0}
    const dest=flashLanding(h,north)
    const hit=flashThreat(g,dest)
    assert.equal(hit?.clear,false,id)
    minion.life++
    assert.equal(flashThreat(g,dest),undefined)
    minion.life--
    assert.ok(g.useCommon(h,north))
    const hp=h.hp
    while(g.time<hit.at){assert.equal(h.hp,hp);step()}
    assert.ok(h.hp<hp,id)
  }
})

test('melee landing warnings respect sight, physical immunity, cast interruption and settings',()=>{
  const {g,h,u}=meleeScene(123)
  const dest=flashLanding(h,{x:-1,y:0})
  g.attack(u,h)
  h.immune=2
  assert.equal(flashThreat(g,dest),undefined)
  u.enchant=2
  assert.equal(flashThreat(g,dest).clear,false)
  for(const [obj,key,value] of [[g.settings,'shotWarnings',false],[h,'invulnerable',3],[u,'stun',2],[h,'life',h.life+1]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(flashThreat(g,dest),undefined,key)
    obj[key]=old
  }
  Object.assign(u,{revealed:0,hiddenUntil:2})
  assert.equal(flashThreat(g,dest),undefined)
})

test('Flash measures an empowered strike from its landing and keeps Ying’s spent contacts spent',()=>{
  for(const id of [166,167,193,129]){
    const {g,h,u,step}=meleeScene(id,id===129?5:6)
    u[id===166?'charge':'empowered']=2
    g.attack(u,h)
    const point=flashLanding(h,{x:1,y:0})
    const plan=flashThreat(g,point)
    assert.equal(plan?.clear,true,id)
    assert.ok(g.useCommon(h,point.face))
    const hp=h.hp
    for(let n=0;n<25;n++)step()
    assert.equal(h.hp,hp,id)
  }
  const {g,h,u,step}=meleeScene(538)
  Object.assign(u,{willUntil:3,stacks:1})
  g.attack(u,h)
  const hp=h.hp
  while(h.hp===hp&&g.time<1)step()
  assert.ok(h.hp<hp)
  const point=flashLanding(h,south)
  const cue=flashThreat(g,point)
  assert.equal(cue?.clear,true)
  assert.ok(cue.at>g.time+1/30)
  const left=h.hp
  while(g.time<cue.at){assert.equal(h.hp,left);step()}
  assert.ok(h.hp<left)
})

test('Robo Smash and the Overcharge slam use their distinct contact areas and can be blocked',()=>{
  for(const claw of [true,false])for(const clear of [true,false]){
    const {g,h,u,step}=meleeScene(114)
    u.ranks=[1,1,1]
    assert.ok(g.cast(u,claw?1:0,{x:1,y:0}))
    if(!claw)g.attack(u,h)
    if(!clear)h.y+=4
    const point=flashLanding(h,clear?south:north)
    const cue=flashThreat(g,point)
    assert.equal(cue?.label,(clear?'Clears ':'In ')+(claw?'Robo Smash':'slam'))
    assert.equal(cue.at,claw?.3:.5)
    for(const field of ['shroud','immune','invulnerable']){
      h[field]=1
      assert.equal(flashThreat(g,point),undefined)
      h[field]=0
    }
    const hp=h.hp
    assert.ok(g.useCommon(h,point.face))
    while(g.time<cue.at){assert.equal(h.hp,hp);step()}
    assert.equal(h.hp===hp,clear)
    assert.equal(h.stun>g.time,!clear)
  }
})

test('a Shroud on a simultaneous slam and spin still leaves the next pulse dangerous',()=>{
  const {g,h,u,step}=meleeScene(114)
  u.ranks=[1,1,1]
  assert.ok(g.cast(u,2))
  for(let n=0;n<18;n++)step()
  assert.ok(g.cast(u,0))
  g.attack(u,h)
  assert.ok(u.mechJump&&u.mechSpin)
  h.y+=4
  h.shroud=2
  const dest=flashLanding(h,north)
  assert.deepEqual(flashThreat(g,dest),{label:'In spin',at:1.6,clear:false})
  assert.equal(h.shroud,2)
  assert.ok(g.useCommon(h,north))
  while(g.time<1.1)step()
  assert.equal(h.shroud,0)
  const left=h.hp+h.shield
  while(g.time<1.6){assert.equal(h.hp+h.shield,left);step()}
  assert.ok(h.hp+h.shield<left)
})

test('Flash shows the remaining spear passes from Ying’s visible movement',()=>{
  for(const [stacks,tick,label] of [[1,16,'In Peacemaker ×2'],[2,26,'In Devastation']]){
    const {g,u,h,step}=meleeScene(538)
    Object.assign(u,{stacks,willUntil:3,baseSpeed:0})
    g.attack(u,h)
    const point=flashLanding(h,south)
    const track=u.observed={x:u.x,y:u.y,dx:0,dy:1,speed:3,at:g.time,life:u.life}
    const cue=flashThreat(g,point)
    assert.equal(cue.label,label)
    assert.equal(cue.at,tick/30)
    assert.ok(landingGuide(g,point).labels.includes(label+' · '+impactCountdown(cue.at,g.time)))
    track.at=-1
    assert.equal(flashThreat(g,point).label,stacks===1?'Clears Peacemaker':'Clears Devastation')
    track.at=g.time
    assert.ok(g.useCommon(h,south))
    const hp=h.hp
    for(let n=1;n<tick;n++){step();u.y+=.1}
    assert.equal(h.hp,hp)
    step()
    assert.ok(h.hp<hp)
  }
})

test('a Flash warning counts only spear passes after immunity ends',()=>{
  const {g,u,h,step}=meleeScene(538,3.2)
  Object.assign(u,{stacks:1,willUntil:3,baseSpeed:0})
  g.attack(u,h)
  step()
  const inside=flashLanding(h,{x:-1,y:0})
  assert.equal(flashThreat(g,inside).label,'In Peacemaker ×3')
  h.immune=.5
  const cue=flashThreat(g,inside)
  assert.equal(cue.label,'In Peacemaker ×2')
  assert.equal(cue.at,.5)
  h.immune=1
  assert.equal(flashThreat(g,inside),undefined)
})

function thunderScene(y,enhanced,legacy,relay=false){
  const scene=meleeScene(537,7),{g,h,u}=scene
  function ally(y,i){
    const a=g.makeHero(hero(117),h.team,i)
    Object.assign(a,{x:49,y,revealed:10})
    g.units.push(a)
    g.heroes.push(a)
    return a
  }
  const v=ally(50,1)
  if(relay)ally(51,2)
  h.y=y
  Object.assign(u,{baseSpeed:0,thunderHit:enhanced?3:0,legacyUntil:legacy?3:0})
  g.attack(u,v)
  return scene
}

test('Flash checks both sides of the visible lightning wave and preserves its hit list',()=>{
  for(const clear of [false,true]){
    const {g,h,step}=thunderScene(clear?50:54,true,false)
    const dir=clear?south:north,point=flashLanding(h,dir)
    for(let i=0;i<7;i++)step()
    assert.equal(flashThreat(g,point),undefined)
    step()
    const wave=g.thunderWaves[0],seen=[...wave.seen],age=wave.age
    const cue=flashThreat(g,point)
    assert.equal(cue.label,clear?'Clears lightning wave':'In lightning wave')
    assert.equal(cue.at,12/30)
    assert.equal(wave.age,age)
    assert.deepEqual([...wave.seen],seen)
    assert.ok(g.useCommon(h,dir))
    const hp=h.hp
    while(g.time<cue.at){assert.equal(h.hp,hp);step()}
    assert.equal(h.hp===hp,clear)
    if(!clear){
      assert.ok(wave.seen.has(h))
      assert.equal(flashThreat(g,flashLanding(h,south)),undefined)
    }
  }
})

test('Flash warns on entry into the stopped Wish wave only while a contact tick remains',()=>{
  for(const ticks of [17,22]){
    const {g,h,step}=thunderScene(54,true,false)
    for(let i=0;i<ticks;i++)step()
    const wave=g.thunderWaves[0],before=h.hp,point=flashLanding(h,north)
    assert.ok(wave.age>266&&wave.age<566)
    const cue=flashThreat(g,point)
    if(ticks===17){
      assert.equal(cue.label,'In lightning wave')
      assert.equal(cue.at,18/30)
    }else assert.equal(cue,undefined)
    assert.ok(!wave.seen.has(h))
    assert.ok(g.useCommon(h,north))
    step()
    assert.equal(h.hp<before,ticks===17)
    assert.equal(wave.seen.has(h),ticks===17)
  }
})

test('escaping the wave still warns about a later physical Legacy bounce',()=>{
  const {g,h,step}=thunderScene(50,true,true)
  for(let i=0;i<8;i++)step()
  const point=flashLanding(h,south)
  h.immune=1
  assert.equal(flashThreat(g,point).label,'Clears lightning wave')
  h.immune=0
  h.shroud=1
  const cue=flashThreat(g,point)
  assert.deepEqual(cue,{label:'In Echo chain',at:14/30,clear:false})
  assert.deepEqual(landingGuide(g,point).labels,['In Echo chain · '+impactCountdown(cue.at,g.time)])
  assert.ok(g.useCommon(h,south))
  const hp=h.hp
  while(g.time<cue.at){assert.equal(h.hp,hp);step()}
  assert.ok(h.hp<hp)
})

test('Flash reevaluates queued Echo links after the main bolt and never revisits a struck hero',()=>{
  for(const clear of [false,true]){
    const {g,h,u,step}=thunderScene(clear?55:58,false,true,true)
    const dir=clear?south:north,point=flashLanding(h,dir)
    for(let i=0;i<7;i++)step()
    const before=flashThreat(g,point)
    step()
    assert.equal(g.shots.some(s=>s.thunder),false)
    const job=g.queue.find(j=>j.fn.echo),seen=job.fn.echo.seen
    assert.equal(seen.size,2)
    h.untargetableUntil=10/30
    const cue=flashThreat(g,point)
    assert.deepEqual(cue,before)
    assert.deepEqual(cue,{label:clear?'Clears Echo':'In Echo chain',at:10/30,clear})
    assert.equal(seen.size,2)
    h.untargetableUntil=11/30
    assert.equal(flashThreat(g,point),undefined)
    h.untargetableUntil=0
    u.life++
    assert.equal(flashThreat(g,point),undefined)
    u.life--
    assert.ok(g.useCommon(h,dir))
    const hp=h.hp
    while(g.time<cue.at){assert.equal(h.hp,hp);step()}
    assert.equal(h.hp===hp,clear)
    if(!clear){
      assert.ok(seen.has(h))
      assert.equal(flashThreat(g,flashLanding(h,south)),undefined)
    }
  }
})

test('a released Devara bolt follows Flash and keeps its primary out of the wave and Echo',()=>{
  for(const enhanced of [false,true]){
    const {g,u,h,step}=meleeScene(537,7)
    Object.assign(u,{baseSpeed:0,legacyUntil:enhanced?3:0,thunderHit:enhanced?3:0})
    g.attack(u,h)
    for(let i=0;i<9;i++)step()
    const point=flashLanding(h,south)
    const cue=flashThreat(g,point)
    assert.equal(cue.label,'Still targeted')
    assert.ok(cue.locked)
    assert.deepEqual(landingGuide(g,point).labels,['Still targeted'])
    h.immune=1
    assert.equal(!!flashThreat(g,point),enhanced)
    h.immune=0
    h.invulnerable=1
    assert.equal(flashThreat(g,point),undefined)
    h.invulnerable=0
    assert.ok(g.useCommon(h,south))
    const hp=h.hp
    while(g.time<cue.at){assert.equal(h.hp,hp);step()}
    assert.ok(h.hp<hp)
  }
})

test('lightning landing checks honor team vision, warning settings and Recall cancellation',()=>{
  const {g,h,u,step}=thunderScene(56,false,true)
  for(let i=0;i<6;i++)step()
  const point=flashLanding(h,north)
  h.recall=g.time+.025
  assert.equal(flashThreat(g,point).label,'In Echo chain')
  g.settings.shotWarnings=false
  assert.equal(flashThreat(g,point),undefined)
  assert.equal(flashThreat(g,point,h).label,'In Echo chain')
  g.settings.shotWarnings=true
  Object.assign(u,{revealed:0,hiddenUntil:2})
  assert.equal(flashThreat(g,point),undefined)
  u.revealed=10
  h.y=52
  assert.equal(flashThreat(g,flashLanding(h,south)),undefined)
  h.recall=0
  assert.equal(flashThreat(g,flashLanding(h,south)).label,'Clears Echo')
})
