import {art,skillIcon} from './heroes.js'
import {matchKeys} from './match-keys.js'
import {comboTiers,skillCombos,stepWindow} from './skill-combos.js'

function move(h,step,keys){
  if(step==='A')return {icon:'<img src="assets/attack.png" alt="">',key:keys?'Space':'ATK',title:'Basic attack'}
  const slot=Number(step)-1
  return {icon:skillIcon(h,slot),key:keys?keys[slot]||'T':step,title:slot===3?'Shadow':h.skills[slot][0]}
}

export function showCombos(h,settings,desktop,{practice,begin,stop}={}){
  const dialog=document.createElement('dialog')
  dialog.className='skillCombos'
  dialog.setAttribute('aria-label',h.name+' · Skill combos')
  const keys=desktop&&matchKeys(settings).skills
  let selected=practice?.drill?.tier??0
  const drills=skillCombos[h.id]
  const rows=drills.map(([steps,hint],tier)=>{
    const complete=practice?.completedCombos?.has(h.id+'-'+tier)
    return `<button type="button" aria-keyshortcuts="${tier+1}">
      <strong>${comboTiers[tier]}${complete?'<img src="assets/settings-selected.png" alt="Completed">':''}</strong>
      <span class="comboMoves">${[...steps].map(step=>{
        const {icon,key,title}=move(h,step,keys)
        return `<span title="${title}" aria-label="${title}">${icon}<kbd>${key}</kbd></span>`
      }).join('')}</span>
      <span class="comboTip">${hint}</span>
    </button>`
  }).join('')
  dialog.innerHTML=`<header><img src="${art(h)}" alt=""><div><strong>Skill Combos</strong><small>${h.name}</small></div>
      <button aria-label="Close combos">×</button></header>
    <div class="comboList">${rows}</div>
    <p></p>
    ${begin?`<footer><label><input type="checkbox" ${practice?.drill?.repeat?'checked':''}> Repeat</label>
      ${practice?.drill?'<button class="stopDrill">Stop</button>':''}
      <button class="gold">${practice?'Start':'Practice ›'}</button></footer>`:''}`
  document.body.append(dialog)
  const buttons=[...dialog.querySelectorAll('.comboList button')]
  const start=dialog.querySelector('.gold')
  function select(i){
    selected=i
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    dialog.querySelector('p').textContent=[...drills[i][0]].map(step=>move(h,step,keys).title).join(' › ')
    if(start&&practice)start.textContent=i===practice.drill?.tier?'Restart':'Start'
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i))
  select(selected)
  dialog.querySelector('header button').onclick=()=>dialog.close()
  if(start)start.onclick=()=>{
    const repeat=dialog.querySelector('input').checked
    dialog.close()
    begin({tier:selected,repeat})
  }
  if(practice?.drill)dialog.querySelector('.stopDrill').onclick=()=>{
    dialog.close()
    stop()
  }
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const i=Number(e.code.match(/^Digit([123])$/)?.[1]||e.key)-1
    if(buttons[i]){e.preventDefault();select(i);buttons[i].focus()}
    if(e.key==='Enter'&&buttons.includes(e.target)&&start){
      e.preventDefault()
      if(!e.repeat)start.click()
    }
  }
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
  buttons[selected].focus({preventScroll:true})
}

export function comboHud(button,g,open){
  button.onclick=open
  let last
  return (desktop,bindings)=>{
    const d=g.practice.drill
    if(!d){
      button.hidden=true
      last=null
      return
    }
    const done=d.index===d.steps.length
    const keys=desktop&&bindings.skills
    const cache=d.tier+'-'+d.index+'-'+keys
    if(last!==cache){
      last=cache
      const {icon,key,title}=done?{icon:'<img src="assets/settings-selected.png" alt="">',key:'',title:'Complete'}:
        move(g.player.hero,d.steps[d.index],keys)
      const progress=d.index+'/'+d.steps.length
      button.innerHTML=`${icon}<div><strong>${title}</strong><div>${key} ${progress}</div></div><em></em>`
      button.setAttribute('aria-label',`${comboTiers[d.tier]} combo · ${progress} · ${title} ${key}`)
      button.hidden=false
    }
    const fraction=!d.index||done&&!d.repeat?1:Math.max(0,(d.until-g.time)/stepWindow)
    button.lastElementChild.style.transform='scaleX('+fraction.toFixed(3)+')'
  }
}
