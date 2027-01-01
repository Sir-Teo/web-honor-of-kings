import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cloudClips,cloudPose} from '../web/nimbus.js'
import {rideNimbus,advanceNimbus,endRecall} from '../web/wukong.js'
import {open} from '../web/nav.js'
import {frameMotion} from '../web/frame-motion.js'
import {wukongActions} from '../web/assets/wukong-actions.js'

const clips=Object.fromEntries(cloudClips.map(name=>[name,JSON.parse(readFileSync('web/assets/167-'+name.toLowerCase()+'.json'))]))
function fly(x,y,remaining=7){
  const u={x,y,spawn:{x:11.042640687119285,y:82.5573593128807},recall:remaining}
  assert.ok(rideNimbus(u,0))
  return u
}

test('both cloud jumps reach their APK apex above blocked ground on a single crossing',()=>{
  const u=fly(53,38),n=u.nimbus
  assert.deepEqual(n.jumps.map(j=>j.name),['Run1_Jump1','Run1_Jump1','Run1_Jump2','Run1_Jump2','Run1_Jump1'])
  assert.ok(n.jumps.at(-1).end<=n.duration-n.launch)
  for(const [i,j] of n.jumps.entries()){
    assert.ok(Math.abs(j.end-j.start-.5)<1e-8)
    if(i)assert.ok(n.jumps[i-1].end<=j.start)
    const frame=j.name==='Run1_Jump2'?17:11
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
  for(const u of [fly(12,81),fly(53,38,.2),fly(20,75)]){
    const n=u.nimbus
    assert.deepEqual(n.jumps,[])
    assert.equal(cloudPose(u,n.launch/2,'Idle',clips).name,'Idle_Home')
    assert.equal(cloudPose(u,(n.launch+n.duration)/2,'Idle',clips).name,'Run1_01')
    endRecall(u)
    u.landedAt=n.duration
    assert.equal(cloudPose(u,n.duration,'Idle',clips).name,'Home_Stop')
    assert.equal(cloudPose(u,n.duration+.685,'Idle',clips).visible,true)
    assert.equal(cloudPose(u,n.duration+.686,'Idle',clips).visible,false)
    assert.equal(cloudPose(u,n.duration+1.09,'Idle',clips).name,'Home_Stop')
    assert.equal(cloudPose(u,n.duration+.25,'Run',clips),undefined)
    assert.equal(cloudPose(u,n.duration+1.1,'Idle',clips),undefined)
  }
})

test('interrupting a jump over a wall clears the mount and restores the last safe position',()=>{
  for(const hz of [30,60,120]){
    const u=fly(53,38),n=u.nimbus
    const peak=n.launch+n.jumps[0].start+.5*11/41
    for(let i=0;i/hz<peak;i++)advanceNimbus(u,i/hz)
    assert.ok(!open(u.x,u.y))
    endRecall(u)
    assert.deepEqual({x:u.x,y:u.y},n.safe)
    assert.ok(open(u.x,u.y))
    assert.equal(cloudPose(u,peak,'Idle',clips),undefined)
  }
})

test('Nimbus starts moving during boarding and accelerates through the loop transition',()=>{
  assert.deepEqual(wukongActions.nimbus,{speed:5000,acceleration:3000,loop:567,jump:500,landing:1100,fade:686,timeout:11000})
  for(const rate of [30,60,120]){
    const u=fly(53,38),n=u.nimbus
    assert.equal(n.launch,.567)
    assert.equal(cloudPose(u,.566,'Idle',clips).name,'Idle_Home')
    assert.equal(cloudPose(u,.567,'Idle',clips).name,'Run1_01')
    for(let i=1;i<4*rate;i++){
      const t=i/rate
      advanceNimbus(u,t)
      assert.ok(Math.abs(Math.hypot(u.x-53,u.y-38)-(5*t+1.5*t*t))<1e-8)
    }
    advanceNimbus(u,u.recall)
    assert.ok(Math.hypot(u.x-u.spawn.x,u.y-u.spawn.y)<1e-8)
  }
})

test('camera and rider share sub-tick motion without changing the interruption point or replay',()=>{
  const u=Object.assign(fly(53,38),{hp:100,hero:{id:167},life:1})
  const game={units:[u],time:1},hidden=new Set(),frames=frameMotion(game,hidden)
  advanceNimbus(u,game.time)
  frames.capture()
  game.time+=1/30
  advanceNimbus(u,game.time)
  const before=structuredClone(u)
  for(const remainder of [1/120,1/60,1/40]){
    frames.prepare(remainder)
    const p=frames.point(u),t=game.time+remainder
    assert.ok(Math.abs(Math.hypot(p.x-53,p.y-38)-(5*t+1.5*t*t))<1e-8)
    assert.equal(frames.point(u),p)
    assert.deepEqual(u,before)
  }
  hidden.add(u)
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
  hidden.clear()
  game.replay=true
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
  game.replay=false
  endRecall(u)
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
  assert.deepEqual({x:u.x,y:u.y},before.nimbus.safe)
})
