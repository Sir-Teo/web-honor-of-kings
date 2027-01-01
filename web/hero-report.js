import {rankCost} from './skill-mana.js'
import {awardPanel} from './awards.js'
import {showMvp} from './mvp.js'
import {art,heroes,skillIcon} from './heroes.js'
import {items,wealth,indexOf} from './equipment.js'
import {reportSkills} from './skill-preview.js'
import {rankTable} from './rank-table.js'
import {matchKeys} from './match-keys.js'
import {attributePanel} from './report-attributes.js'
import {arcana,bonuses,summary} from './arcana.js'
import {shadowInfo} from './gao.js'
import {passives,passiveIcon} from './passives.js'

const amount=n=>Math.floor(n).toLocaleString('en-US')
const types=['Physical','Magic','True']
const sum=a=>a.reduce((s,n)=>s+n,0)
const split=(u,v)=>u.damageTo?.[v.hero.id]||[0,0,0]
function duelRows(g,u,foes){
  let rows
  if(g.practice){
    const from=u.practiceFrom??{},current=foes.map(v=>v.hero)
    const past=heroes.filter(h=>!current.some(v=>v.id===h.id)&&(u.damageTo[h.id]||from[h.id]))
    rows=[...current,...past].map(hero=>({hero,out:u.damageTo[hero.id]||[0,0,0],incoming:from[hero.id]||[0,0,0]}))
  }else rows=foes.map(v=>({hero:v.hero,out:split(u,v),incoming:split(v,u)}))
  const total=key=>types.map((_,i)=>rows.reduce((s,row)=>s+row[key][i],0))
  return [{out:total('out'),incoming:total('incoming')},...rows]
}

function damagePanel(panel,g,u){
  const foes=g.heroes.filter(v=>v.team!==u.team)
  const recorded=u.damageTo&&foes.every(v=>v.damageTo)
  panel.innerHTML=`<div class="duels"></div><div class="heroTotals">
    <div class="damageSplit"></div>
    <dl>${['Kill participation','Structures','Ally healing','Gold'].map(k=>`<div><dt>${k}</dt><dd></dd></div>`).join('')}</dl>
  </div>`
  const fields=panel.querySelectorAll('dd')
  function totals(){
    const kills=g.score[u.team]
    const participation=kills?Math.round(100*(u.kills+u.assists)/kills):0
    const values=[participation+'%',amount(u.structureDamage),amount(u.healing),amount(wealth(u))]
    fields.forEach((field,i)=>{if(field.textContent!==values[i])field.textContent=values[i]})
  }
  totals()
  const list=panel.querySelector('.duels'),detail=panel.querySelector('.damageSplit')
  if(!recorded){
    list.innerHTML=`<p>Hero damage · ${amount(u.damage)}</p><p>Damage taken · ${amount(u.taken)}</p><small>This match was saved before opponent breakdowns were available.</small>`
    return
  }
  let rows=duelRows(g,u,foes),selected=0
  list.innerHTML='<div><span>Opponent</span><span>Dealt</span><span>Taken</span></div>'+rows.map(({hero,out,incoming})=>
    `<button><span>${hero?`<img src="${art(hero)}" alt="">${hero.name}`:'All enemies'}</span><span>${amount(sum(out))}</span><span>${amount(sum(incoming))}</span></button>`).join('')
  const buttons=[...list.querySelectorAll('button')]
  function select(i){
    selected=i
    const {hero,out,incoming}=rows[i]
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    const bar=values=>`<div class="splitBar">${values.map(n=>`<i style="width:${100*n/(sum(values)||1)}%"></i>`).join('')}</div>`
    detail.innerHTML=`<h3>${hero?.name||'All enemies'}</h3>
      <div><span>Damage type</span><span>Dealt</span><span>Taken</span></div>
      ${types.map((k,j)=>`<div><span><i></i>${k}</span><span>${amount(out[j])}</span><span>${amount(incoming[j])}</span></div>`).join('')}
      <div class="splitPair"><span>Dealt</span>${bar(out)}<span>Taken</span>${bar(incoming)}</div>`
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i))
  select(0)
  let dealt=u.damage,taken=u.taken
  return ()=>{
    totals()
    if(dealt===u.damage&&taken===u.taken)return
    dealt=u.damage
    taken=u.taken
    rows=duelRows(g,u,foes)
    buttons.forEach((button,i)=>{
      button.children[1].textContent=amount(sum(rows[i].out))
      button.children[2].textContent=amount(sum(rows[i].incoming))
    })
    select(selected)
  }
}

