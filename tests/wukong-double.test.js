import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,SkinnedMesh,FrontSide} from '../web/lib/three.module.min.js'
import {prepareDouble,shadeDouble} from '../web/wukong-double.js'
import {doubleDuration} from '../web/double-motion.js'

test('Wukong’s double samples separate opacity and rim keys on the two attack branches',()=>{
  const body=prepareDouble(new Group().add(new SkinnedMesh()))
  const material=body.doubleMaterial
  assert.ok(material.transparent&&material.depthWrite&&material.premultipliedAlpha)
  assert.equal(material.side,FrontSide)
  const sample=(execute,frame,alpha,rim)=>{
    const end=execute?26:24
    shadeDouble(body,frame/end*doubleDuration,execute)
    assert.ok(Math.abs(material.opacity-alpha*2.2)<1e-6)
    assert.ok(Math.abs(material.doubleRim.x-rim*1.7)<1e-6)
    assert.ok(Math.abs(material.doubleRim.z-rim*.196*1.7)<1e-6)
  }
  sample(false,0,0,0)
  sample(false,1,.2,.973)
  sample(false,19.5,(.14815+.1)/2,(.66244+.39652)/2)
  sample(false,24,0,0)
  sample(true,1,.1,.5)
  sample(true,2,.2,1)
  sample(true,20,.13672,.74074)
  sample(true,26,0,0)
  sample(false,1,.2,.973)
})
