import {readFileSync} from 'node:fs'
import {shadowDelay,shadowElapsed,doubleEnd} from '../web/double-motion.js'
import {splitPools} from '../web/split-effects.js'
import {splitEffects} from '../web/assets/split-effects.js'
import * as T from '../web/lib/three.module.min.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {requestSkill} from '../web/skill-buffer.js'
import {strikeRoute,strikePath,shadowRank,shadowCooldown,slingSlow} from '../web/gao.js'
import {shadowSummary,skillSummary,skillDetails} from '../web/skill-details.js'
import {heroes} from '../web/heroes.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===153)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(a,{x:56,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,a,b,advance}
}
const east={x:1,y:0}

test('Shadow follows Strike ranks while the current cast keeps its original cooldown',()=>{
  const {g,u}=scene(),casts=[]
  Object.assign(u,{ranks:[6,6,0],level:15,points:3})
  g.onCooldown=i=>casts.push(i)
  assert.equal(shadowRank(u),1)
  assert.ok(g.shadow(u))
  assert.equal(shadowSummary(g),'Rank 1 · 24s cooldown · 24s left')
  assert.equal(g.upgrade(u,3),false)
  for(let rank=2;rank<=4;rank++){
    assert.ok(g.upgrade(u,2))
    assert.equal(shadowRank(u),rank)
    assert.equal(shadowCooldown(u),24)
    assert.equal(u.shadowReady,24)
    assert.equal(u.shadowDuration,24)
    assert.equal(g.shadow(u),false)
  }
  assert.equal(shadowSummary(g),'Rank 4 · 24s cooldown · 24s left')
  assert.deepEqual(casts,[3])
  g.time=24
  assert.equal(shadowSummary(g),'Rank 4 · 24s cooldown · Ready')
  assert.ok(g.shadow(u))
  assert.equal(u.shadowReady,48)
  assert.deepEqual(casts,[3,3])
})

test('Sling snapshots bonus stats at cast but checks missing HP at detonation',()=>{
  for(const attack of [0,1,25,49,50,51,99]){
    const {g,u,a,advance}=scene(),hits=[]
    u.bonus={attack,health:500}
    const details=skillDetails(u,1,0)
    assert.ok(details.includes('750 HP on follow-up'))
    assert.ok(details.includes('280 + '+(1200+attack*2)/100+'% missing HP on expiry'))
    g.hurt=(_,v,n)=>hits.push(n)
    assert.ok(g.cast(u,1,east))
    u.bonus={attack:500,health:0}
    advance(11)
    assert.equal(a.dagger.heal,750)
    assert.equal(a.dagger.rate,(1200+attack*2)/10000)
    advance(89)
    assert.equal(hits.length,1)
    a.hp=a.max-1000
    advance(1)
    assert.equal(a.dagger,null)
    assert.ok(Math.abs(hits[1]-(400+attack*.2))<1e-8)
  }
})

test('Sling slows in half-second steps and Tough shortens only the slow',()=>{
  for(const boots of [0,1422]){
    const {g,u,a,advance}=scene()
    Object.assign(a,{boots,nextShop:100})
    assert.ok(g.cast(u,1,east))
    advance(11)
    for(let tick=0;tick<90;tick++){
      assert.ok(a.dagger)
      const expected=boots&&tick>=68?0:.9-.15*Math.floor(tick/15)
      assert.ok(Math.abs(slingSlow(a,g.time)-expected)<1e-8,'boots '+boots+' tick '+tick)
      advance(1)
    }
    assert.equal(slingSlow(a,g.time),0)
    assert.equal(a.dagger,null)
  }
})

