import {canUseCommon} from '../web/common.js'
import {playableClip} from '../web/models.js'
import {readFileSync} from 'node:fs'
import {monkeyPose,vaultDuration,approachDelay,approachDuration,staffTravel,staffGuide} from '../web/wukong.js'
import {frameMotion} from '../web/frame-motion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {requestSkill} from '../web/skill-buffer.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {lastHitDamage} from '../web/strikes.js'
import {skillDetails} from '../web/skill-details.js'

const east={x:1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===167)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:54,y:50,hero:heroes[1],mana:640,max:9000,hp:9000,shield:0})
  return {g,u,v}
}
test('Body double strikes the nearest enemy once without lifesteal and leaves a moving leap',()=>{
  const {g,u,v}=setup()
  const first=g.add(1,'minion',{x:52,y:50},2000,0,1)
  Object.assign(u,{drain:.5,hp:2000,bonus:{attack:45}})
  g.cast(u,1,east)
  assert.equal(first.hp,2000)
  assert.equal(u.x,50)
  g.tick(approachDelay)
  assert.equal(u.x,50)
  const contact=approachDuration*.1/4
  g.tick(contact/2)
  assert.ok(Math.abs(u.x-50.05)<1e-6&&!u.double)
  assert.equal(first.hp,2000)
  g.tick(contact/2)
  assert.equal(first.hp,1635)
  assert.equal(v.hp,9000)
  assert.equal(u.hp,2000)
  const x=u.x
  assert.equal(u.double.x,x)
  g.tick(.25)
  assert.ok(u.x>x&&u.leap)
  g.tick(.31)
  assert.ok(!u.leap&&open(u.x,u.y))
  assert.equal(u.double.x,x)
})
test('Furious Advance executes a low health minion but only boosts damage against a boss',()=>{
  for(const boss of [false,true]){
    const {g,u}=setup()
    const target=boss?g.bosses[0]:g.add(1,'minion',{x:52,y:50},10000,0,1)
    Object.assign(target,{x:52,y:50,max:10000,hp:1400})
    g.cast(u,1,east)
    g.tick(.072)
    assert.equal(target.hp,boss?1400-400*600/810:0)
    assert.equal(u.double.execute,!boss)
  }
})
test('A staff attack or a skill interrupts a vault, an unavailable skill does not',()=>{
  for(const attack of [false,true]){
    const {g,u,v}=setup()
    g.cast(u,1,east)
    g.tick(.18)
    assert.equal(g.cast(u,1,east),false)
    assert.ok(u.leap)
    if(attack)g.attack(u,v)
    else g.cast(u,0)
    const x=u.x
    assert.equal(u.leap,null)
    g.tick(.3)
    assert.equal(u.x,attack?53.4:x)
  }
})
test('Critical rate stacks with equipment while Cudgel marks stay outside critical damage',()=>{
  const {g,u,v}=setup()
  u.bonus={attack:50,crit:20}
  u.atk+=50
  g.cast(u,2)
  g.tick(.166)
  assert.equal(v.hp,8710)
  assert.equal(v.launchedUntil,g.time+1)
  assert.equal(v.mark.until,g.time+6)
  for(let i=1;i<=4;i++){
    g.time=i
    g.attack(u,v)
    const shot=g.shots.at(-1)
    g.tick(.31)
    assert.equal(shot.critical,i===3)
    assert.equal(shot.damage,(u.atk+(i===1?475:0))*(i===3?1.5:1)+(i<=3?272.5:0))
  }
  assert.equal(v.mark.left,0)
})
test('empowered attacks scale with hero level in the last-hit preview and the real strike',()=>{
  for(const [level,extra] of [[1,475],[8,545],[15,615]]){
    const {g,u}=setup()
    const minion=g.add(1,'minion',{x:52,y:50},4000,0,1)
    Object.assign(u,{level,empowered:5,critCharge:80,bonus:{critDamage:30}})
    const expected=(u.atk+extra)*1.8
    assert.equal(lastHitDamage(g,minion),expected)
    assert.equal(u.empowered,5)
    assert.equal(u.critCharge,80)
    g.attack(u,minion)
    assert.equal(g.shots.at(-1).damage,expected)
    assert.equal(u.empowered,0)
    assert.equal(u.critCharge,0)
    assert.equal(lastHitDamage(g,minion),u.atk)
  }
})
test('the double shows regular and boss damage at every rank and checks the victim at contact',()=>{
  for(let rank=1;rank<=6;rank++)for(const boss of [false,true]){
    const {g,u}=setup()
    u.ranks[1]=rank
    u.bonus={attack:80}
    const target=boss?g.bosses[0]:g.add(1,'minion',{x:52,y:50},10000,0,1)
    Object.assign(target,{x:52,y:50,max:10000,hp:9000})
    const base=400+64*(rank-1),boosted=base*(120+5*rank)/100
    assert.deepEqual(skillDetails(u,1,0),[base+' damage',Math.round(boosted)+' vs bosses'])
    g.cast(u,1,east)
    g.tick(.072)
    const expected=boss?boosted*600/810:base
    assert.ok(Math.abs(9000-target.hp-expected)<1e-6)
  }
})

