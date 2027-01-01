import {beginPortal,channelDuration,teleportDuration,destination,teleportTarget} from './portal.js'
import {impactCountdown} from './match-clock.js'
import {portalForecast,drawArrival,arrivalRisk} from './portal-preview.js'
import {laneNames} from './shadow.js'
import {labelText} from './hud-text.js'

export const portalMarkup=`<section id="portalMap" role="group" aria-label="Teleport destination" hidden>
  <canvas width="480" height="480" aria-label="Allied destinations" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Enter Escape"></canvas>
  <div class="travelPanel">
    <div class="travelHead"><img src="assets/map-portal.png" alt=""><div><strong></strong><small></small></div></div>
    <div class="travelTarget">
      <div><span class="travelLane"></span><small class="travelState"></small><small class="travelIndex"></small></div>
      <strong aria-live="polite"></strong>
      <div class="travelBar" aria-hidden="true"><i></i><em></em></div>
      <small class="travelHp" id="travelHealth"></small>
      <span class="travelRisk" id="travelRisk"></span>
    </div>
    <b></b>
    <small class="travelKeys" aria-live="polite"></small>
    <small class="travelTouch" aria-live="polite"></small>
    <div class="travelNav">
      <button class="travelCancel">Cancel</button>
      <button aria-label="Previous destination" data-dir="-1">‹</button>
      <button aria-label="Next destination" data-dir="1">›</button>
      <button class="travelGo" aria-keyshortcuts="Enter" aria-describedby="travelHealth travelRisk">Go</button>
    </div>
  </div>
</section>`

const row=v=>v.kind==='base'?3:v.lane
const eligible=(spell,u,v)=>spell?teleportTarget(u,v):destination(u,v)
const lane=v=>v.kind==='base'?'Home':laneNames[v.lane]+' Lane'
function name(v){
  if(v.kind==='base')return 'Crystal'
  if(v.kind==='tower')return ['','High ground','Inner','Outer'][v.tier]+(v.hp?' tower':' ruins')
  if(v.vanguard)return v.tempest?'Tempest Vanguard':'Vanguard'
  if(v.super)return 'Super minion'
  if(v.siege)return 'Siege minion'
  return v.range>4?'Ranged minion':'Melee minion'
}

// Stable spawn order within a wave keeps a moving minion selected as
// it crosses another one. Towers are already ordered from home outward.
export function portalRows(g,spell){
  const rows=[[],[],[],[]]
  for(const v of g.units)if(eligible(spell,g.player,v))rows[row(v)].push(v)
  return rows
}

function front(units){
  return units.findLast(v=>v.kind==='tower'&&v.hp)||units.find(v=>v.hp)||units.at(-1)
}

export function firstDestination(g,spell){
  let urgent
  for(const d of g.defenses){
    if(!eligible(spell,g.player,d)||!d.hp||!(d.underAttackUntil>g.time))continue
    if(!urgent||(d.tier??0)<(urgent.tier??0)||d.tier===urgent.tier&&d.hp/d.max<urgent.hp/urgent.max)urgent=d
  }
  if(urgent)return urgent
  const rows=portalRows(g,spell)
  return front(rows[g.player.lane])??front(rows.find(list=>list.length)??[])
}

export function cycleDestination(g,spell,selected,key,previous){
  if(!selected)return firstDestination(g,spell)
  const rows=portalRows(g,spell),i=row(selected)
  if(key==='arrowleft'||key==='arrowright'){
    const group=rows.flat(),index=group.indexOf(selected)
    const direction=key==='arrowright'?1:-1
    if(index>=0)return group[(index+direction+group.length)%group.length]
    // A defeated minion can disappear from g.units between paints.
    // A fresh arrow press stays with its wave in the chosen direction.
    const list=rows[i],prior=previous?.indexOf(selected)??-1
    if(prior>=0)for(let n=1;n<previous.length;n++){
      const v=previous[(prior+direction*n+previous.length)%previous.length]
      if(v.kind===selected.kind&&list.includes(v))return v
    }
    if(list.length)return list.find(v=>v.kind===selected.kind)??front(list)
    if(group.length)for(let n=1;n<rows.length;n++){
      const next=rows[(i+direction*n+rows.length)%rows.length]
      if(next.length)return front(next)
    }
    return
  }
  for(let n=1;n<=rows.length;n++){
    const list=rows[(i+(key==='arrowup'?-n:n)+rows.length)%rows.length]
    if(list.length)return front(list)
  }
}

export function mapDestination(g,spell,x,y){
  if(x<0||y<0||x>100||y>100)return
  let target,best=6
  for(const v of g.units)if(eligible(spell,g.player,v)){
    const distance=Math.hypot(v.x-x,v.y-y)
    if(distance<best){target=v;best=distance}
  }
  return target
}

