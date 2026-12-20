import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {animate} from '../web/models.js'
import * as T from '../web/lib/three.module.min.js'

const asset=id=>JSON.parse(readFileSync('web/assets/'+id+'.json'))
test('APK reactions bind to every playable skeleton and hold the final defeat pose',()=>{
  const sources=asset('sources')
  for(const id of [...heroes.map(h=>h.id),'legacy']){
    const {nodes}=asset(id)
    for(const name of ['dead','stun',...(id===193?['dead_suit','stun_suit']:[])]){
      const file=id+'-'+name
      assert.ok(sources[file+'.json'].key)
      const clip=asset(file)
      assert.ok(clip.rate>0&&clip.rows.length>1&&clip.tracks.length>0)
      const model={bones:{}}
      for(const [k] of clip.tracks){
        assert.ok(nodes[k])
        model.bones[k]=new T.Bone()
      }
      const size=clip.tracks.reduce((n,[,prop])=>n+(prop==='quaternion'?4:3),0)
      assert.ok(clip.rows.every(r=>r.length===size&&r.every(Number.isFinite)))
      const pose=t=>{
        animate(model,clip,t,false,true)
        return clip.tracks.flatMap(([k,p])=>model.bones[k][p].toArray())
      }
      const start=pose(0),middle=pose(.23),end=pose(clip.rows.length/clip.rate)
      assert.notDeepEqual(start,middle)
      assert.deepEqual(end,pose(10))
    }
  }
})

test('defeat preserves visible forms, removes targeting and clears on respawn',()=>{
  for(const id of [537,193]){
    const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
    Object.assign(p,{x:50,y:50,armorUntil:id===193?7:0,legacyUntil:id===537?7:0})
    Object.assign(e,{x:51,y:50})
    g.hurt(e,p,50000,false,true)
    assert.deepEqual(p.defeat,{at:0,x:50,y:50,legacy:id===537,armored:id===193,visible:true})
    assert.ok(!g.enemies(e,20).includes(p))
    g.time=p.deadUntil
    g.tick(.01)
    assert.equal(p.defeat,null)
    assert.equal(p.hp,p.max)
  }
})

test('off-screen defeat in fog stays hidden after allies arrive',()=>{
  const g=new Match(heroes[0]),enemy=g.heroes[5]
  Object.assign(enemy,{x:50,y:50})
  g.hurt(g.player,enemy,50000,false,true)
  Object.assign(g.player,{x:51,y:50})
  assert.equal(enemy.defeat.visible,false)
})
