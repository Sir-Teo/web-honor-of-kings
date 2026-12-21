import {wheelControls} from '../web/assets/wheel-controls.js'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {unaimedSkill} from '../web/aim.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {wheelRadius,wheelPercent,wheelOrigin,wheelStart,movedFromPress,cancelGuard,cancelDelay} from '../web/skill-wheel.js'

test('cancel protection measures uninterrupted time inside the zone',()=>{
  const guard=cancelGuard(99)
  assert.equal(guard.state(0),'')
  guard.move(true,0)
  guard.move(true,75)
  assert.equal(guard.state(98.9),'waiting')
  assert.equal(guard.state(99),'active')
  guard.move(false,110)
  assert.equal(guard.state(111),'')
  guard.move(true,112)
  guard.move(false,140)
  guard.move(true,180)
  assert.equal(guard.state(211),'waiting')
  assert.equal(guard.state(279),'active')
})
test('cancel protection is instant for off, missing and corrupt settings',()=>{
  for(const value of [0,undefined,null,-1,201,Infinity,'150',0.5]){
    const guard=cancelGuard(value)
    guard.move(true,0)
    assert.equal(guard.state(0),'active')
  }
  assert.equal(cancelDelay(200),200)
})

test('hero origin and radius overrides inherit independently',()=>{
  const settings={wheelOrigin:'fixed',skillWheel:'quick',aimByHero:{
    166:{origin:'finger'},152:{mode:'precise'},112:{origin:'invalid'}
  }}
  assert.equal(wheelOrigin(settings,166),'finger')
  assert.equal(wheelPercent(settings,166),78)
  assert.equal(wheelOrigin(settings,152),'fixed')
  assert.equal(wheelOrigin(settings,112),'fixed')
  assert.equal(wheelOrigin({},166),'finger')
})
test('a press near the edge can still tap to cast from either wheel position',()=>{
  const rect={left:100,top:80,width:60,height:60}
  for(const mode of ['fixed','finger']){
    const start=wheelStart({clientX:153,clientY:114},rect,mode)
    assert.deepEqual([start.x,start.y],mode==='fixed'?[130,110]:[153,114])
    assert.equal(movedFromPress({clientX:152,clientY:115},start),false)
    assert.equal(movedFromPress({clientX:140,clientY:114},start),true)
  }
})

test('touch wheel presets retain their original reach and mouse drags stay independent',()=>{
  for(const [skillWheel,expected] of [['quick',78],['normal',110],['precise',155],['custom',135]]){
    const settings={skillWheel,skillRadius:135}
    assert.equal(wheelRadius(settings,166,50,true),expected/2)
    assert.equal(wheelRadius(settings,166,50,false),55)
  }
})
test('hero wheels override global sensitivity and inherit it again when cleared',()=>{
  const settings={skillWheel:'custom',skillRadius:122,aimByHero:{
    166:{mode:'custom',radius:65},152:{mode:'precise'},112:{mode:'custom',radius:175}
  }}
  assert.equal(wheelPercent(settings,166),65)
  assert.equal(wheelPercent(settings,152),155)
  assert.equal(wheelPercent(settings,112),175)
  assert.equal(wheelPercent(settings,105),122)
  delete settings.aimByHero[166]
  assert.equal(wheelPercent(settings,166),122)
})
test('bad local storage never produces an invalid skill radius',()=>{
  const settings={skillWheel:'quick',aimByHero:{166:{mode:'constructor'},152:null}}
  for(const id of [166,152])assert.equal(wheelPercent(settings,id),78)
  for(const radius of [0,64,176,NaN,'80',null]){
    settings.aimByHero[166]={mode:'custom',radius}
    assert.equal(wheelPercent(settings,166),110)
  }
  assert.equal(wheelPercent({},166),110)
})

test('touch press skips aimed, targeted and charged skills on every hero',()=>{
  assert.deepEqual(wheelControls.touchCast,['release','press'])
  const slots={105:[1],106:[2],109:[2],110:[1],114:[0,2],117:[2],118:[1],129:[0,1],
    153:[0],166:[1],167:[0,2],169:[0],174:[1],184:[0,2],193:[2],537:[2]}
  for(const hero of heroes){
    assert.deepEqual([0,1,2].filter(i=>unaimedSkill(hero,i)),slots[hero.id]||[],hero.name)
    for(const key of Object.keys(commonSkills)){
      assert.equal(unaimedSkill(hero,3,key),!['smite','flash','teleport'].includes(key),hero.name+' '+key)
    }
  }
})
