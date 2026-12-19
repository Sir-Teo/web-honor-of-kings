import {equippedSpell} from './common.js'
import {shadowInfo} from './gao.js'
import {skillSummary,upgradeSummary,commonSummary,shadowSummary} from './skill-details.js'
import {castMode,chargedSkill} from './match-keys.js'
import {passives} from './passives.js'
import {passiveDetails} from './passive-details.js'

function instructions(g,i,key){
  const id=g.player.hero.id
  if(i==='passive')return 'Hold left click or Space to attack · Shift + Space for heroes only'
  if(i==='shadow')return 'Press '+key+' to hide'
  if(i===3&&g.player.common==='teleport')return 'Press '+key+(g.player.teleport?' to cancel':' to select a destination')
  if(chargedSkill(id,i))return 'Hold '+key+' to charge · Release to dash'
  const mode=castMode(g.settings,id,i)
  if(mode==='press')return 'Press '+key+' to cast · Shift + '+key+' to aim'
  if(mode==='click')return 'Press '+key+' to aim · Left-click to cast'
  return 'Hold '+key+' to aim · Release to cast'
}

function tipDetails(g,i,button){
  const p=g.player
  if(i==='passive'){
    const [name,description]=passives[p.hero.id]
    const form=button.getAttribute('aria-label').split(' · ')[1]
    const summary=(form||'Passive')+' · '+passiveDetails(p,g.time)
    return {name,description,summary,icon:'assets/skills/'+p.hero.id+'-passive.png',learned:true}
  }
  if(i===3){
    const {name,description}=equippedSpell(p)
    return {name,description,summary:commonSummary(g,button.dataset.damage),icon:'assets/skills/common-'+p.common+'.png',learned:true}
  }
  const icon=button.querySelector('img').getAttribute('src')
  if(i==='shadow')return {name:'Shadow',description:shadowInfo,summary:shadowSummary(g),icon,learned:true}
  const [name,,description]=p.hero.skills[i]
  return {name,description,summary:skillSummary(g,i),icon,learned:p.ranks[i],next:upgradeSummary(g,i)}
}

// The battle input controller keeps pointer capture. A touch can only become
// a read after a stationary hold and stays a read until that finger lifts.
export function skillTip(g,dock,casts,upgrades,shadow,basic){
  const panel=document.createElement('div')
  panel.id='skillTip'
  panel.setAttribute('role','tooltip')
  panel.hidden=true
  dock.append(panel)
  const slots=['passive',0,1,2,...(shadow?['shadow']:[]),3]
  const control=i=>i==='passive'?basic:i==='shadow'?shadow:casts[i]
  let owner,index,showAt,touch=false,keyboard=false,last=''
  function hide(){
    if(!owner)return
    owner.removeAttribute('aria-describedby')
    keyboard=false
    owner=null
    touch=false
    panel.hidden=true
  }
  function hold(i){
    hide()
    touch=true
    owner=control(i)
    index=i
    showAt=performance.now()+1200
  }
  // Teleport and Shadow are click actions. A completed hold consumes the
  // compatibility click, while a short tap keeps the normal click handler.
  function inspectTap(button,i){
    let pointer,x,y,consumed
    button.addEventListener('pointerdown',e=>{
      consumed=false
      if(e.pointerType==='mouse'||e.button!==0||touch||g.input.aiming||!g.settings.holdSkillInfo)return
      if(i===3&&g.player.teleport)return
      pointer=e.pointerId
      x=e.clientX
      y=e.clientY
      hold(i)
    })
    button.addEventListener('pointermove',e=>{
      if(e.pointerId===pointer&&owner===button&&panel.hidden&&Math.hypot(e.clientX-x,e.clientY-y)>10){
        consumed=true
        hide()
      }
    })
    const finish=e=>{
      if(e.pointerId!==pointer)return
      pointer=null
      consumed=owner!==button||!panel.hidden||e.type!=='pointerup'
      if(owner===button)hide()
      if(!consumed&&!e.isPrimary)button.click()
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,finish)
    button.addEventListener('click',e=>{
      if(consumed&&e.detail)e.stopImmediatePropagation()
    },true)
  }
  if(shadow)inspectTap(shadow,'shadow')
  if(g.player.common==='teleport')inspectTap(casts[3],3)
  // Inspecting never dispatches a synthetic click or steals movement focus.
  function key(k,repeat){
    if(touch)return false
    if(k==='f4'){
      if(repeat)return true
      if(keyboard){hide();return true}
      if(!owner)index='passive'
    }else if(!keyboard)return false
    else if(k==='escape'){hide();return true}
    else if(k==='arrowleft'||k==='arrowright'){
      index=slots[(slots.indexOf(index)+slots.length+(k==='arrowleft'?-1:1))%slots.length]
    }else{
      if(!['w','a','s','d','shift','1','2','3'].includes(k))hide()
      return false
    }
    hide()
    owner=control(index)
    keyboard=true
    showAt=0
    return true
  }
  const buttons=slots.map(i=>[control(i),i])
  upgrades.forEach((button,i)=>buttons.push([button,i]))
  for(const [button,i] of buttons){
    button.addEventListener('pointerenter',e=>{
      if(touch||keyboard||e.pointerType!=='mouse'||e.buttons)return
      hide()
      owner=button
      index=i
      showAt=performance.now()+250
    })
    button.addEventListener('pointerleave',()=>{if(!touch&&!keyboard&&owner===button)hide()})
    button.addEventListener('pointerdown',()=>{if(!touch)hide()})
  }
  function update(now,allowed){
    if(!owner)return
    if(owner.hidden||!touch&&(!allowed||!keyboard&&!owner.matches(':hover')))return hide()
    if(now<showAt)return
    const i=index,button=control(i)
    const key=button.getAttribute('aria-keyshortcuts')
    const {name,description,summary,icon,next,learned}=tipDetails(g,i,button)
    const content=`<div><img alt="" src="${icon}">
      <div><b>${name}</b><small>${summary}</small></div></div>
      <p>${description}</p>
      ${next?`<strong>${touch?'Upgrade ·':'Upgrade ['+(i+1)+']'} &nbsp; ${next}</strong>`:''}
      ${touch?'<span>Lift to close without casting</span>':learned?`<span>${instructions(g,i,key)}</span>`:''}
      ${keyboard?'<span>← → Browse skills · Esc Close</span>':i==='passive'?'<span>F4 · Browse skills</span>':''}`
    if(last!==content)panel.innerHTML=last=content
    if(panel.hidden){
      owner.setAttribute('aria-describedby',panel.id)
      panel.hidden=false
    }
  }
  return {hide,hold,update,key,get browsing(){return keyboard},get reading(){return touch&&!panel.hidden}}
}
