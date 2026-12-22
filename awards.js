import {playLabel} from './teamfight.js'
import {wealth} from './equipment.js'

export function mvp(team){
  const rating=u=>u.kills*2+u.assists-1.2*u.deaths+u.damage/6000+u.structureDamage/4000+u.taken/12000
  return team.reduce((best,u)=>rating(u)>rating(best)?u:best)
}

const categories=[
  ['kills','Kills',u=>u.kills],
  ['assists','Assists',u=>u.assists],
  ['damage','Hero damage',u=>Math.floor(u.damage)],
  ['taken','Damage taken',u=>Math.floor(u.taken)],
  ['gold','Gold',wealth],
  ['towers','Towers destroyed',(u,g)=>g.objectives.filter(o=>
    o.team===u.team&&o.by===u.hero.name&&['Outer tower','Inner tower','High ground tower'].includes(o.name)).length]
]
const chains=['Penta Kill','Quadra Kill','Triple Kill']

// Use only fields retained in match history. An award must distinguish
// a team leader, so shared highs count unless the entire team is tied.
export function matchAwards(g){
  if(g.winner==null)return null
  const reports=new Map(g.heroes.map(u=>[u,{badges:[],stats:[],milestones:[]}]))
  for(const side of [0,1]){
    const team=g.heroes.filter(u=>u.team===side)
    reports.get(mvp(team)).mvp=side===g.winner?'victory':'defeat'
    for(const [key,label,read] of categories){
      const values=team.map(u=>read(u,g))
      const lead=Math.max(...values),leaders=values.filter(v=>v===lead).length
      team.forEach((u,i)=>{
        const won=values[i]===lead&&lead>0&&leaders<team.length
        const entry={key,label,value:values[i],lead,won,shared:won&&leaders>1}
        reports.get(u).stats.push(entry)
        if(won)reports.get(u).badges.push(entry)
      })
    }
  }
  for(const u of g.heroes){
    const report=reports.get(u)
    const plays=[]
    for(const e of g.combatLog){
      if(e.team!==u.team)continue
      const p=e.payouts?.find(p=>p.id===u.hero.id)
      if(p?.control)plays.push({key:'assists',at:e.at,gold:p.control,
        label:(p.controlTargets===5?'Perfect':'Key')+' crowd control'})
      for(const a of e.teamAwards||[])if(a.id===u.hero.id)plays.push({
        key:a.kind==='initiation'?'assists':a.kind,at:a.at,gold:a.gold,label:playLabel(a)})
    }
    if(plays.length)report.plays=plays.sort((a,b)=>a.at-b.at)
    const events=g.combatLog.filter(e=>e.team===u.team&&e.killer?.id===u.hero.id)
    // A Penta Kill also produces earlier Triple and Quadra calls. Display
    // only the highest chain, but retain independent Legendary recognition.
    const highest=chains.find(title=>events.some(e=>e.title===title))
    for(const label of [highest,'Legendary']){
      if(!label)continue
      const event=events.find(e=>e.title===label)
      if(!event)continue
      const award={key:label.split(' ')[0].toLowerCase(),label,at:event.at}
      report.badges.push(award)
      report.milestones.push(award)
    }
  }
  return reports
}

function icon({key,label,value}){
  const title=value==null?label:label+' · '+value.toLocaleString('en-US')
  return `<img src="assets/award-${key}.png" alt="${label}" title="${title}">`
}

export function badges(report){
  if(!report?.badges.length)return ''
  return `<span class="honors">${report.badges.map(icon).join('')}</span>`
}

// The settlement prefab has two medal slots. Put timed events first,
// then MVP and team leaders, without changing the full Awards list.
export function highlight(report,time){
  const medals=[...report.milestones]
  if(report.mvp)medals.push({key:report.mvp,label:'MVP'})
  medals.push(...report.stats.filter(s=>s.won))
  const best=medals[0]
  if(!best)return '<span class="noMedals">No medals</span>'
  const detail=best.at!=null?time(best.at):best.value!=null?best.value.toLocaleString('en-US'):
    report.mvp==='victory'?'Winning team':'Losing team'
  return `<span class="medalHighlight">
    <span class="medalRibbon"></span>
    <span class="medalIcons">${medals.slice(0,2).map(icon).join('')}</span>
    <span class="medalLabel">${best.label} <small>${detail}</small></span>
  </span>`
}

export function awardPanel(panel,report,time){
  const {badges,stats,milestones,mvp}=report
  const count=badges.length+(mvp?1:0)
  const amount=n=>n.toLocaleString('en-US')
  panel.innerHTML=`<div><h3>Team comparison</h3>
    <table><thead><tr><th>Category</th><th>Hero</th><th>Team high</th></tr></thead>
    <tbody>${stats.map(s=>`<tr class="${s.won?'won':''}"><th>${s.label}</th><td>${amount(s.value)}</td><td>${amount(s.lead)}</td></tr>`).join('')}</tbody></table></div>
    <div><h3>Awards earned · ${count}</h3>
      ${mvp?`<div><img src="assets/award-${mvp}.png" alt=""><button class="watchMvp" aria-keyshortcuts="V" title="View MVP (V)">View MVP ›</button><small>${mvp==='victory'?'Winning':'Losing'} team</small></div>`:''}
      ${stats.filter(s=>s.won).map(s=>`<div>${icon(s)}${s.label}<small>${s.shared?'Joint leader':'Team leader'}</small></div>`).join('')}
      ${milestones.map(m=>`<div>${icon(m)}${m.label}<small>${time(m.at)}</small></div>`).join('')}
      ${count||report.plays?'':'<p>No awards this match.</p>'}
      ${report.plays?`<h3 class="playTitle">Battle rewards</h3>${report.plays.map(a=>
        `<div>${icon(a)}${a.label}<small>+${a.gold}g · ${time(a.at)}</small></div>`).join('')}`:''}
    </div>`
}
