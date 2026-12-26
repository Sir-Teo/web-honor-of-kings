import test from 'node:test'
import assert from 'node:assert/strict'
import {livingHealth,warningAlpha} from '../web/health-warning.js'
import {healthMotion as clip} from '../web/assets/low-health.js'

function near(a,b){
  assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`)
}

test('remote health counts the latest HP loss and preserves the raw low-health threshold',()=>{
  const g={player:{hp:199.9,max:1000},time:4,incoming:[{at:3,amount:400},{at:4,amount:1.2}]}
  const hit=livingHealth(g)
  assert.equal(hit.loss,2)
  assert.equal(hit.kind,'hit')
  assert.equal(hit.percent,20)
  g.time+=2
  assert.equal(livingHealth(g).kind,'low')
  assert.equal(livingHealth(g).loss,0)
  g.player.hp=200
  assert.equal(livingHealth(g).kind,'alive')
  g.player.hp=.1
  assert.equal(livingHealth(g).percent,1)
})

test('Flashing_RedHud starts its first loop four frames into the 60 Hz entrance',()=>{
  assert.equal(clip.rate,60)
  assert.deepEqual([clip.enter,clip.low,clip.critical,clip.exit].map(a=>a.length),[11,51,31,29])
  const opacity=warningAlpha(),hero={hp:199,max:1000}
  const frame=i=>opacity(hero,8+i/60)
  near(frame(0),0)
  near(frame(4),clip.enter[4])
  near(frame(7),(clip.enter[7]+clip.low[3])/2)
  near(frame(10),clip.low[6])
  near(frame(10.5),(clip.low[6]+clip.low[7])/2)
  near(frame(24),.3)
  near(frame(24),.3)
  near(frame(54),.5)
  near(frame(74),.3)
  hero.hp=99
  near(frame(74),.3)
  near(frame(77),(.3+clip.critical[3])/2)
  near(frame(83),.7)
  near(frame(113),.7)
  hero.hp=100
  near(frame(113),.7)
  near(frame(133),.3)
})

test('recovery fades from current strength and a fresh hit reverses the fade smoothly',()=>{
  const opacity=warningAlpha(),hero={hp:9,max:100}
  opacity(hero,0)
  near(opacity(hero,13/60),.7)
  hero.hp=20
  near(opacity(hero,13/60),.7)
  const half=opacity(hero,27/60)
  near(half,.35)
  hero.hp=19.99
  near(opacity(hero,27/60),half)
  near(opacity(hero,47/60),.3)
  hero.hp=20
  near(opacity(hero,47/60),.3)
  near(opacity(hero,75/60),0)
  near(opacity(hero,5),0)
})

test('raw HP, reduced motion, disabled warnings and a new life',()=>{
  const opacity=warningAlpha(),hero={hp:20,max:100,shield:100}
  assert.equal(opacity(hero,0,true),0)
  hero.hp=10
  assert.equal(opacity(hero,1,true),.4)
  hero.hp=9.99
  assert.equal(opacity(hero,1,true),.6)
  assert.equal(opacity(hero,9,true),.6)
  near(opacity(hero,9),.6)
  assert.equal(opacity(hero,9,false,false),0)
  assert.equal(opacity(hero,10),0)
  near(opacity(hero,10+13/60),.7)
  hero.sanctuary={}
  assert.equal(opacity(hero,11),0)
  hero.sanctuary=null
  assert.equal(opacity(hero,12),0)
  near(opacity(hero,12+13/60),.7)
  hero.hp=0
  assert.equal(opacity(hero,13),0)
  hero.hp=5
  assert.equal(opacity(hero,0),0)
  near(opacity(hero,13/60),.7)
})
