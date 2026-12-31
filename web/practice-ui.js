import {typedKey} from './match-keys.js'
import {spiritPractice} from './spirit-practice-ui.js'
import {art,heroes} from './heroes.js'
import {spellFor} from './loadouts.js'
import {actionIcon} from './action-icon.js'
import {layerName} from './recap-ui.js'
import {immunityNames} from './recap.js'
import {commonSkills,canTeleport,selectedSpell} from './common.js'
import {bindSpellChoice} from './spellbook.js'
import {maxLevel} from './skill-order.js'
import {practiceCommand,practiceTeleport,comboDps,comboGap,recentHitLimit,targetVisionSeconds,targetLineup,targetSpots,canPlaceTargets} from './practice.js'
import {enemyCastMenu} from './practice-cast-ui.js'
import {riverPractice} from './river-practice-ui.js'
import {bindCampGuide} from './camp-guide.js'
import {showCombos} from './combo-ui.js'
import {startCombo} from './skill-combos.js'

export function chooseOpponent(dialog,pick,spell,launch,change){
  const roster=change?.reserved?heroes.filter(h=>!change.reserved.includes(h.id)):heroes
  let chosen=change?roster.find(h=>h.id===pick.id):roster.find(h=>h.lane===pick.lane&&h.id!==pick.id)||roster[0]
  const enemy=change?.team===1
  const heading=enemy?'Change enemy':change?'Change hero':'Choose opponent'
  dialog.innerHTML=`<section class="practicePicker">
    <header><img src="${art(pick)}" alt=""><div><h2>${enemy?'Enemy':'Practice'} · ${pick.name}</h2>
    <small>${change?'The new hero keeps the level and gold, gets a full equipment refund and starts at full HP.':'Both heroes start at level 4 in Mid Lane. Practice won’t affect your record.'}</small></div></header>
    <div class="practiceOptions"><strong>${heading}</strong><span class="spellChoice"><button><img alt=""></button><select aria-label="Common skill">
      ${Object.entries(commonSkills).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}
    </select></span></div>
    <div class="opponents" role="group" aria-label="${change&&!enemy?'Your hero':'Opponent'}">${roster.map(h=>`<button value="${h.id}"><img src="${art(h)}" alt="">${h.name}</button>`).join('')}</div>
    <footer><span class="opponentName"></span><button>Cancel</button><button class="gold"><img src="assets/practice-dark.png" alt="">${change?heading:'Start practice'}</button></footer>
  </section>`
  const menu=dialog.firstElementChild
  const start=menu.querySelector('.gold')
  const options=menu.querySelectorAll('.opponents button')
  const common=menu.querySelector('select')
  function select(h){
    if(change&&h.id!==chosen.id){
      common.value=h.id===pick.id?spell:enemy?selectedSpell(h,change.botSpells):spellFor(h,change.settings)
      common.onchange()
    }
    chosen=h
    start.disabled=!!change&&pick.id===h.id
    start.setAttribute('aria-label',(enemy?'Change enemy to ':change?'Change to ':'Start practice against ')+h.name)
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
  if(active.autofocus)active.scrollIntoView({block:'nearest'})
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
        ${g.heroes.slice(0,2).map((u,i)=>`<label><input type="radio" name="trainee" value="${i}" aria-keyshortcuts="${i?'E':'Y'}">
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
  const live=c&&!c.finished&&c.sourceLife===g.player.life&&g.time-c.end<comboGap&&
    g.heroes.some(u=>u.team&&c.targets.get(u.hero.id)?.life===u.life)
  const text=live?comboDps(c)+' DPS':''
  if(label.textContent!==text)label.textContent=text
}

const amount=n=>Math.round(n).toLocaleString('en-US')
const damageTypes=['Physical','Magic','True']
function damageBar(split,total){
  const label=split.map((n,i)=>damageTypes[i]+' '+amount(n)).join(', ')
  const segments=split.map(n=>`<i style="width:${100*n/total}%"></i>`).join('')
  return `<div class="splitBar" role="img" aria-label="${label}">${segments}</div>`
}

function detailRows(runs,row,group){
  // Keep matching actions on the same row, even when the first hit or
  // the hero changes. New actions from the previous run follow the latest.
  const labels=new Map()
  for(const c of runs)if(c){
    const hero=heroes.find(h=>h.id===c.heroId)
    for(const key of c[group].keys()){
      if(labels.has(key))continue
      if(group==='targets'){
        const target=heroes.find(h=>h.id===key)
        labels.set(key,`<img src="${art(target)}" alt="">${target.name}`)
      }else labels.set(key,actionIcon(hero,key)+key)
    }
  }
  return [...labels].map(([key,label])=>row(`<span>${label}</span>`,c=>{
    const a=c[group].get(key)
    if(!a)return '—'
    const hits=a.hits+(a.hits===1?' hit':' hits')+(a.crits?' · '+a.crits+' crit':'')
    return `<strong>${amount(a.total)}</strong> · ${Math.round(100*a.total/c.total)}%
      <small>${hits}</small>${damageBar(a.split,c.total)}`
  })).join('')
}

function damageTable(g,group){
  const {combo,previous}=g.practice
  const runs=[combo,previous]
  const row=(title,read)=>`<tr><th scope="row">${title}</th>${runs.map(c=>`<td>${c?read(c):'—'}</td>`).join('')}</tr>`
  const showSource=runs.some(c=>c&&c.heroId!==g.player.hero.id)
  const grouped=runs.some(c=>c?.targets.size>1)
  const showTarget=grouped||runs.some(c=>c&&c.opponent!==g.heroes[1].hero.name)
  const column=(c,i)=>{
    const source=c&&showSource?c.hero:''
    const target=c&&showTarget?(c.targets.size>1?c.targets.size+' targets':'vs '+c.opponent):''
    const label=[source,target].filter(Boolean).join(' ')
    return `<th scope="col">${i?'Previous':'Latest'}${label?`<small>${label}</small>`:''}</th>`
  }
  return `<thead><tr><th scope="col">${group==='targets'?'Target':group?'Action':'Combo'}</th>${runs.map(column).join('')}</tr></thead>
    <tbody>${group?detailRows(runs,row,group):`
      ${row('Total',c=>amount(c.total))}
      ${row('DPS',c=>amount(comboDps(c)))}
      ${row('Duration',c=>(c.end-c.start).toFixed(2)+' s')}
      ${row('Hits',c=>c.hits)}
      ${damageTypes.map((name,i)=>row(`<span class="damageKey${i}">${name}</span>`,c=>amount(c.split[i]))).join('')}
      ${row('Damage mix',c=>damageBar(c.split,c.total))}`}
    </tbody>`
}

function hitHistory(){
  return `<section class="practiceHits" hidden>
    <div><button id="backDamage">‹ Combo</button><h3>Recent hits</h3>
      <div role="group" aria-label="Filter recent hits">
        <button data-hits="all">All</button><button data-hits="dealt">Dealt</button><button data-hits="taken">Taken</button>
      </div>
    </div>
    <output></output>
    <div class="practiceTimeline" tabindex="0" role="region" aria-label="Newest hits first">
      <table><thead><tr><th>Time</th><th>Attack</th><th>Protection</th><th>HP lost</th></tr></thead><tbody></tbody></table>
    </div>
    <small>Last ${recentHitLimit} visible hero hits. Totals use unrounded values. Only HP lost counts toward DPS.</small>
  </section>`
}

function bindHitHistory(report,g){
  const history=report.querySelector('.practiceHits'),combo=report.querySelector('.practiceDamage')
  const open=report.querySelector('#recentHits'),back=history.querySelector('#backDamage')
  const filters=history.querySelectorAll('[data-hits]'),scroll=history.querySelector('.practiceTimeline')
  const points=n=>n>0&&n<.5?'&lt;1':amount(n)
  function show(key){
    const hits=g.practice.recentHits.filter(h=>key==='all'||h.dealt===(key==='dealt'))
    let absorbed=0,lost=0,blocked=0
    const rows=hits.reverse().map(h=>{
      const from=heroes.find(v=>v.id===h.from),to=heroes.find(v=>v.id===h.to)
      const mirror=h.from===h.to
      const sender=mirror&&h.dealt?'You':from.name,receiver=mirror&&!h.dealt?'You':to.name
      const defenses=Object.entries(h.layers||{}).map(([layer,value])=>{
        absorbed+=value
        return `<span>${layerName(layer,to)} <b>${points(value)}</b></span>`
      })
      if(h.result==='destiny')defenses.push('<span class="save">Destiny · 1 HP</span>')
      else if(h.result){
        blocked++
        defenses.push(`<span>${h.result==='guard'?'Invincible':immunityNames[h.result]} <b>Blocked</b></span>`)
      }
      lost+=h.hp
      const stamp=Math.floor((h.at+1e-8)*100)
      const time=[Math.floor(stamp/6000),Math.floor(stamp/100)%60].map(n=>String(n).padStart(2,'0')).join(':')
      return `<tr>
        <td>${time}<small>.${String(stamp%100).padStart(2,'0')}</small></td>
        <th scope="row"><div>${actionIcon(from,h.cause)}<span>${h.cause}
          <small class="${h.dealt?'dealt':'taken'}">${sender} → ${receiver}</small></span></div></th>
        <td>${defenses.join('')||'—'}</td>
        <td>${h.hp?`<b>${points(h.hp)}</b><small>${damageTypes[h.type]}${h.critical?' · Crit':''}</small>`:'—'}</td>
      </tr>`
    })
    history.querySelector('tbody').innerHTML=rows.join('')||'<tr><td colspan="4">No hits in this direction yet.</td></tr>'
    history.querySelector('output').textContent=hits.length+(hits.length===1?' hit':' hits')+' · '+amount(lost)+' HP lost · '+amount(absorbed)+' absorbed · '+blocked+' blocked'
    for(const b of filters)b.setAttribute('aria-pressed',b.dataset.hits===key)
    scroll.scrollTop=0
  }
  for(const b of filters)b.onclick=()=>show(b.dataset.hits)
  open.onclick=()=>{
    show('all')
    combo.hidden=true
    history.hidden=false
    back.focus()
  }
  back.onclick=()=>{
    history.hidden=true
    history.querySelector('tbody').replaceChildren()
    history.querySelector('output').textContent=''
    combo.hidden=false
    open.focus()
  }
}

function damageReport(g){
  const grouped=g.heroes.length>2||[g.practice.combo,g.practice.previous].some(c=>c?.targets.size>1)
  const disabled=g.practice.combo?'':'disabled'
  const empty=!g.practice.recentHits.length
  return `<div id="damageStats" hidden><section class="practiceDamage">
    <h3>Combo damage<button id="recentHits" ${empty?'disabled':''}>Recent hits ›</button></h3>
    <table>${damageTable(g,false)}</table>
    <div><small>Only HP lost counts. Wait ${comboGap} seconds between combos. DPS uses at least one second.</small>
      <small class="actionKey" hidden>${damageTypes.map((name,i)=>`<span class="damageKey${i}">${name}</span>`).join('')}</small>
      <button id="actionDamage" ${disabled}>By action</button>
      ${grouped?`<button id="targetDamage" ${disabled}>By target</button>`:''}
      <button data-action="resetDamage" ${empty?disabled:''}>Reset</button></div>
  </section>${hitHistory()}</div>`
}

function practiceTargets(dialog,g,actions){
  const lineup=targetLineup(g),ready=canPlaceTargets(g)
  function preview(key){
    const [cx,cy]=key==='arc'?[49.6,51.15]:[52,48]
    return targetSpots[key].map(([x,y],j)=>`<img src="${art(lineup[j])}" alt="" style="left:${50+(x-cx)*14}%;top:${50+(y-cy)*14}%">`).join('')
  }
  const moves=[['still','Still'],['strafe','Strafe'],['advance','In & out']]
  let motion=g.practice.patrol?.motion??'still'
  const cards=[['pair','Pair',g.player.hero.id===169?'Center and rim':g.player.hero.id===112?'Reveal both':g.player.hero.id===106?'Launch both':g.player.hero.id===110?'Slow both':'Split the gap'],['triangle','Triangle','Catch all three'],['line','Line','Pierce the row'],
    ['arc','Arc',g.player.hero.id===105?'Launch two heroes':'Sweep up close'],['solo','Solo','Track one hero']]
  dialog.innerHTML=`<section class="practicePanel targetPractice">
    <header><img src="assets/practice-light.png" alt=""><h2>Mid Lane targets</h2></header>
    <nav aria-label="Target movement" aria-keyshortcuts="M">
      ${moves.map(([key,label])=>`<button data-motion="${key}" aria-pressed="${motion===key}">${label}</button>`).join('')}
    </nav>
    <p>Choose a formation to restore heroes and skills. Enemy AI pauses.</p>
    <div role="group" aria-label="Place targets">${cards.map(([key,name,tip],i)=>`
      <button data-formation="${key}" aria-keyshortcuts="${i+1}" ${ready?'':'disabled'}
        ${g.practice.formation===key?'aria-current="true"':''}>
        <span class="targetPreview" aria-hidden="true">
          ${preview(key)}
        </span><b data-key="${i+1}">${name}</b><small>${tip}</small>
      </button>`).join('')}</div>
    <p role="status">${ready?'Settings → Skills · Group aim '+(g.settings.groupAim?'on':'off')+' · Lead '+(g.settings.leadAim?'on':'off'):'Wait for casts and control effects to end.'}</p>
    <footer><button id="targetBack">Back</button><button data-formation="clear" ${g.practice.formation?'':'disabled'}>${g.heroes.length>2?'Clear extras':'Clear target'}</button></footer>
  </section>`
  const panel=dialog.firstElementChild
  const buttons=panel.querySelectorAll('[data-formation]')
  const modes=panel.querySelectorAll('[data-motion]')
  panel.dataset.movement=motion
  for(const b of modes)b.onclick=()=>{
    panel.dataset.movement=motion=b.dataset.motion
    for(const option of modes)option.setAttribute('aria-pressed',String(option===b))
  }
  for(const b of buttons)b.onclick=()=>actions.targets(b.dataset.formation,motion)
  const back=panel.querySelector('#targetBack')
  back.onclick=()=>{
    practicePanel(dialog,g,actions)
    dialog.querySelector('[data-targets]').focus()
  }
  panel.onkeydown=e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    const key=typedKey(e,g.settings)
    if(key==='m'){
      e.preventDefault()
      e.stopPropagation()
      const next=modes[(moves.findIndex(([key])=>key===motion)+1)%moves.length]
      next.click()
      next.focus()
    }else if(/^[12345]$/.test(key)){
      e.preventDefault()
      e.stopPropagation()
      buttons[Number(key)-1].click()
    }
  }
  dialog.scrollTop=0
  const active=panel.querySelector('[aria-current]')??buttons[0]
  const focus=ready?active:back
  focus.focus({preventScroll:true})
}

const speeds=[0,.25,.5,1,2]
const speedLabels=['Step','¼×','½×','1×','2×']

export function practiceClock(training,step,speed){
  step.hidden=speed!==0
  const label=speedLabels[speeds.indexOf(speed)]
  training.querySelector('b').textContent=speed&&speed!==1?label:''
  training.setAttribute('aria-label','Practice controls'+(speed===1?'':' · '+label))
}

function speedPicker(panel,state){
  const row=panel.querySelector('.practiceSpeed')
  const buttons=[...row.querySelectorAll('button')]
  function choose(speed){
    state.speed=speed
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',speeds[i]===speed))
    row.querySelector('small').hidden=speed!==0
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(speeds[i]))
  choose(state.speed)
}

export function practicePanel(dialog,g,actions){
  const {resume,again,leave,mini}=actions
  const state=g.practice
  dialog.innerHTML=`<section class="practicePanel">
    <header><img src="assets/practice-light.png" alt=""><h2>Practice</h2><button id="comboToggle" aria-keyshortcuts="K" title="Skill combos (K)" aria-haspopup="dialog">Combos</button><button id="enemyCast" title="Enemy cast (C)" aria-label="Enemy cast" aria-keyshortcuts="C">Enemy cast</button><button id="damageToggle" aria-expanded="false" aria-controls="damageStats">Damage</button><button id="practiceTeleport"><img src="assets/skills/common-teleport.png" alt="">Teleport</button></header>
    ${damageReport(g)}
    <div class="practiceCommands">
    <div class="practiceSpeed" role="group" aria-label="Practice speed">
      <strong>Speed</strong>
      ${speeds.map((rate,i)=>`<button type="button" aria-keyshortcuts="${i+1}" aria-label="${rate?rate+'× speed':'Step one tick at a time'}" title="${speedLabels[i]} (${i+1})">${speedLabels[i]}</button>`).join('')}
      <small hidden>Tap Step or press <kbd>.</kbd> to advance 1/30 s.</small>
    </div>
    <div class="practiceSwitches">
      <button data-action="ai" aria-label="Enemy AI"><span>Enemy </span>AI</button>
      <button data-action="waves" aria-label="Minion waves"><span>Minion </span>waves</button>
      <button data-targets aria-keyshortcuts="T" title="Mid Lane targets (T)">Targets</button>
      <button data-jungle aria-label="Jungle map">Jungle<span> map</span></button>
      <button data-river aria-keyshortcuts="R" title="River bosses (R)">Bosses</button>
      <button data-spirits aria-keyshortcuts="V" title="Vision Spirit (V)">Spirits</button>
    </div>
    <div class="trainees">${g.heroes.slice(0,2).map((u,i)=>`<section aria-label="${i?'Enemy':'Your hero'}">
      <div><img alt="" src="${art(u.hero)}"><div><b>${i?'Enemy':'You'} · ${u.hero.name}</b><small></small>
        <button class="changePick" id="${i?'changeEnemy':'changeHero'}" title="${i?'Change enemy (E)':'Change hero (H)'}"
          aria-keyshortcuts="${i?'E':'H'}" aria-label="Change ${i?'enemy':'hero'}">Change<span> ${i?'enemy':'hero'}</span> ›</button></div></div>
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
  speedPicker(panel,state)
  const cast=panel.querySelector('#enemyCast')
  cast.onclick=()=>enemyCastMenu(dialog,g,resume,()=>{
    practicePanel(dialog,g,actions)
    dialog.querySelector('#enemyCast').focus()
  })
  panel.querySelector('#comboToggle').onclick=()=>showCombos(g.player.hero,g.settings,actions.desktop(),{
    practice:state,
    begin:({tier,repeat})=>{startCombo(g,tier,repeat);resume()},
    stop:()=>{state.drill=null;resume()}
  })
  const sides=[...panel.querySelectorAll('.trainees section')]
  const toggle=panel.querySelector('#damageToggle')
  const report=panel.querySelector('#damageStats')
  bindHitHistory(report,g)
  const breakdown=report.querySelector('#actionDamage'),table=report.querySelector('table')
  const note=report.querySelector('div > small'),legend=report.querySelector('.actionKey')
  const victims=report.querySelector('#targetDamage')
  let section
  function showDamage(group){
    section=group
    table.classList.toggle('byAction',!!group)
    table.innerHTML=damageTable(g,group)
    breakdown.textContent=group==='actions'?'Summary':'By action'
    if(victims)victims.textContent=group==='targets'?'Summary':'By target'
    note.hidden=!!group
    legend.hidden=!group
  }
  breakdown.onclick=()=>showDamage(section==='actions'?null:'actions')
  if(victims)victims.onclick=()=>showDamage(section==='targets'?null:'targets')
  toggle.onclick=()=>{
    report.hidden=!report.hidden
    panel.querySelector('.practiceCommands').hidden=!report.hidden
    toggle.setAttribute('aria-expanded',String(!report.hidden))
    toggle.textContent=report.hidden?'Damage':'Commands'
  }
  const jump=panel.querySelector('#practiceTeleport')
  const jungle=panel.querySelector('[data-jungle]')
  panel.querySelector('[data-targets]').onclick=()=>practiceTargets(dialog,g,actions)
  bindCampGuide(jungle,g,resume)
  panel.querySelector('[data-spirits]').onclick=()=>spiritPractice(dialog,g,resume)
  panel.querySelector('[data-river]').onclick=()=>riverPractice(dialog,g,resume)
  jungle.setAttribute('aria-keyshortcuts','J')
  sides.forEach((side,team)=>{
    const change=side.querySelector('.changePick'),u=g.heroes[team]
    change.onclick=()=>chooseOpponent(dialog,u.hero,u.common,(_,hero,spell)=>actions.change(hero,spell,team),{
      reserved:team?g.heroes.slice(2).map(u=>u.hero.id):null,
      team,settings:g.settings,botSpells:state.botSpells,opponent:g.heroes[1-team].hero.id,
      back:()=>{practicePanel(dialog,g,actions);dialog.querySelector('#'+change.id).focus()}
    })
  })
  function render(){
    cast.classList.toggle('running',!!state.enemyCast)
    jump.disabled=!g.heroes.slice(0,2).some(u=>canTeleport(g,u))
    jump.title=jump.disabled?(g.player.hp?'Wait for actions and control effects to end':'Revive first'):''
    panel.querySelector('[data-action=ai]').setAttribute('aria-pressed',state.ai)
    panel.querySelector('[data-action=waves]').setAttribute('aria-pressed',Number.isFinite(g.wave))
    sides.forEach((side,i)=>{
      const u=g.heroes[i],button=action=>side.querySelector('[data-action='+action+']')
      side.querySelector('small').textContent='Lv. '+u.level+' · '+Math.floor(u.gold)+' gold'
      const restore=button('restore')
      restore.innerHTML=u.hp?'Restore<span> HP, MP &amp; skills</span>':'Revive now'
      restore.title=restore.textContent
      button('level').disabled=button('max').disabled=u.level>=maxLevel
      for(const k of ['guard','unlimited'])button(k).setAttribute('aria-pressed',state[k].has(u))
    })
  }
  panel.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
    const target=b.closest('.trainees section')
    practiceCommand(g,target?g.heroes[sides.indexOf(target)]:g.player,b.dataset.action)
    if(b.dataset.action==='resetDamage'){
      showDamage()
      if(victims)victims.disabled=true
      b.disabled=breakdown.disabled=report.querySelector('#recentHits').disabled=true
      toggle.focus()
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
