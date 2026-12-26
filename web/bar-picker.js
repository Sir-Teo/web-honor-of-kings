import {art} from './heroes.js'
import {barTapMs} from './health.js'

// Keep the original paint order and the same slots for the whole drag.
// A hidden or defeated enemy leaves a gap, never a different target.
export function barPicker(hud,g){
  const panel=document.createElement('div')
  panel.id='barPicker'
  panel.hidden=true
  panel.innerHTML='<b role="status"></b><div></div>'
  hud.append(panel)
  const [caption,row]=panel.children
  let press,slots=[],selected
  function close(){
    panel.hidden=true
    press=selected=null
    slots=[]
    row.replaceChildren()
  }
  function open(tap,now){
    if(!tap?.stack||now-tap.start<=barTapMs)return false
    const choices=tap.stack.filter(c=>c.valid())
    if(choices.length<2)return false
    press=tap
    slots=choices.map(contact=>{
      const el=document.createElement('span')
      const img=document.createElement('img')
      img.alt=contact.target.hero.name
      img.src=art(contact.target.hero)
      el.append(img)
      row.append(el)
      return {contact,el}
    })
    panel.hidden=false
    refresh()
    const safe=hud.getBoundingClientRect(),{width,height}=panel.getBoundingClientRect()
    const x=tap.x-safe.left,y=tap.y-safe.top
    const above=y-height-32
    panel.style.left=Math.max(4,Math.min(x-width/2,safe.width-width-4))+'px'
    panel.style.top=Math.max(4,Math.min(above>=4?above:y+32,safe.height-height-4))+'px'
    for(const slot of slots)slot.box=slot.el.getBoundingClientRect()
    return true
  }
  function refresh(){
    if(!press)return
    for(const slot of slots){
      if(!slot.contact)continue
      if(!slot.contact.valid()){
        slot.contact=null
        slot.el.replaceChildren()
        slot.el.className='lost'
        if(selected===slot)selected=null
        continue
      }
      const u=slot.contact.target
      const hp=Math.ceil(100*u.hp/u.max)
      if(hp!==slot.hp)slot.el.style.setProperty('--hp',hp+'%')
      slot.hp=hp
      slot.el.classList.toggle('chosen',slot===selected)
    }
    const target=selected?.contact.target
    const text=target?(g.lockedHero()===target?'Unlock ':'Lock ')+target.hero.name+' · '+selected.hp+'%':
      slots.some(s=>s.contact)?'Slide to a portrait':'Targets lost'
    if(caption.textContent!==text)caption.textContent=text
  }
  function move(e){
    if(!press||press.id!==e.pointerId)return false
    selected=slots.find(({contact,box})=>contact&&e.clientX>=box.left&&e.clientX<box.right&&
      e.clientY>=box.top&&e.clientY<box.bottom)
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
