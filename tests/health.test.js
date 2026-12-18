import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {status,placeBars} from '../web/health.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

test('same-position enemies clear the player bar and its control badge',()=>{
  const player={team:0,indomitable:3},enemy={team:1}
  for(const width of [48,90,105]){
    const [a,b]=placeBars([enemy,player].map(u=>({u,x:175,y:142,width})),player,1)
    assert.equal(b.u,player)
    assert.equal(b.y,142)
    assert.ok(a.y+43*Math.max(.32,width/186)<b.y-29)
  }
})
test('unrelated units keep their own bar positions',()=>{
  const player={team:0}
  const bars=placeBars([{u:player,x:60,y:142,width:90},{u:{team:1},x:300,y:142,width:90}],player,1)
  assert.ok(bars.every(b=>b.y===142))
})

test('knock-ups and petrification have distinct APK badges, separate from the eight-second cooldown',()=>{
  const badges=JSON.parse(readFileSync('web/assets/status.json'))
  const g=new Match(heroes.find(h=>h.id===117)),u=g.player,e=g.heroes[5]
  g.sample=options=>options[0]
  g.hurt(u,e,1)
  assert.deepEqual(status(e,0),['petrify','Petrified'])
  assert.ok(badges[status(e,0)[0]])
  assert.equal(status(e,.75),undefined)
  e.launchedUntil=.5
  assert.deepEqual(status(e,0),['knock_up','Airborne'])
  assert.ok(badges[status(e,0)[0]])
  e.common='cleanse'
  assert.equal(g.useCommon(e),true)
  assert.equal(e.launchedUntil,0)
  assert.equal(e.petrifiedUntil,0)
  assert.equal(e.stun,0)
  assert.equal(e.stoneUntil,8)
  assert.equal(status(e,0)[0],'controlled_immunity')
  g.time=2
  g.hurt(u,e,1)
  assert.equal(status(e,g.time),undefined)
})

test('Dian Wei breaks airborne control with a skill and still gets Rage',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player
  u.stun=u.launchedUntil=1
  assert.equal(g.cast(u,0),true)
  assert.equal(u.rage,2)
  assert.equal(status(u,0),undefined)
  assert.equal(u.launchedUntil,0)
})
