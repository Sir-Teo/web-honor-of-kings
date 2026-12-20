import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {restore} from '../web/kits.js'
import {fightStats,fightMetrics} from '../web/fight-stats.js'
import {snapshot,restoreReport} from '../web/history.js'
import {changePracticeHero} from '../web/practice.js'

test('team fight controls come from the normal APK scoreboard and its battle atlas',()=>{
  const read=name=>readFileSync(new URL('../web/assets/'+name,import.meta.url))
  const sources=JSON.parse(read('sources.json'))
  assert.equal(sources['battle/team-fights'].key,'e3b66349d1c7aa1b')
  for(const [name,width,height=width] of [
    ['blue',254,54],['red',254,54],['head',20],['track',10],['bar',4],['box',20],['check',26],['fold',24]
  ]){
    const file='fight-'+name+'.png',image=read(file)
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[width,height])
    assert.equal(sources[file].form,'battle/team-fights')
    if(width===254)assert.equal(sources[file].match,'visual')
    else assert.equal(sources[file].atlas,'012_Battle_GroupCommon_Atlas_LOD3')
  }
})

test('second boundaries, partial shields, overheal, multiple hits, assists and overkill',()=>{
  const g=new Match(heroes[0]),p=g.player,v=g.heroes[5],a=g.heroes[1]
  g.time=9.99
  g.hurt(p,v,50)
  g.time=10
  v.shield=75
  g.hurt(a,v,100)
  g.hurt(p,v,25)
  g.time=10.99
  g.hurt(p,v,50)
  g.hurt(g.add(0,'minion',v,100,10,2),v,10)
  restore(g,v,5,v)
  restore(g,v,500,g.heroes[6])
  assert.deepEqual(p.fights.damage,[9,50,10,125])
  const [blue,red]=fightStats(g.heroes,'damage',10,10)
  assert.equal(blue.total,100)
  assert.equal(blue.rows[0].share,.75)
  assert.equal(blue.rows[1].share,.25)
  assert.equal(red.rows[0].share,0)
  assert.equal(fightStats(g.heroes,'taken',10,10)[1].total,100)
  assert.equal(fightStats(g.heroes,'healing',10,10)[1].total,155)
  assert.equal(v.fights.healing.length,0)
  g.time=11
  g.hurt(p,v,1e6)
  assert.equal(fightStats(g.heroes,'damage',11,11)[0].total,v.max)
  assert.equal(fightStats(g.heroes,'damage',12,20)[0].total,0)
  for(const metric of fightMetrics)for(const side of fightStats(g.heroes,metric,0,11))
    for(const {u,value} of side.rows)assert.equal(value,Math.floor(u[metric]))
})

test('match history preserves the comparison and tolerates older or damaged tracks',()=>{
  const g=new Match(heroes[0])
  g.time=99.6
  g.hurt(g.player,g.heroes[5],100)
  g.winner=0
  const data=snapshot(g)
  g.player.fights.damage[1]=999
  const read=()=>restoreReport(JSON.parse(JSON.stringify(data)))
  assert.equal(fightStats(read().heroes,'damage',99,99)[0].total,100)
  for(const broken of [[100,100],[1,50,1,100],[1,200,2,100],[2,55],[0,'100'],[5],null]){
    data.heroes[0].fights.damage=broken
    assert.equal(read().player.fights,undefined)
  }
  for(const h of data.heroes)delete h.fights
  assert.equal(read().player.damage,100)
  assert.equal(read().player.fights,undefined)
})

test('mirror practice keeps opposing tracks separate across a change of controlled hero',()=>{
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',null,heroes[0])
  g.hurt(g.player,g.heroes[1],100,false,true)
  assert.ok(changePracticeHero(g,heroes[1],'flash'))
  g.time=8;g.hurt(g.player,g.heroes[1],50,false,true)
  const [blue,red]=fightStats(g.heroes,'damage',0,8)
  assert.equal(blue.total,150)
  assert.equal(red.total,0)
  assert.equal(fightStats(g.heroes,'damage',8,8)[0].total,50)
})