test('Golden Cudgel details and the mark match at each rank with equipment',()=>{
  for(const [rank,damage,bonus] of [[1,330,305],[2,455,425],[3,580,545]]){
    const {g,u,v}=setup()
    u.ranks[2]=rank
    u.bonus={attack:100}
    assert.deepEqual(skillDetails(u,2,0),[damage+' damage',bonus+' per mark'])
    g.cast(u,2)
    g.tick(.166)
    assert.equal(v.max-v.hp,damage)
    assert.equal(v.mark.damage,bonus)
    assert.equal(v.mark.left,3)
  }
})
test('Shroud shield scales with skill rank, physical attack and health from gear',()=>{
  const {g,u,v}=setup()
  u.ranks[0]=3;u.bonus={health:300}
  g.cast(u,0)
  v.ranks[1]=1;g.cast(v,1,{x:-1,y:0})
  assert.ok(u.shroud)
  g.tick(.43)
  assert.equal(u.invulnerable,g.time+.2)
  assert.equal(u.shield,700+1.5*u.atk+45)
  assert.equal(u.shieldUntil,g.time+4)
  assert.equal(u.shroud,0)
})

test('Nimbus travels to the fountain with a second press and preserves a late recall deadline',()=>{
  for(const delay of [.1,6.8]){
    const {g,u}=setup()
    assert.ok(g.toggleRecall(u))
    g.tick(delay)
    assert.ok(g.toggleRecall(u))
    const end=u.recall
    assert.ok(end<=7)
    const distance=Math.hypot(50-u.spawn.x,50-u.spawn.y)
    const travel=(Math.sqrt(25+6*distance)-5)/3
    assert.ok(Math.abs(end-Math.min(7,delay+travel))<1e-8)
    const n=u.nimbus
    g.tick(n.duration/2)
    const moved=5*travel/2+1.5*(travel/2)**2
    assert.ok(Math.abs(Math.hypot(50-u.x,50-u.y)-moved)<1e-6)
    assert.ok(moved<distance/2)
    g.tick(end-g.time+.01)
    assert.equal(u.recall,0)
    assert.equal(u.nimbus,null)
    assert.equal(u.x,u.spawn.x)
    assert.equal(u.y,u.spawn.y)
    assert.equal(u.landedAt,g.time)
    assert.equal(u.returnedAt,undefined)
  }
})
test('Interrupting Nimbus over blocked terrain lands on the last open ground',()=>{
  const {g,u,v}=setup()
  Object.assign(u,{x:84,y:23})
  assert.ok(open(u.x,u.y))
  g.toggleRecall(u);g.toggleRecall(u)
  for(let i=0;i<150&&u.nimbus&&open(u.x,u.y);i++)g.tick(1/60)
  assert.ok(u.nimbus&&!open(u.x,u.y))
  const safe=u.nimbus.safe
  g.hurt(v,u,1)
  assert.equal(u.recall,0)
  assert.equal(u.nimbus,null)
  assert.ok(open(u.x,u.y))
  assert.deepEqual({x:u.x,y:u.y},safe)
})
test('Nimbus cancels on another press, attack, movement, stun, cast or a successful Flash',()=>{
  for(const act of [
    (g,u)=>g.toggleRecall(u),
    g=>g.input.attack=true,
    g=>g.input.move.y=1,
    (g,u)=>u.stun=g.time+1,
    (g,u)=>g.cast(u,0),
    (g,u)=>{
      u.common='flash'
      assert.ok(g.useCommon(u,east))
      assert.ok(u.x>50)
    }
  ]){
    const {g,u}=setup()
    g.toggleRecall(u);g.toggleRecall(u)
    act(g,u)
    g.tick(.05)
    assert.equal(u.recall,0)
    assert.equal(u.nimbus,null)
  }
})

