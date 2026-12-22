import {wealth} from './equipment.js'
import {secondsLeft,tenthsLeft} from './match-clock.js'
import {skillTags} from './skill-tags.js'

// Updating an unchanged textContent would still replace its text node.
export function labelText(node,value){
  const text=String(value)
  if(node.textContent!==text)node.textContent=text
}

export function cooldownText(end,t,decimals){
  const remaining=secondsLeft(end,t)
  if(!decimals||!remaining||remaining>5)return remaining
  return tenthsLeft(end,t)
}

export function skillLabel(p,i,form){
  if(form?.label)return form.label
  const [first]=skillTags(p,i)
  if(first==='Area damage')return 'Area'
  if(first==='Enhanced attack')return 'Enhance'
  return first
}

export function showSkillLabel(button,p,i,form){
  const last=button.lastElementChild.previousElementSibling
  let tag=last?.className==='skillLabel'?last:null
  if(!tag){
    tag=document.createElement('strong')
    tag.className='skillLabel'
    tag.setAttribute('aria-hidden','true')
    // Keep the cooldown first and the rank track last.
    button.lastElementChild.before(tag)
  }
  labelText(tag,skillLabel(p,i,form))
}

export function avatarGold(button,u,enabled){
  const last=button.lastElementChild.previousElementSibling
  let tag=last?.className==='avatarGold'?last:null
  if(!enabled){tag?.remove();return ''}
  const gold=wealth(u)
  if(!tag){
    tag=document.createElement('em')
    tag.className='avatarGold'
    tag.setAttribute('aria-hidden','true')
    // Keep the ultimate timer last.
    button.lastElementChild.before(tag)
  }
  labelText(tag,gold<1000?gold:(Math.floor(gold/100)/10).toFixed(1)+'k')
  return gold+' gold'
}

// The denominator is elapsed render time, independent of the 30 Hz
// simulation. Reset between play sessions, including background pauses.
export function frameCounter(node){
  let start,frames=0
  return now=>{
    if(now==null){
      start=undefined
      return
    }
    if(start==null){
      start=now
      frames=0
      labelText(node,'FPS –')
    }else{
      frames++
      const elapsed=now-start
      if(elapsed>=1000-1e-6){
        labelText(node,'FPS '+Math.round(1000*frames/elapsed))
        frames=0
        start=now
      }
    }
  }
}
