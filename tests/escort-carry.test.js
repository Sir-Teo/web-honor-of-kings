import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {escortCarry,peelTarget} from '../web/bot-lane.js'
import {roamRange} from '../web/roaming.js'

function lane(team=0){
  const g=new Match(heroes[0])
  g.time=300
  const ally=lane=>g.heroes.find(h=>h.team===team&&h.hero.lane===lane)
  const u=ally('Roaming'),h=ally('Farm Lane')
  const p=d=>team?{x:94,y:40+d}:{x:60+d,y:94}
  Object.assign(u,p(0),{nextShop:500,roam:{tier:2,aura:'Guardian'}})
  Object.assign(h,p(-16))
  return {g,u,h,p,ally}
}

test('both supports turn back and wait inside aura range for the marksman between waves',()=>{
  for(const team of [0,1]){
    const {g,u,h,p}=lane(team)
    assert.equal(escortCarry(g,u),h)
    for(let i=0;i<90;i++){
      g.bot(u,1/30)
      g.time+=1/30
    }
    assert.ok(dist(u,h)<=roamRange-1&&dist(u,h)>roamRange-2,dist(u,h))
    assert.equal(escortCarry(g,u),u)
    const at={x:u.x,y:u.y}
    g.bot(u,1/30)
    assert.equal(dist(at,u),0)
    Object.assign(h,p(-10))
    assert.equal(escortCarry(g,u),undefined)
    Object.assign(h,p(5))
    assert.equal(escortCarry(g,u),h)
  }
})

test('keep lane pressure when an escort would pull the support away from a fight or tower defense',()=>{
  const {g,u,h,p,ally}=lane()
  const m=Object.assign(g.add(1,'minion',p(11),500,90,1),{lane:2})
  g.defenses=[]
  assert.equal(escortCarry(g,u,m),h)
  Object.assign(m,p(1))
  assert.equal(escortCarry(g,u,m),undefined)
  Object.assign(m,p(11))
  g.defenses.push({...p(15),team:0,range:8,hp:1000})
  assert.equal(escortCarry(g,u,m),undefined)
  g.defenses[0].hp=0
  Object.assign(ally('Jungle'),p(3))
  assert.equal(escortCarry(g,u,m),undefined)
  ally('Jungle').hp=0
  assert.equal(escortCarry(g,u,m),h)
  u.heroCombat=g.time
  assert.equal(escortCarry(g,u,m),undefined)
})

test('no escort on the opening circuit, Easy opponents, or an unavailable or distant marksman',()=>{
  const {g,u,h,p}=lane(1)
  for(const [obj,changes] of [[g,{time:239}],[g,{practice:{}}],[g,{difficulty:'Easy'}],
    [u,{roam:null}],[h,{hp:0}],[h,{recall:303}],[h,{retreat:true}],[h,{lane:1}],[h,p(-37)]]){
    const original=Object.fromEntries(Object.keys(changes).map(k=>[k,obj[k]]))
    Object.assign(obj,changes)
    assert.equal(escortCarry(g,u),undefined,JSON.stringify(changes))
    Object.assign(obj,original)
    assert.equal(escortCarry(g,u),h)
  }
})

test('an early peel interrupts a lethal follow-up without guessing at a fight outside the combat window',()=>{
  for(const recent of [true,false]){
    const g=new Match(heroes[0])
    g.time=80
    g.wave=109
    const u=g.heroes.find(h=>!h.team&&h.hero.lane==='Roaming')
    const h=g.heroes.find(h=>!h.team&&h.hero.lane==='Farm Lane')
    const v=g.heroes.find(h=>h.team&&h.hero.lane==='Farm Lane')
    Object.assign(u,{x:88,y:94,step:4,level:2,ranks:[1,1,0],cd:[0,90,90],commonReady:100})
    Object.assign(h,{x:81,y:94,step:4,hp:80,heroCombat:recent?80:77,lastFight:80,commonReady:100,retreat:true})
    Object.assign(v,{x:83,y:94,step:4,level:2,ranks:[1,1,0],cd:[90,90,90],next:80.4,commonReady:100})
    const m=Object.assign(g.add(1,'minion',{x:89,y:94},850,40,2),{lane:2,step:5})
    assert.equal(g.target(u,14),m)
    // The support buys its first roaming item and chooses the dash direction.
    g.tick(1/30)
    assert.equal(u.roam.tier,1)
    assert.equal(u.face.x<0,recent)
    for(let i=1;i<60;i++)g.tick(1/30)
    assert.equal(v.stun>80.4,recent)
    assert.equal(h.hp>0,recent)
  }
})