test('Cudgel marks survive immunity and are spent on shield damage',()=>{
  const {g,u,v}=setup()
  g.cast(u,2)
  g.tick(.53)
  v.immune=1
  g.attack(u,v)
  g.tick(.3)
  assert.equal(v.mark.left,3)
  assert.ok(!g.fx.some(f=>f.monkey==='swing'))
  g.time=1.5
  v.shield=3000
  v.shieldUntil=5
  const hp=v.hp
  g.attack(u,v)
  g.tick(.3)
  assert.equal(v.hp,hp)
  assert.ok(v.shield<3000)
  assert.equal(v.mark.left,2)
  assert.ok(g.fx.some(f=>f.monkey==='swing'))
  g.time=v.mark.until+.01
  g.attack(u,v)
  assert.ok(!g.shots.at(-1).staffMark)
})

test('vault previews identify the first visible contact and match landings against terrain at any step size',async()=>{
  const {vaultPath}=await import('../web/wukong.js')
  for(const steps of [1,6,33]){
    const {g,u}=setup()
    const first=g.add(1,'minion',{x:53,y:50},2000,0,1)
    const path=vaultPath(g,u,east)
    assert.equal(path.victim,first)
    assert.equal(u.x,50)
    assert.equal(first.hp,2000)
    assert.equal(open(57.3,50),false)
    assert.ok(path.end.x<57.3&&open(path.end.x,path.end.y))
    g.cast(u,1,east)
    assert.ok(!u.double&&u.sweepDash)
    for(let i=0;i<steps;i++)g.tick(.67/steps)
    assert.equal(u.double.x,path.contact.x)
    assert.ok(Math.abs(u.double.start-(.066+.2*1.1/4))<1e-8)
    assert.equal(u.x,path.end.x)
    assert.equal(u.y,path.end.y)
  }
})

test('hidden enemies do not leak into vault previews but can intercept the released dash',async()=>{
  const {vaultPath}=await import('../web/wukong.js')
  const {g,u,v}=setup()
  u.y=v.y=49
  v.hiddenUntil=5
  assert.ok(g.concealed(v,u.team))
  const path=vaultPath(g,u,east)
  assert.equal(path.victim,undefined)
  assert.deepEqual(path.end,{x:54,y:49})
  g.cast(u,1,east)
  g.tick(.18)
  assert.ok(u.leap&&u.x<54&&v.hp<9000)
})

test('Furious Advance tracks entries and exits without hitting units already behind the dash',()=>{
  const {g,u,v}=setup()
  const late=g.add(1,'minion',{x:55,y:54},2000,0,1)
  const behind=g.add(1,'minion',{x:51,y:54},2000,0,1)
  g.cast(u,1,east)
  g.tick(.1665)
  assert.ok(u.x>52&&!u.double)
  v.y=54
  late.y=behind.y=50
  g.tick(.1)
  assert.equal(v.hp,9000)
  assert.equal(behind.hp,2000)
  assert.equal(late.hp,1680)
  assert.equal(u.double.x,53.1)
  assert.ok(u.leap&&u.x>u.double.x)
  assert.equal(g.fx.find(f=>f.monkey==='vault').end.x,53.1)
  g.tick(.1)
  assert.equal(late.hp,1680)
})

