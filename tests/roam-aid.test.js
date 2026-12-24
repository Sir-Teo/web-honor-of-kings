import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {roamTick} from '../web/roaming.js'
import {roamAim} from '../web/roam-guide.js'
import {teamAid} from '../web/team-aid.js'
import {rescueTeam} from '../web/bot-common.js'
import {observeMovement} from '../web/bot-combat.js'
import {sendSignal} from '../web/signals.js'
import {planRecovery} from '../web/recovery.js'

const step=1/30
function scene(id=1754,team=0){
  const g=new Match(heroes[0],{leadAim:true})
  g.time=90
  g.defenses=[]
  const [u,h,other]=g.heroes.filter(a=>a.team===team)
  const [e,f]=g.heroes.filter(a=>a.team!==team)
  Object.assign(u,{x:50,y:50,gold:6000,common:'flash',commonReady:150,nextShop:150})
  assert.ok(purchase(u,indexOf(id)))
  Object.assign(h,{x:54,y:50,hp:4000,max:4000,maxMana:1000,mana:1000})
  const aid=()=>teamAid(g,u)
  return {g,u,h,other,e,f,aid}
}

test('a Shadow warning can suggest Mirror Domain without naming, locating or locking the hidden hero',()=>{
  for(const team of [0,1]){
    const {g,u,h,e,aid}=scene(1737,team)
    e.hero=heroes.find(a=>a.id===153)
    Object.assign(e,{x:59,y:50,hiddenUntil:110})
    assert.ok(g.concealed(e,team))
    const plan=aid()
    assert.deepEqual(plan,{skill:'Mirror Domain',item:1737,target:h,reason:'Shadow nearby'})
    if(!team)assert.deepEqual(roamAim(g).targets,[])
    assert.ok(!e.revealed&&!u.mirror)
    e.y=51
    assert.deepEqual(aid(),plan)
    // A warning 7 units from the caster with a 6-unit band can extend
    // beyond the 12-unit reveal. Exact hidden distance must not decide.
    h.x=57
    e.y=50
    for(e.x of [11.5,12.5].map(d=>d+u.x))assert.equal(aid(),undefined)
    e.x=59
    assert.ok(rescueTeam(g,u))
    assert.equal(e.revealed,92)
    assert.equal(g.concealed(e,team),false)
    assert.equal(aid(),undefined)
  }
})

test('bots wait out their reaction delay and restart it after a warning disappears',()=>{
  for(const [difficulty,ticks] of [['Easy',10],['Standard',5],['Hard',3]]){
    const {g,u,e}=scene(1754,1)
    g.difficulty=difficulty
    e.hero=heroes.find(a=>a.id===153)
    Object.assign(e,{x:56,y:50,hiddenUntil:110})
    const check=i=>{g.time=90+i*step;return rescueTeam(g,u,step)}
    assert.equal(check(0),false)
    e.x=69
    assert.equal(check(1),false)
    e.x=56
    for(let i=0;i<ticks;i++)assert.equal(check(2+i),false)
    assert.equal(check(2+ticks),true)
    assert.ok(u.mirror.hit)
  }
})

test('the last seen attacker snapshot expires without following hidden movement or a second life',()=>{
  const {g,u,h,e,aid}=scene()
  Object.assign(e,{x:56,y:50,revealed:90.22})
  for(let i=0;i<=6;i++){
    g.time=90+i*step
    observeMovement(g,step)
  }
  g.hurt(e,h,40,false,true)
  e.hiddenUntil=100
  g.time=90.24
  observeMovement(g,step)
  assert.equal(aid(),undefined)
  for(const x of [55,82]){
    g.time+=.2
    e.x=x
    observeMovement(g,step)
    assert.equal(e.observed,null)
    assert.equal(e.lostSight.x,56)
    assert.deepEqual(aid(),{skill:'Mirror Domain',item:1754,target:h,reason:'Lost sight of attacker'})
  }
  u.x=46
  assert.equal(aid(),undefined)
  u.x=50
  e.life++
  assert.equal(aid(),undefined)
  e.life--
  g.time=91.11
  observeMovement(g,step)
  assert.equal(e.lostSight,null)
  assert.equal(aid(),undefined)
})

