import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {dist} from '../web/kits.js'
import {placeTargets} from '../web/practice.js'
import {combatAim} from '../web/bot-combat.js'
import {flashLine} from '../web/flash-combo.js'
import {incomingHits} from '../web/team-aid.js'
import {piercingTrace,piercingPreview} from '../web/piercing-aim.js'
import {piercingForecast,piercingCaption} from '../web/shot-forecast.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)
function scene(id,formation,enemy=166){
  const g=new Match(hero(id),{groupAim:true,portraits:true,target:'weak'},null,heroes,null,'Standard',null,hero(enemy))
  g.bot=g.defend=()=>{}
  if(formation)assert.ok(placeTargets(g,formation))
  const [u,a,b,c]=g.heroes
  if(!formation){
    Object.assign(u,{x:50,y:50,face:east})
    Object.assign(a,{x:56,y:50})
  }
  const hidden=e=>g.concealed(e,u.team)
  const trace=v=>piercingTrace(g,u,u,v,hidden)
  const preview=()=>piercingPreview(g,flashLine(g),hidden)
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,u,a,b,c,step,trace,preview}
}

for(const [id,formation,ticks] of [[109,'pair',[17,17]],[174,'line',[23,25,28]]]){
  test(hero(id).skills[0][0]+' includes queued recovery in the forecast and hits at the predicted time',()=>{
    for(const leadAim of [false,true]){
      const {g,u,a,preview,step}=scene(id,formation)
      g.settings.leadAim=leadAim
      const {v}=g.resolveCast(u,0)
      Object.assign(g.input,{shape:shape(u.hero,0),preview:v})
      const contact=()=>preview().contacts.find(c=>c.target===a)
      const direct=contact().at
      u.stun=.14
      u.silence=.24
      const at=contact().at
      close(at,direct+8/30)
      step(3)
      close(contact().at,at)
      g.input.preview=null
      assert.ok(requestSkill(g,0,v))
      step(5)
      assert.ok(preview().draw)
      close(contact().at,at)
      const hp=a.hp
      step(Math.round(at*30)-9)
      assert.equal(a.hp,hp)
      step(1)
      assert.ok(a.hp<hp)
    }
  })

  test(hero(id).skills[0][0]+' previews match every impact tick and HP change',()=>{
    const {g,u,a,trace,preview,step}=scene(id,formation)
    const seed=g.seed
    const {v,target}=g.resolveCast(u,0)
    assert.equal(target,a)
    Object.assign(g.input,{shape:shape(u.hero,0),preview:v})
    const contacts=trace(v)
    assert.deepEqual(preview().contacts,contacts)
    assert.deepEqual(contacts.map(c=>Math.round(c.at*30)),ticks)
    const damage=contacts.map(c=>piercingForecast(g,u,c).hpLoss)
    for(const [n,c] of contacts.entries()){
      assert.ok(damage[n]>0)
      assert.equal(piercingCaption(c,{hpLoss:damage[n]},0),
        (id===109?'0.57s':(100-n*15)+'%')+' · −'+Math.round(damage[n])+' HP')
    }
    assert.equal(g.seed,seed)
    g.input.preview=null
    assert.ok(!preview())
    assert.ok(g.cast(u,0))
    step(4)
    assert.ok(preview().draw)
    assert.deepEqual(preview().contacts,contacts)
    for(let tick=5;tick<=32;tick++){
      step(1)
      for(const [n,{target:e}] of contacts.entries())close(e.max-e.hp,tick>=ticks[n]?damage[n]:0)
    }
    assert.ok(!preview())
  })

  test(hero(id).skills[0][0]+' honors manual aim, portrait lock and a coincident target',()=>{
    const {g,u,a}=scene(id)
    const north={x:0,y:-1}
    assert.deepEqual(g.resolveCast(u,0,north).v,north)
    assert.deepEqual(g.resolveCast(u,0,null,a).v.x,1)
    assert.ok(g.lockHero(a))
    assert.equal(g.resolveCast(u,0).v.x,1)
    g.input.lock=null
    a.x=u.x
    assert.deepEqual(g.resolveCast(u,0).v,east)
    assert.deepEqual(g.resolveCast(u,0,{x:0,y:0}).v,east)
  })

  test(hero(id).skills[0][0]+' redirects the charge preview only after a valid Flash aim',()=>{
    const {g,u,a,step,preview}=scene(id)
    u.common='flash'
    g.settings.flashAim='smart'
    a.x=64.9
    a.revealed=3
    assert.ok(g.cast(u,0,{x:0,y:-1}))
    step(2)
    assert.equal(preview().contacts.length,0)
    assert.equal(g.flashAim(u).x,1)
    Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:east})
    const plan=preview()
    close(plan.origin.x,54)
    assert.equal(plan.contacts[0]?.target,a)
    g.input.cancel=true
    assert.equal(preview().contacts.length,0)
    g.input.cancel=false
    assert.ok(g.useCommon(u,east))
    g.input.preview=null
    assert.deepEqual(preview().contacts,plan.contacts)
    step(Math.round(plan.contacts[0].at*30)-3)
    assert.equal(a.hp,a.max)
    step(1)
    assert.ok(a.hp<a.max)
  })
}

