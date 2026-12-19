import {skillSummary,upgradeSummary} from './skill-details.js'
import {castMode,chargedSkill} from './match-keys.js'

function instructions(g,i,key){
  const id=g.player.hero.id
  if(chargedSkill(id,i))return 'Hold '+key+' to charge · Release to dash'
  const mode=castMode(g.settings,id,i)
  if(mode==='press')return 'Press '+key+' to cast · Shift + '+key+' to aim'
  if(mode==='click')return 'Press '+key+' to aim · Left-click to cast'
  return 'Hold '+key+' to aim · Release to cast'
}

// The battle input controller keeps pointer capture. A touch can only become
// a read after a stationary hold and stays a read until that finger lifts.
export function skillTip(g,dock,skills,upgrades){
  const panel=document.createElement('div')
  panel.id='skillTip'
  panel.setAttribute('role','tooltip')
  panel.hidden=true
  dock.append(panel)
  let owner,index,showAt,touch=false,last=''
  function hide(){
    if(!owner)return
    owner.removeAttribute('aria-describedby')
    owner=null
    touch=false
    panel.hidden=true
  }
  function hold(i){
    hide()
    touch=true
    owner=skills[i]
    index=i
    showAt=performance.now()+1200
  }
  skills.forEach((skill,i)=>{
    for(const button of [skill,upgrades[i]]){
      button.addEventListener('pointerenter',e=>{
        if(touch||e.pointerType!=='mouse'||e.buttons)return
        hide()
        owner=button
        index=i
        showAt=performance.now()+250
      })
      button.addEventListener('pointerleave',()=>{if(!touch&&owner===button)hide()})
      button.addEventListener('pointerdown',()=>{if(!touch)hide()})
    }
  })
  function update(now,allowed){
    if(!owner)return
    if(owner.hidden||!touch&&(!allowed||!owner.matches(':hover')))return hide()
    if(now<showAt)return
    const p=g.player,i=index,button=skills[i],key=button.getAttribute('aria-keyshortcuts')
    const [name,,description]=p.hero.skills[i]
    const next=upgradeSummary(g,i)
    const content=`<div><img alt="" src="${button.querySelector('img').getAttribute('src')}">
      <div><b>${name}</b><small>${skillSummary(g,i)}</small></div></div>
      <p>${description}</p>
      ${next?`<strong>${touch?'Upgrade ·':'Upgrade ['+(i+1)+']'} &nbsp; ${next}</strong>`:''}
      ${touch?'<span>Lift to close without casting</span>':p.ranks[i]?`<span>${instructions(g,i,key)}</span>`:''}`
    if(last!==content)panel.innerHTML=last=content
    if(panel.hidden){
      owner.setAttribute('aria-describedby',panel.id)
      panel.hidden=false
    }
  }
  return {hide,hold,update,get reading(){return touch&&!panel.hidden}}
}
