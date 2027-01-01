import {skillDrain} from './weapons.js'
import {healthRegen,manaRegen} from './progression.js'
import {buildMovePoints,rangePoints,restedBonus,restedMovePoints} from './movement.js'
import {reportUnit} from './skill-preview.js'
import {attackRate,attackInterval} from './attack-speed.js'
import {controlDuration} from './boots.js'
import {cooldownFactor} from './skill-cooldown.js'
import {basePower,criticalRate,criticalDamage} from './strikes.js'
import {defense,flatPierce,percentPierce} from './mitigation.js'

const display=n=>String(+n.toFixed(2))
const percent=n=>display(n*100)+'%'

function pierce(u,magic){
  const flat=flatPierce(u,0,magic),rate=percentPierce(u,0,magic)
  if(!rate)return display(flat)
  return (flat?display(flat)+' + ':'')+display(rate)+'%'
}

// Keep level and learned ranks fixed so the difference between the two
// columns comes only from the recorded equipment and Arcana.
export function reportAttributes(record){
  const units=[reportUnit(record,true),reportUnit(record,false)]
  const rested=units.some(restedBonus)
  const columns=units.map(u=>{
    const rate=attackRate(u,0)
    return {
      'Physical attack':display(basePower(u,0)),
      'Magic attack':display(u.magic),
      'Physical pierce':pierce(u,false),
      'Magic pierce':pierce(u,true),
      'Attack speed bonus':percent(rate-1),
      [u.hero.id===537?'Ranged interval':'Attack interval']:attackInterval(u.hero.id,rate).toFixed(2)+'s',
      'Critical rate':display(criticalRate(u))+'%',
      'Critical damage':display(criticalDamage(u))+'%',
      'Cooldown reduction':percent(1-cooldownFactor(u)),
      'Max HP':display(u.max),
      'HP per 5s':display(healthRegen(u)),
      'Max mana':u.maxMana?display(u.maxMana):'—',
      ...(u.maxMana?{'MP per 5s':display(manaRegen(u))}:{}),
      'Physical defense':display(defense(u,0,false)),
      'Magic defense':display(defense(u,0,true)),
      'Control resistance':percent(1-controlDuration(u,0)),
      'Physical lifesteal':percent(u.drain),
      'Physical skill lifesteal':percent(skillDrain(u)),
      'Magic lifesteal':percent(u.vamp),
      'Move speed':display(buildMovePoints(u)),
      ...(rested?{'Speed out of combat':display(restedMovePoints(u))}:{}),
      'Attack range':display(rangePoints(u.hero.range))
    }
  })
  const [base,build]=columns
  return Object.keys(base).map(label=>[label,base[label],build[label]])
}

export function attributePanel(panel,u){
  const rows=reportAttributes(u)
  const table=(title,group)=>`<table>
    <thead><tr><th>${title}</th><th>Base</th><th>Build</th></tr></thead>
    <tbody>${group.map(([label,base,value])=>`<tr><th scope="row">${label}</th>
      <td>${base}</td><td>${value===base?value:`<b>${value}</b>`}</td></tr>`).join('')}</tbody>
  </table>`
  panel.innerHTML=`<div>${table('Offense',rows.slice(0,9))}</div>
    <div>${table('Defense & utility',rows.slice(9))}</div>
    <div class="attributeNote">Both columns use Lv. ${u.level}${u.ranks?' and learned ranks':''}.
    Gold highlights changes from equipment${u.arcana?' and Arcana':''}. Temporary buffs and earned stacks are excluded.
    ${u.ranks?'':'Skill ranks unavailable.'} ${u.arcana?'':'Arcana unavailable.'}</div>`
}