test('opening protection requires an urgent nearby fight and respects visibility and focus',()=>{
  for(const team of [0,1]){
    const {g,u,h,p}=lane(team)
    g.time=80
    const [v,other]=g.heroes.filter(e=>e.team!==team)
    Object.assign(h,p(-5),{heroCombat:g.time})
    // Keep the attacker outside the allied tower's stealth reveal.
    Object.assign(v,p(team?-6:-3))
    assert.equal(peelTarget(g,u),undefined)
    h.retreat=true
    assert.equal(peelTarget(g,u),undefined)
    h.retreat=false
    h.hp=h.max*.7
    assert.equal(peelTarget(g,u),undefined)
    h.retreat=true
    assert.equal(peelTarget(g,u),v)
    h.retreat=false
    h.hp=h.max*.5
    assert.equal(peelTarget(g,u),v)
    for(const [obj,changes] of [[g,{practice:{}}],[u,{retreat:true}],[u,{recall:85}],
      [v,{hiddenUntil:81}],[v,{untargetableUntil:81}],[v,p(-12)],[h,p(-19)]]){
      const original=Object.fromEntries(Object.keys(changes).map(k=>[k,obj[k]]))
      Object.assign(obj,changes)
      assert.equal(peelTarget(g,u),undefined,JSON.stringify(changes))
      Object.assign(obj,original)
    }
    if(team){
      g.difficulty='Easy'
      assert.equal(peelTarget(g,u),undefined)
    }else{
      Object.assign(other,p(2))
      g.focusCall={target:other,life:other.life,until:85}
      assert.equal(peelTarget(g,u,other),undefined)
    }
  }
})

test('turn toward a visible attacker reaching the marksman instead of finishing an isolated creep',()=>{
  const {g,u,h,p}=lane()
  const v=g.heroes.find(e=>e.team!==u.team)
  Object.assign(h,p(-5),{heroCombat:g.time,retreat:true})
  Object.assign(v,p(-3))
  const m=Object.assign(g.add(1,'minion',p(1),1,60,1),{lane:2})
  assert.equal(g.target(u,14),v)
  Object.assign(v,p(-7))
  assert.equal(g.target(u,14),m)
  assert.equal(peelTarget(g,u,m),v)
  u.cd=[400,400,400]
  g.bot(u,1/30)
  assert.ok(u.x<p(0).x)
  g.time+=3
  assert.equal(peelTarget(g,u,m),undefined)
})

test('peeling respects vision, life state and a player focus order',()=>{
  const {g,u,h,p}=lane()
  Object.assign(h,p(-4),{heroCombat:g.time})
  const [v,other]=g.heroes.filter(e=>e.team!==u.team)
  Object.assign(v,p(-5))
  Object.assign(other,p(2))
  assert.equal(peelTarget(g,u,other),v)
  v.untargetableUntil=301
  assert.equal(peelTarget(g,u,other),undefined)
  v.untargetableUntil=0
  g.concealed=e=>e===v
  assert.equal(peelTarget(g,u,other),undefined)
  g.concealed=()=>false
  g.focusCall={target:other,life:other.life,until:301}
  assert.equal(peelTarget(g,u,other),undefined)
})

test('a player assembly order redirects an escort and the support returns after the order expires',()=>{
  const {g,u,h,p}=lane()
  assert.equal(escortCarry(g,u),h)
  g.call={type:'gather',...p(6),until:307,responders:new Map([[u,u.life]])}
  g.bot(u,1/30)
  assert.ok(u.x>p(0).x)
  g.time=307
  const x=u.x
  g.bot(u,1/30)
  assert.ok(u.x<x)
})

test('a healthy support can join a covered push with the marksman nearby',()=>{
  const {g,u,h,p}=lane()
  g.defenses=[]
  const tower={team:1,kind:'tower',hp:1000,range:8,...p(9)}
  const ally=g.add(0,'minion',p(5),500,60,2)
  Object.assign(h,p(-7))
  assert.equal(escortCarry(g,u,tower),undefined)
  ally.hp=0
  assert.equal(escortCarry(g,u,tower),u)
  ally.hp=500
  Object.assign(h,p(-20))
  assert.equal(escortCarry(g,u,tower),h)
})

test('Cai Yan closes the gap for healing between waves and resumes the escort when healthy',()=>{
  for(const team of [0,1]){
    const {g,u,h,p}=lane(team)
    Object.assign(u,{hero:heroes.find(h=>h.id===184),ranks:[1,1,1],mana:500})
    Object.assign(h,p(-6.5),{hp:h.max*.6})
    assert.equal(escortCarry(g,u),h)
    u.mana=0
    assert.equal(escortCarry(g,u),u)
    u.mana=500
    for(let i=0;i<40;i++){
      g.bot(u,1/30)
      g.time+=1/30
    }
    assert.ok(u.songEnd>g.time)
    assert.ok(dist(u,h)<=4)
    Object.assign(u,p(0))
    Object.assign(h,p(-4.5),{hp:h.max*.85})
    assert.equal(escortCarry(g,u),h)
    u.songEnd=0
    h.hp=h.max*.4
    assert.equal(escortCarry(g,u),h)
    Object.assign(h,p(-3.5))
    assert.equal(escortCarry(g,u),u)
    h.hp=h.max
    assert.equal(escortCarry(g,u),undefined)
  }
})
