import {damageColors} from './assets/recap.js'
import {actorIcon} from './objective-banners.js'
import {passives,passiveIcon} from './passives.js'
import {art,heroes,skillIcon} from './heroes.js'

const types={physical:'Physical',magic:'Magical',true:'True'}
const amount=n=>Math.round(n).toLocaleString('en-US')
const effectIcons=new Map([
  ['Basic attack','attack'],['Storm Awakening','map-storm'],
  ['Smite','skills/common-smite'],['Smite Aura','skills/common-smite'],['Execute','skills/common-execute']
])
function actionIcon(hero,cause){
  if(hero){
    const slot=hero.skills.findIndex(([name])=>name===cause)
    if(slot>=0)return skillIcon(hero,slot)
    if(passives[hero.id]?.[0]===cause||hero.id===112&&cause==='Strafe'||hero.id===152&&cause==='Shield burst')return passiveIcon(hero)
  }
  const file=effectIcons.get(cause)
  return file?`<img src="assets/${file}.png" alt="">`:''
}

function sourceDetails({id,source,amount:damage,actions,byType},total,event,last){
  const credited=event?.killer?.id===id&&id!=null
  const role=credited?'Killer':event?.assists?.some(h=>h.id===id)?'Assist':''
  const final=last.source===source
  const label=[role,final?'Final hit':''].filter(Boolean).join(' · ')
  const icon=actorIcon(source,1)||'notify-wild'
  const hero=heroes.find(h=>h.id===id)
  const rows=[...actions.values()].sort((a,b)=>b.amount-a.amount).map(hit=>{
    const icon=actionIcon(hero,hit.cause)
    return `<div class="recapAction">
      ${icon}<span>${hit.cause}<small class="${hit.type}">${types[hit.type]}${hit.crits?' · '+hit.crits+' critical':''}</small></span>
      <span>${hit.count} ${hit.count===1?'hit':'hits'}</span><strong>${amount(hit.amount)}</strong>
    </div>`
  })
  const segments=Object.keys(types).map(k=>`<i style="flex:${byType[k]};background:${damageColors[k]}"></i>`)
  return `<details${credited?' class="credited"':''}>
    <summary>${hero?`<img src="${art(hero)}" alt="">`:`<i class="recapUnit" style="background-image:url(assets/${icon}.png)"></i>`}
      <span class="recapName">${source}${label?`<em>${label}</em>`:''}</span>
      <small>${Math.round(damage/total*100)}%</small><strong>${amount(damage)}</strong>
      <span class="damageBar" aria-hidden="true"><span style="width:${100*damage/total}%">${segments.join('')}</span></span>
    </summary>
    ${rows.join('')}
  </details>`
}

export function breakdown({hits,controlled},event){
  const totals={physical:0,magic:0,true:0},sources=new Map()
  const last=hits.at(-1)
  let total=0
  for(const hit of hits){
    total+=hit.amount
    totals[hit.type]+=hit.amount
    if(!sources.has(hit.source))sources.set(hit.source,{...hit,amount:0,actions:new Map(),byType:{physical:0,magic:0,true:0}})
    const source=sources.get(hit.source)
    source.amount+=hit.amount
    source.byType[hit.type]+=hit.amount
    const key=hit.type+'/'+hit.cause
    if(!source.actions.has(key))source.actions.set(key,{...hit,amount:0,count:0,crits:0})
    const action=source.actions.get(key)
    action.amount+=hit.amount
    action.count++
    if(hit.critical)action.crits++
  }
  // Round cumulative shares so the three displayed values add to 100%.
  const shares={}
  let sum=0,previous=0
  for(const k of Object.keys(types)){
    sum+=totals[k]
    const rounded=Math.round(sum/total*100)
    shares[k]=rounded-previous
    previous=rounded
  }
  const ranked=[...sources.values()].sort((a,b)=>b.amount-a.amount)
  const first=totals.physical/total*100,second=100-totals.true/total*100
  const colorStops=`${damageColors.physical} 0 ${first}%,${damageColors.magic} ${first}% ${second}%,${damageColors.true} ${second}% 100%`
  const typeKeys=Object.keys(types)
  return `<div class="recap">
    <div class="recapStats">
      <div class="damageDial" style="--slices:conic-gradient(${colorStops})"><span>Damage<br>taken</span><strong>${amount(total)}</strong></div>
      <div class="damageKey">${typeKeys.map(k=>`<span class="${k}"><i style="background:${damageColors[k]}"></i>${types[k]} <strong>${shares[k]}%</strong></span>`).join('')}</div>
      <div class="recapTimes">
        <span>Fight duration<strong>${(last.at-hits[0].at).toFixed(1)}s</strong></span>
        <span>Controlled<strong>${controlled.toFixed(1)}s</strong></span>
      </div>
    </div>
    <div class="sources">${ranked.map(h=>sourceDetails(h,total,event,last)).join('')}</div>
    <div class="hitControls" role="group" aria-label="Filter hits by damage type">
      <button data-kind="all" aria-pressed="true">All hits</button>
      ${typeKeys.map(k=>`<button data-kind="${k}" aria-pressed="false" ${totals[k]?'':'disabled'}>${types[k]}</button>`).join('')}
    </div>
    <output class="hitCount">${hitSummary(hits.length,total)}</output>
    ${hits.slice().reverse().map(h=>`<div class="recapHit" data-kind="${h.type}" data-value="${h.amount}">
      <span>${last===h?'Final hit':last.at-h.at<.05?'0.0s':'−'+(last.at-h.at).toFixed(1)+'s'}</span>
      <span>${h.source}</span><span>${h.cause}${h.critical?'<small class="critical"> Critical</small>':''}</span><strong class="${h.type}" title="${types[h.type]}">${amount(h.amount)}</strong>
    </div>`).join('')}
  </div>`
}

function hitSummary(n,total){
  return n+(n===1?' hit':' hits')+' · '+amount(total)+' damage'
}

// Each saved defeat keeps an independent filter. The full-fight totals and
// any expanded attackers stay in place while reviewing individual hits.
export function bindRecaps(panel){
  for(const recap of panel.querySelectorAll('.recap')){
    const buttons=recap.querySelectorAll('.hitControls button')
    for(const button of buttons)button.onclick=()=>{
      for(const el of buttons)el.setAttribute('aria-pressed',el===button)
      const kind=button.dataset.kind
      let count=0,total=0
      for(const hit of recap.querySelectorAll('.recapHit')){
        hit.hidden=kind!=='all'&&hit.dataset.kind!==kind
        if(!hit.hidden){count++;total+=Number(hit.dataset.value)}
      }
      recap.querySelector('.hitCount').value=hitSummary(count,total)
    }
  }
}
