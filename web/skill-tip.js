import {utilityDetails} from './utility-details.js'
import {recallAction} from './recall.js'
import {tapSample} from './pointer-samples.js'
import {skillForm,skillTitle} from './skill-form.js'
import {equippedSpell} from './common.js'
import {shadowInfo} from './gao.js'
import {skillSummary,upgradeSummary,commonSummary,shadowSummary} from './skill-details.js'
import {castInstructions} from './match-keys.js'
import {passives} from './passives.js'
import {passiveDetails} from './passive-details.js'
import {tagMarkup} from './skill-tags.js'
import {learnLevel} from './skill-order.js'
import {skillPress} from './assets/skill-controls.js'

function instructions(g,i,key,form){
  const id=g.player.hero.id
  if(i==='passive')return 'Hold left click or Space to attack · Shift + Space for heroes only'
  if(i==='recall')return 'Press '+key+' · '+recallAction(g.player,g.time)
  if(i==='recovery')return 'Press '+key+' to recover'
  if(i==='shadow')return 'Press '+key+' to hide'
  if(i===3&&g.player.common==='teleport')return 'Press '+key+(g.player.teleport?' to cancel':' to select a destination')
  return castInstructions(g.settings,id,i,key,form?.action)
}

function tipDetails(g,i,button){
  const p=g.player
  if(i==='recall'||i==='recovery')return {...utilityDetails(g,i),icon:'assets/skills/'+i+'.png',learned:true}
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
  const form=skillForm(p,i,g.time)
  return {name:skillTitle(p.hero,i,form),description:form?.description??p.hero.skills[i][2],
    summary:button.dataset.block?button.dataset.aidHint:skillSummary(g,i),icon,form,learned:p.ranks[i],next:upgradeSummary(g,i,!button.dataset.block)}
}

// Name the held control before the full details panel opens. A tap on
// an unlearned slot can spend a point, even without using the + button.
export function inspectionHint(g,i){
  const p=g.player
  const title=i===3?equippedSpell(p).name:typeof i==='number'?skillTitle(p.hero,i,skillForm(p,i,g.time)):
    i[0].toUpperCase()+i.slice(1)
  if(i<3&&!p.ranks[i]){
    const level=learnLevel(p,i)
    if(level===p.level)return {title,hint:'Tap to learn · Hold for info',close:'Lift to close · Tap skill to learn'}
    return {title,hint:(level?'Lv. '+level+' · ':'')+'Hold for details',close:'Lift to close'}
  }
  return {title,hint:'Hold for details',close:'Lift to close without casting'}
}

// Use the inspector's actual wall-clock deadline. A normal tap or flick
// should finish before the cue appears, even in a paused practice match.
export function inspectionMeter(parent,label){
  const cue=document.createElement('div')
  cue.className='inspectHold'
  cue.setAttribute('aria-hidden','true')
  const copy=document.createElement('span'),name=document.createElement('b'),action=document.createTextNode(label)
  copy.append(name,action)
  cue.append(copy)
  cue.hidden=true
  parent.append(cue)
  function hide(){
    if(!cue.hidden)cue.hidden=true
  }
  function update(now,deadline,{title='',hint=label}={}){
    const progress=1-(deadline-now)/skillPress.holdMs
    if(progress<.25||progress>=1)return hide()
    if(name.textContent!==title)name.textContent=title
    if(action.data!==hint)action.data=hint
    cue.style.setProperty('--inspected',progress)
    cue.hidden=false
  }
  return {update,hide}
}

