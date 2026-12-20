import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {battleCalls} from '../web/battle-audio.js'
import {sendSignal,threatenedStructure} from '../web/signals.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===538),{sound:true,voices:true,announcerVolume:100})
  g.time=60
  const heard=[],radio=battleCalls(g,(key,volume,signal)=>{
    const node=new EventTarget()
    heard.push({key,signal,node})
    return node
  })
  const tower=(tier,team=0)=>g.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===tier)
  return {g,radio,heard,tower,last:()=>heard.at(-1)}
}

test('only accepted signals speak and local commands have their own takes',async()=>{
  const {g,radio,heard,last}=setup()
  await radio.hero('firstmove')
  const marker={x:50,y:50}
  for(const [type,point,line] of [['attack',g.player,'charge'],['attack',marker,'attack'],
    ['retreat',marker,'retreat'],['retreat',g.player,'fall-back'],['gather',marker,'gather'],
    ['gather',g.player,'assemble']]){
    const before=heard.length,previous=last()
    assert.ok(sendSignal(g,type,point))
    radio.update()
    assert.ok(!sendSignal(g,'attack',g.player))
    radio.update()
    await radio.hero('kill')
    assert.equal(heard.length,before+2)
    assert.equal(last().key,'announcer-'+line)
    assert.ok(previous.signal.aborted)
    g.time+=1.1
  }
  last().node.dispatchEvent(new Event('ended'))
  sendSignal(g,'caution',marker)
  radio.update()
  assert.equal(last().key,'battle-call-warning')
  await radio.hero('r')
  assert.equal(last().key,'voice-538-r')
  radio.stop()
  assert.ok(last().signal.aborted)
})

test('only live allied structures trigger warnings, including hits absorbed by a shield',async()=>{
  const {g,radio,heard,tower,last}=setup()
  const enemy=g.heroes[5],outer=tower(3),inner=tower(2)
  g.hurt(g.player,tower(3,1),100)
  g.hurt(enemy,inner,100)
  assert.equal(radio.update(),undefined)
  assert.equal(heard.length,0)
  outer.shield=1000
  const before=outer.hp
  g.hurt(enemy,outer,100)
  assert.equal(outer.hp,before)
  assert.equal(radio.update(),outer)
  assert.equal(last().key,'announcer-tower')
  const voice=last()
  await Promise.resolve()
  sendSignal(g,'auto',outer)
  radio.update()
  assert.ok(!voice.signal.aborted)
  voice.node.dispatchEvent(new Event('ended'))
  g.time+=2
  assert.equal(threatenedStructure(g),undefined)
  outer.hp=0
  g.hurt(enemy,inner,100)
  assert.equal(radio.update(),inner)
  assert.equal(heard.length,2)
  g.time+=8
  g.hurt(enemy,inner,100)
  radio.update()
  assert.equal(heard.length,4)
  inner.hp=0
  g.hurt(enemy,tower(1),100)
  radio.update()
  assert.equal(last().key,'announcer-high-ground')
  tower(1).hp=0
  g.hurt(enemy,g.bases[0],100)
  assert.equal(radio.update(),g.bases[0])
  assert.equal(last().key,'announcer-crystal')
  sendSignal(g,'attack',g.player)
  radio.update()
  assert.equal(heard.length,8)
})

test('muting the announcer keeps effects and hero voices independent',async()=>{
  const {g,radio,heard,last}=setup()
  g.settings.announcerVolume=0
  await radio.hero('e')
  sendSignal(g,'gather',g.player)
  radio.update()
  assert.equal(last().key,'battle-call-gather')
  assert.ok(!heard[0].signal.aborted)
  g.time+=2
  g.settings.sound=false
  sendSignal(g,'retreat',g.player)
  radio.update()
  assert.equal(heard.length,2)
})

test('a deferred tower warning can still play after a command, and stale downloads cancel',async()=>{
  const {g,radio,tower,last}=setup()
  sendSignal(g,'attack',g.player)
  radio.update()
  const pending=last()
  g.hurt(g.heroes[5],tower(3),100)
  radio.update()
  assert.equal(last(),pending)
  g.time+=1.1
  radio.update()
  assert.ok(pending.signal.aborted)
  assert.equal(last().key,'announcer-tower')
  await Promise.resolve()
  radio.stop()
  assert.ok(last().signal.aborted)
})

test('actual wave deployment and enemy tower losses speak once, without interrupting a command',async()=>{
  const {g,radio,tower,heard,last}=setup()
  radio.update()
  assert.equal(heard.length,0)
  g.spawnWave()
  radio.update()
  assert.equal(last().key,'announcer-move-out')
  await Promise.resolve()
  last().node.dispatchEvent(new Event('ended'))
  radio.update()
  assert.equal(heard.length,1)
  g.time+=3
  sendSignal(g,'gather',g.player)
  radio.update()
  Object.assign(tower(3,1),{hp:0,destroyedAt:g.time})
  radio.update()
  assert.equal(last().key,'announcer-assemble')
  await Promise.resolve()
  last().node.dispatchEvent(new Event('ended'))
  g.time++
  radio.update()
  assert.equal(last().key,'announcer-tower-down')
  await Promise.resolve()
  last().node.dispatchEvent(new Event('ended'))
  Object.assign(tower(2,1),{hp:0,destroyedAt:g.time})
  g.time++
  radio.update()
  assert.equal(heard.length,4)
})

test('practice, disabled speech and old tower losses do not play match announcements',()=>{
  for(const mode of ['practice','mute','expired']){
    const {g,radio,tower,heard}=setup()
    if(mode==='practice')g.practice={}
    if(mode==='mute')g.settings.announcerVolume=0
    g.spawnWave()
    Object.assign(tower(3,1),{hp:0,destroyedAt:g.time})
    if(mode==='expired')g.time+=3
    radio.update()
    assert.equal(heard.length,0)
  }
})
