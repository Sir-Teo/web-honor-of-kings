import {skillIcon} from './heroes.js'
import {commonSkills} from './common.js'
import {attackButton,buttonWidth} from './attack-buttons.js'
import {skillLearn,utilityControl} from './assets/skill-controls.js'
import {skillAnchors} from './assets/skill-anchors.js'
import {movementWheel} from './assets/joystick.js'
export {stickMarkup} from './joystick.js'

// Retain the responsive margins around Attack. Place the three skill
// centers relative to it in units of the APK's 95 point skill socket.
const {diameter,attack,skills}=skillAnchors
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

// While another finger steers, only the first contact gets a native click.
// Touch capture can deliver a release even after sliding off the control.
export function secondaryTap(e){
  if(e.type!=='pointerup'||e.pointerType!=='touch'||e.isPrimary)return
  const button=e.currentTarget
  if(button.contains(document.elementFromPoint(e.clientX,e.clientY)))button.click()
}

// These controls normally rely on native clicks, which touch browsers
// omit while the first finger is still down. Keep the original element
// through release, even if a live price update replaces a shop row.
const tapControls=[
  '#shop','#portal','#portalMap button','#portalMap canvas',
  '#signalMap header button','#signalMap canvas','#vote button',
  '#training','#comboHud','#deathRecap','#spectate','#watchNext',
  'dialog[open] .equipment button','dialog.shopPresets[open] button','dialog[open] #resume'
].join(',')
export function bindBattleTaps(signal){
  const presses=new Map(),options={capture:true,signal}
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||e.isPrimary||e.button)return
    const el=e.target.closest('button,canvas')
    if(el?.matches(tapControls)&&!el.disabled)
      presses.set(e.pointerId,{el,x:e.clientX,y:e.clientY})
  },options)
  function track(e){
    const press=presses.get(e.pointerId)
    if(!press)return
    const {el,x,y}=press
    if(Math.hypot(e.clientX-x,e.clientY-y)>10){
      presses.delete(e.pointerId)
      return
    }
    if(e.type!=='pointerup')return
    presses.delete(e.pointerId)
    if(!el.isConnected||el.disabled||!el.matches(tapControls)||
       !el.contains(document.elementFromPoint(e.clientX,e.clientY)))return
    // Canvas taps need the actual release coordinates for map selection.
    if(el.tagName==='CANVAS')el.onclick(e)
    else el.click()
  }
  document.addEventListener('pointermove',track,options)
  document.addEventListener('pointerup',track,options)
  for(const type of ['pointercancel','lostpointercapture'])
    document.addEventListener(type,e=>presses.delete(e.pointerId),options)
  window.addEventListener('blur',()=>presses.clear(),{signal})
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
  shadow:['calc(.97 * var(--safe-width) - 2.525 * var(--b))',
          'calc(.95 * var(--safe-height) - 3.452 * var(--b))']
}
for(const [i,{center:[x,y]}] of skills.entries()){
  sockets['skill'+i]=[
    `calc(.97 * var(--safe-width) - ${.75+(attack[0]-x)/diameter} * var(--b))`,
    `calc(.95 * var(--safe-height) - ${.75+(y-attack[1])/diameter} * var(--b))`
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
        el.style.setProperty('--learn-offset',learn?learn[0]/diameter:item.x<.19?.61:-.61)
        el.style.setProperty('--learn-rise',learn?learn[1]/diameter:.44)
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
