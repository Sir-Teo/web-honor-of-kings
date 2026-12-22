import {heroes} from './heroes.js'
import {spellFor} from './loadouts.js'
import {applyTouchLayout,clamp,combatMarkup,conflictingButtons,controlNodes,layoutFor,orientation,stickMarkup} from './touch-layout.js'

const labels={
  stick:'Joystick',attack:'Attack',lastHit:'Minions',attackTower:'Towers',
  skill0:'Skill 1',skill1:'Skill 2',skill2:'Ultimate',shadow:'Shadow',
  common:'Common skill',recovery:'Recovery',recall:'Recall'
}

// Keep lobby edits local to its form until Save. The pause menu applies them
// immediately. Neither path mutates the persisted layout while dragging.
export function layoutSettings(panel,settings,pick,changed,common){
  let layouts=settings.touchLayouts
  const open=panel.querySelector('.editLayout')
  const commit=()=>{settings.touchLayouts=layouts}
  open.onclick=()=>{
    const advanced=panel.querySelector('[name=advanced]').checked
    edit(panel.closest('dialog'),layouts,pick,advanced,common,settings,next=>{
      layouts=next
      if(changed){commit();changed('touchLayouts')}
    })
  }
  return commit
}

function edit(parent,saved,pick,advanced,common,settings,accept){
  const layouts={portrait:{...saved?.portrait},landscape:{...saved?.landscape}}
  const dialog=document.createElement('dialog')
  dialog.className='touchEditor'
  dialog.setAttribute('aria-label','Touch layout')
  const roster=[pick,...heroes.filter(h=>h.id!==pick.id).sort((a,b)=>a.name.localeCompare(b.name))]
  dialog.innerHTML=`<div class="layoutPreview"></div>
    <section class="layoutTools">
      <div class="layoutScope">
        <select aria-label="Layout for"><option value="all">All heroes</option>${roster.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select>
        <select aria-label="Button"></select>
        <button class="restoreLayout">Reset layout</button>
        <button class="exitLayout">Cancel</button><button class="gold">Apply</button>
      </div>
      <div class="layoutSliders">
        <label>Size <input aria-label="Button size" type="range" min="75" max="150" step="5"><output></output></label>
        <label>Opacity <input aria-label="Button opacity" type="range" min="40" max="100" step="5"><output></output></label>
      </div>
      <small role="status"></small>
    </section>`
  // Isolate the preview's IDs from the paused match, but reuse the game's
  // styles, skill images and sizing rules, including the device safe area.
  const preview=dialog.querySelector('.layoutPreview').attachShadow({mode:'open'})
  preview.innerHTML='<link rel="stylesheet" href="ui.css"><div class="battle layoutBattle"><div id="battleControls"></div></div>'
  const surface=preview.querySelector('#battleControls')
  const [scope,choice]=dialog.querySelectorAll('select')
  const [size,opacity]=dialog.querySelectorAll('input')
  const info=dialog.querySelector('small'),toolbar=dialog.querySelector('.layoutTools')
  const events=new AbortController(),{signal}=events
  let nodes,profile,layout,drag
  scope.value=layouts[orientation()][pick.id]?String(pick.id):'all'

  function describe(message){
    const mode=profile==='portrait'?'Portrait':'Landscape'
    const entries=Object.entries(nodes)
    const rects=Object.fromEntries(entries.map(([k,el])=>[k,el.getBoundingClientRect()]))
    const conflict=message?[]:conflictingButtons(rects,layout)
    for(const [key,el] of entries)el.classList.toggle('overlap',conflict.includes(key))
    info.classList.toggle('warning',!!conflict.length)
    const warning=conflict.length&&labels[conflict[0]]+' overlaps '+labels[conflict[1]]
    info.textContent=mode+' · '+(message||warning||'Drag to move a button. Drop on another to swap.')
  }
  function select(key){
    choice.value=key
    for(const [name,el] of Object.entries(nodes))el.setAttribute('aria-pressed',key===name)
    size.value=layout[key]?.size??100
    opacity.value=layout[key]?.opacity??100
    for(const field of [size,opacity])field.nextElementSibling.textContent=field.value+'%'
    describe()
  }
  function center(el){
    const box=el.getBoundingClientRect(),field=surface.getBoundingClientRect()
    return {x:(box.left+box.width/2-field.left)/field.width,y:(box.top+box.height/2-field.top)/field.height}
  }
  function constrain(point,diameter){
    const field=surface.getBoundingClientRect()
    const inset=diameter/2+3,top=toolbar.getBoundingClientRect().bottom-field.top
    return {
      x:clamp(point.x,inset/field.width,1-inset/field.width),
      y:Math.min(1-inset/field.height,Math.max(point.y,(top+inset)/field.height))
    }
  }
  function place(key,point){
    const before=layout[key]
    layout[key]={...point,size:before?.size??100,opacity:before?.opacity??100}
    layouts[profile][scope.value]=layout
  }
  function resize(){
    if(!nodes)return
    const key=choice.value
    const el=nodes[key],ratio=+size.value/(layout[key]?.size??100)
    place(key,constrain(center(el),el.getBoundingClientRect().width*ratio))
    Object.assign(layout[key],{size:+size.value,opacity:+opacity.value})
    applyTouchLayout(nodes,layout)
    select(key)
  }
  function dropTarget(){
    const active=nodes[drag.key].getBoundingClientRect()
    return Object.entries(nodes).find(([key,el])=>{
      if(key===drag.key)return false
      const r=el.getBoundingClientRect()
      return Math.hypot(active.x+active.width/2-r.x-r.width/2,active.y+active.height/2-r.y-r.height/2)<r.width*.48
    })
  }
  function bind(key,el){
    el.dataset.button=key
    el.tabIndex=0
    el.setAttribute('role','button')
    el.setAttribute('aria-label',labels[key])
    el.onfocus=()=>select(key)
    el.onpointerdown=e=>{
      if(drag||e.button!==0)return
      e.preventDefault()
      select(key)
      el.setPointerCapture(e.pointerId)
      const r=el.getBoundingClientRect()
      drag={id:e.pointerId,key,x:e.clientX,y:e.clientY,from:center(el),width:r.width,
        group:layouts[profile],scope:scope.value,original:layouts[profile][scope.value]}
      layout={...layout}
    }
    el.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!drag.moved&&Math.hypot(dx,dy)<4)return
      drag.moved=true
      const field=surface.getBoundingClientRect()
      place(key,constrain({
        x:drag.from.x+dx/field.width,y:drag.from.y+dy/field.height
      },drag.width))
      applyTouchLayout(nodes,layout)
      const target=dropTarget()
      describe(target?'Release to swap with '+labels[target[0]]:null)
    }
    el.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return
      const target=drag.moved&&dropTarget()
      if(target){
        place(key,center(target[1]))
        place(target[0],drag.from)
        applyTouchLayout(nodes,layout)
      }
      drag=null
      describe()
    }
    el.onlostpointercapture=cancelDrag
    el.onkeydown=e=>{
      const dir={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key]
      if(!dir||drag)return
      e.preventDefault()
      const field=surface.getBoundingClientRect(),p=center(el),step=e.shiftKey?10:2
      place(key,constrain({x:p.x+dir[0]*step/field.width,y:p.y+dir[1]*step/field.height},el.getBoundingClientRect().width))
      applyTouchLayout(nodes,layout)
      describe()
    }
  }
  function cancelDrag(e){
    if(!drag||e&&e.pointerId!==drag.id)return
    if(drag.original)drag.group[drag.scope]=drag.original
    else delete drag.group[drag.scope]
    drag=null
    layout=layoutFor(layouts,profile,scope.value)
    applyTouchLayout(nodes,layout)
    describe()
  }
  function render(){
    cancelDrag()
    profile=orientation()
    layout=layoutFor(layouts,profile,scope.value)
    const hero=roster.find(h=>String(h.id)===scope.value)||pick
    const spell=hero.id===pick.id&&common||spellFor(hero,settings)
    surface.innerHTML=stickMarkup+combatMarkup(hero,spell,advanced)
    if(!advanced)surface.querySelectorAll('.aux').forEach(b=>b.remove())
    surface.querySelectorAll('.upgrade').forEach(b=>{b.hidden=false;b.tabIndex=-1})
    nodes=controlNodes(surface)
    const previous=choice.value
    choice.innerHTML=Object.keys(nodes).map(key=>`<option value="${key}">${labels[key]}</option>`).join('')
    for(const [key,el] of Object.entries(nodes))bind(key,el)
    applyTouchLayout(nodes,layout)
    select(nodes[previous]?previous:'attack')
  }
  // Recheck once the shadow stylesheet and device safe insets are in use.
  const observer=new ResizeObserver(()=>describe())
  observer.observe(surface)
  size.oninput=opacity.oninput=resize
  scope.onchange=render
  choice.onchange=()=>select(choice.value)
  dialog.querySelector('.restoreLayout').onclick=()=>{
    delete layouts[profile][scope.value]
    render()
    describe(scope.value==='all'?'Original positions restored.':'Using the All heroes layout.')
  }
  dialog.querySelector('.exitLayout').onclick=()=>dialog.close()
  dialog.querySelector('.gold').onclick=()=>{accept(layouts);dialog.close()}
  document.body.append(dialog)
  dialog.onclose=()=>{observer.disconnect();events.abort();dialog.remove()}
  parent.addEventListener('close',()=>dialog.close(),{signal})
  window.addEventListener('blur',()=>cancelDrag(),{signal})
  window.addEventListener('resize',()=>{if(profile!==orientation())render();else cancelDrag()},{signal})
  render()
  dialog.showModal()
}
