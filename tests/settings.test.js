import test from 'node:test'
import assert from 'node:assert/strict'
import {restoreSettings} from '../web/settings.js'

test('incomplete profiles keep valid customizations and drop stale selector values',()=>{
  const settings=restoreSettings({
    quality:'fast',cameraMovement:'default',stickMode:'fixed-old',heroNames:'names',keyboard:'azerty',
    favorites:[142,538,null,142,'152'],orders:[],aimByHero:null,castByHero:12,builds:{166:[1,2,3]},
    interfaceVolume:195,effectsVolume:-12,voiceVolume:0,unknown:'stale'
  })
  assert.equal(settings.quality,'standard')
  assert.equal(settings.stickMode,'fixed')
  assert.equal(settings.cameraMovement,'swipe')
  assert.equal(settings.heroNames,'off')
  assert.equal(settings.keyboard,'azerty')
  assert.equal(settings.wheelOrigin,'finger')
  assert.deepEqual(settings.favorites,[142,538])
  assert.deepEqual(settings.orders,{})
  assert.deepEqual(settings.aimByHero,{})
  assert.deepEqual(settings.castByHero,{})
  assert.deepEqual(settings.builds,{166:[1,2,3]})
  assert.deepEqual([settings.interfaceVolume,settings.effectsVolume,settings.voiceVolume],[100,0,0])
  assert.equal('unknown' in settings,false)
})

test('only boolean skill preferences indexed by hero survive reload',()=>{
  assert.equal(restoreSettings().auto,true)
  const autoByHero={166:false,538:true,152:'off',1.5:false,unknown:true,42:null}
  const settings=restoreSettings({autoByHero,auto:false})
  assert.equal(settings.auto,false)
  assert.deepEqual(settings.autoByHero,{166:false,538:true})
  assert.deepEqual(restoreSettings(settings),settings)
  assert.deepEqual(restoreSettings({autoByHero:[true]}).autoByHero,{})
})

test('conflicting camera and skill modes are resolved once on load',()=>{
  const saved={cameraMovement:'wheel',cameraShift:true,dynamicSensitivity:true,quickCast:true,clickCast:true}
  const restored=restoreSettings(saved)
  assert.equal(restored.cameraMovement,'wheel')
  assert.equal(restored.cameraShift,false)
  assert.equal(restored.dynamicSensitivity,false)
  assert.equal(restored.quickCast,true)
  assert.equal(restored.clickCast,false)
  assert.deepEqual(restoreSettings(restored),restored)
  const a=restoreSettings(null),b=restoreSettings([])
  assert.equal(b.wheelOrigin,'fixed')
  a.touchLayouts.landscape={}
  assert.deepEqual(b.touchLayouts,{})
})

test('camera slider migration preserves every old speed, including Off, without changing saved input',()=>{
  for(const [panSpeed,value] of [['off',.5],['slow',0],['normal',.5],['fast',1],[-1,0],[.816,.82],[2,1],[NaN,.5]]){
    const source=Object.freeze({panSpeed,cameraMovement:'swipe'})
    const restored=restoreSettings(source)
    assert.equal(restored.cameraMovement,panSpeed==='off'?'off':'swipe')
    assert.equal(restored.panSpeed,value)
    assert.deepEqual(restoreSettings(restored),restored)
  }
})

test('restored profiles own their saved layout and loadout data',()=>{
  const saved={touchLayouts:{portrait:{all:{skill1:{opacity:60}}}},loadouts:{166:{slots:[{builds:{166:[1111]}}]}}}
  const a=restoreSettings(saved),b=restoreSettings(saved)
  a.touchLayouts.portrait.all.skill1.opacity=80
  a.loadouts[166].slots[0].builds[166].push(1311)
  for(const profile of [saved,b]){
    assert.equal(profile.touchLayouts.portrait.all.skill1.opacity,60)
    assert.deepEqual(profile.loadouts[166].slots[0].builds[166],[1111])
  }
})

test('joystick dead zone is opt-in, bounded and restored in whole percentages',()=>{
  for(const [value,want] of [[undefined,0],['25',0],[Infinity,0],[-3,0],[18.7,19],[90,40]]){
    assert.equal(restoreSettings({stickDeadZone:value}).stickDeadZone,want)
  }
})
