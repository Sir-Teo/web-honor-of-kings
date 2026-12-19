import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cloudClips,cloudPose} from '../web/nimbus.js'
import {rideNimbus,advanceNimbus,endRecall} from '../web/wukong.js'
import {open} from '../web/nav.js'

const clips=Object.fromEntries(cloudClips.map(name=>[name,JSON.parse(readFileSync('web/assets/167-'+name.toLowerCase()+'.json'))]))
function fly(x,y,remaining=7){
  const u={x,y,spawn:{x:11.042640687119285,y:82.5573593128807},recall:remaining}
  assert.ok(rideNimbus(u,0))
  return u
}

test('both cloud jumps reach their APK apex above blocked ground on a single crossing',()=>{
  const u=fly(53,38),n=u.nimbus
  assert.deepEqual(n.jumps.map(j=>j.name),['Run1_Jump1','Run1_Jump2'])
  assert.ok(n.jumps[0].end<=n.jumps[1].start)
  assert.ok(n.jumps[1].end<=n.duration-n.launch)
  for(const [i,j] of n.jumps.entries()){
    const frame=i?17:11
    const t=n.launch+j.start+(j.end-j.start)*frame/41
    advanceNimbus(u,t)
    assert.equal(open(u.x,u.y),false)
    const pose=cloudPose(u,t,'Idle',clips)
    assert.equal(pose.name,j.name)
    assert.ok(Math.abs(pose.elapsed*30-frame)<1e-6)
    assert.ok(pose.visible)
  }
})

test('short and late recalls keep the normal boarding, cruise and landing timing',()=>{
  for(const u of [fly(12,81),fly(53,38,.2),fly(50,50)]){
    const n=u.nimbus
    assert.deepEqual(n.jumps,[])
    assert.equal(cloudPose(u,n.launch/2,'Idle',clips).name,'Idle_Home')
    assert.equal(cloudPose(u,(n.launch+n.duration)/2,'Idle',clips).name,'Run1_01')
    endRecall(u)
    u.landedAt=n.duration
    assert.equal(cloudPose(u,n.duration,'Idle',clips).name,'Home_Stop')
    assert.equal(cloudPose(u,n.duration+.25,'Idle',clips).visible,false)
    assert.equal(cloudPose(u,n.duration+.25,'Run',clips),undefined)
    assert.equal(cloudPose(u,n.duration+.61,'Idle',clips),undefined)
  }
})

test('interrupting a jump over a wall clears the mount and restores the last safe position',()=>{
  for(const hz of [30,60,120]){
    const u=fly(53,38),n=u.nimbus
    for(let i=0;i/hz<n.launch+.19;i++)advanceNimbus(u,i/hz)
    assert.ok(!open(u.x,u.y))
    endRecall(u)
    assert.deepEqual({x:u.x,y:u.y},n.safe)
    assert.ok(open(u.x,u.y))
    assert.equal(cloudPose(u,n.launch+.2,'Idle',clips),undefined)
  }
})
