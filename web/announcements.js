import {playLabel} from './teamfight.js'
import {respawnSeconds} from './respawn.js'
import {actorIcon,bannerFeed} from './objective-banners.js'
import {breakdown} from './recap-ui.js'
import {attacker,finishRecap} from './recap.js'
import {firstRespawn} from './ace.js'
import {heroVoice} from './voices.js'
import {art} from './heroes.js'
import {scoutPressure,scoutSiege,defenseName,troopBadge} from './lane-pressure.js'
import {laneNames} from './shadow.js'
import {sendSignal,liveCall,threatenedStructure,signalCooling,farmWave,canHoldWave,waveIcon} from './signals.js'
import {notifyMotion as clip} from './assets/notify-motion.js'

const multikills=['','','Double Kill','Triple Kill','Quadra Kill','Penta Kill']
const side=e=>e.team===2?'neutral':e.team?'red':'blue'
const streaks=['','','','Killing Spree','Rampage','Unstoppable','Godlike','Legendary']

export function recordDefeat(g,killer,v,source,contributors,payouts){
  const shutdown=v.streak>=3
  v.streak=v.chainKills=0
  const event={
    payouts,at:g.time,team:killer?.team??source.team,killer:killer?.hero,
    by:attacker(killer||source),
    victim:v.hero,assists:contributors.filter(h=>h!==killer).map(h=>h.hero),
    title:killer?'Defeated':'Executed',tier:1
  }
  if(v===g.player)g.lastRecap=event.recap=finishRecap(g)
  if(killer){
    const first=!g.firstBlood
    g.firstBlood=true
    // Use the credited hero even if a tower or monster landed the final hit.
    const chained=killer.chainKills>0&&killer.chainKills<5&&g.time-killer.lastKill<=10
    killer.chainKills=chained?killer.chainKills+1:1
    killer.lastKill=g.time
    if(killer.hp)killer.streak=(killer.streak||0)+1
    const multi=multikills[killer.chainKills]
    const spree=streaks[Math.min(7,killer.streak||0)]
    event.title=first?'First Blood':multi||(shutdown?'Shut Down':spree||'Defeated')
    event.tier=first||killer.chainKills>=4||killer.streak>=6?3:multi||spree||shutdown?2:1
  }
  if(firstRespawn(g,v.team))event.aceTeam=v.team
  g.combatLog.push(event)
  heroVoice(g,v,'death')
  if(killer?.hp){
    const line=event.title==='First Blood'?'first':killer.chainKills>1?'kill'+killer.chainKills:'kill'
    heroVoice(g,killer,line)
  }
  for(const u of contributors)if(u.hp&&u!==killer)heroVoice(g,u,'assist')
  return event
}

function portrait(h){
  return h?`<img src="${art(h)}" alt="${h.name}">`:''
}

function actor(g,event){
  const icon=actorIcon(event.by,event.team)
  if(icon)return `<img src="assets/${icon}.png" alt="${event.team===2?'Monster':event.by}">`
  return portrait(event.killer||g.heroes.find(u=>u.team===event.team&&u.hero.name===event.by)?.hero)
}

function defenseAlert(g,d,bind){
  const base=d.kind==='base'
  const title=base?'Defend crystal':'Defend '+laneNames[d.lane]+' Lane'
  const tier=base?'':['','High ground','Inner tower','Outer tower'][d.tier]+' · '
  const button=alertButton('defendAlert')
  button.innerHTML=`<img src="assets/${actorIcon(base?'Crystal':'Tower',d.team)}.png" alt="">
    <span>${title}<span>${tier}<b></b> HP</span></span>
    <img src="assets/signal-gather.png" alt="Assemble"><kbd>Shift I</kbd>`
  bind(button,()=>{
    // The target can change while a finger is down or between HUD updates.
    if(button.isConnected&&threatenedStructure(g)===d&&!button.disabled&&sendSignal(g,'objective',d))button.remove()
  })
  return button
}

