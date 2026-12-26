import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {coverHealth,crystalFinish,siege} from '../web/structures.js'
import {towerDanger} from '../web/tower-danger.js'
import {activeCall,sendSignal} from '../web/signals.js'
import {fortifyStructure} from '../web/attack-speed.js'
import {cancelTeleport} from '../web/portal.js'

function endgame(team=0,pick=heroes.find(h=>h.id===169)){
  const g=new Match(pick),base=g.bases[1-team]
  const u=team?g.heroes[5]:g.player
  g.player=g.heroes.find(h=>h.team===team&&h!==u)
  g.time=301
  g.wave=Infinity
  const act=g.bot.bind(g)
  g.bot=(h,dt)=>{if(h===u)act(h,dt)}
  for(const h of g.heroes)Object.assign(h,{x:50,y:50})
  for(const d of g.defenses)if(d.team!==team&&d.kind==='tower')d.hp=0
  const point=d=>({x:base.x+(team?1:-1)*d*Math.SQRT1_2,y:base.y-(team?1:-1)*d*Math.SQRT1_2})
  Object.assign(u,point(base.range-3.2),{cd:[500,500,500],commonReady:500,gold:0,nextShop:500,speed:4})
  const wave=(hp,d=8)=>{
    const m=g.add(team,'minion',point(d),hp,10,10)
    return Object.assign(m,{lane:1,skin:'archer1',next:500})
  }
  const step=(n=1)=>{while(n-->0&&g.winner==null)g.tick(1/30)}
  return {g,u,base,point,wave,step}
}

for(const team of [0,1])test('team '+team+' clears the crystal ring before its next shot, then returns with a new wave',()=>{
  const {g,u,base,wave,step}=endgame(team)
  const m=wave(350)
  base.next=g.time+.45
  base.focus=m
  assert.equal(siege(g,u,base),'leave')
  const start=dist(u,base)
  step()
  assert.ok(dist(u,base)>start&&m.hp)
  for(let i=1;i<54;i++){
    step()
    assert.notEqual(base.focus,u)
    assert.ok(!g.shots.some(s=>s.u===base&&s.v===u))
  }
  assert.equal(m.hp,0)
  assert.ok(dist(u,base)>base.range)
  const reinforcement=wave(5000)
  assert.equal(siege(g,u,base),null)
  step(90)
  assert.ok(reinforcement.hp&&base.hp<base.max)
})

test('crystals get full damage against siege minions, while immunity and Disrupt can preserve cover',()=>{
  const {g,u,base,wave}=endgame()
  const m=wave(350)
  m.siege=m.vanguard=true
  base.focus=m
  base.next=g.time+.7
  const order=()=>siege(g,u,base)
  assert.equal(order(),'leave')
  m.immune=g.time+1.1
  assert.equal(order(),null)
  m.immune=0
  base.stun=g.time+2
  assert.equal(order(),null)
  base.stun=g.time+1
  assert.equal(order(),'leave')
  base.busy=g.time+2
  assert.equal(order(),null)
  base.stun=base.busy=0
  m.hp=m.max=800
  assert.equal(order(),null)
  fortifyStructure(base,g.time,3)
  assert.equal(order(),'leave')
  wave(50)
  assert.equal(order(),null)
})

test('a siege relies only on Teleports still protecting the last minion at impact',()=>{
  const {g,u,base,wave,step}=endgame()
  const a=g.player,b=g.heroes.find(h=>h.team===u.team&&h!==u&&h!==a)
  const m=wave(350)
  g.bot=()=>{}
  a.common=b.common='teleport'
  base.focus=m
  base.next=g.time+2
  assert.ok(g.useCommon(a,{destination:m}))
  step(15)
  assert.ok(g.useCommon(b,{destination:m}))
  step(30)
  // Both channels are live, but the first ends before the bolt lands.
  assert.equal(m.teleportGuards,2)
  assert.equal(siege(g,u,base),null)
  cancelTeleport(b)
  assert.equal(siege(g,u,base),'leave')
  step(24)
  assert.equal(m.hp,0)
})

