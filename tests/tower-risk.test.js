import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackRisks} from '../web/attack-hints.js'
import {losesCover,provokesDefense} from '../web/tower-risk.js'

function lane(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,target:'absolute',advanced:true})
  g.bot=()=>{}
  g.wave=Infinity
  const u=g.player,h=g.heroes[5],d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(u,{x:50,y:50})
  Object.assign(h,{x:52,y:51,hp:4000,max:4000,revealed:5})
  Object.assign(d,{x:56,y:50})
  const cover=g.add(0,'minion',{x:54,y:48},4000,0,0)
  const m=g.add(1,'minion',{x:52.6,y:50},65,10,2)
  d.focus=cover
  const hints=()=>attackRisks(g,g.attackReach(),new Map())
  const hit=mode=>{
    Object.assign(g.input,{attack:true,attackMode:mode,attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    for(let i=0;i<24;i++)g.tick(1/30)
    return d.focus===u
  }
  return {g,u,h,d,cover,m,hints,hit}
}

test('the helmet and Attack warn independently and a manual attack can still provoke the defense',()=>{
  for(const mode of ['basic','minion'])for(const safe of [true,false]){
    const {h,m,hints,hit}=lane()
    if(safe)m.x=47.5
    assert.deepEqual(hints(),safe?{basic:'tower'}:{basic:'tower',minion:'tower'})
    assert.equal(hit(mode),mode==='basic'||!safe)
    assert.equal(h.hp<h.max,mode==='basic'||!safe)
    if(mode==='minion')assert.equal(m.hp,0)
  }
})

test('a fresh press can switch off a safe follow-up without changing the held target during the preview',()=>{
  const {g,m,hints,hit}=lane()
  m.x=47.5
  g.settings.autoAttack=true
  const pin=g.input.autoTarget={target:m,life:m.life}
  g.input.attack=true
  g.input.attackMode='basic'
  assert.equal(hints(),undefined)
  g.input.attack=false
  g.input.attackMode=null
  assert.deepEqual(hints(),{basic:'tower'})
  assert.equal(g.input.autoTarget,pin)
  assert.ok(hit('basic'))
})

test('overlapping tower and crystal ranges identify both sources before a single splash redirects them',()=>{
  const {g,u,d,cover,hints,hit}=lane()
  const base=Object.assign(g.bases[1],{x:d.x+1,y:d.y,focus:cover})
  const both={basic:'tower and crystal',minion:'tower and crystal'}
  assert.deepEqual(hints(),both)
  g.defenses.reverse()
  assert.deepEqual(hints(),both)
  d.stun=1
  assert.deepEqual(hints(),{basic:'crystal',minion:'crystal'})
  d.stun=0
  assert.ok(hit('minion'))
  assert.equal(base.focus,u)
})

test('do not mark hidden, protected or out-of-range defenders, even on the next input tick',()=>{
  const {g,u,h,d,cover,m,hints}=lane()
  const normal=hints()
  for(const [subject,patch] of [
    [g,{botPlayer:true,replay:true,winner:1}],[g.settings,{shotWarnings:false}],
    [g.input,{aiming:true,preview:{},movePreview:{},cancel:true,bufferedAttack:{}}],
    [u,{hp:0,stun:1,moonUntil:1,next:.19,busy:.2,recall:2,teleport:{},x:40}],
    [h,{teleportGuards:1,immune:2,invulnerable:2,untargetableUntil:2,hp:0,x:46}],
    [d,{hp:0,focus:g.heroes[1],stun:2}],[cover,{hp:0,x:17}]
  ])for(const [key,value] of Object.entries(patch)){
    const old=subject[key]
    subject[key]=value
    assert.equal(hints(),undefined,key)
    subject[key]=old
  }
  g.practice={guard:new Set([h])}
  assert.equal(hints(),undefined)
  g.practice=null
  Object.assign(h,{revealed:0,hiddenUntil:.02})
  assert.equal(hints(),undefined)
  h.hiddenUntil=0
  assert.deepEqual(hints(),normal)
  assert.ok(g.lockTarget(m))
  assert.equal(provokesDefense(g,u,m,d),h)
  g.settings.advanced=false
  assert.deepEqual(hints(),{basic:'tower'})
})

test('a shielded defender still redirects a tower, and hiding shot warnings does not change the attack',()=>{
  const {g,u,m,h,hints,hit}=lane()
  Object.assign(h,{shield:4000,shieldUntil:4})
  assert.equal(hints().minion,'tower')
  g.settings.shotWarnings=false
  assert.equal(hints(),undefined)
  assert.ok(!g.canAutoAttack(u,m))
  assert.ok(hit('minion'))
  assert.equal(h.hp,h.max)
})

test('the incoming attack is forecast with its actual launch buffs without advancing any counters',()=>{
  for(const ending of [.16,.25]){
    const {g,u,h,hints,hit}=lane(169)
    h.y=53
    Object.assign(u,{next:.18,chastise:3,chastiseUntil:2,multi:ending})
    const seed=g.seed,crit=u.critCharge
    const expected=ending>.2
    for(let i=0;i<3;i++){
      const risk=hints()
      assert.ok(risk.basic)
      assert.equal(!!risk.tower,expected)
      assert.equal(!!risk.minion,expected)
    }
    assert.equal(g.seed,seed)
    assert.equal(u.critCharge,crit)
    assert.equal(u.chastise,3)
    assert.equal(g.shots.length,0)
    assert.equal(hit('tower'),expected)
  }
})

test('forecast the contact position of a lunge and both sides of the firing circle',()=>{
  for(const to of [52,55]){
    const {g,u,h,d,hints,hit}=lane()
    Object.assign(d,{x:60,y:50})
    Object.assign(h,{x:to,y:50})
    u.charge=2
    assert.ok(g.lockHero(h))
    assert.equal(!!hints()?.basic,to===55)
    assert.equal(hit('basic'),to===55)
  }
})

test('physical immunity can still draw fire from a magical pierce or a chain bounce',()=>{
  for(const id of [110,169]){
    const {g,u,m,h,d,hints,hit}=lane(id)
    Object.assign(h,{x:54,y:50,immune:5})
    if(id===169)Object.assign(u,{weapons:new Set([1135]),sparks:2})
    assert.equal(losesCover(g,u,m),d)
    assert.equal(hints().minion,'tower')
    assert.ok(hit('minion'))
  }
})

test('a moving Suppressive Fire burst can cross either side of the tower perimeter before impact',()=>{
  for(const direction of [-1,1]){
    const {g,u,d,h,hints}=lane(112)
    Object.assign(h,{x:55,y:50})
    u.barrage=true
    d.x=u.x+d.range+.2*direction
    g.input.move.x=direction
    const risk=hints()
    assert.equal(risk?.basic,direction>0?'tower':undefined)
    assert.equal(u.x,50)
    assert.ok(u.barrage)
    g.attack(u,h)
    for(let i=0;i<5;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    assert.equal(d.focus===u,direction>0)
  }
})
