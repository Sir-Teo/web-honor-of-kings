import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {farmCamp} from '../web/bot-lane.js'
import {passiveGold} from '../web/economy.js'
import {riverArrival} from '../web/waves.js'

function fixture(team=0){
  const g=new Match(heroes.find(h=>h.id===166))
  g.time=241
  g.wave=274
  const farm=g.heroes.find(h=>h.team===team&&h.hero.lane==='Farm Lane')
  const tower=g.defenses.find(t=>t.team===team&&t.lane===2&&t.tier===3)
  const jungler=g.heroes.find(h=>h.team===team&&h.hero.lane==='Jungle')
  Object.assign(farm,{x:tower.x,y:tower.y})
  const camp=g.camps.find(c=>c.side===team&&c.buff===(team?'spiketail':'firebeak'))
  // Move a few steps toward the camp so it is in personal sight.
  farm.x+=(camp.x-farm.x)*.2
  farm.y+=(camp.y-farm.y)*.2
  g.golem(camp,0)
  assert.equal(farmCamp(g,farm)?.buff,camp.buff)
  return {g,farm,camp,tower,jungler}
}

test('Farm Lane leaves the opening clear and occupied or resetting camps alone',()=>{
  const {g,farm,camp,jungler}=fixture()
  g.time=239
  assert.equal(farmCamp(g,farm),undefined)
  g.time=241
  for(const [key,value] of [['returning',true],['aggro',jungler],['hp',0]]){
    const prev=camp[key]
    camp[key]=value
    assert.equal(farmCamp(g,farm),undefined,key)
    camp[key]=prev
  }
  jungler.camp=camp
  assert.equal(farmCamp(g,farm),undefined)
  jungler.camp=null
  Object.assign(jungler,{x:camp.x+8,y:camp.y})
  assert.equal(farmCamp(g,farm),undefined)
})

test('Farm Lane respects wave timing, fog, combat and visible reinforcements',()=>{
  for(const team of [0,1]){
    const {g,farm,camp,tower}=fixture(team)
    g.time=riverArrival(1-team,2,241)-6
    assert.equal(farmCamp(g,farm),undefined)
    camp.aggro=farm
    assert.equal(farmCamp(g,farm)?.buff,camp.buff)
    const m=g.add(1-team,'minion',tower,900,45,2)
    m.lane=2
    g.concealed=v=>v===m
    assert.equal(farmCamp(g,farm)?.buff,camp.buff)
    g.concealed=()=>false
    assert.equal(farmCamp(g,farm),undefined)
    m.hp=0
    const enemy=g.heroes.find(h=>h.team!==team)
    Object.assign(enemy,{x:camp.x,y:camp.y})
    assert.equal(farmCamp(g,farm),undefined)
    g.concealed=v=>v===enemy
    assert.equal(farmCamp(g,farm)?.buff,camp.buff)
    farm.heroCombat=g.time-1
    assert.equal(farmCamp(g,farm),undefined)
  }
})

test('each marksman approaches and clears its home camp with regular attacks and normal rewards',()=>{
  for(const team of [0,1]){
    const {g,farm,camp}=fixture(team)
    g.wave=Infinity
    g.falcon.deadUntil=Infinity
    const bot=g.bot.bind(g)
    g.bot=(h,dt)=>{if(h===farm)bot(h,dt)}
    Object.assign(farm,{level:10,ranks:[5,3,2],atk:550,nextShop:Infinity})
    const initial=farm.gold
    for(let i=0;i<600&&camp.hp;i++)g.tick(1/30)
    assert.equal(camp.life,2,camp.buff)
    assert.ok(farm.gold>initial+passiveGold(241,g.time))
    assert.ok(!farm.camp)
    assert.ok(g.camps.filter(c=>c.side===team&&c!==camp).every(c=>c.hp===c.max))
  }
})
