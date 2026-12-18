import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

test('six minion rigs bind their own idle, run and attack clips',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const type of ['warrior','wizard','siege'])for(const side of [0,1]){
    const id=type+side,{nodes,parts}=asset(id)
    for(const part of parts){
      assert.ok(part.bones.length>0)
      assert.equal(part.bones.length,part.bind.length)
      assert.ok(part.bones.every(k=>nodes[k]))
    }
    for(const name of ['idle','run','atk1']){
      const clip=asset(id+'-'+name)
      assert.ok(clip.tracks.length>0&&clip.tracks.every(([k])=>nodes[k]))
      const size=clip.tracks.reduce((n,[,prop])=>n+(prop==='quaternion'?4:3),0)
      assert.ok(clip.rows.length>1&&clip.rows.every(r=>r.length===size&&r.every(Number.isFinite)))
    }
  }
})
test('warriors lead each lane and siege units replace one wizard after four minutes',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  const units=g.units.filter(u=>u.skin)
  assert.equal(units.length,24)
  for(const team of [0,1])for(const lane of [0,1,2]){
    assert.deepEqual(units.filter(u=>u.lane===lane&&u.team===team).map(u=>u.skin),
      ['warrior','warrior','wizard','wizard'].map(s=>s+team))
  }
  g.time=240;g.spawnWave()
  const siege=g.units.filter(u=>u.siege)
  assert.equal(siege.length,6)
  const tower=g.units.find(u=>u.kind==='tower'&&u.team)
  g.hurt(tower,siege[0],100)
  assert.equal(siege[0].max-siege[0].hp,65)
})
test('destroying a high ground tower upgrades only the attacking lane',()=>{
  const g=new Match(heroes[0])
  for(const tower of g.units.filter(u=>u.kind==='tower'&&u.team&&u.lane===2))tower.hp=0
  g.spawnWave()
  const enhanced=g.units.filter(u=>u.super)
  assert.equal(enhanced.length,1)
  assert.equal(enhanced[0].team,0)
  assert.equal(enhanced[0].lane,2)
})
