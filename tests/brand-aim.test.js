import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {brandAim,brandReturn} from '../web/brand-aim.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {impactCountdown} from '../web/match-clock.js'
import {travel} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const east={x:1,y:0}
function setup(formation='solo'){
  const g=new Match(hero(193),{leadAim:true,autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  assert.ok(placeTargets(g,formation))
  const [u,a,b,c]=g.heroes,hidden=new Set()
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  u.hp-=1200
  u.combatUntil=10
  const v={x:Math.SQRT1_2,y:-Math.SQRT1_2}
  if(formation==='pair'){
    const d=Math.hypot(a.x-u.x,a.y-u.y)
    v.x=(a.x-u.x)/d;v.y=(a.y-u.y)/d
  }
  Object.assign(g.input,{preview:v,shape:shape(u.hero,0)})
  function step(n=1){while(n-->0)g.tick(1/30)}
  const forecast=()=>brandAim(g,hidden)
  function cast(){
    g.input.preview=null
    return requestSkill(g,0,v)
  }
  return {g,u,a,b,c,v,hidden,forecast,cast,step}
}

for(const formation of ['solo','pair','line','triangle']){
  test('Vortex Brand previews '+formation+' order, shield loss, healing, return and refund without changing the match',()=>{
    const {g,u,a,forecast,cast,step}=setup(formation)
    Object.assign(a,{shield:105,shieldUntil:5})
    const hp=u.hp,mana=u.mana,cd=u.cd[0],seed=g.seed
    const preview=forecast()
    assert.equal(preview.path.length,g.heroes.length-1)
    assert.ok(preview.caught>0&&preview.healing>0&&preview.refund>0)
    const {path,caught}=preview
    for(const h of path)assert.equal(h.target.taken,0)
    assert.equal(g.seed,seed)
    assert.equal(a.shield,105)
    assert.equal(u.hp,hp)
    assert.equal(u.mana,mana)
    assert.equal(u.cd[0],cd)
    assert.ok(!u.blade)
    assert.deepEqual(forecast(),preview)
    assert.ok(cast())
    const full=u.cd[0]
    while(g.time<caught){
      if(u.blade.target===u)assert.equal(brandReturn(g),'Catch · '+impactCountdown(caught,g.time))
      else assert.equal(brandReturn(g),undefined)
      assert.equal(u.hp,hp)
      assert.equal(u.cd[0],full)
      step()
      for(const hit of path){
        const landed=g.time>=hit.at
        close(hit.target.taken,landed?hit.hpLoss:0)
        if(landed)close(hit.target.hp,hit.remaining)
      }
    }
    assert.equal(g.time,caught)
    assert.ok(!u.blade&&!brandReturn(g))
    assert.equal(a.shield,0)
    close(path.find(h=>h.target===a).absorbed,105)
    assert.equal(Math.round(u.hp-hp),preview.healing)
    close(u.cd[0],full-preview.refund)
    assert.ok(u.brand>g.time)
  })
}

test('a throw blocked on its first contact grants nothing, while a blocked ricochet still returns',()=>{
  for(const first of [false,true]){
    const {u,a,b,forecast,cast,step}=setup('line')
    if(first)a.shroud=3
    else b.immune=3
    const hit=forecast(),hp=u.hp
    assert.equal(hit.path.length,first?1:2)
    assert.equal(hit.path.at(-1).blocked,first?'Shroud':'Immune')
    assert.equal(!!hit.caught,!first)
    assert.equal(!!hit.refund,!first)
    assert.equal(!!hit.healing,!first)
    assert.ok(cast())
    const full=u.cd[0]
    step(60)
    assert.equal(u.hp>hp,!first)
    assert.equal(u.cd[0]<full,!first)
    assert.equal(a.taken>0,!first)
    assert.equal(b.taken,0)
  }
})

test('a hidden unit cannot reveal a route or occupy a bounce marker',()=>{
  const {a,b,c,hidden,forecast}=setup('line')
  hidden.add(a)
  const preview=forecast()
  assert.deepEqual(preview.path.map(h=>h.target),[b,c])
  hidden.add(b)
  assert.equal(forecast().hint,'No visible hit')
  assert.equal(forecast().description,'No visible hit')
})

test('the throw includes lane units but never visits a fifth target or a building',()=>{
  const {g,u,a,v,forecast,cast,step}=setup()
  Object.assign(v,east)
  Object.assign(u,{x:40,y:50})
  Object.assign(a,{x:52,y:50})
  const wave=[42,44,46,48].map(x=>g.add(1,'minion',{x,y:50},5000,0,0))
  const preview=forecast()
  assert.deepEqual(preview.path.map(h=>h.target),wave)
  assert.ok(cast())
  step(60)
  for(const hit of preview.path)close(5000-hit.target.hp,hit.hpLoss)
  assert.equal(a.taken,0)
})

test('the armored edge and attack bonus are frozen at launch, and anti-heal is checked on catch',()=>{
  for(const armored of [false,true]){
    const {g,u,a,v,cast,step,forecast}=setup()
    Object.assign(v,east)
    Object.assign(u,{x:42,y:50,armorUntil:armored?.1:0,imperil:2})
    Object.assign(a,{x:50.25,y:51.75})
    const plan=forecast(),hp=u.hp
    assert.equal(plan.box.radius,armored?1.75:1.5)
    assert.equal(plan.path.length,Number(armored))
    assert.ok(cast())
    step(30)
    if(armored){
      close(a.taken,plan.path[0].hpLoss)
      assert.equal(plan.healing,273)
    }else assert.equal(a.taken,0)
    assert.equal(Math.round(u.hp-hp),plan.healing)
    assert.ok(!g.player.blade)
  }
})

test('only observed movement changes the leading edge, including a queued throw',()=>{
  for(const wait of [0,4]){
    const {g,u,a,v,cast,step,forecast}=setup()
    Object.assign(v,east)
    Object.assign(u,{x:44,y:50,shotReady:wait/30})
    Object.assign(a,{x:50,y:48})
    a.observed={at:0,x:a.x,y:a.y,dx:0,dy:1,life:a.life,speed:3}
    g.settings.leadAim=false
    assert.equal(forecast().path.length,0)
    g.settings.leadAim=true
    const preview=forecast()
    assert.equal(preview.path.length,1)
    const hit=preview.path[0]
    assert.equal(hit.at,(11+wait)/30)
    assert.ok(cast())
    while(g.time<preview.caught){
      step()
      if(g.time<hit.at){
        assert.equal(a.taken,0)
        travel(a,{x:0,y:1},.1)
      }
    }
    close(a.y,hit.p.y)
    close(a.taken,hit.hpLoss)
    assert.ok(u.brand>g.time)
  }
})

test('a return countdown follows Kaizer and drops the reward beyond the remaining travel budget',()=>{
  const {g,u,cast,step}=setup()
  assert.ok(cast())
  step(11)
  const before=brandReturn(g)
  assert.ok(before)
  u.x-=3
  assert.notEqual(brandReturn(g),before)
  u.x=5
  assert.equal(brandReturn(g),'Out of reach')
  const cd=u.cd[0]
  step(60)
  assert.ok(!u.blade&&!u.brand&&!brandReturn(g))
  assert.equal(u.cd[0],cd)
})

test('unavailable casts and cancel gestures cannot keep projected damage on the HUD',()=>{
  const {g,u,forecast}=setup()
  for(const [object,key,value] of [[g,'replay',true],[g,'botPlayer',true],[g,'winner',0],[g.input,'cancel',true],
    [g.input,'castError','Unavailable'],[g.input,'shape',shape(u.hero,1)],[u,'hp',0],[u,'mana',0],
    [u,'stun',1],[u.cd,0,1],[u.ranks,0,0]]){
    const old=object[key]
    object[key]=value
    assert.equal(forecast(),undefined)
    object[key]=old
  }
  assert.ok(forecast())
})

test('steering moves the release edge and every catch tick even without Lead aim',()=>{
  for(const formation of ['solo','pair','line','triangle']){
    for(const move of [east,{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]){
      const {g,u,cast,step,forecast}=setup(formation)
      g.settings.leadAim=false
      g.input.move=move
      u.combatUntil=0
      u.sprintUntil=1
      const {x,y,runDistance}=u,seed=g.seed
      const plan=forecast()
      assert.deepEqual(forecast(),plan)
      assert.deepEqual([u.x,u.y,u.runDistance,u.combatUntil,g.seed],[x,y,runDistance,0,seed])
      assert.ok(plan.caught&&cast())
      step(3)
      close(plan.origin.x,u.blade.x)
      close(plan.origin.y,u.blade.y)
      while(u.blade&&g.time<3){
        if(u.blade.target===u){
          const {x,y,expires}=u.blade,cd=u.cd[0]
          assert.equal(brandReturn(g),'Catch · '+impactCountdown(plan.caught,g.time))
          assert.deepEqual([u.blade.x,u.blade.y,u.blade.expires,u.cd[0]],[x,y,expires,cd])
        }
        step()
      }
      assert.ok(u.brand>g.time)
      assert.equal(g.time,plan.caught)
    }
  }
})

test('a sidestep before release changes which side of the strip catches the target',()=>{
  for(const y of [-1,1]){
    const {g,u,a,v,cast,step,forecast}=setup()
    Object.assign(u,{x:45,y:50})
    Object.assign(a,{x:51,y:51.6})
    Object.assign(v,east)
    g.input.move={x:0,y}
    const plan=forecast()
    assert.equal(plan.path.length,Number(y>0))
    assert.ok(cast())
    step(30)
    assert.equal(a.taken>0,y>0)
    assert.equal(!!u.brand,y>0)
  }
})

test('a throw queued through Blade Tempest starts walking only after the landing',()=>{
  const {g,u,a,v,step,forecast,cast}=setup()
  Object.assign(u,{x:44,y:50})
  Object.assign(a,{x:54,y:50})
  Object.assign(v,east)
  assert.ok(g.cast(u,1,east))
  step(8)
  g.input.move=east
  const dash=u.tempestDash,plan=forecast()
  assert.equal(u.tempestDash,dash)
  assert.ok(plan.origin.x>dash.to.x)
  assert.ok(cast()&&g.input.bufferedSkill)
  while(u.blade?.x==null&&g.time<1)step()
  close(u.blade.x,plan.origin.x)
  while(u.blade&&g.time<3)step()
  assert.equal(g.time,plan.caught)
  assert.ok(u.brand>g.time)
})

test('an escaping four-hit return promises no rewards until steering back into reach',()=>{
  for(const turn of [false,true]){
    const {g,u,a,v,cast,step,forecast}=setup()
    Object.assign(u,{x:40,y:50,speed:4.25})
    Object.assign(a,{x:60,y:50})
    Object.assign(v,east)
    for(const x of [47,51,55,59])g.add(1,'minion',{x,y:50},5000,0,0)
    g.input.move={x:-1,y:0}
    const plan=forecast()
    assert.equal(plan.description,'4 hits · Out of reach')
    assert.deepEqual([plan.caught,plan.healing,plan.refund],[undefined,0,0])
    assert.ok(cast())
    const cd=u.cd[0]
    step(60)
    assert.equal(brandReturn(g),'Out of reach')
    if(turn)g.input.move=east
    const hint=brandReturn(g),at=g.time
    while(u.blade&&g.time<4)step()
    assert.equal(!!u.brand,turn)
    assert.equal(u.cd[0]<cd,turn)
    if(turn)assert.equal(hint,'Catch · '+impactCountdown(g.time,at))
    assert.equal(brandReturn(g),undefined)
  }
})

test('a completed flick moves the launch once and a second flick moves the returning catch once',()=>{
  const {g,u,forecast,cast,step}=setup()
  const flick={x:-1,y:0}
  g.input.flick=flick
  const plan=forecast()
  assert.equal(g.input.flick,flick)
  function spend(){
    g.input.move=g.input.flick
    g.input.flick=undefined
    step()
    g.input.move={x:0,y:0}
  }
  assert.ok(cast())
  spend()
  close(u.x,plan.origin.x)
  step(2)
  close(u.blade.x,plan.origin.x)
  while(u.blade?.target!==u&&g.time<1)step()
  assert.equal(g.time,plan.path[0].at)
  assert.equal(brandReturn(g),'Catch · '+impactCountdown(plan.caught,g.time))
  g.input.flick=flick
  const timer=brandReturn(g),at=g.time
  spend()
  while(u.blade&&g.time<2)step()
  assert.equal(timer,'Catch · '+impactCountdown(g.time,at))
})

test('Vortex Brand keeps the first hit and refund when a locked bounce breaks on takeoff',()=>{
  for(const tick of [0,8,16,18,36,39,40,44]){
    const {g,u,a,b,v,step,forecast,cast,hidden}=setup('pair')
    Object.assign(u,{x:44,y:50})
    Object.assign(a,{x:47,y:50,hp:6000,max:6000,revealed:10})
    Object.assign(b,g.makeHero(hero(123),1,1),{x:50,y:51,hp:6000,max:6000,revealed:10,ranks:[1,1,1]})
    Object.assign(v,east)
    g.settings.leadAim=false
    assert.ok(g.cast(b,2,{x:-1,y:0,distance:1}))
    step(tick)
    const before=[b.x,b.y,b.invulnerable,b.untargetableUntil,u.stun,g.seed]
    const plan=forecast()
    assert.deepEqual(forecast(),plan)
    assert.deepEqual([b.x,b.y,b.invulnerable,b.untargetableUntil,u.stun,g.seed],before)
    assert.equal(plan.path[0].target,a)
    if(tick===0){
      assert.equal(plan.dodge,b)
      assert.match(plan.description,/Lu Bu dodges bounce/)
    }
    if(tick>=39){
      assert.deepEqual(plan.path[1].position,b.halberd.to)
      assert.match(plan.description,/Lu Bu · Landing/)
    }
    hidden.add(b)
    assert.doesNotMatch(forecast().description,/Lu Bu/)
    hidden.clear()
    assert.ok(plan.caught&&plan.refund&&cast())
    const full=u.cd[0]
    while(u.blade&&g.time<4)step()
    assert.equal(g.time,plan.caught)
    close(u.cd[0],full-plan.refund)
    close(a.taken,plan.path[0].hpLoss)
    close(b.taken,plan.path[1]?.hpLoss??0)
  }
})

test('a launch can stop Kaizer walking without stopping a released Brand or its return',()=>{
  for(const tick of [10,11,15,38,39,40,43,44]){
    const {g,u,a,v,step,forecast,cast}=setup()
    Object.assign(u,{x:44,y:50})
    Object.assign(a,g.makeHero(hero(123),1,1),{x:49,y:50,hp:6000,max:6000,revealed:10,ranks:[1,1,1]})
    Object.assign(v,east)
    assert.ok(g.cast(a,2,{x:-1,y:0,distance:2}))
    step(tick)
    g.input.move={x:-1,y:0}
    const plan=forecast()
    if(tick===15){
      assert.equal(plan.dodge,a)
      assert.ok(!plan.caught&&!plan.refund&&!plan.healing)
    }
    assert.ok(cast())
    while(u.blade&&g.time<4){
      if(u.blade.target===u)assert.equal(brandReturn(g),'Catch · '+impactCountdown(plan.caught,g.time))
      step()
    }
    close(a.taken,plan.path[0]?.hpLoss??0)
    assert.equal(u.brand>g.time?g.time:undefined,plan.caught)
  }
})

test('a queued Brand survives a launch only after the cast tick or with control immunity',()=>{
  for(const safe of [false,true])for(const wait of [4,5,6]){
    const {g,u,a,v,step,forecast,cast}=setup()
    Object.assign(u,{x:44,y:50})
    Object.assign(a,g.makeHero(hero(123),1,1),{x:49,y:50,revealed:10,ranks:[1,1,1]})
    Object.assign(v,east)
    assert.ok(g.cast(a,2,{x:-1,y:0,distance:2}))
    step(40)
    u.silence=(40+wait)/30
    if(safe)u.indomitable=10
    const plan=forecast(),interrupted=!safe&&wait>=5
    assert.equal(plan.description.includes('Lu Bu interrupts throw'),interrupted)
    assert.ok(cast())
    step(23)
    assert.ok(!g.input.bufferedSkill)
    assert.equal(u.brand>g.time,!interrupted)
    close(a.taken,plan.path[0]?.hpLoss??0)
  }
})
