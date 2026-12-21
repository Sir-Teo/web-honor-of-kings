import {art} from './heroes.js'
import {hasEntrance} from './entrance.js'
import {spearForms} from './ying.js'

// Use the same action names as the combat rigs. Indexed attack previews
// also play their weapon sweeps and projectile effects.
const specials={
  105:[['Atk1_Suit','Heavy punch'],['Atk_Suit','Critical punch'],['Spell2','Leaping slam','M']],
  112:[['Atk3','Suppressive Fire']],
  117:[['Atk3','Empowered hammer'],['Spell3a','Six-turn spin']],
  118:[['Atk4','Critical shot']],
  123:[['Atk4','Critical strike']],
  129:[['Spell4','Charging cleave'],['Atk1','Full Rage I'],['Atk2','Full Rage II'],['Atk3','Full Rage III']],
  152:[['Atk3','Triple icicles']],
  153:[['Atk5','Shadow strike']],
  167:[['Atk4_2','Empowered staff']],
  169:[['Atk2','Chastising Shot']],
  174:[['Atk4','Double bolt']],
  184:[['Atk4','Critical shot']],
  193:[['Atk4','Critical strike']],
  538:spearForms.slice(1).map(({clip,name})=>[clip,name])
}

// Full Rage uses the ordinary attack clips with extended reach only when
// selected by name. Other passive attacks have their own dedicated track.
const passiveAttacks={112:'Atk3',152:'Atk3',167:'Atk4_2',169:'Atk2',174:'Atk4'}
export function previewsPassive(id,clip,named){
  if(id===538)return spearForms.some(form=>form?.clip===clip)
  return id===129?named&&/^Atk[123]$/.test(clip):passiveAttacks[id]===clip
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
  let number=0
  const shortcuts=choices.map(([,,letter])=>letter||String(++number%10))
  dialog.innerHTML=`<section class="actionPicker">
    <header><img src="${art(hero)}" alt=""><h2>${hero.name} · Actions</h2>
      <button aria-label="Close actions">×</button></header>
    <div>${choices.map(([key,label],i)=>`<button data-action="${key}" aria-keyshortcuts="${shortcuts[i]}"><small>${shortcuts[i]}</small>${label}</button>`).join('')}</div>
  </section>`
  const buttons=[...dialog.querySelectorAll('[data-action]')]
  const close=()=>dialog.close()
  dialog.querySelector('header button').onclick=close
  buttons.forEach(b=>b.onclick=()=>{close();play(b.dataset.action)})
  dialog.querySelector('.actionPicker').onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const shortcut=shortcuts.indexOf(e.key.toUpperCase())
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      const columns=getComputedStyle(buttons[0].parentElement).gridTemplateColumns.split(' ').length
      const step={ArrowUp:-columns,ArrowDown:columns,ArrowLeft:-1,ArrowRight:1}[e.key]
      const index=buttons.indexOf(document.activeElement)
      let next=index+step
      if(step===columns&&next>=buttons.length)next=index%columns
      if(step===-columns&&next<0)next=index+columns*Math.floor((buttons.length-1-index)/columns)
      buttons[(next+buttons.length)%buttons.length].focus()
    }else if(!e.repeat&&shortcut>=0){
      e.preventDefault()
      buttons[shortcut].click()
    }
  }
  dialog.showModal()
  buttons[0].focus()
}
