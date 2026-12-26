import {onPanelClose} from './dialog.js'
import {commonSkills} from './common.js'
import {spellMotion} from './assets/spell-motion.js'

const order=['flash','smite','heal','execute','teleport','stun','frenzy','intimidate','disrupt','cleanse','sprint']
const icon=key=>'assets/skills/common-'+key+'.png'
const still=key=>key==='heal'?'assets/spell-heal.png':'assets/demos/'+key+'-still.webp'

// The icon opens the full picker. The adjacent list still supports quick changes.
export function bindSpellChoice(menu,select){
  const button=menu.querySelector('.spellChoice button')
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-keyshortcuts','Shift+G')
  function openPicker(){
    const dialog=document.createElement('dialog')
    document.body.append(dialog)
    dialog.onclose=()=>dialog.remove()
    chooseSpell(dialog,select.value,key=>{
      select.value=key
      select.dispatchEvent(new Event('change',{bubbles:true}))
    })
  }
  button.onclick=()=>{
    button.focus({preventScroll:true})
    openPicker()
  }
  menu.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()!=='g'||!e.shiftKey||e.altKey||e.ctrlKey||e.metaKey)return
    e.preventDefault()
    if(!e.repeat)openPicker()
  })
  return ()=>{
    const key=select.value
    button.title='Preview common skills · '+commonSkills[key].name+' (Shift+G)'
    button.setAttribute('aria-label',button.title)
    button.querySelector('img').src=icon(key)
  }
}

// The native panels slide around their resting anchors on a 1280-unit form.
export function spellFrames(part,phase,width){
  const track=spellMotion[phase][part]
  const anchor=spellMotion.FadeOut[part][0][0]
  const scale=Math.min(1,width/1280)
  return track.map(([x,opacity])=>({transform:`translateX(${(x-anchor)*scale}px)`,opacity}))
}

export function chooseSpell(dialog,current,choose,lane){
  dialog.innerHTML=`<section class="spellbook" aria-label="Common skills">
    <header><button aria-label="Cancel"></button><h2>Common skills</h2>
      <span>Equipped <img alt="" src="${icon(current)}"><b>${commonSkills[current].name}</b></span>
      ${lane?`<button class="laneDefault" aria-pressed="${lane.auto}" title="Update this skill when you change lanes">
        <img alt="" src="${icon(lane.key)}"><strong>Lane default</strong><small>${commonSkills[lane.key].name}</small></button>`:''}
    </header>
    <div role="group" aria-label="Select a common skill">${order.map(key=>`<button data-common="${key}"
      aria-pressed="${current===key}" aria-label="${commonSkills[key].name}, ${commonSkills[key].cd}s cooldown">
      <span><img alt="" src="${icon(key)}"></span><b>${commonSkills[key].name}</b></button>`).join('')}
      <p><span>Hover for details · Space to preview<br>Click or press Enter to equip</span><span>Hold for details · Tap to equip</span></p>
    </div>
    <aside>
      <section aria-live="polite"><span><img alt=""></span><h3></h3><small></small></section>
      <p></p>
      <button class="spellDemo" aria-pressed="false"><img alt="" width="420" height="240"><i></i></button>
    </aside></section>`
  const book=dialog.querySelector('.spellbook'),list=book.querySelector('div')
  const detail=book.querySelector('aside'),play=detail.querySelector('button')
  const image=play.querySelector('img'),back=book.querySelector('header button')
  const cells=[...list.querySelectorAll('button')]
  if(lane)book.querySelector('.laneDefault').onclick=()=>{
    if(closing)return
    choose(null)
    dialog.close()
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const animations=[]
  let selection,playing=false,hold,held,hover,closing=false
  function stopMotion(){
    for(const a of animations)a.cancel()
    animations.length=0
  }
  function motion(phase){
    stopMotion()
    if(reduced.matches)return
    for(const [node,part] of [[back,'back'],[book.querySelector('h2'),'header'],[list,'grid'],[detail,'detail']]){
      const frames=spellFrames(part,phase,book.clientWidth)
      animations.push(node.animate(frames,{duration:1000*(frames.length-1)/spellMotion.rate,fill:'both'}))
    }
  }
  function preview(on){
    const key=selection.dataset.common
    playing=on
    image.src=on?'assets/demos/'+key+'.webp':still(key)
    play.setAttribute('aria-pressed',String(on))
    play.title=(on?'Stop':'Play')+' '+commonSkills[key].name+' preview'
    play.setAttribute('aria-label',play.title)
  }
  function cancelHover(){
    clearTimeout(hover)
    hover=null
  }
  function inspect(cell){
    cancelHover()
    if(closing||selection===cell)return
    selection?.removeAttribute('data-preview')
    selection=cell
    cell.setAttribute('data-preview','')
    const key=cell.dataset.common,skill=commonSkills[key]
    detail.querySelector('section img').src=icon(key)
    detail.querySelector('h3').textContent=skill.name
    detail.querySelector('small').textContent=skill.cd+'s cooldown'
    detail.querySelector('p').textContent=skill.description
    detail.querySelector('p').scrollTop=0
    preview(false)
  }
  const release=()=>clearTimeout(hold)
  for(const cell of cells){
    cell.onfocus=()=>inspect(cell)
    // Ignore the entrance animation under a still cursor and cells crossed on the way to Play.
    cell.onpointermove=e=>{
      if(e.pointerType!=='mouse'||e.buttons||hover||selection===cell)return
      hover=setTimeout(()=>{
        if(cells.includes(document.activeElement))cell.focus({preventScroll:true})
        inspect(cell)
      },170)
    }
    cell.onpointerleave=cancelHover
    cell.onpointerdown=e=>{
      cancelHover()
      held=null
      release()
      if(e.pointerType==='mouse'||!e.isPrimary)return
      hold=setTimeout(()=>{
        held=cell
        cell.focus({preventScroll:true})
        inspect(cell)
      },350)
    }
    cell.oncontextmenu=e=>e.preventDefault()
    cell.onpointerup=cell.onpointercancel=cell.onlostpointercapture=release
    cell.onclick=e=>{
      if(closing)return
      if(held===cell&&e.detail){held=null;return}
      choose(cell.dataset.common)
      dialog.close()
    }
  }
  image.onerror=()=>{if(playing)preview(false)}
  play.onclick=()=>{if(!closing)preview(!playing)}
  list.onkeydown=e=>{
    const i=cells.indexOf(e.target)
    if(i<0||closing||e.altKey||e.metaKey||e.ctrlKey)return
    const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key]
    if(step){
      e.preventDefault()
      cells[i+step]?.focus()
    }else if(e.key===' '){
      e.preventDefault()
      if(!e.repeat){inspect(cells[i]);play.click()}
    }
  }
  back.onclick=async()=>{
    if(closing)return
    closing=true
    motion('FadeOut')
    await Promise.allSettled(animations.map(a=>a.finished))
    if(dialog.open&&dialog.contains(book))dialog.close()
  }
  onPanelClose(dialog,book,()=>{
    release()
    cancelHover()
    stopMotion()
    image.removeAttribute('src')
  })
  dialog.showModal()
  const equipped=list.querySelector('[aria-pressed=true]')
  inspect(equipped)
  equipped.focus()
  motion('FadeIn')
}
