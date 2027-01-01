import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {contacts} from '../web/lian-po.js'
import {skillDetails} from '../web/skill-details.js'
import {requestSkill} from '../web/skill-buffer.js'
import {projectSequence,projectHits,incomingFire,incomingHits} from '../web/team-aid.js'
import {open} from '../web/nav.js'
import {dashGuide} from '../web/dash.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===105)),u=g.player,e=g.heroes[5]
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.bot=()=>{};g.wave=Infinity;g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:52,y:50,max:5000,hp:5000,shield:0,hero:heroes[1]})
  return {g,u,e}
}
const east={x:1,y:0}
test('Burst Ram launches only units along the dash and uses the correct max health',()=>{
  const {g,u,e}=setup()
  u.y=e.y=48
  const m=g.add(1,'minion',{x:54,y:48},1000,0,1)
  const outside=g.add(1,'minion',{x:54,y:51},1000,0,1)
  g.cast(u,0,east)
  assert.equal(e.hp,e.max)
  assert.equal(u.x,50)
  g.tick(.1)
  assert.equal(e.hp,e.max-55-250)
  assert.equal(m.hp,1000)
  assert.equal(e.stun,.6)
  g.tick(.1)
  assert.equal(m.hp,1000-55-.05*u.max)
  assert.equal(m.launchedUntil,.7)
  g.tick(.1)
  assert.equal(u.x,54.2)
  g.tick(.1)
  assert.equal(u.x,55)
  assert.equal(outside.hp,1000)
})
test('Magma Slam checks range on cast, pulls minions and stays behind after another dash',()=>{
  const {g,u,e}=setup()
  const m=g.add(1,'minion',{x:55,y:50},1500,0,1)
  u.cd[0]=8
  g.cast(u,1)
  assert.equal(u.cd[0],0)
  assert.equal(u.shield,360)
  assert.equal(u.shieldUntil,5)
  g.tick(.2)
  assert.equal(m.x,55)
  g.tick(.05)
  assert.ok(Math.abs(m.x-54.55)<1e-7)
  assert.equal(e.x,52)
  assert.equal(e.slamRate,.15)
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  g.tick(.4)
  assert.equal(u.x,45)
  const dash=g.fx.find(f=>f.slam==='ram')
  assert.deepEqual(dash.p,{x:50,y:50})
  assert.deepEqual(dash.end,{x:u.x,y:u.y})
  g.tick(.36)
  assert.equal(e.hp,4513)
  const blast=g.fx.find(f=>f.slam==='magma')
  assert.deepEqual(blast.p,{x:50,y:50})
  assert.equal(blast.r,5)
  assert.ok(m.max-m.hp>e.max-e.hp)
  assert.ok(u.cd[0]>g.time)
})
test('entering Magma Slam late takes damage but does not reset Burst Ram',()=>{
  const {g,u,e}=setup()
  e.x=60;u.cd[0]=8
  g.cast(u,1)
  e.x=50
  g.tick(1)
  assert.equal(e.hp,4351)
  assert.equal(u.cd[0],8)
})
test('every third attack uses the heavy clip and bonus damage',()=>{
  const {g,u,e}=setup()
  for(let i=0;i<3;i++){
    g.attack(u,e)
    assert.equal(u.action,i===2?'Atk1_Suit':'Atk'+(i+1))
    g.tick(u.next-g.time)
  }
  assert.equal(e.hp,5000-3*u.atk-250)
})
test('Tremor Smash strikes at the recorded wrist contacts, allows steering, and launches on the third hit',()=>{
  const {g,u,e}=setup()
  g.cast(u,2,{...east,distance:2})
  assert.equal(g.cast(u,1),false)
  assert.equal(g.toggleRecall(u),false)
  g.tick(contacts[0]-.01)
  assert.equal(e.hp,5000)
  g.tick(.02)
  assert.equal(e.hp,4800)
  assert.ok(g.fx.some(f=>f.slam==='first'))
  assert.equal(e.slamRate,.15)
  const before=u.y
  g.input.move={x:0,y:1}
  g.tick(contacts[1]-g.time+.001)
  assert.ok(u.y>before)
  assert.equal(e.hp,4400)
  assert.ok(g.fx.some(f=>f.slam==='second'))
  assert.equal(e.slamRate,.3)
  g.input.move={x:0,y:0}
  g.tick(1.4)
  assert.equal(e.hp,3300)
  assert.ok(g.fx.some(f=>f.slam==='finish'))
  assert.equal(e.stun,g.time+1)
  assert.equal(u.tremor,null)
})
test('mid-combo Burst Ram redirects the remaining blows and death cancels queued attacks',()=>{
  const {g,u,e}=setup()
  u.y=e.y=48
  g.cast(u,2,{...east,distance:2})
  g.tick(.81)
  assert.ok(g.cast(u,0,east))
  assert.equal(u.action,'Spell3_Suit')
  assert.equal(u.x,52)
  g.tick(.38)
  assert.equal(u.x,57)
  e.x=51.9
  const hp=e.hp
  g.tick(.15)
  assert.equal(e.hp,hp)
  e.x=u.x
  e.level=15 // Keep the fixed 5000 HP target from leveling on the kill.
  g.hurt(e,u,30000)
  g.tick(1.5)
  assert.equal(e.max-e.hp,5000-hp)
  assert.equal(u.tremor,null)
})

