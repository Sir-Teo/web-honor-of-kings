import {skillDrain} from './weapons.js'
import {wingPassive,buildMovePoints,rangePoints,restedBonus,restedMovePoints} from './movement.js'
import {botPreview} from './skill-order.js'
import {matchupSkills} from './matchup-skills.js'
import {heroTotals} from './history.js'
import {emblem,proficiency,earned} from './proficiency.js'
import {equippedSpell,selectedSpell} from './common.js'
import {attributes,manaRegen} from './progression.js'
import {summary,presetName,recommendedPage} from './arcana.js'
import {levelUnit} from './skill-preview.js'
import {items} from './equipment.js'
import {spellFor} from './loadouts.js'
import {art,heroes} from './heroes.js'
import {maxSpeedBonus,innateCrit,baseCritDamage,criticalRate,criticalDamage} from './attack-limits.js'

const display=n=>String(+n.toFixed(2))
function equipment(unit){
  const plan=unit.bag.map(i=>items[i])
  const price=plan.reduce((sum,item)=>sum+item.price,0)
  return `<div><strong>${unit.hero.name} · ${price} gold</strong>
    <div>${plan.map(item=>`<img src="${item.icon}" alt="${item.name}" title="${item.name} · ${item.price} gold">`).join('')}</div></div>`
}

function stats(u,rested){
  const {armor=0,resist=0,speed=0,crit,critDamage,pierce,penetration,attack,move,swift,health,mana,amplify,magic,cdr,regen,...other}=u.bonus
  const base=attributes(u.hero,u.level)
  const rows=new Map()
  function row(name,value,bonus=0,suffix=''){
    rows.set(name,{value,bonus,suffix,total:value+bonus})
  }
  row('Max HP',base.hp,u.max-base.hp)
  row('HP per 5s',base.regen,regen)
  if(base.mana){
    row('Max mana',base.mana,u.maxMana-base.mana)
    row('MP per 5s',base.manaRegen,manaRegen(u)-base.manaRegen)
  }
  row('Physical attack',base.atk,u.atk-base.atk)
  row('Physical defense',base.armor,armor)
  row('Magic defense',base.resist,resist)
  row('Move speed',base.move,buildMovePoints(u)-base.move)
  if(rested)row('Speed out of combat',base.move,restedMovePoints(u)-base.move)
  row('Attack range',rangePoints(u.hero.range))
  row('Attack speed bonus',base.speed,Math.min(maxSpeedBonus-base.speed,speed),'%')
  const chance=innateCrit(u.hero.id),damage=baseCritDamage(u.hero.id)
  row('Critical rate',chance,criticalRate(u)-chance,'%')
  row('Critical damage',damage,criticalDamage(u)-damage,'%')
  if(skillDrain(u))row('Physical skill lifesteal',0,100*skillDrain(u),'%')
  if(u.magic)row('Magic attack',0,u.magic)
  if(cdr)row('Cooldown reduction',0,Math.min(40,cdr),'%')
  if(pierce)row('Armor penetration',0,pierce,'%')
  if(penetration)row('Magic penetration',0,penetration,'%')
  for(const [label,value] of summary(other))row(label,0,parseFloat(value),value.endsWith('%')?'%':'')
  return rows
}

function compareRow(name,left,right){
  const suffix=(left||right).suffix
  const mana=name==='Max mana'||name==='MP per 5s'
  function cell(a,b){
    if(!a&&mana)return '<td>—</td>'
    const value=display(a?.total??0)
    const higher=+value>+display(b?.total??0)&&(b||!mana)
    return `<td class="${higher?'higher':''}">${value+suffix}</td>`
  }
  return cell(left,right)+cell(right,left)
}

function spellCell(unit){
  const key=unit.common,spell=equippedSpell(unit)
  return `<td title="${spell.description}"><img src="assets/skills/common-${key}.png" alt="">${spell.name}<small>${spell.cd}s</small></td>`
}

