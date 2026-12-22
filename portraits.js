import {estimate,ultimateEstimate,focusedEnemy} from './score-signals.js'
import {art} from './heroes.js'

// Keep enemy order stable across the match. Reserve a vanished portrait's
// space during a drag so its neighbor cannot inherit the release.
export function enemyPortraits(panel,g,castOn){
  const enemies=g.heroes.filter(e=>e.team!==g.player.team)
  const buttons=enemies.map(e=>{
    const b=document.createElement('button')
    b.hidden=true
    b.title='Lock '+e.hero.name
    b.setAttribute('aria-label',b.title)
    b.innerHTML=`<img alt="" src="${art(e.hero)}"><span aria-hidden="true"></span>`
    b.onclick=event=>{
      if(!castOn?.(e,event))g.lockHero(g.lockedHero()===e?null:e)
    }
    b.onpointerup=event=>{
      if(event.pointerType==='touch'&&!event.isPrimary&&b.contains(document.elementFromPoint(event.clientX,event.clientY)))b.click()
    }
    panel.append(b)
    return b
  })
  function update(aiming,selected){
    const locked=g.lockedHero()
    for(const [i,e] of enemies.entries()){
      const b=buttons[i],visible=g.portraitVisible(e)
      if(!aiming&&b.hidden===visible)b.hidden=!visible
      b.style.visibility=visible?'':'hidden'
      const left=visible&&!b.hidden?estimate(g,e):0
      if(left){
        const label='~'+left+'s'
        if(b.dataset.timer!==label)b.dataset.timer=label
      }else if(b.dataset.timer)delete b.dataset.timer
      const ult=visible&&!b.hidden?ultimateEstimate(g,e):0
      if(ult){
        const label='~'+ult+'s'
        if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label
      }else if(b.lastElementChild.textContent)b.lastElementChild.textContent=''
      b.classList.toggle('focusCall',visible&&!b.hidden&&focusedEnemy(g,e))
      if(!visible||b.hidden)continue
      const pressed=String(locked===e)
      if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed)
      b.classList.toggle('chosen',selected===e)
      b.style.setProperty('--hp',Math.ceil(100*e.hp/e.max)+'%')
    }
  }
  function cycle(){
    const visible=enemies.filter(e=>g.portraitVisible(e))
    const i=visible.indexOf(g.lockedHero())
    if(visible.length)g.lockHero(visible[(i+1)%visible.length])
  }
  function at(x,y){
    const b=document.elementFromPoint(x,y)?.closest('#portraits button')
    return b?enemies[buttons.indexOf(b)]:null
  }
  function hovered(){
    const index=buttons.findIndex(b=>!b.hidden&&b.matches(':hover'))
    return enemies[index]??null
  }
  return {update,cycle,at,hovered}
}
