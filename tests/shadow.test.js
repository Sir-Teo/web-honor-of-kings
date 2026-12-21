import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,lanes} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {summon,onPath,advanceFlight} from '../web/shadow.js'

function setup(team=0){
  const g=new Match(heroes[0])
  g.bot=()=>{};g.wave=Infinity
  g.time=600;g.tick(.01)
  const u=team?g.heroes[5]:g.player,b=g.bosses[0]
  assert.equal(summon(g,u,1),false)
  g.hurt(u,b,b.max*2)
  assert.equal(g.vanguards[team],2)
  assert.equal(u.summonAt,g.time)
  assert.equal(u.summonUntil,g.time+60)
  return {g,u}
}

test('only the final hitter gets one extra Shadow Vanguard on a valid lane',()=>{
  const {g,u}=setup()
  assert.equal(summon(g,g.heroes[1],0),false)
  for(const n of [-1,3,1.5,undefined])assert.equal(summon(g,u,n),false)
  const d=summon(g,u,2)
  assert.equal(d.lane,2)
  assert.equal(summon(g,u,1),false)
  assert.equal(g.vanguards[0],2)
  g.spawnWave()
  const normal=g.units.find(v=>v.vanguard&&!v.shadowVanguard)
  assert.ok(d.hp>normal.hp&&d.interval<normal.interval)
})

test('sweep hits minions once, splits bonus gold across teammates and stops at a live tower',()=>{
  for(const team of [0,1])for(const lane of [0,1,2]){
    const {g,u}=setup(team)
    const d=summon(g,u,lane),point=lanes[lane][4]
    const victim=g.add(1-team,'minion',point,1000,1,1)
    const other=g.add(1-team,'minion',point,12000,1,1)
    const ally=g.add(team,'minion',point,1000,1,1)
    const gold=g.heroes.map(h=>h.gold)
    advanceFlight(g,d,15)
    assert.equal(victim.hp,0)
    assert.equal(other.hp,2000)
    assert.equal(ally.hp,1000)
    assert.equal(d.flight,null)
    assert.equal(d.step,team?3:5)
    const coins=g.fx.filter(f=>f.fly)
    assert.equal(coins.length,team===0?1:0)
    if(!team){
      assert.equal(coins[0].curve,'sharedGold')
      assert.equal(coins[0].text,'+'+(Math.floor(g.player.gold)-Math.floor(gold[0]))+'g')
    }
    g.heroes.forEach((h,i)=>assert.equal(h.gold,gold[i]+(h.team===team?58*1.5/5:0)))
  }
})

test('automatic deployment uses the closest lane on death or expiry and bots use the reward',()=>{
  for(const event of ['death','expiry','bot']){
    const {g,u}=setup(event==='bot'?1:0)
    Object.assign(u,{x:4,y:42})
    if(event==='death')g.hurt(g.heroes[5],u,50000,false,true)
    else{
      g.time=u.summonUntil-(event==='bot'?57:0)
      g.tick(.01)
    }
    assert.equal(u.summonUntil,0)
    assert.equal(g.paths[u.team].lane,0)
    assert.equal(g.units.filter(v=>v.shadowVanguard).length,1)
  }
})

test('only the traveled corridor buffs friendly heroes and ordinary Vanguards for 60 seconds',()=>{
  const {g,u}=setup(),d=summon(g,u,1)
  Object.assign(u,{x:50,y:50})
  assert.ok(!onPath(g,u))
  advanceFlight(g,d,8)
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:50,y:50})
  assert.ok(onPath(g,u)&&!onPath(g,enemy))
  assert.ok(onPath(g,{...u,hero:null,vanguard:true}))
  assert.ok(!onPath(g,{...u,hero:null}))
  const before=u.hp
  g.hurt(enemy,u,100)
  assert.equal(u.hp,before-90)
  const tower=g.defenses.find(v=>v.team===1&&v.lane===1&&v.tier===3)
  Object.assign(u,{x:54,y:46})
  assert.ok(onPath(g,u))
  g.hurt(u,tower,1000)
  assert.equal(tower.max-tower.hp,1045)
  Object.assign(u,{x:60,y:50})
  assert.ok(!onPath(g,u))
  g.time+=60;g.tick(.01)
  assert.equal(g.paths[0],null)
})
