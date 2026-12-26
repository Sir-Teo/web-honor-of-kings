import {secondsLeft} from './match-clock.js'
import {skillForm,reportTitle} from './skill-form.js'
import {art,skillImage} from './heroes.js'
import {items,wealth} from './equipment.js'
import {teamGold,showGoldLead} from './economy.js'
import {respawnSeconds} from './respawn.js'
import {allyState,lowHealth} from './allies.js'
import {estimate,ultimateEstimate,itemEstimate} from './score-signals.js'
import {riverObjective} from './objective-banners.js'
import {time} from './match-ui.js'
import {reportUnit} from './skill-preview.js'
import {basePower} from './strikes.js'
import {defense} from './mitigation.js'
import {actives} from './item-skills.js'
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
  if(!item)return ''
  if(u.team!==g.player.team){
    const left=itemEstimate(g,u,item.id)
    return left?'~'+left:''
  }
  if(u.inactiveRoam===item.id)return ''
  if(item.roam?.skill)return secondsLeft(roamCooldown(g,u))||''
  const ready=actives[item.id]?.ready||passiveTimers[item.id]
  return ready&&secondsLeft(u[ready],g.time)||''
}

function field(root,selector){
  const node=root.querySelector(selector)
  let last
  return value=>{
    if(value===last)return
    last=value
    node.textContent=value
  }
}

// Defeats and return times are public. Living opponents only share their
// current health while the team can see them, even in the stats view.
export function liveHealth(g,u){
  const ally=u.team===g.player.team
  if(!u.hp){
    const seconds=Math.max(1,respawnSeconds(u.deadUntil,g.time))
    const here=u.sanctuary&&(ally||!g.concealed(u,g.player.team))
    return {state:here?'revive':'dead',seconds,label:(here?'Revives here in ':'Returns in ')+seconds+'s'}
  }
  if(!ally&&g.concealed(u,g.player.team))return {state:'hidden',label:'Out of sight'}
  const hp=Math.min(100,Math.ceil(100*u.hp/u.max))
  return {state:lowHealth(u)?'critical':'alive',hp,label:hp+'% HP'}
}

function row(panel,g,u){
  const hero=document.createElement('div')
  hero.className='liveHero'+(u===g.player?' liveYou':'')
  hero.innerHTML=`<div class="livePortrait"><img src="${art(u.hero)}" alt=""><b></b><em aria-hidden="true"></em>
      <div class="liveHealth" role="img"></div>
    </div>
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
  const health=hero.querySelector('.liveHealth')
  const counters=[1,2,3,4].map(n=>field(hero,`.liveStats span:nth-of-type(${n}) b`))
  const common=field(hero,'.liveSlots span:first-child b'),ult=field(hero,'.liveSlots span:nth-child(2) b')
  const ultIcon=hero.querySelector('.liveSlots span:nth-child(2) img')
  const slots=[...hero.querySelectorAll('i img')],bag=[]
  const cooldowns=slots.map((_,i)=>field(hero,`.liveSlots i:nth-of-type(${i+1}) b`))
  const values=labels.map((_,i)=>field(hero,`.liveValues span:nth-child(${i+1}) b`))
  let build,shownForm,lastState,lastLabel
  return stats=>{
    level(u.level)
    const {state,hp,seconds,label}=liveHealth(g,u)
    revive(seconds??'')
    if(lastState!==state||lastLabel!==label){
      lastState=hero.dataset.health=state
      lastLabel=label
      health.setAttribute('aria-label',u.hero.name+' · '+label)
      if(hp)health.style.setProperty('--hp',hp+'%')
      else health.style.removeProperty('--hp')
    }
    counters[0](u.kills);counters[1](u.deaths);counters[2](u.assists);counters[3](wealth(u))
    if(u.team===g.player.team){
      common(secondsLeft(u.commonReady,g.time)||'')
      const {state,seconds}=allyState(g,u)
      const form=state==='active'?skillForm(u,2,g.time):undefined
      if(form!==shownForm){
        if(form?.icon!==shownForm?.icon)ultIcon.setAttribute('src',skillImage(u.hero,2,form))
        ultIcon.setAttribute('alt',form?reportTitle(u.hero,2,form)+' · Active':'Ultimate')
        ultIcon.parentElement.classList.toggle('recast',!!form)
        shownForm=form
      }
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
    return seconds
  }
}

function team(panel,g,t){
  panel.innerHTML=`<header>
    <strong>${t?'Red':'Blue'} <small></small></strong>
    <span><img src="assets/live-dragon.png" alt="River bosses"><b></b></span>
    <span><img src="assets/live-tower.png" alt="Towers"><b></b></span>
    <span><img src="assets/live-gold.png" alt="Team gold"><b></b></span>
    <em></em>
  </header>`
  const rows=g.heroes.filter(u=>u.team===t).map(u=>row(panel,g,u))
  const availability=field(panel,'header small')
  let lastGold
  const score=field(panel,'header em'),gold=field(panel,'header span:last-of-type b')
  const bosses=field(panel,'header span:first-of-type b'),towers=field(panel,'header span:nth-of-type(2) b')
  return (stats,total)=>{
    score(g.score[t])
    let taken=0,fallen=0
    for(const o of g.objectives)if(o.team===t&&riverObjective(o.name))taken++
    for(const d of g.defenses)if(d.kind==='tower'&&d.team!==t&&!d.hp)fallen++
    bosses(taken)
    towers(fallen)
    let alive=0,next=Infinity
    for(const update of rows){
      const seconds=update(stats)
      if(seconds)next=Math.min(next,seconds)
      else alive++
    }
    availability(alive+' alive'+(next<Infinity?' · Next in '+next+'s':''))
    if(lastGold!==total){
      lastGold=total
      gold(total.toLocaleString('en-US'))
    }
  }
}

// Build once on demand. The read-only layer never takes focus or the
// movement pointer. A second finger can switch views while walking.
export function liveScore(button,g){
  const layer=document.createElement('aside')
  layer.id='liveScore'
  layer.hidden=true
  layer.setAttribute('aria-label','Live scoreboard')
  button.after(layer)
  let refresh,keyboard,stats
  function show(byKey,values){
    keyboard=byKey
    stats=values
    if(!refresh){
      layer.innerHTML='<div><section></section><section></section><footer><time></time> · <b></b> gold · <span></span></footer></div>'
      const teams=[...layer.querySelectorAll('section')].map((panel,i)=>team(panel,g,i))
      const clock=field(layer,'time'),hint=field(layer,'footer span'),lead=layer.querySelector('footer b')
      refresh=()=>{
        clock(time(g.time))
        hint(keyboard?(stats?'Release Shift for equipment':'Hold Shift for stats'):
          (stats?'Slide up for equipment':'Slide down for stats'))
        if(layer.classList.contains('showValues')!==stats)layer.classList.toggle('showValues',stats)
        const gold=teamGold(g)
        showGoldLead(lead,gold)
        teams.forEach((update,i)=>update(stats,gold[i]))
      }
    }
    refresh()
    layer.hidden=false
  }
  return {
    show,
    close(){layer.hidden=true},
    update(){if(!layer.hidden)refresh()}
  }
}
