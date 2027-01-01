import {peaceMove,wildfireGuard,wildfireThreshold} from './ying-stats.js'
import {spearForms,spearCount,spearHits,spearPower} from './ying.js'
import {willArt} from './assets/spear-will.js'
import {spearValues} from './passive-details.js'
import {tenthsLeft} from './match-clock.js'

export function spearGuide(u,t){
  const active=u?.hp?spearCount(u,t):0
  const values=u&&spearValues(u,t)
  const hit=(n,j=0)=>Math.round(spearPower(u,null,n,j))
  const details=values?[
    `${spearHits[1]} × ${hit(1)} damage · ${values.shield} shield for 2s · +${Math.round(peaceMove(u))} move speed for 1s`,
    `${hit(2)} + ${hit(2)} + ${hit(2,2)} damage · ${values.heal} / ${values.heal} / ${values.finalHeal} HP at current health · Final hit slows 50% for 0.5s`,
    `${values.wildfire} damage at full HP · Double at ${100*wildfireThreshold}% HP or less · Cross walls with ${Math.round(100*wildfireGuard(u))}% damage reduction for 0.8s`
  ]:[
    'Spin for four hits. Gain speed for 1s and a shield for 2s.',
    'Heal on each thrust against non-structures. Lower HP increases healing. The final thrust hits twice as hard and slows by 50% for 0.5s.',
    'Cross walls with extra speed and damage reduction for 0.8s. Deal double damage at 50% enemy HP or less.'
  ]
  return `<ol class="spearGuide" aria-label="Spear Will attacks">${willArt.icons.map(({frame},i)=>{
    const n=i+1,ready=active===n
    return `<li${ready?' aria-current="true"':''}>
      <span aria-hidden="true" style="background-position:${frame%2*100}% ${Math.floor(frame/2)*100}%"></span>
      <div><strong>${n} stack${n===1?'':'s'} · ${spearForms[n].name}</strong>${ready?`<em>Ready · ${Number(tenthsLeft(u.willUntil,t))}s</em>`:''}
        <div>${details[i]}</div></div>
    </li>`
  }).join('')}</ol>`
}

export function spearTable(rows){
  return `${spearGuide()}<table class="passiveLevels spearLevels">
    <thead><tr><th>Lv.</th><th>Shield</th><th>Heal</th><th>Final heal</th><th>Full HP hit</th></tr></thead>
    <tbody>${rows.map(({level,spear})=>`<tr><th scope="row">${level}</th><td>${spear.shield}</td><td>${spear.heal}</td><td>${spear.finalHeal}</td><td>${spear.wildfire}</td></tr>`).join('')}</tbody>
  </table>`
}
