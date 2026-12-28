import {tapSample} from './pointer-samples.js'
import {skillIcon} from './heroes.js'
import {commonSkills} from './common.js'
import {attackButton,buttonWidth} from './attack-buttons.js'
import {skillLearn,utilityControl} from './assets/skill-controls.js'
import {skillAnchors} from './assets/skill-anchors.js'
import {movementWheel} from './assets/joystick.js'
export {stickMarkup} from './joystick.js'

export function holdControl(el,{left,top,width,height}){
  Object.assign(el.style,{position:'fixed',left:left+'px',top:top+'px',right:'auto',bottom:'auto',
    width:width+'px',height:height+'px',translate:'none'})
}
export function releaseControl(el){
  if(!el.style.position)return
  for(const key of ['position','left','top','right','bottom','width','height','translate'])
    el.style.removeProperty(key)
  el.dispatchEvent(new Event('hudrelease',{bubbles:true}))
}

// Scouting and dragging a quick signal can use the same map at once.
// Keep its coordinate system until the last of those fingers lifts.
export function minimapLayout(mini){
  const hud=mini.parentElement,owners=new Set()
  let box
  function hold(id){
    owners.add(id)
    box??=mini.getBoundingClientRect()
  }
  function pin(){
    if(!box)return
    const {left,top}=hud.getBoundingClientRect()
    if(!mini.style.position)holdControl(mini,box)
    // Keep the signal button and shop alongside the pinned map.
    hud.style.setProperty('--map-right',box.right-left+'px')
    hud.style.setProperty('--map-bottom',box.bottom-top+'px')
  }
  function release(id){
    if(!owners.delete(id)||owners.size)return
    box=null
    releaseControl(mini)
    hud.style.removeProperty('--map-right')
    hud.style.removeProperty('--map-bottom')
  }
  return {hold,pin,release,get box(){return box}}
}

// Retain the responsive margins around Attack. Place the three skill
// centers relative to it in units of the APK's 95 point skill socket.
const {diameter,attack,skills}=skillAnchors
// Use the actual space between the cutouts for both the editor and
// the match. The utility row ends at the left edge of the first skill.
const firstReach=1.25+(attack[0]-skills[0].center[0])/diameter
export function fitTouchWidth(hud,width){
  hud.style.setProperty('--first-reach',firstReach)
  hud.classList.toggle('narrowHud',width<580)
  hud.classList.toggle('portraitRow',width<540)
  hud.classList.toggle('compactScore',width<466)
  hud.classList.toggle('stackEffects',width<390)
}

const {size,face,offset,radii}=skillLearn
export const learnRadius=size/(2*diameter)
const learnStyle=[
  '--learn-ratio:'+learnRadius,
  '--learn-face:'+100*face/size+'%',
  '--learn-x-pos:'+(50+100*offset[0]/(size-face))+'%',
  '--learn-y-pos:'+(50-100*offset[1]/(size-face))+'%',
  '--pulse-x:'+100*offset[0]/size+'%',
  '--pulse-y:'+-100*offset[1]/size+'%',
  '--count-size:'+200*radii[1]/size+'%',
  '--count-inner:'+100*radii[0]/radii[1]+'%'
].join(';')
const anchors=skills.map(({center,learn})=>
  `--skill-x:${(attack[0]-center[0])/diameter};--skill-y:${(center[1]-attack[1])/diameter};`+
  `--learn-x:${-learn[0]/diameter};--learn-y:${learn[1]/diameter}`)

