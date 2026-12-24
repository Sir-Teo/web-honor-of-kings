import {displayTable} from './report-update.js'
import {matchSecond} from './match-clock.js'
import {art} from './heroes.js'
import {fightStats,fightMetrics} from './fight-stats.js'
import {combatReport} from './announcements.js'
import {bindRecaps} from './recap-ui.js'

const labels={damage:'Hero damage',taken:'Damage taken',healing:'Ally healing'}
const number=value=>value.toLocaleString('en-US')
const two=value=>String(value).padStart(2,'0')

function clock(label,digits){
  const key=label.toLowerCase()
  return `<label class="fightClock">${label}
    <span><input name="${key}Min" aria-label="${label} minutes" inputmode="numeric" maxlength="${digits}">:<input
      name="${key}Sec" aria-label="${label} seconds" inputmode="numeric" maxlength="2"></span></label>`
}

function comparison(g,key,from,to,time){
  const teams=fightStats(g.heroes,key,from,to)
  const title=labels[key],range=time(from)+' – '+time(to)
  return `<header class="fightTotals">
      <strong><span>Blue</span> ${number(teams[0].total)}</strong>
      <b>${title}<small>${range}</small></b>
      <strong>${number(teams[1].total)} <span>Red</span></strong>
    </header>
    <div class="fightSides">${teams.map(({rows},team)=>`<section aria-label="${team?'Red':'Blue'} team">
      ${rows.map(({u,value,share})=>`<div class="fightRow${u===g.player?' own':''}">
        <i><img src="${art(u.hero)}" alt=""></i>
        <div><span>${u.hero.name}</span><b>${number(value)}</b>
        <div class="fightTrack"><div style="width:${share*100}%"></div></div>
        <small>${(100*share).toFixed(1)}%</small></div>
      </div>`).join('')}
    </section>`).join('')}</div>`
}

function teamFights(panel,g,time){
  let end=matchSecond(g.time)
  const digits=Math.max(2,String(Math.floor(end/60)).length)
  let defeats=g.combatLog.slice().reverse()
  panel.innerHTML=`<div class="fightChart" aria-live="polite"></div>
    <form autocomplete="off">
      <div class="fightRange">${clock('Start',digits)}${clock('End',digits)}</div>
      <div class="fightMetrics" role="radiogroup" aria-label="Compare">
        ${fightMetrics.map(key=>`<label><input type="radio" name="metric" value="${key}" ${key==='damage'?'checked':''}>${labels[key]}</label>`).join('')}
      </div>
      <button type="submit">Confirm</button>
      <span role="alert" hidden></span>
    </form>`
  const form=panel.querySelector('form'),fields=form.elements
  const chart=panel.querySelector('.fightChart'),error=form.querySelector('[role=alert]')
  const tools=panel.parentElement.querySelector('.fightTools')
  tools.innerHTML=`<select aria-label="Fight interval">
    <option value="recent">Last 15s</option><option value="all">Full match</option>
    <option value="custom" disabled>Custom</option>
    </select><button type="button" aria-expanded="true" aria-label="Toggle time filters" title="Toggle time filters">
    <img src="assets/fight-fold.png" alt=""></button>`
  const preset=tools.querySelector('select'),fold=tools.querySelector('button')
  function syncDefeats(){
    // Numeric choices are newest first. Preserve the historical fight
    // being inspected when another defeat is prepended.
    const choice=preset.value
    const picked=defeats[Number(choice)]
    defeats=g.combatLog.slice().reverse()
    while(preset.options.length>3)preset.remove(3)
    defeats.forEach((e,i)=>preset.add(new Option(time(e.at)+' · '+e.victim.name,i)))
    preset.value=picked?String(defeats.indexOf(picked)):choice
  }
  syncDefeats()
  const parent=panel.closest('.report')
  function setClock(key,at){
    fields[key+'Min'].value=two(Math.floor(at/60))
    fields[key+'Sec'].value=two(at%60)
  }
  function setRange(from,to,manual){
    setClock('start',from);setClock('end',to)
    show(manual)
  }
  function invalid(input,message){
    error.textContent=message
    error.hidden=false
    input.setAttribute('aria-invalid','true')
    input.focus()
    input.select()
  }
  function show(manual=true){
    error.hidden=true
    for(const input of form.querySelectorAll('input[inputmode]')){
      input.removeAttribute('aria-invalid')
      if(!/^\d+$/.test(input.value))return invalid(input,'Enter minutes and seconds.')
      if(input.name.endsWith('Sec')&&Number(input.value)>59)return invalid(input,'Seconds must be 00–59.')
    }
    const from=60*Number(fields.startMin.value)+Number(fields.startSec.value)
    const to=60*Number(fields.endMin.value)+Number(fields.endSec.value)
    if(from>to)return invalid(Math.floor(from/60)===Math.floor(to/60)?fields.startSec:fields.startMin,'Start must be at or before End.')
    end=matchSecond(g.time)
    if(to>end)return invalid(Math.floor(to/60)===Math.floor(end/60)?fields.endSec:fields.endMin,'Match time ends at '+time(end)+'.')
    setClock('start',from);setClock('end',to)
    chart.innerHTML=comparison(g,fields.metric.value,from,to,time)
    if(manual)parent.scrollTop=0
  }
  form.onsubmit=e=>{e.preventDefault();show()}
  form.oninput=e=>{
    if(e.target.type==='radio')return
    e.target.removeAttribute('aria-invalid')
    error.hidden=true
    preset.value='custom'
  }
  for(const field of form.querySelectorAll('input[inputmode]'))field.onfocus=()=>field.select()
  form.onchange=e=>{if(e.target.type==='radio')show()}
  function apply(manual=true){
    end=matchSecond(g.time)
    if(preset.value==='recent')setRange(Math.max(0,end-14),end,manual)
    else if(preset.value==='all')setRange(0,end,manual)
    else if(preset.value!=='custom'){
      // Include the lead-in and immediate follow-up around the defeat.
      const at=matchSecond(defeats[Number(preset.value)].at)
      setRange(Math.max(0,at-10),Math.min(end,at+4),manual)
    }
  }
  preset.onchange=()=>apply()
  fold.onclick=()=>{
    form.hidden=!form.hidden
    fold.setAttribute('aria-expanded',!form.hidden)
    parent.scrollTop=0
  }
  apply()
  return {
    select(index){preset.value=index;apply()},
    refresh(){
      const added=defeats.length!==g.combatLog.length
      if(added)syncDefeats()
      if(panel.hidden||(!added&&end===matchSecond(g.time)))return
      if(form.contains(document.activeElement)&&document.activeElement.inputMode==='numeric')return
      if(preset.value!=='custom')apply(false)
    }
  }
}

