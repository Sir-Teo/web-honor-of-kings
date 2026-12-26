import {skillPress} from './assets/skill-controls.js'
import {skillIcon} from './heroes.js'
import {secondsLeft} from './match-clock.js'
import {skillAtRank} from './skill-details.js'
import {inspectionMeter} from './skill-tip.js'
import {autoSkills} from './skill-order.js'

function rankColumn(g,i,rank){
  if(!rank)return '<div><b>Not learned</b></div>'
  const {cooldown,details}=skillAtRank(g.player,i,rank,g.time)
  return `<div><b>Rank ${rank}</b>${+cooldown.toFixed(2)}s cooldown<br>${details.join(' · ')}</div>`
}

export function bindUpgradePreview(g,hud,buttons,taps,beforeCommand,allowed){
  const p=g.player,panel=document.createElement('aside')
  panel.id='upgradePreview'
  panel.setAttribute('role','tooltip')
  panel.hidden=true
  hud.append(panel)
  const meter=inspectionMeter(hud,'Hold to compare')
  let pending,last
  function hide(){
    meter.hide()
    if(pending?.shown)pending.button.removeAttribute('aria-describedby')
    pending=null
    panel.hidden=true
  }
  buttons.forEach((button,i)=>taps.bindCommand(button,(e,down)=>{
    if(pending===down)hide()
    // A long press can end between frames, before the panel paints.
    if(down.shown||e.timeStamp>=down.showAt)return
    if(beforeCommand(e)&&p.ranks[i]===down.rank)g.upgrade(p,i)
  },e=>{
    const down={rank:p.ranks[i],showAt:Infinity}
    if(e&&e.pointerType!=='mouse'&&g.settings.holdSkillInfo){
      hide()
      pending=Object.assign(down,{button,i,id:e.pointerId,showAt:e.timeStamp+skillPress.holdMs})
    }
    return down
  }))
  function update(now,refresh){
    if(!pending)return
    const {button,i,id,rank,showAt}=pending
    if(!allowed()||button.hidden||!taps.holding(button,id)||p.ranks[i]!==rank||!g.canUpgrade(p,i))return hide()
    if(panel.hidden)meter.update(now,showAt)
    if(now<showAt||!refresh&&!panel.hidden)return
    const timer=autoSkills(g.settings,p.hero.id)?`<strong>Auto-upgrade in ${secondsLeft(p.autoAt,g.time)}s</strong>`:''
    const content=`<div class="previewTitle">${skillIcon(p.hero,i)}<b>${p.hero.skills[i][0]}</b>
      <span>${p.points} point${p.points===1?'':'s'}</span></div>
      <div class="rankValues">${rankColumn(g,i,rank)}${rankColumn(g,i,rank+1)}</div>
      ${timer}Lift to close · Tap + to upgrade`
    if(last!==content)panel.innerHTML=last=content
    if(panel.hidden){
      pending.shown=true
      button.setAttribute('aria-describedby',panel.id)
      panel.hidden=false
    }
  }
  return {update,hide}
}
