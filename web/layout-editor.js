import {onPanelClose} from './dialog.js'
import {heroes} from './heroes.js'
import {swapFeedback} from './layout-feedback.js'
import {layoutArt} from './assets/layout-art.js'
import {spellFor} from './loadouts.js'
import {applyTouchLayout,clamp,combatMarkup,conflictingButtons,controlNodes,fitTouchWidth,layoutFor,orientation,skillButton,stickMarkup,swapSkills} from './touch-layout.js'

const labels={
  stick:'Joystick',attack:'Attack',lastHit:'Minions',attackTower:'Towers',
  skill0:'Skill 1',skill1:'Skill 2',skill2:'Ultimate',shadow:'Shadow',
  common:'Common skill',recovery:'Recovery',recall:'Recall'
}

// The APK excludes four-skill heroes from Apply All. Preserve the
// effective layout for Shadow even if it used to inherit the shared one.
export function copyLayout(layouts,profile,id){
  if(id==='all'||Number(id)===153)return
  const group=layouts[profile]
  const shared=layoutFor(layouts,profile,id)
  group[153]??=layoutFor(layouts,profile,153)
  for(const hero of heroes)if(hero.id!==153)delete group[hero.id]
  group.all=shared
}

export function editLayout(parent,saved,pick,advanced,common,settings,accept){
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
        <button class="restoreLayout">Reset</button>
        <button class="shareLayout">Copy to all</button>
        <button class="exitLayout">Cancel</button><button class="gold">Apply</button>
      </div>
      <div class="layoutSliders">
        <label>Size <input aria-label="Button size" type="range" min="75" max="150" step="5"><output></output></label>
        <label>Opacity <input aria-label="Button opacity" type="range" min="40" max="100" step="5"><output></output></label>
      </div>
      <small role="status"></small>
    </section>`
  // The rings are hidden until the first tap. Decode the three small
  // images with the preview instead of adding them to battle startup.
  for(const name of ['select','available','exchange']){
    const image=new Image()
    image.src='assets/layout-'+name+'.png'
    image.decode().catch(()=>{})
  }
  // Isolate the preview's IDs from the paused match, but reuse the game's
  // styles, skill images and sizing rules, including the device safe area.
  const preview=dialog.querySelector('.layoutPreview').attachShadow({mode:'open'})
  preview.innerHTML='<div class="battle layoutBattle"><div id="battleControls"></div></div>'
  // The first sheet contains the HUD in both the source and the bundled
  // site. Pages gives the combined stylesheet a new name on each change.
  preview.prepend(document.head.querySelector('link[rel="stylesheet"]').cloneNode())
  const surface=preview.querySelector('#battleControls')
  const [scope,choice]=dialog.querySelectorAll('select')
  const [size,opacity]=dialog.querySelectorAll('input')
  const info=dialog.querySelector('small'),toolbar=dialog.querySelector('.layoutTools')
  const burst=swapFeedback(settings)
  const events=new AbortController(),{signal}=events
  const share=dialog.querySelector('.shareLayout')
  let nodes,profile,layout,drag,armed,prompt
  scope.value=pick.id===153||layouts[orientation()][pick.id]?String(pick.id):'all'

  function describe(message){
    const mode=profile==='portrait'?'Portrait':'Landscape'
    const entries=Object.entries(nodes)
    const rects=Object.fromEntries(entries.map(([k,el])=>[k,el.getBoundingClientRect()]))
    const conflict=message?[]:conflictingButtons(rects,layout)
    for(const [key,el] of entries)el.classList.toggle('overlap',conflict.includes(key))
    info.classList.toggle('warning',!!conflict.length)
    const warning=conflict.length&&labels[conflict[0]]+' overlaps '+labels[conflict[1]]
    const hint=armed?'Tap another skill to swap with '+labels[armed]+'.':
      scope.value==='153'?'Four skills · Edit this hero separately.':'Drag to move. Tap two skills to swap.'
    info.textContent=mode+' · '+(message||warning||hint)
  }
  function arm(key){
    armed=key
    for(const [name,el] of Object.entries(nodes)){
      el.classList.toggle('canSwap',!!key&&name!==key&&skillButton(name))
    }
  }
  function select(key,message){
    choice.value=key
    for(const [name,el] of Object.entries(nodes))el.setAttribute('aria-pressed',key===name)
    size.value=layout[key]?.size??100
    opacity.value=layout[key]?.opacity??100
    for(const field of [size,opacity])field.nextElementSibling.textContent=field.value+'%'
    describe(message)
  }
  function center(el){
    const box=el.getBoundingClientRect(),field=surface.getBoundingClientRect()
    return {x:(box.left+box.width/2-field.left)/field.width,y:(box.top+box.height/2-field.top)/field.height}
  }
  function constrain(point,diameter,field=surface.getBoundingClientRect(),top=toolbar.getBoundingClientRect().bottom-field.top){
    const inset=diameter/2+3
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
    cancelDrag()
    arm(null)
    const key=choice.value
    const el=nodes[key],ratio=+size.value/(layout[key]?.size??100)
    if(ratio===1)place(key,layout[key]??{slot:key})
    else if(skillButton(key)&&(!layout[key]||layout[key].slot))place(key,{slot:layout[key]?.slot??key})
    else place(key,constrain(center(el),el.getBoundingClientRect().width*ratio))
    Object.assign(layout[key],{size:+size.value,opacity:+opacity.value})
    applyTouchLayout(nodes,layout)
    select(key)
  }
  function swap(a,b,original){
    layout=swapSkills(original,a,b)
    layouts[profile][scope.value]=layout
    applyTouchLayout(nodes,layout)
    arm(null)
    select(a,labels[a]+' and '+labels[b]+' swapped.')
    burst.play(nodes[a],nodes[b])
  }
  function tap(key){
    if(armed&&armed!==key&&skillButton(key))return swap(armed,key,layout)
    arm(skillButton(key)&&armed!==key?key:null)
    select(key)
  }
  function bind(key,el){
    el.dataset.button=key
    el.tabIndex=0
    el.setAttribute('role','button')
    el.setAttribute('aria-label',labels[key])
    if(skillButton(key)){
      const group=key==='skill2'||key==='shadow'?'upper':key.startsWith('skill')?'lower':'utility'
      const {size,select,available,icon,rise}=layoutArt[group]
      const mark=document.createElement('em')
      mark.className='layoutMark'
      mark.setAttribute('aria-hidden','true')
      mark.style.cssText=`--select:${100*select/size}%;--available:${100*available/size}%;`+
        `--icon-size:${100*icon/size}%;--rise:${100*rise/size}%`
      el.append(mark)
    }
    el.onfocus=()=>{if(!drag)select(key)}
    el.onpointerdown=e=>{
      if(drag||e.button!==0)return
      e.preventDefault()
      select(key)
      el.setPointerCapture(e.pointerId)
      const field=surface.getBoundingClientRect()
      // Read sibling geometry once. The other buttons stay put until
      // release, so pointer moves need no layout queries.
      const targets=[]
      for(const [other,node] of Object.entries(nodes)){
        if(other===key)continue
        const r=node.getBoundingClientRect()
        targets.push({key:other,x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.48})
      }
      drag={id:e.pointerId,key,x:e.clientX,y:e.clientY,from:center(el),width:el.getBoundingClientRect().width,
        field,top:toolbar.getBoundingClientRect().bottom-field.top,targets,layout,
        group:layouts[profile],scope:scope.value,original:layouts[profile][scope.value]}
      layout={...layout}
    }
    function move(e){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!drag.moved){
        if(Math.hypot(dx,dy)<4)return
        drag.moved=true
        arm(null)
      }
      const {field,from,width,top,targets}=drag
      const p={x:from.x+dx/field.width,y:from.y+dy/field.height}
      const x=field.left+p.x*field.width,y=field.top+p.y*field.height
      const target=targets.find(t=>Math.hypot(x-t.x,y-t.y)<t.radius)
      if(target!==drag.target||!drag.preview){
        drag.preview=true
        drag.target=target
        info.classList.remove('warning')
        info.textContent=target?'Release to swap with '+labels[target.key]:'Moving '+labels[key]
      }
      place(key,constrain(p,width,field,top))
      applyTouchLayout({[key]:el},layout)
    }
    el.onpointermove=e=>{if(e.pointerId===drag?.id)move(e)}
    el.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return
      move(e)
      const {moved,target,from,layout:original}=drag
      drag=null
      if(!moved){tap(key);return}
      if(target){
        if(skillButton(key)&&skillButton(target.key))return swap(key,target.key,original)
        place(key,center(nodes[target.key]))
        place(target.key,from)
        applyTouchLayout(nodes,layout)
      }
      describe()
    }
    el.onlostpointercapture=el.onpointercancel=cancelDrag
    el.onclick=e=>{if(e.detail===0&&!drag)tap(key)}
    el.onkeydown=e=>{
      if(drag||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault()
        if(!e.repeat)tap(key)
        return
      }
      const dir={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key]
      if(!dir)return
      e.preventDefault()
      arm(null)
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
    arm(null)
    layout=layoutFor(layouts,profile,scope.value)
    applyTouchLayout(nodes,layout)
    describe()
  }
  // A second tap after returning to the game starts a new gesture.
  function interrupt(){
    if(drag)cancelDrag()
    else if(armed){arm(null);describe()}
  }
  function render(){
    burst.stop()
    cancelDrag()
    armed=null
    prompt?.close()
    profile=orientation()
    share.hidden=scope.value==='all'
    share.disabled=scope.value==='153'
    share.title=share.disabled?'Four-skill heroes have separate layouts':'Copy this layout to all three-skill heroes'
    layout=layoutFor(layouts,profile,scope.value)
    const hero=roster.find(h=>String(h.id)===scope.value)||roster.find(h=>h.id!==153)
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
  const observer=new ResizeObserver(([entry])=>{
    fitTouchWidth(surface,entry.contentRect.width)
    describe()
  })
  observer.observe(surface)
  size.oninput=opacity.oninput=resize
  scope.onchange=render
  choice.onchange=()=>{cancelDrag();arm(null);select(choice.value)}
  function confirmLayout(copy){
    if(prompt||copy&&(share.hidden||share.disabled))return
    cancelDrag()
    arm(null)
    const hero=scope.selectedOptions[0].textContent
    const all=scope.value==='all'
    const action=copy?'Copy to all':'Reset'
    const mode=profile==='portrait'?'portrait':'landscape'
    const question=copy?`Copy ${hero}’s ${mode} layout?`:`Reset the ${mode} layout for ${hero}?`
    const detail=copy?'This replaces custom layouts for all three-skill heroes. Gao Changgong keeps his own layout.':
      all?'This restores the default positions. Individual hero layouts stay unchanged.':'This hero will use the All heroes layout.'
    const box=prompt=document.createElement('dialog')
    box.className='layoutConfirm'
    box.setAttribute('aria-label',question)
    box.innerHTML=`<h2>${question}</h2><p>${detail}</p>
      <button autofocus>Cancel</button><button class="gold">${action}</button>`
    box.onclose=()=>{box.remove();prompt=null}
    box.querySelector('button').onclick=()=>box.close()
    box.querySelector('.gold').onclick=()=>{
      if(copy)copyLayout(layouts,profile,scope.value)
      else delete layouts[profile][scope.value]
      box.close()
      render()
      describe(copy?'Copied to all three-skill heroes.':all?'Default positions restored.':'Using the All heroes layout.')
    }
    document.body.append(box)
    box.showModal()
  }
  dialog.querySelector('.restoreLayout').onclick=()=>confirmLayout(false)
  share.onclick=()=>confirmLayout(true)
  dialog.querySelector('.exitLayout').onclick=()=>dialog.close()
  dialog.querySelector('.gold').onclick=()=>{cancelDrag();accept(layouts);dialog.close()}
  document.body.append(dialog)
  dialog.onclose=()=>{burst.stop();prompt?.close();observer.disconnect();events.abort();dialog.remove()}
  onPanelClose(parent,parent.firstElementChild,()=>dialog.close(),signal)
  window.addEventListener('blur',interrupt,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()},{signal})
  window.addEventListener('resize',()=>{if(profile!==orientation())render();else interrupt()},{signal})
  render()
  dialog.showModal()
}
