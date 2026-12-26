import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {walkSite} from '../web/objective-walk.js'
import {objectiveDeparture,objectiveStatus} from '../web/objective-status.js'
import {firstSpawn,opening,shadow,shadowSpawn,stormSpawn} from '../web/river-clock.js'
import {tickRate} from '../web/match-clock.js'

function setup(){
  const g=new Match(heroes[0],{autoAttack:false})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  return g
}

function tickAt(g,at){
  g.time=at-1/tickRate
  g.tick(1/tickRate)
}

function accept(g,b){
  const {target,life,spawnAt,name}=walkSite(g,b)
  return Object.freeze({target,life,spawnAt,name})
}

test('spawn walks survive the deadline before the unit update and the first living tick',()=>{
  for(const key of ['golem','falcon','sprite','overlord']){
    const g=setup()
    const b=key==='golem'?g.camps[0]:key==='overlord'?g.bosses[0]:g[key]
    g.time=b.deadUntil-10
    const site=accept(g,b)
    g.time=site.spawnAt
    assert.equal(b.hp,0)
    assert.equal(objectiveStatus(g,site),undefined,key)
    tickAt(g,site.spawnAt)
    assert.ok(b.hp)
    assert.equal(objectiveStatus(g,site),undefined,key)
  }
})

test('announced kills of lane objectives and river bosses end the accepted walk even in fog',()=>{
  for(const key of ['falcon','sprite','overlord','storm']){
    const g=setup()
    tickAt(g,key==='storm'?stormSpawn:firstSpawn)
    const b=g[key]??g.bosses[0]
    Object.assign(g.player,b.spawn)
    const site=accept(g,b)
    Object.assign(g.player,g.player.spawn)
    assert.ok(g.concealed(b,g.player.team))
    assert.equal(objectiveStatus(g,site),undefined)
    g.hurt(g.heroes[5],b,1e6)
    assert.equal(b.defeat.visible,false)
    assert.equal(g.objectives.at(-1).name,site.name)
    assert.equal(objectiveStatus(g,site),'Taken',key)
    if(key==='storm'||key==='falcon')assert.equal(objectiveDeparture(site),undefined)
  }
})

test('a public death never invalidates the next advertised life at the same site',()=>{
  const g=setup(),b=g.bosses[1]
  tickAt(g,firstSpawn)
  const first=accept(g,b)
  g.hurt(g.heroes[5],b,1e6)
  g.time=b.deadUntil-10
  const next=accept(g,b)
  assert.equal(objectiveStatus(g,first),'Taken')
  assert.equal(objectiveStatus(g,next),undefined)
  tickAt(g,next.spawnAt)
  assert.equal(objectiveStatus(g,next),undefined)
  g.hurt(g.heroes[5],b,1e6)
  assert.equal(objectiveStatus(g,next),'Taken')
})

test('retirement is public before the unit tick, and the new dark stage has its own deadline',()=>{
  const g=setup()
  tickAt(g,firstSpawn)
  const original=g.bosses.map(b=>accept(g,b))
  g.time=opening.until
  for(const site of original){
    assert.ok(site.target.hp)
    assert.equal(objectiveDeparture(site),opening.until)
    assert.equal(objectiveStatus(g,site),'Left')
  }
  tickAt(g,opening.until)
  const future=g.bosses.map(b=>accept(g,b))
  for(const site of future){
    assert.equal(site.life,site.target.life+1)
    assert.equal(objectiveDeparture(site),shadow.until)
    assert.equal(objectiveStatus(g,site),undefined)
  }
  g.time=shadowSpawn
  for(const site of future)assert.equal(objectiveStatus(g,site),undefined)
  tickAt(g,shadowSpawn)
  for(const site of original)assert.equal(objectiveStatus(g,site),'Left')
  for(const site of future){
    assert.equal(site.life,site.target.life)
    assert.equal(objectiveStatus(g,site),undefined)
  }
  g.hurt(g.heroes[5],future[0].target,1e6)
  assert.equal(objectiveStatus(g,future[0]),'Taken')
  tickAt(g,shadow.until)
  assert.equal(objectiveStatus(g,future[1]),'Left')
  tickAt(g,stormSpawn)
  assert.equal(objectiveStatus(g,future[1]),'Left')
})

test('the Sprite leaves at ten minutes without a kill announcement',()=>{
  const g=setup()
  tickAt(g,599)
  Object.assign(g.player,g.sprite.spawn)
  const site=accept(g,g.sprite)
  assert.equal(objectiveDeparture(site),600)
  assert.equal(objectiveStatus(g,site),undefined)
  g.time=600
  assert.equal(objectiveStatus(g,site),'Left')
  tickAt(g,600)
  assert.equal(g.sprite.hp,0)
  assert.equal(objectiveStatus(g,site),'Left')
})

test('only witnessed golem clears end a walk, independently of a future visit or respawn',()=>{
  for(const seen of [false,true]){
    const g=setup(),b=g.camps[2]
    tickAt(g,40)
    Object.assign(g.player,b.spawn)
    const site=accept(g,b)
    assert.equal(objectiveDeparture(site),undefined)
    if(!seen)Object.assign(g.player,g.player.spawn)
    g.hurt(g.heroes[5],b,1e6)
    assert.equal(b.defeat.visible,seen)
    assert.equal(objectiveStatus(g,site),seen?'Taken':undefined)
    Object.assign(g.player,b.spawn)
    assert.equal(objectiveStatus(g,site),seen?'Taken':undefined)
    if(!seen)continue
    g.time=b.deadUntil-10
    const next=accept(g,b)
    assert.equal(objectiveStatus(g,next),undefined)
    tickAt(g,next.spawnAt)
    assert.equal(objectiveStatus(g,next),undefined)
  }
})

test('unannounced state changes and expired signals cannot reveal hidden activity',()=>{
  const g=setup(),b=g.bosses[0]
  tickAt(g,firstSpawn)
  const site=accept(g,b)
  g.call={objective:b,until:g.time-1}
  Object.assign(b,{hp:0,returning:true,life:b.life+1})
  assert.equal(objectiveStatus(g,site),undefined)
  g.bosses[0]={...b}
  assert.equal(objectiveStatus(g,site),'Left')
})
