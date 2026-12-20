import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levelFrame} from '../web/level-up.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const {guangshu:beam,glow_shan:flash}=JSON.parse(readFileSync(new URL('../web/assets/level-up.json',import.meta.url)))

test('the health banner settles, hides the text, then closes vertically',()=>{
  const {level}=JSON.parse(readFileSync(new URL('../web/assets/status-motion.json',import.meta.url)))
  const {frames,rate,label,ink}=level
  assert.equal(label,'Level up!')
  assert.equal(ink,'#ffffba')
  assert.equal(rate,60)
  assert.equal(frames.length,182)
  assert.deepEqual(frames[5],[.03003,-4.22924,.56059,.55475,1])
  assert.deepEqual(frames[20],[0,0,1,1,1])
  assert.equal(frames[169][4],1)
  assert.equal(frames[170][4],0)
  assert.deepEqual(frames[172],[0,-.03394,1,.55405,0])
  assert.equal(frames[180][3],0)
})

test('beam and flash use separate lifetimes and the original key times',()=>{
  assert.equal(beam.life,1.3)
  assert.equal(flash.life,1.5)
  for(const layer of [beam,flash]){
    assert.equal(levelFrame(layer,-.01),undefined)
    assert.equal(levelFrame(layer,layer.life),undefined)
    assert.equal(levelFrame(layer,undefined),undefined)
    for(const [time,width] of layer.width){
      const p=levelFrame(layer,time*layer.life)
      if(p)assert.ok(Math.abs(p.width-width)<1e-6)
    }
    for(const [time,alpha] of layer.opacity){
      const p=levelFrame(layer,time*layer.life)
      assert.ok(Math.abs((p?.alpha??0)-alpha)<1e-6)
    }
  }
  assert.ok(levelFrame(beam,.1).width>levelFrame(beam,.24).width)
  assert.ok(levelFrame(beam,.1).height>6.99)
  assert.deepEqual(levelFrame(flash,0).rgb,[255,200,131])
  assert.ok(levelFrame(flash,1.4).alpha>0)
})

test('a hero can level while dead without bringing old effects to the fountain',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.hurt(g.heroes[5],p,1e6)
  p.xp=140
  g.time=p.deadUntil-.1
  g.tick(.05)
  assert.equal(p.level,2)
  assert.equal(p.levelAt,undefined)
  g.tick(.05)
  assert.equal(p.hp,p.max)
  assert.equal(p.levelAt,undefined)
})
