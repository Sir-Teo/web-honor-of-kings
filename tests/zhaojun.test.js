import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {chill,frostPenalty,frostAttackPenalty,iceShield} from '../web/zhaojun.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===152)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3],level:15,magic:200})
  const e=g.add(1,'minion',{x:54,y:50},20000,10,5)
  return {g,u,e,step:n=>{for(let i=0;i<n;i++)g.tick(1/30)}}
}

test('chill fades over two seconds and slows both walking and attacking',()=>{
  const {g,u,e}=arena()
  chill(u,e,0)
  g.attack(e,u)
  assert.ok(Math.abs(e.next-1/.47)<1e-8)
  g.walk(e,{x:-1,y:0},.1)
  assert.ok(Math.abs(54-e.x-e.speed*.075)<1e-6)
  assert.equal(frostPenalty(e,1),.125)
  assert.equal(frostAttackPenalty(e,1),.265)
  assert.equal(frostAttackPenalty(e,2),0)
  assert.equal(frostPenalty(e,2),0)
  e.indomitable=5
  chill(u,e,3)
  assert.equal(frostPenalty(e,3),0)
})

test('high rank ice skills scale separately and only reward hits during the freeze',()=>{
  const {g,u,e,step}=arena()
  g.cast(u,1)
  step(36)
  assert.equal(e.max-e.hp,600)
  g.cast(u,0)
  step(9)
  assert.equal(e.max-e.hp,600+800+340)
  assert.ok(e.revealed>g.time)
  step(80)
  const hp=e.hp
  g.hurt(u,e,100,true)
  assert.equal(hp-e.hp,100)
})

test('lingering frost never repeats its strike or follows an escaping enemy',()=>{
  const {g,u,e,step}=arena()
  const aim={x:1,y:0,distance:4}
  assert.ok(g.cast(u,0,aim))
  step(8)
  assert.equal(e.hp,e.max)
  assert.ok(!g.fx.some(f=>f.iceBurst))
  step(1)
  const ground=g.fx.find(f=>f.iceBurst)
  assert.equal(ground.duration,1.5)
  const hp=e.hp
  assert.equal(e.max-hp,800)
  step(32)
  assert.equal(e.hp,hp)
  assert.ok(g.fx.includes(ground))
  step(15)
  assert.ok(!g.fx.includes(ground))
  assert.ok(g.cast(u,1,aim))
  step(36)
  const cracks=g.fx.find(f=>f.prisonHit)
  assert.equal(cracks.duration,1.7)
  assert.equal(e.hp,hp-600)
  e.frozen=e.stun=0
  e.x=58
  step(30)
  assert.ok(g.fx.includes(cracks))
  assert.deepEqual(cracks.p,{x:54,y:50})
  step(23)
  assert.equal(e.hp,hp-600)
  assert.ok(!g.fx.includes(cracks))
})

test('Mana Shield cleanses the triggering prison without suppressing later chill',()=>{
  const {g,u,step}=arena(),v=g.heroes[5]
  Object.assign(v,{x:54,y:50,hp:3000,max:10000,shield:0,magicItems:new Set([1227]),
    magic:210,bonus:{},invulnerable:0,hero:heroes.find(h=>h.id===109)})
  g.cast(u,1,{x:1,y:0,distance:4})
  step(8)
  assert.equal(g.warnings.length,0)
  step(1)
  const fx=g.fx.find(f=>f.kind==='prison')
  assert.equal(fx.team,u.team)
  assert.equal(fx.duration,.9)
  assert.equal(fx.r,2.5)
  step(26)
  assert.ok(!v.manaShield)
  step(1)
  assert.ok(v.manaShield>0)
  assert.deepEqual([v.stun,v.frozen,v.frostEnd],[0,0,0])
  assert.ok(!v.prisonAt&&!v.prisonUntil)
  g.cast(u,0,{x:1,y:0,distance:4})
  step(9)
  assert.ok(v.frostEnd>g.time)
})

test('Winter Is Here applies ten pulses to enemies inside and restores the scaled shield',()=>{
  const {g,u,e,step}=arena()
  u.shield=0
  u.combatUntil=5
  g.cast(u,2)
  step(5)
  assert.equal(u.shield,0)
  step(1)
  assert.equal(u.shield,1016)
  step(166)
  assert.equal(e.max-e.hp,4700)
  assert.ok(e.frostEnd>g.time)
  assert.ok(!g.fx.some(f=>f.kind==='winter'))
})

test('physical hits chill attackers and breaking the ice shield hits nearby units',()=>{
  const {g,u,e,step}=arena()
  e.x=53
  iceShield(u)
  g.hurt(e,u,100,true)
  assert.equal(frostPenalty(e,0),0)
  g.hurt(e,u,1000)
  assert.equal(frostPenalty(e,0),.25)
  assert.equal(frostAttackPenalty(e,0),.53)
  step(2)
  assert.equal(e.max-e.hp,950)
})

