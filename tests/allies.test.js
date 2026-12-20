import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyState,lowHealth,spectator} from '../web/allies.js'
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

test('Both warning prefabs share the yellow minimap icon and trigger strictly below one fifth HP',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources.Map_HeroLowHPWarningAlice.key,'bc3aff08ae371e4d')
  assert.equal(sources.Map_HeroLowHPWarningEnemy.key,'7930e4cb8b18ae7a')
  assert.deepEqual(sources['map-low-hp.png'],{atlas:'MiniMap_Atlas',sprite:'bl_Hp2',rect:[119,119,135,135]})
  const max=4575
  const warning=hp=>lowHealth({hp,max})
  assert.deepEqual([0,.1,914.99,915,916,max].map(warning),[false,true,true,false,false,false])
})

test('Roster health strip and skill states use the supplied APK sprite rectangles',()=>{
  const asset=file=>JSON.parse(readFileSync('web/assets/'+file+'.json'))
  const sources=asset('sources'),bars=asset('bars')
  const [x,y,w,h]=bars.Battle_blueHp_v44
  assert.deepEqual(sources['ally-health.png'],{atlas:'bars.png',rect:[x,y,x+w,y+h]})
  for(const [name,rect] of Object.entries({
    'ultimate-bg':[1748,146,1768,162],'ultimate-ready':[2019,153,2039,169],
    'ultimate-mana':[1841,164,1848,173],'ally-low':[1748,164,1769,185]
  })){
    assert.deepEqual(sources[name+'.png'],{atlas:'012_Battle_GroupCommon_Atlas_LOD3',rect})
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

test('auto view prefers team fights, holds on ties and lets a manual camera take over',()=>{
  const g=new Match(heroes[0]),allies=g.heroes.slice(1,5)
  const [farmer,hunter,first,second]=allies
  const view=spectator(g,allies)
  g.time=100
  view.auto()
  assert.equal(view.automatic,false)
  g.player.hp=0
  farmer.lastFight=100
  Object.assign(g.bosses[0],{hp:500,aggro:hunter})
  view.auto()
  assert.equal(g.input.spectator,hunter)
  first.heroCombat=100
  g.time=101
  view.sync()
  assert.equal(g.input.spectator,hunter)
  g.time=102
  view.sync()
  assert.equal(g.input.spectator,first)
  first.heroCombat=second.heroCombat=g.time=105
  view.sync()
  assert.equal(g.input.spectator,first)
  g.input.camera={x:50,y:50}
  second.heroCombat=g.time=109
  view.sync()
  assert.equal(g.input.spectator,first)
  g.input.camera=null
  view.sync()
  assert.equal(g.input.spectator,second)
  view.select(farmer)
  assert.equal(view.automatic,false)
  g.time=114
  view.sync()
  assert.equal(g.input.spectator,farmer)
})

test('automatic view immediately replaces a fallen ally and stops on wipe, cancel or respawn',()=>{
  const g=new Match(heroes[0]),allies=g.heroes.slice(1,5)
  const view=spectator(g,allies)
  g.player.hp=0
  g.player.sanctuary=true
  view.auto()
  assert.equal(view.automatic,false)
  g.player.sanctuary=false
  view.auto()
  allies[0].hp=0
  view.sync()
  assert.equal(g.input.spectator,allies[1])
  for(const ally of allies)ally.hp=0
  view.sync()
  assert.equal(g.input.spectator,null)
  assert.equal(view.automatic,false)
  allies[2].hp=100
  view.auto()
  view.stop()
  view.sync()
  assert.equal(g.input.spectator,null)
  view.auto()
  g.player.hp=1
  view.sync()
  assert.equal(view.automatic,false)
  assert.equal(g.input.spectator,null)
})
