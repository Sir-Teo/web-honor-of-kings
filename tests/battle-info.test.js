import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {restoreSettings} from '../web/settings.js'
import {skillForm} from '../web/skill-form.js'
import {starburn} from '../web/ying-timing.js'
import {infoControls,infoPanel,recallPanel} from '../web/assets/battle-info.js'
import {cooldownText,frameCounter,skillLabel} from '../web/hud-text.js'
import {topSlot} from '../web/target-info.js'

test('the Recall caption and progress layers retain the battle form geometry',()=>{
  assert.deepEqual(recallPanel,{
    height:640,center:322.75,frame:[-8,-175,338,16],fill:[-9.5,-175,340,16],
    label:[-8,-153,50,20],size:20,color:'#cbcfcd'
  })
})

test('battle info options restore independently and retain numeric monster health on older profiles',()=>{
  const defaults=restoreSettings()
  for(const key of ['targetInfo','skillDecimals','skillLabels','avatarGold','showFps']){
    assert.equal(defaults[key],infoControls[key].preset)
    assert.equal(restoreSettings({[key]:true})[key],true)
    assert.equal(restoreSettings({[key]:'true'})[key],false)
  }
  assert.equal(defaults.monsterHealth,'display')
  assert.equal(restoreSettings({monsterHealth:0}).monsterHealth,'display')
  assert.equal(restoreSettings({monsterHealth:'hide'}).monsterHealth,'hide')
  for(const [value,result] of [[-1,30],[71,70],[54.55,55],[NaN,70],['30',70]])
    assert.equal(restoreSettings({visionStrength:value}).visionStrength,result)
  assert.deepEqual(infoPanel.stats.map(x=>x.key),['attack','armor','magic','resist'])
})

test('the score and gear use the same APK gestures for every hero',()=>{
  const {scoreGesture}=infoControls
  assert.equal(scoreGesture.title,'Scoreboard/Settings')
  assert.deepEqual(scoreGesture.labels,{single:'Single Tap',double:'Double-tap',hold:'Tap and Hold'})
  assert.equal(scoreGesture.holdMs,200)
  assert.equal(scoreGesture.doubleMs,500)
  for(const key of Object.keys(scoreGesture.labels))assert.equal(restoreSettings({scoreGesture:key}).scoreGesture,key)
  for(const value of [undefined,null,{},false,1,'Double-tap','touch','constructor']){
    assert.equal(restoreSettings({scoreGesture:value}).scoreGesture,'single')
  }
})

test('cooldown tenths count down to the first usable tick',()=>{
  assert.equal(cooldownText(10,4.99,true),6)
  assert.equal(cooldownText(10,5,true),'5.0')
  assert.equal(cooldownText(10,5.7,true),'4.3')
  assert.equal(cooldownText(10,5.7,false),5)
  assert.equal(cooldownText(10,9.999,true),'0.1')
  assert.equal(cooldownText(10,10,true),0)
  assert.equal(cooldownText(10,10.01,true),0)
  assert.equal(cooldownText(undefined,0,true),0)
})

test('the FPS counter samples render time, leaves unchanged text intact and discards paused time',()=>{
  let value,writes=0
  const frame=frameCounter({get textContent(){return value},set textContent(text){value=text;writes++}})
  frame(0)
  assert.equal(value,'FPS –')
  for(let i=1;i<=120;i++)frame(i*1000/60)
  assert.equal(value,'FPS 60')
  assert.equal(writes,2)
  frame()
  frame(24000)
  assert.equal(value,'FPS –')
  for(let i=1;i<=36;i++)frame(24000+i*1000/30)
  assert.equal(value,'FPS 30')
})

test('each playable hero has compact skill descriptions, including shadow and timed recasts',()=>{
  for(const hero of heroes)for(let i=0;i<3;i++)
    assert.match(skillLabel({hero},i),/^.{1,10}$/)
  assert.equal(skillLabel({hero:{id:153}},'shadow'),'Stealth')
  const ying={hero:{id:538},star:{start:2,until:8}}
  assert.equal(skillLabel(ying,2,skillForm(ying,2,2+starburn.windup)),'Spin')
  assert.equal(skillLabel(ying,2,skillForm(ying,2,2+starburn.back)),'Sweep')
  assert.equal(skillLabel(ying,2,skillForm(ying,2,8)),'Launch')
})

test('the target panel respects safe insets, uses the nearest free slot and avoids the center of play',()=>{
  const safe={left:10,top:10,right:330,bottom:578}
  const ally={left:110,right:310,top:10,bottom:90}
  const map={left:10,right:105,top:10,bottom:105}
  const purchase={left:13,right:100,top:113,bottom:170}
  const box=topSlot(safe,[map,ally,purchase],149,34,16)
  assert.deepEqual(box,{left:108,top:93,right:257,bottom:127,width:149,height:34})
  assert.equal(topSlot(safe,[map,ally,box],56,18,330).left,271)
  assert.equal(topSlot(safe,[safe],56,18,150),undefined)
  assert.equal(topSlot(safe,[],320,18,10),undefined)
})
