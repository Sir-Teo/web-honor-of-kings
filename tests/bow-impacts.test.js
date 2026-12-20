import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bowBurst} from '../web/bow-impacts.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const read=file=>readFileSync(new URL('../web/assets/'+file,import.meta.url))
const standard=JSON.parse(read('bow-hit-3.json'))
const low=JSON.parse(read('bow-hit-4.json'))

test('the eight Hou Yi prefabs supply two distinct mobile impact sets',()=>{
  const sources=JSON.parse(read('sources.json'))
  for(const [data,lod,counts] of [[standard,3,[1,4,7,2]],[low,4,[1,1,3,1]]]){
    assert.equal(data.wave.name,'xuanzeyuanhuan_van_06')
    assert.equal(data.wave.index.length,384)
    for(const [i,group] of ['basic','volley','sun','blast'].entries()){
      assert.ok(sources[`bow-hit/${group}/LOD${lod}`].key)
      assert.equal(data[group].reduce((s,l)=>s+l.count,0),counts[i])
      for(const layer of data[group]){
        const file='bow-hit-'+layer.map+'.png'
        const w=layer.map==='flare'?256:layer.map==='fragment'?64:128
        assert.equal(sources[file].match,'visual')
        assert.equal(read(file).readUInt32BE(16),w)
        assert.equal(read(file).readUInt32BE(20),w)
      }
    }
  }
})

test('the ring reaches the diameter of the splash and the flare fades on its own clock',()=>{
  const ring=standard.blast.find(l=>l.map==='wave')
  const peak=bowBurst(ring,0,.2696695923805237*.5,4,false)
  assert.ok(Math.abs(peak.width-6.20344448)<1e-6)
  assert.ok(bowBurst(ring,0,.499,4,false).width>7.99)
  assert.equal(bowBurst(ring,0,.5,4,false),undefined)
  assert.equal(bowBurst(low.volley[0],0,.16,4,false),undefined)
  assert.ok(bowBurst(standard.volley.find(l=>l.map==='spark'),0,.16,4,false))
})

test('debris samples are stable across redraws, separate on contact and disappear in reduced motion',()=>{
  const rock=standard.sun.find(l=>l.map==='fragment')
  const sample=i=>bowBurst(rock,i,.165,17,false)
  const positions=Array.from({length:5},(_,i)=>sample(i))
  assert.equal(new Set(positions.map(f=>f.x)).size,5)
  assert.ok(positions.every(f=>f.y>0))
  assert.deepEqual(sample(2),positions[2])
  assert.equal(bowBurst(rock,0,.1,17,true),undefined)
  assert.equal(bowBurst(rock,3,.5,17,false),undefined)
})

test('one burst per target on shield contact, none on a cancelled windup',()=>{
  const g=new Match(heroes.find(h=>h.id===169)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:40,y:50,chastiseUntil:10,chastise:3})
  Object.assign(v,{x:46,y:50,shield:9999,shieldUntil:10})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const hp=v.hp
  const impacts=()=>g.fx.filter(f=>f.kind==='bowHit')
  g.attack(u,v)
  u.stun=1
  for(let i=0;i<32;i++)g.tick(1/30)
  assert.equal(impacts().length,0)
  assert.equal(v.shield,9999)
  g.attack(u,v)
  for(let i=0;i<20&&!impacts().length;i++)g.tick(1/30)
  assert.equal(v.hp,hp)
  assert.ok(v.shield<9999)
  assert.equal(impacts().length,1)
  const [hit]=impacts()
  assert.equal(hit.solar,'basic')
  assert.deepEqual(hit.p,{x:46,y:50})
  v.y+=3
  assert.equal(hit.p.y,50)
  for(let i=0;i<7;i++)g.tick(1/30)
  assert.equal(impacts().length,0)
})
