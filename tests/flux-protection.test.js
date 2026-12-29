import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {healAim} from '../web/heal-aim.js'
import {teamAid} from '../web/team-aid.js'
import {advanceTime,tickRate} from '../web/match-clock.js'

// Give each committed tower bolt one tick of travel after its release.
// Suppress new attacks while the two-second recovery resolves.
function towerFlux(state,shots=[[6,800]]){
  const g=new Match(heroes.find(h=>h.id===118))
  g.time=90
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const u=Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],common:'flash',nextShop:200})
  const h=Object.assign(g.heroes.find(e=>e.team===u.team&&e.hero.id===169),
    {x:55,y:50,hp:500,max:4000,nextShop:200,...state})
  const tower=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
  Object.assign(tower,{x:61,y:50})
  for(const [tick,damage] of shots){
    tower.next=tower.busy=0
    g.attack(tower,h)
    Object.assign(g.shots.at(-1),{x:h.x+1,y:h.y,speed:tickRate,damage,flyAt:advanceTime(g.time,(tick-1)/tickRate)})
  }
  const snapshot=()=>[g.seed,h.hp,h.shield,h.rescue,h.iceBarrier,h.lightShield,h.manaShield,
    h.manaShieldReady,h.invulnerable,h.curtainReady,h.revives,h.flux]
  const before=snapshot()
  const preview=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
  const plan=teamAid(g,u)
  assert.deepEqual(snapshot(),before)
  assert.ok(g.cast(u,1))
  const flux=h.flux
  for(let n=0;n<2*tickRate;n++)g.tick(1/tickRate)
  const actual=Math.round(u.healing)
  assert.equal(preview.amount,actual)
  if(actual){
    assert.equal(plan?.skill,'Time Flux')
    assert.equal(plan.target,h)
    assert.equal(plan.recovery,actual)
  }else assert.equal(plan,undefined)
  return {h,actual,loss:flux.damage}
}

test('Time Flux restores only HP paid before Destiny saves the last point',()=>{
  for(const [state,expected] of [[{},125],[{imperil:93},81],[{defenseItems:new Set([1334])},181]]){
    const {h,actual,loss}=towerFlux({weapons:new Set([1127]),curtainReady:90.2,shield:100,shieldUntil:91,...state})
    assert.equal(loss,499)
    assert.equal(actual,expected)
    assert.equal(h.curtainAt,90.2)
  }
})

test('a second tower hit can end Time Flux after the Destiny guard expires',()=>{
  for(const tick of [1,23,24]){
    const {h,actual,loss}=towerFlux({weapons:new Set([1127])},[[1,800],[tick,800]])
    assert.equal(actual,tick===24?0:125)
    assert.equal(loss,tick===24?500:499)
    assert.equal(!h.hp,tick===24)
  }
})

test('Sanctuary starts a new life without Flux, while a ready Destiny saves the original one',()=>{
  for(const ready of [false,true]){
    const {h,actual}=towerFlux({defenseItems:new Set([1337]),weapons:new Set([1127]),curtainReady:ready?0:91})
    assert.equal(actual,ready?125:0)
    assert.equal(!!h.sanctuary,!ready)
    assert.ok(!h.flux)
  }
})

test('Time Flux excludes layered absorption and spends a triggered Mana Shield on later hits',()=>{
  const layers={rescue:100,rescueUntil:91,iceBarrier:100,iceUntil:91,lightShield:100,lightUntil:91,shieldUntil:91}
  for(const shield of [100,500]){
    const {actual,loss}=towerFlux({...layers,shield})
    assert.equal(loss,500-shield)
    assert.equal(actual,loss/4)
  }
  const {h,actual,loss}=towerFlux({hp:1300,magicItems:new Set([1227])},[[1,800],[23,800]])
  assert.ok(h.manaShieldReady>92)
  assert.equal(loss,1100)
  assert.equal(actual,275)
})
