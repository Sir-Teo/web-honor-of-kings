import {secondsLeft} from './match-clock.js'
import {actives} from './item-skills.js'
import {roamReadyAt} from './roaming.js'

const protections={
  1127:{name:'Dark Curtain',ready:'curtainReady'},
  1227:{name:'Mana Shield',ready:'manaShieldReady'},
  1337:{name:'Revive',ready:'reviveReady'}
}

// Look up the effect on the candidate item. Selling, switching the bound
// button or buying an upgrade does not reset the hero's deadline.
export function itemClock(g,u,item){
  if(u.inactiveRoam===item.id)return ''
  if(item.id===1337&&u.revives>=2)return '×'
  const skill=item.roam?.skill
  if(skill)return secondsLeft(roamReadyAt(g,u,skill),g.time)||''
  const effect=actives[item.id]||protections[item.id]
  return effect&&secondsLeft(u[effect.ready],g.time)||''
}

// A clock may start or finish between gold ticks. Update the overlay
// in place so an ongoing press still belongs to the original button.
export function bindItemClock(g,icon,item){
  const effect=actives[item.id]||protections[item.id]||item.roam?.skill
  if(!g||!effect)return
  const button=icon.closest('button')
  const image=icon.querySelector('img')
  let shown=''
  function update(){
    const left=itemClock(g,g.player,item)
    if(left===shown)return
    shown=left
    const label=left==='×'?'No revives left':left?effect.name+' cooldown · '+left+'s':''
    if(left){
      icon.dataset.clock=left
      icon.title=label
    }else{
      delete icon.dataset.clock
      icon.removeAttribute('title')
    }
    if(!button)image.alt=label
    else if(left)button.setAttribute('aria-description',label)
    else button.removeAttribute('aria-description')
  }
  update()
  return update
}
