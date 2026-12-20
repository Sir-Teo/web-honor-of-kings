import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {readFileSync} from 'node:fs'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'
import {groundTempest,tempestPoint} from '../web/kaizer.js'
import {frameMotion} from '../web/frame-motion.js'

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

test('Vortex Brand bounces once per enemy and rewards only a completed return',()=>{
  const {g,u,a,b,advance}=arena(),hits=[]
  g.hurt=(owner,target,n)=>hits.push([target.x,n])
  u.hp-=1000;u.bonus={attack:100,health:500}
  const hp=u.hp
  g.cast(u,0,east)
  const full=u.cd[0]
  advance(13)
  assert.deepEqual(hits,[])
  advance(15)
  assert.deepEqual(hits,[[56,685],[58,685]])
  assert.equal(a.brandPenalty,.8)
  assert.equal(b.brandPenalty,.3)
  assert.equal(u.hp,hp)
  assert.equal(u.cd[0],full)
  u.x=45
  advance(11)
  assert.equal(u.blade.target,u)
  advance(17)
  assert.equal(u.blade,null)
  assert.equal(u.hp,hp+725)
  assert.ok(Math.abs(u.cd[0]-full*.7)<1e-6)
  assert.equal(u.brandRate,.3)
  assert.equal(hits.length,2)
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
  advance(10);assert.deepEqual(hits,[480]);assert.ok(!a.launchedUntil)
  b.x=54
  advance(15);assert.deepEqual(hits,[480,320,320])
  assert.ok(a.launchedUntil>g.time&&b.launchedUntil>g.time)
  advance(18)
  g.attack(u,a)
  assert.equal(u.action,'Spell2_1')
  assert.equal(u.tempestDash.shot.damage,u.atk+290)
  assert.equal(g.shots.length,0)
  assert.equal(u.x,50)
  advance(4);assert.ok(u.x>50&&u.x<51.5)
  advance(7);assert.equal(u.x,51.5)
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
  advance(10)
  u.y=51
  advance(32)
  const swings=effects.filter(f=>f.kaizer)
  assert.deepEqual(swings.map(f=>f.kaizer),['slash','launch'])
  assert.deepEqual(swings.map(f=>f.end),[{x:55,y:50},{x:55,y:51}])
  g.cast(u,2)
  advance(55)
  assert.ok(u.summoning>g.time)
  advance(10)
  u.y=52
  advance(480)
  const pulses=effects.filter(f=>f.kaizer==='pulse')
  assert.equal(effects.find(f=>f.kaizer==='transform').p.y,51)
  assert.equal(pulses.length,16)
  assert.ok(pulses.every(f=>f.p.y===52&&f.r===4))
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
    assert.ok(Math.abs(end/u.busy*(clip.rows.length-1)-contact)<1e-6)
    assert.equal(u.swingMotion.contact,end)
    g.tick(end-.0001)
    assert.equal(a.hp,hp)
    g.tick(.0002)
    assert.ok(a.hp<hp)
    assert.equal(u.x,54.5)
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
    g.tick(.14)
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
