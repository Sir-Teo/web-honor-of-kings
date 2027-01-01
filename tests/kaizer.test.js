import test from 'node:test'
import assert from 'node:assert/strict'
import {manaRegen} from '../web/progression.js'
import {bladeRecovery} from '../web/movement.js'
import {skillDetails} from '../web/skill-details.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {readFileSync} from 'node:fs'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'
import {groundTempest,tempestPoint,tempestGuide} from '../web/kaizer.js'
import {attackFraction} from '../web/attack-motion.js'
import {frameMotion} from '../web/frame-motion.js'
import {dashLanding,open} from '../web/nav.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===193)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3],combatUntil:20})
  Object.assign(a,{x:56,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/60)}
  return {g,u,a,b,advance}
}
const east={x:1,y:0}

test('Blade Tempest restores both bars in whole pulses and restarts after taking damage',()=>{
  const {g,u,a,advance}=arena()
  Object.assign(u,{hp:1000,mana:0,combatUntil:0})
  const natural=manaRegen(u)/5
  const pulse=()=>{
    const {hp,mana}=u
    advance(59)
    assert.equal(u.hp,hp)
    assert.ok(Math.abs(u.mana-mana-natural*59/60)<1e-6)
    advance(1)
    assert.ok(Math.abs(u.hp-hp-u.max/100)<1e-6)
    assert.ok(Math.abs(u.mana-mana-natural-u.maxMana/100)<1e-6)
  }
  pulse()
  advance(30)
  g.hurt(a,u,10,true)
  assert.equal(u.combatUntil,6.5)
  advance(300)
  assert.equal(g.time,u.combatUntil)
  pulse()
})

test('Blade Tempest counts crossed intervals once even off the simulation grid',()=>{
  const {u}=arena()
  u.combatUntil=.017
  assert.equal(bladeRecovery(u,1.016,.5),0)
  assert.equal(bladeRecovery(u,1.017,.001),.01)
  assert.equal(bladeRecovery(u,1.03,.013),0)
  assert.equal(bladeRecovery(u,3.017,1.987),.02)
  u.ranks[1]=0
  assert.equal(bladeRecovery(u,4.017,1),0)
})

test('Kaizer skill values include bonus stats and the attack gained on transformation',()=>{
  const {u}=arena()
  u.bonus={attack:100,health:500}
  assert.deepEqual(skillDetails(u,0,0),['685 damage','30% bounce slow','725 HP on return','+30% attack and move speed'])
  assert.deepEqual(skillDetails(u,1,0),['380 per slash (570 isolated)','+325 on dash (+488 isolated)','+20 move speed out of combat'])
  assert.deepEqual(skillDetails(u,2,0),['525 blast damage','148 per burn','+1000 HP','+200 attack','120 blocked per hit'])
})