function addCopyButton(container,hero,bag,copyGear){
  if(!bag.length||!copyGear)return
  const button=document.createElement('button')
  button.className='copyButton'
  button.textContent='Copy build'
  button.onclick=()=>copyGear(hero,bag.slice(),message=>button.textContent=message)
  container.prepend(button)
}

function equipmentPanel(panel,u,slot,copyGear){
  const gear=u.bag.map(i=>items[i])
  panel.innerHTML=`<div class="heroGear">${gear.map(item=>`<button><img src="${item.icon}" alt="">${item.name}</button>`).join('')||'<p>No equipment purchased.</p>'}</div>
    <div class="gearInfo"></div>`
  const buttons=[...panel.querySelectorAll('button')]
  function choose(i){
    const item=gear[i]
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    panel.querySelector('.gearInfo').innerHTML=`<h3>${item.name}</h3>
      <small>${item.category} · ${amount(item.price)} gold</small><p>${item.note}</p>
      ${item.recipe.length?'<b>Components</b>':''}
      ${item.recipe.map(id=>{const part=items[indexOf(id)];return `<div><img src="${part.icon}" alt="">${part.name}<small>${amount(part.price)} gold</small></div>`}).join('')}`
    addCopyButton(panel.querySelector('.gearInfo'),u.hero,u.bag,copyGear)
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i))
  if(gear.length)choose(gear[slot]?slot:0)
}

