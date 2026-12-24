import {loadingMotion as clip} from './assets/loading-motion.js'
import {heroSkills} from './hero-skills.js'
import {art} from './heroes.js'
import {equippedSpell} from './common.js'
import {arcana,summary} from './arcana.js'
import {plannedSkills,rankInfo} from './skill-preview.js'
import {passiveDetails} from './passive-details.js'
import {cheerPanel,cheerControl,loadingCheers} from './loading-cheer.js'

function loadout(u){
  const spell=equippedSpell(u)
  let text=spell.description
  if(u.arcana){
    const runes=u.arcana.flatMap((n,i)=>n?[arcana[i][0]+' ×'+n]:[])
    const bonuses=summary(u.arcanaStats).map(pair=>pair.join(' '))
    text+=`<b>Arcana</b>${runes.join(' · ')}<div>${bonuses.join(' · ')}</div>`
  }
  return {title:spell.name,heading:'Spell · '+spell.name+' · '+spell.cd+'s',text,
    icon:`<img alt="" src="assets/skills/common-${u.common}.png">`}
}

function laneUnits(g){
  if(g.practice)return g.heroes.slice(0,2)
  const enemy=g.heroes.filter(u=>u.team!==g.player.team)
  return [g.player,enemy.find(u=>u.hero.lane===g.player.hero.lane)||enemy[0]]
}

export function laneMatchup(g){
  return laneUnits(g).map(u=>u.hero)
}

export function openingSkills(unit){
  const h=unit.hero,rows=plannedSkills(unit)
  return heroSkills(h).map((s,i,list)=>{
    const passive=i===list.length-1
    const heading=(passive?'Passive':'Skill '+(i+1))+' · '+s.title
    const info=passive?passiveDetails(unit):[rankInfo(h,i,rows[i]),...rows[i].details].join(' · ')
    return {...s,heading,text:`<div>${info}</div>${s.text}`}
  })
}

export function versus(g){
  const trigger=(h,i)=>`<button class="loadingHint" aria-controls="heroHint" aria-expanded="false"
      aria-label="${i?'Enemy':'Your'} skills · ${h.name}">
    <i class="hintBar"></i><img alt="" src="${art(h)}">
    <strong>${i?'Enemy skills':'Your skills'}</strong><i class="hintArrow"></i>
  </button>`
  const [player,enemy]=laneMatchup(g)
  const team=!g.practice&&g.heroes.length===10
  return `<div class="versus${team?' withCheers':''}">
    ${team?cheerPanel():''}
    ${trigger(player,0)}<img class="vsMark" src="assets/versus.png" alt="versus">${trigger(enemy,1)}
    ${team?cheerControl:''}
    <section id="heroHint" hidden>
      <i class="hintBubble"></i><div class="hintContent"></div>
    </section>
  </div>`
}