test('Vortex Brand bounces once per enemy and rewards only a completed return',()=>{
  const {g,u,a,b,advance}=arena(),hits=[]
  g.hurt=(owner,target,n)=>hits.push([target.x,n])
  u.hp-=1000;u.bonus={attack:100,health:500}
  const hp=u.hp
  g.cast(u,0,east)
  const full=u.cd[0]
  advance(20)
  assert.deepEqual(hits,[])
  advance(1)
  assert.deepEqual(hits,[[56,685]])
  advance(18)
  assert.deepEqual(hits,[[56,685],[58,685]])
  assert.equal(a.brandPenalty,.9)
  assert.equal(b.brandPenalty,.3)
  assert.equal(u.hp,hp)
  assert.equal(u.cd[0],full)
  u.x=45
  advance(11)
  assert.equal(u.blade.target,u)
  advance(28)
  assert.equal(u.blade,null)
  assert.equal(u.hp,hp+725)
  assert.ok(Math.abs(u.cd[0]-full*.7)<1e-6)
  assert.equal(u.brandRate,.3)
  assert.equal(hits.length,2)
})
test('a returned Vortex Brand is usable exactly 4.9 seconds after a rank-six cast',()=>{
  const {g,u,advance}=arena()
  g.time=.4
  assert.ok(g.cast(u,0,east))
  advance(292)
  assert.equal(g.cast(u,0,east),false)
  advance(2)
  assert.equal(g.time,5.3)
  assert.ok(g.cast(u,0,east))
})
test('A missed Vortex Brand grants no refund, heal or speed',()=>{
  const {g,u,advance}=arena()
  u.hp-=1000
  const hp=u.hp
  g.cast(u,0,{x:-1,y:0})
  const cd=u.cd[0]
  advance(60)
  assert.equal(u.blade,null)
  assert.equal(u.hp,hp)
  assert.equal(u.cd[0],cd)
  assert.ok(!u.brand)
})
test('Blade Tempest checks isolation for each slash and launches on the second',()=>{
  const {g,u,a,b,advance}=arena()
  const hits=[]
  a.x=53
  g.hurt=(_,e,n)=>hits.push(n)
  g.cast(u,1,east)
  advance(12);assert.deepEqual(hits,[480]);assert.ok(!a.launchedUntil)
  b.x=55.7
  advance(18);assert.deepEqual(hits,[480,320,320])
  assert.ok(a.launchedUntil>g.time&&b.launchedUntil>g.time)
  advance(6)
  a.x=56.5
  g.attack(u,a)
  assert.equal(u.action,'Spell2_1')
  assert.equal(u.tempestDash.shot.damage,u.atk+290)
  assert.equal(g.shots.length,0)
  assert.equal(u.x,54)
  advance(4);assert.ok(u.x>54&&u.x<55.5)
  advance(8);assert.equal(u.x,55.5)
  assert.equal(hits.length,3)
  advance(6)
  assert.equal(hits.at(-1),u.atk+290)
})
test('Max rank armor blocks 120 per hit and adds 200 attack',()=>{
  const {g,u,a,advance}=arena()
  g.cast(u,2)
  advance(61)
  const hp=u.hp
  g.hurt(a,u,200)
  assert.equal(hp-u.hp,80)
  a.x=53
  g.attack(u,a)
  assert.equal(g.shots.at(-1).damage,(u.atk+200)*1.5)
})

test('Blade Tempest tracks both impacts and Invincible Warrior pulses follow Kaizer',()=>{
  const {g,u,advance}=arena()
  const effects=[]
  const effect=g.effect.bind(g)
  g.effect=(...args)=>{
    const f=effect(...args)
    effects.push(f)
    return f
  }
  g.cast(u,1,east)
  advance(42)
  u.y=51
  const swings=effects.filter(f=>f.kaizer)
  assert.deepEqual(swings.map(f=>f.kaizer),['slash','launch'])
  assert.ok(Math.abs(swings[0].p.x-(50+2.5*100/164))<1e-6)
  assert.equal(swings[0].end.x,swings[0].p.x+2)
  assert.equal(swings[1].p.x,53.25)
  assert.equal(swings[1].end.x,55.75)
  g.cast(u,2)
  advance(55)
  assert.ok(u.summoning>g.time)
  advance(10)
  u.y=52
  advance(480)
  const pulses=effects.filter(f=>f.kaizer==='pulse')
  assert.equal(effects.find(f=>f.kaizer==='transform').p.y,51)
  assert.equal(pulses.length,16)
  assert.ok(pulses.every(f=>f.p.y===52&&f.r===3))
})

