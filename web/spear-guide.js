import {spearForms,spearCount,spearHits,spearPower} from './ying.js'
import {willArt} from './assets/spear-will.js'
import {spearValues} from './passive-details.js'
import {tenthsLeft} from './match-clock.js'

export function spearGuide(u,t){
  const active=u?.hp?spearCount(u,t):0
  const values=u&&spearValues(u,t)
  const hit=(n,j=0)=>Math.round(spearPower(u,null,n,j))
  const details=values?[
    `${spearHits[1]} × ${hit(1)} damage · ${values.shield} shield for 1.5s`,
    `${hit(2)} + ${hit(2)} + ${hit(2,2)} damage · ${values.heal} HP per hit against non-structures`,
    `${values.wildfire} damage at full HP · More as the target loses HP`
  ]:[
    'Spin for four hits and gain a shield for 1.5s.',
    'Heal on each of three thrusts against non-structures. The last deals double damage.',
    'Strike from afar. The less HP the target has, the more damage you deal.'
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
    <thead><tr><th>Lv.</th><th>Shield</th><th>HP per hit</th><th>Damage vs. full HP</th></tr></thead>
    <tbody>${rows.map(({level,spear})=>`<tr><th scope="row">${level}</th><td>${spear.shield}</td><td>${spear.heal}</td><td>${spear.wildfire}</td></tr>`).join('')}</tbody>
  </table>`
}
