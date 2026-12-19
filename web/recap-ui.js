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

function sourceDetails({id,source,amount:damage,actions},total){
  const hero=heroes.find(h=>h.id===id)
  const rows=[...actions.values()].sort((a,b)=>b.amount-a.amount).map(hit=>{
    const icon=actionIcon(hero,hit.cause)
    return `<div class="recapAction">
      ${icon}<span>${hit.cause}<small class="${hit.type}">${types[hit.type]}${hit.crits?' · '+hit.crits+' critical':''}</small></span>
      <span>${hit.count} ${hit.count===1?'hit':'hits'}</span><strong>${amount(hit.amount)}</strong>
    </div>`
  })
  return `<details>
    <summary>${hero?`<img src="${art(hero)}" alt="">`:''}<span>${source}</span>
      <small>${Math.round(damage/total*100)}%</small><strong>${amount(damage)}</strong></summary>
    ${rows.join('')}
  </details>`
}

export function breakdown({hits,controlled}){
  const totals={physical:0,magic:0,true:0},sources=new Map()
  const last=hits.at(-1)
  let total=0
  for(const hit of hits){
    total+=hit.amount
    totals[hit.type]+=hit.amount
    if(!sources.has(hit.source))sources.set(hit.source,{...hit,amount:0,actions:new Map()})
    const source=sources.get(hit.source)
    source.amount+=hit.amount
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
  return `<div class="recap">
    <div class="recapStats">
      <span>Damage taken<strong>${amount(total)}</strong></span>
      <span>Fight duration<strong>${(last.at-hits[0].at).toFixed(1)}s</strong></span>
      <span>Controlled<strong>${controlled.toFixed(1)}s</strong></span>
    </div>
    <div class="damageBar">${Object.keys(types).map(k=>`<i class="${k}" style="flex:${totals[k]}"></i>`).join('')}</div>
    <div class="damageKey">${Object.entries(types).map(([k,v])=>`<span class="${k}">${v} ${shares[k]}%</span>`).join('')}</div>
    <div class="sources">${ranked.map(h=>sourceDetails(h,total)).join('')}</div>
    ${hits.slice().reverse().map(h=>`<div class="recapHit">
      <span>${last===h?'Final hit':last.at-h.at<.05?'0.0s':'−'+(last.at-h.at).toFixed(1)+'s'}</span>
      <span>${h.source}</span><span>${h.cause}${h.critical?'<small class="critical"> Critical</small>':''}</span><strong class="${h.type}" title="${types[h.type]}">${amount(h.amount)}</strong>
    </div>`).join('')}
  </div>`
}
