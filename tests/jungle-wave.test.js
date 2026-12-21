import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {jungleWave,jungleEscort} from '../web/bot-lane.js'

function setup(team){
  const g=new Match(heroes[1])
  g.time=240
  const u=g.heroes.find(h=>h.hero.lane==='Jungle'&&h.team===team)
  const tower=g.defenses.find(t=>t.team===team&&t.tier===3&&t.lane===1)
  const {x,y}=tower
  const m=Object.assign(g.add(1-team,'minion',{x,y},1000,60,2),{lane:1})
  const c=g.camps.find(c=>c.side===team&&c.buff==='lizard')
  g.golem(c,0)
  Object.assign(u,{level:5,camp:c,x:x+(team?-1:1)*3,y,cd:[300,300,300]})
  return {g,u,tower,m,c,x,y}
}

for(const team of [0,1]){
  test('team '+team+' catches a wave at four minutes and yields to a returning teammate',()=>{
    const {g,u,m,c,x,y}=setup(team)
    g.time=239.99
    assert.equal(jungleWave(g,u),undefined)
    g.time=240
    assert.equal(jungleWave(g,u),m)
    let target
    g.walkTo=g.attack=(_,v)=>{target=v}
    g.bot(u,1/30)
    assert.equal(u.camp,null)
    assert.equal(target,m)
    const ally=g.heroes.find(h=>h.team===team&&h.hero.lane==='Mid Lane')
    Object.assign(ally,{x:x+13,y})
    assert.equal(jungleWave(g,u),undefined)
    g.bot(u,1/30)
    assert.equal(u.camp,c)
  })
}

test('a jungler keeps a committed pack, golem or boss and skips contested waves',()=>{
  const {g,u,c,m,x,y,tower}=setup(0)
  for(const camp of [{boss:true},{buff:'azure'},{...c,aggro:u},{...c,x,y}]){
    u.camp=camp
    assert.equal(jungleWave(g,u),undefined)
  }
  u.camp=c
  Object.assign(g.heroes[5],{x,y})
  assert.equal(jungleWave(g,u),undefined)
  g.concealed=v=>v===g.heroes[5]
  assert.equal(jungleWave(g,u),m)
  g.concealed=()=>true
  assert.equal(jungleWave(g,u),undefined)
  g.concealed=v=>v===g.heroes[5]
  tower.hp=0
  assert.equal(jungleWave(g,u),undefined)
})

for(const team of [0,1])test('team '+team+' jungler joins a supported breach between camps',()=>{
  const {g,u,c,m}=setup(team)
  const base=g.bases[1-team],ally=g.heroes.find(h=>h.team===team&&h!==u)
  const wave=Object.assign(g.add(team,'minion',base,1000,60,2),{lane:1})
  const sign=team?1:-1
  Object.assign(wave,{x:base.x+sign*18,y:base.y-sign*12})
  Object.assign(ally,{x:wave.x,y:wave.y+sign*3})
  g.time=720
  m.hp=0
  assert.equal(jungleEscort(g,u),undefined)
  for(const tower of g.defenses)if(tower.team!==team&&tower.lane===1)tower.hp=0
  assert.equal(jungleEscort(g,u),wave)
  wave.lane=2
  assert.equal(jungleEscort(g,u),undefined)
  wave.lane=1
  ally.recall=g.time+2
  assert.equal(jungleEscort(g,u),undefined)
  ally.recall=0
  c.aggro=u
  assert.equal(jungleEscort(g,u),undefined)
  c.aggro=null
  u.camp=g.bosses[0]
  assert.equal(jungleEscort(g,u),undefined)
  u.camp=c
  g.bases[team].underAttackUntil=g.time+2
  assert.equal(jungleEscort(g,u),undefined)
  g.bases[team].underAttackUntil=0
  let goal
  g.walkTo=(_,target)=>{goal=target}
  g.bot(u,1/30)
  assert.equal(u.camp,null)
  assert.equal(goal,wave)
})