// These controls normally rely on native clicks, which touch browsers
// omit while the first finger is still down. Keep the original element
// through release, even if a live price update replaces a shop row.
const tapControls=[
  '#shop','#summon button','#portal','#portalMap button',
  '#signalMap header button','#vote button',
  '#training','#comboHud','#deathRecap','#spectate','#watchNext',
  'dialog[open] .equipment button','dialog.shopPresets[open] button',
  'dialog.gearReplace[open] button','dialog[open] #resume'
].join(',')
export function bindBattleTaps(signal,root,dialog){
  const presses=new Map(),options={capture:true,signal}
  // App switches need not send pointercancel. Reset captured controls
  // immediately, even when the browser never delivers the final lift.
  const contacts=new Map(),interrupted=new Map()
  let pendingClick=null,nativePress=null
  // The toolbar can move a button by more than its diameter between
  // touch-down and lift. Only write fixed coordinates if the layout changes.
  // Quick Buy shares one panel, even when both offers are held.
  const anchors=new Map()
  function holdTap(e){
    if(e.pointerType==='mouse'||root.classList.contains('desktop'))return
    const button=e.currentTarget
    const el=button.parentElement?.id==='purchaseArea'?button.parentElement:button
    let anchor=anchors.get(el)
    if(!anchor){
      anchor={box:el.getBoundingClientRect(),owners:new Set()}
      anchors.set(el,anchor)
    }
    anchor.owners.add(e.pointerId)
  }
  function pinTaps(){
    for(const [el,{box}] of anchors)if(!el.style.position){
      holdControl(el,box)
      // Another upgrade can reflow directly over the original plus.
      el.style.zIndex='2'
    }
  }
  function tracksTap(id){
    if(presses.has(id))return true
    for(const {owners} of anchors.values())if(owners.has(id))return true
    return false
  }
  function unpin(el){
    if(el.style.position){
      releaseControl(el)
      el.style.removeProperty('z-index')
    }
    anchors.delete(el)
  }
  function releaseTap(e){
    for(const [el,{owners}] of anchors){
      if(owners.delete(e.pointerId)&&!owners.size)unpin(el)
    }
  }
  // Shadow and Teleport decide between inspection and activation at
  // the button. Even a primary tap can lose its click when a second
  // thumb starts steering. Commit held controls on the physical lift.
  function finishTap(el,e,consumed,point){
    const forward=anchors.get(el)?.owners.has(e.pointerId)||!el.contains(e.target)||
      !e.isPrimary&&e.pointerType==='touch'
    if(forward&&e.isPrimary&&e.type==='pointerup')pendingClick=e.pointerId
    const activate=!consumed&&forward&&
      el.contains(document.elementFromPoint(point.x,point.y))
    releaseTap(e)
    if(activate)el.click()
  }
  function interruptTouches(){
    for(const press of presses.values())press.endInspect?.()
    presses.clear()
    for(const el of anchors.keys())unpin(el)
    for(const [id,down] of contacts){
      down.target.dispatchEvent(new PointerEvent('pointercancel',{
        bubbles:true,pointerId:id,pointerType:down.pointerType,isPrimary:down.isPrimary
      }))
      interrupted.set(id,down.pointerType)
    }
    contacts.clear()
  }
  window.addEventListener('pointercancel',e=>{
    if(nativePress?.id===e.pointerId)nativePress=null
    contacts.delete(e.pointerId)
    interrupted.delete(e.pointerId)
  },options)
  window.addEventListener('pointerup',e=>{
    contacts.delete(e.pointerId)
    if(!interrupted.delete(e.pointerId))return
    if(e.isPrimary)pendingClick=e.pointerId
    e.stopImmediatePropagation()
    e.preventDefault()
  },options)
  // Some browsers follow a primary lift with a compatibility MouseEvent
  // without a pointer ID. Keyboard and scripted activations have detail 0.
  window.addEventListener('click',e=>{
    if(pendingClick===null||!e.detail||e.pointerId>0&&e.pointerId!==pendingClick)return
    pendingClick=null
    e.stopImmediatePropagation()
    e.preventDefault()
  },options)
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary)pendingClick=nativePress=null
    if(e.pointerType==='mouse')return
    // A fresh primary starts a sequence after any missing releases.
    if(e.isPrimary)for(const [id,type] of interrupted){
      if(type===e.pointerType)interrupted.delete(id)
    }
    interrupted.delete(e.pointerId)
    if(root.contains(e.target)||dialog.contains(e.target))contacts.set(e.pointerId,e)
    if(e.pointerType!=='touch'||e.isPrimary||e.button)return
    const el=e.target.closest('button')
    if(el?.matches(tapControls)&&!el.disabled)
      presses.set(e.pointerId,{el,x:e.clientX,y:e.clientY})
  },options)
  // Run time-sensitive commands on the physical lift. A compatibility
  // click may arrive after the simulation has crossed a deadline, and
  // secondary touches during movement have no native click at all.
  function bindCommand(el,command,read,inspect){
    let release
    // Keep the normal click for button feedback, but give the simulation
    // the original lift and the offer or rank seen at first contact.
    function activate(event,value){
      release={event,value}
      try{el.click()}finally{release=null}
    }
    el.onclick=e=>{
      if(release)return command(release.event,release.value)
      if(!e.detail)return command(e,read?.())
      // A compatibility click can land on a different button after a
      // layout change. Only the control pressed can consume a native tap.
      const press=nativePress
      nativePress=null
      if(press?.el===el)command(e,press.value)
    }
    el.addEventListener('pointerdown',e=>{
      if(e.button)return
      const value=read?.(e)
      // Keep the first tap on a desktop dock in place for the layout handoff.
      if(e.pointerType==='mouse'||root.classList.contains('desktop'))nativePress={el,id:e.pointerId,value}
      else{
        if(el.matches('.utility,.upgrade,#purchaseArea button,#openingWalk'))holdTap(e)
        presses.set(e.pointerId,{el,x:e.clientX,y:e.clientY,activate,value,endInspect:inspect?.(e)})
      }
    },{signal})
  }
  function track(e){
    const press=presses.get(e.pointerId)
    if(!press)return
    const {el,activate,value}=press
    const point=!press.dragged&&tapSample(e,press)
    // An inspection shares the tap's bounds, pointer lifetime and clock.
    // End it on the first drag, even if the thumb later returns.
    if(press.endInspect&&(!point||e.type==='pointerup')){
      if(press.endInspect(e))press.dragged=true
      press.endInspect=null
    }
    if(!point)press.dragged=true
    if(e.type!=='pointerup')return
    presses.delete(e.pointerId)
    if(activate&&e.isPrimary)pendingClick=e.pointerId
    const valid=!press.dragged&&point&&el.isConnected&&!el.disabled&&!el.hidden&&
      el.contains(document.elementFromPoint(point.x,point.y))
    releaseTap(e)
    if(!valid)return
    if(activate)return activate(e,value)
    if(!el.matches(tapControls))return
    el.click()
  }
  document.addEventListener('pointermove',track,options)
  document.addEventListener('pointerup',track,options)
  for(const type of ['pointercancel','lostpointercapture'])
    document.addEventListener(type,e=>{
      presses.get(e.pointerId)?.endInspect?.(e)
      presses.delete(e.pointerId)
      releaseTap(e)
    },options)
  function holding(el,id){
    if(id!=null){
      const press=presses.get(id)
      return press?.el===el&&!press.dragged
    }
    for(const press of presses.values())if(press.el===el&&!press.dragged)return true
    return false
  }
  return {contacts,interruptTouches,bindCommand,pinTaps,holdTap,finishTap,tracksTap,holding}
}

