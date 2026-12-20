import {art} from './heroes.js'
import {hasEntrance} from './entrance.js'

// Use the same action names as the combat rigs. Indexed attack previews
// also play their weapon sweeps and projectile effects.
const specials={
  105:[['Atk1_Suit','Heavy punch'],['Atk_Suit','Critical punch']],
  112:[['Atk3','Suppressive Fire']],
  117:[['Atk4','Empowered hammer'],['Spell3a','Six-turn spin']],
  118:[['Atk4','Critical shot']],
  123:[['Atk4','Critical strike']],
  129:[['Spell4','Charging cleave']],
  152:[['Atk4','Triple icicles']],
  153:[['Atk5','Shadow strike']],
  167:[['Atk4_2','Empowered staff']],
  169:[['Atk2','Chastising Shot']],
  174:[['Atk4','Double bolt']],
  184:[['Atk4','Critical shot']],
  193:[['Atk4','Critical strike']]
}

const gestures={
  117:[['SayHi','Greeting'],['FollowMe','Follow me']],
  123:[['Exclusive','Halberd flourish']],
  167:[['Execute','Descending strike']],
  537:[['Mid','Battle stance'],['Mid_1','Aerial guard'],['Spell1_Rest','Thunderblaze stance'],['Spell3_1','Echo stance']],
  538:[['Hi','Greeting'],['FollowMe','Follow me']]
}

export function heroActions(id){
  const choices=[]
  if(hasEntrance(id))choices.push(['Show','Entrance'])
  if([105,123,142,169,193].includes(id))choices.push(['PreShow1','Showcase I'],['PreShow2','Showcase II'])
  if([105,142,169].includes(id))choices.push(['Skip1','Flourish'],['Skip2','Stance'])
  return [...choices,...gestures[id]||[],...specials[id]||[],['Run','Run'],['Attack','Basic attack'],['Idle','Return to idle']]
}

export function chooseAction(dialog,hero,play){
  const choices=heroActions(hero.id)
  dialog.innerHTML=`<section class="actionPicker">
    <header><img src="${art(hero)}" alt=""><h2>${hero.name} · Actions</h2>
      <button aria-label="Close actions">×</button></header>
    <div>${choices.map(([key,label],i)=>`<button data-action="${key}"><small>${(i+1)%10}</small>${label}</button>`).join('')}</div>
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
    }else if(!e.repeat&&/^[0-9]$/.test(e.key)&&buttons[(Number(e.key)+9)%10]){
      e.preventDefault()
      buttons[(Number(e.key)+9)%10].click()
    }
  }
  dialog.showModal()
  buttons[0].focus()
}
