import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {playableClip} from '../web/models.js'
import {castPose,leapFraming} from '../web/cast-motion.js'
import {action} from '../web/heroes.js'

function model(id,last,name){
  const path=new URL('../web/assets/'+id+'-'+name.toLowerCase()+'.json',import.meta.url)
  return {last,clips:{[name]:playableClip(id,name,JSON.parse(readFileSync(path)))}}
}

test('Lu Bu follows the leap with one full sweep and never replays after moving',()=>{
  const u={hero:{id:123},halberdStart:4},m=model(123,'Spell3_1','Spell3_2')
  const end=4+1.8
  for(const [seconds,frame] of [[.6,16],[1.5,42]])
    assert.ok(Math.abs(castPose(u,m,'Spell3_1',4+seconds).elapsed*30-frame)<1e-6)
  const sweep=castPose(u,m,'Spell3_1',6.1)
  assert.equal(sweep.name,'Spell3_2')
  assert.ok(Math.abs(sweep.elapsed-.3)<1e-6)
  assert.equal(castPose(u,m,'Idle',end).name,'Spell3_2')
  m.last='Spell3_2'
  assert.ok(Math.abs(castPose(u,m,'Idle',end+.5).elapsed-.5)<1e-6)
  assert.equal(castPose(u,m,'Idle',end+1.04),undefined)
  assert.equal(castPose(u,m,'Run',end+.1),undefined)
  m.last='Run'
  assert.equal(castPose(u,m,'Idle',end+.2),undefined)
})
test('Wuyan recovery uses the time of the final pulse and yields to stun, attack and recall',()=>{
  const u={hero:{id:117},spinEnd:3.2},m=model(117,'Spell3','Spell3_2')
  assert.equal(castPose(u,m,'Idle',3.2).elapsed,0)
  for(const name of ['Stun','Atk1','Run','Dead'])assert.equal(castPose(u,m,name,3.3),undefined)
  m.last='Spell3_2'
  assert.equal(castPose(u,m,'Idle',3.74),undefined)
  u.recall=10
  assert.equal(castPose(u,m,'Idle',3.4),undefined)
})
test('Magma Slam stays grounded and the rise yields to Burst Ram or Tremor Smash',()=>{
  const u={hero:{id:105},magma:{end:5},busy:5.2}
  const a=action(u.hero,1),m=model(105,a,a)
  assert.equal(a,'Spell2_Suit')
  assert.ok(Math.abs(castPose(u,m,a,4.5).elapsed-.5)<1e-8)
  u.magma=null
  assert.ok(Math.abs(castPose(u,m,'Idle_Suit',5.25).elapsed-1.21875)<1e-8)
  assert.equal(castPose(u,m,'Idle',5.81),undefined)
  for(const i of [0,2])assert.equal(castPose(u,m,action(u.hero,i),5.1),undefined)
})
test('Arthur only holds the charged idle until the strike is spent',()=>{
  const u={hero:{id:166},charge:3}
  assert.equal(castPose(u,{},'Idle',1).name,'Spell1_Idle')
  assert.equal(castPose(u,{},'Idle',3),undefined)
  assert.equal(castPose(u,{},'Run',2),undefined)
})
test('selection camera shows the leap apex and stays anchored to the floor',()=>{
  for(const aspect of [.85,1.55]){
    assert.ok(3.3*aspect/leapFraming(2.25,aspect).zoom>=8.2)
    assert.equal(leapFraming(3,aspect).zoom,1)
    for(const t of [0,.5,1,1.35,1.8,2.25,2.65]){
      const {rise,zoom}=leapFraming(t,aspect)
      assert.ok(Math.abs(1.35+rise-1.65/zoom+.3)<1e-6)
      if(t===1)assert.ok(1.35+rise+1.65/zoom>11.5)
    }
  }
})

test('a moving Hurricane Hammer follows the pulse clock across dashes and recovery',()=>{
  const u={hero:{id:117},hurricane:{start:4},moving:true}
  const m=model(117,'Spell3','Spell3_1')
  for(let n=0;n<8;n++){
    const pose=castPose(u,m,'Spell3',4+n*.4+.01)
    assert.equal(pose.name,'Spell3_1')
    assert.ok(Math.abs(pose.elapsed*30-(n%2*.5+.01/.8)*24)<1e-6)
  }
  u.moving=false
  assert.equal(castPose(u,m,'Spell3',6),undefined)
  u.hammerDash={}
  assert.equal(castPose(u,m,'Spell3',6).name,'Spell3_1')
  assert.equal(castPose(u,m,'Stun',6),undefined)
  u.hurricane=null;u.spinEnd=7.2
  assert.equal(castPose(u,model(117,'Spell3_1','Spell3_2'),'Idle',7.2).name,'Spell3_2')
})

test('Tremor Smash meets all three damage events and settles at rest after recovery',()=>{
  const name='Spell3_Suit',m=model(105,name,name)
  const u={hero:{id:105},action:name,busy:3,tremor:{start:0}}
  for(const [age,frame] of [[.75,24],[1.2,36],[2.55,78]]){
    assert.equal(castPose(u,m,name,age).elapsed*30,frame)
  }
  u.tremor=null
  const recovery=castPose(u,m,'Idle_Suit',3.1)
  assert.ok(recovery.once&&recovery.elapsed>78/30)
  assert.equal(castPose(u,m,'Run',3.1),undefined)
  assert.equal(castPose(u,m,'Idle',3.21),undefined)
})