// The utility slots share the same masks and clips as ranked skills.
const utilityStyle=[
  '--frame-inset:'+50*(1-utilityControl.frame/utilityControl.face)+'%',
  '--sweep-inset:'+50*(1-utilityControl.sweep/utilityControl.frame)+'%'
].join(';')
export const utilityFace=(label='')=>`<span>${label}</span><i aria-hidden="true" style="${utilityStyle}"></i>`

export function combatMarkup(pick,common,advanced){
  const spell=commonSkills[common]
  const face=(i,key='')=>`<span></span>${skillIcon(pick,i)}<small>${key}</small><i aria-hidden="true"></i>`
  return `<div id="combat" style="${learnStyle}" class="${advanced?'advanced':''}">
      ${attackButton('minion','lastHit','Last hit')}
      ${attackButton('tower','attackTower','Attack structures')}
      ${attackButton('basic','attack','Attack')}
    ${pick.id===153?`<button id="shadow" class="rankedSkill" aria-label="Shadow" aria-keyshortcuts="T">${face(3,'T')}</button>`:''}
    ${pick.skills.map(([name],i)=>`<div class="slot" style="${anchors[i]}"><button class="spell s${i} rankedSkill" aria-label="${name}">${face(i)}</button>
      <button hidden class="upgrade s${i}" aria-label="Upgrade ${name}"><span class="learnPulse" aria-hidden="true"></span><span class="learnCountdown" aria-hidden="true"></span></button></div>`).join('')}</div>
    <button id="common" class="utility" style="--icon:url(assets/skills/common-${common}.png)" aria-label="${spell.name}">${utilityFace(spell.name)}</button>
    <button id="recovery" class="utility" aria-label="Recovery">${utilityFace()}</button>
    <button id="recall" class="utility" aria-label="Recall">${utilityFace()}</button>`
}

