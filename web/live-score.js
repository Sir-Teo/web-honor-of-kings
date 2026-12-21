import {secondsLeft} from './match-clock.js'
import {art,skillImage} from './heroes.js'
import {items,wealth} from './equipment.js'
import {respawnSeconds} from './respawn.js'
import {allyState} from './allies.js'
import {estimate,ultimateEstimate} from './score-signals.js'
import {riverObjective} from './objective-banners.js'
import {time} from './match-ui.js'
import {reportUnit} from './skill-preview.js'
import {basePower} from './strikes.js'
import {defense} from './mitigation.js'
import {actives} from './active-items.js'
import {roamCooldown} from './roaming.js'

// HeroValueInfo uses this order on both sides. Rebuild public stats from
// the loadout just as the hero report does, even for a hidden enemy.
const labels=[['HP','Max HP'],['ATK','Physical attack'],['MAG','Magic attack'],
  ['DEF','Physical defense'],['M.DEF','Magic defense']]
export function buildStats(record){
  const u=reportUnit(record)
  return [u.max,basePower(u,0),u.magic,defense(u,0,false),defense(u,0,true)].map(Math.round)
}

const passiveTimers={1127:'curtainReady',1227:'manaShieldReady',1337:'reviveReady'}
export function itemTimer(g,u,item){
  if(!item||u.team!==g.player.team)return ''
  if(u.inactiveRoam===item.id)return ''
  if(item.roam?.skill)return secondsLeft(roamCooldown(g,u))||''
  const ready=actives[item.id]?.ready||passiveTimers[item.id]
  return ready&&secondsLeft(u[ready],g.time)||''
}

function field(root,selector){
  const node=root.querySelector(selector)
  return value=>{
    const text=String(value)
    if(node.textContent!==text)node.textContent=text
  }
}

function row(panel,g,u){
  const hero=document.createElement('div')
  hero.className='liveHero'+(u===g.player?' liveYou':'')
  hero.innerHTML=`<div class="livePortrait"><img src="${art(u.hero)}" alt=""><b></b><em></em></div>
    <div class="liveStats"><strong>${u.hero.name}</strong>
      <span><img src="assets/live-kill.png" alt="Kills"><b></b></span>
      <span><img src="assets/live-death.png" alt="Deaths"><b></b></span>
      <span><img src="assets/live-assist.png" alt="Assists"><b></b></span>
      <span><img src="assets/live-coin.png" alt="Gold"><b></b></span>
    </div>
    <div class="liveSlots">
      <span><img src="assets/skills/common-${u.common}.png" alt="Common skill"><b></b></span>
      <span><img src="${skillImage(u.hero,2)}" alt="Ultimate"><b></b></span>
      ${'<i><img hidden alt=""><b></b></i>'.repeat(6)}
    </div>
    <div class="liveValues">${labels.map(([short,full])=>
      `<span><small aria-label="${full}">${short}</small><b></b></span>`).join('')}</div>`
  panel.append(hero)
  const level=field(hero,'.livePortrait b'),revive=field(hero,'.livePortrait em')
  const counters=[1,2,3,4].map(n=>field(hero,`.liveStats span:nth-of-type(${n}) b`))
  const common=field(hero,'.liveSlots span:first-child b'),ult=field(hero,'.liveSlots span:nth-child(2) b')
  const slots=[...hero.querySelectorAll('i img')],bag=[]
  const cooldowns=slots.map((_,i)=>field(hero,`.liveSlots i:nth-of-type(${i+1}) b`))
  const values=labels.map((_,i)=>field(hero,`.liveValues span:nth-child(${i+1}) b`))
  let build
  return stats=>{
    level(u.level)
    revive(u.hp?'':Math.max(1,respawnSeconds(u.deadUntil,g.time)))
    const value=wealth(u)
    counters[0](u.kills);counters[1](u.deaths);counters[2](u.assists);counters[3](value)
    if(u.team===g.player.team){
      common(secondsLeft(u.commonReady,g.time)||'')
      const {state,seconds}=allyState(g,u)
      ult(state==='cooldown'?seconds:state==='locked'?'–':state==='mana'?'MP':'')
    }else{
      // Enemy timers are only the estimates explicitly marked in Signals.
      const spell=estimate(g,u),last=ultimateEstimate(g,u)
      common(spell?'~'+spell:'')
      ult(last?'~'+last:'')
    }
    for(let i=0;i<slots.length;i++){
      const index=u.bag[i],item=items[index]
      cooldowns[i](itemTimer(g,u,item))
      const inactive=item&&u.inactiveRoam===item.id
      const state=inactive?-index-1:index
      if(bag[i]===state)continue
      bag[i]=state
      const img=slots[i]
      img.hidden=!item
      img.parentElement.classList.toggle('roamInactive',!!inactive)
      if(item){img.src=item.icon;img.alt=item.name+(inactive?' · Inactive':'')}
      else{img.removeAttribute('src');img.alt=''}
    }
    if(stats){
      const key=[u.level,u.common,u.inactiveRoam,...u.ranks,...u.bag].join(',')
      if(key!==build){
        build=key
        buildStats(u).forEach((value,i)=>values[i](value))
      }
    }
    return value
  }
}

