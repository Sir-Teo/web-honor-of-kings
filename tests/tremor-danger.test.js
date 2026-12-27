import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {groundWarning,spellLanding,walkBudget} from '../web/ground-danger.js'
import {landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {incomingHits,projectIncoming} from '../web/team-aid.js'
import {evadeSpell} from '../web/bot-combat.js'
import {dist} from '../web/kits.js'
import {visibleWarning} from '../web/vision.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const {contacts,radius}=lianPoActions.tremor
const ticks=contacts.map(t=>Math.ceil(t*30/1000))
function scene(d=0,id=166,jump=0){
  const g=new Match(hero(id),{autoAttack:false},null,heroes,null,'Standard',null,hero(105))
  const [u,a]=g.heroes
  Object.assign(a,{x:50,y:48,revealed:60,nextShop:100})
  Object.assign(u,{x:50+d,y:48,common:'flash',nextShop:100})
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(a,2,{...east,distance:jump}))
  function step(n=1){while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

test('one active ring at a time, including when two committed fists are in the defense window',()=>{
  const {g,u,a,step}=scene()
  assert.deepEqual(ticks,[23,36,77])
  for(let i=0;i<3;i++){
    const {zone,at}=groundWarning(g)
    assert.equal(zone.index,i)
    assert.equal(zone.radius,radius/1000)
    assert.equal(at,ticks[i]/30)
    assert.deepEqual(g.warnings.filter(w=>visibleWarning(g,w,u)),[zone])
    step(ticks[i]-(ticks[i-1]||0)-1)
    const hits=incomingHits(g,u)
    assert.deepEqual(hits.map(h=>h.at),i?[at]:[at,ticks[1]/30])
    const [first]=hits
    assert.equal(first.source,zone.strike)
    assert.equal(first.magic,false)
    assert.equal(first.stun,i===2)
    assert.equal(first.power,200*(i+1)+(i===2?u.max*.1:0))
    const [{hp}]=projectIncoming(g,u,hits)
    step()
    assert.equal(u.hp,hp)
    assert.equal(u.stun>g.time,i===2)
  }
  assert.equal(a.tremor,null)
  assert.equal(groundWarning(g),undefined)
  assert.equal(g.warnings.length,0)
})

test('the jump goal and a later mid-Ram contact predict the actual centers without advancing the caster',()=>{
  const {g,u,a,step}=scene(7,166,4)
  const initial=groundWarning(g)
  assert.equal(initial.zone.x,a.tremor.goal.x)
  assert.equal(a.x,50)
  step(23)
  assert.equal(a.x,initial.zone.x)
  step(8)
  assert.ok(g.cast(a,0,east))
  const {zone}=groundWarning(g)
  const x=zone.x
  assert.ok(x>a.x&&x<a.sweepDash.to.x)
  assert.equal(zone.drift,0)
  assert.equal(incomingHits(g,u).find(h=>h.source===zone.strike).attackPoint.x,x)
  assert.equal(a.sweepDash.seen.size,0)
  step(5)
  assert.equal(a.x,x)
})

test('start moving through both slows when the first hit cannot be avoided',()=>{
  const {g,u,a,step}=scene()
  const seed=g.seed
  const {exit,zone}=groundWarning(g)
  assert.ok(exit.prep&&exit.partial)
  const distance=walkBudget(g,u,exit,77/30,0,zone)
  assert.equal(zone.seen.size,0)
  assert.equal(g.seed,seed)
  assert.ok(!u.slamSlow)
  const origin={x:u.x,y:u.y}
  g.input.move=exit
  step(76)
  assert.ok(Math.abs(dist(u,origin)-distance)<1e-7)
  step()
  assert.equal(u.taken,600)
  assert.ok(dist(a,u)>5&&!u.stun)
})

test('a bot reacts once to the visible windup, keeps walking between hits and avoids the launch',()=>{
  const {g,u,a,step}=scene()
  for(let i=0;i<77;i++){
    const walks=evadeSpell(g,u,1/30)
    if(i<=5||i===23||i===36)assert.equal(walks,i>=5)
    step()
  }
  assert.ok(dist(a,u)>5)
  assert.equal(u.taken,600)
  assert.ok(!u.stun)
})

test('Flash distinguishes entry, exact rim, bonus damage, steering risk and a clear landing',()=>{
  for(const [d,n,v,state,label,damage,bonus] of [
    [6,22,west,'danger','Tremor 1/3 · Hit · 0.03s',200],
    [1,22,east,'danger','Tremor 1/3 · Hit',200],
    [0,22,east,'partial','Tremor 1/3 · Edge',250,100],
    [1.4,23,east,'partial','Turn risk 2/3',400],
    [2.7,23,east,'clear','Clears Tremor 2/3',0],
    [3.5,36,east,'clear','Clears Launch 3/3',0]
  ]){
    const {g,u,a,step}=scene(d)
    step(n)
    if(bonus)a.bonus.attack=bonus
    const point=flashLanding(u,v),guide=landingGuide(g,point)
    assert.equal(!!groundWarning(g,point).landingOnly,d>5)
    assert.equal(guide.state,state)
    assert.deepEqual(guide.labels,[label])
    const taken=u.taken
    assert.ok(g.useCommon(u,v))
    step(ticks.find(t=>t>n)-n)
    assert.equal(u.taken-taken,damage)
  }
})

test('physical immunity leaves control, and control immunity alone leaves damage',()=>{
  for(const [n,physical,control,name] of [
    [22,true,false,'Slow 1/3'],[76,true,false,'Launch 3/3'],
    [76,false,true,'Tremor 3/3'],[76,true,true,undefined]
  ]){
    const {g,u,step}=scene()
    step(n)
    if(physical)u.immune=3
    if(control)u.indomitable=3
    assert.equal(groundWarning(g)?.name,name)
    const hp=u.hp
    step()
    assert.equal(u.hp===hp,physical)
    assert.equal(n===22?u.slamSlow>g.time:u.stun>g.time,!control)
  }
})

test('an intervening Burst Ram launch can cut off an otherwise reachable walking exit',()=>{
  for(const protectedFromLaunch of [false,true]){
    const {g,u,a,step}=scene(3)
    step(36)
    if(protectedFromLaunch)u.indomitable=3
    assert.ok(g.cast(a,0,east))
    const {exit}=groundWarning(g)
    assert.equal(!!exit,protectedFromLaunch)
    g.input.move=exit||west
    step(5)
    assert.equal(u.stun>g.time,!protectedFromLaunch)
    step(35)
    const hp=u.hp
    step()
    assert.equal(u.hp===hp,protectedFromLaunch)
  }
})

test('Ram can spend Shroud before the next fist but the temporary guard can still cover both',()=>{
  for(const n of [26,31]){
    const {g,u,a,step}=scene(.6,167)
    step(n)
    u.shroud=4
    assert.ok(g.cast(a,0,east))
    assert.equal(groundWarning(g)?.name,n===26?'Tremor 2/3':undefined)
    assert.equal(u.shroud,4)
    step(36-n)
    assert.equal(u.shroud,0)
    assert.equal(u.slamRate,n===26?.3:.15)
  }
})

test('disabling warnings, an earlier recall or lost vision suppresses the relevant cues',()=>{
  const {g,u,a}=scene(2)
  g.settings.shotWarnings=false
  assert.equal(groundWarning(g),undefined)
  assert.equal(spellLanding(g,a),undefined)
  g.settings.shotWarnings=true
  u.recall=.5
  assert.equal(groundWarning(g),undefined)
  assert.ok(spellLanding(g,a))
  u.recall=0
  g.concealed=e=>e===a
  assert.equal(groundWarning(g),undefined)
  assert.equal(spellLanding(g,a),undefined)
  assert.ok(!incomingHits(g,u)?.length)
  g.concealed=()=>false
  assert.ok(groundWarning(g))
  a.life++
  assert.equal(groundWarning(g),undefined)
  assert.ok(!incomingHits(g,u)?.length)
})

if(process.env.TREMOR_SWEEP==='1')test('green walking and Flash directions clear the next hit under live pursuit',()=>{
  const checks=[0,0,0]
  for(let n=0;n<77;n++)for(const d of [0,1,1.5,2,2.5,3,3.5,4,4.5,4.9,5.2,5.6]){
    for(const blink of [false,true]){
      const {g,u,step}=scene(d)
      step(n)
      const w=groundWarning(g)
      if(!w)continue
      const before=u.taken
      if(blink){
        if(!spellLanding(g,flashLanding(u,east))?.clear)continue
        assert.ok(g.useCommon(u,east))
      }else{
        if(!w.exit||w.exit.partial)continue
        g.input.move=w.exit
      }
      checks[w.zone.index]++
      step(ticks[w.zone.index]-n)
      assert.equal(u.taken,before,JSON.stringify({n,d,blink}))
    }
  }
  assert.ok(checks.every(n=>n>20))
})
