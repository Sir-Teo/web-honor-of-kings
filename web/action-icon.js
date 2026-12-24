import {passives,passiveIcon} from './passives.js'
import {skillIcon} from './heroes.js'

const effectIcons=new Map([
  ['Basic attack','attack'],['Storm Awakening','map-storm'],
  ['Smite','skills/common-smite'],['Smite Aura','skills/common-smite'],['Execute','skills/common-execute']
])
export function actionIcon(hero,cause){
  if(hero){
    const slot=hero.skills.findIndex(([name])=>name===cause)
    if(slot>=0)return skillIcon(hero,slot)
    if(passives[hero.id]?.[0]===cause||hero.id===112&&cause==='Strafe'||hero.id===152&&cause==='Shield burst')return passiveIcon(hero)
  }
  const file=effectIcons.get(cause)
  return file?`<img src="assets/${file}.png" alt="">`:''
}
