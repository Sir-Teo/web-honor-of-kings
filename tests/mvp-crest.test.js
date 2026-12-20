import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {instantiate,animate} from '../web/models.js'

const data=JSON.parse(readFileSync(new URL('../web/assets/mvp-crest.json',import.meta.url)))
test('UI_MVP links all nine skins and masks the crest, lettering and panel independently',()=>{
  const {parts,enter,idle,nodes}=data
  assert.equal(parts.length,9)
  assert.deepEqual(parts.map(p=>p.map),[6,7,5,7,5,7,5,5,6])
  for(const p of parts){
    assert.ok(p.bones.every(id=>nodes[id]))
    assert.equal(p.bones.length,p.bind.length)
    assert.equal(p.position.length/3,p.weights.length/4)
  }
  assert.deepEqual([enter.rate,enter.rows.length,idle.rate,idle.rows.length],[30,107,30,92])
  assert.ok(enter.opacity.MVP_01[10]>.5)
  assert.equal(enter.opacity.MVP_08[10],0)
  assert.equal(enter.text[20],0)
  assert.equal(enter.text[30],1)
  assert.ok(idle.text.every(alpha=>alpha===1))
})

test('the entire skinned entrance and idle cycle fit the display area',()=>{
  const body=instantiate(data.nodes,data.parts,null)
  for(const clip of [data.enter,data.idle]){
    for(let frame=0;frame<clip.rows.length;frame++){
      animate(body,clip,frame/clip.rate,false,true)
      body.updateMatrixWorld()
      for(const m of body.children.filter(m=>m.isSkinnedMesh)){
        m.computeBoundingBox()
        const {min,max}=m.boundingBox
        assert.ok(min.x>-14&&max.x<14&&min.y>-4.25&&max.y<23.75,'frame '+frame)
      }
    }
  }
})
