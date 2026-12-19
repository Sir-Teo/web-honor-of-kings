import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Quaternion} from '../web/lib/three.module.min.js'
import {entrancePose,loadEntrance} from '../web/entrance.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const sources=asset('sources')
for(const id of [105,117,123,142,169,193]){
  test(id+' entrance animates the exported rig and resets every changed bone',()=>{
    const {nodes}=asset(id),clip=asset(id+'-show')
    const bones={}
    for(const [key,{position,rotation,scale}] of Object.entries(nodes)){
      bones[key]={position:new Vector3(...position),quaternion:new Quaternion(...rotation),scale:new Vector3(...scale)}
    }
    assert.ok(sources[id+'-show.json']?.sha256)
    const snapshot=JSON.stringify(bones)
    const show=entrancePose({bones},id,clip,100)
    for(const aspect of [.84,1.35]){
      for(const time of [100,500,1300,2500,4100]){
        const {zoom,rise,x}=show.frame(time,aspect)
        assert.ok(zoom>0&&zoom<=1&&Number.isFinite(rise+x))
        assert.notEqual(JSON.stringify(bones),snapshot)
      }
      show.reset()
      assert.equal(JSON.stringify(bones),snapshot)
    }
    assert.ok(show.frame(5130,1).zoom>.999)
    assert.equal(show.frame(5140,1),null)
  })
}
test('reduced motion and heroes without entrances skip loading',()=>{
  assert.equal(loadEntrance(142,true),null)
  assert.equal(loadEntrance(166,false),null)
})
