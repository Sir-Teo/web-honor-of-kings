import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D} from '../web/lib/three.module.min.js'
import {animate,hitReaction} from '../web/models.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
function rig(id){
  const bones=Object.fromEntries(Object.keys(asset(id).nodes).map(key=>[key,new Object3D()]))
  const clips=Object.fromEntries(['Run','Idle','Hit','Stun'].map(name=>[name,asset(id+'-'+name.toLowerCase())]))
  const model={bones,clips,last:'Idle'}
  animate(model,clips.Run,0)
  animate(model,clips.Idle,.12)
  return model
}
const pose=model=>Object.values(model.bones).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()])

test('hit poses on all nineteen rigs return cleanly to idle, stun and recycled movement',()=>{
  const sources=asset('sources')
  const names=Object.keys(sources).filter(name=>name.endsWith('-hit.json'))
  assert.equal(names.length,19)
  assert.equal(new Set(names.map(name=>sources[name].key)).size,9)
  for(const name of names){
    const id=name.split('-')[0],m=rig(id),base=rig(id)
    const u={hp:500,recoilAt:1,recoilPower:1}
    hitReaction(m,u,1.12,false)
    assert.notDeepEqual(pose(m),pose(base),id)
    assert.ok(pose(m).every(Number.isFinite))
    for(const action of ['Idle','Stun','Run','Run']){
      for(const body of [base,m])animate(body,body.clips[action],.22)
      assert.deepEqual(pose(m),pose(base),id+' '+action)
      m.last=action
      hitReaction(m,u,1.13,false)
    }
  }
})

test('reactions respect reduced motion, death, weapon windups and control',()=>{
  const m=rig('archer0'),before=pose(m),u={hp:500,recoilAt:0,recoilPower:1}
  hitReaction(m,u,.14,true)
  for(const state of [{hp:0},{stun:.3},{windup:{}},{monsterStrike:{}}])hitReaction(m,{...u,...state},.14,false)
  hitReaction(m,u,.34,false)
  assert.deepEqual(pose(m),before)
})

test('rapid damage preserves a single reaction and never restarts the attack timer',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.spawnWave()
  const m=g.units.find(u=>u.skin==='archer1')
  Object.assign(p,{x:m.x-3,y:m.y})
  g.attack(m,p)
  const {next,windup}=m
  assert.ok(windup)
  g.hurt(p,m,15,false,true)
  g.time=.08
  g.hurt(p,m,15,false,true)
  assert.equal(m.recoilAt,0)
  assert.equal(m.next,next)
  assert.equal(m.windup,windup)
  g.time=.4
  g.hurt(p,m,15,false,true)
  assert.equal(m.recoilAt,.4)
})
