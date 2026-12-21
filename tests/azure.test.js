import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,refreshGear} from '../web/equipment.js'
import {cooldownFactor} from '../web/skill-cooldown.js'
import {statusList} from '../web/status-list.js'
import {liveSkillRanks} from '../web/skill-details.js'

const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-8,value+' vs '+expected)
const detail=g=>statusList(g).find(x=>x.key==='azure')?.detail
function play(id,gear=[]){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  u.bag=gear.map(indexOf)
  refreshGear(u)
  u.azure=70
  return g
}

test('Azure adds 20 percentage points before the shared cap on actual casts and rank previews',()=>{
  for(const [bag,factor,gain] of [[[],.8,20],[[1423],.65,20],[[1423,1214],.6,17.5],[[1423,1336,1218],.6,0]]){
    const g=play(142,bag),u=g.player,base=u.hero.skills[0][1]
    near(g.cooldown(u,0),base*factor)
    near(liveSkillRanks(g,0)[0].cooldown,base*factor)
    assert.ok(detail(g).includes('Effective bonus +'+gain+'%'),detail(g))
    assert.ok(g.cast(u,0))
    near(u.cd[0],base*factor)
    near(u.cdDuration[0],base*factor)
  }
})

test('Time Flux, Arcana and Agility use the same budget as Azure',()=>{
  const g=play(118),u=g.player
  u.ranks[1]=1
  u.arcanaStats={cdr:10}
  refreshGear(u)
  near(cooldownFactor(u),.825)
  near(cooldownFactor(u,g.time),.625)
  u.auraSpeed=10
  near(cooldownFactor(u,g.time),.6)
  near(cooldownFactor(u),.75)
  assert.match(detail(g),/Effective bonus \+15% · 40% total/)
})

test('expiry on a rounded simulation step changes future casts only',()=>{
  const g=play(142,[1423]),u=g.player
  u.azure=1
  assert.match(detail(g),/19\.2 extra mana per second/)
  assert.ok(g.cast(u,0))
  const cooldown=u.cd[0]
  for(let i=0;i<30;i++)g.time+=1/30
  assert.equal(detail(g),undefined)
  near(g.cooldown(u,0),u.hero.skills[0][1]*.85)
  assert.equal(u.cd[0],cooldown)
  assert.equal(u.cdDuration[0],cooldown)
})

test('heroes without mana still see the cooldown benefit',()=>{
  const g=play(105)
  assert.equal(g.player.maxMana,0)
  assert.match(detail(g),/20% total/)
  assert.doesNotMatch(detail(g),/mana/)
})