for(const armored of [false,true])test('Blade Tempest resolves on the APK sword sweep in '+(armored?'armor':'base form'),()=>{
  const load=suffix=>JSON.parse(readFileSync('web/assets/193'+suffix+'.json'))
  const {nodes,parts}=load(''),model=instantiate(nodes,parts,null,{},null,true)
  const clip=load(armored?'-spell2_1_suit':'-spell2_1')
  const blade=armored?model.suit:model.normal,joints=blade.geometry.attributes.skinIndex
  const root=model.getObjectByName('Bip001'),prop=model.getObjectByName('Bip001 Prop1')
  const contact=armored?10:8
  const tips=[]
  for(let frame=0;frame<=contact+1;frame++){
    animate(model,clip,frame/clip.rate,false,true)
    groundTempest(root.position,frame,armored)
    assert.ok(root.position.y>.45)
    if(frame<=contact)assert.equal(Math.abs(root.position.z),0)
    model.updateMatrixWorld(true)
    const pivot=prop.getWorldPosition(new Vector3())
    let tip
    for(let i=0;i<joints.count;i++){
      if(blade.skeleton.bones[joints.getX(i)]!==prop)continue
      const p=blade.getVertexPosition(i,new Vector3()).applyMatrix4(blade.matrixWorld)
      if(!tip||p.distanceTo(pivot)>tip.distanceTo(pivot))tip=p
    }
    tips.push(tip)
  }
  assert.ok(tips[contact].z>tips[contact-1].z&&tips[contact].z>tips[contact+1].z)
  for(const speed of [0,150]){
    const {g,u,a}=arena()
    u.bonus.speed=speed
    u.empowered=4
    if(armored)u.armorUntil=2
    a.shield=0
    const hp=a.hp
    g.attack(u,a)
    const {end}=u.tempestDash
    assert.equal(end,.3)
    assert.equal(u.busy,.5)
    assert.ok(Math.abs(attackFraction(u,end)*(clip.rows.length-1)-contact)<1e-6)
    assert.equal(u.swingMotion.contact,end)
    g.tick(end-.0001)
    assert.equal(a.hp,hp)
    g.tick(.0002)
    assert.ok(a.hp<hp)
    assert.equal(u.x,armored?54.5:55)
    assert.equal(g.shots.length,0)
    assert.equal(g.fx.find(f=>f.sweep)?.sweep.kind,armored?'armored':'cut')
    const after=a.hp
    g.tick(.12)
    assert.equal(a.hp,after)
  }
})

test('a stun, a new life or an evasion cancels the dash hit and on-hit effects',()=>{
  for(const cancel of [(u,v)=>u.stun=1,(u,v)=>u.life++,(u,v)=>v.life++,(u,v)=>v.x+=5,(u,v)=>v.untargetableUntil=.05]){
    const {g,u,a}=arena()
    u.empowered=u.crimson=4
    const before=a.hp
    g.attack(u,a)
    cancel(u,a)
    g.tick(.03)
    if(u.stun)assert.equal(u.x,50)
    g.tick(.28)
    assert.equal(a.hp,before)
    assert.ok(!a.burn&&!u.tempestDash&&!g.fx.some(f=>f.sweep))
  }
})

test('the camera and rig can sample the dash between ticks without advancing damage',()=>{
  const {g,u,a}=arena()
  const view=frameMotion(g),before=a.hp
  u.empowered=4
  g.attack(u,a)
  view.capture()
  g.tick(1/30)
  const x=u.x
  for(const remainder of [0,1/120,1/60,1/40]){
    view.prepare(remainder)
    view.project(()=>true)
    const point=view.point(u)
    assert.equal(point.x,tempestPoint(u.tempestDash,view.flight.time).x)
    assert.equal(u.x,x)
    assert.equal(a.hp,before)
  }
})

function freeDash(){
  const {g,u,a,b,advance}=arena()
  Object.assign(a,{x:62,y:50})
  Object.assign(b,{x:65,y:50})
  Object.assign(u,{face:east,empowered:4})
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
  return {g,u,a,b,advance}
}

test('an empty manual attack dashes forward without damage or critical charge',()=>{
  const {g,u,a,advance}=freeDash()
  u.bonus.crit=100
  u.critCharge=55
  advance(1)
  assert.equal(u.tempestDash.shot,undefined)
  assert.equal(u.empowered,0)
  assert.ok(u.next>g.time)
  assert.ok(!u.lastStrike)
  a.x=53
  const hp=a.hp
  advance(18)
  assert.equal(u.x,53.6)
  assert.equal(u.critCharge,55)
  assert.equal(a.hp,hp)
  assert.equal(g.shots.length,0)
  assert.equal(g.fx.filter(f=>f.kind==='bladeSweep').length,1)
  advance(Math.ceil((u.next-g.time)*60)+12)
  assert.ok(a.hp<hp)
  assert.equal(u.action,'Atk4')
})

