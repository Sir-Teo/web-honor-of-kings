import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flameOrigins} from '../web/assets/shot-origins.js'
import {sampleAngela} from '../tools/shot-origins.mjs'
import {fireStep,fireDistance,fireContact} from '../web/angela-path.js'
import {flamePoint,flameFrame,flameRelease} from '../web/angela.js'
import {Mesh} from '../web/lib/three.module.min.js'
import {cinderLayers,drawBeamGuard} from '../web/flame-layers.js'
import {frameMotion} from '../web/frame-motion.js'
import {fieldLift} from '../web/attack-motion.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const data=JSON.parse(readFileSync('web/assets/flames.json'))
function cast(slot,v={x:1,y:0}){
  const g=new Match(heroes.find(h=>h.id===142))
  const u=Object.assign(g.player,{x:45,y:50,ranks:[1,1,1]})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  assert.ok(g.cast(u,slot,v))
  return g
}

test('both spells leave Prop1 at the corresponding Spell1 and Spell2 poses in every direction',()=>{
  assert.deepEqual(flameOrigins,sampleAngela())
  assert.deepEqual([0,1,2].map(i=>flameRelease(0,i)),[.2,.2,.2])
  assert.equal(flameRelease(1),.2)
  for(const v of [{x:1,y:0},{x:0,y:-1},{x:.6,y:-.8}]){
    for(const slot of [0,1]){
      const g=cast(slot,v),u=g.player
      assert.equal(g.fireballs.length,slot?1:5)
      for(const b of g.fireballs){
        const p=flamePoint(b)
        const [,,forward,side,height]=flameOrigins[slot][Math.abs(b.lane)]
        close((p.x-u.x)*v.x+(p.y-u.y)*v.y,forward)
        close((p.x-u.x)*v.y-(p.y-u.y)*v.x,side)
        close(p.height,height+fieldLift)
        close(b.release,g.time+flameRelease(slot,b.lane))
        assert.deepEqual(flamePoint({...b,left:b.reach-3}),{x:b.x,y:b.y,height:1})
      }
    }
  }
})

test('MeiLin tiers retain tint, delays, mesh alpha and independent texture scroll speeds',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['barrage-halo','cinders-mask','cinders-spiral','cinders-flame']){
    assert.equal(sources[key+'.png'].match,'visual')
  }
  assert.deepEqual(data.tracks.scroll.map(a=>a[4]),[-5,-10])
  assert.equal(data.vortex.rgba.length,260*4)
  assert.equal(data.tracks.standard.cinders.ring.rate,2)
  for(const level of ['standard','eco']){
    const tier=data.tracks[level]
    assert.deepEqual(tier.cast.orb.tint,tier.fly.orb.tint)
    assert.equal(tier.fly.orb.tint[3],2)
    assert.equal(!!tier.fly.halo,level==='standard')
    function at(age,reduced=false){
      const layers={}
      cinderLayers(tier,age,reduced,(key,frame,lift,turn,sx,sy,sz)=>{
        layers[key]={frame,lift,turn,sx,sy,sz}
      })
      return layers
    }
    assert.ok(at(.1).burst)
    assert.ok(!at(.1,true).burst)
    assert.ok(!at(.19).funnels)
    assert.ok(at(.2).funnels)
    const active=at(.4)
    assert.ok(!active.burst&&active.center&&active.funnels.turn)
    assert.equal(at(.4,true).funnels.turn,0)
    assert.equal(!!active.ring,level==='standard')
    assert.equal(!!active.floor,level==='standard')
    assert.deepEqual(Object.keys(at(2.65)),['center'])
    assert.deepEqual(at(2.7),{})
    assert.deepEqual(at(3),{})
  }
})

test('subframes stop at the first visible blocking unit without applying damage or exposing hidden targets',()=>{
  for(const slot of [0,1]){
    const g=cast(slot)
    const b=g.fireballs.find(p=>!p.lane)
    Object.assign(b,{x:50,left:b.reach-5,launched:true})
    const wave=g.add(1,'minion',{x:slot?50.85:50.1,y:50},2000,0,1)
    const hero=Object.assign(g.heroes[5],{x:slot?51:50.5,y:50})
    const hp=hero.hp
    const sample=(...hidden)=>flameFrame(g,b,1/30,.5,new Set(hidden))
    close(sample().x,slot?50.05:50.125)
    close(sample(wave).x,50.125)
    close(sample(hero,wave).x,50+(slot?14.5/60:fireStep(5,1/60)))
    assert.equal(hero.hp,hp)
    assert.equal(wave.hp,2000)
    assert.equal(b.x,50)
    assert.equal(b.left,b.reach-5)
    assert.ok(!b.seen?.size)
  }
})

