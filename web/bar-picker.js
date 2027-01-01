import {attackBoundary} from './attack-limits.js'
import {attackScene} from './attack-landing.js'
import {directAttackRisk} from './attack-hints.js'
import {basicReady,swingBlocked,attackTapWindow} from './attack-speed.js'
import {tickRate} from './match-clock.js'
import {dist} from './kits.js'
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

// The heading stays visible even when the next swing becomes unsafe.
export function barAction(g,target,ready,risk){
  g=attackScene(g)
  const {player:u,time:t,settings}=g
  const timing=settings.attackTiming!==false
  if(risk)return {text:risk,warning:true}
  if(!ready){
    if(!timing)return {text:'Release to lock'}
    if(dist(u,target)>attackBoundary(g.attackReach()))return {text:'Lock only · Out of range'}
    if(!basicReady(u,t+attackTapWindow))return {text:'Lock only · Recovering'}
    return {text:'Lock only'}
  }
  const next=t+1/tickRate
  const queue=!basicReady(u,next)||swingBlocked(u,next)
  const fire=directAttackRisk(g,target)
  if(fire){
    const source=fire==='tower and crystal'?'Tower + crystal':fire==='tower'?'Tower':'Crystal'
    const action=timing?(queue?'Queue · ':'Attack · '):''
    return {text:action+source+' risk',warning:true}
  }
  if(!timing)return {text:'Release to lock'}
  return {text:queue?'Queue attack':'Attack on release'}
}

// Keep the original paint order and the same slots for the whole drag.
// A hidden or defeated enemy leaves a gap, never a different target.
export function barPicker(hud,g){
  const panel=document.createElement('div')
  panel.id='barPicker'
  panel.hidden=true
  panel.innerHTML='<header role="status"><b></b><em></em></header><div></div>'
  hud.append(panel)
  const [header,row]=panel.children
  const [caption,detail]=header.children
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
    // A second press can land before the lock from the previous
    // release has been painted. Reserve its caption without replacing
    // the contacts captured at touch-down.
    const locked=g.lockedTarget()
    const label=choices.find(c=>c.labelTop!=null||c.target===locked&&locked.hero)
    const left=Math.max(4,Math.min(x-width/2,safe.width-width-4))
    // Leave space for the raised number and a gap above its border.
    const limit=label?Math.min(above-48,(label.labelTop??tap.y)-safe.top-height-4):above-16
    let top=Math.min(above-32,limit)
    // Spend spare space above the finger to clear teammate health and
    // the map. Never move the row after the player starts sliding.
    let blocked=limit<4
    for(const el of hud.querySelectorAll('#allies,#mini')){
      const box=el.getBoundingClientRect()
      const below=box.bottom-safe.top+2
      if(box.left>=safe.left+left+width||box.right<=safe.left+left)continue
      if(below<=limit)top=Math.max(top,below)
      else if(box.top<safe.top+Math.max(4,top)+height)blocked=true
    }
    // A raised HP plate can leave no row between the fight and the
    // minimap. Keep it readable and leave a gap for the hero below it.
    if(above<16)top=y+32
    if(label&&blocked&&y+32+height<=safe.height-4){
      let bottom=safe.height-4
      for(const el of hud.querySelectorAll('#combat button,.utility,#stick')){
        const box=el.getBoundingClientRect()
        if(box.width&&box.left<safe.left+left+width&&box.right>safe.left+left&&box.bottom>tap.y+32)
          bottom=Math.min(bottom,box.top-safe.top-4)
      }
      if(y+32+height<=bottom)top=Math.min(y+68,bottom-height)
    }
    panel.style.left=left+'px'
    panel.style.top=Math.max(4,Math.min(top,safe.height-height-4))+'px'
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
        continue
      }
      const u=slot.contact.target
      slot.el.toggleAttribute('data-locked',u===locked)
      slot.ready=u!==locked&&g.canTapAttack(u)
      const ready=g.settings.attackTiming!==false&&slot.ready
      slot.risk=ready?tapRangeRisk(g,u):undefined
      slot.el.toggleAttribute('data-attack-ready',ready)
      slot.el.toggleAttribute('data-range-risk',!!slot.risk)
      const hp=Math.ceil(100*u.hp/u.max)
      if(hp!==slot.hp)slot.el.style.setProperty('--hp',hp+'%')
      slot.hp=hp
      slot.el.classList.toggle('chosen',slot===selected)
    }
    const target=selected?.contact?.target
    let title,action
    if(target){
      title=(locked===target?'Unlock ':'Lock ')+selected.name
      if(target.hero||g.settings.monsterHealth!=='hide')title+=' · '+selected.hp+'%'
      action=locked===target?{text:'Release to unlock'}:barAction(g,target,selected.ready,selected.risk)
    }else if(!slots.some(s=>s.contact)){
      title='Targets lost'
      action={text:'Lift to cancel'}
    }else if(selected){
      title='Target lost'
      action={text:'Slide to another target'}
    }else{
      title='Slide to a target'
      action={text:'Lift outside to cancel'}
    }
    if(caption.textContent!==title)caption.textContent=title
    if(detail.textContent!==action.text)detail.textContent=action.text
    detail.toggleAttribute('data-warning',!!action.warning)
  }
  function move(e){
    if(!press||press.id!==e.pointerId)return false
    // A lift rounded across a shared edge must keep the highlighted slot
    // or its empty gap. Recheck visibility even on a stationary release.
    if(!roundedLift(e,lastX,lastY)){
      lastX=e.clientX
      lastY=e.clientY
      selected=slots.find(({box})=>lastX>=box.left&&lastX<box.right&&
        lastY>=box.top&&lastY<box.bottom)
    }
    refresh()
    return true
  }
  // Use the lift itself, including when the browser drops the last move.
  function release(e){
    let hit
    if(e?.type==='pointerup'&&move(e)&&selected?.contact){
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
