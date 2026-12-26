import test from 'node:test'
import assert from 'node:assert/strict'
import {utilityHud} from '../web/combat-hud.js'
import {smitePreview} from '../web/common.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {smiteWindow} from '../web/hunt-forecast.js'

function button(){
  const flags=new Set()
  return {firstChild:{},dataset:{},style:{setProperty(){},removeProperty(){}},setAttribute(){},
    classList:{toggle:(name,on)=>on?flags.add(name):flags.delete(name)},flags}
}

test('holding Smite shows damage only while the field has a visible target',()=>{
  const g=new Match(heroes.find(h=>h.id===167)),p=g.player,b=g.bosses[0]
  g.time=260
  Object.assign(p,b.spawn,{x:b.spawn.x+4,common:'smite',primalUntil:300})
  const commonButton=button()
  const update=utilityHud(g,{commonButton,moon:button(),roam:button(),recovery:button(),recall:button()},
    ()=>{},{start(){},stop(){}},()=>{})
  function draw(held=true){
    const hit=!held?undefined:g.input.cancel||g.input.castError?null:smitePreview(g,p)
    if(hit)hit.window=smiteWindow(g,hit)
    update(false,{},hit,0)
    return [String(commonButton.firstChild.textContent),commonButton.dataset.damage,
      commonButton.dataset.smiteHint,commonButton.flags.has('empowered')]
  }
  const missing=['—',undefined,'No target marked',false]
  const lethal=['600','600 damage · Lethal','Smite now',true]
  assert.deepEqual(draw(false),['1500','1500 damage',undefined,false])
  assert.deepEqual(draw(),missing)
  Object.assign(b,b.spawn,{hp:600,invulnerable:0})
  assert.deepEqual(draw(),lethal)
  for(const [key,value] of [['returning',true],['invulnerable',300],['x',p.x-8],['hp',0]]){
    const previous=b[key]
    b[key]=value
    assert.deepEqual(draw(),missing,key)
    b[key]=previous
    assert.deepEqual(draw(),lethal)
  }
  // A cancelled drag or invalid portrait must not fall back to the boss.
  g.input.cancel=true
  assert.deepEqual(draw(),['—',undefined,undefined,false])
  g.input.cancel=false
  g.input.castError='Out of range'
  assert.deepEqual(draw(),['—',undefined,'Out of range',false])
  g.input.castError=null
  assert.deepEqual(draw(),lethal)
  g.concealed=()=>true
  assert.deepEqual(draw(),missing)
  p.stun=265
  assert.deepEqual(draw(),['—',undefined,undefined,false])
  p.commonReady=270
  assert.deepEqual(draw(),['10',undefined,undefined,false])
})