function skillPanel(panel,u,settings,expanded){
  const h=u.hero,[name,text]=passives[h.id],{skills,passive,spell}=reportSkills(u)
  const keys=matchKeys(settings).skills+'T'
  const row=(icon,title,info,desc,extra='')=>`<span class="reportSkillIcon"><i>${icon}</i></span>
    <span><strong>${title}</strong><small>${info}</small></span>
    <span class="skillText">${desc}${extra}</span>`
  const skillRows=skills.map(({rank,rows},i)=>{
    const [title,,desc]=i===3?['Shadow',null,shadowInfo]:h.skills[i]
    const status=rank===null?'Rank unknown':rank?'Rank '+rank:'Unlearned'
    const cd=+rows[(rank||1)-1].cooldown.toFixed(2)
    const cost=i!==3&&h.mana?' · '+rankCost(h,i,rank||1)+' MP':''
    return `<button class="reportSkill" aria-keyshortcuts="${keys[i]}" aria-expanded="false" aria-controls="reportRanks${i}">
      ${row(skillIcon(h,i),title,`${status}<br>${rank?'':'R1 · '}${cd}s CD${cost}`,desc)}
      <span class="showRanks"><kbd>${keys[i]}</kbd> Ranks</span></button>
      <div id="reportRanks${i}" class="liveRanks" hidden>
        ${rankTable(title,rows,rank)}
        <small>Lv. ${u.level} · Equipment${u.arcana?' and Arcana':''} · No temporary buffs or earned stacks · Damage before defenses</small>
      </div>`
  }).join('')
  panel.innerHTML=`<div class="reportAbilities">
    <div class="reportSkill">${row(passiveIcon(h),name,'Passive',text,`<small>${passive}</small>`)}</div>
    ${skillRows}
    ${spell?`<div class="reportSkill">${row(`<img src="assets/skills/common-${u.common}.png" alt="">`,spell.name,'Common skill<br>'+spell.cd+'s CD',spell.description)}</div>`:''}
    </div><div class="reportArcana"><h3>Arcana</h3>
    ${u.arcana?`<p>${u.arcana.flatMap((n,i)=>n?[arcana[i][0]+' ×'+n]:[]).join(' · ')}</p>
      <dl>${summary(bonuses(u.arcana)).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`:'<p>Arcana unavailable for this match.</p>'}</div>`
  const buttons=[...panel.querySelectorAll('.reportSkill[aria-controls]')]
  let active=buttons.find(b=>b.getAttribute('aria-controls')===expanded)
  if(active){
    active.setAttribute('aria-expanded','true')
    active.nextElementSibling.hidden=false
  }
  function toggle(button){
    active=active===button?null:button
    for(const b of buttons){
      b.setAttribute('aria-expanded',b===active)
      b.nextElementSibling.hidden=b!==active
    }
    button.focus({preventScroll:true})
    button.scrollIntoView({block:active?'start':'nearest'})
  }
  buttons.forEach(b=>b.onclick=()=>toggle(b))
  return e=>{
    const key=e.key.toUpperCase()
    const button=key==='ESCAPE'?active:key.length===1&&buttons[keys.indexOf(key)]
    if(!button)return
    e.preventDefault()
    if(!e.repeat)toggle(button)
  }
}

function buildPanel(panel,u,time,copyGear){
  const log=u.buildLog
  if(!log?.length){
    panel.innerHTML='<p>'+(log?'No equipment changes yet.':'This match was saved before build history was available.')+'</p>'
    return
  }
  const actions={buy:'Purchased',sell:'Sold',upgrade:'Upgraded',swap:'Exchanged',convert:'Converted'}
  const icon=i=>`<img src="${items[i].icon}" alt="${items[i].name}" title="${items[i].name}">`
  const portrait=matchMedia('(max-width:650px) and (orientation:portrait)')
  panel.innerHTML='<div class="buildEvents" aria-label="Equipment changes, newest first"></div><div class="buildAfter" aria-live="polite"></div>'
  const list=panel.querySelector('.buildEvents'),detail=panel.querySelector('.buildAfter')
  let count=0,selected
  function refresh(){
    for(;count<log.length;count++){
      const index=count,e=log[index]
      const button=document.createElement('button')
      button.setAttribute('aria-pressed','false')
      button.innerHTML=`<time>${time(e.at)}</time>${icon(e.item)}
        <span><small>${actions[e.action]}</small>${items[e.item].name}</span>
        <b class="${e.gold>0?'refund':''}">${e.gold?(e.gold>0?'+':'−')+amount(Math.abs(e.gold)):'Free'}</b>`
      button.onclick=()=>select(index)
      list.prepend(button)
    }
  }
  function select(i){
    const e=log[i]
    selected=i
    Array.from(list.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===count-1-i))
    const spent=log.slice(0,i+1).reduce((total,entry)=>total-entry.gold,0)
    detail.innerHTML=`<h3>Inventory at ${time(e.at)}</h3>
      <div class="buildSlots">${e.bag.map(j=>`<button>${icon(j)}</button>`).join('')}${'<i></i>'.repeat(6-e.bag.length)}</div>
      <div class="buildCost">Net gold spent <b>${amount(spent)}</b></div>
      ${e.used.length?`<p>${e.action==='upgrade'?'Components':'Replaced'} · ${e.used.map(j=>items[j].name).join(' + ')}</p>`:''}
      <details class="buildNote"><summary></summary><p></p></details>`
    addCopyButton(detail,u.hero,e.bag,copyGear)
    const note=detail.querySelector('details')
    const slots=detail.querySelectorAll('.buildSlots button')
    function inspect(item,slot){
      slots.forEach((b,j)=>b.setAttribute('aria-pressed',slot===j))
      note.querySelector('summary').textContent=items[item].name
      note.querySelector('p').textContent=items[item].note
      note.open=slot!=null||!portrait.matches
      if(slot!=null)note.scrollIntoView({block:'nearest'})
    }
    slots.forEach((b,j)=>b.onclick=()=>inspect(e.bag[j],j))
    inspect(e.item)
    detail.scrollTop=0
  }
  refresh()
  select(count-1)
  return {
    refresh,
    step(delta){
      select(Math.max(0,Math.min(count-1,selected-delta)))
      list.children[count-1-selected].focus()
    }
  }
}