test('high refresh frames interpolate only released fireballs and respect team sight',()=>{
  const g=cast(0)
  const view=frameMotion(g,new Set())
  const step=()=>{view.capture();g.tick(1/30)}
  function sample(remainder){
    view.prepare(remainder)
    view.project(()=>true)
    return view.flight.fireballs
  }
  for(let i=0;i<5;i++)step()
  assert.equal(sample(.032).length,0)
  for(const count of [5,5,5]){
    step()
    for(const hz of [60,90,120]){
      const projected=sample(1/hz)
      assert.equal(projected.length,count)
      close(projected.find(p=>!p.lane).age,g.time-.2+1/hz)
    }
  }
  g.units=[g.player]
  g.player.y=20
  assert.equal(sample(.01).length,0)
})

test('both MeiLin shields delay the shell, and reduced motion holds the low-tier cap still',()=>{
  const draw=(tier,age,reduced=false)=>{
    const meshes={},pools={}
    for(const key of ['shell','rim'])pools[key]={take(alpha){
      const mesh=meshes[key]=new Mesh()
      mesh.material.opacity=alpha
      return mesh
    }}
    drawBeamGuard(pools,data.guard[tier],4,9,age,Math.PI/2,1,reduced)
    return meshes
  }
  assert.equal(data.shieldRim.name,'anqila_qiu02_RM')
  for(const tier of ['standard','eco']){
    assert.deepEqual(draw(tier,.099),{})
    const {shell,rim}=draw(tier,.1)
    assert.ok(!rim)
    close(shell.scale.x,2.7)
    close(shell.position.y,1.014)
    assert.equal(draw(tier,.6).rim!=null,tier==='eco')
  }
  const {rim}=draw('eco',.6)
  close(rim.position.x,4-.68)
  close(rim.position.z,9+.03)
  close(rim.scale.x,2.71698117)
  const still=draw('eco',.6,true).rim
  close(still.quaternion.angleTo(draw('eco',1.6,true).rim.quaternion),0)
  close(still.quaternion.angleTo(rim.quaternion),.5*.872665)
})

test('cursor distance and touch drag select the same focal point on all five accelerating tracks',()=>{
  for(const [aim,focus] of [[{distance:3},3],[{fraction:1/3},3],[{distance:20},9],[{fraction:1},9]]){
    const g=cast(0,{x:1,y:0,...aim})
    g.tick(.199)
    assert.ok(g.fireballs.every(p=>!p.launched))
    g.tick(.001)
    assert.deepEqual(g.fireballs.map(p=>p.lane).sort((a,b)=>a-b),[-2,-1,0,1,2])
    for(const p of g.fireballs){
      assert.ok(p.launched)
      close(p.x,43)
      close(p.y,50+p.lane)
      const travel=Math.hypot(focus+2,p.lane)
      close(p.x+p.v.x*travel,45+focus)
      close(p.y+p.v.y*travel,50)
      close(fireDistance(fireContact(p,travel)),travel)
    }
    g.tick(.4)
    const center=g.fireballs.find(p=>p.lane===0)
    close(center.x,43+13*.4+10*.4**2)
    close(fireContact(center,13*.6+10*.6**2-(center.x-43)),.2)
    g.tick(.257)
    assert.equal(g.fireballs.length,5)
    g.tick(.001)
    assert.equal(g.fireballs.length,0)
  }
})

test('each Chaos Cinders pulse uses its own moving center even when a step crosses several pulses',()=>{
  const g=cast(1)
  g.tick(.89)
  const c=g.cinders[0]
  close(c.x,55)
  close(c.radius,2.2)
  const trailing=g.add(1,'minion',{x:53.4,y:50},9000,0,0)
  const leading=g.add(1,'minion',{x:59,y:50},9000,0,0)
  const hits=[]
  c.hit=unit=>{hits.push(unit)}
  g.tick(2.51)
  close(c.x,57.51)
  assert.equal(c.ticks,6)
  assert.deepEqual(hits.map(u=>u.x),[trailing.x,leading.x,leading.x])
})

test('Angela and her target return to base speed on the exact expiry tick',()=>{
  for(const tick of [13,14]){
    const g=cast(1)
    const u=g.player,e=Object.assign(g.heroes[5],{x:48.75,y:50})
    const normal=g.walkSpeed(e)
    g.tick(tick/30)
    assert.equal(u.blaze,1)
    assert.equal(e.burning,1)
    close(g.walkSpeed(u),3.6*1.02)
    close(g.walkSpeed(e),normal*.7)
    // Move the target out so the next pulse cannot refresh either effect.
    e.y=60
    g.tick(44/30)
    close(g.walkSpeed(e),normal*.7)
    g.tick(1/30)
    close(g.walkSpeed(e),normal)
    g.tick(44/30)
    close(g.walkSpeed(u),3.6*1.02)
    g.tick(1/30)
    close(g.walkSpeed(u),3.6)
    assert.equal(e.burningUntil,g.time)
  }
})