test('a fractional tower cooldown moves the bolt past the last tick of Teleport protection',()=>{
  for(const deadline of [38,38.5]){
    const g=new Match(heroes[0]),u=g.player,ally=g.heroes[1]
    g.bot=()=>{}
    g.wave=Infinity
    const d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    const m=g.add(0,'minion',{x:d.x-6.1,y:d.y},470,0,10)
    Object.assign(u,{x:d.x-d.range+.5,y:d.y})
    Object.assign(d,{focus:m,next:deadline/30})
    ally.common='teleport'
    assert.ok(g.useCommon(ally,{destination:m}))
    const step=n=>{while(n-->0)g.tick(1/30)}
    step(24)
    const decision=siege(g,u,d)
    // The bolt needs 22 full ticks after firing on tick 38 or 39.
    step(36)
    assert.equal(d.attackAt,Math.ceil(deadline)/30)
    assert.equal(m.hp,m.max)
    step(1)
    assert.equal(m.hp===0,deadline===38.5)
    assert.equal(decision,m.hp?null:'leave')
  }
})

test('the last minion warning and the retreat decision see lethal crossfire on two covering troops',()=>{
  const {g,u,base,wave}=endgame()
  g.player=u
  const a=wave(450),b=wave(450,7)
  const tower=g.defenses.find(d=>d.team===1&&d.tier===1)
  base.next=g.time+.5
  base.focus=a
  const bolt=(v,gap)=>({u:tower,v,life:v.life,x:v.x+gap,y:v.y,speed:15,damage:500})
  // The high ground tower fell after committing its shots.
  const second=bolt(b,7.5)
  g.shots.push(bolt(a,3),second)
  assert.equal(coverHealth(g,b,base.next),-50)
  assert.equal(coverHealth(g,b,base.next-1/30),450)
  assert.equal(towerDanger(g)?.cover,true)
  assert.equal(siege(g,u,base),'leave')
  base.focus=null
  assert.equal(towerDanger(g)?.cover,true)
  second.x+=.1
  assert.equal(towerDanger(g),undefined)
  second.x-=.1
  second.life++
  assert.equal(towerDanger(g),undefined)
  second.life--
  b.invulnerable=g.time+1
  assert.equal(towerDanger(g),undefined)
  b.invulnerable=0
  const c=wave(3000)
  assert.equal(towerDanger(g),undefined)
  assert.equal(siege(g,u,base),null)
  assert.deepEqual([a.hp,b.hp,c.hp],[450,450,3000])
})

test('every starting hero can finish an exposed crystal in one ready attack without minion cover',()=>{
  for(const pick of heroes){
    const {g,u,base,point,step}=endgame(0,pick)
    Object.assign(base,{hp:1,next:g.time+1,repairAt:g.time+5})
    Object.assign(u,point(g.attackReach(u)-.3))
    const charge=u.critCharge
    assert.equal(crystalFinish(g,u),base,pick.name)
    assert.equal(u.critCharge,charge)
    step(60)
    assert.equal(g.winner,u.team,pick.name)
  }
})

test('an unsafe or blocked finish leaves the bot free to respect Retreat',()=>{
  const {g,u,base,point,step}=endgame()
  Object.assign(base,{hp:1,repairAt:g.time+5,next:g.time+1})
  assert.equal(crystalFinish(g,u),base)
  for(const [unit,key,value] of [[u,'retreat',true],[u,'recall',305],[u,'stun',302],[u,'next',302],
    [base,'invulnerable',305],[base,'hp',u.atk],[base,'shield',500]]){
    const previous=unit[key]
    unit[key]=value
    assert.equal(crystalFinish(g,u),undefined,key)
    unit[key]=previous
  }
  Object.assign(u,point(g.attackReach(u)+.01))
  assert.equal(crystalFinish(g,u),undefined)
  Object.assign(u,point(g.attackReach(u)-.3))
  const gates=g.defenses.filter(d=>d.kind==='tower'&&d.tier===1&&d.team===base.team)
  for(const d of gates)d.hp=d.max
  assert.equal(crystalFinish(g,u),undefined)
  for(const d of gates)d.hp=0
  assert.ok(sendSignal(g,'retreat',u))
  assert.equal(activeCall(g,u)?.type,'retreat')
  step(45)
  assert.equal(g.winner,null)
  assert.ok(dist(u,base)>base.range)
})

