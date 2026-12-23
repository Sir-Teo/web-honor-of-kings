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