function alertButton(id){
  const button=document.createElement('button')
  button.id=id
  button.className='teamAlert'
  button.setAttribute('aria-keyshortcuts','Shift+I')
  return button
}

function farmAlert(g,m,bind){
  const button=alertButton('farmAlert')
  const lane=laneNames[m.lane]
  button.innerHTML=`<img src="${waveIcon(m)}" alt="">
    <span>Wait for me<span>${lane} Lane wave</span></span>
    <img src="assets/signal-coming.png" alt=""><kbd>Shift I</kbd>`
  bind(button,()=>{
    if(button.isConnected&&!button.disabled&&sendSignal(g,'holdWave',m))button.remove()
  })
  return button
}

function waveAlert(g,run,bind){
  const {m,d,siege,blocker}=run
  const enemy=siege?blocker:m
  const button=alertButton(enemy?'clearAlert':'siegeAlert')
  const base=d.kind==='base'
  const icon=enemy?'map-'+troopBadge([enemy])[0]:actorIcon(base?'Crystal':'Tower',d.team)
  const title=enemy?'Clear '+laneNames[enemy.lane]+' wave':'Attack '+(base?'crystal':laneNames[m.lane]+' tower')
  button.innerHTML=`<img src="assets/${icon}.png" alt="">
    <span>${title}<span></span></span>
    <img src="assets/signal-attack.png" alt=""><kbd>Shift I</kbd>`
  bind(button,()=>{
    if(!button.isConnected||button.disabled||threatenedStructure(g))return
    const active=g.input.pressure
    const point=g.input.camera||g.input.freeCamera
    if(active?.m!==m||active.d!==d||!point&&g.time>=active.until)return
    const current=siege?scoutSiege(g,point,active):scoutPressure(g,point,active)
    if(current?.m!==m||current.d!==d||siege&&current.blocker!==blocker)return
    if(enemy?sendSignal(g,'wave',enemy):sendSignal(g,'objective',d)){
      g.input.pressure=null
      button.remove()
    }
  })
  return button
}

// Reserve 21 em between the outer edges of the portrait rings. The plate
// continues past the rings on both sides, including the transparent ends.
const extent=clip.offset*2+clip.diameter
const unit=21/extent
function playNotice(node,event,g,reduced){
  const style=node.style,kill=!!event.victim
  if(kill){
    style.width=clip.width*unit+'em'
    style.setProperty('--plateHeight',clip.height*unit+'em')
    style.setProperty('--head',100*clip.diameter/clip.width+'%')
    style.setProperty('--headInset',50*(1-extent/clip.width)+'%')
    style.setProperty('--blueName',clip.blue)
    style.setProperty('--redName',clip.red)
  }
  let previous
  return ()=>{
    const eco=g.settings.quality==='eco'
    const frame=reduced.matches?clip.rate:Math.max(0,Math.min(clip.alpha.length-1,Math.floor((g.time-event.at)*clip.rate+1e-6)))
    // No layout or style writes during the hold.
    const pose=frame>=23&&frame<=50?23:frame
    if(previous===pose)return
    previous=pose
    style.opacity=(kill&&eco?clip.low:clip.alpha)[pose]
    if(!kill)return
    style.setProperty('--nameShift',clip.distance[pose]*unit/.93+'em')
    style.setProperty('--killerAlpha',Math.max(0,clip.killer[pose]))
    style.setProperty('--victimAlpha',Math.max(0,clip.victim[pose]))
    style.setProperty('--assistAlpha',clip.assists[pose])
    style.setProperty('--slashAlpha',eco?1:clip.slashAlpha[pose])
    style.setProperty('--slashScale',eco?1:clip.slash[pose])
  }
}

