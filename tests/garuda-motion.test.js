import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture} from '../web/lib/three.module.min.js'
import {instantiate,animate,wingCast} from '../web/models.js'
import {previewClips} from '../web/heroes.js'
import {readyTime,closeTime,volleyTime,volleyPose,openWings} from '../web/garuda-motion.js'

const load=(key='')=>JSON.parse(readFileSync('web/assets/110'+key+'.json'))
const loop=load('-spell3_2')

test('Wings of Judgment opens once, sustains the 36-interval loop and closes once',()=>{
  const sequence=previewClips({id:110},2)
  assert.deepEqual(sequence,['Spell3_1','Spell3_2','Spell3_3'])
  const durations=sequence.map(name=>{
    const c=load('-'+name.toLowerCase())
    return (c.rows.length-2)/c.rate
  })
  assert.deepEqual(durations,[25/30,36/30,closeTime])
  assert.equal(readyTime,.85)
  const u={hp:1,volley:{start:1,end:1+volleyTime}}
  for(let n=0;n<161;n++){
    const pose=volleyPose(u,'Idle',1+n/30)
    assert.equal(pose.name,n<26?'Spell3_1':'Spell3_2')
    assert.equal(openWings(pose.name,pose.elapsed),n>=18)
  }
  const end=u.wingFinish=u.volley.end
  u.volley=null
  assert.equal(volleyPose(u,'Idle',end).name,'Spell3_3')
  u.moving=true
  assert.deepEqual(volleyPose(u,'Run',end+.5),{name:'Spell3_3_Run',elapsed:.5,once:true})
  assert.equal(volleyPose(u,'Run',end+closeTime),undefined)
  u.busy=end+.3
  assert.equal(volleyPose(u,'Run',end+.5),undefined)
  assert.equal(volleyPose(u,'Spell3_4',end).name,'Spell3_4_Run')
})

test('additional casts preserve the unkeyed open wings without overriding authored poses',()=>{
  const {nodes,parts}=load()
  const make=()=>instantiate(nodes,parts,new Texture(),null,new Texture(),true)
  const actual=make(),base=make(),cast=make()
  const keys=parts.find(p=>p.name.includes('Wing01')).bones
  for(const action of ['spell1_run','spell2','spell2_run']){
    const clip=load('-'+action)
    const authored=new Set(clip.tracks.map(([key])=>key))
    assert.equal(keys.filter(k=>!authored.has(k)).length,action==='spell1_run'?18:20)
    animate(cast,clip,.3,true,true)
    for(const age of [.2,.48,1.09]){
      animate(base,loop,age,true)
      wingCast(actual,loop,age,clip,.3)
      assert.ok(actual.openWing.visible&&!actual.foldedWing.visible)
      for(const [key,prop] of clip.tracks)
        assert.ok(actual.bones[key][prop].equals(cast.bones[key][prop]))
      for(const key of keys)if(!authored.has(key))
        assert.ok(actual.bones[key].quaternion.equals(base.bones[key].quaternion))
    }
  }
})
