import {art,heroes} from './heroes.js'
import {spellFor} from './loadouts.js'
import {commonSkills,canTeleport} from './common.js'
import {bindSpellChoice} from './spellbook.js'
import {maxLevel} from './skill-order.js'
import {practiceCommand,practiceTeleport,comboDps,comboGap,targetVisionSeconds} from './practice.js'
import {bindCampGuide} from './camp-guide.js'
import {showCombos} from './combo-ui.js'
import {startCombo} from './skill-combos.js'

export function chooseOpponent(dialog,pick,spell,launch,change){
  const roster=heroes
  let chosen=change?roster.find(h=>h.id===pick.id):roster.find(h=>h.lane===pick.lane&&h.id!==pick.id)||roster[0]
  const heading=change?'Change hero':'Choose opponent'
  dialog.innerHTML=`<section class="practicePicker">
    <header><img src="${art(pick)}" alt=""><div><h2>Practice · ${pick.name}</h2>
    <small>${change?'Keep your level and opponent. Equipment is refunded in full. Skills follow the new hero’s upgrade settings.':'Both heroes start at level 4 in Mid Lane. Practice won’t affect your record.'}</small></div></header>
    <div class="practiceOptions"><strong>${heading}</strong><span class="spellChoice"><button><img alt=""></button><select aria-label="Common skill">
      ${Object.entries(commonSkills).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}
    </select></span></div>
    <div class="opponents" role="group" aria-label="${change?'Your hero':'Opponent'}">${roster.map(h=>`<button value="${h.id}"><img src="${art(h)}" alt="">${h.name}</button>`).join('')}</div>
    <footer><span class="opponentName"></span><button>Cancel</button><button class="gold"><img src="assets/practice-dark.png" alt="">${change?heading:'Start practice'}</button></footer>
  </section>`
  const menu=dialog.firstElementChild
  const start=menu.querySelector('.gold')
  const options=menu.querySelectorAll('.opponents button')
  const common=menu.querySelector('select')
  function select(h){
    if(change&&h.id!==chosen.id){
      common.value=spellFor(h,change.settings)
      common.onchange()
    }
    chosen=h
    start.disabled=!!change&&pick.id===h.id
    start.setAttribute('aria-label',(change?'Change to ':'Start practice against ')+h.name)
    menu.querySelector('.opponentName').textContent=h.name+(h.id===(change?change.opponent:pick.id)?' · Mirror':'')
    options.forEach(b=>{
      const chosen=b.value===String(h.id)
      b.setAttribute('aria-pressed',chosen)
      b.tabIndex=chosen?0:-1
    })
  }
  options.forEach((b,i)=>b.onclick=()=>select(roster[i]))
  select(chosen)
  const grid=menu.querySelector('.opponents')
  grid.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat)start.click()
      return
    }
    if(e.key.toLowerCase()==='g'&&!e.shiftKey){common.focus();return}
    const i=roster.indexOf(chosen)
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-columns,ArrowDown:i+columns,Home:0,End:roster.length-1}[e.key]
    if(next==null)return
    e.preventDefault()
    if(!roster[next])return
    options[next].click()
    options[next].focus({preventScroll:true})
    options[next].scrollIntoView({block:'nearest'})
  }
  const active=options[roster.indexOf(chosen)]
  if(matchMedia('(pointer:fine)').matches)active.autofocus=true
  common.value=spell
  common.onchange=bindSpellChoice(menu,common)
  common.onchange()
  menu.querySelector('footer button').onclick=change?.back||(()=>dialog.close())
  start.onclick=()=>launch(start,chosen,common.value)
  if(!dialog.open)dialog.showModal()
  else if(active.autofocus)active.focus({preventScroll:true})
  dialog.scrollTop=0
}

