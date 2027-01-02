import {allyClear,soloRewards} from './hunting.js'
import {azureMana,azureReduction} from './skill-cooldown.js'
import {crimsonDamage,slowPerStack,slowStacks} from './crimson.js'
import {jungleZones} from './assets/terrain/jungle-guard.js'
import {jungleProtected} from './jungle-guard.js'
import {campAction} from './monster-motion.js'
import {knownCampSeconds,campName,campReward,campHealAmount,golemBuffDuration} from './jungle.js'
import {awaitingSpawn,routeOrder} from './respawn.js'
import {campWalkPlan} from './camp-route.js'
import {practiceCamp,refreshCamps} from './practice.js'
import {canTeleport} from './common.js'
import {typedKey} from './match-keys.js'
import {battlefieldBounds as bounds} from './battle-projection.js'

const icon=c=>c.wild?'wild':'golem'

// Each member rolls its own payout. Quote the full pack at the current
// clock and level, independent of live HP or who is standing in the fog.
function soloCamp(g,c){
  return soloRewards(g,(c.wild?.pack??[c]).map(m=>campReward(m,g.time)))
}

// Give a nonnumeric equivalent of the bar to readers of the map and
// objective report. Only call this for a visible, living monster.
export function healthBand(u){
  if(u.hp>=u.max)return 'Full health'
  if(u.hp*2===u.max)return 'Half health'
  return u.hp*2>u.max?'Above half':'Below half'
}

// Show only public openings, witnessed clears and the HP of visible
// members. Keep the full-pack quote independent of current visibility.
// The live share covers just one visible target, never a hidden partner.
export function campDetails(g,c){
  const members=c.wild?.pack??[c]
  const seconds=knownCampSeconds(g,c)
  const visible=members.filter(m=>m.hp&&!g.concealed(m,g.player.team))
  let state
  if(seconds)state='Spawns in '+seconds+'s'
  else if(!visible.length)state='Out of sight'
  else if(visible.every(m=>m.returning))state='Resetting'
  else if(g.settings.monsterHealth==='hide')
    state=members.length===1?healthBand(c):visible.length+' in sight'
  else state=visible.reduce((n,m)=>n+Math.ceil(m.hp),0).toLocaleString('en-US')+' HP in sight'
  let share
  if(!seconds&&!g.practice)for(const m of visible){
    const payout=allyClear(g,m,campReward(m,g.time))
    if(payout){
      share={...payout,monster:campName(m)}
      break
    }
  }
  return {name:campName(c),state,...soloCamp(g,c),count:members.length,respawn:c.respawn,share}
}

// Keep the public guide independent of monster state in fog. The times
// shown here are the unmodified actions, before attack-speed penalties.
function campAttack(buff){
  const first=campAction(buff),second=campAction(buff,1)
  if(buff==='boar')return 'Quills at '+first.hit+' ms · Big boar slows'
  if(buff==='lizard')return 'Holds ground · Venom at '+first.hit+' ms · 5–15% slow'
  const timing=first===second?first.hit:first.hit+' / '+second.hit
  return 'Swipe at '+timing+' ms · Dodge sideways'
}

// Map coordinates already run from 0 to 100. Read the path stack in
// walking order without changing the bends the hero will follow.
function drawCampRoute(svg,plan,camps){
  svg.style.display=plan?.seconds?'':'none'
  if(!plan?.seconds)return
  const {from,stops:[{goal,path}]}=plan
  const route=path.length?[...path].reverse():[goal]
  const points=[from,...route].map(p=>p.x+','+p.y).join(' ')
  svg.classList.toggle('risk',plan.risk)
  for(const line of svg.querySelectorAll('polyline'))line.setAttribute('points',points)
  // Outline the origin if a solid dot would obscure a camp icon.
  const near=camps.some(c=>Math.hypot(c.spawn.x-from.x,c.spawn.y-from.y)<4)
  const dot=svg.querySelector('circle')
  dot.classList.toggle('nearCamp',near)
  dot.setAttribute('r',near?3.8:1.9)
  dot.setAttribute('cx',from.x)
  dot.setAttribute('cy',from.y)
}