export function announcement(el,g,bind=(button,activate)=>{button.onclick=activate}){
  const next=bannerFeed(g)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let shown,countdown,advance,wave,until
  return (target,allowFarm=false)=>{
    // Let the player lift a finger from the map before tapping. A new
    // pan, defense warning or combat banner replaces the previous offer.
    const current=next()
    const point=g.input.camera||g.input.freeCamera
    const previous=g.input.pressure
    let pressure
    if(!allowFarm||current||target||g.practice)wave=null
    else if(point){
      pressure=scoutPressure(g,point)
      wave=pressure?.seconds===0?null:farmWave(g,point)
      if(wave)pressure=null
      else pressure??=scoutSiege(g,point)
      until=g.time+1.5
    }else if(g.time>=until)wave=null
    else if(wave&&!canHoldWave(g,wave))wave=null
    else if(previous)pressure=previous.siege?scoutSiege(g,null,previous):scoutPressure(g,null,previous)
    if(pressure)pressure.until=until
    g.input.pressure=pressure
    if(pressure){
      if(shown!==pressure.m||previous?.d!==pressure.d||!el.firstChild||
        pressure.siege&&previous.blocker!==pressure.blocker){
        shown=pressure.m
        advance=null
        el.replaceChildren(waveAlert(g,pressure,bind))
      }
      const button=el.firstChild
      button.disabled=signalCooling(g)
      const detail=button.querySelector('span span')
      const eta=pressure.blocker?'Contested':pressure.seconds?'~'+Math.ceil(pressure.seconds)+'s':'In range'
      const label=!pressure.siege?defenseName(pressure.d)+' · '+eta:
        pressure.blocker?'Blocking push':pressure.seconds?'Wave in '+eta:'Minions in range'
      if(detail.textContent!==label)detail.textContent=label
      return
    }
    if(wave){
      if(shown!==wave||previous||!el.firstChild){
        shown=wave
        advance=null
        el.replaceChildren(farmAlert(g,wave,bind))
      }
      el.firstChild.disabled=signalCooling(g)
      return
    }
    if(!current&&target&&!(g.call?.objective===target&&liveCall(g))){
      if(shown!==target||!el.firstChild){
        shown=target
        advance=null
        el.replaceChildren(defenseAlert(g,target,bind))
      }
      const button=el.firstChild
      button.disabled=signalCooling(g)
      const health=button.querySelector('b'),label=Math.ceil(100*target.hp/target.max)+'%'
      if(health.textContent!==label)health.textContent=label
      return
    }
    if(current?.fallen){
      if(shown!==current){
        const enemy=current.event.aceTeam!==g.player.team
        const color=enemy?'blue':'red'
        el.innerHTML=`<div class="aceNotice ${color}" style="--tint:url(assets/notify-${color}.png);--crest:url(assets/notify-top-${color}.png)">
          <strong>Ace</strong><span>${current.fallen.map(u=>portrait(u.hero)).join('')}</span>
          <small>${enemy?'Enemy':'Allied'} team down · First respawn in <time></time></small></div>`
        countdown=el.querySelector('time')
        shown=current
        advance=null
      }
      const left=respawnSeconds(firstRespawn(g,current.event.aceTeam),g.time)+'s'
      if(countdown.textContent!==left)countdown.textContent=left
      return
    }
    if(shown===current)return advance?.()
    shown=current
    advance=null
    if(!current){el.replaceChildren();return}
    const {team,victim,title,tier,by,icon,detail}=current
    const tint=icon?(team?'red':'mini-blue'):team===2?'purple':tier===3?'gold':tier===2?'purple':team?'red':'blue'
    const skin=`--tint:url(assets/notify-${tint}.png);--crest:url(assets/notify-top-${tint}.png)`
    if(icon){
      el.innerHTML=`<div class="objective ${side(current)}" style="${skin}">
        ${actor(g,current)}<strong>${title}</strong><img src="assets/${icon}.png" alt="">
        <small>${detail}</small></div>`
      advance=playNotice(el.firstElementChild,current,g,reduced)
      return advance()
    }
    const killer=actor(g,current)
    const assists=current.assists.length?
      `<span class="assistHeads" role="group" aria-label="Assists">${current.assists.map(portrait).join('')}</span>`:'›'
    el.innerHTML=`<div class="defeatNotice ${side(current)}" style="${skin}">
      ${killer?`<span class="sourceHead">${killer}</span>`:''}<strong>${title}</strong><span class="victimHead">${portrait(victim)}</span>
      <small><span class="killerName">${by}</span> ${assists} <span class="victimName">${victim.name}</span></small></div>`
    advance=playNotice(el.firstElementChild,current,g,reduced)
    advance()
  }
}