test('Only the first basic attack, Split or Strike spends Sling and heals Gao',()=>{
  for(const follow of ['basic',0,2]){
    const {g,u,a,advance}=scene()
    g.settings.autoAttack=false
    Object.assign(a,{x:52,hp:20000,max:20000})
    u.hp=u.max-1500
    assert.ok(g.cast(u,1,east))
    advance(10)
    for(const cause of ['Countersiege','Hunt','Fury','Sling']){
      g.hurt(u,a,30,false,true,cause==='Countersiege',cause)
      assert.ok(!a.dagger.triggered)
    }
    const hp=u.hp
    if(follow==='basic')g.attack(u,a)
    else assert.ok(g.cast(u,follow,east))
    advance(22)
    assert.ok(a.dagger.triggered,follow)
    assert.ok(a.stun>g.time)
    assert.equal(u.hp,hp+700)
    const end=a.stun
    g.hurt(u,a,30)
    assert.equal(a.stun,end)
    assert.equal(u.hp,hp+700)
  }
})

test('Sling pierces minions in order and detonates on missing health without self-triggering',()=>{
  const {g,u,a,b,advance}=scene()
  const minion={kind:'minion',team:a.team,hp:2000,max:2000,x:53,y:50}
  g.units.push(minion)
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  u.bonus={attack:100,health:500}
  g.cast(u,1,east)
  advance(5);assert.equal(hits.length,0)
  advance(1);assert.deepEqual(hits,[[53,490]])
  advance(5);assert.deepEqual(hits,[[53,490],[56,490]])
  assert.equal(g.daggers.length,0)
  assert.ok(!b.dagger)
  assert.equal(a.dagger.heal,750)
  assert.ok(a.daggerSlow>g.time)
  g.units.pop()
  a.hp=a.max-1000
  advance(91)
  assert.equal(a.dagger,null)
  assert.deepEqual(hits.at(-1),[56,420])
})
test('Split sends a single double to the lower HP hero',()=>{
  const {g,u,a,b,advance}=scene()
  u.face=east
  a.x=52;b.x=53.5;a.hp=2500;b.hp=1800
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  g.cast(u,0)
  advance(5);assert.deepEqual(hits,[])
  advance(1);assert.deepEqual(hits,[[52,800],[53.5,800]])
  assert.ok(!u.double)
  advance(2)
  const flight=g.queue.find(j=>j.fn.field?.kind==='shadow').fn.field.flight
  assert.ok(Math.abs(Math.hypot(flight.x-55,flight.y-45)-40*(8/30-.25))<1e-8)
  assert.ok(u.double.y===flight.y&&flight.y<b.y)
  advance(5);assert.deepEqual(hits[2],[53.5,800])
})
test('Strike reveals immediately, winds up and hits each crossed hero once',()=>{
  const {g,u,advance}=scene()
  g.shadow(u);assert.equal(u.shadowReady,24)
  advance(48);assert.ok(u.hiddenUntil)
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  g.cast(u,2,east)
  assert.equal(u.hiddenUntil,0)
  assert.equal(g.cast(u,0),false)
  advance(1);assert.equal(u.x,50)
  advance(11);assert.equal(u.x,48.75)
  advance(1);assert.deepEqual(hits,[])
  advance(2);assert.ok(u.x>50&&u.x<55)
  advance(2);assert.equal(u.x,55)
  advance(5)
  assert.deepEqual(hits,[[56,1500],[58,1500]])
})

test('Purify clears Sling slow, follow-up stun and pending detonation',()=>{
  const {g,u,a,advance}=scene()
  g.cast(u,1,east);advance(15)
  assert.ok(a.dagger&&a.daggerSlow>g.time)
  a.common='cleanse'
  g.useCommon(a)
  assert.equal(a.dagger,null)
  assert.equal(a.daggerSlow,0)
  const hp=a.hp
  advance(95)
  assert.ok(a.hp>=hp)
})

