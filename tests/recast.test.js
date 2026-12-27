import test from 'node:test'
import assert from 'node:assert/strict'
import {recastFraction} from '../web/recast.js'
import {Match} from '../web/game.js'

function check(u,t,expected){
  assert.ok(Math.abs(recastFraction(u,t)-expected)<1e-8)
  assert.equal(Match.prototype.canRecast.call({time:t},u,2),expected>0)
}

test('Starburn opens the Sweep countdown on the first tick of the return',()=>{
  const u={hero:{id:538},star:{start:10,returnAt:11.3,until:14}}
  check(u,10.499,0)
  check(u,10.5,1)
  check(u,10.8,.5)
  check(u,11.1,1)
  check(u,11.3,2.7/2.9)
  check(u,12.55,.5)
  check(u,14,0)
  u.star=null
  check(u,12,0)
})

test('Burst and Stop count down only while the second cast is available',()=>{
  const u={hero:{id:110},volley:{start:10,end:15.35}}
  check(u,10.99,0)
  check(u,11,1)
  check(u,13.15,.5)
  check(u,15.3,0)
  check(u,15.35,0)
  u.volley.left=0
  check(u,15.2,0)
  u.volley=null
  check(u,12,0)
  const mage={hero:{id:142},beam:13.3}
  check(mage,10.49,0)
  check(mage,10.5,1)
  check(mage,11.9,.5)
  check(mage,13.3,0)
  mage.beam=0
  check(mage,11,0)
})
