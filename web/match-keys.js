// Each position is an action. Keep the simulation and held-key set in QWERTY
// coordinates, even when a player rearranges the letters on another layout.
const canonical='WASDQERGFHZC'
const defaults={qwerty:canonical,azerty:'ZQSDAERGFHWC'}
export const keyActions=['Move up','Move left','Move down','Move right','Skill 1','Skill 2','Ultimate','Common skill','Recall','Recovery','Minions','Towers']

export function keyOrder(settings){
  const layout=settings.keyboard==='azerty'?'azerty':'qwerty'
  const saved=settings.keyLayouts?.[layout]
  if(typeof saved==='string'&&saved.length===canonical.length&&[...canonical].every(k=>saved.includes(k)))return saved
  return defaults[layout]
}

export function matchKeys(settings){
  const order=keyOrder(settings)
  return {move:order.slice(0,4),skills:order.slice(4,7),common:order[7],recall:order[8],recovery:order[9],minion:order[10],tower:order[11]}
}

// Cyrillic, Greek and similar layouts type no Latin letters. Use the letter
// printed at the same position on the player's chosen Latin layout.
const azertyPositions={Q:'A',A:'Q',W:'Z',Z:'W'}
export function typedKey(event,settings){
  const key=event.key.toLowerCase()
  if(key.length!==1||key<='\x7f'||!/^Key[A-Z]$/.test(event.code))return key
  const position=event.code[3]
  return (settings.keyboard==='azerty'&&azertyPositions[position]||position).toLowerCase()
}

export function actionKey(event,settings){
  // French number rows normally type punctuation without Shift.
  if(settings.keyboard==='azerty'&&/^Digit[0-9]$/.test(event.code))return event.code[5]
  const key=typedKey(event,settings)
  const index=key.length===1?keyOrder(settings).indexOf(key.toUpperCase()):-1
  return index<0?key:canonical[index].toLowerCase()
}

export const chargedSkill=(id,slot)=>id===538&&slot===1
export const mapSkill=(id,slot)=>id===112&&(slot===1||slot===2)||id===169&&slot===2

export function castOverride(settings,id,slot){
  const mode=settings.castByHero?.[id]?.[slot]
  return ['press','release','click'].includes(mode)?mode:'inherit'
}

export function setCastOverride(settings,id,slot,mode){
  if(chargedSkill(+id,slot))return
  const byHero=settings.castByHero??={}
  const next={...byHero[id]}
  if(mode==='inherit')delete next[slot]
  else next[slot]=mode
  if(Object.keys(next).length)byHero[id]=next
  else delete byHero[id]
}

export function castMode(settings,id,slot){
  if(chargedSkill(id,slot))return 'release'
  const local=castOverride(settings,id,slot)
  if(local!=='inherit')return local
  return settings.quickCast?'press':settings.clickCast?'click':'release'
}

export function castInstructions(settings,id,slot,key,action){
  if(chargedSkill(id,slot))return 'Hold '+key+' to charge · Release to dash'
  const mode=castMode(settings,id,slot)
  if(action){
    const press=mode==='click'?'Press '+key+' · Left-click':(mode==='press'?'Press ':'Release ')+key
    return press+' to '+action
  }
  const aim=mapSkill(id,slot)?' to aim on field or minimap':' to aim'
  if(mode==='press')return 'Press '+key+' to cast · Shift + '+key+aim
  if(mode==='click')return 'Press '+key+aim+' · Left-click to cast'
  return 'Hold '+key+aim+' · Release to cast'
}
