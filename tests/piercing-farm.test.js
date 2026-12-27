import test from 'node:test'
import assert from 'node:assert/strict'
import {interruptBarrage,strafePath} from '../web/luban.js'
import {featherSpeed} from '../web/garuda.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneForecast,lastHitHint,laneContacts} from '../web/lane-impact.js'
import {lanePlan} from '../web/bot-lane.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {lastHitDamage} from '../web/strikes.js'
import {tickRate,advanceTime} from '../web/match-clock.js'
const hero=id=>heroes.find(h=>h.id===id)
function scene(id=110,player=169,d=6,forward=6){
  const g=new Match(hero(player),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.sample=values=>values.at(-1)
  Object.assign(u,{x:50,y:50})
  const a=g.makeHero(hero(id),u.team,1)
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(a,{x:50+d-forward,y:50,barrage:id===112})
  const minion=(x,y,hp)=>Object.assign(g.add(1,'minion',{x,y},5000,1,1),{
    hp,lane:u.lane,speed:0,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=minion(50+d,50,36),other=minion(50,52,60)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  const released=()=>g.strafes[0]||g.feathers.find(f=>f.seen&&!f.hand)
  function launch(target=m){
    g.attack(a,target)
    for(let n=0;n<20&&!released();n++)step()
    return released()
  }
  return {g,u,a,m,other,d,step,launch,minion,forecast:(start=0)=>laneForecast(g,u,m,d,start)}
}

for(const [id,name,delay] of [[110,'Keen Feathers',5],[112,'Strafe',2]]){
  test(name+' switches the bar, helmet and bot only at release and preserves manual hover',()=>{
    const {g,a,u,m,other,step,forecast}=scene(id)
    g.attack(a,m)
    const flying=()=>g.strafes.length||g.feathers.some(p=>!p.hand)
    for(let n=0;n<10&&!flying();n++){
      assert.equal(forecast().hp,m.hp)
      assert.equal(lastHitGuide(g)?.unit,m)
      step()
    }
    assert.ok(flying())
    assert.equal(g.shots.length,0)
    const seed=g.seed
    g.input.attackMode='minion'
    const previews=new Map()
    assert.ok(!lastHitHint(g,m,previews))
    assert.equal(lastHitGuide(g,g.attackReach(),previews).unit,other)
    assert.equal(g.attackTarget(),other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.seed,seed)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    assert.ok(!lastHitGuide(g))
    g.input.hover=null
    g.attack(u,g.attackTarget())
    step(delay-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(16)
    assert.equal(other.hp,0)
    assert.equal(g.fx.filter(f=>f.lastHit).length,1)
  })

  test(name+' counts a pierced second target once and can set up a last hit through armor',()=>{
    const {g,u,a,m,step,launch,forecast,minion}=scene(id)
    const front=minion(a.x+3,a.y,2000)
    m.hp=m.max
    const p=launch(front)
    if(id===112)interruptBarrage(g,a)
    const incoming=m.hp-forecast().hp
    assert.ok(incoming>0)
    m.hp=incoming+lastHitDamage(g,m)-1
    assert.ok(lastHitHint(g,m))
    assert.ok(!p.seen.has(m))
    const predicted=forecast().hp
    step(delay)
    assert.ok(p.seen.has(front)&&p.seen.has(m))
    assert.ok(Math.abs(predicted-m.hp)<1e-7)
    assert.equal(forecast().hp,m.hp)
    assert.ok(m.hp<=lastHitDamage(g,m))
  })

  test(name+' ignores spent, retired and enemy shots, and a strip that just misses',()=>{
    const {g,u,a,m,launch,forecast}=scene(id)
    const p=launch()
    p.seen.add(m)
    assert.equal(forecast().hp,m.hp)
    p.seen.delete(m)
    a.retired=true
    assert.equal(forecast().hp,m.hp)
    a.retired=false
    a.team=1-u.team
    assert.equal(forecast().hp,m.hp)
    a.team=u.team
    m.y=a.y-(p.side??0)+(p.width??1)
    assert.ok(forecast().hp<=0)
    m.y+=.001
    assert.equal(forecast().hp,m.hp)
    m.y=a.y
    m.invulnerable=g.time+(delay+1)/tickRate
    assert.equal(forecast().hp,m.hp)
    m.invulnerable=advanceTime(g.time,delay/tickRate)
    assert.ok(forecast().hp<=0)
  })

  test(name+' removes a misleading recovery countdown when the target is already doomed',()=>{
    const {g,u,m,other,launch}=scene(id)
    other.hp=other.max
    u.next=.7
    assert.ok(lastHitGuide(g).wait)
    launch()
    assert.ok(!lastHitGuide(g))
    u.next=g.time+.15
    assert.ok(!lastHitHint(g,m))
    assert.ok(!lastHitGuide(g))
  })
}

test('a tie resolves in the same order as queued strikes, feathers, Strafe and ordinary shots',()=>{
  for(const id of [110,112])for(const player of [538,537,110,112,169]){
    const {g,u,m,d,a,launch,step,forecast}=scene(id,player,2)
    const shot=launch()
    if(id===112)interruptBarrage(g,a)
    Object.assign(u,{barrage:player===112,stacks:1,willUntil:3})
    u.bonus.speed=200
    const n=laneContacts(g,u,m,d).at[0]
    // Put the front of each released box a quarter step past the
    // minion on the player's first contact tick.
    if(id===110)shot.x=m.x-(n-.25)*featherSpeed/tickRate
    else{
      shot.release=g.time
      shot.distance=0
      shot.start.x=m.x-strafePath.front-(n-.25)*strafePath.velocity/tickRate
    }
    const win=player===538||player===537||player===110&&id===112
    const hit=forecast()
    assert.equal(hit.hp>0&&hit.hp<=hit.damage,win,id+' vs '+player)
    g.attack(u,m)
    step(n)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),win,id+' vs '+player)
  }
})

test('a piercing hit between icicles can help or steal the finish',()=>{
  for(const lethal of [false,true]){
    const {g,u,m,launch,step,forecast}=scene(110,152,2)
    const p=launch()
    u.hits=2
    p.x=m.x-1.5*featherSpeed/tickRate
    m.hp=lethal?lastHitDamage(g,m)*.8:lastHitDamage(g,m)+250
    const hit=forecast()
    assert.equal(hit.hp>0&&hit.hp<=hit.damage,!lethal)
    g.attack(u,m)
    step(8)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),!lethal)
  }
})

test('a released Garuda ultimate is not a piercing basic attack',()=>{
  const {g,a,m,step,forecast}=scene()
  a.ranks[2]=1
  assert.ok(g.cast(a,2,{x:1,y:0}))
  step(26)
  assert.ok(g.feathers.length)
  assert.equal(forecast().hp,m.hp)
})
