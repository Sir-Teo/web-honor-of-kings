import {art} from './heroes.js'

const types={physical:'Physical',magic:'Magical',true:'True'}
const amount=n=>Math.round(n).toLocaleString('en-US')
export function breakdown({hits,controlled}){
  const totals={physical:0,magic:0,true:0},sources=new Map()
  const last=hits.at(-1)
  let total=0
  for(const hit of hits){
    total+=hit.amount
    totals[hit.type]+=hit.amount
    if(!sources.has(hit.source))sources.set(hit.source,{...hit,amount:0})
    sources.get(hit.source).amount+=hit.amount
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
    <div class="sources">${ranked.map(h=>`<div>${h.id?`<img src="${art(h)}" alt="">`:''}${h.source}<strong>${amount(h.amount)}</strong></div>`).join('')}</div>
    ${hits.slice().reverse().map(h=>`<div class="recapHit">
      <span>${last===h?'Final hit':last.at-h.at<.05?'0.0s':'−'+(last.at-h.at).toFixed(1)+'s'}</span>
      <span>${h.source}</span><span>${h.cause}</span><strong class="${h.type}" title="${types[h.type]}">${amount(h.amount)}</strong>
    </div>`).join('')}
  </div>`
}