test('Soul Impact consumes its one contact on Shroud without applying Captivate six ticks later',()=>{
  const {g,u,a,step,trace}=scene(109,null,167)
  assert.ok(g.cast(a,0))
  assert.equal(piercingForecast(g,u,trace(east)[0]).protection,'Shroud')
  assert.ok(g.cast(u,0))
  step(18)
  const shield=a.shield
  assert.ok(shield>0)
  assert.equal(a.shroud,0)
  assert.ok(g.dajiShots[0].struck.has(a))
  assert.ok(!incomingHits(g,a))
  step(12)
  assert.equal(a.hp,a.max)
  assert.equal(a.shield,shield)
  assert.ok(!a.stacksMagic)
})

test('Soul Impact covers both ends of the swept box, including the rear at launch',()=>{
  const {g,u,a,step,trace}=scene(109)
  const spec=shape(u.hero,0)
  assert.equal(spec.offset,-2.5)
  assert.equal(spec.reach+spec.overhang,11)
  a.x=61
  const add=(x,y)=>g.add(1,'minion',{x,y},5000,0,0)
  const rear=add(47.5,52.25),outside=add(47.49,50),side=add(55,52.26)
  assert.deepEqual(trace(east).map(c=>c.target),[rear,a])
  assert.ok(g.cast(u,0,east))
  step(11)
  assert.ok(rear.hp<rear.max)
  assert.equal(a.hp,a.max)
  step(19)
  assert.ok(a.hp<a.max)
  assert.equal(outside.hp,outside.max)
  assert.equal(side.hp,side.max)
})

test('Daji turns for a visible pair on assisted taps and Standard or Hard bots only',()=>{
  const {g,u,a,b,trace}=scene(109,'pair')
  const tap=()=>g.resolveCast(u,0).v
  const assisted=tap()
  assert.equal(trace(assisted).length,2)
  g.settings.groupAim=false
  const direct=tap()
  assert.equal(trace(direct).length,1)
  g.settings.groupAim=true
  for(const key of ['hiddenUntil','invulnerable','shroud']){
    b[key]=4
    assert.deepEqual(tap(),direct)
    if(key==='hiddenUntil')assert.equal(trace(assisted).length,1)
    b[key]=0
  }
  g.player=a
  for(const level of ['Easy','Standard','Hard']){
    g.difficulty=level
    assert.equal(trace(combatAim(g,u,a,0,dist(u,a))).length,level==='Easy'?1:2)
  }
})

test('Oak Bolt can skirt a soldier for full power but never steers around invisible units',()=>{
  const {g,u,a,trace}=scene(174)
  a.x=58
  const soldier=g.add(1,'minion',{x:54,y:50.8},5000,0,0)
  const tap=()=>g.resolveCast(u,0).v
  assert.equal(trace(east)[1].scale,.85)
  const v=tap()
  assert.ok(v.y<0)
  assert.deepEqual(trace(v).map(c=>c.target),[a])
  assert.equal(trace(v)[0].scale,1)
  g.concealed=e=>e===soldier
  assert.deepEqual(tap(),east)
  assert.equal(trace(east)[0].scale,1)
  g.concealed=()=>false
  soldier.y=50
  assert.deepEqual(tap(),east)
  assert.equal(trace(tap())[1].scale,.85)
})

test('Oak Bolt keeps contact order through immunity, skips recalls and bottoms out at 40%',()=>{
  const {g,u,a,trace,step}=scene(174)
  a.x=59
  const units=[6,3,1,2,4,5].map(x=>g.add(1,'minion',{x:50+x,y:50},5000,0,0))
  units[2].invulnerable=3
  units[3].recall=.2
  assert.deepEqual(trace(east).map(c=>Math.round(c.scale*100)),[100,85,85,70,55,40,40])
  assert.equal(trace(east)[1].recalling,true)
  units[3].recall=0
  const target=trace(east).at(-1)
  assert.equal(target.target,a)
  const {hpLoss}=piercingForecast(g,u,target)
  assert.ok(g.cast(u,0,east))
  step(34)
  close(a.max-a.hp,hpLoss)
  assert.equal(units[2].hp,units[2].max)
})

test('charge speed and damage snapshot at draw, with protections evaluated at impact',()=>{
  const {g,u,a,trace,preview,step}=scene(174)
  const normal=trace(east)[0]
  u.bonus={attack:25,speed:160}
  const fast=trace(east)[0]
  assert.ok(fast.at<normal.at&&fast.power>normal.power)
  a.immune=fast.at+.1
  assert.equal(piercingForecast(g,u,fast).protection,'Physical')
  a.immune=fast.at-.1
  a.hp=20
  assert.ok(piercingForecast(g,u,fast).lethal)
  assert.ok(g.cast(u,0,east))
  u.bonus={attack:200,speed:0}
  step(3)
  assert.equal(preview().contacts[0].power,fast.power)
  assert.equal(preview().contacts[0].at,fast.at)
  step(Math.round(fast.at*30)-3)
  assert.equal(a.hp,0)
})

test('a projected tie cannot justify sacrificing another Oak Bolt hit or relying on a graze',()=>{
  const {g,u,a,b,c,trace}=scene(174,'line')
  for(const [e,x,y] of [[a,-.89,4.5],[b,-.25,4.5],[c,-2.6,13.1]])
    Object.assign(e,{x:u.x+x,y:u.y+y,revealed:4})
  a.hp-=200
  for(const count of [3,2]){
    if(count===2)c.hp=0
    const {target,v}=g.resolveCast(u,0)
    assert.equal(target,a)
    assert.equal(trace(v).length,count)
    // Steering right of the tie to hit Arthur first would leave less
    // than one degree of clearance. Keep the direct shot.
    close(v.x,-.89/Math.hypot(.89,4.5))
    assert.equal(trace(v)[1].target,a)
    assert.equal(trace(v)[1].scale,.85)
  }
})