export function showAttributes(dialog,hero,settings,draft){
  const {total,tier,next:target,start}=proficiency(heroTotals()[hero.id])
  const candidates=draft?draft.teams.flat():heroes
  const options=draft?draft.teams.map((team,i)=>{
    const choices=team.filter(h=>h.id!==hero.id).map(h=>
      `<option value="${h.id}" ${i&&h.lane===hero.lane?'selected':''}>${h.name} · ${h.lane}</option>`).join('')
    return `<optgroup label="${i?'Enemies':'Allies'}">${choices}</optgroup>`
  }).reverse().join(''):heroes.filter(h=>h.id!==hero.id).map(h=>`<option value="${h.id}">${h.name}</option>`).join('')
  dialog.innerHTML=`<section class="attributes">
    <header><img src="${art(hero)}" alt=""><div><h2>${hero.name}</h2><small>${hero.role} · ${hero.lane}</small></div>
      <button aria-label="Close attributes">×</button></header>
    <section class="proficiencyTrack">
      ${emblem(total)}
      <div><b>Proficiency ${tier}</b> <small>${total}${target?' / '+target:' · Max'}</small>
        <progress aria-label="Progress to next badge" max="${target?target-start:1}" value="${target?total-start:1}"></progress>
      </div>
      <small>Win +${earned(0)}<br>Loss +${earned(1)}</small>
    </section>
    <div class="levelPicker">
      <output for="heroLevel"></output>
      <button aria-label="Previous level">−</button>
      <input type="range" min="1" max="15" value="1" id="heroLevel" aria-label="Hero level" autofocus>
      <button aria-label="Next level">+</button>
      <button class="maxLevel">Max</button>
    </div>
    <div class="comparePicker"><label for="compareHero">Compare with</label>
      <select id="compareHero" aria-label="Compare with"><option value="">Single hero</option>
        ${options}
      </select>
      <select id="gearCount" aria-label="Planned equipment slots">
        ${Array.from({length:7},(_,n)=>`<option value="${n}">Gear · ${n}</option>`).join('')}
      </select>
      <button id="compareSkills" aria-pressed="false">Skills</button>
    </div>
    <div class="gearPair" hidden></div>
    <div class="matchupSkills" tabindex="0" hidden>
      <nav aria-label="Compare skills">
        <button value="passive">Passive</button><button value="0">I</button><button value="1">II</button>
        <button value="2">III</button><button value="3">IV</button><button value="common">Common</button>
      </nav>
      <div class="skillPair" aria-live="polite"></div>
      <small>Planned ranks with Arcana · Before equipment and defenses</small>
    </div>
    <div class="attributeScroll">
      <table><thead><tr></tr></thead><tbody></tbody></table>
      <small>Before equipment and temporary effects</small>
    </div>
  </section>`
  const $=s=>dialog.querySelector(s),slider=$('input')
  const [prev,next,max]=dialog.querySelectorAll('.levelPicker button')
  const panel=$('.matchupSkills'),toggle=$('#compareSkills')
  const renderSkills=matchupSkills(panel,draft)
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden
    $('.attributes').classList.toggle('showSkills',!panel.hidden)
    toggle.setAttribute('aria-pressed',String(!panel.hidden))
    toggle.textContent=panel.hidden?'Skills':'Stats'
    update()
  }
  function update(){
    const level=slider.valueAsNumber
    const rival=candidates.find(h=>h.id===Number($('#compareHero').value))
    const count=Number($('#gearCount').value)
    const a=levelUnit(hero,settings,level,count,draft?.playerSpell||spellFor(hero,settings))
    const other=draft&&rival?botPreview(rival,draft.botLoadouts):settings
    const b=rival&&levelUnit(rival,other,level,count,draft?selectedSpell(rival,draft.botSpells):spellFor(rival,settings))
    const pair=[a,b].filter(Boolean)
    const gear=$('.gearPair')
    gear.hidden=!count
    gear.innerHTML=count?pair.map(equipment).join(''):''
    $('.attributes').classList.toggle('showGear',!!count)
    const bot=draft&&rival
    const spells=bot?`<tr class="matchSpells"><th scope="row">Common skill</th>${spellCell(a)}${spellCell(b)}</tr>`:''
    $('output').textContent='Lv. '+level
    prev.disabled=level===1;max.disabled=next.disabled=level===15
    panel.querySelector('small').textContent=count?'Planned gear and Arcana · Before enemy defenses':'Planned ranks with Arcana · Before equipment and defenses'
    if(!panel.hidden)return renderSkills(pair)
    const rested=pair.some(restedBonus)
    const left=stats(a,rested),right=b&&stats(b,rested)
    const side=bot&&(draft.teams[1].includes(rival)?'Enemy':'Ally')
    const heading=(h,label)=>`<th><img alt="" src="${art(h)}">${h.name}${bot?`<small>${label}</small>`:''}</th>`
    $('table').classList.toggle('comparing',!!rival)
    $('thead tr').innerHTML='<th>Attribute</th>'+(rival?heading(hero,'You')+heading(rival,side):'<th>Base</th><th>'+(count||rested||wingPassive(a)?'Bonus':'Arcana')+'</th><th>Total</th>')
    const names=new Set([...left.keys(),...right?.keys()??[]])
    $('tbody').innerHTML=spells+Array.from(names,name=>{
      const a=left.get(name)
      const cells=right?compareRow(name,a,right.get(name)):
        `<td>${display(a.value)+a.suffix}</td><td>${a.bonus?'+'+display(a.bonus)+a.suffix:'—'}</td>
        <td>${display(a.total)+a.suffix}</td>`
      return `<tr><th scope="row">${name}</th>${cells}</tr>`
    }).join('')
    const page=bot&&presetName(b.arcana)
    const botPage=bot&&(page===recommendedPage(rival)?'recommended':page||'custom')
    $('.attributeScroll > small').textContent=(bot?'Your Arcana and '+botPage+' bot Arcana · ':rival?'Includes each hero’s Arcana · ':'')+(count?'Planned items · No hunt stacks or temporary effects':'Before equipment and temporary effects')
  }
  $('#gearCount').onchange=update
  $('#compareHero').onchange=()=>{update();$('.attributeScroll').scrollTop=0}
  slider.oninput=update
  prev.onclick=()=>{slider.stepDown();update()}
  next.onclick=()=>{slider.stepUp();update()}
  max.onclick=()=>{slider.value=15;update()}
  $('header button').onclick=()=>dialog.close()
  update()
  dialog.showModal()
}
