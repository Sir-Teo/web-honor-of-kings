import {loadingMotion as clip} from './assets/loading-motion.js'
import {heroSkills} from './hero-skills.js'
import {art} from './heroes.js'
import {equippedSpell} from './common.js'
import {arcana,summary} from './arcana.js'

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

export function laneMatchup(g){
  const enemy=g.heroes.filter(u=>u.team!==g.player.team)
  return [g.player.hero,(enemy.find(u=>u.hero.lane===g.player.hero.lane)||enemy[0]).hero]
}

export function versus(g){
  const trigger=(h,i)=>`<button class="loadingHint" aria-controls="heroHint" aria-expanded="false"
      aria-label="${i?'Enemy':'Your'} skills · ${h.name}">
    <i class="hintBar"></i><img alt="" src="${art(h)}">
    <strong>${i?'Enemy skills':'Your skills'}</strong><i class="hintArrow"></i>
  </button>`
  const [player,enemy]=laneMatchup(g)
  return `<div class="versus">
    ${trigger(player,0)}<img class="vsMark" src="assets/versus.png" alt="versus">${trigger(enemy,1)}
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
  const heroes=laneMatchup(g)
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

  let selected
  function close(){
    selected?.setAttribute('aria-expanded','false')
    selected=null
    panel.hidden=true
  }
  function toggle(button,h,enemy,unit,keyboard){
    const same=selected===button
    close()
    if(same)return
    selected=button
    button.setAttribute('aria-expanded','true')
    panel.hidden=false
    const skills=heroSkills(h).map((s,i,list)=>({...s,
      heading:(i===list.length-1?'Passive':'Skill '+(i+1))+' · '+s.title}))
    if(unit)skills.unshift(loadout(unit))
    panel.classList.toggle('fromCard',!!unit)
    panel.classList.toggle('enemy',enemy)
    panel.setAttribute('aria-label',h.name+(unit?' skills and loadout':' skills'))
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
  controls.forEach((button,i)=>button.onclick=e=>toggle(button,heroes[i],i===1,null,e.detail===0))
  for(const button of cards){
    const {team,hero}=button.closest('article').dataset
    const unit=g.heroes.find(u=>u.team===Number(team)&&u.hero.id===Number(hero))
    button.onclick=e=>toggle(button,unit.hero,unit.team!==g.player.team,unit,e.detail===0)
  }
  // A WebKit tap can leave keyboard focus on the document.
  function keydown(e){
    if(!selected||e.key!=='Escape')return
    e.preventDefault()
    selected.focus()
    close()
  }
  window.addEventListener('keydown',keydown)
  screen.onpointerdown=e=>{
    if(selected&&!e.target.closest('.loadingHint,.inspectHero,#heroHint'))close()
  }
  reduced.addEventListener('change',cancel)
  function dispose(){
    window.removeEventListener('keydown',keydown)
    reduced.removeEventListener('change',cancel)
    cancel()
    close()
    screen.onpointerdown=null
    for(const button of [...controls,...cards])button.disabled=true
    signal.removeEventListener('abort',dispose)
  }
  signal.addEventListener('abort',dispose,{once:true})
  return dispose
}
