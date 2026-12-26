import {matchSecond} from './match-clock.js'
import {maxLevel,xpNeeded} from './skill-order.js'
import {exactWealth} from './equipment.js'

// The first payout is at 0:30. Count full-second boundaries once even
// when 30 simulation steps sum to just under a second.
const incomeTicks=t=>Math.max(0,matchSecond(t)-29)
export const passiveGold=(start,end)=>3*(incomeTicks(end)-incomeTicks(start))

// Round only the final payout. A 30 Hz clock can leave the roaming
// multiplier a few trillionths short of a whole coin or half XP.
export const floorReward=value=>Math.floor(value+1e-8)
export const roundReward=value=>Math.round(value+1e-8)

// Practice income and remote Vanguard shares can pay fractions of a
// coin. Keep that credit and correct only floating-point drift before
// the HUD, shop and auto-buy compare the balance with a price.
export function creditGold(u,amount){
  const balance=u.gold+amount,whole=Math.round(balance)
  u.gold=Math.abs(balance-whole)<1e-8?whole:balance
}

export function teamGold(g){
  // Five Vanguard shares can add up to four more coins than the
  // individual displays show. Round once per team after combining them.
  const totals=[0,0]
  for(const u of g.heroes)totals[u.team]+=exactWealth(u)
  return totals.map(floorReward)
}

// A bar resets at each level. Include the cost of all completed levels
// and stop counting at 15, even if the simulation keeps awarding XP.
const floors=[0,0]
for(let i=1;i<maxLevel;i++)floors.push(floors[i]+xpNeeded(i))
function point(g){
  const xp=[0,0]
  for(const u of g.heroes)xp[u.team]+=Math.min(floors[maxLevel],floors[u.level]+u.xp)
  // Five partial XP bars can add up to a whole point even when no
  // individual award was close enough to an integer to snap to it.
  return [g.time,...teamGold(g),...xp.map(floorReward)]
}

// Sample after combat payouts so an event and its impact can be inspected together.
export function sampleEconomy(g){
  const prev=g.trend.at(-1)
  const count=g.objectives.length+g.combatLog.length+(g.teamAwardCount||0)
  if(prev&&g.winner===null&&count===g.sampledEvents&&Math.floor(matchSecond(g.time)/10)===Math.floor(matchSecond(prev[0])/10))return
  if(prev?.[0]===g.time)g.trend.pop()
  g.trend.push(point(g))
  g.sampledEvents=count
}

const format=new Intl.NumberFormat('en-US').format
const lead=n=>n===0?'Even':(n>0?'Blue':'Red')+' +'+format(Math.abs(n))

// Use the chart's wording in both live scoreboards. Keep the team
// name visible so the leading side never depends on color alone.
export function showGoldLead(node,totals){
  const gap=totals[0]-totals[1],label=lead(gap)
  if(node.textContent!==label){
    if(gap)node.dataset.team=gap>0?0:1
    else delete node.dataset.team
    node.textContent=label
  }
  return label
}

export const stealLabel=event=>event.steal?' · Steal +'+event.steal+'g':''

function leadEvents(g){
  return [
    ...g.objectives.map(o=>({t:o.time,team:o.team,label:o.name+' · '+o.by+stealLabel(o)})),
    ...g.combatLog.filter(e=>e.teamAwards).map(e=>({t:e.teamAwards[0].at,team:e.team,
      label:'Teamfight highlights +'+e.teamAwards.reduce((n,a)=>n+a.gold,0)+'g'})),
    ...g.combatLog.map(e=>({t:e.at,team:e.team,label:e.by+' › '+e.victim.name}))
  ].sort((a,b)=>a.t-b.t)
}

