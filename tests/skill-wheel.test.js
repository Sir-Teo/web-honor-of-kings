import test from 'node:test'
import assert from 'node:assert/strict'
import {wheelRadius,wheelPercent} from '../web/skill-wheel.js'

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
