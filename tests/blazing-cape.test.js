import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf} from '../web/equipment.js'
import {capeRadius,capeTick} from '../web/blazing-cape.js'
import {capeFrame} from '../web/cape-art.js'
import {spinDanger} from '../web/spin-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {incomingHits,incomingFire,projectSequence} from '../web/team-aid.js'
import {laneSpellContacts} from '../web/lane-spells.js'
import {huntContacts} from '../web/hunt-fields.js'
import {awakenCamp} from '../web/jungle.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {windsThreat} from '../web/defensive-skills.js'

function scene(own=false,id=109){
  const g=new Match(heroes.find(h=>h.id===id),{auto:false})
  const p=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const [u,v]=own?[p,e]:[e,p]
  Object.assign(u,{x:50,y:50,gold:20000,revealed:5})
  Object.assign(v,{x:53,y:50,shield:0,hp:8000,max:8000,invulnerable:0})
  assert.ok(purchase(u,indexOf(1331)))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,p,e,u,v,step}
}

test('Consort Yu tracks Cape pulses by wearer without spending Winds on magic damage',()=>{
  const {g,p,u,step}=scene(false,174)
  p.ranks[1]=1
  step(18)
  for(let i=0;i<12;i++){
    const [hit]=incomingHits(g,p)
    assert.equal(hit.item,'Conflagration')
    assert.equal(hit.source,u)
    assert.equal(windsThreat(g,p,1/30),undefined)
    step()
  }
  assert.ok(p.hp<p.max)
})

test('the pulse uses the same inclusive pre-walk boundary for either team and follows the wearer',()=>{
  for(const own of [true,false]){
    const {g,u,v,step}=scene(own)
    step(29)
    assert.equal(u.capeAt,1)
    assert.equal(v.hp,v.max)
    v.x=u.x+capeRadius
    g.input.move={x:own?-1:1,y:0}
    step()
    assert.ok(v.x-u.x>capeRadius)
    assert.equal(v.imperil,3.5)
    const hp=v.hp
    assert.ok(hp<v.max)
    g.input.move.x=0
    step(30)
    assert.equal(v.hp,hp)
    u.x=v.x-1
    step(30)
    assert.ok(v.hp<hp)
    assert.equal(u.capeAt,4)
    assert.equal(u.capePulse,3)
  }
})

test('Conflagration respects guard, Teleport, immunity and untargetability but reaches through shields',()=>{
  for(const state of ['guard','teleportGuards','untargetableUntil','invulnerable','shield']){
    const {g,u,v}=scene()
    if(state==='guard')g.practice={guard:new Set([v])}
    else v[state]=state==='shield'?10000:2
    g.time=1
    capeTick(g,u,1)
    assert.equal(v.hp,v.max)
    assert.equal(v.imperil>1,state==='shield',state)
    if(state==='shield')assert.ok(v.shield<10000)
  }
})

test('the visible Cape warning tracks a held exit, Flash and the next hit without spending Shroud',()=>{
  const {g,p,u,step}=scene()
  step(15)
  Object.assign(p,{shroud:2,immune:2})
  const first=spinDanger(g,p).first
  assert.equal(first.cape,true)
  assert.equal(first.at,1)
  const [hit]=incomingHits(g,p)
  assert.equal(hit.at,1)
  assert.equal(hit.item,'Conflagration')
  assert.equal(flashThreat(g,{x:55,y:50}).label,'Clears Conflagration')
  g.input.move={x:1,y:0}
  assert.equal(spinDanger(g,p),undefined)
  assert.equal(incomingHits(g,p),undefined)
  assert.equal(flashThreat(g,{x:51,y:50}).label,'In Conflagration')
  g.input.move.x=0
  Object.assign(u,{revealed:0,hiddenUntil:2})
  assert.equal(spinDanger(g,p),undefined)
  assert.equal(flashThreat(g,{x:55,y:50}),undefined)
  assert.equal(incomingHits(g,p),undefined)
  u.hiddenUntil=0
  const fire=incomingFire(g,p)
  assert.ok(fire.hpLoss>0)
  step(15)
  assert.equal(p.hp,fire.health)
  assert.equal(p.shroud,2)
  assert.equal(p.imperilItem,1331)
})

test('a fully shielded pulse reduces later healing in a private prediction',()=>{
  const {g,p,step}=scene()
  step(15)
  const [hit]=incomingHits(g,p)
  Object.assign(p,{hp:5000,shield:2000,shieldUntil:2})
  const events=projectSequence(g,p,[hit,{at:1.1,rimHeal:100},{...hit,at:1.2}])
  assert.equal(events.at(-1).hp,5065)
  assert.equal(p.hp,5000)
  assert.equal(p.shield,2000)
  assert.ok(!p.imperil)
})

test('a long clock jump spends only one pulse and selling the last copy stops it',()=>{
  const {g,u,v,step}=scene()
  assert.ok(purchase(u,indexOf(1331)))
  step(1)
  g.time=7.2
  capeTick(g,u,1/30)
  assert.equal(u.capeAt,8)
  const hp=v.hp
  step(4)
  assert.equal(v.hp,hp)
  sell(u,0)
  assert.equal(u.capeAt,8)
  sell(u,0)
  assert.equal(u.capeAt,null)
  assert.equal(spinDanger(g,v),undefined)
  step(30)
  assert.equal(v.hp,hp)
})

test('minion and camp previews double the burn and omit the next pulse when walking away',()=>{
  const {g,p,step}=scene(true)
  const camp=g.camps.find(v=>v.buff==='azure')
  awakenCamp(camp,g.time)
  Object.assign(camp,{hp:camp.max,next:Infinity,aggro:p})
  Object.assign(p,camp.spawn)
  p.x-=1.25
  const m=Object.assign(g.add(1,'minion',camp.spawn,5000,1,1),{speed:0,lane:p.lane})
  step(5)
  assert.equal(huntContacts(g,p,camp,.99).length,0)
  const [fire]=huntContacts(g,p,camp,1)
  assert.equal(fire.at,1)
  assert.equal(fire.power,p.max*.03)
  assert.ok(fire.secondary&&fire.conditional)
  const [lane]=laneSpellContacts(g,p.team,26).get(m)
  assert.equal(lane.tick,25)
  assert.equal(lane.power,fire.power)
  assert.ok(lane.secondary)
  g.input.move={x:-1,y:0}
  assert.equal(huntContacts(g,p,camp,1).length,0)
  assert.equal(laneSpellContacts(g,p.team,26).has(m),false)
  g.input.move.x=0
  step(25)
  assert.ok(m.hp<m.max&&camp.hp<camp.max)
})

test('seeking across a pulse restores the Cape clock and both material layers',()=>{
  const {g,u,step}=scene(true)
  beginRecording(g)
  for(let i=0;i<66;i++){
    step()
    captureFrame(g,true)
  }
  assert.equal(u.capeAt,3)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const at of [2.1,.5,1.4]){
    seek(at,0)
    const p=game.player
    assert.equal(p.capeAt,Math.floor(at)+1)
    if(at<1)assert.ok(p.capePulse==null)
    else{
      assert.equal(p.capePulse,Math.floor(at))
      const frame=capeFrame(game.time-p.capePulse)
      assert.ok(Math.abs(frame[3]-(at>2?0:.95686))<.01)
      assert.equal(frame[8]>0,at>2)
      assert.equal(frame[10]>0,at>2)
    }
  }
})
