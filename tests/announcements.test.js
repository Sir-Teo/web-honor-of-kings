import {bannerFeed} from "../web/objective-banners.js"
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function setup(){
  const g=new Match(heroes[0]),p=g.player,foes=g.heroes.slice(5)
  const kill=(u,v)=>{g.hurt(u,v,1e6);return g.combatLog.at(-1)}
  return {g,p,foes,kill}
}

test('Multi-kills use the match clock, take priority and snapshot assist credit',()=>{
  const {g,p,foes,kill}=setup()
  const ally=g.heroes[1]
  g.hurt(ally,foes[0],100)
  for(const [i,title] of ['First Blood','Double Kill','Triple Kill','Quadra Kill','Penta Kill'].entries()){
    g.time=i*10
    const e=kill(p,foes[i])
    assert.equal(e.title,title)
    assert.equal(e.killer,p.hero)
    assert.equal(e.victim,foes[i].hero)
    assert.deepEqual(e.assists,i?[]:[ally.hero])
  }
  assert.equal(ally.assists,1)
  assert.deepEqual(g.score,[5,0])
})
test('A slow streak triggers a spree and the next opponent can shut it down',()=>{
  const {g,p,foes,kill}=setup()
  for(const [i,title] of ['First Blood','Defeated','Killing Spree','Rampage'].entries()){
    g.time=i*11
    assert.equal(kill(p,foes[i]).title,title)
  }
  assert.equal(kill(foes[4],p).title,'Shut Down')
  assert.equal(p.streak,0)
  assert.equal(p.chainKills,0)
})
test('Unassisted monsters do not claim first blood and tower finishes use hero credit',()=>{
  const {g,p,foes,kill}=setup()
  const golem=g.camps[0]
  assert.equal(kill(golem,foes[0]).killer,undefined)
  assert.equal(g.firstBlood,false)
  g.hurt(p,foes[1],50)
  const e=kill(g.defenses.find(t=>!t.team),foes[1])
  assert.equal(e.title,'First Blood')
  assert.equal(e.killer,p.hero)
  assert.equal(p.kills,1)
})

test('an enemy tower and a boss share the banner in order while a hero kill has priority',()=>{
  const {g,p,foes,kill}=setup(),next=bannerFeed(g)
  const tower=g.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
  g.hurt(p,tower,1e6)
  assert.equal(next().title,'Enemy tower down')
  assert.match(next().detail,/Mid Lane · Outer tower/)
  g.time=.3
  const first=kill(p,foes[0])
  assert.equal(next(),first)
  g.objectives.push({name:'Dark Tyrant',by:foes[1].hero.name,time:.4,team:1})
  g.time=2.8
  assert.equal(next(),first)
  g.time=3
  assert.equal(next().icon,'notify-tower')
  g.time=5.7
  assert.equal(next().icon,'map-tyrant-dark')
  assert.match(next().detail,/Red .*Reign/)
  g.time=8.5
  assert.equal(next(),undefined)
})

test('a fight clears stale calls and never repeats a tower already displayed',()=>{
  const {g,p,foes,kill}=setup(),next=bannerFeed(g)
  const tower=g.defenses.find(u=>!u.team&&u.tier===3&&u.lane===0)
  g.hurt(foes[0],tower,1e6)
  assert.equal(next().title,'Allied tower lost')
  g.time=1
  kill(p,foes[0])
  assert.equal(next().title,'First Blood')
  g.time=3.7
  assert.equal(next(),undefined)
  g.objectives.push({name:'Tempest Dragon',time:4,team:0,by:p.hero.name})
  for(let i=1;i<=3;i++){
    g.time=2+2*i
    assert.equal(kill(p,foes[i]),next())
  }
  g.time=11
  assert.equal(next(),undefined)
})
