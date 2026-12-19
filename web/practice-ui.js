import {art,heroes} from './heroes.js'
import {commonSkills} from './common.js'
import {maxLevel} from './skill-order.js'
import {practiceCommand} from './practice.js'

export function chooseOpponent(dialog,pick,spell,launch){
  const roster=heroes
  let enemy=roster.find(h=>h.lane===pick.lane&&h.id!==pick.id)||roster[0]
  dialog.innerHTML=`<section class="practicePicker">
    <header><img src="${art(pick)}" alt=""><div><h2>Practice · ${pick.name}</h2>
    <small>Both heroes start at level 4 in Mid Lane. Practice won’t affect your record.</small></div></header>
    <div class="practiceOptions"><strong>Choose opponent</strong><label><img alt=""><select aria-label="Common skill">
      ${Object.entries(commonSkills).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}
    </select></label></div>
    <div class="opponents">${roster.map(h=>`<button value="${h.id}"><img src="${art(h)}" alt="">${h.name}</button>`).join('')}</div>
    <footer><span class="opponentName"></span><button>Cancel</button><button class="gold"><img src="assets/practice-dark.png" alt="">Start practice</button></footer>
  </section>`
  const menu=dialog.firstElementChild
  const start=menu.querySelector('.gold')
  const options=menu.querySelectorAll('.opponents button')
  function select(h){
    enemy=h
    start.setAttribute('aria-label','Start practice against '+h.name)
    menu.querySelector('.opponentName').textContent=h.name+(h.id===pick.id?' · Mirror':'')
    options.forEach(b=>b.setAttribute('aria-pressed',b.value===String(h.id)))
  }
  options.forEach((b,i)=>b.onclick=()=>select(roster[i]))
  select(enemy)
  const common=menu.querySelector('select')
  common.value=spell
  common.onchange=()=>menu.querySelector('label img').src='assets/skills/common-'+common.value+'.png'
  common.onchange()
  menu.querySelector('footer button').onclick=()=>dialog.close()
  start.onclick=()=>launch(start,enemy,common.value)
  dialog.showModal()
  dialog.scrollTop=0
}

export function practicePanel(dialog,g,{resume,again,leave}){
  const state=g.practice
  dialog.innerHTML=`<section class="practicePanel">
    <header><img src="assets/practice-light.png" alt=""><h2>Practice</h2><small>Paused · Mid Lane</small></header>
    <div class="practiceSwitches"><button data-action="ai">Enemy AI</button><button data-action="waves">Minion waves</button></div>
    <div class="trainees">${g.heroes.map((u,i)=>`<section aria-label="${i?'Enemy':'Your hero'}">
      <div><img alt="" src="${art(u.hero)}"><div><b>${i?'Enemy':'You'} · ${u.hero.name}</b><small></small></div></div>
      <button data-action="level">Level +1</button>
      <button data-action="max">Max level</button>
      <button data-action="gold">+10,000 gold</button>
      <button data-action="restore"></button>
      <button data-action="guard">Invincible</button>
      <button data-action="unlimited">No cooldown</button>
    </section>`).join('')}</div>
    <footer><button id="leave">Heroes</button><button id="replay">Restart</button><button id="resume" class="gold" autofocus>Resume</button></footer>
  </section>`
  const panel=dialog.firstElementChild
  const sides=[...panel.querySelectorAll('.trainees section')]
  function render(){
    panel.querySelector('[data-action=ai]').setAttribute('aria-pressed',state.ai)
    panel.querySelector('[data-action=waves]').setAttribute('aria-pressed',Number.isFinite(g.wave))
    sides.forEach((side,i)=>{
      const u=g.heroes[i],button=action=>side.querySelector('[data-action='+action+']')
      side.querySelector('small').textContent='Lv. '+u.level+' · '+Math.floor(u.gold)+' gold'
      button('restore').textContent=u.hp?'Restore HP, MP & skills':'Revive now'
      button('level').disabled=button('max').disabled=u.level>=maxLevel
      for(const k of ['guard','unlimited'])button(k).setAttribute('aria-pressed',state[k].has(u))
    })
  }
  panel.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
    const target=b.closest('.trainees section')
    practiceCommand(g,target?g.heroes[sides.indexOf(target)]:g.player,b.dataset.action)
    render()
  })
  panel.querySelector('#leave').onclick=leave
  panel.querySelector('#replay').onclick=again
  panel.querySelector('#resume').onclick=resume
  render()
  dialog.showModal()
  dialog.scrollTop=0
}