test('intermediate frames stop on visible contact and never disclose an unseen interceptor',()=>{
  for(const hidden of [false,true]){
    const {g,u,v}=setup()
    u.y=v.y=49
    if(hidden)v.hiddenUntil=5
    const view=frameMotion(g)
    g.cast(u,1,east)
    for(let i=0;i<5;i++){view.capture();g.tick(1/30)}
    const x=u.x
    assert.equal(g.concealed(v,u.team),hidden)
    for(const offset of [1/120,1/90,1/60,1/40]){
      view.prepare(offset)
      const point=view.point(u)
      const limit=hidden?54:52.1
      assert.ok(Math.abs(point.x-Math.min(limit,50+(g.time+offset-.066)*4/.2))<1e-7)
      assert.equal(u.x,x)
      assert.ok(!u.double&&v.hp===9000)
    }
    view.capture()
    g.tick(1/30)
    assert.ok(u.double&&u.leap&&v.hp<9000)
    const saved=u.x,hp=v.hp
    view.prepare(1/60)
    view.project(()=>true)
    const point=view.point(u)
    const progress=(view.flight.time-u.leap.start)/vaultDuration
    assert.ok(Math.abs(point.x-u.double.x-progress*5)<1e-7)
    const pose=monkeyPose(u,{clips},'Spell2_2',view.flight.time)
    assert.ok(Math.abs(pose.elapsed*30-16*progress)<1e-7)
    assert.equal(u.x,saved)
    assert.equal(v.hp,hp)
  }
})

test('the staff stops at frame 11 until the real hit tick, even when the target has respawned before aiming',()=>{
  const {g,u,v}=setup()
  const view=frameMotion(g)
  u.empowered=5
  v.life++
  g.attack(u,v)
  for(let i=0;i<4;i++){view.capture();g.tick(1/30)}
  const x=u.x
  for(const offset of [1/120,1/60,1/40]){
    view.prepare(offset)
    const f=Math.min(1,(g.time+offset)/staffTravel)
    assert.ok(Math.abs(view.point(u).x-50-3.4*f*f*(3-2*f))<1e-7)
    assert.equal(u.x,x)
    assert.equal(v.hp,9000)
  }
  view.prepare(1/60,false)
  assert.equal(view.point(u),u)
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(u.x,53.4)
  assert.ok(v.hp<9000)
})

test('control or death on approach cancels the double and leaves the trail at the last step',()=>{
  for(const stop of ['stun','death']){
    const {g,u,v}=setup()
    const minion=g.add(1,'minion',{x:53,y:50},2000,0,1)
    g.cast(u,1,east)
    g.tick(.08)
    const x=u.x,wave=u.sweepDash.wave
    if(stop==='stun')u.stun=g.time+1
    else g.hurt(v,u,1e6)
    g.tick(.2)
    assert.ok(!u.sweepDash&&!u.leap&&!u.double)
    assert.equal(u.x,x)
    assert.equal(wave.end.x,x)
    assert.equal(minion.hp,2000)
  }
})

test('the execute threshold is sampled on contact, and missed dashes finish without a double',()=>{
  for(const outcome of ['execute','recover','dodge']){
    const {g,u,v}=setup()
    v.x=70
    const minion=g.add(1,'minion',{x:54,y:50},10000,0,1)
    minion.hp=outcome==='recover'?1400:1600
    g.cast(u,1,east)
    g.tick(.08)
    if(outcome==='dodge')minion.y+=4
    else minion.hp=outcome==='execute'?1400:1600
    g.tick(.19)
    assert.equal(minion.hp,{execute:0,recover:1280,dodge:1600}[outcome])
    if(outcome==='dodge')assert.ok(!u.leap&&!u.double&&!u.sweepDash&&u.x===54)
    else assert.equal(u.double.execute,outcome==='execute')
  }
})

test('the staff guide uses the attack selector, including auxiliary buttons and queued targets',()=>{
  const {g,u,v}=setup()
  assert.equal(staffGuide(g),undefined)
  u.empowered=5
  const minion=g.add(1,'minion',{x:53,y:54},1000,0,1)
  g.input.attackMode='minion'
  const guide=staffGuide(g)
  assert.equal(guide.target,minion)
  assert.equal(u.empowered,5)
  g.input.attackMode='basic'
  g.input.hover=v
  assert.equal(staffGuide(g).target,v)
  g.input.bufferedAttack={target:minion,life:minion.life,until:.15,lock:g.input.lock}
  assert.equal(staffGuide(g).target,minion)
  minion.life++
  assert.equal(staffGuide(g),undefined)
  g.time=.16
  assert.equal(staffGuide(g).target,v)
  g.input.order={target:minion,life:minion.life}
  assert.equal(staffGuide(g).target,minion)
  g.attack(u,minion)
  assert.deepEqual(u.staffDash.to,guide.landing)
  assert.equal(staffGuide(g),undefined)
})

