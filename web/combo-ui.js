import {art,skillIcon} from './heroes.js'
import {matchKeys} from './match-keys.js'
import {timingRule} from './combo-timing.js'
import {tenthsLeft} from './match-clock.js'
import {comboTiers,skillCombos,stepWindow} from './skill-combos.js'

function move(h,step,keys){
  if(step==='A')return {icon:'<img src="assets/attack.png" alt="">',key:keys?'Space':'ATK',title:'Basic attack'}
  const slot=Number(step)-1
  return {icon:skillIcon(h,slot),key:keys?keys[slot]||'T':step,title:slot===3?'Shadow':h.skills[slot][0]}
}

function feedback(h,tier,{status,seconds}){
  const rule=timingRule(h.id,tier)
  const attack=move(h,skillCombos[h.id][tier][0][rule.follow]).title
  const span=seconds==null?'':seconds.toFixed(2)+'s'
  switch(status){
    case 'Timed':return attack+' hit with '+span+' of '+rule.name+' left.'
    case 'Early':return attack+' hit '+(seconds?span+' early.':'just before the '+rule.name+'.')
    case 'Late':return attack+' hit '+(seconds?span+' after':'just as')+' the '+rule.name+' ended.'
    case 'Split':return 'Both moves hit. Aim at the same hero next time.'
    case 'Reset':return 'The target respawned between hits. Try the chain again.'
    case 'Resist':return 'The first hit left no active '+rule.name+'.'
    case 'Clear':return 'The '+rule.name+' ended early. Try a faster follow-up.'
    case 'Block':return 'A hit was blocked. Try again after protection ends.'
    case 'Miss':return 'No matching hits yet. Aim both moves at one hero.'
    case 'Wait':return 'Checking '+attack+' against the '+rule.name+'…'
  }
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
    ${begin?`<footer><label><input type="checkbox" ${practice?.drill?.repeat?'checked':''}><span>Repeat<small>Reset skills &amp; MP</small></span></label>
      ${practice?.drill?'<button class="stopDrill">Stop</button>':''}
      <button class="gold">${practice?'Start':'Practice ›'}</button></footer>`:''}`
  document.body.append(dialog)
  const buttons=[...dialog.querySelectorAll('.comboList button')]
  const start=dialog.querySelector('.gold')
  function select(i){
    selected=i
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    const line=dialog.querySelector('p')
    const current=practice?.drill?.tier===i&&practice.drill.timing?.report
    const report=current||practice?.timingResults?.get(h.id+'-'+i)
    const moves=[...drills[i][0]].map(step=>move(h,step,keys).title).join(' › ')
    line.textContent=report?feedback(h,i,report):moves
    line.title=moves
    line.dataset.timing=report?.status||''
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
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      select((selected+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length)
      buttons[selected].focus()
    }
    if(e.key==='Enter'&&buttons.includes(e.target)&&start){
      e.preventDefault()
      if(!e.repeat){select(buttons.indexOf(e.target));start.click()}
    }
  }
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
  buttons[selected].focus({preventScroll:true})
}

export function comboHud(button,g,controls,open){
  button.onclick=open
  let last,highlight,clock
  return (desktop,bindings,attackIcon)=>{
    const d=g.practice.drill
    const step=d?.steps[d.index],next=controls[step]
    const a=d?.timing
    const live=!!(a&&a.follow===d.index&&a.until>g.time)
    const report=a?.report
    if(next!==highlight){
      highlight?.classList.remove('comboNext','comboLive')
      next?.classList.add('comboNext')
      highlight=next
    }
    next?.classList.toggle('comboLive',live)
    if(!d){
      button.hidden=true
      last=null
      return
    }
    const done=d.index===d.steps.length
    const keys=desktop&&bindings.skills
    // Mirror the battle controls after they update for recasts, charged
    // spear strikes and Millennium Echo's alternate skill icons.
    const image=step==='A'?attackIcon:next?.querySelector('img')
    const label=next?.getAttribute('aria-label')
    const state=live?'Live':report?.status||''
    const cache=d.tier+'-'+d.index+'-'+keys+'-'+image?.src+'-'+label+'-'+state+'-'+report?.seconds
    if(last!==cache){
      last=cache
      const {icon,key}=done?{icon:'<img src="assets/settings-selected.png" alt="">',key:''}:move(g.player.hero,step,keys)
      const title=done?'Complete':label
      const progress=d.index+'/'+d.steps.length
      const note=live?'Hit during the '+a.name:report?feedback(g.player.hero,d.tier,report):''
      button.dataset.timing=state
      button.title=note||'Skill combos'
      button.innerHTML=`${icon}<div><strong>${title}</strong><div>${key} ${live?'<time aria-hidden="true"></time>':report?.status||progress}</div></div><em></em>`
      clock=button.querySelector('time')
      if(image)button.firstElementChild.src=image.src
      button.setAttribute('aria-label',`${comboTiers[d.tier]} combo · ${progress} · ${title} ${key}`+(note?' · '+note:''))
      button.hidden=false
    }
    if(clock){
      const value=tenthsLeft(a.until,g.time)+'s'
      if(clock.textContent!==value)clock.textContent=value
    }
    const fraction=done&&!d.repeat?1:Math.min(1,Math.max(0,(d.until-g.time)/stepWindow))
    button.lastElementChild.style.transform='scaleX('+fraction.toFixed(3)+')'
  }
}
