import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {whirlFrame} from '../web/whirl.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const high=read('arthur-whirl'),{lowOrbit:low,shield}=read('arthur')
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} vs ${b}`)

test('Whirling Strike follows the 60 Hz pivot and scale track and independent spin',()=>{
  assert.equal(high.mesh.name,'yasedun_van_01')
  for(const [frame,size] of [[0,0],[1,.109],[5,.625],[6.5,.7955],[10,1],[295,1],[298,.496],[299,.232]]){
    const age=frame/60,{shields}=whirlFrame(high,age)
    assert.equal(shields.length,3)
    for(const [i,s] of shields.entries()){
      const angle=2*Math.PI*(age+(i-1)/3)
      close(s.size,size)
      close(s.spin,age*17.8721714)
      close(s.x,2.31*size*Math.sin(angle))
      close(s.z,2.31*size*Math.cos(angle))
    }
  }
})

test('the combined mobile mesh turns once per second and fades without shrinking',()=>{
  assert.equal(shield.name,'yasedun_van_CPhgz_lwg_01')
  const [p]=whirlFrame(low,.25).shields
  close(p.yaw,Math.PI/2)
  assert.equal(p.size,1.3)
  assert.equal(p.opacity,1)
  const last=whirlFrame(low,4.9).shields
  assert.equal(last.length,1)
  assert.equal(last[0].size,1.3)
  assert.ok(last[0].opacity>0&&last[0].opacity<.2)
})

test('both trails end before the shields, rewind exactly and hold still with reduced motion',()=>{
  for(const data of [high,low]){
    assert.equal(whirlFrame(data,-.1),undefined)
    const start=whirlFrame(data,.28)
    assert.ok(start.trail.alpha>.9)
    assert.equal(start.trail.width,data===low?4:4.55)
    assert.equal(whirlFrame(data,4.85).trail,undefined)
    assert.equal(whirlFrame(data,5),undefined)
    assert.deepEqual(whirlFrame(data,.28),start)
    const a=whirlFrame(data,.25,true),b=whirlFrame(data,2.75,true)
    assert.deepEqual(a.shields,b.shields)
    assert.equal(a.trail.yaw,b.trail.yaw)
  }
})