test('the staff guide follows attack-move past idle camps without losing a distant lock',()=>{
  const {g,u,v}=setup()
  u.empowered=5
  const camp=g.camps[0]
  Object.assign(camp,{x:52,y:50,hp:camp.max,aggro:null})
  v.x=59
  assert.ok(g.lockHero(v))
  g.input.order={attackMove:true,goal:{x:60,y:50}}
  assert.equal(staffGuide(g),undefined)
  camp.aggro=u
  assert.equal(staffGuide(g).target,camp)
  assert.equal(g.lockedTarget(),v)
  v.x=55
  assert.equal(staffGuide(g).target,v)
})

test('staff guidance stops at five units, expiry and lost sight, including brush',()=>{
  const {g,u,v}=setup()
  u.empowered=5
  v.x=55
  g.input.order={target:v,life:v.life}
  u.next=4.99
  assert.equal(staffGuide(g),undefined)
  u.next=0
  assert.deepEqual(staffGuide(g).landing,{x:54.4,y:50})
  v.x+=.01
  assert.equal(staffGuide(g),undefined)
  Object.assign(u,{x:46,y:44})
  Object.assign(v,{x:42,y:44})
  assert.ok(g.concealed(v,u.team))
  assert.equal(staffGuide(g),undefined)
  v.revealed=6
  assert.equal(staffGuide(g).target,v)
  g.time=5
  assert.equal(staffGuide(g),undefined)
})

test('a close target keeps Wukong in place and an obstructed staff landing still connects',()=>{
  for(const [x,y,d] of [[50,50,.6],[44,40,5]]){
    const {g,u,v}=setup()
    Object.assign(u,{x,y,empowered:5})
    Object.assign(v,{x:x+d,y,revealed:5})
    if(d===5)assert.ok(!open(x+4.4,y))
    g.input.hover=v
    const {target,landing}=staffGuide(g),hp=v.hp
    assert.equal(target,v)
    g.attack(u,v)
    if(d===.6){
      assert.deepEqual(landing,{x,y})
      assert.ok(!u.staffDash)
    }else{
      assert.ok(open(landing.x,landing.y)&&Math.hypot(landing.x-v.x,landing.y-v.y)<=3)
      assert.deepEqual(u.staffDash.to,landing)
      g.bot=g.defend=()=>{}
      for(let i=0;i<30;i++)g.tick(1/30)
      assert.ok(v.hp<hp)
    }
  }
})

test('Flash waits for the vault to end instead of being wasted',()=>{
  const {g,u}=setup()
  Object.assign(u,{common:'flash',commonReady:0,leap:{life:u.life}})
  assert.ok(!canUseCommon(g,u))
  u.leap=null
  assert.ok(canUseCommon(g,u))
})

test('empowered staff lands before contact for all three swings',()=>{
  for(let combo=0;combo<3;combo++){
    const {g,u,v}=setup()
    Object.assign(u,{empowered:5,staffCombo:combo})
    v.x=55
    const guide=staffGuide(g)
    g.attack(u,v)
    assert.deepEqual(u.staffDash.to,guide.landing)
    const shot=g.shots[0]
    assert.equal(u.action,'Atk4_'+(combo+2))
    assert.equal(u.x,50)
    assert.equal(shot.meleeAt,.3)
    g.tick(.132)
    assert.ok(Math.abs(u.x-52.2)<1e-6)
    assert.equal(v.hp,9000)
    assert.equal(g.cast(u,0),false)
    g.tick(.132)
    assert.equal(u.x,54.4)
    assert.equal(u.staffDash,null)
    assert.equal(v.hp,9000)
    g.tick(.036)
    assert.ok(v.hp<9000)
    assert.equal(g.shots.length,0)
  }
})

