import {skillIcon} from './heroes.js'
import {commonSkills} from './common.js'
import {skillAnchors} from './assets/skill-anchors.js'

// Retain the responsive margins around Attack. Place the three skill
// centers relative to it in units of the APK's 95 point skill socket.
const {diameter,attack,skills}=skillAnchors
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

// Editor and battle share the actual DOM, art and CSS hit areas.
export const stickMarkup=`<div id="stick"><img src="assets/stick.png" alt=""><div aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>`

export function combatMarkup(pick,common,advanced){
  const spell=commonSkills[common]
  const face=(i,key='')=>`<span></span>${skillIcon(pick,i)}<small>${key}</small><i aria-hidden="true"></i>`
  return `<div id="combat" class="${advanced?'advanced':''}">
      <button class="aux" id="lastHit" data-attack="minion" aria-label="Last hit"></button>
      <button class="aux" id="attackTower" data-attack="tower" aria-label="Attack structures"></button>
      <button id="attack" aria-label="Attack"></button>
    ${pick.id===153?`<button id="shadow" class="rankedSkill" aria-label="Shadow" aria-keyshortcuts="T">${face(3,'T')}</button>`:''}
    ${pick.skills.map(([name],i)=>`<div class="slot" style="${anchors[i]}"><button class="spell s${i} rankedSkill" aria-label="${name}">${face(i)}</button>
      <button hidden class="upgrade s${i}" aria-label="Upgrade ${name}"></button></div>`).join('')}</div>
    <button id="common" style="--icon:url(assets/skills/common-${common}.png)" aria-label="${spell.name}">${spell.name}</button><button id="recovery" aria-label="Recovery"></button><button id="recall" aria-label="Recall"></button>`
}

// Widths in units of the default skill diameter, matching the native layout.
const controls={
  stick:2.25,attack:1.5,lastHit:.82,attackTower:.82,
  skill0:1,skill1:1,skill2:1,shadow:1,common:1,recovery:1,recall:1
}
export const touchKeys=Object.keys(controls)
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
export function placement(data){
  if(!Number.isFinite(data?.x)||!Number.isFinite(data.y))return null
  const size=Number.isFinite(data.size)?clamp(data.size,75,150):100
  const opacity=Number.isFinite(data.opacity)?clamp(data.opacity,40,100):100
  return {x:clamp(data.x,0,1),y:clamp(data.y,.2,1),size,opacity}
}

export function layoutFor(layouts,profile,id){
  const group=layouts?.[profile]
  const layout=group?.[id]??group?.all
  const result={}
  for(const key of touchKeys){
    const item=placement(layout?.[key])
    if(item)result[key]=item
  }
  return result
}

export function applyTouchLayout(nodes,layout){
  for(const [key,button] of Object.entries(nodes)){
    const item=layout[key]
    const upgrade=key.startsWith('skill')?button.nextElementSibling:null
    for(const el of [button,upgrade]){
      if(!el)continue
      el.classList.toggle('positioned',!!item)
      if(!item)continue
      if(el===upgrade)el.style.setProperty('--learn-offset',item.x<.19?.61:-.61)
      el.style.setProperty('--touch-x',item.x)
      el.style.setProperty('--touch-y',item.y)
      el.style.setProperty('--touch-size',item.size/100*controls[key])
      el.style.setProperty('--touch-opacity',item.opacity/100)
    }
  }
}

// Round hit targets can share bounding-box corners. Warn only if at least
// one edited circle overlaps another circle by more than a tenth of its width.
export function conflictingButtons(rects,layout){
  const pairs=Object.entries(rects)
  for(const [i,[a,r]] of pairs.entries()){
    for(const [b,s] of pairs.slice(i+1)){
      if(!layout[a]&&!layout[b])continue
      const distance=Math.hypot(r.x+r.width/2-s.x-s.width/2,r.y+r.height/2-s.y-s.height/2)
      if(distance<(r.width+s.width)/2-.1*Math.min(r.width,s.width))return [a,b]
    }
  }
  return []
}

// Moving the stick also moves the area where Follow can start on open ground.
// At the edges, keep the full area on screen instead of clipping it in half.
export function followZone(box,stick){
  const width=box.width*.4,height=box.height*.45
  const x=stick?stick.left+stick.width/2:box.left
  const y=stick?stick.top+stick.height/2:box.top+box.height
  const left=clamp(x-width/2,box.left,box.left+box.width-width)
  const top=clamp(y-height/2,box.top,box.top+box.height-height)
  return {left,top,right:left+width,bottom:top+height}
}
