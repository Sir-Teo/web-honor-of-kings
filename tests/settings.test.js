import test from 'node:test'
import assert from 'node:assert/strict'
import {restoreSettings} from '../web/settings.js'
import {setCastOverride} from '../web/match-keys.js'

test('a tab that missed the saved profile cannot wipe existing loadouts on its next save',async()=>{
  let readable=false,store=JSON.stringify({difficulty:'Hard',favorites:[142],builds:{166:[1001]}})
  globalThis.localStorage={
    getItem(){if(!readable)throw Error('denied');return store},
    setItem(_,value){store=value}
  }
  try{
    const {settings,save}=await import('../web/settings.js?blocked')
    settings.sound=false
    assert.equal(save(),false)
    assert.deepEqual(JSON.parse(store).favorites,[142])
    readable=true
    settings.battleGuide=true
    assert.ok(save())
    const saved=JSON.parse(store)
    assert.equal(saved.sound,false)
    assert.equal(saved.battleGuide,true)
    assert.equal(saved.difficulty,'Hard')
    assert.deepEqual(saved.builds,{166:[1001]})
    assert.deepEqual(saved.favorites,[142])
  }finally{delete globalThis.localStorage}
})

test('separate tabs retain independent hero edits, deletions and changes retried after a failed save',async()=>{
  let writable=true,store=JSON.stringify({builds:{166:[1001]}})
  globalThis.localStorage={
    getItem:()=>store,
    setItem(_,value){if(!writable)throw Error('quota');store=value}
  }
  try{
    const a=await import('../web/settings.js?first'),b=await import('../web/settings.js?second')
    a.settings.builds[142]=[1002]
    a.settings.quickCast=true
    assert.ok(a.save())
    delete b.settings.builds[166]
    b.settings.clickCast=true
    writable=false
    assert.equal(b.save(),false)
    writable=true
    assert.ok(b.save())
    a.settings.difficulty='Hard'
    assert.ok(a.save())
    b.settings.voiceVolume=25
    assert.ok(b.save())
    const {settings}=await import('../web/settings.js?merged')
    assert.deepEqual(settings.builds,{142:[1002]})
    assert.equal(settings.difficulty,'Hard')
    assert.equal(settings.voiceVolume,25)
    assert.equal(settings.quickCast,false)
    assert.equal(settings.clickCast,true)
  }finally{delete globalThis.localStorage}
})

test('favorite toggles preserve other tabs’ additions and removals through a failed write',async()=>{
  let writable=true,store=JSON.stringify({favorites:[166,142,153]})
  globalThis.localStorage={
    getItem:()=>store,
    setItem(_,value){if(!writable)throw Error('full');store=value}
  }
  try{
    const a=await import('../web/settings.js?favorites-a'),b=await import('../web/settings.js?favorites-b')
    a.settings.favorites.splice(1,1)
    assert.ok(a.save())
    b.settings.favorites.shift()
    writable=false
    assert.equal(b.save(),false)
    writable=true
    a.settings.favorites.push(109)
    assert.ok(a.save())
    b.settings.favorites.push(167)
    assert.ok(b.save())
    assert.deepEqual(JSON.parse(store).favorites,[153,109,167])
    // The older tab can favorite the same hero without moving it or restoring 166.
    a.settings.favorites.push(167)
    assert.ok(a.save())
    const reloaded=await import('../web/settings.js?favorites-reloaded')
    assert.deepEqual(reloaded.settings.favorites,[153,109,167])
  }finally{delete globalThis.localStorage}
})

test('favoriting a hero after a blocked profile read preserves stored order and avoids duplicates',async()=>{
  let readable=false,store=JSON.stringify({favorites:[153,166,142]})
  globalThis.localStorage={
    getItem(){if(!readable)throw Error('denied');return store},
    setItem(_,value){store=value}
  }
  try{
    const {settings,save}=await import('../web/settings.js?favorites-blocked')
    settings.favorites.push(166)
    assert.equal(save(),false)
    readable=true
    settings.favorites.push(109)
    assert.ok(save())
    assert.deepEqual(JSON.parse(store).favorites,[153,166,142,109])
  }finally{delete globalThis.localStorage}
})

test('an edit stays on its own loadout when another tab switches the active slot',async()=>{
  const {applyLoadout,loadoutPages,activeLoadout}=await import('../web/loadouts.js')
  const hero={id:166,lane:'Clash Lane'}
  const slots=[null,{spells:{166:'flash'}},{spells:{166:'smite'}}]
  let store=JSON.stringify({spells:{166:'heal'},loadouts:{166:{active:0,slots}}})
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    const a=await import('../web/settings.js?switch-tab'),b=await import('../web/settings.js?edit-tab')
    assert.ok(applyLoadout(hero,a.settings,loadoutPages(hero,a.settings),1))
    assert.ok(a.save())
    b.settings.spells[166]='sprint'
    assert.ok(b.save())
    const read=()=>JSON.parse(store)
    const spells=()=>loadoutPages(hero,read()).map(page=>page.spells[166])
    assert.equal(activeLoadout(hero,read()),1)
    assert.deepEqual(spells(),['sprint','flash','smite'])
    assert.equal(activeLoadout(hero,b.settings),0)
    delete b.settings.spells[166]
    assert.ok(b.save())
    assert.deepEqual(spells(),[undefined,'flash','smite'])
    // Switch back from the first tab's older copy without resurrecting Heal.
    applyLoadout(hero,a.settings,loadoutPages(hero,a.settings),0)
    assert.ok(a.save())
    assert.equal(activeLoadout(hero,read()),0)
    assert.deepEqual(spells(),[undefined,'flash','smite'])
  }finally{delete globalThis.localStorage}
})