test('Burst Ram lands when the target can act again with stacked control resistance',()=>{
  const {g,u,e}=setup()
  Object.assign(e,{boots:1422,iceArmor:true,rageUntil:2})
  assert.ok(g.cast(u,0,east))
  g.tick(.14)
  assert.equal(e.stun,.14+.5*.9*.75*.85)
  assert.equal(e.launchDuration,e.stun-.14)
  assert.equal(e.launchedUntil,e.stun)
})

test('Magma Slam queues at the landing and resets a second ram without relocating its blast',()=>{
  const {g,u,e}=setup()
  u.y=e.y=48
  e.x=57
  assert.ok(g.cast(u,0,east))
  assert.ok(requestSkill(g,1))
  assert.equal(g.input.bufferedSkill.i,1)
  g.tick(.2)
  assert.ok(!u.magma)
  g.tick(.2)
  assert.equal(u.x,55)
  assert.equal(u.magma.x,55)
  assert.equal(u.cd[0],0)
  const first=g.fx.find(f=>f.slam==='ram')
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  g.tick(.2)
  assert.equal(u.x,52.2)
  assert.equal(u.magma.x,55)
  assert.equal(first.end.x,55)
  g.tick(.2)
  assert.equal(u.x,50)
  g.tick(.71)
  assert.equal(g.fx.find(f=>f.slam==='magma').p.x,55)
})

test('an ultimate impact midway through a ram uses the current location and keeps its strike clock',()=>{
  const {g,u}=setup()
  u.y=48
  assert.ok(g.cast(u,2,{...east,distance:2}))
  g.tick(.81)
  g.tick(.24)
  assert.ok(g.cast(u,0,east))
  g.input.move={x:0,y:1}
  g.tick(.151)
  const second=g.fx.find(f=>f.slam==='second')
  assert.ok(Math.abs(second.p.x-(52+14*.151))<1e-6)
  assert.equal(second.p.y,48)
  assert.equal(u.tremor.stage,2)
  assert.equal(u.action,'Spell3_Suit')
  g.input.move={x:0,y:0}
  g.tick(.25)
  assert.equal(u.x,57)
  g.tick(contacts[2]-g.time+.0001)
  assert.equal(u.tremor,null)
  assert.equal(g.fx.find(f=>f.slam==='finish').p.x,57)
})

