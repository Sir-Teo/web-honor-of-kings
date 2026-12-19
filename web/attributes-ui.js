import {matchupSkills} from './matchup-skills.js'
import {heroTotals} from './history.js'
import {emblem,proficiency,earned} from './proficiency.js'
import {commonSkills,selectedSpell} from './common.js'
import {attributes} from './progression.js'
import {pageFor,bonuses,summary} from './arcana.js'
import {art,heroes} from './heroes.js'

const display=n=>String(+n.toFixed(2))
function stats(hero,pages,level){
  const {attack=0,health=0,armor=0,resist=0,speed=0,swift=0,...other}=bonuses(pageFor(hero,pages))
  const base=attributes(hero,level)
  const rows=new Map()
  function row(name,value,bonus=0,suffix=''){
    rows.set(name,{value,bonus,suffix,total:value+bonus})
  }
  row('Max HP',base.hp,Math.round(health))
  if(base.mana)row('Max mana',base.mana)
  row('Physical attack',base.atk,attack)
  row('Physical defense',base.armor,armor)
  row('Magic defense',base.resist,resist)
  row('Move speed',base.move,base.move*swift/100)
  row('Attack speed bonus',base.speed,speed,'%')
  for(const [label,value] of summary(other))row(label,0,parseFloat(value),value.endsWith('%')?'%':'')
  return rows
}

function compareRow(name,left,right){
  const suffix=(left||right).suffix
  function cell(a,b){
    if(!a&&name==='Max mana')return '<td>—</td>'
    const value=display(a?.total??0)
    const higher=+value>+display(b?.total??0)&&(b||name!=='Max mana')
    return `<td class="${higher?'higher':''}">${value+suffix}</td>`
  }
  return cell(left,right)+cell(right,left)
}

function spellCell(key){
  const spell=commonSkills[key]
  return `<td title="${spell.description}"><img src="assets/skills/common-${key}.png" alt="">${spell.name}<small>${spell.cd}s</small></td>`
}

export function showAttributes(dialog,hero,settings,draft){
  const pages=settings.arcana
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
      <button id="compareSkills" aria-pressed="false">Skills</button>
    </div>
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
  const renderSkills=matchupSkills(panel,hero,settings,draft)
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden
    $('.attributes').classList.toggle('showSkills',!panel.hidden)
    toggle.setAttribute('aria-pressed',String(!panel.hidden))
    toggle.textContent=panel.hidden?'Skills':'Stats'
    update()
  }
  function update(){
    const level=slider.valueAsNumber
    const rival=candidates.find(h=>h.id===Number($('select').value))
    const left=stats(hero,pages,level),right=rival&&stats(rival,draft?null:pages,level)
    const bot=draft&&rival
    const spells=bot?`<tr class="matchSpells"><th scope="row">Common skill</th>${spellCell(draft.playerSpell)}${spellCell(selectedSpell(rival,draft.botSpells))}</tr>`:''
    $('output').textContent='Lv. '+level
    prev.disabled=level===1;max.disabled=next.disabled=level===15
    if(!panel.hidden)return renderSkills(rival,level)
    const side=bot&&(draft.teams[1].includes(rival)?'Enemy':'Ally')
    const heading=(h,label)=>`<th><img alt="" src="${art(h)}">${h.name}${bot?`<small>${label}</small>`:''}</th>`
    $('table').classList.toggle('comparing',!!rival)
    $('thead tr').innerHTML='<th>Attribute</th>'+(rival?heading(hero,'You')+heading(rival,side):'<th>Base</th><th>Arcana</th><th>Total</th>')
    const names=new Set([...left.keys(),...right?.keys()??[]])
    $('tbody').innerHTML=spells+Array.from(names,name=>{
      const a=left.get(name)
      const cells=right?compareRow(name,a,right.get(name)):
        `<td>${display(a.value)+a.suffix}</td><td>${a.bonus?'+'+display(a.bonus)+a.suffix:'—'}</td>
        <td>${display(a.total)+a.suffix}</td>`
      return `<tr><th scope="row">${name}</th>${cells}</tr>`
    }).join('')
    $('.attributeScroll > small').textContent=(bot?'Your Arcana and recommended bot Arcana · ':rival?'Includes each hero’s Arcana · ':'')+'Before equipment and temporary effects'
  }
  $('select').onchange=()=>{update();$('.attributeScroll').scrollTop=0}
  slider.oninput=update
  prev.onclick=()=>{slider.stepDown();update()}
  next.onclick=()=>{slider.stepUp();update()}
  max.onclick=()=>{slider.value=15;update()}
  $('header button').onclick=()=>dialog.close()
  update()
  dialog.showModal()
}