test('the third attack sends three separate icicles with level and magic scaling',()=>{
  const {g,u,e,step}=arena()
  u.hits=2
  g.attack(u,e)
  assert.deepEqual(g.shots.map(s=>[s.ice,s.damage,s.offset]),[[true,144,-1],[true,144,0],[true,144,1]])
  step(5)
  assert.equal(e.max-e.hp,144)
  step(3)
  assert.equal(e.max-e.hp,288)
  step(3)
  assert.equal(e.max-e.hp,432)
  assert.ok(e.frostEnd>g.time)
})

test('ice impacts stay at the hit position and a late entrant starts its own sequence on the next scan',()=>{
  const {g,u,e,step}=arena()
  const other=g.add(1,'minion',{x:70,y:50},20000,10,5)
  u.shield=0
  u.combatUntil=5
  g.cast(u,2,{x:1,y:0,distance:4})
  step(6)
  const storm=g.fx.find(f=>f.kind==='winter')
  assert.equal(storm.r,5)
  step(14)
  assert.equal(storm.pulse,-1)
  assert.equal(e.hp,e.max)
  step(1)
  assert.equal(storm.pulse,0)
  assert.deepEqual(storm.impacts.map(hit=>hit.unit),[e])
  other.x=53
  e.x=70
  step(2)
  assert.equal(storm.impacts[0].x,54)
  assert.equal(storm.impacts.length,1)
  step(1)
  assert.equal(storm.impacts[1].unit,other)
  assert.equal(storm.impacts[1].scan,1)
  assert.equal(other.max-other.hp,470)
  step(12)
  assert.equal(other.max-other.hp,470)
  step(3)
  assert.equal(other.max-other.hp,940)
  assert.equal(storm.pulse,1)
  assert.deepEqual(storm.impacts.map(hit=>hit.unit),[other])
})

test('falling icicles land with all ten pulses and stop before the storm ends',async()=>{
  const {readFileSync}=await import('node:fs')
  const {fall}=JSON.parse(readFileSync(new URL('../web/assets/winter.json',import.meta.url)))
  const {Object3D,Vector3}=await import('../web/lib/three.module.min.js')
  const {fallPhase,dropShard}=await import('../web/winter-effects.js')
  assert.equal(fall.rate,60)
  const mesh=new Object3D()
  for(let i=0;i<10;i++){
    const at=i*.5
    const hit=fallPhase(at,fall)
    assert.deepEqual(hit,{height:0,depth:0,scale:1,pulse:i})
    dropShard(mesh,fall,hit,4,6,.7,1)
    const tip=mesh.localToWorld(new Vector3(0,-1.338726,0))
    assert.ok(tip.distanceTo(new Vector3(4,0,6))<.00001)
    if(i){
      const mid=fallPhase(at-10.5/60,fall)
      assert.ok(Math.abs(mid.height-5.25)<.001)
      assert.ok(Math.abs(mid.depth+2.1)<.001)
    }
    assert.ok(fallPhase(at+.1,fall).scale<1)
  }
  assert.equal(fallPhase(4.8,fall),null)
})

test('a partially depleted Frozen Heart replenishes only after five seconds away from combat',()=>{
  const {g,u,e}=arena()
  iceShield(u)
  e.x=55
  g.hurt(e,u,100,true)
  assert.equal(u.shield,916)
  g.tick(4)
  g.hurt(u,e,30,true)
  g.tick(4.99)
  assert.equal(u.shield,916)
  g.tick(.02)
  assert.equal(u.shield,1016)
  assert.equal(e.max-e.hp,30)
  assert.equal(g.fx.some(f=>f.shatter),false)
})

test('Winter Is Here shatters the old shield around Wang, independently of the storm location',()=>{
  const {g,u,e,step}=arena()
  iceShield(u)
  g.hurt(e,u,100,true)
  e.x=48
  const far=g.add(1,'minion',{x:60,y:50},20000,10,5)
  assert.ok(g.cast(u,2,{x:1,y:0,distance:10}))
  step(5)
  assert.equal(u.shield,916)
  step(1)
  assert.equal(u.shield,1016)
  assert.equal(g.fx.filter(f=>f.shatter).length,1)
  Object.assign(u,{x:61,y:55}) // Move outside the burst, clear of jungle protection.
  step(1)
  assert.equal(e.max-e.hp,950)
  assert.equal(far.hp,far.max)
  step(14)
  assert.equal(far.max-far.hp,470)
  assert.ok(e.frostEnd>g.time)
  step(14)
  assert.equal(e.max-e.hp,950)
})

test('a lethal shield break holds its origin and contacts across movement and defeat',()=>{
  const {g,u,e,step}=arena()
  const other=g.add(1,'minion',{x:55.01,y:50},20000,10,5)
  const protectedUnit=g.add(1,'minion',{x:51,y:50},20000,10,5)
  protectedUnit.invulnerable=.01
  g.hurt(e,u,1e6,false,true)
  assert.equal(u.hp,0)
  const burst=g.fx.find(f=>f.shatter)
  assert.deepEqual(burst.p,{x:50,y:50})
  Object.assign(u,{x:60,y:55,magic:1200})
  other.x=52
  e.x=58
  step(2)
  assert.equal(e.max-e.hp,950)
  assert.equal(other.hp,other.max)
  assert.equal(protectedUnit.hp,protectedUnit.max)
  assert.equal(u.hp,0)
})