test('Mirror Domain waits for a reachable fight and counts only visible opponents',()=>{
  const {g,h,e,f,aid}=scene()
  h.hp=1300
  h.heroCombat=g.time
  Object.assign(e,{x:62.1,y:50,revealed:110,range:8})
  assert.equal(aid(),undefined)
  e.x=62
  assert.equal(aid().target===h,true)
  h.hp=h.max
  Object.assign(f,{x:55,y:50,hiddenUntil:95})
  assert.equal(aid(),undefined)
  f.revealed=100
  f.invulnerable=91
  assert.equal(aid(),undefined)
  f.invulnerable=0
  assert.equal(aid().reason,'Enemies grouped')
  g.time=92
  assert.equal(aid(),undefined)
})

test('Rally covers an actual pursuit during retreat and a shared long rotation',()=>{
  const {g,u,h,e,aid}=scene(1723)
  Object.assign(h,{hp:1800,heroCombat:90,retreat:true})
  Object.assign(e,{x:56,y:50,hiddenUntil:99})
  assert.equal(aid(),undefined)
  e.revealed=99
  assert.equal(aid().reason,'Escape pursuit')
  u.retreat=true
  assert.ok(rescueTeam(g,u))
  g.time+=.1
  roamTick(g,0)
  assert.equal(h.rallyUntil,95)
  assert.equal(h.rallySource,1723)
  assert.equal(aid(),undefined)
  const rotation=scene(1753)
  assert.ok(sendSignal(rotation.g,'gather',{x:70,y:50}))
  assert.equal(rotation.aid().target===rotation.h,true)
  assert.equal(rotation.aid().reason,'Rotate together')
  rotation.g.call.x=61
  assert.equal(rotation.aid(),undefined)
  rotation.g.call.x=70
  rotation.h.life++
  assert.equal(rotation.aid(),undefined)
})

test('Starburst matches the actual link, avoids a wasted charge and saves the last one for severe injuries',()=>{
  const {g,u,h,other,aid}=scene(1747)
  h.hp=2400
  assert.equal(aid().target===h,true)
  u.stars=1
  assert.equal(aid(),undefined)
  h.hp=1900
  assert.equal(aid().reason,'Ally HP low')
  h.dewUntil=95
  planRecovery(g,h,'dewUntil',{next:90.1,left:5,health:500,mana:0})
  assert.equal(aid(),undefined)
  h.dewUntil=0
  Object.assign(other,{x:52,y:50,hp:300,max:4000,recall:91})
  assert.equal(aid(),undefined)
  other.recall=0
  assert.equal(aid().target===roamAim(g).ally,true)
  assert.equal(aid().target===other,true)
  assert.ok(rescueTeam(g,u))
  assert.equal(u.stars,0)
  assert.equal(u.link.ally===other,true)
  assert.equal(aid(),undefined)
})

test('mana, predicted link breaks and urgent direct healing affect the same suggestion',()=>{
  const {g,u,h,e,aid}=scene(1725)
  h.mana=0
  assert.equal(aid().reason,'Ally mana low')
  h.mana=h.maxMana
  h.hp=2400
  h.x=58
  const run={life:h.life,at:90,x:h.x,y:h.y,dx:1,dy:0,speed:13}
  g.healingTracks=new WeakMap([[h,run]])
  // The east bank blocks a straight exit here. One unit north it opens.
  assert.equal(aid().skill,'Starburst')
  u.y=h.y=run.y=49
  assert.equal(aid(),undefined)
  g.healingTracks=null
  assert.equal(aid().skill,'Starburst')
  Object.assign(u,{common:'heal',commonReady:0})
  Object.assign(h,{hp:800,x:52,lastFight:90})
  Object.assign(e,{x:54,y:50,revealed:95})
  assert.equal(aid().skill,'Heal')
})

test('channel, stun, shared cooldown, gear swaps and respawn disable stale suggestions',()=>{
  const {g,u,h,aid}=scene(1747)
  h.hp=1800
  assert.ok(aid())
  for(const key of ['stun','silence','recall','teleport','moonUntil']){
    u[key]=92
    assert.equal(aid(),undefined,key)
    u[key]=0
  }
  g.roaming[u.team].ready=91
  assert.equal(aid(),undefined)
  g.time=91
  assert.ok(aid())
  sell(u,0)
  assert.equal(aid(),undefined)
  purchase(u,indexOf(1725))
  assert.equal(aid().item,1725)
  g.respawn(h)
  assert.equal(aid(),undefined)
})