// Scale the wheel relative to Axis and other buttons relative to a skill socket.
const controls={
  stick:1,attack:buttonWidth('basic'),lastHit:buttonWidth('minion'),attackTower:buttonWidth('tower'),
  skill0:1,skill1:1,skill2:1,shadow:1,common:1,recovery:1,recall:1
}
// A swap exchanges the sockets, not the functions bound to the buttons.
// Keep these positions relative to the same safe area and --b as the HUD
// so a shorter or wider phone doesn't stretch the cluster.
const sockets={
  common:['var(--common-x)','var(--utility-y)'],
  recall:['var(--recall-x)','var(--utility-y)'],
  recovery:['var(--recovery-x)','var(--utility-y)'],
  // #shadow is 45% from the right and 72% up in a 4.5 × 4.1 combat area.
  shadow:['calc(var(--combat-end) - var(--shadow-right,2.025 * var(--b)) - .5 * var(--b))',
          'calc(var(--safe-height) - var(--combat-bottom,.05 * var(--safe-height)) - var(--shadow-rise,2.952 * var(--b)) - .5 * var(--b))']
}
for(const [i,{center:[x,y]}] of skills.entries()){
  sockets['skill'+i]=[
    `calc(var(--combat-end) - ${.75+(attack[0]-x)/diameter} * var(--b))`,
    `calc(var(--safe-height) - var(--combat-bottom,.05 * var(--safe-height)) - ${.75+(y-attack[1])/diameter} * var(--b))`
  ]
}
export const skillButton=key=>Object.hasOwn(sockets,key)
const touchKeys=Object.keys(controls)
export const orientation=()=>matchMedia('(orientation: portrait)').matches?'portrait':'landscape'
export function controlNodes(root){
  const nodes={}
  for(const key of touchKeys){
    const node=root.querySelector(key.startsWith('skill')?'.spell.s'+key[5]:'#'+key)
    if(node)nodes[key]=node
  }
  return nodes
}

export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function placement(data,key){
  if(!data)return null
  const size=Number.isFinite(data.size)?clamp(data.size,75,150):100
  const opacity=Number.isFinite(data.opacity)?clamp(data.opacity,40,100):100
  if(typeof data.slot==='string'&&(skillButton(data.slot)||data.slot===key&&size===100)){
    return {slot:data.slot,size,opacity}
  }
  if(!Number.isFinite(data.x)||!Number.isFinite(data.y))return null
  return {x:clamp(data.x,0,1),y:clamp(data.y,.2,1),size,opacity}
}

export function layoutFor(layouts,profile,id){
  const group=layouts?.[profile]
  const layout=group?.[id]??group?.all
  const result={}
  for(const key of touchKeys){
    const item=placement(layout?.[key],key)
    if(item?.slot&&item.slot!==key&&(!skillButton(key)||item.slot==='shadow'&&Number(id)!==153))continue
    if(item&&(item.slot!==key||item.size!==100||item.opacity!==100))result[key]=item
  }
  // A partial save can leave two buttons sharing a socket. Restore the
  // displaced button to its own slot, following any chain of broken swaps.
  // Free positions and complete permutations remain valid.
  let repaired
  do{
    repaired=false
    const taken=new Set()
    for(const [key,item] of Object.entries(result)){
      if(!item.slot||item.slot===key)continue
      const owner=result[item.slot]
      if(owner&&owner.slot!==item.slot&&!taken.has(item.slot)){
        taken.add(item.slot)
        continue
      }
      if(item.size===100&&item.opacity===100)delete result[key]
      else item.slot=key
      repaired=true
    }
  }while(repaired)
  return result
}

