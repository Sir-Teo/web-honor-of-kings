import {advanceTime} from '../web/match-clock.js'
import {clearControl} from '../web/kits.js'
import {controlStatus} from '../web/control.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,lanes} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {summon,onPath,advanceFlight,vanguardPlan} from '../web/shadow.js'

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
    g.heroes.forEach((h,i)=>assert.equal(h.gold,gold[i]+(h.team===team?57*1.5/5:0)))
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
  assert.equal(tower.max-tower.hp,1045*.75)
  Object.assign(u,{x:60,y:50})
  assert.ok(!onPath(g,u))
  g.time+=60;g.tick(.01)
  assert.equal(g.paths[0],null)
})

test('all 24 previews match the tick and exact path of first contact, without mutating the match',()=>{
  for(const team of [0,1])for(const lane of [0,1,2])for(const tier of [3,2,1,0]){
    const {g,u}=setup(team)
    const defenders=g.defenses.filter(v=>v.team!==team&&v.lane===lane)
    vanguardPlan(g,u)
    for(const v of defenders)if(v.tier>tier)v.hp=0
    const initial=[g.units.length,g.objectives.length,u.summonUntil,g.seed]
    const route=vanguardPlan(g,u).options[lane]
    assert.equal(route.target.tier??0,tier)
    assert.deepEqual(g.paths,[null,null])
    assert.deepEqual([g.units.length,g.objectives.length,u.summonUntil,g.seed],initial)
    const d=summon(g,u,lane)
    let ticks=0
    while(d.flight&&ticks<500){advanceFlight(g,d,1/30);ticks++}
    assert.equal(ticks/30,route.seconds)
    assert.deepEqual(g.paths[team].points,route.points)
    assert.ok(Math.hypot(route.target.x-d.x,route.target.y-d.y)<=d.range)
  }
})

test('the recommendation follows current vision, allied backup and wounded towers',()=>{
  const {g,u}=setup()
  Object.assign(u,{x:4,y:42})
  const best=()=>vanguardPlan(g,u).best
  const target=vanguardPlan(g,u).options[2].target
  const m=g.add(1,'minion',lanes[2][4],1000,1,1)
  assert.equal(g.concealed(m,0),true)
  assert.equal(best().lane,0)
  assert.equal(vanguardPlan(g,u).options[2].wave,0)
  m.revealed=g.time+1
  assert.equal(best().lane,2)
  assert.equal(best().wave,1)
  const guard=g.heroes[5]
  Object.assign(guard,{x:target.x,y:target.y})
  assert.equal(g.concealed(guard,0),true)
  assert.equal(best().lane,2)
  guard.revealed=g.time+1
  assert.equal(best().lane,0)
  Object.assign(g.heroes[1],{x:target.x,y:target.y})
  assert.equal(best().lane,2)
  const mid=vanguardPlan(g,u).options[1].target
  mid.hp=mid.max/2
  assert.equal(best().lane,1)
  assert.equal(best().health,50)
})

test('bots prefer a clear approach to the crystal but intercept visible base sieges first',()=>{
  for(const team of [0,1])for(const urgent of [true,false]){
    const {g,u}=setup(team)
    Object.assign(u,{x:4,y:42})
    for(const v of g.defenses)if(v.team!==team&&v.lane===2)v.hp=0
    if(urgent){
      const wave=g.add(1-team,'minion',lanes[1][team?7:1],1500,20,2)
      Object.assign(wave,{lane:1,skin:'archer'+(1-team)})
    }
    const expected=urgent?1:2
    assert.equal(vanguardPlan(g,u).best.lane,expected)
    g.botPlayer=true
    g.time=u.summonAt+3-2/30
    g.tick(1/30)
    assert.equal(g.paths[team],null)
    g.tick(1/30)
    assert.equal(g.paths[team].lane,expected)
  }
})

test('only allied active tower calls guide a summon, and the carrier can override the choice',()=>{
  const {g,u}=setup()
  Object.assign(u,{x:4,y:42})
  for(const [type,team] of [['attack',1],['gather',0]]){
    const objective=g.defenses.find(v=>v.team===team&&v.lane===2&&v.tier===3)
    g.call={type,objective,until:g.time+1}
    assert.equal(vanguardPlan(g,u).best.lane,2)
    Object.assign(g.heroes[5],{x:4,y:42})
    assert.equal(vanguardPlan(g,g.heroes[5]).best.lane,0)
    g.call.until=g.time
    assert.equal(vanguardPlan(g,u).best.lane,0)
    g.call.until=g.time+1
  }
  assert.equal(summon(g,u,1).lane,1)
})