test('independent edits to the same hero’s inactive slots survive a quota retry',async()=>{
  const slots=[null,{builds:{166:[1111]}},{spells:{166:'heal'}}]
  let store=JSON.stringify({loadouts:{166:{active:0,slots}}}),writable=false
  globalThis.localStorage={
    getItem:()=>store,
    setItem(_,value){if(!writable)throw Error('full');store=value}
  }
  try{
    const a=await import('../web/settings.js?slot-a'),b=await import('../web/settings.js?slot-b')
    a.settings.loadouts[166].slots[1].builds[166]=[1131]
    assert.equal(a.save(),false)
    writable=true
    b.settings.loadouts[166].slots[1].spells={166:'smite'}
    b.settings.loadouts[166].slots[2].spells[166]='flash'
    assert.ok(b.save())
    assert.ok(a.save())
    const saved=JSON.parse(store).loadouts[166].slots
    assert.equal(saved[0],null)
    assert.deepEqual(saved[1].builds[166],[1131])
    assert.equal(saved[1].spells[166],'smite')
    assert.equal(saved[2].spells[166],'flash')
  }finally{delete globalThis.localStorage}
})

test('tabs save separate touch layouts in the same orientation without undoing a reset',async()=>{
  const position=x=>({attack:{x,y:.75,size:100,opacity:90}})
  let writable=true,store=JSON.stringify({touchLayouts:{portrait:{all:position(.5),142:position(.6)}}})
  globalThis.localStorage={
    getItem:()=>store,
    setItem(_,value){if(!writable)throw Error('quota');store=value}
  }
  try{
    const a=await import('../web/settings.js?touch-first'),b=await import('../web/settings.js?touch-second')
    // The editor always returns both orientations, even on a first edit.
    a.settings.touchLayouts.landscape={166:position(.8)}
    delete a.settings.touchLayouts.portrait[142]
    assert.ok(a.save())
    b.settings.touchLayouts.landscape={}
    b.settings.touchLayouts.portrait[153]=position(.7)
    writable=false
    assert.equal(b.save(),false)
    a.settings.touchLayouts.portrait.all=position(.4)
    writable=true
    assert.ok(a.save())
    assert.ok(b.save())
    const reloaded=await import('../web/settings.js?touch-reloaded')
    assert.deepEqual(reloaded.settings.touchLayouts,{
      portrait:{all:position(.4),153:position(.7)},landscape:{166:position(.8)}
    })
    assert.deepEqual(b.settings.touchLayouts.portrait[142],position(.6))
  }finally{delete globalThis.localStorage}
})

test('two tabs can set and reset separate skill and wheel overrides for the same hero',async()=>{
  let store=null
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    const a=await import('../web/settings.js?cast-a'),b=await import('../web/settings.js?cast-b')
    setCastOverride(a.settings,166,0,'press')
    a.settings.aimByHero[166]={origin:'finger'}
    assert.ok(a.save())
    setCastOverride(b.settings,166,1,'click')
    b.settings.aimByHero[166]={mode:'custom',radius:175}
    assert.ok(b.save())
    const read=()=>JSON.parse(store)
    assert.deepEqual(read().castByHero,{166:{0:'press',1:'click'}})
    assert.deepEqual(read().aimByHero,{166:{origin:'finger',mode:'custom',radius:175}})
    // In this tab these were the last overrides. Keep the other tab's edits.
    setCastOverride(a.settings,166,0,'inherit')
    delete a.settings.aimByHero[166]
    assert.ok(a.save())
    assert.deepEqual(read().castByHero,{166:{1:'click'}})
    assert.deepEqual(read().aimByHero,{166:{mode:'custom',radius:175}})
    setCastOverride(b.settings,166,1,'inherit')
    delete b.settings.aimByHero[166]
    assert.ok(b.save())
    assert.deepEqual(read().castByHero,{})
    assert.deepEqual(read().aimByHero,{})
  }finally{delete globalThis.localStorage}
})

test('a custom wheel resize keeps its mode when another tab changes the preset and origin',async()=>{
  let store=JSON.stringify({aimByHero:{166:{mode:'custom',radius:100}}})
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    const a=await import('../web/settings.js?wheel-a'),b=await import('../web/settings.js?wheel-b')
    a.settings.aimByHero[166]={origin:'finger',mode:'quick',radius:100}
    assert.ok(a.save())
    b.settings.aimByHero[166].radius=140
    assert.ok(b.save())
    assert.deepEqual(JSON.parse(store).aimByHero,{166:{origin:'finger',mode:'custom',radius:140}})
  }finally{delete globalThis.localStorage}
})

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