test('Strike stops at the previewed terrain edge and only damages targets along that path',()=>{
  const {g,u,a,b,advance}=scene()
  u.x=52
  a.x=55.75
  b.x=59.25
  const hits=[]
  g.hurt=(_,target)=>hits.push(target.x)
  const path=strikePath(u,east,5)
  assert.equal(path.left,3.875)
  g.cast(u,2,east)
  advance(17)
  assert.equal(u.x,55.875)
  assert.deepEqual(hits,[55.75])
  const trail=g.fx.find(f=>f.gao==='strike')
  assert.deepEqual(trail.p,{x:50.75,y:50})
  assert.deepEqual(trail.end,{x:u.x,y:u.y})
})

test('Strike corrects its preview direction when the map boundary clips one axis',()=>{
  const {g,u,advance}=scene()
  u.x=96
  const aim={x:.8,y:.6}
  const path=strikePath(u,aim,5)
  assert.ok(path.v.x<aim.x&&path.v.y>aim.y)
  g.cast(u,2,aim)
  advance(17)
  assert.ok(Math.abs(u.x-(96+path.v.x*path.left))<1e-6)
  assert.ok(Math.abs(u.y-(50+path.v.y*path.left))<1e-6)
})

test('Split shadow and its damage arrive on the same tick',()=>{
  const {g,u,a}=scene()
  a.x=53
  const hits=[]
  g.hurt=()=>hits.push(g.time)
  g.cast(u,0)
  g.tick(.185)
  assert.deepEqual(hits,[])
  g.tick(.001)
  assert.deepEqual(hits,[.186])
  g.tick(.064)
  assert.equal(u.double.start,.25)
  const flight=g.queue.find(j=>j.fn.field?.kind==='shadow').fn.field.flight
  const duration=Math.hypot(flight.x-a.x,flight.y-a.y)/40
  g.tick(duration-.001)
  assert.equal(hits.length,1)
  g.tick(.001)
  assert.deepEqual(hits,[.186,g.time])
  const age=g.time-u.double.start
  assert.equal(u.double.contact,age)
  assert.deepEqual([u.double.x,u.double.y],[a.x,a.y])
  assert.equal(shadowElapsed(age,age),age-shadowDelay)
  assert.equal(shadowElapsed(1,1),.15)
  assert.ok(Math.abs(shadowElapsed(doubleEnd(1),1)-.52)<1e-8)
})

test('Split separates the two prefab clocks, pooled fades, blade meshes and mobile quality levels',()=>{
  const data=JSON.parse(readFileSync('web/assets/gao.json'))
  const point={x:3,y:4}
  for(const low of [false,true]){
    const scene=new T.Scene(),maps={}
    for(const k of ['white','noise','blade','base','trail','ribbon'])maps[k]=new T.Texture()
    const pool=splitPools(scene,data,low,maps)
    const visible=()=>scene.children.filter(m=>m.visible)
    const frame=(age,reduced=false)=>{
      pool.shadow(age,.15,point,0,reduced)
      pool.finish()
      return visible()
    }
    pool.open(.04,point,0,false)
    pool.finish()
    assert.equal(visible().length,0)
    pool.open(.18,point,0,false)
    pool.finish()
    assert.equal(visible()[0].geometry.attributes.position.count,42)
    assert.equal(visible().length,low?1:3)
    if(!low)assert.equal(visible()[1].material.map,maps.ribbon)
    assert.deepEqual(frame(.039),[])
    const [figure,...extra]=frame(.14)
    assert.equal(figure.name,'lanlinwang_van_01')
    assert.equal(figure.geometry.attributes.position.count,434)
    assert.ok(Math.abs(figure.userData.dissolve.x-splitEffects.follow.frames[6][0])<1e-7)
    assert.equal(extra.length,low?0:1)
    assert.ok(frame(.24).some(m=>m.geometry.attributes.position.count===(low?42:87)))
    assert.equal(frame(.14,true).length,1)
    pool.shadow(.14,.15,point,0,false)
    pool.shadow(.32,.15,point,0,false)
    pool.finish()
    const [a,b]=visible().filter(m=>m.name===figure.name)
    assert.notEqual(a.userData.dissolve.x,b.userData.dissolve.x)
    assert.notEqual(a.material.opacity,b.material.opacity)
    assert.deepEqual(frame(.57),[])
    assert.equal(frame(.14)[0],figure)
  }
})

