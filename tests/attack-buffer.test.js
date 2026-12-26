import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const dt=1/30
function setup(delay=.16,mode='basic'){
  const g=new Match(heroes.find(h=>h.id===169),{autoAttack:false})
  const {player:u,input}=g,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,next:delay})
  Object.assign(v,{x:52,y:50})
  const m=g.add(1,'minion',{x:51,y:50},4000,10,2)
  const attacks=[],attack=g.attack.bind(g)
  g.attack=(a,b)=>{
    attack(a,b)
    if(a===u&&a.attackAt===g.time)attacks.push(b)
  }
  Object.assign(input,{attack:true,attackPressed:true,attackMode:mode,hover:v})
  g.tick(dt)
  input.attack=false;input.attackMode=null
  function advance(n=8){while(n--)g.tick(dt)}
  return {g,u,v,m,input,attacks,advance}
}

test('one short press lands on the original target even after the cursor moves',()=>{
  const {input,v,m,attacks,advance}=setup()
  assert.equal(input.bufferedAttack.target,v)
  input.hover=m
  advance(3)
  assert.equal(attacks.length,0)
  advance(45)
  assert.deepEqual(attacks,[v])
})

test('a late loss of reach or sight cancels the queued marker before the draw and cannot resume',()=>{
  for(const change of ['range','fog','untargetable','life']){
    const {g,v,input,attacks,advance}=setup()
    assert.equal(input.bufferedAttack.target,v)
    // The enemy takes its turn after the human, while the swing is
    // still in recovery. It comes back in time for the next step.
    g.bot=u=>{
      if(u!==v)return
      if(change==='range')v.x=63
      if(change==='fog')v.hiddenUntil=1
      if(change==='untargetable')v.untargetableUntil=1
      if(change==='life')v.life++
    }
    advance(1)
    assert.equal(input.bufferedAttack,null,change)
    assert.equal(input.focus,null,change)
    g.bot=()=>{}
    Object.assign(v,{x:52,hiddenUntil:0,untargetableUntil:0})
    advance()
    assert.deepEqual(attacks,[],change)
  }
})

test('a direct click keeps the chosen enemy for the press, then a hold uses current targeting',()=>{
  for(const change of ['fog','life','reach','none']){
    const {g,u,v,m,input,attacks}=setup(.4)
    const direct={target:v,life:v.life,lock:input.lock}
    u.next=0
    Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:m})
    // Resolve this after sampling the press but before target selection.
    g.later(null,.01,()=>{
      if(change==='fog')v.hiddenUntil=1
      if(change==='life')v.life++
      if(change==='reach')v.x=62
    })
    g.tick(dt,direct)
    if(change==='none'){
      assert.deepEqual(attacks,[v])
      continue
    }
    assert.deepEqual(attacks,[],change)
    assert.ok(!input.bufferedAttack)
    g.tick(dt)
    assert.deepEqual(attacks,[m],change)
  }
})

test('a ready reservation fires before a retreating step would lose its target',()=>{
  for(const held of [false,true])for(const mode of ['basic','minion']){
    const {g,u,v,m,input,attacks,advance}=setup(2*dt,mode)
    const target=mode==='basic'?v:m
    Object.assign(g.settings,{chase:'long',chaseWhenMove:true})
    Object.assign(input,{attack:held,attackMode:held?mode:null,hover:null})
    input.move.x=-1
    target.x=u.x+g.attackReach()-.01
    target.stun=5
    const start=u.x
    advance(1)
    assert.equal(attacks.length,1)
    assert.ok(attacks[0]===target)
    assert.equal(u.x,start)
    assert.equal(input.bufferedAttack,null)
    input.attack=false
    advance(20)
    assert.ok(target.hp<target.max)
    assert.ok(u.x<start)
    assert.equal(attacks.length,1)
  }
})

test('steering keeps its step on recovery and when walking into a reserved attack',()=>{
  const {g,u,v,input,attacks,advance}=setup(3*dt)
  const start=u.x
  input.move.x=-1
  advance(1)
  assert.ok(u.x<start&&input.bufferedAttack)
  const from=u.x
  v.x=from+g.attackReach()-.01
  input.move.x=1
  advance(1)
  assert.ok(u.x>from)
  assert.ok(attacks[0]===v)
})

test('only a held attack closes the gap when the reserved target steps out of reach',()=>{
  for(const held of [false,true]){
    const {g,u,v,m,input,attacks,advance}=setup(2*dt)
    Object.assign(g.settings,{chase:'long',chaseWhenMove:true})
    m.hp=0
    v.x=u.x+g.attackReach()+.05
    input.move.x=-1
    if(held)Object.assign(input,{attack:true,attackMode:'basic'})
    const start=u.x
    advance(1)
    assert.ok(held?u.x>start:u.x<start)
    assert.equal(attacks.length,0)
    assert.equal(input.bufferedAttack,null)
    advance(1)
    assert.equal(attacks.length,Number(held))
  }
})

test('an auxiliary tap waits for its minion without acquiring a hero',()=>{
  const {input,m,attacks,advance}=setup(.18,'minion')
  assert.equal(input.bufferedAttack.target,m)
  advance()
  assert.deepEqual(attacks,[m])
})

test('an early press or releasing a sustained hold does not reserve another swing',()=>{
  const {input,attacks,advance}=setup(.31)
  assert.ok(!input.bufferedAttack)
  input.attack=true
  advance(7)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[])
})

test('a second press replaces the previous target',()=>{
  const {input,m,attacks,advance}=setup()
  Object.assign(input,{attack:true,attackMode:'minion',attackPressed:true})
  advance(1)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[m])
})

test('pressing Attack again overrides a reserved last hit',()=>{
  const {input,v,m,attacks,advance}=setup(.16,'minion')
  assert.equal(input.bufferedAttack.target,m)
  Object.assign(input,{attack:true,attackMode:'basic',attackPressed:true})
  advance(1)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[v])
})

for(const [reason,interrupt] of Object.entries({
  stop:({g})=>g.stopAttacks(),death:({v})=>v.hp=0,respawn:({v})=>v.life++,
  distance:({v})=>v.x+=20,stun:({u})=>u.stun=.08,aim:({input})=>input.aiming=true,
  lock:({g,m})=>g.lockTarget(m),route:({g})=>g.order({x:53,y:52}),
  recall:({u})=>u.recall=5,delay:({u})=>u.busy=.3
}))test('queued swing canceled by '+reason,()=>{
  const state=setup()
  assert.ok(state.input.bufferedAttack)
  interrupt(state)
  state.advance(15)
  assert.deepEqual(state.attacks,[])
  assert.ok(!state.input.bufferedAttack)
})