// A side lane is open, but the mid high ground tower is still closer
// than the crystal. Use the real map positions and attack range.
function crossing(){
  const {g,u,base,point,step}=endgame()
  g.player=u
  g.bot=()=>{}
  g.settings.autoAttack=false
  const tower=g.defenses.find(d=>d.team===1&&d.tier===1&&d.lane===1)
  Object.assign(tower,{hp:tower.max,next:g.time+10})
  Object.assign(base,{hp:40,next:g.time+10,repairAt:g.time+10})
  Object.assign(u,point(7))
  assert.ok(dist(u,tower)<dist(u,base)&&dist(u,base)<g.attackReach())
  const press=()=>{
    Object.assign(g.input,{attack:true,attackMode:'tower',attackPressed:true})
    step()
    Object.assign(g.input,{attack:false,attackMode:null})
  }
  return {g,u,base,tower,step,press,point}
}

for(const delay of [0,.15])test('a Tower press with '+delay+'s recovery finishes the crystal past a nearer tower',()=>{
  const {g,u,base,tower,step,press}=crossing()
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:u.x+1,y:u.y})
  assert.ok(g.lockHero(enemy))
  assert.equal(g.attackTarget(),enemy)
  g.input.hover=enemy
  g.settings.lastHitHints=false
  u.next=g.time+delay
  assert.equal(g.auxiliaryTarget('tower'),base)
  press()
  assert.equal(g.input.focus,base)
  if(delay){
    assert.equal(g.input.bufferedAttack.target,base)
    g.input.hover=tower
  }
  assert.equal(g.lockedHero(),enemy)
  step(60)
  assert.equal(g.winner,0)
  assert.equal(tower.hp,tower.max)
  assert.equal(enemy.hp,enemy.max)
})

test('a deliberate Tower press keeps the pointed structure even when the cursor leaves before release',()=>{
  const {g,u,base,tower,press,step}=crossing()
  g.input.hover=tower
  u.next=g.time+.15
  press()
  assert.equal(g.input.bufferedAttack.target,tower)
  g.input.hover=base
  step(60)
  assert.equal(g.winner,null)
  assert.equal(base.hp,40)
  assert.ok(tower.hp<tower.max)
})

test('Tower keeps nearest priority outside a finish and prefers a vulnerable structure over a protected one',()=>{
  const {g,tower,base,point,u}=crossing()
  const choose=()=>g.auxiliaryTarget('tower')
  base.hp=base.max
  assert.equal(choose(),tower)
  tower.invulnerable=g.time+1
  assert.equal(choose(),base)
  g.input.hover=tower
  assert.equal(choose(),tower)
  g.input.hover=null
  base.teleportGuards=1
  assert.equal(choose(),tower)
  tower.invulnerable=0
  base.hp=40
  Object.assign(u,point(6))
  assert.equal(choose(),tower)
  base.teleportGuards=0
  g.practice={guard:new Set([base])}
  assert.equal(choose(),tower)
  assert.equal(crystalFinish(g,u),undefined)
  g.practice.guard.clear()
  assert.equal(choose(),base)
})

test('a reserved finish budgets for expiring range, expiring damage and repairs before the first ready tick',()=>{
  const {g,u,base,tower,point}=crossing()
  const choose=()=>g.auxiliaryTarget('tower')
  u.next=g.time+.15
  Object.assign(u,point(u.range+.5),{daybreakUntil:g.time+.16})
  assert.equal(choose(),tower)
  u.daybreakUntil=g.time+.17
  assert.equal(choose(),base)
  assert.equal(crystalFinish(g,u),undefined)
  base.repairAt=g.time+1.1
  assert.equal(choose(),tower)
  base.repairAt=g.time+5
  base.hp=u.atk*.46
  u.rageUntil=g.time+.16
  assert.equal(choose(),tower)
  u.rageUntil=g.time+.17
  assert.equal(choose(),base)
  u.next=g.time+.151
  assert.equal(choose(),tower)
})
