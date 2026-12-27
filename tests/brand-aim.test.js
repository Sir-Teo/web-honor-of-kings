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