// Swapping twice restores implicit defaults. Size and opacity always
// belong to the button, including when it moves to a free position.
export function swapSkills(layout,a,b){
  if(a===b||!skillButton(a)||!skillButton(b))return layout
  const next={...layout}
  for(const [key,other] of [[a,b],[b,a]]){
    const {size=100,opacity=100}=layout[key]||{}
    const {slot,x,y}=layout[other]||{slot:other}
    if(slot===key&&size===100&&opacity===100)delete next[key]
    else next[key]=slot?{slot,size,opacity}:{x,y,size,opacity}
  }
  return next
}

// The portrait arc has room for the stock ability and upgrade circles.
// A permutation inside either row leaves these clearances unchanged.
export function keepsPortraitArc(layout){
  return Object.entries(layout).every(([key,item])=>item.slot&&item.size===100&&
    key.startsWith('skill')===item.slot.startsWith('skill'))
}

// Dimming a stock button must keep its original size and hit region,
// including the floating joystick's larger default activation zone.
const inPlace=(key,item)=>item?.slot===key&&item.size===100

export function applyTouchLayout(nodes,layout){
  for(const [key,button] of Object.entries(nodes)){
    const item=layout[key],positioned=!!item&&!inPlace(key,item)
    const upgrade=key.startsWith('skill')?button.nextElementSibling:null
    if(upgrade){
      if(item?.slot&&!item.slot.startsWith('skill'))upgrade.dataset.extraSlot=item.slot
      else delete upgrade.dataset.extraSlot
    }
    for(const el of [button,upgrade]){
      if(!el)continue
      el.classList.toggle('positioned',positioned)
      el.classList.toggle('customOpacity',!!item&&item.opacity<100)
      if(item)el.style.setProperty('--touch-opacity',item.opacity/100)
      if(!positioned){
        if(el===upgrade)el.classList.remove('socketUpgrade')
        continue
      }
      if(el===upgrade){
        const learn=item.slot?.startsWith('skill')&&skills[item.slot[5]].learn
        el.classList.toggle('socketUpgrade',!!learn)
        const plus=item.slot==='skill1'?'second':item.slot==='skill2'?'third':null
        const x=learn?learn[0]/diameter:item.x<.19?.61:-.61,y=learn?learn[1]/diameter:.44
        el.style.setProperty('--learn-offset',plus?`calc(-1 * var(--${plus}-plus-x,${-x}))`:x)
        el.style.setProperty('--learn-rise',plus?`var(--${plus}-plus-y,${y})`:y)
      }
      const socket=sockets[item.slot]
      el.style.setProperty('--touch-x',socket?socket[0]:`calc(var(--safe-width) * ${item.x})`)
      el.style.setProperty('--touch-y',socket?socket[1]:`calc(var(--safe-height) * ${item.y})`)
      el.style.setProperty('--touch-size',item.size/100*controls[key])
    }
  }
}

// Round hit targets can share bounding-box corners. Warn only if at least
// one edited circle overlaps another circle by more than a tenth of its width.
export function conflictingButtons(rects,layout){
  const edited=key=>layout[key]&&!inPlace(key,layout[key])
  const pairs=Object.entries(rects)
  for(const [i,[a,r]] of pairs.entries()){
    for(const [b,s] of pairs.slice(i+1)){
      if(!edited(a)&&!edited(b))continue
      const distance=Math.hypot(r.x+r.width/2-s.x-s.width/2,r.y+r.height/2-s.y-s.height/2)
      if(distance<(r.width+s.width)/2-.1*Math.min(r.width,s.width))return [a,b]
    }
  }
  return []
}

// Moving the stick also moves the area where a floating gesture can start.
// At the edges, keep the full area on screen instead of clipping it in half.
export function followZone(box,stick){
  const {extent,reference,delta}=movementWheel
  const scale=box.width/reference[0]
  const width=box.width*extent[0]+delta[0]*scale
  const height=box.height*extent[1]+delta[1]*scale
  const x=stick?stick.left+stick.width/2:box.left
  const y=stick?stick.top+stick.height/2:box.top+box.height
  const left=clamp(x-width/2,box.left,box.left+box.width-width)
  const top=clamp(y-height/2,box.top,box.top+box.height-height)
  return {left,top,right:left+width,bottom:top+height}
}