test('wall crossings and slides stay on open ground without launching a unit twice',()=>{
  for(const x of [43,46]){
    const {g,u,e}=setup()
    Object.assign(u,{x,y:41})
    Object.assign(e,{x:x+.25,y:41})
    const goal=dashGuide(g,u,0,east,true).end
    assert.ok(g.cast(u,0,east))
    for(let i=0;i<12;i++){
      g.tick(1/30)
      assert.ok(open(u.x,u.y))
      if(i===1)e.x=x+3
    }
    assert.equal(u.sweepDash,null)
    assert.deepEqual({x:u.x,y:u.y},goal)
    assert.equal(e.hp,e.max-305)
  }
})

test('Burst Ram sweeps the entire moving box, including both end caps, exactly once',()=>{
  const {g,u}=setup()
  u.y=48
  const targets=[[-1.5,1.75,true],[-1.51,0,false],[2,1.76,false],[6.5,1.75,true],[6.51,0,false]]
    .map(([x,y,hit])=>[g.add(1,'minion',{x:50+x,y:48+y},1000,0,1),hit])
  g.cast(u,0,east)
  g.tick(.35)
  assert.equal(u.x,54.9)
  assert.equal(targets[3][0].hp,1000)
  g.tick(.02)
  assert.equal(u.x,55)
  assert.ok(u.sweepDash)
  g.tick(.03)
  assert.equal(u.sweepDash,null)
  assert.equal(u.busy,.6)
  for(const [m,hit] of targets)assert.equal(m.hp,hit?1000-55-.05*u.max:1000)
})

test('Magma Slam adds each ring’s rank growth and bonus attack before a single damage event',()=>{
  for(let rank=0;rank<6;rank++)for(const [gap,extra] of [[5,0],[3.3,1],[1.6,2]]){
    const {g,u,e}=setup()
    u.ranks[1]=rank+1
    u.bonus={attack:120,health:1000}
    e.x=u.x+gap
    const edge=325+65*rank+102,ring=162+32*rank+51
    const expected=edge+extra*ring
    assert.deepEqual(skillDetails(u,1,g.time),[(445+72*rank)+' shield',(edge+2*ring)+' center damage'])
    assert.ok(g.cast(u,1))
    assert.equal(u.shield,445+72*rank)
    assert.equal(u.shieldUntil,5)
    for(let n=0;n<29;n++)g.tick(1/30)
    assert.equal(e.hp,5000)
    const hits=incomingHits(g,e)
    assert.equal(hits.length,1)
    assert.equal(hits[0].power,expected)
    g.tick(1/30)
    assert.equal(e.hp,5000-expected)
  }
})

test('Magma Slam uses three nested damage zones and only refreshes Ram inside five units',()=>{
  for(const [d,scale] of [[1.6,2],[1.61,1.5],[3.3,1.5],[3.31,1],[5,1],[5.01,0]]){
    const {g,u,e}=setup()
    e.x=u.x+d
    u.cd[0]=8
    g.cast(u,1)
    assert.equal(u.cd[0],scale?0:8)
    assert.equal(u.busy,1.2)
    g.tick(.999)
    assert.equal(e.hp,5000)
    g.tick(.001)
    assert.equal(e.hp,5000-({0:0,1:325,1.5:487,2:649})[scale])
  }
})

test('Tremor Smash alternates planted strikes and steering without spending a partial tick twice',()=>{
  const {g,u,e}=setup()
  u.y=e.y=48
  g.cast(u,2,{...east,distance:5})
  g.input.move={x:0,y:1}
  const speed=g.walkSpeed(u,g.input.move)*.55
  const check=(at,x,y)=>{
    g.tick(at-g.time)
    assert.ok(Math.abs(u.x-x)<1e-7&&Math.abs(u.y-y)<1e-7,at+'s at '+u.x+','+u.y)
  }
  check(.2,50,48)
  check(.3,53.0303,48)
  check(.4,55,48)
  check(.9,55,48)
  check(1.25,55,48+speed*.3)
  check(1.78,55,48+speed*.3)
  check(2.35,55,48+speed*.8)
  check(2.56,55,48+speed*.8)
  assert.equal(u.busy,3)
})

