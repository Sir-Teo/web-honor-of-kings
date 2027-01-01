import {secondsLeft} from './match-clock.js'
import {labelText} from './hud-text.js'
import {laneNames,pathFreeze,summon,vanguardPlan} from './shadow.js'

export const summonMarkup=`<section id="summon" hidden aria-label="Summon Shadow Vanguard">
  <div><img src="assets/map-overlord-dark.png" alt="">Vanguard <b></b></div>
  ${laneNames.map((name,i)=>`<button data-lane="${i}" aria-keyshortcuts="${4+i}"><kbd>${4+i}</kbd>${name}<small></small></button>`).join('')}
</section>`

export function vanguardControls(panel,g,bindCommand,beforeAction){
  const p=g.player,timer=panel.querySelector('b')
  const buttons=[...panel.querySelectorAll('button')]
  let plan,hover
  function preview(lane){
    hover=lane
    g.input.vanguardPreview=plan?.options[lane]??plan?.best
  }
  function hide(){
    panel.hidden=true
    plan=null
    preview(null)
  }
  function choose(i,e,until){
    if(!panel.hidden&&beforeAction(e)&&until===p.summonUntil&&summon(g,p,i))hide()
  }
  buttons.forEach((button,i)=>{
    button.onpointerenter=e=>{if(e.pointerType==='mouse')preview(i)}
    button.onpointerdown=()=>preview(i)
    button.onpointerleave=button.onpointercancel=()=>{if(hover===i)preview(null)}
    bindCommand(button,(e,until)=>choose(i,e,until),()=>p.summonUntil)
  })
  function refresh(){
    if(!p.hp||!(p.summonUntil>g.time)||g.winner!==null){
      if(!panel.hidden)hide()
      return
    }
    plan=vanguardPlan(g,p)
    if(!plan.best)return hide()
    panel.hidden=false
    labelText(timer,secondsLeft(p.summonUntil,g.time)+'s')
    buttons.forEach((button,i)=>{
      const route=plan.options[i],best=route===plan.best
      const eta=route.seconds.toFixed(1)+'s'
      const label=route.name+(best?' · Recommended · '+route.reason:'')+' · '+route.label+' in '+eta+
        (route.enemies.length?' · '+route.enemies.join(', ')+' on path now':'')+' · Freezes heroes for '+pathFreeze+'s'
      button.classList.toggle('recommended',best)
      if(button.title!==label){
        button.title=label
        button.setAttribute('aria-label',label)
        labelText(button.querySelector('small'),eta)
      }
    })
    preview(hover)
  }
  return {refresh,key:(i,e)=>choose(i,e,p.summonUntil)}
}