function practiceMap(dialog,g,mini,resume,back){
  dialog.innerHTML=`<section class="practiceMap">
    <div class="destination">
      <canvas tabindex="0" width="480" height="480" aria-label="Teleport destination. Move with arrow keys and press Enter."></canvas>
      <img hidden src="assets/map-ring-yellow.png" alt="">
    </div>
    <aside>
      <h2>Teleport</h2>
      <div class="teleportHero" role="group" aria-label="Move hero">
        ${g.heroes.map((u,i)=>`<label><input type="radio" name="trainee" value="${i}" aria-keyshortcuts="${i?'E':'Y'}">
          <i style="background-image:url('${art(u.hero)}')"></i>${i?'Enemy':'You'}</label>`).join('')}
      </div>
      <label class="targetVision" hidden><input type="checkbox" checked> Scout landing for ${targetVisionSeconds}s</label>
      <p role="status">Choose a spot on the map.</p>
      <small>Y / E to select · Arrows to aim · Enter to go</small>
      <button>Back</button>
    </aside>
  </section>`
  const map=dialog.querySelector('canvas'),cursor=dialog.querySelector('img')
  const choices=[...dialog.querySelectorAll('[name=trainee]')]
  const scout=dialog.querySelector('.targetVision input'),status=dialog.querySelector('p')
  map.getContext('2d').drawImage(mini,0,0,map.width,map.height)
  let x,y,u
  function select(i){
    u=g.heroes[i]
    choices[i].checked=true
    scout.parentElement.hidden=i===0
    x=u.x;y=u.y
    status.textContent='Move '+u.hero.name+' to open ground.'
    cursor.hidden=true
    map.focus({preventScroll:true})
  }
  choices.forEach((radio,i)=>{
    radio.disabled=!canTeleport(g,g.heroes[i])
    radio.onchange=()=>select(i)
  })
  dialog.firstElementChild.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const i=['y','e'].indexOf(e.key.toLowerCase())
    if(i<0||choices[i].disabled)return
    e.preventDefault()
    select(i)
  }
  function go(){
    if(practiceTeleport(g,x,y,u,scout.checked))resume(true)
    else status.textContent='Choose open ground.'
  }
  map.onclick=e=>{
    const box=map.getBoundingClientRect()
    x=100*(e.clientX-box.left)/box.width
    y=100*(e.clientY-box.top)/box.height
    cursor.hidden=true
    go()
  }
  map.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();go();return}
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(!delta)return
    e.preventDefault()
    const shift=(n,d)=>Math.min(99,Math.max(1,n+d*(e.shiftKey?8:2)))
    x=shift(x,delta[0])
    y=shift(y,delta[1])
    cursor.hidden=false
    cursor.style.left=x+'%'
    cursor.style.top=y+'%'
  }
  dialog.querySelector('button').onclick=back
  dialog.scrollTop=0
  select(choices[0].disabled?1:0)
}

export function updatePracticeDps(label,g){
  const c=g.practice.combo
  const text=c&&c.sourceLife===g.player.life&&g.time-c.end<comboGap?comboDps(c)+' DPS':''
  if(label.textContent!==text)label.textContent=text
}

function damageReport(g){
  const {combo,previous}=g.practice
  const runs=[combo,previous]
  const amount=n=>Math.round(n).toLocaleString('en-US')
  const row=(title,read)=>`<tr><th scope="row">${title}</th>${runs.map(c=>`<td>${c?read(c):'—'}</td>`).join('')}</tr>`
  return `<section class="practiceDamage" id="damageStats" hidden>
    <h3>Your damage to ${g.heroes[1].hero.name}</h3>
    <table>
      <thead><tr><th scope="col">Combo</th>${runs.map((c,i)=>`<th scope="col">${i?'Previous':'Latest'}${c&&previous&&combo.hero!==previous.hero?`<small>${c.hero}</small>`:''}</th>`).join('')}</tr></thead>
      <tbody>
        ${row('Total',c=>amount(c.total))}
        ${row('DPS',c=>amount(comboDps(c)))}
        ${row('Duration',c=>(c.end-c.start).toFixed(2)+' s')}
        ${row('Hits',c=>c.hits)}
        ${['Physical','Magic','True'].map((name,i)=>row(name,c=>amount(c.split[i]))).join('')}
        ${row('Damage mix',c=>`<div class="splitBar">${c.split.map(n=>`<i style="width:${100*n/c.total}%"></i>`).join('')}</div>`)}
      </tbody>
    </table>
    <div><small>Only HP lost counts. Wait ${comboGap} seconds between combos. DPS uses at least one second.</small>
    <button data-action="resetDamage" ${combo?'':'disabled'}>Reset</button></div>
  </section>`
}