export function combatPanel(report,g,time,review){
  const available=g.heroes.every(u=>u.fights)
  report.innerHTML=(available?`<div class="combatTabs">
      <button type="button" aria-pressed="true">Defeats</button>
      <button type="button" aria-pressed="false" aria-keyshortcuts="T" title="Team fights (T)">Team fights</button>
      <div class="fightTools" hidden></div></div>`:'')+
    '<div class="defeats"></div>'
  const events=report.querySelector('.defeats')
  const logView=displayTable(events,()=>combatReport(g,time,available,!!review),()=>bindRecaps(events))
  // A single tick can contain several hits from different sources. Keep
  // the index in the original log even when the timeline is filtered.
  if(review)events.onclick=e=>{
    const button=e.target.closest('[data-review]')
    if(!button)return
    const event=g.combatLog[button.closest('[data-defeat]').dataset.defeat]
    const list=button.closest('.protectionHit')?event.recap.protection:event.recap.hits
    review(list[button.dataset.review],button)
  }
  if(!available)return
  const tabs=report.querySelector('.combatTabs')
  const [log,compare]=tabs.querySelectorAll('button')
  const tools=tabs.querySelector('.fightTools')
  const panel=document.createElement('section')
  panel.className='fightPanel'
  panel.hidden=true
  report.append(panel)
  let fights,logScroll=0
  function select(show){
    if(events.hidden===show)return
    if(show)logScroll=report.scrollTop
    events.hidden=show
    tools.hidden=panel.hidden=!show
    log.setAttribute('aria-pressed',!show)
    compare.setAttribute('aria-pressed',show)
    if(show){
      fights??=teamFights(panel,g,time)
      fights.refresh()
    }
    report.scrollTop=show?0:logScroll
  }
  events.addEventListener('click',e=>{
    const button=e.target.closest('[data-fight]')
    if(!button)return
    select(true)
    fights.select(button.dataset.fight)
    compare.focus({preventScroll:true})
  })
  log.onclick=()=>select(false)
  compare.onclick=()=>select(true)
  let count=g.combatLog.length,rewards=g.teamAwardCount
  return ()=>{
    if(count!==g.combatLog.length||rewards!==g.teamAwardCount){
      count=g.combatLog.length
      rewards=g.teamAwardCount
      logView()
    }
    fights?.refresh()
  }
}