test('interrupting an empowered staff dash stops it, and a sidestep can evade it',()=>{
  for(const change of ['stun','death','sidestep']){
    const {g,u,v}=setup()
    u.empowered=5
    g.attack(u,v)
    g.tick(.05)
    const x=u.x
    if(change==='stun')u.stun=1
    if(change==='death')v.life++
    if(change==='sidestep')v.y+=6
    g.tick(.25)
    assert.equal(u.staffDash,null)
    assert.equal(u.x,change==='sidestep'?53.4:x)
    assert.equal(v.hp,9000)
  }
})

const clips=Object.fromEntries(['Spell1','Spell2_1','Spell2_2','Spell3'].map(name=>
  [name,playableClip(167,name,JSON.parse(readFileSync('web/assets/167-'+name.toLowerCase()+'.json')))]))

test('Wukong samples the vault by travel time, including a late first render',()=>{
  const {g,u}=setup()
  g.time=3
  assert.ok(g.cast(u,1,east))
  const m={clips,last:'Idle'}
  g.tick(.12)
  assert.equal(u.action,'Spell2_1')
  assert.ok(Math.abs(monkeyPose(u,m,u.action,g.time).elapsed-.12)<1e-8)
  g.tick(.06)
  assert.equal(u.action,'Spell2_2')
  for(const frame of [4,8,15,16]){
    const t=u.leap.start+vaultDuration*frame/16
    const pose=monkeyPose(u,m,'Spell2_2',t)
    assert.ok(Math.abs(pose.elapsed*30-frame)<1e-8)
    assert.equal(pose.once,true)
  }
  assert.equal(monkeyPose(u,m,'Stun',3.1),undefined)
  assert.equal(monkeyPose(u,m,'Dead',3.1),undefined)
})

test('Wukong finishes idle skill poses without extending the next command lock',()=>{
  for(const [slot,name] of ['Spell1','Spell2_1','Spell3'].entries()){
    const {g,u,v}=setup()
    g.time=2
    v.x=65
    assert.ok(g.cast(u,slot,east))
    const m={clips,last:name}
    assert.equal(u.action,name)
    assert.equal(u.busy,2+[0,.264,.528][slot])
    assert.equal(monkeyPose(u,m,'Idle',2.4).name,name)
    assert.equal(monkeyPose(u,m,'Run',2.4),undefined)
    assert.equal(monkeyPose(u,m,'Idle',2+(clips[name].rows.length-1)/30+.001),undefined)
    assert.equal(monkeyPose(u,{clips,last:'Run'},'Idle',2.45),undefined)
    g.tick(Math.max(.266,u.busy-g.time))
    v.x=52
    g.attack(u,v)
    assert.equal(u.action,'Atk4_2')
    assert.equal(monkeyPose(u,m,u.action,g.time),undefined)
  }
})

test('Furious Advance distinguishes free distance from the leading edge of the collision box',()=>{
  for(const [x,y,hit] of [[55.9,51.25,true],[55.901,50,false],[53,51.251,false]]){
    const {g,u,v}=setup()
    Object.assign(v,{x,y})
    g.cast(u,1,east)
    g.tick(.065)
    assert.equal(u.x,50)
    assert.equal(v.hp,9000)
    g.tick(.201)
    assert.equal(!!u.double,hit)
    assert.equal(v.hp,hit?8680:9000)
    assert.equal(u.x,54)
  }
})

test('Golden Cudgel scans its four-unit circle for late arrivals and spends each hit once',()=>{
  const {g,u,v}=setup()
  const late=g.add(1,'minion',{x:54.01,y:50},3000,0,1)
  const outside=g.add(1,'minion',{x:54.01,y:50},3000,0,1)
  g.cast(u,2)
  g.tick(.165)
  assert.equal(v.hp,9000)
  g.tick(.001)
  assert.equal(v.hp,8750)
  assert.equal(late.hp,3000)
  const mark=v.mark
  late.x=53
  g.tick(.05)
  assert.equal(late.hp,2750)
  assert.equal(late.mark.left,3)
  g.tick(.05)
  assert.equal(v.hp,8750)
  assert.equal(v.mark,mark)
  outside.x=53
  g.tick(.05)
  assert.equal(outside.hp,3000)
  assert.equal(late.hp,2750)
})