test('the passing Shadow Vanguard freezes enemies once on all six routes without dealing hero damage',()=>{
  for(const team of [0,1])for(const lane of [0,1,2]){
    const {g,u}=setup(team)
    const enemy=g.heroes[team?0:5],point=lanes[lane][4]
    Object.assign(enemy,point,{recall:g.time+8})
    Object.assign(u,point)
    const before=enemy.hp,d=summon(g,u,lane)
    let first
    for(let i=0;i<300&&d.flight;i++){
      g.time=advanceTime(g.time,1/30)
      advanceFlight(g,d,1/30)
      if(enemy.frozen>g.time&&!first){
        first=g.time
        assert.ok(Math.hypot(d.x-enemy.x,d.y-enemy.y)<=4.01)
        assert.equal(enemy.stun,enemy.frozen)
        assert.equal(enemy.frozen,advanceTime(g.time,.5))
        assert.equal(controlStatus(enemy,g.time)[0],'freeze')
        assert.ok(!enemy.recall)
      }
    }
    assert.ok(first)
    assert.equal(enemy.frozen,advanceTime(first,.5))
    assert.ok(!controlStatus(enemy,enemy.frozen))
    assert.equal(enemy.hp,before)
    assert.ok(!(u.frozen>0))
    assert.ok(!d.flight)
  }
})

test('the Shadow Path preview follows team vision but the pass can catch a concealed enemy',()=>{
  const {g,u}=setup(),v=g.heroes[5]
  Object.assign(v,lanes[2][4])
  const preview=()=>vanguardPlan(g,u).options[2].enemies
  assert.ok(g.concealed(v,0))
  assert.deepEqual(preview(),[])
  v.revealed=g.time+1
  assert.deepEqual(preview(),[v.hero.name])
  v.revealed=0
  assert.deepEqual(preview(),[])
  assert.ok(!(v.frozen>g.time))
  advanceFlight(g,summon(g,u,2),15)
  assert.equal(v.frozen,g.time+.5)
})

test('resisting or cleansing a pass cannot trigger a second freeze, even inside the new path',()=>{
  for(const key of ['indomitable','invulnerable','untargetableUntil','cleanse','immune']){
    const {g,u}=setup(),v=g.heroes[5],d=summon(g,u,1)
    Object.assign(v,{x:d.x,y:d.y,boots:1422})
    if(key!=='cleanse')v[key]=g.time+1
    advanceFlight(g,d,1/30)
    if(key==='immune'||key==='cleanse'){
      assert.equal(v.frozen,g.time+.375)
      clearControl(v)
    }else assert.ok(!(v.frozen>g.time))
    v[key]=0
    g.time+=1/30
    advanceFlight(g,d,1/30)
    assert.ok(!(v.frozen>g.time))
    assert.ok(!(v.stun>g.time))
  }
})

test('the moving front leaves longer control intact and cannot freeze heroes entering behind it',()=>{
  const {g,u}=setup(),d=summon(g,u,1)
  const [held,late,away]=g.heroes.slice(5,8)
  Object.assign(held,{x:d.x,y:d.y,stun:g.time+2})
  Object.assign(away,{x:5,y:5})
  advanceFlight(g,d,.6)
  assert.equal(held.stun,g.time+2)
  assert.equal(held.frozen,g.time+.5)
  Object.assign(late,g.paths[0].points[0])
  advanceFlight(g,d,15)
  for(const v of [late,away])assert.ok(!(v.frozen>g.time))
})

test('field playback seeks preserve the freeze on its contact tick and clear it at expiry',()=>{
  const {g,u}=setup(1),v=g.player,d=summon(g,u,1)
  Object.assign(v,{x:d.x,y:d.y})
  g.time=601
  beginRecording(g)
  for(let i=1;i<=22;i++){
    g.time=601+i/30
    advanceFlight(g,d,1/30)
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [1,16,15,0,20,3]){
    seek(601+i/30,0,0)
    const h=game.heroes[0]
    assert.equal(controlStatus(h,game.time)?.[0]==='freeze',i>0&&i<16)
    assert.equal(h.stun>game.time,i>0&&i<16)
  }
})
