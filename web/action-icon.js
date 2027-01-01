import {passives,passiveIcon} from './passives.js'
import {skillIcon} from './heroes.js'

const effectIcons=new Map([
  ['Basic attack','attack'],['Lightning','notify-tyrant'],['Storm Awakening','map-storm'],
  // Only use a fixed item for damage labels with a unique source.
  // A replay or a practice log may outlive the inventory that dealt it.
  ['Frost Shock','items/1336'],['Frostscar','items/13310'],['Conflagration','items/1331'],
  ['Blood Fury','items/1350'],['Spark','items/1135'],['Chain lightning','items/1135'],
  ['Echo','items/1233'],['Torment','items/1235'],['Daybreak','items/1156'],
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