// The loading screen has its own lifetime. Neither animation nor reading a
// skill holds the battlefield open after the last resource becomes ready.
export function loadingScreen(screen,g,settings,signal){
  screen.style.setProperty('--spellTint',clip.spellTint)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const controls=[...screen.querySelectorAll('.loadingHint')]
  const cards=[...screen.querySelectorAll('.inspectHero')]
  const panel=screen.querySelector('#heroHint'),content=panel.querySelector('.hintContent')
  const opponents=laneUnits(g)
  const animations=new Set()
  function play(el,frames,count,rate=clip.rate){
    if(reduced.matches||settings.quality==='eco'||!el.animate)return
    const animation=el.animate(frames,(count-1)*1000/rate)
    animations.add(animation)
    animation.onfinish=animation.oncancel=()=>animations.delete(animation)
  }
  function cancel(){
    for(const animation of animations)animation.cancel()
    animations.clear()
  }
  const {alpha,blue,red,height,vs,hint,detail}=clip
  // Positive Y in RectTransform coordinates points up. Translate the row
  // as one unit, including when portrait mode stacks its five cards.
  screen.querySelectorAll('.lineup').forEach((row,i)=>{
    const team=i?'red':'blue'
    row.style.setProperty('--percent',clip.percent[team])
    row.style.setProperty('--nameShade',clip.shade[team])
    const transform=(i?red:blue).map(y=>'translateY('+(-100*y/height)+'%)')
    play(row,{opacity:alpha,transform},alpha.length)
  })
  play(screen.querySelector('.vsMark'),{opacity:vs},vs.length,clip.vsRate)
  for(const b of controls){
    play(b.querySelector('.hintBar'),{transform:hint.scale.map(x=>'scaleX('+x+')'),opacity:hint.alpha},hint.alpha.length)
    play(b.querySelector('img'),{opacity:hint.portrait},hint.portrait.length)
    play(b.querySelector('strong'),{opacity:hint.label},hint.label.length)
    play(b.querySelector('.hintArrow'),{opacity:hint.toggle},hint.toggle.length)
  }

  const cheers=loadingCheers(screen,g,play)
  let selected
  function close(){
    selected?.setAttribute('aria-expanded','false')
    selected=null
    panel.hidden=true
  }
  function toggle(button,unit,fromCard,keyboard){
    const same=selected===button
    close()
    if(same)return
    selected=button
    button.setAttribute('aria-expanded','true')
    panel.hidden=false
    const h=unit.hero,skills=openingSkills(unit)
    if(fromCard)skills.unshift(loadout(unit))
    panel.classList.toggle('fromCard',fromCard)
    panel.classList.toggle('enemy',unit.team!==g.player.team)
    panel.setAttribute('aria-label',h.name+(fromCard?' skills and loadout':' skills'))
    content.innerHTML=`<div class="hintIcons"><b>${h.name}</b>
      ${skills.map(s=>`<button aria-label="${s.title}" title="${s.title}">${s.icon}</button>`).join('')}
    </div><div class="hintText" aria-live="polite" tabindex="0"></div>`
    const buttons=content.querySelectorAll('button'),text=content.querySelector('.hintText')
    function show(i){
      buttons.forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
      const skill=skills[i]
      text.innerHTML=`<b>${skill.heading}</b>${skill.text}`
      text.scrollTop=0
    }
    buttons.forEach((tab,i)=>{
      tab.onclick=()=>show(i)
      tab.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return
        e.preventDefault()
        const next=(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length
        buttons[next].focus()
        show(next)
      }
    })
    show(0)
    if(keyboard)buttons[0].focus()
    for(const [node,curve] of [[panel.firstElementChild,detail.Bg],[content,detail.ContentImg]]){
      for(const anim of node.getAnimations?.()||[])anim.cancel()
      const transform=curve.x.map((x,i)=>`scale(${x},${curve.y[i]})`)
      play(node,{opacity:curve.alpha,transform},transform.length)
    }
  }
  controls.forEach((button,i)=>button.onclick=e=>toggle(button,opponents[i],false,e.detail===0))
  for(const button of cards){
    const {team,hero}=button.closest('article').dataset
    const unit=g.heroes.find(u=>u.team===Number(team)&&u.hero.id===Number(hero))
    button.onclick=e=>toggle(button,unit,true,e.detail===0)
  }
  // A WebKit tap can leave keyboard focus on the document.
  function keydown(e){
    if(cheers&&e.key.toLowerCase()==='j'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      e.preventDefault()
      cheers.cheer()
      return
    }
    if(!selected||e.key!=='Escape')return
    e.preventDefault()
    selected.focus()
    close()
  }
  window.addEventListener('keydown',keydown)
  screen.onpointerdown=e=>{
    if(selected&&!e.target.closest('.loadingHint,.inspectHero,#heroHint'))close()
  }
  // A keyboard user can tab into the row underneath the open detail.
  function focusChanged(e){
    if(selected&&selected!==e.target&&!panel.contains(e.target))close()
  }
  screen.addEventListener('focusin',focusChanged)
  reduced.addEventListener('change',cancel)
  function dispose(){
    cheers?.dispose()
    window.removeEventListener('keydown',keydown)
    reduced.removeEventListener('change',cancel)
    cancel()
    close()
    screen.onpointerdown=null
    screen.removeEventListener('focusin',focusChanged)
    for(const button of [...controls,...cards])button.disabled=true
    signal.removeEventListener('abort',dispose)
  }
  signal.addEventListener('abort',dispose,{once:true})
  return {dispose,cheers}
}
