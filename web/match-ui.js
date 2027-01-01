import {towerDisruption} from './lane-data.js'
import {awakened,awakeningStatus} from './awakening.js'
import {displayTable} from './report-update.js'
import {sideReward} from './portal.js'
import {soloRewards,allyClear} from './hunting.js'
import {objectiveSmite} from './objective-smite.js'
import {bossQuote} from './river-income.js'
import {matchSecond,secondsLeft,tenthsLeft,impactCountdown} from './match-clock.js'
import {showMapReplay,reviewControls} from './map-replay.js'
import {versus} from './loading.js'
import {respawnSeconds} from './respawn.js'
import {combatPanel} from './fight-report.js'
import {golemState} from './jungle.js'
import {bindCampGuide,healthBand} from './camp-guide.js'
import {reportKeys} from './report-keys.js'
import {revealReport,revealHighlights} from './report-motion.js'
import {matchRanks} from './match-ranks.js'
import {matchAwards,badges,highlight} from './awards.js'
import {showMvp} from './mvp.js'
import {actorIcon,objectiveBanner} from './objective-banners.js'
import {heroTotals} from './history.js'
import {emblem,earned} from './proficiency.js'
import {showProgress} from './progress-report.js'
import {bindScoreSignals,signalBoard,estimate,ultimateEstimate,itemEstimate,spellStatus,ultimate} from './score-signals.js'
import {lanePressure,alliedAdvances,defenseName,troopBadge} from './lane-pressure.js'
import {laneNames,pathFreeze,vanguardPlan} from './shadow.js'
import {sendSignal,visibleTroop,signalCooling,objectiveOrder,currentObjective,waveTeam,defenseTeam} from './signals.js'
import {inSight} from './vision.js'
import {heroReport} from './hero-report.js'
import {laneBadge} from './lanes.js'
import {catchUpPercent,withCatchUp} from './experience.js'
import {maxLevel} from './skill-order.js'
import {towerRewards,repairing,repairRate,guarded,unsupportedDamage,protectionRate,protectionPercent,towerDivers} from './structures.js'
import {bounty} from './rewards.js'
import {soloWave} from './farming.js'
import {formation,riverArrival} from './waves.js'
import {spiritIcon} from './vision-spirit.js'
import {economyChart,teamGold} from './economy.js'
import {bossName,nextPit} from './river.js'
import {phaseOf,shadowSpawn,stormSpawn} from './river-clock.js'
import {pitGuide,bindPitGuides} from './pit-guide.js'
import {objectiveWalks} from './objective-walk.js'
import {items,wealth,exactWealth,indexOf} from './equipment.js'
import {skillForm,reportTitle} from './skill-form.js'
import {art,cardArt,skillIcon} from './heroes.js'
import {commonSkills,equippedSpell} from './common.js'

export function loading(g){
  const total=heroTotals()[g.player.hero.id]||0
  const side=team=>`<div class="lineup" role="group" aria-label="${team?'Red':'Blue'} team">${g.heroes.filter(u=>u.team===team).map(u=>{
    const card=cardArt(u.hero),portrait=card||art(u.hero)
    return `<article class="${u===g.player?'you':''}" data-team="${u.team}" data-hero="${u.hero.id}" aria-busy="true">
      <figure class="${card?'bust':'avatar'}" style="--portrait:url(${portrait})"><img src="${portrait}" alt=""></figure>
      ${laneBadge(u,g.player)}${u===g.player?emblem(total,true):''}
      <div><b>${u.hero.name}</b><small>${u===g.player?'You · ':''}${u.hero.lane}</small></div>
      <span><i style="--spell:url(assets/skills/common-${u.common}.png)"></i><em>${commonSkills[u.common].name}</em></span>
      <i class="heroProgress" role="progressbar" aria-label="${g.practice?(u.team?'Enemy · ':'You · '):''}${u.hero.name} loading" aria-valuenow="0"></i>
      <button class="inspectHero" aria-controls="heroHint" aria-expanded="false" title="Skills and loadout"
        aria-label="Inspect ${u===g.player?'your hero':u.team?'enemy':'ally'} · ${u.hero.name} · ${u.hero.lane} · ${commonSkills[u.common].name}"></button>
    </article>`
  }).join('')}</div>`
  return `<section class="loading${g.practice?' solo':''}">
    <header><img src="assets/logo.png" alt="Honor of Kings"><b>Hero’s Gorge &nbsp; · &nbsp; ${g.practice?'Practice':'5v5'}</b><button>Back to heroes</button></header>
    ${side(0)}
    ${versus(g)}
    ${side(1)}
    <footer><progress value="0" max="100" aria-label="Battlefield loading"></progress><p role="status">Loading battlefield…</p><small>Select a hero for skills and loadout</small></footer>
  </section>`
}