test('Tremor Smash outer hits and bonus hits use the APK radii and contact ticks',()=>{
  for(const [distance,first] of [[3.5,310],[3.51,250],[5,250],[5.01,0]]){
    const {g,u,e}=setup()
    u.bonus={attack:100}
    e.x=u.x+distance
    g.cast(u,2,{...east,distance:0})
    const ticks=[]
    let last=e.hp
    for(let i=1;i<=78;i++){
      g.tick(1/30)
      if(i===23)assert.equal(e.max-e.hp,first)
      if(e.hp!==last)ticks.push(i)
      last=e.hp
    }
    assert.deepEqual(ticks,first?[23,36,77]:[])
  }
})

test('Spirit decay starts on the 150th tick after combat and repeats every 15 ticks',()=>{
  for(const start of [26,80]){
    const {g,u,e}=setup()
    g.time=start/30
    u.spirit=100
    if(start===26)g.hurt(u,e,10,true)
    else g.hurt(e,u,10,true)
    for(let tick=1;tick<=180;tick++){
      g.tick(1/30)
      const losses=tick<150?0:1+Math.floor((tick-150)/15)
      assert.equal(u.spirit,100-10*losses,'combat at '+start+', tick '+tick)
    }
  }
})

test('Spirit builds between the opening cut and the shadow without changing a live bar',()=>{
  const {g,u,e}=setup()
  Object.assign(e,{hero:heroes.find(h=>h.id===153),ranks:[1,1,1],revealed:30,nextShop:100})
  Object.assign(u,{hp:3000,max:5000,nextShop:100})
  assert.ok(g.cast(e,0,east))
  const state=()=>[u.hp,u.spirit,u.fullSpiritAt,u.combatUntil,u.decay]
  const before=state()
  const cuts=projectSequence(g,u,incomingHits(g,u))
  assert.deepEqual(cuts.map(e=>e.hit.at),[6/30,14/30])
  assert.ok(cuts[1].damage<cuts[0].damage)
  assert.deepEqual(state(),before)
  for(let n=0;n<14;n++){
    const now=state()
    assert.equal(incomingFire(g,u).health,cuts[1].hp)
    assert.deepEqual(state(),now)
    g.tick(1/30)
    if(n===5)assert.equal(u.hp,cuts[0].hp)
  }
  assert.equal(u.hp,cuts[1].hp)
})

test('Spirit projects decay, recovery, capped resistance and contact order on the combat clock',()=>{
  for(const mode of ['decay','blocked','shield','pure','magic','cap','simultaneous']){
    const {g,u,e}=setup()
    Object.assign(u,{hp:2500,max:5000,nextShop:100,spirit:mode==='cap'?99:30,combatUntil:mode==='cap'?5:3/30})
    e.nextShop=100
    if(mode==='blocked')u.invulnerable=4/30
    if(mode==='shield')Object.assign(u,{shield:500,shieldUntil:2})
    const first=mode==='decay'?19:3
    const hits=[first,mode==='simultaneous'?first:26].map((tick,i)=>({
      u:e,power:400,at:tick/30,pure:mode==='pure'&&!i,magic:mode==='magic'
    }))
    const copy=()=>[u.hp,u.spirit,u.fullSpiritAt,u.decay,u.shield,u.combatUntil]
    const before=copy()
    const events=projectSequence(g,u,hits)
    const fire=projectHits(g,u,hits.filter(hit=>!(u.invulnerable>hit.at)))
    assert.deepEqual(copy(),before)
    for(const hit of hits)g.later(e,hit.at,()=>g.hurt(e,u,hit.power,hit.magic,hit.pure,false,'Test'))
    for(let n=1;n<=Math.round(hits[1].at*30);n++)g.tick(1/30)
    assert.equal(u.hp,events.at(-1).hp,mode)
    assert.equal(u.hp,fire.health,mode)
    if(mode==='cap')assert.equal(u.spirit,100)
    if(mode==='simultaneous')assert.equal(events[0].damage,events[1].damage)
  }
})
