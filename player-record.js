import {recent,limit,heroTotals,sessionOnly} from './history.js'
import {art} from './heroes.js'
import {mvp} from './awards.js'
import {emblem} from './proficiency.js'
import {positions,laneSymbol} from './lane-info.js'
import {recordMotion} from './assets/record-motion.js'

// Reports are newest first. The recent column is a window over all games,
// including picks in other lanes. A swapped lane belongs to the report.
export function playerRecord(hero,reports,year){
  const games=year==null?reports:reports.filter(g=>new Date(g.finished).getFullYear()===year)
  const picks=games.filter(g=>g.player.hero.id===hero.id)
  const lanes=positions.map(([name])=>{
    const lane=g=>g.player.hero.lane===name
    return {name,last:games.slice(0,5).filter(lane).length,count:games.filter(lane).length}
  })
  const wins=picks.filter(g=>g.winner===g.player.team).length
  const mvps=picks.filter(g=>mvp(g.heroes.filter(u=>u.team===g.player.team))===g.player).length
  const best=['kills','assists','damage','taken'].map(key=>
    picks.reduce((a,b)=>!a||a.player[key]<b.player[key]?b:a,null))
  return {wins,mvps,best,lanes,played:picks.length,total:games.length}
}

const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'})
const score=g=>[g.player.kills,g.player.deaths,g.player.assists].join(' / ')
const titles=['Most kills','Most assists','Hero damage','Damage taken']
const empty=text=>`<div class="recordEmpty"><img src="assets/record-empty.png" alt="">${text}</div>`

function highlights(data){
  if(!data.played)return empty('No saved matches with this hero')
  return `<div class="recordBest">${data.best.map((g,i)=>{
    const u=g.player,value=[u.kills,u.assists,u.damage,u.taken][i]
    return `<div><span>${titles[i]}<small>${date.format(g.finished)} · ${u.hero.lane}</small></span>
      <span>${Math.floor(value).toLocaleString()}<small>${score(g)}</small></span></div>`
  }).join('')}</div>`
}

function byLane(data){
  if(!data.total)return empty('No saved matches for this period')
  return `<table><caption>Your lanes across all heroes</caption>
    <thead><tr><th>Lane</th><th>Last 5</th><th>All ${data.total}</th></tr></thead>
    <tbody>${data.lanes.map(({name,last,count})=>`<tr><th scope="row"><img alt="" src="${laneSymbol(name)}">${name}</th>
      <td>${last}</td><td>${count}</td></tr>`).join('')}</tbody></table>`
}

export function showPlayerRecord(dialog,hero,settings,changeLane){
  const reports=recent(),points=heroTotals()[hero.id]||0
  const year=new Date().getFullYear()
  const all=playerRecord(hero,reports),annual=playerRecord(hero,reports,year)
  dialog.innerHTML=`<section class="playerRecord" aria-label="Your hero record">
    <div class="recordProfile">
      <img class="recordFace" src="${art(hero)}" alt="">
      <div><small>You · ${hero.role}</small><h2>${hero.name}</h2><span>${emblem(points)}${points.toLocaleString()} proficiency</span></div>
      <button class="recordClose" aria-label="Close record" autofocus></button>
      <div class="recordLane"><img src="${laneSymbol(hero.lane,true)}" alt="">${hero.lane}
        ${changeLane?'<button aria-keyshortcuts="L" title="Choose lane (L)">Change lane</button>':''}</div>
    </div>
    <div class="recordData">
      <nav role="tablist" aria-label="Player records">${['Record','Highlights','This year'].map((name,i)=>
        `<button role="tab" id="recordTab${i}" aria-controls="recordView">${name}</button>`).join('')}</nav>
      <div id="recordView" role="tabpanel"></div>
      <small class="recordSource"></small>
    </div></section>`
  const panel=dialog.querySelector('.playerRecord')
  const tabs=[...panel.querySelectorAll('[role=tab]')]
  const content=panel.querySelector('#recordView')
  let selected=0
  function render(i){
    selected=i
    for(const [j,tab] of tabs.entries()){
      tab.setAttribute('aria-selected',j===i)
      tab.tabIndex=j===i?0:-1
    }
    const data=i===2?annual:all
    const {wins,played,mvps}=data
    content.setAttribute('aria-labelledby',tabs[i].id)
    content.innerHTML=`<div class="recordSummary" aria-label="${hero.name} results">
      <span><b>${played}</b>Matches</span>
      <span><b>${played?Math.round(wins*100/played)+'%':'—'}</b>Win rate</span>
      <span><b>${mvps}</b>MVP</span>
      </div>${i===1?highlights(data):byLane(data)}`
    panel.querySelector('.recordSource').textContent=(i===2?year+' only · ':'')+
      'Up to '+limit+' matches · '+(sessionOnly()?'This session':'This browser')
  }
  tabs.forEach((b,i)=>b.onclick=()=>render(i))
  panel.querySelector('.recordClose').onclick=()=>dialog.close()
  const lane=panel.querySelector('.recordLane button')
  if(lane)lane.onclick=()=>{dialog.close();changeLane()}
  panel.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='i'||k==='l'&&lane){
      e.preventDefault()
      if(!e.repeat)k==='i'?dialog.close():lane.click()
    }else if(k==='arrowleft'||k==='arrowright'){
      e.preventDefault()
      render((selected+(k==='arrowleft'?2:1))%3)
      tabs[selected].focus()
    }
  }
  render(0)
  dialog.showModal()
  if(settings.quality!=='eco'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const {frames,width,rate}=recordMotion
    dialog.animate(frames.map(([x,opacity])=>({opacity,transform:`translateX(${100*x/width}%)`})),
      1000*(frames.length-1)/rate)
  }
}