// Keep higher-priority channel prompts and the respawn clock in the
// existing status slot. Reuse the APK portrait rings on reward frames.
export function battleCaption(status,g){
  let previous,previousText
  return (caption,reward)=>{
    if(reward===previous&&caption===previousText)return
    previous=reward
    previousText=caption
    status.parentElement.classList.toggle('rewardNotice',!!reward)
    if(!reward){status.textContent=caption;return}
    status.innerHTML=`<i>${portrait(g.player.hero)}</i>
      <b class="${reward.title.length>21?'long':''}">${reward.title}</b><small>+${reward.gold} gold</small><i>${portrait(reward.victim)}</i>`
  }
}

function rewards(e){
  if(!e.payouts)return e.assists.length?`<small>Assists &nbsp; ${e.assists.map(h=>h.name).join(' · ')}</small>`:''
  const heroes=[e.killer,...e.assists]
  // Historical matches retain the amounts recorded at defeat. Reports
  // without XP keep their gold breakdown and omit the XP column.
  const showXP=e.payouts.some(p=>p.xp!=null)
  const rows=e.payouts.map((p,i)=>{
    const base=p.gold-p.bonus-(p.control||0)
    const detail=[]
    if(p.bonus)detail.push(p.bonus+'g contribution')
    if(p.control)detail.push(p.control+'g '+(p.controlTargets===5?'perfect':'key')+' crowd control')
    if(base!==p.gold)detail.push(base+'g base')
    const xp=p.xp==null?'':p.xp?'+'+p.xp+' XP':'Max level'
    return `<span>${i===0?'Kill':i===1?'Assists':''}</span><div>${heroes[i].name}${p.support?' · Support':''}</div>
      <strong>+${p.gold}g</strong>${showXP?`<b class="rewardXP">${xp}</b>`:''}${detail.length?`<em>${detail.join(' · ')}</em>`:''}`
  })
  return `<section class="payouts${showXP?' withXP':''}">${rows.join('')}</section>`
}

function teamAwards(g,e,time){
  if(!e.teamAwards)return ''
  const rows=e.teamAwards.map(a=>{
    const u=g.heroes.find(u=>u.team===e.team&&u.hero.id===a.id)
    return `<div><span>${u.hero.name} · ${playLabel(a)}${a.share?' · '+a.share+'%':''}</span><strong>+${a.gold}g</strong></div>`
  })
  return `<section class="teamRewards"><header>Teamfight rewards · ${time(e.teamAwards[0].at)}</header>${rows.join('')}</section>`
}

export function combatReport(g,time,compare=false,review=false){
  if(!g.combatLog.length)return '<p class="empty-log">Hero defeats and assists will appear here.</p>'
  return '<ol class="combat-log">'+g.combatLog.slice().reverse().map((e,i)=>
    `<li class="${side(e)}" data-defeat="${g.combatLog.length-1-i}">
      ${compare?`<button type="button" data-fight="${i}" title="Compare team fight" aria-label="Compare team fight at ${time(e.at)} for ${e.victim.name}"><time>${time(e.at)}</time></button>`:`<time>${time(e.at)}</time>`}
      <div>${actor(g,e)}<span>${e.by}</span></div>
      <b>${e.title}${e.aceTeam==null?'':'<br><small>Ace · '+(e.aceTeam?'Red':'Blue')+' team down</small>'}</b>
      <div>${portrait(e.victim)}<span>${e.victim.name}</span></div>
      ${rewards(e)}
      ${teamAwards(g,e,time)}
      ${e.recap?`<details><summary>Death recap</summary>${breakdown(e.recap,e,review)}</details>`:''}
    </li>`).join('')+'</ol>'
}
