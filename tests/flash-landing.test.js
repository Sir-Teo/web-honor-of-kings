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
  assert.deepEqual(landingGuide(g,point).labels,['In Prison'])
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