test('Split catches late arrivals once, chooses a shadow target and closes both windows',()=>{
  const {g,u,a,b}=scene(),hits=[]
  g.hurt=(_,target)=>hits.push(target)
  g.cast(u,0,east)
  g.tick(.25)
  assert.ok(!hits.length&&!u.double)
  a.x=53.5
  g.tick(.05)
  assert.deepEqual(hits,[a])
  assert.equal(u.double.start,.3)
  g.tick(.08)
  assert.equal(hits.length,1)
  b.x=52
  g.tick(.01)
  assert.equal(hits.length,1)
  g.tick(.07)
  assert.deepEqual(hits,[a,a])
})

test('Sling uses the corners of the moving box and stops on the first hero at full reach',()=>{
  const {g,u,a,b,advance}=scene(),hits=[]
  g.hurt=(_,target)=>hits.push(target.x)
  Object.assign(a,{x:59.5,y:51.5})
  Object.assign(b,{x:59.501,y:50})
  g.cast(u,1,east)
  advance(16)
  assert.deepEqual(hits,[])
  advance(1)
  assert.deepEqual(hits,[59.5])
  assert.ok(a.dagger&&!b.dagger&&!g.daggers.length)
})

test('Sling includes both far corners on a diagonal without widening the strip',()=>{
  const k=Math.SQRT1_2
  for(const side of [-1.5001,-1.5,1.5,1.5001]){
    const {g,u,a,b,advance}=scene()
    b.hp=0
    Object.assign(a,{x:u.x+(9.5-side)*k,y:u.y+(9.5+side)*k})
    assert.ok(g.cast(u,1,{x:k,y:k}))
    advance(16)
    assert.ok(!a.dagger)
    advance(1)
    assert.equal(!!a.dagger,Math.abs(side)===1.5)
  }
})

test('Strike follows the preview through retreat and landing, then catches late entries until 700 ms',()=>{
  const {g,u,a,b}=scene(),hits=[]
  const route=strikeRoute(u,east)
  assert.equal(route.sweep.left,6.25)
  assert.deepEqual(route.end,{x:55,y:50})
  Object.assign(a,{x:58.25,y:52.5})
  Object.assign(b,{x:58.26,y:50})
  g.hurt=(_,target)=>hits.push(target.x)
  g.cast(u,2,east)
  assert.equal(u.busy,.8)
  assert.equal(requestSkill(g,0),false)
  g.tick(.225)
  assert.equal(u.x,49.375)
  g.tick(.225)
  assert.equal(u.x,route.sweep.origin.x)
  assert.deepEqual(hits,[])
  g.tick(.09)
  assert.deepEqual(hits,[58.25])
  b.x=57
  g.tick(.15)
  assert.deepEqual(hits,[58.25,57])
  g.add(a.team,'minion',{x:56,y:50},1000,0,0)
  g.tick(.01)
  assert.deepEqual(hits,[58.25,57])
})

test('skill menus identify each delay and distinguish Split’s two hits',()=>{
  const {g}=scene()
  assert.match(skillSummary(g,0),/800 per hit · 186 ms to hit · Shadow selects at 250 ms/)
  assert.match(skillSummary(g,1),/400 damage · 700 HP on follow-up · 280 \+ 12% missing HP on expiry · 100 ms to throw · 9\.5 reach · Stops at first hero/)
  assert.match(skillSummary(g,2),/1500 damage · 450 ms to dash · 250 ms active · Once per enemy/)
})

test('Shadow enters stealth after 45 ticks even when the cast starts between seconds',()=>{
  const {g,u,advance}=scene()
  g.time=14/30
  assert.ok(g.shadow(u))
  advance(44)
  assert.ok(!u.hiddenUntil)
  advance(1)
  assert.equal(g.time,59/30)
  assert.equal(u.fade,0)
  assert.equal(u.hiddenUntil,(59+900)/30)
})