export function destinationInfo(g,v,plan=portalForecast(g,v,true)){
  const risk=arrivalRisk(plan)
  const state=!v.hp?'Destroyed':v.teleportGuards?'Protected':v.underAttackUntil>g.time?'Under attack':v.moving?'Moving':''
  return {name:name(v),lane:lane(v),state,risk:risk||'No visible heroes nearby',
    danger:!!(risk||state==='Under attack')}
}

export function portalPicker(g,picker,mini,canStart,onStart,channelHint,bindCommand){
  const $=s=>picker.querySelector(s),map=$('canvas'),pen=map.getContext('2d')
  const heading=$('.travelHead strong'),detail=$('.travelHead small'),icon=$('img')
  const title=$('.travelTarget strong'),line=$('.travelLane'),index=$('.travelIndex')
  const hp=$('.travelHp'),bar=$('.travelBar i'),damage=$('.travelBar em'),state=$('.travelState'),risk=$('.travelRisk')
  const card=$('.travelTarget'),confirm=$('.travelGo')
  const keyGuide=$('.travelKeys'),touchGuide=$('.travelTouch')
  const hint=$('b'),flower=new Image()
  flower.src='assets/map-exit-lit.png'
  let spell,selected,choice,drag,forecast
  function preview(){
    const warnings=g.settings.shotWarnings
    if(forecast?.time!==g.time||forecast.v!==selected||forecast.spell!==spell||forecast.warnings!==warnings)
      forecast={time:g.time,v:selected,spell,warnings,plan:portalForecast(g,selected,spell)}
    return forecast.plan
  }
  function choose(v){
    // A moving minion keeps its selection. Cycling away and back, a new
    // map gesture or reopening the picker requires a fresh confirmation.
    if(choice&&selected===v&&choice.life===v?.life)return
    selected=v
    choice={life:v?.life,playerLife:g.player.life}
  }
  function open(isSpell){
    forecast=null
    choice=null
    spell=isSpell
    drag=null
    const src=spell?'assets/skills/common-teleport.png':'assets/map-portal.png'
    if(icon.getAttribute('src')!==src)icon.src=src
    labelText(heading,spell?'Teleport':'Lane portal')
    labelText(detail,spell?teleportDuration+'s channel · Protects target':channelDuration+'s channel · Shared portal')
    choose(firstDestination(g,spell))
  }
  function valid(){
    return selected&&selected.life===choice.life&&g.player.life===choice.playerLife&&
      eligible(spell,g.player,selected)&&g.units.includes(selected)
  }
  function read(){
    return !picker.hidden&&!drag&&valid()?choice:null
  }
  function go(e,start){
    if(!start||!read())return
    if(start!==choice){
      choice.retry=true
      return
    }
    if(!canStart(e)||start!==read())return
    const u=g.player
    if(spell?g.useCommon(u,{destination:selected}):beginPortal(g,u,selected)){
      picker.hidden=true
      onStart()
    }
  }
  function key(k,e){
    if(picker.hidden||!['arrowup','arrowdown','arrowleft','arrowright','enter'].includes(k))return false
    if(!drag){
      if(k==='enter'){if(!e.repeat)go(e,read())}
      else choose(cycleDestination(g,spell,selected,k,choice.row))
    }
    return true
  }
  for(const button of picker.querySelectorAll('[data-dir]'))button.onclick=()=>{
    if(!drag)choose(cycleDestination(g,spell,selected,+button.dataset.dir<0?'arrowleft':'arrowright',choice.row))
  }
  bindCommand(confirm,go,read)
  function at(e){
    const box=map.getBoundingClientRect()
    return mapDestination(g,spell,(e.clientX-box.left)*100/box.width,(e.clientY-box.top)*100/box.height)
  }
  map.onpointerdown=e=>{
    if(e.button!==0||drag||picker.hidden)return
    e.preventDefault()
    map.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    choice=null
    choose(at(e))
  }
  function move(e){
    // Keep a stationary finger attached to the actor, even on tightly
    // packed waves. Require a deliberate move before selecting a neighbor.
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return
    drag.x=e.clientX;drag.y=e.clientY
    choose(at(e))
  }
  map.onpointermove=e=>{
    if(picker.hidden)return
    if(drag?.id===e.pointerId)move(e)
    else if(!drag&&e.pointerType==='mouse'){
      const v=at(e)
      if(v)choose(v)
    }
  }
  map.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    move(e)
    drag=null
    const box=map.getBoundingClientRect()
    if(e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)go(e,read())
  }
  map.onpointercancel=map.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId)drag=null
  }

  function draw(){
    if(picker.hidden)return
    pen.drawImage(mini,0,0,map.width,map.height)
    const rows=portalRows(g,spell)
    for(const list of rows)for(const v of list){
      const tower=v.kind!=='minion'
      pen.beginPath()
      pen.arc(v.x*4.8,v.y*4.8,tower?14:9,0,2*Math.PI)
      pen.strokeStyle=!v.hp?'#ccd4ed':v.underAttackUntil>g.time?'#ff8167':tower?'#ffda77':'#96ffff'
      pen.lineWidth=3
      pen.stroke()
    }
    // A held movement or attack input blocks the channel, but the
    // player can still browse destinations and inspect the forecast.
    const available=valid(),instruction=channelHint()
    confirm.disabled=!available||!!instruction
    const retry=available&&choice.retry
    labelText(keyGuide,confirm.disabled?'↑ ↓ Lane　 ← → Target':
      retry?'Target changed · Confirm with Go or Enter':'↑ ↓ Lane　 ← → Target　 Enter to go')
    labelText(touchGuide,!available?'Choose a target':instruction?'Hold to inspect · Lift to select':
      retry?'Target changed · Tap Go again':'Hold to inspect · Release to go')
    const plan=available?preview():null
    const moving=selected?.kind==='minion'
    const loss=plan?.lostAt&&!plan.closes&&!instruction
    const estimate=plan?.point&&!plan.closes&&!instruction&&(moving||plan.fog)
    const duration=spell?teleportDuration:channelDuration
    const text=plan?.fog?'Landing in fog · '+duration+'s':'Estimated landing in '+duration+'s'
    hint.toggleAttribute('data-blocked',!!instruction)
    hint.toggleAttribute('data-loss',!!loss)
    hint.toggleAttribute('data-estimate',!!estimate)
    hint.toggleAttribute('data-fog',!!estimate&&plan.fog)
    labelText(hint,loss?(plan.lethalBurn?'Lethal burn in ':'Lethal hit in ')+impactCountdown(plan.lostAt,g.time):instruction||(estimate?text:
      spell?'Choose an allied tower, ruin, crystal or minion':'Select an allied tower or minion'))
    if(!available){
      labelText(line,selected?lane(selected):'Destination')
      labelText(title,selected?'Target lost':'No target selected')
      labelText(risk,'Select another target')
      for(const el of [state,index,hp])labelText(el,'')
      bar.style.width=damage.style.width='0%'
      hp.removeAttribute('title')
      hp.removeAttribute('aria-label')
      hp.removeAttribute('data-damage')
      card.removeAttribute('data-danger')
      return
    }
    const v=selected,group=rows.flat(),info=destinationInfo(g,v,plan)
    choice.row=rows[row(v)]
    labelText(line,info.lane)
    labelText(index,(group.indexOf(v)+1)+' / '+group.length)
    labelText(title,info.name)
    // Use the same visible hits as the landing prediction. A stale
    // estimate during a movement lock or portal closure is misleading.
    const current=Math.ceil(v.hp),max=Math.ceil(v.max)
    const showLoss=!instruction&&!plan.closes&&Math.ceil(plan.hp)<current
    const remaining=showLoss?plan.hp:v.hp
    const health=current+' / '+max+' HP'
    const description=showLoss?health+' now, '+Math.ceil(remaining)+' HP expected at arrival':health
    labelText(hp,showLoss?current+' → '+Math.ceil(remaining)+' HP':health)
    hp.toggleAttribute('data-damage',showLoss)
    if(hp.title!==description){
      hp.title=description
      hp.setAttribute('aria-label',description)
    }
    bar.style.width=100*remaining/v.max+'%'
    damage.style.width=100*(v.hp-remaining)/v.max+'%'
    labelText(state,showLoss?'Under attack':info.state)
    labelText(risk,info.risk)
    card.toggleAttribute('data-danger',info.danger||showLoss)
    const x=v.x*4.8,y=v.y*4.8
    pen.save()
    pen.translate(x,y)
    if(moving)pen.scale(.76,.76)
    pen.strokeStyle='#051a31'
    for(let i=0;i<2;i++){
      pen.lineWidth=i?4:8
      pen.beginPath()
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2
        pen.moveTo(Math.cos(a)*28,Math.sin(a)*28)
        pen.lineTo(Math.cos(a)*16,Math.sin(a)*16)
        pen.moveTo(Math.cos(a+.19)*21,Math.sin(a+.19)*21)
        pen.arc(0,0,21,a+.19,a+Math.PI/2-.19)
      }
      pen.stroke()
      pen.strokeStyle=loss?'#ff9377':'#fff5bf'
    }
    pen.restore()
    drawArrival(pen,plan,4.8,flower)
  }
  return {open,draw,key}
}
