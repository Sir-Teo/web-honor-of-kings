import {profit} from './assets/profit.js'
import {earned,proficiency,emblem} from './proficiency.js'
import {wealth} from './equipment.js'
import {art} from './heroes.js'
import {laneSymbol} from './lane-info.js'

const number=value=>value.toLocaleString('en-US',{maximumFractionDigits:2})
const fraction=(level,total)=>level.next?(total-level.start)/(level.next-level.start):1

// A history checkpoint already includes this match. Never read current totals
// or award points while displaying an older match.
export function progressAtMatch(g){
  const current=proficiency(g.proficiency)
  const gain=Math.min(current.total,earned(g.winner))
  const before=proficiency(current.total-gain)
  const promoted=before.tier!==current.tier
  return {before,current,gain,promoted,base:promoted?0:fraction(before,before.total),
    fill:fraction(current,current.total)}
}

// The five labels and axis order come from Evaluation/AbilityGraph. Compare
// with this team's best in the same match using only saved scoreboard fields.
export function teamComparison(g){
  const team=g.heroes.filter(u=>u.team===g.player.team)
  const kills=g.score[g.player.team]
  const axes=[
    ['Damage','Damage dealt to heroes',u=>Math.floor(u.damage)],
    ['Survival','Deaths · fewer is better',u=>u.deaths],
    ['Team fights','Share of team kills with a kill or assist',u=>kills?Math.round((u.kills+u.assists)*100/kills):0],
    ['Farming','Gold held plus equipment value',wealth],
    ['KDA','Kills plus assists divided by deaths, minimum divisor 1',
      u=>Number(((u.kills+u.assists)/Math.max(1,u.deaths)).toFixed(2))]
  ]
  return axes.map(([label,detail,read],i)=>{
    const values=team.map(read),own=read(g.player)
    const lower=i===1,best=lower?Math.min(...values):Math.max(...values)
    const ratio=lower?(best+1)/(own+1):best?own/best:0
    const format=v=>number(v)+(i===2?'%':'')
    return {label,detail,own:format(own),best:format(best),ratio}
  })
}

export function graphPoint(i,ratio){
  const {points,chart,center}=profit
  const [x,y]=points[0],[dx,dy]=points[i+1]
  return [chart[0]/2+x+(dx-x)*ratio-center[0],chart[1]/2-y-(dy-y)*ratio+center[1]]
}

function chart(axes){
  const [w,h]=profit.chart
  const points=axes.map((a,i)=>graphPoint(i,a.ratio))
  return `<section class="evaluation" aria-label="Team comparison">
    <div class="abilityGraph">
      <svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
        <image href="assets/profit-graph.png" width="${w}" height="${h}" preserveAspectRatio="none"/>
        <polygon points="${points.join(' ')}"/>
        ${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}
      </svg>
      ${axes.map(({label,own},i)=>`<button data-axis="${i}" aria-pressed="false">${label}<b>${own}</b></button>`).join('')}
    </div>
    <div class="comparison" aria-live="polite"></div>
  </section>`
}

function meter(progress){
  const {current:c,before,gain,promoted,base,fill}=progress
  const next=c.next?number(c.next-c.total)+' to Tier '+(c.tier+1):'Highest tier'
  return `<section class="earnedPoints">
    <h3>Hero proficiency</h3>
    <div class="tierGain">${emblem(c.total)}
      <div><strong>${promoted?'Tier '+before.tier+' → '+c.tier:'Tier '+c.tier}</strong>
        <small>${number(c.total)} points</small></div><b>+${gain}</b>
    </div>
    <div class="profitMeter" style="aspect-ratio:${profit.slider.join('/')}" role="progressbar" aria-label="Proficiency" aria-valuemin="${c.next?c.start:0}" aria-valuenow="${c.total}" aria-valuemax="${c.next||c.total}" aria-valuetext="${number(c.total)} points · ${next}">
      <i style="transform:scaleX(${fill})"></i><i style="transform:scaleX(${base})"></i>
    </div>
    <div class="toTier">${next}</div>
    <ol>${[1,2,3,4,5].map(i=>`<li class="${i===c.tier?'reached':i>c.tier?'locked':''}"><img src="assets/proficiency-${i}.png" alt="Tier ${i}"><span>${i}</span></li>`).join('')}</ol>
    <small>Victory +${earned(0)} &nbsp; · &nbsp; Defeat +${earned(1)}</small>
  </section>`
}