test('continuous proximity reveals Shadow on the 90th tick',()=>{
  const {g,u,a,advance}=scene()
  g.settings.autoAttack=false
  g.time=3/30
  a.x=52
  assert.ok(g.shadow(u))
  advance(45)
  assert.equal(u.detected,48/30)
  advance(89)
  assert.ok(u.hiddenUntil>g.time)
  advance(1)
  assert.equal(g.time,138/30)
  assert.equal(u.hiddenUntil,0)
})

test('Split chases only its original life and expires after the three-second flight window',()=>{
  for(const mode of ['expired','replaced','retired','departed']){
    const {g,u,a,b,advance}=scene(),hits=[]
    Object.assign(a,{x:52,y:50,hp:1800})
    g.hurt=(_,target)=>hits.push(target)
    g.cast(u,0,east)
    advance(8)
    assert.deepEqual(hits,[a])
    if(mode==='replaced')a.life++
    if(mode==='retired')a.retired=true
    if(mode==='departed')a.hp=0
    // Continually move the lock away from the projectile. A closer
    // unit entering the circle must never take its place.
    for(let n=0;n<91;n++){
      if(n===4)b.x=52
      if(mode==='expired'){
        const f=g.queue.find(j=>j.fn.field?.kind==='shadow')?.fn.field.flight
        if(f)a.x=f.x<50?85:15
      }
      advance(1)
    }
    assert.equal(g.queue.some(j=>j.fn.field?.kind==='shadow'),false)
    assert.ok(!u.double)
    assert.deepEqual(hits,[a])
  }
})

test('Shadow supersedes a queued basic only on success and accepts newer taps',()=>{
  for(const ready of [true,false]){
    const {g,u,a,advance}=scene()
    a.x=52
    u.next=.15
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,hover:a})
    advance(1)
    Object.assign(g.input,{attack:false,attackMode:null})
    assert.equal(g.input.bufferedAttack?.target,a)
    if(!ready)u.shadowReady=2
    assert.equal(g.shadow(u),ready)
    advance(5)
    if(!ready){
      assert.equal(u.lastStrike?.target,a)
      continue
    }
    assert.ok(u.fade>g.time&&!u.lastStrike)
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,hover:a})
    advance(1)
    assert.equal(u.lastStrike?.target,a)
    assert.equal(u.fade,0)
  }
})

test('Shadow drops a continuing basic pursuit, keeps a lock, and lets an existing swing land',()=>{
  const {g,u,a,advance}=scene()
  a.x=52
  g.order(a,a)
  advance(1)
  assert.equal(g.input.order?.target,a)
  const hp=a.hp
  assert.ok(g.shadow(u))
  assert.equal(g.input.order,null)
  advance(47)
  assert.ok(u.hiddenUntil>g.time&&a.hp<hp)
  assert.equal(u.swing,0)
  const lock=g.input.lock={target:a,life:a.life,source:'portrait'}
  u.shadowReady=0
  assert.ok(g.shadow(u))
  assert.equal(g.input.lock,lock)
})

test('Shadow preserves attack-move destinations without swinging at passersby',()=>{
  const {g,u,a,advance}=scene()
  a.x=52
  g.order({x:50.4,y:50},null,false,true)
  g.order({x:51,y:50},null,true,true)
  const order=g.input.order
  assert.ok(order.attackMove&&order.queue[0].attackMove)
  assert.ok(g.shadow(u))
  assert.equal(g.input.order,order)
  assert.ok(!order.attackMove&&!order.queue[0].attackMove)
  advance(47)
  assert.equal(u.x,51)
  assert.ok(u.hiddenUntil>g.time&&!u.lastStrike)
  g.order({x:52,y:50},null,false,true)
  advance(1)
  assert.equal(u.lastStrike?.target,a)
  assert.equal(u.hiddenUntil,0)
})
