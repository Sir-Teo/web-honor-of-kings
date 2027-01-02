import {loadoutFields,mergeLoadout} from './loadout-slots.js'
import {maxStickZone} from './stick-zone.js'
import {infoControls} from './assets/battle-info.js'
import {attackControls} from './assets/attack-controls.js'
import {wheelControls} from './assets/wheel-controls.js'
import {joystickModes,cameraSensitivity} from './assets/joystick.js'
import {cancelDelay,radiusPercent,validMode,validOrigin} from './skill-wheel.js'
import {levels} from './difficulty.js'
import {layoutFor} from './shop-modes.js'

const key='hok.preferences'
const choices={
  minimapAim:Object.keys(wheelControls.minimapAim.labels),
  scoreGesture:Object.keys(infoControls.scoreGesture.labels),
  monsterHealth:Object.keys(infoControls.monsterHealth.labels),difficulty:levels,quality:['eco','standard','high'],cameraElevation:['standard','close'],
  heroNames:['off','enemy','all'],mvpPlayback:['full','brief','off'],keyboard:['qwerty','azerty'],
  cameraMovement:['off','swipe','wheel'],stickMode:Object.keys(joystickModes),
  preciseAttack:Object.keys(attackControls.modes),precisionCast:Object.keys(attackControls.casting),
  target:Object.keys(attackControls.priority.labels),touchCast:wheelControls.touchCast,
  flashAim:wheelControls.flashDirections,dashAim:wheelControls.dashDirections,
  noTarget:wheelControls.noTarget,skillIndicator:Object.keys(wheelControls.indicator.modes)
}

// Restore known fields only. A stale choice should not leave a blank
// selector, and each profile must own its nested maps and lists.
export function restoreSettings(saved){
  const next={
    difficulty:'Standard',matchConfirm:false,autoReject:false,prepick:{},favorites:[],wanted:[],banPresets:[],autoBan:false,
    quality:'standard',cameraElevation:'standard',heroNames:'off',mvpPlayback:'full',keepAwake:false,battleGuide:false,shadows:true,
    target:attackControls.priority.preset,chase:attackControls.distances[attackControls.position],chaseWhenMove:attackControls.chaseWhenMove,
    stickMode:'fixed',stickDeadZone:0,shopTabsRight:false,shopLayout:'classic',keyboard:'qwerty',keyLayouts:{},touchLayouts:{},
    panSpeed:.5,cameraMovement:'swipe',cameraShift:false,dynamicSensitivity:cameraSensitivity.dynamic,
    skillWheel:'normal',wheelOrigin:'fixed',cancelDelay:0,dashAim:'target',noTarget:'move',flashAim:'face',collisionWarning:false,
    skillRadius:110,aimByHero:{},castByHero:{},quickCast:false,clickCast:false,edgeCancel:false,touchCast:'release',
    groupAim:false,leadAim:false,holdSkillInfo:true,followSkills:false,aimInset:true,minimapAim:'stable',autoBuy:false,showNextItem:true,autoAttack:attackControls.autoAttack,
    skillIndicator:choices.skillIndicator[wheelControls.indicator.preset],skillBuffer:attackControls.buffer.preset,
    preciseAttack:'off',precisionCast:'adaptive',precisionBuffer:attackControls.buffer.preset,
    scoreGesture:'single',showFps:infoControls.showFps.preset,targetInfo:infoControls.targetInfo.preset,
    skillLabels:infoControls.skillLabels.preset,skillDecimals:infoControls.skillDecimals.preset,
    avatarGold:infoControls.avatarGold.preset,monsterHealth:'display',visionStrength:infoControls.visionStrength.preset,
    advanced:true,slideAttack:false,lastHitHints:true,attackTiming:true,tapHealthBars:false,portraits:true,edgeAlerts:true,shotWarnings:true,healthWarning:true,damageDirections:true,visionRange:false,
    sound:true,interfaceVolume:100,effectsVolume:100,announcerVolume:100,voiceVolume:100,voices:true,numbers:true,
    auto:wheelControls.autoAdd.beginner,autoByHero:{},order:-1,orders:{},builds:{},spells:{},arcana:{},loadouts:{}
  }
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return next
  // Profiles from before fixed-origin aiming used the initial press.
  if(!Object.hasOwn(saved,'wheelOrigin'))next.wheelOrigin='finger'
  for(const [field,fallback] of Object.entries(next)){
    const value=saved[field]
    if(value==null||typeof value!==typeof fallback||Array.isArray(value)!==Array.isArray(fallback))continue
    if(choices[field]&&!choices[field].includes(value))continue
    if(typeof value==='number'&&!Number.isFinite(value))continue
    if(field.endsWith('Volume'))next[field]=Math.min(100,Math.max(0,Math.round(value)))
    else if(Array.isArray(value))next[field]=[...new Set(value.filter(Number.isInteger))]
    else if(field==='autoByHero')next[field]=Object.fromEntries(Object.entries(value)
      .filter(([id,on])=>/^[1-9]\d*$/.test(id)&&typeof on==='boolean'))
    else next[field]=typeof value==='object'?structuredClone(value):value
  }
  // Retain previous profiles' exact drag speeds. Off disables gestures
  // independently of the chosen slider position.
  if(saved.panSpeed==='off')next.cameraMovement='off'
  if(saved.panSpeed==='slow')next.panSpeed=cameraSensitivity.min
  if(saved.panSpeed==='fast')next.panSpeed=cameraSensitivity.max
  next.panSpeed=Math.round(100*Math.min(cameraSensitivity.max,Math.max(cameraSensitivity.min,next.panSpeed)))/100
  next.stickDeadZone=Math.round(Math.min(maxStickZone,Math.max(0,next.stickDeadZone)))
  if(saved.preciseAttack===true)next.preciseAttack='precise'
  const strength=infoControls.visionStrength
  next.visionStrength=Math.min(strength.max,Math.max(strength.min,Math.round(next.visionStrength)))
  const {min,max}=attackControls.buffer
  for(const key of ['precisionBuffer','skillBuffer'])next[key]=Math.round(10*Math.min(max,Math.max(min,next[key])))/10
  if(!attackControls.distances.includes(next.chase))next.chase='off'
  if(!validMode(next.skillWheel))next.skillWheel='normal'
  if(!validOrigin(next.wheelOrigin))next.wheelOrigin='fixed'
  next.cancelDelay=cancelDelay(next.cancelDelay)
  next.skillRadius=radiusPercent(next.skillRadius)
  next.shopLayout=layoutFor(next)
  if(next.quickCast)next.clickCast=false
  if(next.cameraMovement==='wheel')next.cameraShift=next.dynamicSensitivity=false
  return next
}