export function bindCampGuide(button,g,resume,onView,controls){
  if(!button)return
  const dialog=button.closest('dialog')
  button.onclick=()=>{
    const previous=dialog.firstElementChild,scroll=dialog.scrollTop
    const report=button.closest('.report'),reportScroll=report?.scrollTop
    const camps=g.camps.filter(c=>!c.wild?.small)
    const allied=camps.filter(c=>c.side===g.player.team)
    let selected=allied[0]
    const guard=jungleProtected(g.time)
    const guide=document.createElement('section')
    guide.className='campGuide'
    guide.setAttribute('aria-label','Jungle map')
    guide.innerHTML=`<header><img src="assets/branch-jungle.png" alt=""><h2>Jungle map</h2>
      ${guard?'<span class="jungleRule"></span>':''}
      <button data-back>Back</button></header>
      <div class="campBody">
        <div class="campTerrain">
          <img alt="" src="assets/terrain/battlefield-low.webp" style="left:${bounds.left}%;top:${bounds.top}%;width:${bounds.width}%;height:${bounds.height}%">
          ${guard?`<svg class="jungleZones" viewBox="0 0 100 100" aria-hidden="true">
            ${jungleZones.map((side,i)=>`<g class="${i===g.player.team?'allied':'enemy'}">
              ${side.map(points=>`<polygon points="${points.join(' ')}"/>`).join('')}
            </g>`).join('')}
          </svg>`:''}
          ${g.practice?'':`<svg class="campPath" viewBox="0 0 100 100" aria-hidden="true" style="display:none">
            <polyline/><polyline/><circle/>
          </svg>`}
          ${camps.map((c,i)=>`<button data-site="${i}" tabindex="-1" class="${c.buff}"
            aria-label="${c.side===g.player.team?'Allied':'Enemy'} ${campName(c)}"
            style="left:${c.spawn.x}%;top:${c.spawn.y}%"><img src="assets/map-${icon(c)}.png" alt=""></button>`).join('')}
        </div>
        <div class="campChoices">
          <div class="campSides">${['Allied side','Enemy side'].map((label,i)=>
            `<button data-side="${i?1-g.player.team:g.player.team}">${label}</button>`).join('')}</div>
          <div class="campList">${allied.map((c,i)=>`<button data-camp="${c.buff}" aria-keyshortcuts="${i+1}"><kbd>${i+1}</kbd>${campName(c)}
            <span class="campGold">${soloCamp(g,c).gold}g</span></button>`).join('')}</div>
          <div class="campInfo" role="status"></div>
          <div class="campActions">
            ${g.practice?'<button data-refresh>Refresh all camps</button>':''}
            <button class="gold" data-start></button>
          </div>
        </div>
      </div>`
    const sites=[...guide.querySelectorAll('[data-site]')]
    const choices=[...guide.querySelectorAll('[data-camp]')]
    const sides=[...guide.querySelectorAll('[data-side]')]
    const start=guide.querySelector('[data-start]'),info=guide.querySelector('.campInfo')
    const path=guide.querySelector('.campPath')
    const names=sites.map(b=>b.getAttribute('aria-label'))
    let description,preview,offer
    function refresh(){
      const {buff}=selected
      const plan=campWalkPlan(g,selected,preview)
      if(path&&(preview?.stops!==plan?.stops||!!preview?.seconds!==!!plan?.seconds))
        drawCampRoute(path,plan,camps)
      preview=plan
      const waiting=!g.practice&&awaitingSpawn(g)
      let blocked=''
      if(!g.player.hp&&!waiting)blocked='Revive first'
      else if(!waiting&&(g.player.moonUntil>g.time||g.practice&&!canTeleport(g,g.player)))
        blocked='Finish your current action first'
      else if(!g.practice)blocked=!plan?'No route here':!plan.seconds?'In position':''
      start.disabled=!!blocked
      const note=plan?.risk?'Enemy range':plan?.timing
      const action=blocked||(g.practice?'Start camp drill':
        `${waiting?'Route':'Walk'} · ~${plan.seconds}s${waiting?' with respawn':''}`+(note?' · '+note:''))
      if(start.textContent!==action)start.textContent=action
      if(guard&&!jungleProtected(g.time)){
        guide.querySelector('.jungleRule')?.remove()
        guide.querySelector('.jungleZones')?.remove()
      }
      choices.forEach((button,i)=>{
        const label=button.querySelector('.campGold')
        const price=soloCamp(g,allied[i]).gold+'g'
        if(label.textContent!==price)label.textContent=price
      })
      const {name,state,gold,xp,count,respawn,share}=campDetails(g,selected)
      if(!g.practice){
        // A pack gets one clock, using exactly the minimap's public
        // opening and witnessed final-kill rules on both sides.
        sites.forEach((site,i)=>{
          const left=knownCampSeconds(g,camps[i])
          if(+(site.dataset.seconds||0)===left)return
          if(left)site.dataset.seconds=left
          else delete site.dataset.seconds
          site.setAttribute('aria-label',names[i]+(left?' · Spawns in '+left+'s':''))
        })
        // Keep a held command through timer ticks and speed changes,
        // but retire it on a different destination, route, life or risk.
        const order=routeOrder(g),life=g.player.life
        if(blocked)offer=null
        else if(offer?.selected!==selected||offer.waiting!==waiting||offer.life!==life||
                offer.order!==order||offer.risk!==plan.risk)
          offer={selected,waiting,life,order,risk:plan.risk}
        const destination=(selected.side===g.player.team?'allied ':'enemy ')+name
        const label=blocked?`${blocked} · ${destination}`:
          `${waiting?'Plan return to':'Walk to'} ${destination}, about ${plan.seconds} second${plan.seconds===1?'':'s'}`+
          (waiting?' including respawn':'')+(plan.timing?', '+plan.timing:'')+
          (plan.risk?'. Route crosses enemy defense range':'')
        if(start.getAttribute('aria-label')!==label)start.setAttribute('aria-label',label)
      }
      const effect=selected.wild?campAttack(buff):golemBuffDuration+'s · '+(buff==='azure'?
        `${100*azureReduction}% cooldown reduction · ${100*azureMana}% mana/s`:
        `${100*slowPerStack}–${100*slowPerStack*slowStacks}% slow · ${crimsonDamage(g.player.level)} true damage/s <span class="campVs">(${crimsonDamage(g.player.level,true)} vs monsters)</span>`)
      const pack=count>1?'<span class="campCount"> · '+count+' monsters</span>':''
      const heal=selected.wild?'':' · +'+campHealAmount+' HP'
      let price=`<small><b>${gold} solo gold</b> · ${xp} XP${heal} · ${respawn}s respawn</small>`
      if(share){
        const finish=count>1?'If ally kills '+share.monster:'If '+share.name+' finishes'
        const amount=share.gold||share.xp?`You get ${share.gold}g · ${share.xp} XP`:
          g.player.hp?'Out of range':'No share while down'
        price=`<small class="campShare">${finish} · <b>${amount}</b></small>`
      }
      const html=`<strong>${name}${pack}</strong><span>${state}</span>
        ${price}
        <small>${effect}</small>`
      if(html!==description)info.innerHTML=description=html
      return plan
    }
    function choose(side,buff,focus=false){
      if(guard&&jungleProtected(g.time)){
        const enemy=side!==g.player.team
        guide.classList.toggle('invade',enemy)
        guide.querySelector('.jungleRule').textContent=(enemy?'You':'Foes')+' deal 15% less damage until 4:00'
      }
      selected=camps.find(c=>c.side===side&&c.buff===buff)
      for(const b of sides)b.setAttribute('aria-pressed',Number(b.dataset.side)===side)
      sites.forEach((b,i)=>{
        b.setAttribute('aria-pressed',camps[i]===selected)
        b.classList.toggle('otherSide',camps[i].side!==side)
      })
      for(const b of choices){
        const active=b.dataset.camp===buff
        b.setAttribute('aria-pressed',active)
        b.tabIndex=active?0:-1
        if(active&&focus)b.focus({preventScroll:true})
      }
      refresh()
    }
    const back=()=>{
      guide.replaceWith(previous)
      onView?.(null)
      dialog.scrollTop=scroll
      if(report)report.scrollTop=reportScroll
      button.focus({preventScroll:true})
    }
    guide.querySelector('[data-back]').onclick=back
    sites.forEach((b,i)=>b.onclick=()=>choose(camps[i].side,camps[i].buff))
    sides.forEach(b=>b.onclick=()=>choose(Number(b.dataset.side),selected.buff))
    choices.forEach(b=>b.onclick=()=>choose(selected.side,b.dataset.camp))
    if(g.practice)guide.querySelector('[data-refresh]').onclick=()=>{
      if(refreshCamps(g))resume()
    }
    function activate(e,pressed){
      if(!dialog.open||!dialog.contains(guide)||!pressed||pressed!==offer||!controls.beforeCommand(e))return
      const plan=refresh()
      if(pressed!==offer)return
      g.mapOrder(plan.stops,false)
      const order=routeOrder(g)
      if(!order||order===pressed.order)return
      g.notice((pressed.waiting?'Route after respawn · ':'Moving to ')+campName(selected))
      resume(true)
    }
    if(g.practice)start.onclick=()=>{
      if(!practiceCamp(g,selected))return
      g.notice(campName(selected)+' · Camp reset')
      resume(true)
    }
    else if(controls){
      controls.bindCommand(start,activate,()=>offer)
      // Space commits on release, which can land after respawn.
      let space
      start.onkeydown=e=>{
        if(e.key!==' ')return
        e.preventDefault()
        if(!e.repeat)space=offer
      }
      start.onblur=()=>space=null
      start.onkeyup=e=>{
        if(e.key!==' ')return
        e.preventDefault()
        activate(e,space)
        space=null
      }
    }
    guide.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
      const key=typedKey(e,g.settings)
      const i=allied.findIndex(c=>c.buff===selected.buff)
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}[e.key]
      if(e.key==='Escape'){e.preventDefault();back();return}
      if(e.key==='Enter'&&(choices.includes(e.target)||sites.includes(e.target))){
        e.preventDefault()
        if(!e.repeat)start.click()
      }else if(delta&&sides.includes(e.target)){
        e.preventDefault()
        if(Math.abs(delta)===1){
          choose(1-selected.side,selected.buff)
          sides.find(b=>Number(b.dataset.side)===selected.side).focus()
        }else choose(selected.side,selected.buff,true)
      }else if(delta===-2&&i<2&&choices.includes(e.target)){
        e.preventDefault()
        sides.find(b=>Number(b.dataset.side)===selected.side).focus()
      }else if(delta===2&&i>=allied.length-2&&choices.includes(e.target)&&!start.disabled){
        e.preventDefault()
        start.focus()
      }else if(delta&&e.target===start){
        e.preventDefault()
        choose(selected.side,selected.buff,true)
      }else if(delta||/^[1-8]$/.test(key)){
        e.preventDefault()
        const index=delta?(i+delta+allied.length)%allied.length:Number(key)-1
        choose(selected.side,allied[index].buff,true)
      }
    }
    previous.replaceWith(guide)
    onView?.(refresh)
    dialog.scrollTop=0
    choose(selected.side,selected.buff,true)
  }
}
