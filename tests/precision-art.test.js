import {test} from 'node:test'
import assert from 'node:assert/strict'
import {precisionStyle as art} from '../web/assets/precision-style.js'
import {wheelControls} from '../web/assets/wheel-controls.js'
import {castAreas,groundAim} from '../web/ground-aim.js'
import {precisionPose} from '../web/precision-art.js'
import {lockRange,skillIndicator} from '../web/targeting.js'

const arena=()=>({winner:null,player:{hero:{id:169},hp:100,x:50,y:50},
  settings:{preciseAttack:'off',skillIndicator:'precise'},input:{}})

test('the projected strip and directional cursor agree with the targeting geometry',()=>{
  const {indicator}=wheelControls
  assert.equal(art.strip.halfWidth,indicator.halfWidth)
  assert.equal(art.cursor.radius,indicator.cursor)
  const crops=[]
  for(const [name,{crop,mask,radius}] of Object.entries(art)){
    const [x,y,w,h]=crop
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1344&&y+h<=624,name)
    if(mask!=null)assert.ok(mask>0&&mask<radius,name)
    for(const [a,b,c,d] of crops)assert.ok(x>=a+c||x+w<=a||y>=b+d||y+h<=b,name)
    crops.push(crop)
  }
})

test('attacks track the rendered target while a targeted skill keeps the gesture position',()=>{
  const g=arena(),i=g.input,enemy={x:57,y:51}
  const display=u=>u===enemy?{x:56.75,y:50.5}:{x:49.75,y:50}
  i.precision={x:6,y:0,target:enemy}
  const attack=precisionPose(g,display)
  assert.deepEqual(attack.cursor,display(enemy))
  assert.equal(attack.range,lockRange)
  assert.equal(attack.marker,'normalCursor')
  assert.equal(attack.length,Math.hypot(7,.5))
  i.precision.target=null
  assert.equal(precisionPose(g,display).marker,'redCursor')
  i.precision=null
  i.preview={x:1,y:0,distance:6}
  i.skillIndicator=skillIndicator('precise',i.preview,8)
  i.castTarget=enemy
  const skill=precisionPose(g,display)
  assert.deepEqual(skill.cursor,{x:55.75,y:50})
  assert.equal(skill.target,enemy)
  assert.equal(skill.marker,'cursor')
  assert.equal(skill.length,lockRange)
  i.castTarget=null
  assert.equal(precisionPose(g,display).marker,'redCursor')
})

test('death, cancellation, dead zone and match end clear both the fan and its tracking line',()=>{
  for(const stop of [g=>g.player.hp=0,g=>g.input.cancel=true,g=>g.input.precision.pending=true,g=>g.winner=0]){
    const g=arena()
    g.input.precision={x:0,y:3,fan:true}
    assert.equal(precisionPose(g).fan,true)
    assert.equal(castAreas(g)[0].name,'sector90')
    stop(g)
    assert.equal(precisionPose(g),undefined)
    assert.equal(castAreas(g),undefined)
  }
})

test('a failed optional sheet can retry once across simultaneous changes and cannot revive a disposed field',async t=>{
  t.mock.method(console,'warn',()=>{})
  const g=arena()
  const image={width:1344,height:624}
  let attempts=0,disposed=false,released=0,finish
  const tex=async name=>{
    if(name!=='aim-precision.webp')return {image}
    attempts++
    if(attempts===1)throw Error('interrupted download')
    await new Promise(resolve=>{finish=resolve})
    return {image,dispose(){released++}}
  }
  const previous=globalThis.Image
  globalThis.Image=class {}
  t.after(()=>{if(previous)globalThis.Image=previous
    else delete globalThis.Image})
  const view=await groundAim(null,tex,[],g,()=>disposed)
  assert.equal(attempts,0)
  g.settings.preciseAttack='precise'
  await view.prepareIndicators()
  assert.equal(attempts,1)
  const both=Promise.all([view.prepareIndicators(),view.prepareIndicators()])
  assert.equal(attempts,2)
  disposed=true
  finish()
  await both
  assert.equal(released,1)
  assert.equal(attempts,2)
})