function transition(dialog,clip){
  const timing={duration:1000*(clip.length-1)/profit.rate,easing:'linear'}
  const title=dialog.querySelector('header'),award=dialog.querySelector('.profitBody')
  const scale=Math.min(1,dialog.clientWidth/1280)
  title.animate(clip.map(([,y])=>({transform:`translateY(${(-50-y)*scale}px)`})),timing)
  award.animate(clip.map(([,,x])=>({transform:`translateX(${x*scale}px)`})),timing)
  return dialog.animate(clip.map(([opacity])=>({opacity})),timing)
}

function animateGain(dialog,{before,current,base,fill,promoted}){
  const [gain,owned]=dialog.querySelectorAll('.profitMeter i')
  const scale=value=>({transform:`scaleX(${value})`})
  const timing={duration:500,delay:170,fill:'backwards',easing:'ease-out'}
  if(!promoted){
    if(fill>base)gain.animate([scale(base),scale(fill)],timing)
    return
  }
  // Show the old tier filling before resetting to the new tier's remainder.
  // The last tier has no further target, so its meter stays full.
  const start=fraction(before,before.total)
  const crossing={...timing,duration:1050,easing:'linear'}
  owned.animate([{...scale(start),offset:0},{...scale(start),offset:.58},{...scale(0),offset:.59},scale(0)],crossing)
  gain.animate([scale(start),{...scale(1),offset:.38},{...scale(1),offset:.58},
    {...scale(current.next?0:1),offset:.59},scale(fill)],crossing)
  dialog.querySelector('.reached img').animate([scale(1),{transform:'scale(1.3)'},scale(1)],{delay:710,duration:340})
}

export function showProgress(g,opener){
  const u=g.player,h=u.hero
  const progress=progressAtMatch(g),axes=teamComparison(g)
  const dialog=document.createElement('dialog')
  dialog.className='profitReport'
  dialog.setAttribute('aria-labelledby','profitTitle')
  const title=g.winner?'defeat':'victory'
  dialog.innerHTML=`<header>
    <img src="assets/${title}.png" alt="${g.winner?'Defeat':'Victory'}">
    <h2 id="profitTitle">Match performance</h2>
    <button type="button" aria-label="Close performance" autofocus>×</button>
  </header>
  <div class="profitBody">
    <section class="profitHero">
      <div><img src="${art(h)}" alt=""></div>
      <h3>${h.name}</h3>
      <small><img src="${laneSymbol(h.lane,true)}" alt="">${h.lane}</small>
      <b>${u.kills} / ${u.deaths} / ${u.assists}</b>
    </section>
    ${meter(progress)}
    ${chart(axes)}
  </div>`
  const buttons=[...dialog.querySelectorAll('[data-axis]')]
  const points=dialog.querySelectorAll('circle')
  const detail=dialog.querySelector('.comparison')
  let index=0,closing=false
  function select(i){
    index=(i+buttons.length)%buttons.length
    buttons.forEach((b,j)=>{
      b.setAttribute('aria-pressed',j===index)
      points[j].classList.toggle('chosen',j===index)
    })
    const a=axes[index]
    detail.innerHTML=`<b>${a.label}</b> · Team best <strong>${a.best}</strong><small>${a.detail}</small>`
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function close(){
    if(closing)return
    closing=true
    if(reduced.matches)return dialog.close()
    transition(dialog,profit.out).onfinish=()=>dialog.close()
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onclose=()=>{
    dialog.remove()
    if(opener.isConnected)opener.focus({preventScroll:true})
  }
  dialog.querySelector('header button').onclick=close
  buttons.forEach((button,i)=>button.onclick=()=>select(i))
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    if(e.key.toLowerCase()==='p'&&!e.repeat)close()
    const direction={ArrowLeft:1,ArrowRight:-1,ArrowDown:1,ArrowUp:-1}[e.key]
    if(!direction)return
    e.preventDefault()
    select(index+direction)
    buttons[index].focus()
  }
  select(0)
  document.body.append(dialog)
  dialog.showModal()
  if(!reduced.matches){
    transition(dialog,profit.in)
    animateGain(dialog,progress)
  }
}