function profile(text){
  let data
  try{data=JSON.parse(text)}catch{}
  return restoreSettings(data)
}
let saved
try{saved=localStorage.getItem(key)}catch{}
export const settings=profile(saved)
let baseline=JSON.stringify(settings)

// Each cast slot is independent, as is each hero layout within an orientation.
// Save a whole layout together so paired button swaps stay intact.
function mergeGroup(before,edited,latest){
  const entries=new Map(Object.entries(latest??{}))
  for(const id of Object.keys(before??{}))if(!Object.hasOwn(edited,id))entries.delete(id)
  for(const [id,value] of Object.entries(edited))
    if(JSON.stringify(value)!==JSON.stringify(before?.[id]))entries.set(id,value)
  return Object.fromEntries(entries)
}

// The origin is independent, but a custom radius only applies in custom mode.
function mergeWheel(before,edited,latest){
  const resized=before?.mode!==edited?.mode||before?.radius!==edited?.radius
  const wheel={...(resized?edited:latest)}
  const origin=before?.origin===edited?.origin?latest?.origin:edited?.origin
  if(origin==null)delete wheel.origin
  else wheel.origin=origin
  return wheel
}

// A background tab may have edited the profile, or storage may have been
// unreadable at startup. Apply just this tab's changes to the latest copy.
// Keep the running match's controls stable until the next page load.
function mergeChanges(text){
  const before=JSON.parse(baseline),latest=profile(text)
  const heroes=new Set()
  for(const [field,value] of Object.entries(settings)){
    const prior=before[field]
    if(JSON.stringify(value)===JSON.stringify(prior))continue
    // Hearts toggle independently. Keep the saved order and append new
    // choices without reviving heroes unfavorited in another tab.
    if(field==='favorites'){
      const favorites=new Set(latest.favorites)
      for(const id of prior)if(!value.includes(id))favorites.delete(id)
      for(const id of value)if(!prior.includes(id))favorites.add(id)
      latest.favorites=[...favorites]
      continue
    }
    // Lane preferences, wanted heroes and ban lists are ordered choices.
    if(field!=='prepick'&&value&&typeof value==='object'&&!Array.isArray(value)){
      const changes=new Map(Object.entries(latest[field]))
      const loadout=field==='loadouts'||loadoutFields.includes(field)
      for(const id of new Set([...Object.keys(prior),...Object.keys(value)])){
        if(JSON.stringify(value[id])===JSON.stringify(prior[id]))continue
        // Merge all of this hero's pages together after comparing the maps.
        if(loadout&&/^[1-9]\d*$/.test(id)&&
          (before.loadouts[id]||settings.loadouts[id]||latest.loadouts[id]))heroes.add(id)
        else if(field==='touchLayouts'&&value[id])
          changes.set(id,mergeGroup(prior[id],value[id],changes.get(id)))
        else if(field==='castByHero'||field==='aimByHero'){
          const merge=field==='castByHero'?mergeGroup:mergeWheel
          const hero=merge(prior[id],value[id]??{},changes.get(id))
          if(Object.keys(hero).length)changes.set(id,hero)
          else changes.delete(id)
        }else if(Object.hasOwn(value,id))changes.set(id,value[id])
        else changes.delete(id)
      }
      latest[field]=Object.fromEntries(changes)
    }else latest[field]=value
    if(field==='quickCast'&&value)latest.clickCast=false
    if(field==='clickCast'&&value)latest.quickCast=false
  }
  for(const id of heroes)mergeLoadout(id,before,settings,latest)
  return latest
}
export function save(){
  try{
    const current=localStorage.getItem(key),next=JSON.stringify(settings)
    localStorage.setItem(key,current===baseline?next:JSON.stringify(mergeChanges(current)))
    baseline=next
    return true
  }catch{return false}
}
