import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {crystalPush,siege} from '../web/structures.js'
import {sendSignal} from '../web/signals.js'

function approach(team=0){
  const g=new Match(heroes[0]),base=g.bases[1-team]
  g.time=800
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Jungle')
  const defenders=g.heroes.filter(h=>h.team!==team)
  const sign=team?1:-1
  const place=(unit,d)=>{
    const offset=d*sign*Math.SQRT1_2
    Object.assign(unit,{x:base.x+offset,y:base.y-offset})
  }
  for(const h of defenders)place(h,48)
  for(const t of g.defenses)if(t.kind==='tower'&&t.team===base.team)t.hp=0
  place(u,20)
  const m=g.add(team,'minion',base,5000,10,1)
  Object.assign(m,{speed:4,moving:true,lane:1})
  place(m,18)
  return {g,u,m,base,place,defenders}
}

for(const team of [0,1])test('team '+team+' follows the wave, waits outside the crystal ring and attacks under cover',()=>{
  const {g,u,m,base,place}=approach(team)
  assert.equal(crystalPush(g,u),base)
  const goals=[]
  g.walkTo=(_,goal)=>goals.push(goal)
  g.bot(u,1/30)
  assert.equal(goals[0],base)
  place(u,base.range+.8)
  g.bot(u,1/30)
  assert.equal(goals.length,1)
  place(m,6)
  base.focus=m
  place(u,2)
  const attacks=[]
  g.attack=(_,target)=>attacks.push(target)
  g.bot(u,1/30)
  assert.equal(attacks[0],base)
  m.hp=0
  assert.equal(crystalPush(g,u),undefined)
  assert.equal(siege(g,u,base),'leave')
})

test('the crystal order needs a live wave on course, a breached lane and a safe approach',()=>{
  const {g,u,m,base,place,defenders}=approach()
  const towers=g.defenses.filter(d=>d.kind==='tower'&&d.team===1&&d.tier===1)
  for(const t of towers)t.hp=t.max
  assert.equal(crystalPush(g,u),undefined)
  towers[1].hp=0
  assert.equal(crystalPush(g,u),base)
  for(const change of [{moving:false},{face:{x:-1,y:0}},{flight:true},{hp:0},{speed:1}]){
    const copy={...m}
    Object.assign(m,change)
    assert.equal(crystalPush(g,u),undefined)
    Object.assign(m,copy,{flight:false})
  }
  place(defenders[0],20)
  assert.equal(crystalPush(g,u),undefined)
  place(defenders[0],9)
  place(defenders[1],8)
  assert.equal(crystalPush(g,u),undefined)
  g.concealed=h=>h===defenders[1]
  assert.equal(crystalPush(g,u),base)
  base.focus=u
  assert.equal(crystalPush(g,u),undefined)
  base.focus=null
  g.bases[u.team].underAttackUntil=g.time+1
  assert.equal(crystalPush(g,u),undefined)
})

test('a retreat signal overrides the final approach',()=>{
  const {g,u,base}=approach()
  assert.equal(crystalPush(g,u),base)
  assert.ok(sendSignal(g,'retreat',u))
  const goals=[]
  g.walkTo=(_,goal)=>goals.push(goal)
  g.bot(u,1/30)
  assert.equal(goals[0].x,g.bases[u.team].x)
})

for(const team of [0,1])test('team '+team+' recognizes stationary cover between crystal shots',()=>{
  const {g,u,m,base,place}=approach(team)
  m.moving=false
  place(m,base.range-.1)
  assert.ok(crystalPush(g,u)===base)
  base.focus=g.heroes.find(h=>h.team===team&&h!==u)
  assert.ok(crystalPush(g,u)===base)
  base.focus=u
  assert.equal(crystalPush(g,u),undefined)
  base.focus=null
  m.flight=true
  assert.equal(crystalPush(g,u),undefined)
  m.flight=false
  place(m,base.range+.1)
  assert.equal(crystalPush(g,u),undefined)
})