test('replacing a broken shield cannot duplicate the burst or strike a new life',()=>{
  const {g,u,e,step}=arena()
  g.hurt(e,u,u.shield,true)
  assert.equal(u.shield,0)
  e.life++
  g.cast(u,2,{x:-1,y:0,distance:9})
  step(6)
  assert.equal(u.shield,1016)
  assert.equal(e.hp,e.max)
  assert.equal(g.fx.filter(f=>f.shatter).length,1)
})

test('movement resumes after release while the basic attack still waits for recovery',()=>{
  for(const [slot,ticks,recovery] of [[0,9,.5],[1,9,.528],[2,6,.5]]){
    const {g,u,e,step}=arena()
    assert.ok(g.cast(u,slot,{x:1,y:0,distance:4}))
    g.input.move={x:0,y:1}
    step(ticks-1)
    assert.equal(u.y,50)
    assert.equal(g.cast(u,(slot+1)%3),false)
    step(1)
    assert.equal(u.shotReady,0)
    assert.equal(u.y,50)
    assert.equal(u.busy,recovery)
    step(1)
    assert.ok(Math.abs(u.y-50-g.walkSpeed(u)/30)<1e-7)
    g.attack(u,e)
    assert.equal(u.hits??0,0)
    step(Math.ceil(recovery*30)-ticks-1)
    g.attack(u,e)
    assert.ok(g.shots[0].launch)
    assert.equal(u.hits,0)
    step(6)
    assert.equal(u.hits,1)
  }
})

test('control can stop the windup but cannot move or cancel a released prison',()=>{
  for(const slot of [0,1,2]){
    const {g,u,e,step}=arena()
    assert.ok(g.cast(u,slot,{x:1,y:0,distance:4}))
    u.stun=.1
    step(40)
    assert.ok(!u.iceCast&&!u.shotReady&&!u.castMotion)
    assert.equal(e.hp,e.max)
    assert.ok(!g.fx.some(f=>f.kind==='winter'||f.iceBurst||f.prisonHit))
    assert.equal(g.scouts.length,0)
    assert.ok(u.cd[slot]>g.time)
  }
  const {g,u,e,step}=arena()
  assert.ok(g.cast(u,1,{x:1,y:0,distance:4}))
  step(9)
  u.stun=2
  u.x=45
  e.x=56.51
  const edge=g.add(1,'minion',{x:56.5,y:50},20000,10,5)
  step(26)
  assert.ok(!edge.frozen)
  step(1)
  assert.ok(edge.frozen>g.time)
  assert.equal(e.hp,e.max)
  assert.deepEqual(g.fx.find(f=>f.prisonHit).p,{x:54,y:50})
})

test('Shattered Ice separates the damage circle from the larger scouting area',()=>{
  const {g,u,e,step}=arena()
  const inside=g.add(1,'minion',{x:57,y:50},20000,10,5)
  const outside=g.add(1,'minion',{x:57.01,y:50},20000,10,5)
  assert.ok(g.cast(u,0,{x:1,y:0,distance:4}))
  e.x=49
  step(9)
  assert.equal(inside.max-inside.hp,800)
  assert.equal(outside.hp,outside.max)
  assert.equal(e.hp,e.max)
  assert.equal(g.fx.find(f=>f.iceBurst).r,3)
  assert.equal(g.scouts[0].range,5)
})

test('Prison only marks surviving victims that actually freeze, including at the edge',()=>{
  const {g,u,e,step}=arena()
  const extra=properties=>Object.assign(g.add(1,'minion',{x:54,y:50},20000,10,5),properties)
  const blocked=extra({invulnerable:1.21}),dead=extra({hp:1}),resist=extra({indomitable:1.21})
  const edge=extra({x:56.5,boots:1422}),outside=extra({x:56.51})
  assert.ok(g.cast(u,1,{x:1,y:0,distance:4}))
  step(36)
  assert.equal(e.prisonAt,g.time)
  assert.equal(e.prisonUntil,g.time+2.5)
  assert.equal(edge.prisonUntil,g.time+2.5*.75)
  assert.equal(dead.hp,0)
  for(const v of [dead,blocked,resist,outside])assert.ok(!v.prisonAt&&!v.prisonUntil)
})

test('Frozen Heart refreshes on tick 150 after either kind of combat',()=>{
  for(const incoming of [true,false]){
    const {g,u,e,step}=arena()
    g.time=26/30
    iceShield(u)
    const full=u.shield
    u.shield-=50
    if(incoming)g.hurt(e,u,10,true)
    else g.hurt(u,e,10,true)
    e.hp=0
    step(149)
    assert.ok(u.shield<full)
    step(1)
    assert.equal(u.shield,full)
  }
})