export function economyChart(host,g,time){
  // Follow the current instant without writing temporary samples into the replay.
  let points,last,span,events,latest
  function sample(){
    latest=g.trend.at(-1)
    points=g.trend.slice()
    if(g.winner===null){
      if(points.at(-1)?.[0]===g.time)points.pop()
      points.push(point(g))
    }
    last=points.length-1
    span=points[last][0]
    events=leadEvents(g)
  }
  sample()
  const x=p=>span?1000*p[0]/span:0
  const hasXP=points.every(p=>p.length===5)
  host.innerHTML=`<section class="economy">
    <div class="leadMode" role="group" aria-label="Team lead">
      <button data-lead="1" aria-pressed="true">Gold lead</button>
      ${hasXP?'<button data-lead="3" aria-pressed="false">XP lead</button>':''}
    </div>
    <div class="leadSummary" aria-live="polite"></div>
    <div class="leadGraph">
      <div class="leadSide blue"><img alt=""></div><div class="leadSide red"><img alt=""></div>
      <div class="leadScale" aria-hidden="true"></div>
      <div class="leadPlot" tabindex="0" role="slider" aria-label="Gold lead over time" aria-valuemin="0" aria-valuemax="${last}">
        <div class="leadGrid" aria-hidden="true">${'<span></span>'.repeat(9)}</div>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="teamLead" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(1 200)">
            <stop offset="50%" stop-color="#70ceff"/><stop offset="50%" stop-color="#ff958b"/>
          </linearGradient></defs>
          <polygon fill="url(#teamLead)" fill-opacity=".27"/>
          <polyline fill="none" stroke="url(#teamLead)" stroke-width="2" vector-effect="non-scaling-stroke"/>
        </svg>
        <i></i>
      </div>
      <div class="leadTimes"></div>
    </div>
    <div class="leadEvents"></div>
  </section>`
  const plot=host.querySelector('.leadPlot'),cursor=plot.querySelector('i')
  const summary=host.querySelector('.leadSummary'),list=host.querySelector('.leadEvents')
  const modes=host.querySelectorAll('[data-lead]')
  let index=last,offset,scale
  const diff=p=>p[offset]-p[offset+1]
  const y=p=>100-100*diff(p)/scale
  function select(mode){
    offset=Number(mode.dataset.lead)
    for(const button of modes)button.setAttribute('aria-pressed',button===mode)
    plot.setAttribute('aria-label',mode.textContent+' over time')
    for(const icon of host.querySelectorAll('.leadSide img'))icon.src=offset===1?'assets/lead-gold.png':'assets/lead-xp.png'
    draw()
  }
  function draw(){
    const divisions=span>=4?4:span>=2?2:1
    host.querySelector('.leadTimes').innerHTML=Array.from({length:divisions+1},(_,i)=>
      `<span>${time(span*i/divisions)}</span>`).join('')
    const peak=points.reduce((max,p)=>Math.max(max,Math.abs(diff(p))),0)
    const unit=10**Math.max(0,Math.floor(Math.log10(Math.max(peak,1)/4)))
    const step=Math.max(1,Math.ceil(peak/(4*unit)))*unit
    scale=step*4
    host.querySelector('.leadScale').innerHTML=Array.from({length:9},(_,i)=>
      `<span>${format(Math.abs(4-i)*step)}</span>`).join('')
    const path=points.map(p=>x(p).toFixed(2)+','+y(p).toFixed(2)).join(' ')
    plot.querySelector('polygon').setAttribute('points',`0,100 ${path} 1000,100`)
    plot.querySelector('polyline').setAttribute('points',path)
    show(index,true)
  }
  function show(n,force=false){
    n=Math.max(0,Math.min(last,n))
    if(!force&&n===index)return
    index=n
    const p=points[n],stamp=time(p[0])
    cursor.style.left=x(p)/10+'%'
    cursor.style.setProperty('--height',y(p)/2+'%')
    plot.setAttribute('aria-valuenow',n)
    plot.setAttribute('aria-valuetext',stamp+' · '+lead(diff(p)))
    summary.innerHTML=`<span>Blue · ${format(p[offset])}</span><b>${stamp} · ${lead(diff(p))}</b><span>Red · ${format(p[offset+1])}</span>`
    const recent=events.filter(e=>e.t<=p[0]).slice(-3).reverse()
    list.innerHTML=recent.map(e=>`<div class="side${e.team}"><time>${time(e.t)}</time> ${e.label}</div>`).join('')||'<small>No kills or objectives yet</small>'
  }
  function seek(e){
    const box=plot.getBoundingClientRect(),t=span*(e.clientX-box.left)/box.width
    const i=points.findIndex(p=>p[0]>=t)
    show(i===-1?last:i&&t-points[i-1][0]<points[i][0]-t?i-1:i)
  }
  plot.onpointerdown=e=>{
    plot.setPointerCapture(e.pointerId)
    seek(e)
  }
  plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))seek(e)}
  plot.onkeydown=e=>{
    const next={Home:0,End:last,ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1}[e.key]
    if(Number.isInteger(next)){e.preventDefault();show(next)}
  }
  for(const mode of modes)mode.onclick=()=>select(mode)
  select(modes[0])
  return ()=>{
    if(matchSecond(span)===matchSecond(g.time)&&latest===g.trend.at(-1))return
    const follow=index===last
    sample()
    // Earlier samples are append-only. A player studying one can keep
    // that cursor even when another kill or ten-second sample arrives.
    if(follow)index=last
    plot.setAttribute('aria-valuemax',last)
    draw()
  }
}