export function heroReport(g,player,slot,time,copyGear,awards,showAwards){
  const dialog=document.createElement('dialog')
  dialog.className='heroReport'
  dialog.setAttribute('aria-label','Hero report')
  document.body.append(dialog)
  dialog.innerHTML=`<header><button aria-label="Previous hero"></button><img alt=""><div></div>
    <button aria-label="Next hero"></button><button aria-label="Close hero report"></button></header>
    <nav><button>Damage</button><button>Equipment</button><button aria-label="Skills &amp; Arcana">Skills<span> &amp; Arcana</span></button><button>Build</button><button>Stats</button>${awards?'<button>Awards</button>':''}</nav><section></section>`
  const [prev,next,close]=dialog.querySelectorAll('header button')
  const tabs=[...dialog.querySelectorAll('nav button')],panel=dialog.querySelector('section')
  let refreshDamage,build,skillKey,index=g.heroes.indexOf(player),tab=showAwards?5:slot==null?0:1
  let previous,gear,stats
  function header(u){
    const text=`<b>${u.hero.name}</b> · Lv. ${u.level}<small>${u.team?'Red':'Blue'} · ${u.hero.lane} · ${u.kills}/${u.deaths}/${u.assists}</small>`
    if(previous!==text)dialog.querySelector('header div').innerHTML=previous=text
  }
  const statsKey=u=>[u.level,u.inactiveRoam,...(u.ranks||[]),...u.bag].join(',')
  function render(){
    const u=g.heroes[index]
    dialog.querySelector('header img').src=art(u.hero)
    header(u)
    gear=u.bag.slice()
    stats=statsKey(u)
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',tab===i))
    build=null
    refreshDamage=null
    skillKey=null
    if(tab===4)panel.tabIndex=0
    else panel.removeAttribute('tabindex')
    panel.className=['matchups','matchEquipment','abilityList','matchBuild','matchAttributes','matchAwards'][tab]
    if(tab===0)refreshDamage=damagePanel(panel,g,u)
    if(tab===1)equipmentPanel(panel,u,slot,copyGear)
    if(tab===2)skillKey=skillPanel(panel,u,g.settings||{})
    if(tab===3)build=buildPanel(panel,u,time,copyGear)
    if(tab===4)attributePanel(panel,u)
    if(tab===5){
      awardPanel(panel,awards.get(u),time)
      const play=panel.querySelector('.watchMvp')
      if(play)play.onclick=()=>showMvp(g,u.team)
    }
    panel.scrollTop=0
    slot=undefined
  }
  const turn=delta=>{
    const focused=panel.contains(document.activeElement)
    index=(index+delta+g.heroes.length)%g.heroes.length
    render()
    if(focused)tabs[tab].focus()
  }
  prev.onclick=()=>turn(-1)
  next.onclick=()=>turn(1)
  close.onclick=()=>dialog.close()
  tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render()})
  dialog.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    skillKey?.(e)
    if(!e.repeat&&e.key.toLowerCase()==='v')panel.querySelector('.watchMvp')?.click()
    if(build&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
      e.preventDefault()
      build.step(e.key==='ArrowUp'?-1:1)
    }
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      turn(e.key==='ArrowLeft'?-1:1)
    }
  }
  dialog.onclose=()=>dialog.remove()
  render()
  dialog.showModal()
  tabs[tab].focus()
  return ()=>{
    if(!dialog.open)return false
    const u=g.heroes[index]
    header(u)
    if(tab===0)refreshDamage?.()
    if(tab===3){
      if(!build&&u.buildLog?.length)build=buildPanel(panel,u,time,copyGear)
      else build?.refresh()
    }
    // Only rebuild skill tables and attributes when their inputs change.
    // A purchase can move an inspected item into another slot.
    const key=statsKey(u)
    if(stats===key)return true
    stats=key
    const scroll=panel.scrollTop
    const focused=panel.contains(document.activeElement)&&document.activeElement
    if(tab===1&&gear.join(',')!==u.bag.join(',')){
      const buttons=[...panel.querySelectorAll('.heroGear button')]
      const old=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
      const kept=gear[old]===u.bag[old]?old:u.bag.indexOf(gear[old])
      gear=u.bag.slice()
      equipmentPanel(panel,u,kept>=0?kept:old,copyGear)
      if(focused)(panel.querySelector('.heroGear [aria-pressed=true]')||tabs[tab]).focus({preventScroll:true})
    }
    if(tab===2){
      const expanded=panel.querySelector('[aria-expanded=true]')?.getAttribute('aria-controls')
      const focus=focused&&focused.getAttribute('aria-controls')
      skillKey=skillPanel(panel,u,g.settings||{},expanded)
      if(focus)panel.querySelector('[aria-controls="'+focus+'"]')?.focus({preventScroll:true})
    }
    if(tab===4)attributePanel(panel,u)
    panel.scrollTop=scroll
    return true
  }
}
