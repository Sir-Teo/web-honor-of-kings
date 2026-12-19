import {art} from './heroes.js'
import {hasEntrance} from './entrance.js'

const gestures={
  117:[['SayHi','Greeting'],['FollowMe','Follow me']],
  123:[['Exclusive','Halberd flourish']],
  167:[['Execute','Descending strike']],
  537:[['Mid','Battle stance'],['Mid_1','Aerial guard']],
  538:[['Hi','Greeting'],['FollowMe','Follow me']]
}

export function heroActions(id){
  const choices=[]
  if(hasEntrance(id))choices.push(['Show','Entrance'])
  if([105,123,142,169,193].includes(id))choices.push(['PreShow1','Showcase I'],['PreShow2','Showcase II'])
  if([105,142,169].includes(id))choices.push(['Skip1','Flourish'],['Skip2','Stance'])
  return [...choices,...gestures[id]||[],['Run','Run'],['Attack','Basic attack'],['Idle','Return to idle']]
}

export function chooseAction(dialog,hero,play){
  const choices=heroActions(hero.id)
  dialog.innerHTML=`<section class="actionPicker">
    <header><img src="${art(hero)}" alt=""><h2>${hero.name} · Actions</h2>
      <button aria-label="Close actions">×</button></header>
    <div>${choices.map(([key,label],i)=>`<button data-action="${key}"><small>${i+1}</small>${label}</button>`).join('')}</div>
  </section>`
  const buttons=[...dialog.querySelectorAll('[data-action]')]
  const close=()=>dialog.close()
  dialog.querySelector('header button').onclick=close
  buttons.forEach(b=>b.onclick=()=>{close();play(b.dataset.action)})
  dialog.querySelector('.actionPicker').onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const step={ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1}[e.key]
    if(step){
      e.preventDefault()
      const index=buttons.indexOf(document.activeElement)
      buttons[(index+step+buttons.length)%buttons.length].focus()
    }else if(!e.repeat&&buttons[Number(e.key)-1]){
      e.preventDefault()
      buttons[Number(e.key)-1].click()
    }
  }
  dialog.showModal()
  buttons[0].focus()
}