function team(panel,g,t){
  panel.innerHTML=`<header>
    <strong>${t?'Red':'Blue'}</strong>
    <span><img src="assets/live-dragon.png" alt="River bosses"><b></b></span>
    <span><img src="assets/live-tower.png" alt="Towers"><b></b></span>
    <span><img src="assets/live-gold.png" alt="Team gold"><b></b></span>
    <em></em>
  </header>`
  const rows=g.heroes.filter(u=>u.team===t).map(u=>row(panel,g,u))
  const score=field(panel,'header em'),gold=field(panel,'header span:last-of-type b')
  const bosses=field(panel,'header span:first-of-type b'),towers=field(panel,'header span:nth-of-type(2) b')
  return stats=>{
    score(g.score[t])
    bosses(g.objectives.filter(o=>o.team===t&&riverObjective(o.name)).length)
    towers(g.defenses.filter(d=>d.kind==='tower'&&d.team!==t&&!d.hp).length)
    gold(rows.reduce((sum,update)=>sum+update(stats),0).toLocaleString('en-US'))
  }
}

// Build once on demand. The read-only layer never takes focus or the
// movement pointer. A second finger can switch views while walking.
export function liveScore(button,g,signal,openReport){
  const layer=document.createElement('aside')
  layer.id='liveScore'
  layer.hidden=true
  layer.setAttribute('aria-label','Live scoreboard')
  button.after(layer)
  let owner=null,timer,refresh,suppressClick=false,stats=false,origin
  function switchView(showStats){
    if(owner===null||stats===showStats)return
    stats=showStats
    if(!layer.hidden)refresh()
  }
  function show(){
    if(!refresh){
      layer.innerHTML='<div><section></section><section></section><footer><time></time> · <span></span></footer></div>'
      const teams=[...layer.querySelectorAll('section')].map((panel,i)=>team(panel,g,i))
      const clock=field(layer,'time'),hint=field(layer,'footer span')
      refresh=()=>{
        clock(time(g.time))
        hint(owner==='Tab'?(stats?'Release Shift for equipment':'Hold Shift for stats'):
          (stats?'Slide up for equipment':'Slide down for stats'))
        if(layer.classList.contains('showValues')!==stats)layer.classList.toggle('showValues',stats)
        for(const update of teams)update(stats)
      }
    }
    if(owner!=='Tab')suppressClick=true
    refresh()
    layer.hidden=false
  }
  function start(id){
    if(owner!==null)return
    owner=id
    timer=setTimeout(show,200)
  }
  function close(){
    clearTimeout(timer)
    owner=null
    stats=false
    layer.hidden=true
  }
  button.onclick=e=>{if(owner===null&&(!suppressClick||!e.detail))openReport()}
  button.onpointerdown=e=>{
    if(e.button!==0||owner!==null)return
    suppressClick=false
    origin=e.clientY
    button.setPointerCapture(e.pointerId)
    start(e.pointerId)
  }
  button.onpointermove=e=>{
    if(e.pointerId!==owner)return
    if(e.clientY-origin>34)switchView(true)
    if(e.clientY-origin<15)switchView(false)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    button.addEventListener(type,e=>{
      if(owner!==e.pointerId)return
      // A non-primary touch won't generate the compatibility click.
      const tap=type==='pointerup'&&layer.hidden&&!e.isPrimary&&e.pointerType==='touch'
      close()
      if(tap)openReport()
    },{signal})
  }
  signal.addEventListener('abort',close,{once:true})
  return {
    press(shift){start('Tab');if(owner==='Tab')switchView(shift)},
    shift(down){if(owner==='Tab')switchView(down)},
    release(){
      if(owner!=='Tab')return
      const quick=layer.hidden
      close()
      if(quick)openReport()
    },
    close,
    update(){if(!layer.hidden)refresh()}
  }
}
