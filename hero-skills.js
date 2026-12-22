import {skillIcon} from './heroes.js'
import {passives,passiveIcon} from './passives.js'
import {shadowInfo} from './gao.js'

export function heroSkills(h){
  const skills=h.skills.map(([title,,text],i)=>({title,text,icon:skillIcon(h,i)}))
  if(h.id===153)skills.push({title:'Shadow',text:shadowInfo,icon:skillIcon(h,3)})
  const [title,text]=passives[h.id]
  skills.push({title,text,icon:passiveIcon(h)})
  return skills
}