test('the dash guide matches the real landing and cannot reveal a hidden enemy',()=>{
  for(const mode of ['target','stealth','wall','lock','turn']){
    const {g,u,a,advance}=freeDash()
    if(mode==='lock'){
      assert.ok(g.lockHero(a))
      assert.equal(tempestGuide(g),undefined)
      continue
    }
    if(mode==='target'||mode==='stealth')a.x=54
    if(mode==='stealth')a.hiddenUntil=2
    if(mode==='wall')Object.assign(u,{x:39,y:49})
    if(mode==='turn')u.face={x:0,y:-1}
    const guide=tempestGuide(g)
    assert.equal(guide.target,mode==='target'?a:undefined)
    advance(1)
    assert.deepEqual(u.tempestDash.to,guide.landing)
    advance(18)
    assert.deepEqual({x:u.x,y:u.y},guide.landing)
  }
})

test('a lost queued dash target cannot turn into a free dash or switch to a different enemy',()=>{
  const {g,u,a,b,advance}=freeDash()
  a.x=54
  u.next=.12
  advance(1)
  g.input.attack=false
  b.x=51
  assert.equal(tempestGuide(g).target,a)
  assert.equal(tempestGuide(g,new Set([a])),undefined)
  a.life++
  assert.equal(tempestGuide(g),undefined)
  advance(10)
  assert.ok(!u.tempestDash&&!u.lastStrike)
  assert.equal(u.empowered,4)
})

test('the empty dash needs its enhancement on the first playable tick after recovery',()=>{
  for(const expiry of [.10,.14,.15,5/30,.18]){
    const {g,u}=freeDash()
    Object.assign(u,{busy:.14,empowered:expiry})
    const possible=expiry>5/30
    assert.equal(!!tempestGuide(g),possible)
    g.tick(1/30)
    assert.equal(!!g.input.bufferedAttack?.dash,possible)
    g.input.attack=false
    for(let i=0;i<4;i++)g.tick(1/30)
    assert.equal(!!u.tempestDash,possible)
  }
})

test('an early tap stores the direction once, while Stop cancels it',()=>{
  for(const cancel of [false,true]){
    const {g,u,advance}=freeDash()
    u.busy=.14
    g.input.move={x:0,y:1}
    advance(1)
    const y=u.y
    assert.deepEqual(g.input.bufferedAttack.dash,{x:0,y:1})
    g.input.attack=false
    g.input.move={x:0,y:0}
    u.face=east
    const guide=tempestGuide(g)
    assert.equal(guide.target,undefined)
    assert.deepEqual(guide.landing,{x:50,y:y+3.6})
    if(cancel)g.stopAttacks()
    advance(29)
    assert.equal(u.x,50)
    assert.equal(u.y,y+(cancel?0:3.6))
    assert.equal(u.empowered,cancel?4:0)
  }
})

test('steering does not double-count the landing tick and a wall keeps the dash on walkable ground',()=>{
  const {u,advance}=freeDash()
  Object.assign(u,{x:39,y:49})
  assert.ok(!open(42.6,49))
  const goal=dashLanding(u,east,3.6)
  advance(1)
  assert.deepEqual(u.tempestDash.to,goal)
  while(u.tempestDash){
    advance(1)
    assert.ok(open(u.x,u.y))
  }
  assert.equal(u.x,goal.x)
  assert.equal(u.y,goal.y)
  const other=freeDash()
  other.advance(1)
  other.g.input.move=east
  other.g.tick(other.u.tempestDash.end-other.g.time)
  assert.equal(other.u.x,53.6)
})

