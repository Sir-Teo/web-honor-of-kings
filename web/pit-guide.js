import {impactCountdown,tenthsLeft} from './match-clock.js'
import {riverActions} from './assets/river-actions.js'
import {riverCooldown,riverWindup,riverReach,riverSlotTwo} from './river-attacks.js'
import {drillLock,practiceBoss} from './practice.js'
import {bossName,nextPit} from './river.js'
import {inSight} from './vision.js'

// The scoreboard freezes the fight. Keep impact and cooldown clocks
// separate, since a ready move can still lose the next selection.
export function pitGuide(g,b,index){
  const upcoming=nextPit(g,b)
  const name=upcoming?.name??bossName(b),dark=upcoming?.dark??b.dark
  const storm=b===g.storm,upper=b.buff==='overlord'
  const icon=upcoming?.icon??(b.buff+(dark?'-dark':''))
  const lock=g.practice?drillLock(g,b):''
  const visible=b.hp&&inSight(g,b,g.player.team)
  function move(kind,title,hint){
    const z=kind==='counter'?b.retaliation:b.impact
    const current=visible&&z&&!z.hit&&z.kind===kind&&z.at>=g.time&&!z.seen?.has(g.player)&&
      inSight(g,z,g.player.team)
    const delay=riverWindup(b.buff,dark,kind,current?z.bonded:g.player.primalUntil>g.time+1)
    const cooldown=riverCooldown(b.buff,dark,kind)
    const reach=kind==='counter'?'':' · Cast range '+riverReach(b.buff,dark,kind)
    if(dark&&riverSlotTwo(b.buff,kind))hint+=' Stops casting below '+Math.round(100*riverActions.behavior.darkSlotOneBelow)+'% HP.'
    const end=visible&&b.seenCooldowns?.[kind]
    const remaining=end>g.time+1e-8?tenthsLeft(end,g.time)+'s':''
    const timer=remaining?`<span class="pit-recovery" role="timer" aria-label="Cooldown remaining ${remaining}"
      style="--remaining:${(end-g.time)/cooldown}turn">CD ${remaining}</span>`:''
    const countdown=current?'<strong>Next hit in '+impactCountdown(z.at,g.time)+'</strong>':''
    const tryMove=g.practice&&!lock?`<button data-drill="${kind}">Try ${title.toLowerCase()}</button>`:''
    return `<div class="pit-move ${kind}${current?' casting':''}">
      <h4>${title}${timer}</h4><small>Windup ${delay} · Cooldown ${cooldown}s${reach}</small>
      ${countdown}<p>${hint}</p>${tryMove}</div>`
  }
  const {sunder,weakness}=riverActions
  const defense=dark?` Each hit lowers both defenses by ${Math.round(100*sunder.reduction)}% for ${sunder.duration/1000}s.`:''
  const special=upper?
    move('sweep','Sweep','Leave the circle. Stay out for both checks, 0.5s apart. You can be hit once.'+defense):
    move('pulse','Roar','Leave the ring to dodge the remaining hits. The roar hits '+(dark||storm?'six':'five')+' times.'+defense)
  const slam=move('slam','Slam','Leave the marked circle. '+
    (upper?'The impact launches you and pushes you away.':'The impact launches you for up to 1s.')+
    (dark?` Deal ${Math.round(100*weakness.reduction)}% less physical and magic damage for ${weakness.duration/1000}s if hit.`:''))
  const passive=storm?
    `<small>The dragon deals true damage. Hitting it reduces your healing by ${Math.round(100*(1-riverActions.wound.healing))}% for ${riverActions.wound.duration/1000}s.</small>`:
    move('counter','Thunder','Hitting the boss marks your position. Leave the circle. Primal Bond makes it wider.')
  const note=g.practice?`<small>${lock||'Try an attack to reset this boss and teleport to the pit. The windup starts after 1s.'}</small>`:''
  return `<section id="pit-guide-${index}" data-guide="${index}" hidden aria-label="${name} attacks">
    <h3><img src="assets/notify-${icon}.png" alt="">${name}</h3>${special}${slam}${passive}${note}</section>`
}

export function bindPitGuides(report,g,play){
  const guides=[...report.querySelectorAll('[data-guide]')]
  for(const toggle of report.querySelectorAll('[data-boss-guide]')){
    const index=toggle.dataset.bossGuide
    const guide=guides.find(el=>el.dataset.guide===index)
    toggle.onclick=()=>{
      const open=guide.hidden
      for(const el of guides)el.hidden=true
      for(const button of report.querySelectorAll('[data-boss-guide]'))
        button.setAttribute('aria-expanded',String(open&&button===toggle))
      guide.hidden=!open
      if(open)guide.scrollIntoView({block:'nearest'})
    }
    for(const button of guide.querySelectorAll('[data-drill]')){
      button.onclick=()=>{
        if(practiceBoss(g,g.bosses[index],button.dataset.drill))play()
      }
    }
  }
}