test('stopping Golden Cudgel before release prevents damage and marks',()=>{
  const {g,u,v}=setup()
  g.cast(u,2)
  u.stun=1
  g.tick(.066)
  g.tick(.3)
  assert.equal(v.hp,9000)
  assert.ok(!v.mark&&!g.fx.some(f=>f.monkey==='slam'))
})

test('a follow-up stays queued through staff contact at close and long range',()=>{
  for(const x of [51,56]){
    const {g,u,v}=setup()
    u.empowered=5
    v.x=x
    g.attack(u,v)
    g.tick(.27)
    assert.ok(!u.staffDash)
    assert.ok(requestSkill(g,0))
    assert.ok(!u.shroud)
    assert.equal(v.hp,9000)
    g.tick(.03)
    assert.ok(u.shroud>g.time)
    assert.ok(v.hp<9000)
    assert.ok(!g.input.bufferedSkill)
  }
})

test('the empowered swing hits the long edge of its own box and releases walking at 396 ms',()=>{
  const {g,u,v}=setup()
  v.x=50.5
  const edge=g.add(1,'minion',{x:54.6,y:51.5},3000,0,1)
  const side=g.add(1,'minion',{x:51,y:51.51},3000,0,1)
  u.empowered=5
  g.attack(u,v)
  assert.equal(u.busy,.46)
  g.tick(.3)
  assert.ok(edge.hp<3000)
  assert.equal(side.hp,3000)
  g.walk(u,east,.1)
  assert.equal(u.x,50)
  g.time=.41
  g.walk(u,east,.11)
  assert.ok(Math.abs(u.x-50-.014*g.walkSpeed(u,east))<1e-7)
})

test('all three casts grant seven seconds of staff reach, including the last playable tick',()=>{
  for(let i=0;i<3;i++){
    const {g,u,v}=setup()
    v.x=68
    g.time=1/30
    assert.ok(g.cast(u,i,east))
    assert.equal(u.empowered,211/30)
    for(let j=0;j<209;j++)g.tick(1/30)
    v.x=u.x+5
    assert.equal(g.attackReach(),5)
    assert.equal(staffGuide(g).target,v)
    g.tick(1/30)
    assert.equal(g.time,211/30)
    assert.equal(g.attackReach(),u.hero.range)
    assert.equal(staffGuide(g),undefined)
  }
})

test('Shroud immediately resets an ordinary windup and held Attack spends one charge on the next tick',()=>{
  const {g,u,v}=setup()
  v.x=52
  g.attack(u,v)
  assert.equal(g.shots.length,1)
  g.tick(1/30)
  assert.ok(g.cast(u,0))
  assert.equal(g.shots.length,0)
  assert.equal(u.busy,g.time)
  assert.equal(u.next,g.time)
  assert.equal(monkeyPose(u,{clips,last:'Idle',since:0},'Idle',g.time).name,'Spell1')
  assert.equal(monkeyPose(u,{clips,last:'Run',since:.1},'Idle',.3),undefined)
  g.input.attack=true
  g.input.attackMode='basic'
  g.tick(1/30)
  assert.equal(u.attackAt,2/30)
  assert.equal(u.action,'Atk4_2')
  assert.equal(u.empowered,0)
  assert.ok(u.shroud>g.time)
  assert.equal(g.shots.length,1)
  g.input.attack=false
  for(let i=0;i<8;i++)g.tick(1/30)
  assert.equal(v.hp,9000)
  g.tick(1/30)
  assert.ok(v.hp<9000)
  assert.equal(u.staffCombo,1)
})

test('a second cast renews the staff without extending Shroud or stacking extra strikes',()=>{
  const {g,u,v}=setup()
  g.cast(u,0)
  assert.equal(u.shroud,1.5)
  assert.equal(u.shroudSpeed,1)
  g.tick(6)
  assert.ok(g.cast(u,2))
  assert.equal(u.empowered,13)
  assert.ok(u.shroud<=g.time)
  g.tick(.5)
  g.attack(u,v)
  assert.equal(u.empowered,13)
  g.tick(.05)
  g.attack(u,v)
  assert.equal(u.action,'Atk4_2')
  assert.equal(u.empowered,0)
})