test('aim, lock, holds, automatic and specialized commands preserve the empty dash',()=>{
  for(const reason of ['lock','aiming','preview','auto','hold','hero','tower','minion']){
    const {g,u,a,advance}=freeDash()
    if(reason==='lock')assert.ok(g.lockHero(a))
    else if(reason==='aiming'||reason==='preview')g.input[reason]=true
    else if(reason==='auto'){
      g.settings.autoAttack=true
      g.input.attack=g.input.attackPressed=false
    }else if(reason==='hold')g.input.attackPressed=false
    else g.input.attackMode=reason
    advance(15)
    assert.equal(u.x,50,reason)
    assert.equal(u.empowered,4,reason)
    assert.ok(!u.tempestDash&&!g.input.bufferedAttack,reason)
  }
})

test('Vortex Brand respects each form’s front and sides, then expires on a miss',()=>{
  for(const armored of [false,true]){
    const front=armored?8.25:8,width=armored?1.75:1.5
    for(const [forward,side,hit] of [[front,width,true],[front+.001,0,false],[6,width+.001,false]]){
      const {g,u,a,b}=arena()
      if(armored)u.armorUntil=8
      a.x=50+forward;a.y=50+side;b.x=72
      g.cast(u,0,east)
      g.tick(.099)
      assert.equal(u.blade.x,undefined)
      g.tick(.001)
      assert.equal(u.blade.x,50)
      g.tick(.3499)
      assert.ok(!a.brandSlow)
      g.tick(.0001)
      assert.equal(!!a.brandSlow,hit)
      assert.equal(!!u.blade,hit)
    }
  }
})

test('Blade Tempest has two separate travel windows and stops when interrupted',()=>{
  for(const interrupt of [true,false]){
    const {g,u}=arena()
    g.cast(u,1,east)
    assert.equal(u.empowered,5)
    g.tick(.1)
    assert.equal(u.x,50)
    g.tick(.082)
    assert.ok(Math.abs(u.x-51.25)<1e-7)
    g.tick(.082)
    assert.equal(u.x,52.5)
    g.tick(.136)
    assert.equal(u.x,52.5)
    if(interrupt)u.stun=1
    g.tick(.1)
    assert.equal(u.x,interrupt?52.5:53.25)
    g.tick(.1)
    assert.equal(u.x,interrupt?52.5:54)
    assert.equal(u.tempestDash,null)
    assert.equal(!!u.empowered,!interrupt)
    assert.equal(g.fx.some(f=>f.kaizer==='launch'),!interrupt)
  }
})

test('each Tempest box catches late entrants once and retains the starting form',()=>{
  for(const armored of [true,false]){
    const {g,u,a,b,advance}=arena()
    Object.assign(a,{x:54.4,y:52.1})
    Object.assign(b,{x:57.4,y:50})
    const hits=[]
    g.hurt=(_,v)=>hits.push(v===a?'first':'second')
    if(armored)u.armorUntil=.15
    g.cast(u,1,east)
    if(!armored)u.armorUntil=8
    advance(12)
    assert.deepEqual(hits,[])
    advance(31)
    assert.deepEqual(hits,armored?['first','second']:[])
    assert.equal(!!b.launchedUntil,armored)
  }
})

test('Invincible Warrior bursts out to five units and burns only within three',()=>{
  const {g,u,a,b}=arena()
  a.x=55;b.x=53
  const hits=[]
  g.hurt=(_,v)=>hits.push(v===a?'edge':'inside')
  g.cast(u,2)
  assert.equal(u.busy,.066)
  g.tick(.999)
  assert.deepEqual(hits,[])
  g.tick(.001)
  assert.deepEqual(hits,['edge','inside'])
  assert.equal(u.armorUntil,9)
  g.tick(.5)
  assert.deepEqual(hits,['edge','inside','inside'])
})

test('recasting the armor in practice never leaves extra max HP behind',()=>{
  const {g,u,advance}=arena(),max=u.max
  for(let i=0;i<3;i++){u.cd[2]=0;u.mana=u.maxMana;assert.ok(g.cast(u,2));advance(90)}
  assert.equal(u.max,max+1000)
  advance(540)
  assert.equal(u.max,max)
})
