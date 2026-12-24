import {impactCountdown} from './match-clock.js'
import {drillLock,practiceBoss} from './practice.js'
import {bossName,nextPit} from './river.js'
import {inSight} from './vision.js'

// Keep instructions available before spawn. Only the visible, current cast
// may supply a countdown. The scoreboard pauses the simulation.
export function pitGuide(g,b,index){
  const upcoming=nextPit(g,b)
  const name=upcoming?.name??bossName(b),dark=upcoming?.dark??b.dark
  const storm=b===g.storm,upper=b.buff==='overlord'
  const icon=upcoming?.icon??(b.buff+(dark?'-dark':''))
  const lock=g.practice?drillLock(g,b):''
  const z=b.impact
  const visible=b.hp&&z&&!z.hit&&z.at>=g.time&&inSight(g,b,g.player.team)&&inSight(g,z,g.player.team)
  function move(kind,title,delay,hint){
    const current=visible&&z.kind===kind
    const countdown=current?'<strong>Next hit in '+impactCountdown(z.at,g.time)+'</strong>':''
    const tryMove=g.practice&&!lock?`<button data-drill="${kind}">Try ${title.toLowerCase()}</button>`:''
    return `<div class="pit-move ${kind}${current?' casting':''}">
      <h4>${title} <small>${delay}</small></h4>${countdown}<p>${hint}</p>${tryMove}</div>`
  }
  const defense=dark?' Each hit lowers both defenses by 20% for 3s.':''
  const special=storm?'':upper?
    move('sweep','Sweep','0.6s','Step behind Overlord or outside the red half-circle.'+defense):
    move('pulse','Roar','0.5s','Leave the ring to dodge the remaining hits. The roar hits '+(dark?'six':'five')+' times.'+defense)
  const slam=move('slam','Slam','1s',(storm?'Move away from the marked target. ':'Leave the marked circle. ')+
    (upper?'The impact launches you and pushes you away.':'The impact launches you for up to 1s.')+
    (dark?' Deal 15% less physical and magic damage for 3s if hit.':''))
  const note=g.practice?`<small>${lock||'Try an attack to reset this boss and teleport to the pit. The windup starts after 1s.'}</small>`:''
  return `<section id="pit-guide-${index}" data-guide="${index}" hidden aria-label="${name} attacks">
    <h3><img src="assets/notify-${icon}.png" alt="">${name}</h3>${special}${slam}${note}</section>`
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
