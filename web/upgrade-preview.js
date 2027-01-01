import {skillPress} from './assets/skill-controls.js'
import {skillIcon} from './heroes.js'
import {secondsLeft} from './match-clock.js'
import {skillAtRank} from './skill-details.js'
import {inspectionMeter} from './skill-tip.js'
import {autoSkills} from './skill-order.js'

// Compare the same effect at each rank. Keep the original labels and
// values together even when two unrelated effects round to the same number.
export function rankComparison(g,i,rank){
  const row=n=>skillAtRank(g.player,i,n,g.time)
  const now=rank?row(rank):null,next=row(rank+1)
  const timing=data=>+data.cooldown.toFixed(2)+'s cooldown'+(g.player.hero.costStep?.[i]?' · '+data.cost+' MP':'')
  // There is no current effect to compare on a first learn. Give the
  // complete description the full row, especially in short landscape.
  if(!now)return `<div class="firstRank"><b>Not learned → Rank ${next.rank}</b>
    ${[timing(next),...next.details].join(' · ')}</div>`
  const shared=next.details.map((value,k)=>value===now.details[k])
  const common=next.details.filter((_,k)=>shared[k])
  const changes=next.details.length-common.length
  function column(data){
    const lines=data.details.filter((_,k)=>!shared[k])
    return `<div><b>Rank ${data.rank}</b><span>${timing(data)}</span>
      ${lines.map(text=>'<span>'+text+'</span>').join('')}</div>`
  }
  return `<div class="rankValues" style="--rows:${changes+2}">${column(now)}${column(next)}</div>
    ${common.length?'<div class="rankShared">Both ranks · '+common.join(' · ')+'</div>':''}`
}

// One deadline can spend several banked points. Replay the live choice
// on copied ranks so manual picks and saved orders both affect the plan.
export function automaticRanks(g){
  const p=g.player
  if(!p.points||!autoSkills(g.settings,p.hero.id))return []
  const next={ranks:p.ranks.slice(),level:p.level,points:p.points,skillOrder:p.skillOrder}
  const slots=new Set()
  while(next.points){
    const i=g.suggestedSkill(next)
    if(i==null)break
    slots.add(i)
    next.ranks[i]++
    next.points--
  }
  return Array.from(slots,i=>({name:p.hero.skills[i][0],rank:next.ranks[i]}))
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
    if(!refresh&&!panel.hidden)return
    const plan=automaticRanks(g),left=secondsLeft(p.autoAt,g.time)+'s'
    if(panel.hidden){
      const hint=plan.length?'Auto '+left+' · '+plan[0].name+(plan.length>1?'…':''):undefined
      meter.update(now,showAt,{title:p.hero.skills[i][0],hint})
    }
    if(now<showAt)return
    const timer=plan.length?`<strong>Auto-upgrade in ${left}</strong>
      <div class="autoRanks">${plan.map(row=>`<span>${row.name} · Rank ${row.rank}</span>`).join('')}</div>`:''
    const content=`<div class="previewTitle">${skillIcon(p.hero,i)}<b>${p.hero.skills[i][0]}</b>
      <span>${p.points} point${p.points===1?'':'s'}</span></div>
      ${rankComparison(g,i,rank)}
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
