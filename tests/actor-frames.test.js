import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actorFrames} from '../web/assets/actor-frames.js'
import {animate,instantiate,playableClip} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'

const json=path=>JSON.parse(readFileSync(new URL('../'+path+'.json',import.meta.url)))
const asset=name=>json('web/assets/'+name)

test('actors stop on the recorded pose even when the next compressed sample differs',()=>{
  let count=0,changed=0
  const actors=json('tools/clips')
  assert.deepEqual(Object.keys(actorFrames),Object.keys(actors))
  for(const [id,clips] of Object.entries(actors)){
    assert.deepEqual(Object.keys(actorFrames[id]),Object.keys(clips).map(k=>k.toLowerCase()))
    for(const name of Object.keys(clips)){
      const action=name.toLowerCase(),raw=asset(id+'-'+action)
      const clip=playableClip(id,name,raw),last=actorFrames[id][action]
      assert.equal(clip.rate,30)
      assert.equal(raw.rows.length,last+2)
      assert.equal(clip.rows.length,last+1)
      assert.equal(clip.rows.at(-1),raw.rows[last])
      if(raw.rows[last].some((v,i)=>v!==raw.rows[last+1][i]))changed++
      count++
    }
  }
  assert.equal(count,604)
  assert.equal(changed,38)
  const effect={rows:[[0],[1]]}
  assert.equal(playableClip('effect','open',effect),effect)
})

test('Hou Yi starts the next stride at frame 22 and interpolates immediately',()=>{
  const clip=playableClip(169,'Run',asset('169-run'))
  const model=instantiate(asset('169').nodes,[],null,null,null,true)
  const foot=model.getObjectByName('Bip001 L Foot')
  function sample(frame,once=false){
    animate(model,clip,frame/30,false,once)
    return foot.getWorldPosition(new Vector3())
  }
  assert.ok(sample(0).distanceTo(sample(.5))>1e-4)
  assert.ok(sample(0).distanceTo(sample(22))<1e-6)
  assert.ok(sample(.5).distanceTo(sample(22.5))<1e-6)
  assert.ok(sample(22,true).distanceTo(sample(25,true))<1e-6)
})
