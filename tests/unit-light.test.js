import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshLambertMaterial} from '../web/lib/three.module.min.js'
import {lightUnit} from '../web/models.js'

test('a reflective monster releases the shared texture with its match',()=>{
  const material=new MeshLambertMaterial()
  material.unitLight={reflective:true,offset:0}
  lightUnit({children:[{material}]},'high',true)
  let released=0
  material.heroLight.cap.addEventListener('dispose',()=>released++)
  material.dispose()
  assert.equal(released,1)
})
