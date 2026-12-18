import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {monsterClips,arriving,monsterPose} from '../web/monster-motion.js'
import {riverPhase,riverTick} from '../web/river.js'

const asset=k=>JSON.parse(readFileSync(new URL('../web/assets/'+k+'.json',import.meta.url)))
function clips(u){
  return Object.fromEntries(monsterClips(u).map(k=>[k,asset(u.buff+'-'+k.toLowerCase())]))
}

test('every monster action has finite samples bound to the matching skeleton',()=>{
  const g=new Match(heroes[0])
  const checked=new Set()
  for(const u of g.units){
    if(!u.buff||checked.has(u.buff))continue
    checked.add(u.buff)
    const {nodes}=asset(u.buff)
    for(const [action,{rows,tracks,rate}] of Object.entries(clips(u))){
      assert.ok(rows.length>1&&rate>0&&tracks.length,u.buff+action)
      let width=0
      for(const [id,prop] of tracks){
        assert.ok(nodes[id],u.buff+action)
        width+=prop==='quaternion'?4:3
      }
      assert.ok(rows.every(r=>r.length===width&&r.every(Number.isFinite)))
    }
  }
  assert.equal(checked.size,15)
})

test('a cleared pack arrives together at spawn without restoring health early',()=>{
  const g=new Match(heroes[0]),p=g.player
  const pack=g.camps.find(c=>c.buff==='boar').wild.pack
  g.time=30
  for(const c of pack)g.golem(c,0)
  const c=pack[0],motions=clips(c)
  Object.assign(p,c.spawn)
  c.x++
  g.hurt(p,c,1e6)
  assert.equal(arriving(c,31,motions),false)
  assert.equal(monsterPose(c,31,motions,false)[0],'Dead')
  assert.equal(monsterPose(c,37,motions,false),null)
  g.time=40
  for(const other of pack.slice(1))g.hurt(p,other,1e6)
  assert.ok(pack.every(u=>arriving(u,109,clips(u))&&!u.hp))
  assert.equal(c.deadUntil,110)
  assert.notEqual(c.x,c.spawn.x)
  g.time=110;g.golem(c,0)
  assert.equal(c.x,c.spawn.x)
  assert.equal(c.defeat,null)
  assert.equal(arriving(c,110,motions),false)
})

test('river transitions suppress obsolete arrivals and use the chosen Tempest pit',()=>{
  const g=new Match(heroes[0]),b=g.bosses[0],storm=g.storm
  const boss=clips(b),dragon=clips(storm)
  b.deadUntil=601
  assert.equal(arriving(b,599,boss),false)
  b.dark=true;b.deadUntil=1201
  assert.equal(arriving(b,1199,boss),false)
  assert.equal(arriving(storm,1199,dragon),false)
  g.time=1200.3;riverPhase(g);riverTick(g,storm,0)
  assert.deepEqual(monsterPose(storm,g.time,dragon,false),['Born',0,true])
  Object.assign(g.player,storm.spawn)
  g.hurt(g.player,storm,1e6)
  assert.equal(storm.defeat.visible,true)
  assert.equal(monsterPose(storm,g.time+1,dragon,false)[0],'Dead')
  assert.equal(monsterPose(storm,g.time+5,dragon,false),null)
  g.time=storm.deadUntil;riverTick(g,storm,0)
  assert.equal(storm.defeat,null)
})