export function practicePanel(dialog,g,actions){
  const {resume,again,leave,mini}=actions
  const state=g.practice
  dialog.innerHTML=`<section class="practicePanel">
    <header><img src="assets/practice-light.png" alt=""><h2>Practice</h2><button id="comboToggle" aria-keyshortcuts="K" title="Skill combos (K)" aria-haspopup="dialog">Combos</button><button id="damageToggle" aria-expanded="false" aria-controls="damageStats">Damage</button><button id="practiceTeleport"><img src="assets/skills/common-teleport.png" alt="">Teleport</button></header>
    ${damageReport(g)}
    <div class="practiceCommands">
    <div class="practiceSwitches"><button data-action="ai">Enemy AI</button><button data-action="waves">Minion waves</button><button data-jungle>Jungle map</button></div>
    <div class="trainees">${g.heroes.map((u,i)=>`<section aria-label="${i?'Enemy':'Your hero'}">
      <div><img alt="" src="${art(u.hero)}"><div><b>${i?'Enemy':'You'} · ${u.hero.name}</b><small></small>
        ${i?'':'<button id="changeHero" title="Change hero (H)" aria-keyshortcuts="H">Change hero ›</button>'}</div></div>
      <button data-action="level">Level +1</button>
      <button data-action="max">Max level</button>
      <button data-action="gold">+10,000 gold</button>
      <button data-action="restore"></button>
      <button data-action="guard">Invincible</button>
      <button data-action="unlimited">No cooldown</button>
    </section>`).join('')}</div>
    </div>
    <footer><button id="leave">Heroes</button><button id="replay">Restart</button><button id="resume" class="gold" autofocus>Resume</button></footer>
  </section>`
  const panel=dialog.firstElementChild
  panel.querySelector('#comboToggle').onclick=()=>showCombos(g.player.hero,g.settings,actions.desktop(),{
    practice:state,
    begin:({tier,repeat})=>{startCombo(g,tier,repeat);resume()},
    stop:()=>{state.drill=null;resume()}
  })
  const sides=[...panel.querySelectorAll('.trainees section')]
  const toggle=panel.querySelector('#damageToggle')
  const report=panel.querySelector('#damageStats')
  toggle.onclick=()=>{
    report.hidden=!report.hidden
    panel.querySelector('.practiceCommands').hidden=!report.hidden
    toggle.setAttribute('aria-expanded',String(!report.hidden))
    toggle.textContent=report.hidden?'Damage':'Commands'
  }
  const jump=panel.querySelector('#practiceTeleport')
  const jungle=panel.querySelector('[data-jungle]')
  bindCampGuide(jungle,g,resume)
  jungle.setAttribute('aria-keyshortcuts','J')
  const change=panel.querySelector('#changeHero')
  change.onclick=()=>chooseOpponent(dialog,g.player.hero,g.player.common,(_,hero,spell)=>actions.change(hero,spell),{
    settings:g.settings,opponent:g.heroes[1].hero.id,
    back:()=>{practicePanel(dialog,g,actions);dialog.querySelector('#changeHero').focus()}
  })
  function render(){
    jump.disabled=!g.heroes.some(u=>canTeleport(g,u))
    jump.title=jump.disabled?(g.player.hp?'Wait for actions and control effects to end':'Revive first'):''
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
    if(b.dataset.action==='resetDamage'){
      for(const label of report.querySelectorAll('thead small'))label.remove()
      for(const cell of report.querySelectorAll('td'))cell.textContent='—'
      b.disabled=true
    }
    render()
  })
  jump.onclick=()=>practiceMap(dialog,g,mini,resume,()=>practicePanel(dialog,g,actions))
  panel.querySelector('#leave').onclick=leave
  panel.querySelector('#replay').onclick=again
  panel.querySelector('#resume').onclick=()=>resume()
  render()
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
