import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function arena(id=142){
  const cues=[]
  const g=new Match(heroes.find(h=>h.id===id),{},key=>cues.push(key))
  g.wave=Infinity;g.defend=()=>{};g.bot=()=>{}
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,hp:1500,mana:0})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,cues,step}
}

test('Recall clears movement orders, channels for seven seconds and returns to a healing fountain',()=>{
  const {g,p,step}=arena()
  g.order({x:60,y:50})
  assert.ok(g.toggleRecall(p))
  assert.equal(g.input.order,null)
  assert.equal(p.recall,7)
  step(209)
  assert.equal(p.x,50)
  step(2)
  assert.equal(p.recall,0)
  assert.equal(dist(p,p.spawn),0)
  assert.ok(p.hp>1500)
})

test('movement, incoming hits, attacking, casting and toggling again cancel Recall',()=>{
  for(const act of [
    (g,p)=>g.toggleRecall(p),
    (g,p,e)=>g.hurt(e,p,5),
    g=>g.input.move.x=1,
    g=>g.input.attack=true,
    (g,p)=>g.cast(p,0),
    g=>g.order({x:60,y:50}),
    (g,p)=>g.recover(p)
  ]){
    const {g,p,e,step}=arena()
    p.mana=300
    assert.ok(g.toggleRecall(p))
    act(g,p,e)
    step(1)
    assert.equal(p.recall,0)
  }
})

test('Recovery has five pulses, separate cooldown and respects reduced healing',()=>{
  const {g,p,step,cues}=arena()
  p.wounded=6;p.commonReady=30
  assert.ok(g.recover(p))
  assert.equal(p.recoverUntil,5)
  assert.equal(p.recoveryReady,60)
  assert.equal(p.commonReady,30)
  assert.equal(g.recover(p),false)
  step(151)
  assert.ok(Math.abs(p.hp-(1500+p.max*.075))<.01)
  assert.ok(Math.abs(p.mana-p.maxMana*(.15+.005*g.time))<.01)
  assert.deepEqual(cues,['recovery'])
  g.time=60
  assert.ok(g.recover(p))
})

test('an incoming hit interrupts Recovery even through a shield without refunding it',()=>{
  const {g,p,e,step}=arena()
  p.shield=400;p.shieldUntil=10
  g.recover(p)
  step(10)
  const hp=p.hp
  g.hurt(e,p,100)
  assert.equal(p.recoverUntil,0)
  step(150)
  assert.equal(p.hp,hp)
  assert.equal(p.recoveryReady,60)
})

test('dead or stunned heroes cannot start either action and full heroes preserve Recovery',()=>{
  const {g,p}=arena()
  p.hp=0
  assert.equal(g.recover(p),false)
  assert.equal(g.toggleRecall(p),false)
  p.hp=2000;p.stun=1
  assert.equal(g.recover(p),false)
  assert.equal(g.toggleRecall(p),false)
  p.stun=0;p.hp=p.max;p.mana=p.maxMana
  assert.equal(g.recover(p),false)
  assert.equal(p.recoveryReady,0)
})
