import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sampleOrigins} from '../tools/shot-origins.mjs'
import {launches,thunderHands,rightHand} from '../web/assets/shot-origins.js'
import {rightBolt} from '../web/ranged.js'
import {previewShots} from '../web/shot-stage.js'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'

test('all 48 ranged clips reproduce the checked-in hand and weapon measurements',()=>{
  assert.deepEqual(sampleOrigins(),{launches,thunderHands,rightHand})
  const motions=[...Object.values(launches),...thunderHands].flat()
  assert.equal(motions.length,48)
  for(const [frame,last,z,x,y] of motions){
    assert.ok(frame>0&&last>frame&&z>0&&y>0&&Number.isFinite(x))
  }
})

test('the delayed bolt leaves the right hand at the playback rate of the attack',()=>{
  const load=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const {nodes}=load(174),clip=load('174-atk4')
  const model=instantiate(nodes,[],null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const hand=model.getObjectByName('Bip001 R Hand')
  for(const duration of [.5,.475,.425,.35,.29,.22,47/30]){
    const [frame,last,z,x,y]=rightBolt(duration)
    const at=frame/last*duration+.05
    animate(model,clip,at/duration*last/clip.rate,false,true)
    const position=hand.getWorldPosition(new Vector3())
    assert.ok(position.distanceTo(new Vector3(x,y,z))<.01,'attack duration '+duration)
    if(duration===47/30){
      const bolts=[]
      previewShots(174,3,at+1e-9,1,(key,x,y,z)=>{
        if(key==='bolt')bolts.push(new Vector3(-x,y,z).multiplyScalar(1.25))
        return {scale:new Vector3()}
      })
      assert.equal(bolts.length,2)
      assert.ok(position.distanceTo(bolts[1])<.01)
    }
  }
})