// The battle input controller keeps pointer capture. A touch can only become
// a read after a stationary hold and stays a read until that finger lifts.
export function skillTip(g,dock,casts,upgrades,shadow,basic,taps,signal){
  const panel=document.createElement('div')
  panel.id='skillTip'
  panel.setAttribute('role','tooltip')
  panel.hidden=true
  dock.append(panel)
  const meter=inspectionMeter(dock,'Hold for details')
  const slots=['passive',0,1,2,...(shadow?['shadow']:[]),3,'recovery','recall']
  const controls={...casts,passive:basic,shadow,recovery:dock.querySelector('#recovery'),recall:dock.querySelector('#recall')}
  const control=i=>controls[i]
  let owner,index,pressAt,showAt,touch=false,keyboard=false,last='',lastHint
  function hide(){
    if(!owner)return
    meter.hide()
    owner.removeAttribute('aria-describedby')
    keyboard=false
    owner=null
    touch=false
    panel.hidden=true
  }
  function hold(i,at=performance.now()){
    hide()
    touch=true
    owner=control(i)
    index=i
    pressAt=at
    showAt=at+skillPress.holdMs
  }
  // Check the real input timestamp as well as the drawn panel. A delayed
  // frame must not turn a completed hold into a cast or a skill upgrade.
  function held(at){
    return touch&&(!panel.hidden||at>=showAt)
  }
  function blocksAim(e){
    // A browser can paint the panel before delivering a batch that
    // started a drag during this press. Only a move from before the
    // deadline can override it. A lift still closes a visible panel.
    if(e.type!=='pointermove')return held(e.timeStamp)
    return touch&&!(e.timeStamp>=pressAt&&e.timeStamp<showAt)
  }
  function inspectUtility(e){
    if(touch||!g.settings.holdSkillInfo)return
    const button=e.currentTarget
    hold(button.id,e.timeStamp)
    const deadline=showAt
    return event=>{
      // Another skill can take the panel before this finger lifts.
      if(owner!==button||showAt!==deadline||!touch)return true
      const consumed=!event||held(event.timeStamp)
      hide()
      return consumed
    }
  }
  // Teleport and Shadow are click actions. A completed hold consumes the
  // compatibility click, while a short tap keeps the normal click handler.
  function inspectTap(button,i){
    let press,consumed,inspect
    button.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'){consumed=false;return}
      if(press)return
      consumed=false
      if(e.button!==0||touch||g.input.aiming)return
      press={id:e.pointerId,x:e.clientX,y:e.clientY}
      try{button.setPointerCapture(e.pointerId)}catch{}
      taps.holdTap(e)
      inspect=g.settings.holdSkillInfo&&!(i===3&&g.player.teleport)
      if(inspect)hold(i,e.timeStamp)
    })
    // A toolbar resize can redirect moves and the lift to the field.
    // Keep tracking this finger until it lifts or loses capture.
    const options={capture:true,signal}
    document.addEventListener('pointermove',e=>{
      if(e.pointerId===press?.id&&!consumed&&!tapSample(e,press)){
        consumed=true
        if(inspect&&owner===button&&panel.hidden)hide()
      }
    },options)
    const finish=e=>{
      if(e.pointerId!==press?.id)return
      const point=!consumed&&e.type==='pointerup'&&tapSample(e,press)
      press=null
      consumed=!point||inspect&&(owner!==button||held(e.timeStamp))
      if(inspect&&owner===button)hide()
      taps.finishTap(button,e,consumed,point)
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,finish,options)
    button.addEventListener('click',e=>{
      if(consumed&&e.detail)e.stopImmediatePropagation()
    },true)
  }
  if(taps&&shadow)inspectTap(shadow,'shadow')
  if(taps&&g.player.common==='teleport')inspectTap(casts[3],3)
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
  function update(now,allowed,refresh=true){
    if(!owner)return
    if(touch&&panel.hidden)meter.update(now,showAt,inspectionHint(g,index))
    if(now<showAt)return
    const i=index,button=control(i)
    // Inspection hides the aiming caption. Keep live warnings in sync
    // with the button even between the slower general HUD updates.
    const hint=i===3?button.dataset.blocked||button.dataset.damage:(button.dataset.block&&button.dataset.aidHint)||button.dataset.manaHint||button.dataset.recastHint
    if(!refresh&&!panel.hidden&&hint===lastHint)return
    if(owner.hidden||!touch&&(!allowed||!keyboard&&!owner.matches(':hover')))return hide()
    lastHint=hint
    const key=button.getAttribute('aria-keyshortcuts')
    const {name,description,summary,icon,next,learned,form}=tipDetails(g,i,button)
    const content=`<div class="tipTitle"><img alt="" src="${icon}">
      <div><b>${name}</b>${tagMarkup(g.player,i,form)}</div></div>
      <small>${summary}</small>
      <p>${description}</p>
      ${next?`<strong>${touch?'Upgrade ·':'Upgrade ['+(i+1)+']'} &nbsp; ${next}</strong>`:''}
      ${touch?'<span>'+inspectionHint(g,i).close+'</span>':learned?`<span>${instructions(g,i,key,form)}</span>`:''}
      ${keyboard?'<span>← → Browse skills · Esc Close</span>':i==='passive'?'<span>F4 · Browse skills</span>':''}`
    if(last!==content)panel.innerHTML=last=content
    if(panel.hidden){
      owner.setAttribute('aria-describedby',panel.id)
      panel.hidden=false
    }
  }
  return {hide,hold,held,blocksAim,inspectUtility,update,key,get browsing(){return keyboard},get inspecting(){return touch}}
}
