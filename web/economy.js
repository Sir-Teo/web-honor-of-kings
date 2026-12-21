import {matchSecond} from './match-clock.js'
import {wealth} from './equipment.js'

// The first payout is at 0:30. Count full-second boundaries once even
// when 30 simulation steps sum to just under a second.
const incomeTicks=t=>Math.max(0,matchSecond(t)-29)
export const passiveGold=(start,end)=>3*(incomeTicks(end)-incomeTicks(start))

export function teamGold(g){
  const totals=[0,0]
  for(const u of g.heroes)totals[u.team]+=wealth(u)
  return totals
}

// A sample is [match seconds, blue team value, red team value]. Sample after
// combat payouts so an event and its impact can be inspected together.
export function sampleEconomy(g){
  const prev=g.trend.at(-1)
  const count=g.objectives.length+g.combatLog.length
  if(prev&&g.winner===null&&count===g.sampledEvents&&Math.floor(matchSecond(g.time)/10)===Math.floor(matchSecond(prev[0])/10))return
  if(prev?.[0]===g.time)g.trend.pop()
  g.trend.push([g.time,...teamGold(g)])
  g.sampledEvents=count
}

const diff=point=>point[1]-point[2]
const format=n=>n.toLocaleString('en-US')
const lead=n=>n===0?'Even':(n>0?'Blue':'Red')+' +'+format(Math.abs(n))

export const stealLabel=event=>event.steal?' · Steal +'+event.steal+'g':''

export function economyChart(host,g,time){
  const points=g.trend,last=points.length-1
  const span=points[last][0]||1
  const peak=points.reduce((max,p)=>Math.max(max,Math.abs(diff(p))),1)
  const x=p=>1000*p[0]/span
  const y=p=>100-94*diff(p)/peak
  const path=points.map(p=>x(p).toFixed(2)+','+y(p).toFixed(2)).join(' ')
  const events=[
    ...g.objectives.map(o=>({t:o.time,team:o.team,label:o.name+' · '+o.by+stealLabel(o)})),
    ...g.combatLog.map(e=>({t:e.at,team:e.team,label:e.by+' › '+e.victim.name}))
  ].sort((a,b)=>a.t-b.t)
  host.innerHTML=`<section class="economy">
    <h3>Gold lead</h3>
    <div class="leadSummary" aria-live="polite"></div>
    <div class="leadPlot" tabindex="0" role="slider" aria-label="Gold lead over time" aria-valuemin="0" aria-valuemax="${last}">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="teamLead" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(1 200)">
          <stop offset="50%" stop-color="#70ceff"/><stop offset="50%" stop-color="#ff958b"/>
        </linearGradient></defs>
        <polygon fill="url(#teamLead)" fill-opacity=".27" points="0,100 ${path} 1000,100"/>
        <path d="M0 100H1000" stroke="#a3c0df" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <polyline points="${path}" fill="none" stroke="url(#teamLead)" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <i></i>
    </div>
    <div class="leadTimes"><span>00:00</span><span>Drag or use arrow keys</span><span>${time(span)}</span></div>
    <div class="leadEvents"></div>
  </section>`
  const plot=host.querySelector('.leadPlot'),cursor=plot.querySelector('i')
  const summary=host.querySelector('.leadSummary'),list=host.querySelector('.leadEvents')
  let index=-1
  function show(n){
    n=Math.max(0,Math.min(last,n))
    if(n===index)return
    index=n
    const p=points[n],stamp=time(p[0])
    cursor.style.left=x(p)/10+'%'
    cursor.style.setProperty('--height',y(p)/2+'%')
    plot.setAttribute('aria-valuenow',n)
    plot.setAttribute('aria-valuetext',stamp+' · '+lead(diff(p)))
    summary.innerHTML=`<span>Blue · ${format(p[1])}</span><b>${stamp} · ${lead(diff(p))}</b><span>Red · ${format(p[2])}</span>`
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
  show(last)
}