export function time(t){
  // Keep the visible clock on the same second as passive income.
  const seconds=matchSecond(t)
  return [Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
}
export function scoreDisplay(button,g){
  button.innerHTML=`<time></time><span id="frameRate" aria-live="off" hidden></span>
    <span class="teamScore"><b></b>VS<b></b></span>
    <span class="personalScore"><span title="Kills"></span><span title="Deaths"></span><span title="Assists"></span></span>`
  const fps=button.querySelector('#frameRate')
  const fields=button.querySelectorAll('time,b,.personalScore span')
  // Only this renderer owns these labels. Compare counters before
  // formatting them or touching the score's accessible description.
  const last=[]
  let clock,changed
  const count=(n,label)=>n+' '+label+(n===1?'':'s')
  function set(i,value){
    if(last[i]===value)return
    if(i&&(last[i]>=100)!==(value>=100))fields[i].classList.toggle('threeDigits',value>=100)
    last[i]=value
    if(i===0)clock=time(value)
    fields[i].textContent=i===0?clock:value
    changed=true
  }
  return ()=>{
    if(fps.hidden===g.settings.showFps)fps.hidden=!g.settings.showFps
    const {kills,deaths,assists}=g.player
    changed=false
    set(0,matchSecond(g.time))
    set(1,g.score[0])
    set(2,g.score[1])
    set(3,kills)
    set(4,deaths)
    set(5,assists)
    if(changed)button.setAttribute('aria-description',
      `Blue ${g.score[0]}, Red ${g.score[1]} at ${clock}. ${count(kills,'kill')}, ${count(deaths,'death')}, ${count(assists,'assist')}.`)
  }
}

export {wealth}
const teamName=t=>t?'Red':'Blue'
const sum=(players,stat)=>players.reduce((value,u)=>value+stat(u),0)
const metrics=[
  ['Hero damage',u=>u.damage],
  ['Damage taken',u=>u.taken],
  ['Structures',u=>u.structureDamage],
  ['Gold',exactWealth],
  ['Ally healing',u=>u.healing]
]
export {mvp} from './awards.js'
function readiness(g,u){
  if(g.winner!==null)return ''
  const ally=u.team===g.player.team
  const spell=equippedSpell(u)
  const label=ally||estimate(g,u)?spellStatus(g,u):spell.name
  const tag=(name,icon,status)=>`<span title="${name===status?name:name+' · '+status}" class="${status==='Ready'?'ready':''}">${icon}${status}</span>`
  const common=tag(spell.name,`<img alt="${spell.name}" src="assets/skills/common-${u.common}.png">`,label)
  const left=ultimateEstimate(g,u)
  const form=ally&&u.hp?skillForm(u,2,g.time):undefined
  const ult=(ally?u.hp:left)?tag('Ultimate · '+reportTitle(u.hero,2,form),skillIcon(u.hero,2,form),ally?ultimate(g,u):'~'+left+'s'):''
  let gear=''
  if(!ally&&(g.moonReports||g.curtainReports||g.manaShieldReports)){
    for(const i of new Set(u.bag)){
      const item=items[i],seconds=itemEstimate(g,u,item.id)
      if(item.id===1239&&u.bag.includes(indexOf(1242)))continue
      if(seconds)gear+=`<span class="gearTimer" title="${item.name} · ~${seconds}s"><img alt="${item.name}" src="${item.icon}">~${seconds}s</span>`
    }
  }
  return `<span class="boardSkills">${common}${ult}${gear}</span>`
}

function boards(g,metric,awards){
  const gold=teamGold(g)
  return [0,1].map(t=>{
    const team=g.heroes.filter(u=>u.team===t)
    const stat=metrics[metric]?.[1]
    const total=stat?sum(team,stat):0
    const towers=g.towers?.[t]??g.defenses.filter(d=>d.kind==='tower'&&d.team!==t&&!d.hp).length
    return `<section class="board">
      <header><b>${teamName(t)} team</b><span>${towers} towers</span>
        ${awards&&!stat?'<button type="button" class="toggleHighlights" aria-keyshortcuts="H" title="Show highlights for both teams (H)">Highlights</button>':''}
        <strong>${gold[t].toLocaleString('en-US')} gold</strong></header>
      ${team.map(u=>`<div role="button" tabindex="0" aria-haspopup="dialog" aria-label="Inspect ${u.hero.name}" data-player="${g.heroes.indexOf(u)}" class="${u===g.player?'you':''}">
        <img alt="" src="${art(u.hero)}">${g.winner===null&&!u.hp?`<span class="boardRespawn">${Math.max(1,respawnSeconds(u.deadUntil,g.time))}</span>`:''}
        ${laneBadge(u,g.player)}<span class="identity">${u.hero.name}<small>Lv. ${u.level} · ${wealth(u)} gold</small>${g.winner===null&&g.firstBlood&&u.bountyStep?`<small class="bounty">Bounty ${bounty(u)}</small>`:''}</span>
        ${stat?`<span class="measure"><b>${Math.floor(stat(u)).toLocaleString('en-US')}</b> ${total?(100*stat(u)/total).toFixed(1):0}%<meter min="0" max="${total||1}" value="${stat(u)}"></meter></span>`:
          `<span class="boardLoadout"><span class="gear">${u.bag.map((i,j)=>`<img data-slot="${j}" alt="${items[i].name}" title="${items[i].name}" src="${items[i].icon}">`).join('')}</span>${readiness(g,u)}${badges(awards?.get(u))}</span>
          <span class="kda">${u.kills} / ${u.deaths} / ${u.assists}<small>${g.winner===null&&u.deadUntil>g.time?'Revive '+respawnSeconds(u.deadUntil,g.time)+'s':Math.floor(u.damage)+' dmg'}</small></span>`}
        ${awards?.get(u).mvp?'<span class="mvp"><img src="assets/mvp.png" alt="MVP"></span>':''}
      </div>`).join('')}
    </section>`
  }).join('')
}
function bindHighlights(content,g,awards,history){
  const switches=content.querySelectorAll('.toggleHighlights')
  for(const button of switches)button.onclick=()=>{
    const active=content.classList.toggle('showHighlights')
    // Keep the focused hero and scroll position when switching both teams.
    for(const control of switches){
      control.textContent=active?'Equipment':'Highlights'
      control.title=`Show ${control.textContent.toLowerCase()} for both teams (H)`
    }
    for(const row of content.querySelectorAll('[data-player]')){
      const u=g.heroes[row.dataset.player]
      if(active){
        row.querySelector('.boardLoadout').insertAdjacentHTML('afterend',highlight(awards.get(u),time))
        const label=row.querySelector('.medalLabel,.noMedals').textContent
        row.setAttribute('aria-label',`View ${u.hero.name} awards · ${label}`)
      }else{
        row.querySelector('.medalHighlight,.noMedals').remove()
        row.setAttribute('aria-label',`Inspect ${u.hero.name}`)
      }
    }
    if(active)revealHighlights(content,history)
  }
}
function assignmentRow(g,team,label,columns,style){
  const helpers=team.map(({name,status})=>`<span>${name} <b>${status}</b></span>`).join('')
  return `<tfoot><tr><td colspan="${columns}"><div class="${style}">
    <strong>${label} · ${secondsLeft(g.call.until,g.time)}s left</strong>
    ${helpers||'<span>No allies available</span>'}</div></td></tr></tfoot>`
}

export function structureReport(g){
  if(g.winner!==null)return ''
  const percent=d=>d.hp?Math.ceil(d.hp/d.max*100)+'%':'—'
  function health(d){
    if(!d?.hp)return ''
    const plate=d.shield>0?`<small class="structurePlate">+${Math.ceil(d.shield)} shield</small>`:''
    return `<small class="structureHP">${Math.ceil(d.hp)} / ${d.max} HP</small>`+plate
  }
  const team=defenseTeam(g)
  const post=team&&g.call.objective
  const marked=(side,lane)=>post?.team===side&&post.lane===lane?' class="markedDefense"':''
  const sides=[g.player.team,1-g.player.team]
  const lanes=['Clash','Mid','Farm']
  const wait=signalCooling(g)
  const advances=alliedAdvances(g)
  const reduction=Math.round(100*(1-unsupportedDamage))+'%'
  const solo=protectionRate(g.time,1),extra=protectionRate(g.time,2)-solo
  function signal(d){
    if(!d?.hp||g.locked(d))return ''
    const ally=d.team===g.player.team
    const attack=ally?'Defend':'Attack'
    const name=d.kind==='base'?'crystal':['','high ground','inner','outer'][d.tier]
    const label=attack+' '+(d.kind==='base'?name:lanes[d.lane]+' Lane '+name+' tower')
    const guard=guarded(g,d)
    const icon=guard?'guard-'+(ally?'blue':'red'):'signal-'+(ally?'gather':'attack')
    const info=label+(guard?' · '+reduction+' damage reduction':'')+(wait?' · Signal cooling down':'')
    const run=advances.get(d)
    const cover=run?.blocker?'<small class="contested">Wave contested</small>':
      run&&Number.isFinite(run.seconds)?'<small class="waveCover">'+(run.seconds?'Wave ~'+Math.ceil(run.seconds)+'s':'Minions in range')+'</small>':''
    return `${cover}<button data-rally="structure-${g.defenses.indexOf(d)}" title="${info}" aria-label="${info}" ${wait?'disabled':''}>
      <img src="assets/${icon}.png" alt="">${wait?'Wait':attack+' '+name}</button>`
  }
  function spirit(team,i){
    if(team!==g.player.team)return ''
    const s=g.spirits?.find(s=>s.team===team&&s.lane===i)
    if(!s||s.state==='sealed')return ''
    const seconds=end=>secondsLeft(end,g.time)+'s'
    const state=s.state==='ready'?'Wake at ruin':s.state==='running'?'On the move':
      s.state==='watching'?'Watching · '+seconds(s.until):'Returns in '+seconds(s.readyAt)
    const icon=s.state==='cooldown'?'watch-blue':spiritIcon(s,team)
    return `<small class="visionSpirit"><img src="assets/map-${icon}.png" alt="">Vision Spirit<br>${state}</small>`
  }
  function reward(d){
    if(!d||d.team===g.player.team||g.locked(d))return ''
    const {gold,xp}=towerRewards(g,d).find(r=>r.hero===g.player)
    const gain=Math.round(withCatchUp(xp,catchUpPercent(g,g.player))*10)/10
    return `<small class="structureReward">${gold}g${g.player.level<maxLevel?' · '+gain+' XP':''}</small>`
  }
  function lane(team,i){
    const row=g.defenses.filter(d=>d.team===team&&d.lane===i).sort((a,b)=>b.tier-a.tier)
    const front=row.find(d=>d.hp)
    const count=front?towerDivers(g,front):0
    const dive=count?`<small class="divers">${count} in range · −${protectionPercent(protectionRate(g.time,count))} damage</small>`:''
    const flower=team===g.player.team&&front?.tier===3&&g.dew.find(d=>d.tower===front)
    const dew=flower?`<small class="dew"><img src="assets/skills/dew.png" alt="">Dew ${flower.ready<=g.time+1e-8?'ready':secondsLeft(flower.ready,g.time)+'s'}</small>`:''
    const disabled=front?.stun>g.time+1e-8?`<small class="disruption">Disabled · ${tenthsLeft(front.stun,g.time)}s</small>`:''
    return row.map(percent).join(' / ')+health(front)+reward(front)+disabled+dew+spirit(team,i)+dive+signal(front)
  }
  const crystal=c=>percent(c)+' · '+(repairing(c,g.time)?'+'+repairRate+' HP/s':g.locked(c)?'Locked':'Exposed')+health(c)+signal(c)
  return `<table class="structure-report"><caption>Defenses · Outer / Inner / High ground
    <small>${g.bases[0].baseDefense.armor} armor · ${g.bases[0].baseDefense.resist} magic defense</small>
    <small>Your tower reward includes any nearby bonus.</small>
    <small>Shield · ${reduction} less damage without attacking minions</small>
    ${advances.size?'<small>Contested waves may stop to fight before entering range.</small>':''}
    <small>Heroes under enemy towers deal ${protectionPercent(solo)} less damage${extra?', plus '+protectionPercent(extra)+' per extra hero':''}.</small></caption>
    <thead><tr><th>Lane</th><th>Allies</th><th>Enemies</th></tr></thead>
    <tbody>${lanes.map((name,i)=>`<tr><th>${name}</th>${sides.map(team=>`<td${marked(team,i)}>${lane(team,i)}</td>`).join('')}</tr>`).join('')}
    <tr><th>Crystal</th>${sides.map(team=>`<td${marked(team)}>${crystal(g.bases[team])}</td>`).join('')}</tr></tbody>
    ${team?assignmentRow(g,team,g.call.label,3,'defenseTeam'):''}</table>`
}

export function clearReport(g){
  if(g.winner!==null)return ''
  const targets=lanePressure(g)
  if(!targets.length)return ''
  const team=waveTeam(g)
  let assignment=''
  const rows=targets.map(({index,d,squad,seconds,blocker},lane)=>{
    const [icon,name]=troopBadge(squad)
    const eta=blocker?'Contested':!Number.isFinite(seconds)?'Off route':seconds?'~'+Math.ceil(seconds)+'s':'In range'
    // A different deployment can become the leading wave in the same
    // lane. Only mark a row that still contains a called soldier.
    const marked=team&&squad.some(m=>g.call.squad.includes(m))
    if(marked)assignment=assignmentRow(g,team,laneNames[lane]+' call',4,'waveTeam')
    return `<tr${marked?' class="markedWave"':''}><th scope="row">${laneNames[lane]}</th>
      <td><img src="assets/map-${icon}.png" alt=""> ${squad.length} seen<small>${name}</small></td>
      <td>${defenseName(d)}<small class="${seconds<=6?'urgent':''}">${eta}</small></td>
      <td><button data-rally="wave-${index}" aria-label="Clear ${laneNames[lane]} Lane wave" ${signalCooling(g)?'disabled':''}>
      <img src="assets/signal-attack.png" alt="">Clear wave</button></td></tr>`
  }).join('')
  return `<table class="clear-report"><caption>Visible enemy waves
    <small>Estimated time to allied firing range</small></caption>
    <thead><tr><th>Lane</th><th>Wave</th><th>Defense</th><th>Signal</th></tr></thead><tbody>${rows}</tbody>${assignment}</table>`
}

export function waveReport(g){
  if(g.winner!==null||!Number.isFinite(g.wave))return ''
  const unit=(team,squad)=>{
    if(g.vanguards[team])return g.tempestWaves[team]?['Tempest Vanguard','tempest']:['Vanguard','vanguard']
    const side=team?'-red':'-blue'
    if(squad.includes('super'))return ['Super','super'+side]
    if(squad.includes('cannon'))return ['Cannon','cannon'+side]
    if(squad.includes('ballista'))return ['Ballista','cannon'+side]
    return [squad.length+' minions','troop'+side]
  }
  const cell=(team,lane)=>{
    const squad=g.vanguards[team]?[g.tempestWaves[team]?'tempest':'vanguard']:formation(g,team,lane,g.wave)
    const [name,icon]=unit(team,squad)
    const {gold,xp}=soloWave(squad,lane,g.wave)
    const eta=time(Math.round(riverArrival(team,lane,g.wave,g.vanguards[team],squad[0]==='super')))
    return `<td><span>${name}</span><small><img src="assets/map-${icon}.png" alt="">
      <time aria-label="Estimated river arrival ${eta}">~${eta}</time></small>
      <small class="waveValue">${gold}g · ${xp} XP</small></td>`
  }
  const team=g.player.team
  return `<table class="wave-report"><caption>Next wave in ${time(secondsLeft(g.wave,g.time))}
      <small>Estimated river arrival if unopposed</small>
      <small>Solo last hits against each wave before gear and catch-up</small></caption>
    <thead><tr><th>Lane</th><th>Allies</th><th>Enemies</th></tr></thead>
    <tbody>${laneNames.map((name,i)=>`<tr><th>${name}</th>${cell(team,i)}${cell(1-team,i)}</tr>`).join('')}</tbody></table>`
}

function smiteRow(g,unit){
  const smite=objectiveSmite(g,unit)
  return smite?`<div class="pit-smite${smite.damage?' available':''}${smite.lethal?' lethal':''}">
    <img src="assets/skills/common-smite.png" alt="">
    <div>${smite.u===g.player?'You':smite.u.hero.name} · <em>Smite${smite.damage?' '+smite.damage.toLocaleString('en-US'):''}</em></div>
    <b>${smite.status}</b></div>`:''
}

function buffReport(g){
  if(g.winner!==null)return ''
  const wait=signalCooling(g)
  function cell(camp){
    const {name,seen,pit}=golemState(g,camp)
    const ready=seen&&!camp.returning
    const state=pit?'Spawns in '+time(pit.seconds):!seen?'Out of sight':
      camp.returning?'Returning':g.settings.monsterHealth==='hide'?healthBand(camp):Math.ceil(camp.hp).toLocaleString('en-US')+' HP'
    if(!objectiveOrder(g,camp))return `<td>${state}</td>`
    const side=camp.side===g.player.team?'allied':'enemy'
    const action=ready?'Attack':'Assemble'
    return `<td><button data-rally="camp-${g.camps.indexOf(camp)}" ${wait?'disabled':''}
      aria-label="${action} · ${side} ${name} · ${state}">
      <img alt="" src="assets/signal-${ready?'attack':'gather'}.png">
      <span>${state}<small>${wait?'Signal cooling down':action}</small></span></button>${ready?smiteRow(g,camp):''}</td>`
  }
  const row=buff=>{
    const pair=g.camps.filter(c=>c.buff===buff)
    const {name}=golemState(g,pair[0])
    return `<tr><th class="${buff}">${name}</th>${[g.player.team,1-g.player.team].map(side=>cell(pair.find(c=>c.side===side))).join('')}</tr>`
  }
  return `<table class="buff-report"><caption>Jungle buffs <button data-jungle aria-keyshortcuts="J">Jungle map</button></caption>
    <thead><tr><th>Camp</th><th>Allied side</th><th>Enemy side</th></tr></thead>
    <tbody>${row('azure')}${row('crimson')}</tbody></table>`
}

function vanguardReport(g){
  if(g.winner!==null||!g.player.hp||!(g.player.summonUntil>g.time))return ''
  const {best,options}=vanguardPlan(g,g.player)
  if(!best)return ''
  return `<table class="vanguard-report"><caption>Shadow Vanguard · ${best.name} recommended
    <small>${best.reason} · ${secondsLeft(g.player.summonUntil,g.time)}s to summon</small>
    <small>Freezes enemy heroes for ${pathFreeze}s as it passes.</small></caption>
    <thead><tr><th>Lane</th><th>First defense</th><th>Visible enemies on path</th></tr></thead>
    <tbody>${options.map(o=>`<tr class="${o===best?'recommended':''}"><th>${o.name}</th>
      <td>${o.label} · ${o.health}%<small>~${o.seconds.toFixed(1)}s to reach</small></td>
      <td>${o.wave} minion${o.wave===1?'':'s'}${o.enemies.length?`<small>${o.enemies.join(', ')}</small>`:''}</td></tr>`).join('')}</tbody></table>`
}

function awakeningReport(g){
  const {player:p,time:t}=g
  if(!awakened(p,t))return ''
  const waves=g.tempestWaves[p.team]?g.vanguards[p.team]:0
  const allies=g.heroes.filter(u=>u.team===p.team&&awakened(u,t))
  const rows=allies.map(u=>{
    const status=awakeningStatus(u,t)
    return `<tr><th><img src="${art(u.hero)}" alt="">${u===p?'You':u.hero.name}</th>
      <td>${u.hp?status.shield:'Defeated'}</td><td>${u.hp?status.bolt:'—'}</td></tr>`
  }).join('')
  return `<table class="awakening-report"><caption class="river-clock">Storm Awakening · ${time(secondsLeft(p.stormUntil,t))}
    ${waves?`<small>${waves} Tempest Vanguard ${waves===1?'wave':'waves'} left · First lightning strike disables each tower for ${towerDisruption}s</small>`:''}</caption>
    <thead><tr><th>Ally</th><th>Shield</th><th>Lightning</th></tr></thead><tbody>${rows}</tbody></table>`
}
function pitHealth(g,unit,name,seen){
  if(!unit.hp)return ''
  if(!seen)return '<div class="pit-health unseen">Out of sight</div>'
  const hide=g.settings.monsterHealth==='hide'
  const reading=hide?`value="${unit.hp/unit.max}" aria-valuetext="${healthBand(unit)}"`:
    `max="${unit.max}" value="${unit.hp}"`
  const text=hide?'':Math.ceil(unit.hp).toLocaleString('en-US')+' HP'
  return `<div class="pit-health"><meter min="0" ${reading} aria-label="${name} health"></meter>${text}</div>`
}

function riverReport(g,walks){
  if(g.winner!==null)return ''
  const remaining=end=>time(secondsLeft(end,g.time))
  const {sprite,falcon,portal}=g
  function card(unit,key,location,name,state,reward,icon){
    const order=objectiveOrder(g,unit)
    const soon=order?.pit
    const seen=unit.hp&&(unit.sideObjective?!g.concealed(unit,g.player.team):inSight(g,unit,g.player.team))
    const health=pitHealth(g,unit,name,seen)
    if(seen&&unit.returning)state='Resetting'
    const gust=unit===falcon&&unit.impact
    if(seen&&gust&&!gust.hit&&gust.at>g.time&&!(unit.stun>g.time)&&inSight(g,gust,g.player.team))
      state='Gust in '+impactCountdown(gust.at,g.time)
    const wait=signalCooling(g)
    const action=soon?'Assemble':'Call attack'
    const rally=order?`<button data-rally="${key}" aria-label="${action} on ${name}" ${wait?'disabled':''}><img src="assets/signal-${soon?'gather':'attack'}.png" alt="">${wait?'Signal cooling down':action}</button>`:''
    const image=`<img src="assets/${icon}.png" alt="">`
    const guide=unit.boss?`<button data-boss-guide="${key}" aria-label="${name} attacks" aria-expanded="false" aria-controls="pit-guide-${key}">Attacks</button>`:''
    const walk=walks?.button(unit,key)||''
    const controls=guide||walk?`<div class="pit-actions">${guide}${rally}${walk}</div>`:rally
    return `<article data-pit="${key}"><small>${image}${location}</small><strong>${name}</strong><b>${state}</b>${health}${seen?smiteRow(g,unit):''}<span>${reward}</span>${controls}</article>`
  }
  const cards=g.bosses.map((b,index)=>{
    const storm=b===g.storm,upcoming=nextPit(g,b)
    const name=upcoming?.name??bossName(b)
    const pit=storm&&!b.hp&&!b.training?'Either pit':(b.spawn.x<50?'Upper river':'Lower river')
    const dark=upcoming?.dark??b.dark
    const effect=storm?'Team shields, lightning and tower disruption':b.buff==='tyrant'?
      (dark?'Chain lightning and move speed':'Reign · Chain lightning'):
      (dark?'Two waves + Shadow Vanguard summon':'Two waves of Vanguards')
    const at=b.hp?g.time:upcoming?.at??b.deadUntil
    const quote=bossQuote(g,b.buff,dark,at)
    const reward=!b.hp&&!storm&&!upcoming?'':`<b class="pit-payout">Your last hit · ${quote.last}</b>Ally secures · ${quote.team}<br>${effect}`
    const until=!b.training&&phaseOf(b).until
    const state=b.hp?(until&&until-g.time<=30?'Leaves in '+remaining(until):'Alive'):
      !storm&&!upcoming?'Unavailable':'Spawns in '+remaining(upcoming?.at??b.deadUntil)
    const icon=upcoming?.icon??(b.buff+(b.dark?'-dark':''))
    return card(b,index,pit,name,state,reward,'map-'+icon+(b.hp?'':'-down'))
  }).join('')
  function payout(unit){
    const base=sideReward(unit,unit.hp?g.time:unit.deadUntil)
    const split=allyClear(g,unit,base)
    if(split){
      const team=base.teamGold?'Includes '+base.teamGold+'g team bonus<br>':''
      return `If ${split.name} finishes now<b class="pit-payout">You get ${split.gold}g · ${split.xp} XP</b>${team}`
    }
    const {gold,xp}=soloRewards(g,[base])
    const team=base.teamGold?'Team +'+base.teamGold+'g each<br>':''
    return `<b class="pit-payout">${gold}g solo · ${xp} XP</b>${team}`
  }
  const portalState=portal.channel?'Channeling':portal.ready>=Math.min(sprite.deadUntil,600)?'Spent':portal.ready>g.time?'Ready in '+remaining(portal.ready):'Portal open'
  const clash=g.time<600?card(sprite,'sprite','Clash Lane',sprite.wild.name,
    sprite.hp?'Alive':portal.open?portalState:'Spawns in '+remaining(sprite.deadUntil),
    portal.open?(sprite.deadUntil<600?'Sprite returns in '+remaining(sprite.deadUntil):'Portal closes in '+remaining(600)):payout(sprite)+'Defeat it to open the portal','map-portal'):''
  const farm=falcon.deadUntil===Infinity?'':card(falcon,'falcon','Farm Lane',falcon.wild.name,
    falcon.hp?'Alive':'Spawns in '+remaining(falcon.deadUntil),payout(falcon)+'Dodge the wing gust','branch-farm')
  const next=g.practice?.river?'':g.time<shadowSpawn?'Dark bosses in '+remaining(shadowSpawn):
    g.time<stormSpawn?'Tempest Dragon in '+remaining(stormSpawn):''
  const active=g.practice?.river?'Practice · River stage fixed':''
  const guides=g.bosses.map((b,i)=>pitGuide(g,b,i)).join('')
  return `${awakeningReport(g)}<section class="river-report">${cards}${guides}${clash}${farm}</section>${next||active?`<p class="river-clock">${next||active}</p>`:''}`
}
function objectiveArt(o){
  const icon=o.name==='Crystal'?actorIcon('Crystal',1-o.team):objectiveBanner(o)?.icon
  return icon?`<img src="assets/${icon}.png" alt="">`:''
}
function timeline(g){
  return g.objectives.length?`<ol class="timeline">${g.objectives.slice().reverse().map(o=>
    `<li class="${o.team?'red':'blue'}"><time>${time(o.time)}</time><b>${teamName(o.team)}</b>
    <span>${objectiveArt(o)}${o.name}${o.lane==null?'':' · '+['Clash','Mid','Farm'][o.lane]}</span><small>${o.by}${o.steal?`<strong>Steal +${o.steal}g</strong>`:''}</small></li>`).join('')}</ol>`:
    '<p class="empty-log">Structure, boss and summon events will appear here.</p>'
}

export function scoreboard(dialog,g,actions){
  const awards=matchAwards(g)
  const panels=[['Overview'],['Statistics','stats'],['Objectives','record'],['Combat'],['Ranks','compare-rank']]
  const done=g.winner!==null,title=g.winner?'Defeat':'Victory'
  if(done&&g.replayKey)panels.push(['Replay'])
  const historyButtons=actions.reuse?
    '<button id="backHistory">Back to history</button><button id="reuseTeams" class="gold">Reuse teams</button>':
    '<button id="backHistory" class="gold">Back to history</button>'
  dialog.innerHTML=`<section class="results">
    <header>
      ${done&&g.proficiency?`<button type="button" class="proficiencyGain" aria-keyshortcuts="P" aria-haspopup="dialog" aria-label="Match performance and proficiency" title="Match performance and proficiency (P)">${emblem(g.proficiency)}<b>+${earned(g.winner)}</b><span>Progress (P)</span></button>`:''}
      <strong>${g.score[0]}</strong>
      <div>${done?`<img alt="${title}" src="assets/${title.toLowerCase()}.png">`:'<b>Battle overview</b>'}
      <small>${g.practice?'Practice':g.objectives.at(-1)?.name==='Surrender'?'Surrender':'Hero’s Gorge'} · ${g.difficulty} AI · <time>${time(g.time)}</time></small></div>
      <strong>${g.score[1]}</strong>
      ${done?'<button class="reportMvp" type="button" aria-label="View MVP" title="View MVP (V)" aria-keyshortcuts="V"><img src="assets/mvp.png" alt="">View<span> (V)</span></button>':''}
    </header>
    <nav>${panels.map(([label,icon],i)=>`<button data-panel="${i}" aria-keyshortcuts="${i+1}" aria-label="${label}">${icon?`<img src="assets/${icon}.png" alt="">`:''}${label}</button>`).join('')}</nav>
    <div class="report"></div>
    <footer>${actions.back?historyButtons:done?'<button id="lobby">Lobby</button><button id="leave">Hero selection</button><button class="gold" id="replay">Play again</button>':'<small id="scoreHint">Kills / Deaths / Assists</small><button id="jumpTeam" hidden>Enemies</button><button id="scoreSignals" aria-keyshortcuts="S" title="Team signals (S)">Signals</button><button class="gold" id="resume">Resume</button>'}</footer>
  </section>`
  if(g.practice&&done)dialog.querySelector('#leave').textContent='Heroes'
  const report=dialog.querySelector('.report')
  const tabs=[...dialog.querySelectorAll('[data-panel]')]
  if(done)dialog.querySelector('.reportMvp').onclick=()=>showMvp(g,g.player.team)
  const progress=dialog.querySelector('.proficiencyGain')
  if(progress)progress.onclick=()=>showProgress(g,progress)
  reportKeys(dialog.querySelector('.results'))
  let refresh,refreshCamp,refreshHero
  function inspect(u,slot,showAwards){
    refreshHero=heroReport(g,u,slot,time,actions.copyGear,awards,showAwards)
  }
  const signals=dialog.querySelector('#scoreSignals')
  if(signals){
    signals.onclick=()=>{
      if(signals.getAttribute('aria-pressed')==='true'){
        select(0)
        tabs[0].focus()
      }else select('signals')
    }
    dialog.querySelector('.results').onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('input,select'))return
      if(e.key.toLowerCase()==='j'&&report.querySelector('[data-jungle]')){
        e.preventDefault()
        if(!e.repeat)report.querySelector('[data-jungle]').click()
        return
      }
      if(e.key.toLowerCase()==='s'){
        e.preventDefault()
        if(!e.repeat)signals.click()
        return
      }
      if(!e.target.matches('[data-ping]')||!e.key.startsWith('Arrow'))return
      e.preventDefault()
      const rows=[...report.querySelectorAll('[data-sender]')]
      const row=e.target.closest('[data-sender]'),index=rows.indexOf(row)
      const buttons=[...row.querySelectorAll('[data-ping]:enabled')]
      const column=buttons.indexOf(e.target)
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        buttons[(column+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length].focus()
      }else{
        const next=rows[(index+(e.key==='ArrowUp'?-1:1)+rows.length)%rows.length]
        const key=e.target.dataset.ping
        const target=next.querySelector('[data-ping="'+key+'"]:enabled')||next.querySelector('[data-ping="spell"]')
        target.focus()
      }
    }
  }
  let review
  function reviewHit(hit,button){
    // Keep the actual combat panel. Rebuilding it would lose the open
    // recap, expanded attackers, damage filter and keyboard focus.
    const tools=reviewControls(hit,time,()=>select(3))
    review={at:hit.at,tools,button,scroll:report.scrollTop,nodes:[...report.children]}
    dialog.querySelector('.results footer').append(tools)
    tabs[5].focus({preventScroll:true})
    select(5,review)
  }
  function select(i,entry){
    refresh=refreshCamp=null
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    report.scrollTop=0
    if(review&&!entry){
      const {tools,button,nodes,scroll}=review
      review=null
      tools.remove()
      if(i===3){
        report.replaceChildren(...nodes)
        report.scrollTop=scroll
        button.focus({preventScroll:true})
        button.scrollIntoView({block:'nearest'})
        return
      }
    }
    if(signals){
      signals.setAttribute('aria-pressed',i==='signals')
      dialog.querySelector('#jumpTeam').hidden=i!=='signals'
      report.onscroll=null
      dialog.querySelector('#scoreHint').textContent=i==='signals'?'Choose a team message':i===4?'Select a column to sort':i===2?(g.practice?'Choose Attacks to practice':'Choose Attacks for dodge tips'):'Kills / Deaths / Assists'
    }
    if(i===5){
      showMapReplay(report,g,time,entry)
      return
    }
    if(i===4){
      refresh=matchRanks(report,g,inspect)
      return
    }
    if(i==='signals'){
      refresh=displayTable(report,()=>signalBoard(g))
      const jump=dialog.querySelector('#jumpTeam')
      const enemy=report.querySelector('.enemy')
      function atEnemies(){
        return enemy.getBoundingClientRect().top<=report.getBoundingClientRect().top+2||
          report.scrollTop+report.clientHeight>=report.scrollHeight-1
      }
      report.onscroll=()=>{jump.textContent=atEnemies()?'Allies':'Enemies'}
      jump.textContent='Enemies'
      jump.onclick=()=>{
        if(atEnemies())report.scrollTop=0
        else report.scrollTop+=enemy.getBoundingClientRect().top-report.getBoundingClientRect().top
      }
      bindScoreSignals(report,g,actions.resume,actions.running&&actions.beforeCommand)
      report.querySelector('[data-ping="spell"]').focus({preventScroll:true})
      return
    }
    if(i===3){
      refresh=combatPanel(report,g,time,tabs[5]?reviewHit:null)
      if(signals&&report.querySelector('.combatTabs'))dialog.querySelector('#scoreHint').textContent='T · Switch view'
      return
    }
    if(i===2){
      const walks=actions.running&&g.winner===null?objectiveWalks(g,actions.resume,actions.beforeCommand,actions.bindCommand):null
      const objectives=()=>vanguardReport(g)+riverReport(g,walks)+buffReport(g)+clearReport(g)+waveReport(g)+structureReport(g)+timeline(g)
      let pressed
      refresh=displayTable(report,objectives,()=>{
        walks?.bind(report)
        bindPitGuides(report,g,actions.drill)
        bindCampGuide(report.querySelector('[data-jungle]'),g,actions.drill,update=>refreshCamp=update,actions.running&&actions)
        for(const button of report.querySelectorAll('[data-rally]')){
          const key=button.dataset.rally
          // The units array is compacted after a death. Hold the target
          // itself so the same index cannot send a call to another lane.
          const wave=key.startsWith('wave-')&&g.units[Number(key.slice(5))]
          const structure=key.startsWith('structure-')&&g.defenses[Number(key.slice(10))]
          const target=wave||structure||(key.startsWith('camp-')?g.camps[Number(key.slice(5))]:
            key==='sprite'||key==='falcon'?g[key]:g.bosses[key])
          const order=!wave&&!structure&&objectiveOrder(g,target)
          button.onpointerdown=()=>{pressed={button,target,order}}
          button.onpointercancel=()=>{pressed=null}
          button.onclick=e=>{
            const start=e.detail&&pressed
            pressed=null
            if(!report.contains(button)||button.disabled)return
            if(start&&(button!==start.button||target!==start.target||start.order&&!currentObjective(g,start.order)))return
            if(key.startsWith('wave-')){
              if(wave&&!wave.flight&&visibleTroop(g,wave)&&sendSignal(g,'wave',wave))actions.resume()
              return
            }
            if((structure||currentObjective(g,order))&&sendSignal(g,'objective',target))actions.resume()
          }
        }
      })
      return
    }
    const withLead=(actions.running||g.time>0)&&g.trend?.length>(done?1:0)
    const options=(withLead?[...metrics,['Lead']]:metrics).map(([name],j)=>`<button data-stat="${j}">${name}</button>`).join('')
    report.innerHTML=(i===1?`<div class="metric-tabs">${options}</div>`:'')+'<div class="boards"></div>'
    const buttons=[...report.querySelectorAll('[data-stat]')]
    const content=report.querySelector('.boards')
    function show(j){
      buttons.forEach((b,k)=>b.setAttribute('aria-pressed',j===k))
      if(signals&&i===1)dialog.querySelector('#scoreHint').textContent=j===metrics.length?'T · Gold / XP':'Kills / Deaths / Assists'
      content.className=j===metrics.length?'trends':'boards'
      report.scrollTop=0
      if(j===metrics.length)refresh=economyChart(content,g,time)
      else{
        refresh=displayTable(content,()=>boards(g,j,awards))
        if(done&&j===-1)bindHighlights(content,g,awards,!!actions.back)
        for(const row of content.querySelectorAll('[data-player]')){
          row.onclick=e=>inspect(g.heroes[row.dataset.player],e.target.dataset.slot,
            content.classList.contains('showHighlights')||!!e.target.closest('.honors,.mvp'))
          row.onkeydown=e=>{
            if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}
          }
        }
      }
    }
    buttons.forEach((b,j)=>b.onclick=()=>show(j))
    show(i===1?0:-1)
  }
  tabs.forEach((b,i)=>b.onclick=()=>{
    // WebKit can leave focus on the dialog after a mouse click. Keep
    // shortcuts and arrow navigation on the newly active scoreboard tab.
    b.focus({preventScroll:true})
    select(i)
  })
  select(0)
  for(const [id,fn] of Object.entries({backHistory:actions.back,reuseTeams:actions.reuse,resume:actions.resume,leave:actions.heroes,lobby:actions.home,replay:actions.again})){
    const button=dialog.querySelector('#'+id)
    if(button)button.onclick=fn
  }
  if(!dialog.open)dialog.showModal()
  // Replacing the contents of an already open History dialog can leave
  // focus on the dialog itself, outside the scoreboard's key handlers.
  tabs[0].focus({preventScroll:true})
  if(done&&(actions.back||actions.reveal))revealReport(dialog.querySelector('.results'),!!actions.back)
  if(!actions.running)return
  dialog.querySelector('#resume').textContent='Close'
  const clock=dialog.querySelector('.results header time')
  const scores=dialog.querySelectorAll('.results > header > strong')
  let previous=g.time
  return ()=>{
    const second=matchSecond(g.time)!==matchSecond(previous)
    if(!second&&g.time-previous<.2-1e-8)return
    previous=g.time
    if(second)clock.textContent=time(g.time)
    if(refreshCamp)return refreshCamp()
    scores.forEach((node,i)=>{
      if(node.textContent!==String(g.score[i]))node.textContent=g.score[i]
    })
    refresh?.()
    if(refreshHero&&!refreshHero())refreshHero=null
  }
}
