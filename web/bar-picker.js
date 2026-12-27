import {tapRangeRisk} from './attack-reach.js'
import {art} from './heroes.js'
import {barTapMs} from './health.js'
import {campName} from './jungle.js'
import {bossName} from './river.js'
import {actorIcon} from './objective-banners.js'
import {roundedLift} from './pointer-samples.js'

function portrait(el,u){
  const img=document.createElement('img')
  el.append(img)
  if(u.hero){
    img.alt=u.hero.name
    img.src=art(u.hero)
  }else{
    img.alt=u.boss?bossName(u):campName(u)
    const icon=u.boss?actorIcon(img.alt):u.buff==='sprite'?'map-portal':u.buff==='falcon'?'branch-farm':'map-golem'
    img.src='assets/'+icon+'.png'
    img.className='objective'
    // Both golems share an icon. Keep the buff name visible before a slide.
    const label=document.createElement('small')
    label.textContent=img.alt.split(' ').at(u.kind==='golem'?0:-1)
    el.append(label)
  }
  return img.alt
}

// Keep the original paint order and the same slots for the whole drag.
// A hidden or defeated enemy leaves a gap, never a different target.
export function barPicker(hud,g){
  const panel=document.createElement('div')
  panel.id='barPicker'
  panel.hidden=true
  panel.innerHTML='<b role="status"></b><div></div>'
  hud.append(panel)
  const [caption,row]=panel.children
  let press,slots=[],selected,lastX,lastY
  function close(){
    panel.hidden=true
    press=selected=null
    slots=[]
    row.replaceChildren()
  }
  function open(tap,now){
    if(!tap?.stack||now-tap.start<=barTapMs)return false
    const choices=tap.stack.filter(c=>c.valid()).slice(0,6)
    if(choices.length<2)return false
    press=tap
    lastX=tap.x
    lastY=tap.y
    panel.classList.toggle('mixed',choices.some(c=>!c.target.hero))
    panel.style.setProperty('--slots',choices.length)
    slots=choices.map(contact=>{
      const el=document.createElement('span')
      const name=portrait(el,contact.target)
      row.append(el)
      return {contact,el,name}
    })
    panel.hidden=false
    refresh()
    const safe=hud.getBoundingClientRect(),{width,height}=panel.getBoundingClientRect()
    const x=tap.x-safe.left,y=tap.y-safe.top
    // On short landscape screens reduce the gap before putting the
    // picker below the bar, where it can conceal the whole fight.
    const above=y-height
    const label=choices.find(c=>c.labelTop!=null)
    const top=label?Math.min(above-32,label.labelTop-safe.top-height-4):above-32
    panel.style.left=Math.max(4,Math.min(x-width/2,safe.width-width-4))+'px'
    panel.style.top=Math.max(4,Math.min(above>=16?top:y+32,safe.height-height-4))+'px'
    for(const slot of slots)slot.box=slot.el.getBoundingClientRect()
    return true
  }
  function refresh(){
    if(!press)return
    const locked=g.lockedTarget()
    for(const slot of slots){
      if(!slot.contact)continue
      if(!slot.contact.valid()){
        slot.contact=null
        slot.el.replaceChildren()
        slot.el.removeAttribute('data-locked')
        slot.el.removeAttribute('data-attack-ready')
        slot.el.removeAttribute('data-range-risk')
        slot.el.className='lost'
        if(selected===slot)selected=null
        continue
      }
      const u=slot.contact.target
      slot.el.toggleAttribute('data-locked',u===locked)
      const ready=g.settings.attackTiming!==false&&u!==locked&&g.canTapAttack(u)
      slot.risk=ready?tapRangeRisk(g,u):undefined
      slot.el.toggleAttribute('data-attack-ready',ready)
      slot.el.toggleAttribute('data-range-risk',!!slot.risk)
      const hp=Math.ceil(100*u.hp/u.max)
      if(hp!==slot.hp)slot.el.style.setProperty('--hp',hp+'%')
      slot.hp=hp
      slot.el.classList.toggle('chosen',slot===selected)
    }
    const target=selected?.contact.target
    const text=selected?.risk??(target?(locked===target?'Unlock ':'Lock ')+selected.name+
      (target.hero||g.settings.monsterHealth!=='hide'?' · '+selected.hp+'%':''):
      slots.some(s=>s.contact)?'Slide to a target':'Targets lost')
    if(caption.textContent!==text)caption.textContent=text
  }
  function move(e){
    if(!press||press.id!==e.pointerId)return false
    // A lift rounded across a shared edge must keep the highlighted slot
    // or its empty gap. Recheck visibility even on a stationary release.
    if(!roundedLift(e,lastX,lastY)){
      lastX=e.clientX
      lastY=e.clientY
      selected=slots.find(({contact,box})=>contact&&lastX>=box.left&&lastX<box.right&&
        lastY>=box.top&&lastY<box.bottom)
    }
    refresh()
    return true
  }
  // Use the lift itself, including when the browser drops the last move.
  function release(e){
    let hit
    if(e?.type==='pointerup'&&move(e)&&selected){
      // A change to screen cutouts can precede the resize notification.
      // A shifted row must not turn a lift into a different selection.
      const {left,top}=selected.el.getBoundingClientRect()
      if(left===selected.box.left&&top===selected.box.top)hit=selected.contact
    }
    close()
    return hit
  }
  return {open,refresh,move,release,get pointerId(){return press?.id}}
}
