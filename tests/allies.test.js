import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyState,spectator} from '../web/allies.js'
import {readFileSync} from 'node:fs'

test('Ally portraits distinguish locked, cooling, low mana and available ultimates',()=>{
  const g=new Match(heroes[0]),a=g.heroes.find(h=>h.hero.id===142)
  a.hp=a.max/2
  assert.deepEqual(allyState(g,a),{health:50,state:'locked'})
  a.ranks[2]=1
  a.cd[2]=5.1
  assert.deepEqual(allyState(g,a),{health:50,state:'cooldown',seconds:6})
  g.time=5.1
  a.mana=0
  assert.equal(allyState(g,a).state,'mana')
  a.mana=a.hero.cost[2]
  assert.equal(allyState(g,a).state,'ready')
  a.beam=g.time+1
  a.cd[2]=50
  assert.equal(allyState(g,a).state,'active')
  a.hp=0;a.deadUntil=g.time+3.5
  assert.deepEqual(allyState(g,a),{health:0,state:'dead',seconds:4})
})

test('Roster indicators use the health strips from the supplied APK atlas',()=>{
  const asset=file=>JSON.parse(readFileSync('web/assets/'+file+'.json'))
  const sources=asset('sources'),bars=asset('bars')
  for(const [file,color] of [['ally-health.png','blue'],['ultimate-ready.png','green']]){
    const [x,y,w,h]=bars['Battle_'+color+'Hp_v44']
    assert.deepEqual(sources[file],{atlas:'bars.png',rect:[x,y,x+w,y+h]})
  }
})

test('spectating cycles living allies only and ends on a team wipe or respawn',()=>{
  const g=new Match(heroes[0]),allies=g.heroes.slice(1,5)
  const {select,cycle,sync}=spectator(g,allies)
  assert.equal(select(allies[0]),false)
  g.player.hp=0
  allies[1].hp=0
  assert.equal(select(allies[1]),false)
  assert.equal(select(g.heroes[5]),false)
  cycle(-1)
  assert.equal(g.input.spectator,allies[3])
  cycle()
  assert.equal(g.input.spectator,allies[0])
  cycle()
  assert.equal(g.input.spectator,allies[2])
  cycle(-1)
  assert.equal(g.input.spectator,allies[0])
  allies[0].hp=0
  sync()
  assert.equal(g.input.spectator,allies[2])
  allies[2].hp=allies[3].hp=0
  sync()
  assert.equal(g.input.spectator,null)
  allies[0].hp=1
  select(allies[0])
  select(allies[0])
  assert.equal(g.input.spectator,null)
  select(allies[0])
  g.player.hp=1
  sync()
  assert.equal(g.input.spectator,null)
})
