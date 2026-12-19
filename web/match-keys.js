// Keep match actions in one coordinate system for keydown, held keys and keyup.
const qwerty={move:'WASD',skills:'QER',minion:'Z'}
const azerty={move:'ZQSD',skills:'AER',minion:'W'}
const swaps={a:'q',q:'a',z:'w',w:'z'}

export function matchKeys(settings){
  return settings.keyboard==='azerty'?azerty:qwerty
}

export function actionKey(event,settings){
  const key=event.key.toLowerCase()
  if(settings.keyboard!=='azerty')return key
  // French number rows normally type punctuation without Shift.
  if(/^Digit[0-9]$/.test(event.code))return event.code[5]
  return Object.hasOwn(swaps,key)?swaps[key]:key
}

export const chargedSkill=(id,slot)=>id===538&&slot===1

export function castOverride(settings,id,slot){
  const mode=settings.castByHero?.[id]?.[slot]
  return ['press','release','click'].includes(mode)?mode:'inherit'
}

export function castMode(settings,id,slot){
  if(chargedSkill(id,slot))return 'release'
  const local=castOverride(settings,id,slot)
  if(local!=='inherit')return local
  return settings.quickCast?'press':settings.clickCast?'click':'release'
}
