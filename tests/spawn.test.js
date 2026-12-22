import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnBurst} from '../web/spawn-effects.js'
import {particleAngle,particleFrame} from '../web/particle-frame.js'
import {sample} from '../web/effect-pool.js'

const {pillar,flash,layers,clip,glow,revival}=JSON.parse(readFileSync(new URL('../web/assets/spawn.json',import.meta.url)))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b)

test('Born starts two capped bursts, a ground flash and a stretched ray on separate clocks',()=>{
  assert.deepEqual([pillar,flash,...layers].map(l=>[l.delay,l.life]),[[.12,1.5],[.1,1.6],[.2,1.5],[0,1]])
  close(flash.height,.094)
  close(pillar.height,-.406)
  close(pillar.speed,.1)
  close(pillar.stretch,6.46)
  const beam=particleFrame(pillar,.2),floor=particleFrame(flash,.2)
  close(beam.width,.73059166)
  close(beam.alpha*pillar.tint[3],.49054694)
  assert.deepEqual(beam.rgb,[230,200,79])
  close(floor.width,4.00598142)
  close(floor.alpha*flash.tint[3],.81004902)
  assert.deepEqual(floor.rgb,[237,181,57])
  assert.equal(particleFrame(pillar,-.01),undefined)
  assert.equal(particleFrame(flash,1.6),undefined)
})

test('the spiral clip starts at birth while spin, rise and growth use each burst age',()=>{
  const [tower,base]=layers
  assert.deepEqual([clip.rate,clip.frames.length],[30,53])
  assert.deepEqual(sample(clip,0),[-.85,-.85])
  assert.deepEqual(sample(clip,10/30),[-.58442,-.11412])
  assert.deepEqual(glow.repeat,[200,.5])
  assert.equal(glow.scroll,25)
  close(particleAngle(tower,tower.life,tower.lift),.79296743)
  close(particleAngle(tower,tower.life),-.71771325)
  close(particleAngle(base,base.life),-.4784755)
  close(particleFrame(base,.2).depth,1.86492215)
  for(const l of layers){
    assert.equal(particleFrame(l,l.life*.96).alpha,1)
    assert.ok(particleFrame(l,l.life*.99).alpha<.3)
    assert.equal(particleFrame(l,l.life),undefined)
  }
})

test('ten spawn slots use stable per-life variation inside the two APK cone shapes',()=>{
  assert.deepEqual(layers.map(l=>l.count),[3,5])
  for(const layer of layers){
    const rolls=new Set()
    for(let slot=0;slot<10;slot++){
      for(const at of [0,13.457]){
        const group=spawnBurst(layer,slot,at)
        assert.deepEqual(group,spawnBurst(layer,slot,at))
        assert.equal(group.length,layer.count)
        for(const b of group){
          rolls.add(b.angle)
          const distance=Math.hypot(b.x,b.y)
          assert.ok(b.angle>=0&&b.angle<=Math.PI*2)
          if(layer.lift){
            close(distance,.15)
            assert.equal(b.z,0)
            assert.equal(b.width,b.height)
            assert.equal(b.width,b.depth)
            assert.ok(b.width>=2&&b.width<=2.5)
          }else{
            assert.ok(b.z>=0&&b.z<=.5)
            assert.ok(distance<=.150001+Math.tan(25*Math.PI/180)*b.z)
            assert.ok(b.width>=3&&b.width<=10&&b.height>=3&&b.height<=10)
            assert.ok(b.depth>=.3&&b.depth<=.5)
          }
        }
      }
    }
    assert.equal(rolls.size,layer.count*20)
  }
})

test('Revival drops three lights before the delayed ground wave finishes',()=>{
  const {floor,wave,fall}=revival
  assert.deepEqual([fall.count,fall.interval,fall.life],[3,.1,.35])
  close(fall.height,10.086)
  close(fall.gravity,-9.81*15)
  assert.equal(floor.texture,wave.texture)
  assert.equal(floor.life,wave.delay+wave.life)
  close(floor.height,.186)
  assert.equal(wave.delay,.3)
  close(particleFrame(wave,0,true).width,0)
  assert.ok(particleFrame(wave,.2).width>6)
  assert.equal(particleFrame(wave,1),undefined)
})
