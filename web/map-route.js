import {fork} from './unit.js'
import {awaitingSpawn,routeOrder,routeOrigin,respawnClock} from './respawn.js'
import {guardDuration} from './fountain.js'
import {crossesRing} from './ground-route.js'
import {mapStop,enemyRanges} from './tower-route.js'
import {travelClock,walkReadyAt} from './travel-time.js'
import {routeMarkers,paintRouteMarkers} from './route-markers.js'
import {roundedLift} from './pointer-samples.js'

const tools=[
  ['walk','Walk','M5 18L19 4M8 4H19V15M3 13V21H11'],
  ['attack','Attack-move','M8 16L4 20M4 12L12 20M7 15L17 5L21 3L19 8L10 17'],
  ['queue','Queue','M4 5H14M4 11H14M4 17H10M17 13V21M13 17H21'],
  ['undo','Undo','M9 5L3 11L9 17M4 11H14Q21 11 21 19'],
  ['stop','Stop','M5 5H19V19H5Z'],
  ['done','Done','M3 12L9 18L21 5']
]

export function planStops(g,points,append,attackMove,avoid=false){
  if(!points.length)return
  const current=append&&routeOrder(g)
  const from=current?.queue?.at(-1)?.goal||current?.goal||routeOrigin(g)
  let start=from
  const stops=[]
  for(const point of points){
    const stop=mapStop(g,start,point,attackMove,avoid)
    if(!stop)return
    stops.push(stop)
    start=stop.goal
  }
  return {from:{x:from.x,y:from.y},stops}
}

// Compare the same whole seconds that the player sees on the route
// button and spawn clock. An unknown spawn has no arrival prediction.
export function spawnTiming(seconds,remaining){
  if(remaining==null)return ''
  const delta=seconds-remaining
  return delta===0?'At spawn':Math.abs(delta)+'s '+(delta<0?'early':'after spawn')
}

// A long segment can cross a firing circle without either end inside.
// Only inspect fixed public structures. Dots under fog and the tower's
// current target should never change the planned line.
export function routeDefenses(g,plan){
  return enemyRanges(g).filter(d=>{
    let p=plan.from
    for(const {path,goal} of plan.stops){
      for(let i=path.length-1;i>=-1;i--){
        const next=i<0?goal:path[i]
        if(crossesRing(p,next,d))return true
        p=next
      }
    }
    return false
  })
}

// The active path and queued paths are stacks. Reading them backwards
// gives a travel estimate without popping any bends from the real order.
export function routeTimes(g,plan,append){
  let u=g.player
  const waiting=awaitingSpawn(g)
  // Smite can finish a camp while an attack or cast still holds the hero.
  // Wait only until movement unlocks, even if the recovery lasts longer.
  let seconds=Math.max(0,walkReadyAt(u)-g.time)
  if(waiting){
    // Estimate on a copy so the speed boost and the origin match the
    // first living tick without moving the defeated hero or granting sight.
    const at=u.deadUntil
    seconds=at-g.time
    u=Object.assign(fork(u),routeOrigin(g),{hp:u.max,spawnedAt:at,baseGuardUntil:g.practice?0:at+guardDuration(at)})
  }
  const advance=travelClock(g,u,seconds)
  let first
  function leg(goal,path){
    for(let i=(path?.length||0)-1;i>=0;i--)advance(path[i])
    seconds=advance(goal)
    first??=seconds
  }
  const order=routeOrder(g)
  if(append&&order?.goal){
    leg(order.goal,waiting?order.path:u.route)
    for(const stop of order.queue)leg(stop.goal,stop.path)
  }
  if(plan)for(const stop of plan.stops)leg(stop.goal,stop.path)
  return {first,total:seconds}
}
export function travelSeconds(g,plan,append){
  return routeTimes(g,plan,append).total
}

function paint(ctx,plan,attack,defenses,invalid){
  const scale=ctx.canvas.width/100
  const color=attack?'#ffbf6d':'#89fff1'
  ctx.save()
  ctx.fillStyle='#ff543d30'
  ctx.strokeStyle='#ff9583'
  ctx.lineWidth=2.5
  ctx.setLineDash([7,5])
  for(const d of defenses){
    ctx.beginPath()
    ctx.arc(d.x*scale,d.y*scale,d.range*scale,0,2*Math.PI)
    ctx.fill();ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.lineCap=ctx.lineJoin='round'
  if(!plan){
    if(invalid){
      ctx.translate(invalid.x*scale,invalid.y*scale)
      ctx.beginPath()
      ctx.moveTo(-9,-9);ctx.lineTo(9,9)
      ctx.moveTo(-9,9);ctx.lineTo(9,-9)
      ctx.strokeStyle='#360c16';ctx.lineWidth=9;ctx.stroke()
      ctx.strokeStyle='#ff9981';ctx.lineWidth=5;ctx.stroke()
    }
    ctx.restore()
    return
  }
  ctx.beginPath()
  ctx.moveTo(plan.from.x*scale,plan.from.y*scale)
  for(const {goal,path} of plan.stops){
    for(let i=path.length-1;i>=0;i--)ctx.lineTo(path[i].x*scale,path[i].y*scale)
    ctx.lineTo(goal.x*scale,goal.y*scale)
  }
  ctx.strokeStyle='#06172c';ctx.lineWidth=9;ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke()
  const {x,y}=plan.stops.at(-1).goal
  ctx.translate(x*scale,y*scale)
  ctx.beginPath()
  ctx.arc(0,0,13,0,Math.PI*2)
  ctx.fillStyle='#06172c';ctx.fill();ctx.stroke()
  ctx.beginPath()
  ctx.arc(0,0,5,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill()
  ctx.restore()
}

export function mapRoutes(panel,g,orders,bind,beforeRoute,close,locationOn,mapChange){
  const map=panel.querySelector('canvas'),hint=panel.querySelector('small')
  const signals=panel.querySelector('div')
  const bar=document.createElement('div')
  bar.className='routeTools'
  bar.innerHTML=tools.map(([key,label,path])=>`<button data-route="${key}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}</button>`).join('')
  const buttons=Object.fromEntries([...bar.children].map(b=>[b.dataset.route,b]))
  const toggle=buttons.avoid=document.createElement('button')
  toggle.dataset.route='avoid'
  toggle.textContent='Avoid towers'
  const tabs=panel.querySelectorAll('[data-map-tab]')
  const timer=panel.querySelector('[data-map-tab=route] time')
  let active=false,waiting=false,life,attack=false,queue=false,avoid=false,contact,warning,until
  function mode(on){
    if(on===active)return
    active=on
    contact=warning=null
    hint.classList.remove('crossing')
    estimate=null
    life=g.player.life
    waiting=awaitingSpawn(g)
    attack=queue=false
    avoid=waiting
    timer.hidden=!on||!waiting
    panel.classList.toggle('routing',on)
    for(const tab of tabs)tab.setAttribute('aria-pressed',String((tab.dataset.mapTab==='route')===on))
    if(on){
      panel.querySelector('nav').append(toggle)
      signals.replaceWith(bar)
      delete hint.dataset.preview
      hint.style.removeProperty('--preview')
    }else{
      toggle.remove()
      bar.replaceWith(signals)
    }
    map.setAttribute('aria-label',on?'Choose a destination':'Choose signal location')
    update()
  }
  function fail(text){
    warning=text
    until=g.time+1.6
    update()
  }
  let estimate
  function update(){
    if(!active)return
    if(life!==g.player.life||waiting!==awaitingSpawn(g))return close()
    if(waiting){
      const remaining=respawnClock(g.player,g.time)
      if(timer.textContent!==remaining)timer.textContent=remaining
    }
    const order=routeOrder(g),walking=!!order?.goal,count=order?.queue?.length||0
    if(buttons.stop.disabled===walking)buttons.stop.disabled=!walking
    if(buttons.undo.disabled===!!count)buttons.undo.disabled=!count
    for(const [key,pressed] of [['walk',!attack],['attack',attack],['queue',queue],['avoid',avoid]]){
      if(buttons[key].getAttribute('aria-pressed')!==String(pressed))
        buttons[key].setAttribute('aria-pressed',String(pressed))
    }
    const append=!contact||queue
    if(contact?.point){
      const from=append&&walking?order.queue.at(-1)?.goal||order.goal:routeOrigin(g)
      const live=avoid?g.defenses.filter(d=>d.hp).length:0
      if(contact.dirty||live!==contact.live||Math.hypot(contact.x-from.x,contact.y-from.y)>.5){
        contact.plan=planStops(g,contact.destination.points,queue,attack,avoid)
        contact.dirty=false
        contact.x=from.x
        contact.y=from.y
        contact.live=live
      }
    }
    let text
    if(!waiting&&!g.player.hp)text='Wait for respawn'
    else if(warning&&g.time<until)text=warning
    else if(contact&&!contact.point)text='Release to cancel'
    else if(contact&&!contact.plan)text=noRoute()
    else if(contact||walking){
      if(!estimate||estimate.plan!==contact?.plan||estimate.goal!==order?.goal||estimate.count!==count||
        estimate.append!==append||g.time>=estimate.at+.2)
        estimate={at:g.time,plan:contact?.plan,goal:order?.goal,count,append,...routeTimes(g,contact?.plan,append)}
      const time=contact?estimate.total:estimate.first
      const kind=contact?.destination?.label||(!contact&&!count&&order.objectiveWalk?.name)||
        ((contact?attack:order.attackMove)?'Attack-move':'Walk')
      if(contact)contact.defenses=routeDefenses(g,contact.plan)
      const extra=contact?.defenses.length?' · Enemy range':
        contact&&append&&walking?' · Add #'+(1+count+contact.plan.stops.length):
        !contact&&count?' · '+count+' queued · ~'+Math.ceil(estimate.total)+'s total':''
      text=kind+(waiting?' · Arrive in ~':' · ~')+Math.ceil(time)+'s'+extra
    }else if(waiting)text=queue?'Tap stops in order · Leave on respawn':'Choose where to go on respawn'
    else text=queue?'Tap stops in order · Done to close':'Tap to move · Hold to preview'
    hint.classList.toggle('crossing',!!(contact?.point&&(!contact.plan||contact.defenses?.length)||warning&&g.time<until))
    if(hint.textContent!==text)hint.textContent=text
  }
  // Stop follows the same journey across legs. Undo belongs only to
  // the last waiting stop, even if a second finger adds or removes one.
  function routePress(key){
    if(key!=='undo'&&key!=='stop'||buttons[key].disabled)return
    const order=routeOrder(g)
    if(order?.goal)return {order,last:order.queue.at(-1)}
  }
  for(const [key,button] of Object.entries(buttons))bind(button,(e,pressed)=>{
    if(!active||contact)return
    warning=null
    if(key==='done')return close()
    if(key==='avoid')avoid=!avoid
    else if(key==='queue')queue=!queue
    else if(key==='walk'||key==='attack')attack=key==='attack'
    else if(pressed&&beforeRoute(e,false)&&active&&routeOrder(g)===pressed.order){
      if(key==='stop')g.stopAttacks()
      else if(pressed.last&&pressed.order.queue.at(-1)===pressed.last)pressed.order.queue.pop()
    }
    update()
  },()=>routePress(key))
  function track(e){
    if(!contact||e.pointerId!==contact.id)return
    // Keep the last drag sample even outside the canvas. Rounding the
    // lift across the edge must not turn “Release to cancel” into a walk.
    if(roundedLift(e,contact.lastX,contact.lastY))return
    contact.lastX=e.clientX
    contact.lastY=e.clientY
    const point=locationOn(map,e.clientX,e.clientY,contact.box)
    contact.point=point
    if(!point){
      contact.plan=null
      contact.at=null
      return
    }
    // Keep the chosen pickup or badge through a stationary release.
    // A newly visible marker must never take over a held destination.
    if(!contact.at||Math.hypot(e.clientX-contact.at.x,e.clientY-contact.at.y)>1){
      contact.at={x:e.clientX,y:e.clientY}
      contact.destination=orders.destination(point,queue,attack)
      contact.dirty=true
    }
  }
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0||contact)return
    if(!active)return
    warning=null
    if(!g.player.hp&&!waiting)return
    contact={id:e.pointerId,life:g.player.life,box:map.getBoundingClientRect()}
    map.setPointerCapture(e.pointerId)
    track(e)
    update()
  })
  map.addEventListener('pointermove',track)
  function checkLayout(){
    const reason=contact&&mapChange(contact.box)
    if(!reason)return
    contact=null
    fail(reason)
    return true
  }
  function release(e){
    if(!contact||contact.id!==e.pointerId)return
    if(e.type==='pointerup'&&checkLayout())return
    if(e.type==='pointerup')track(e)
    const {life,point,destination}=contact
    contact=null
    if(e.type!=='pointerup'||!point||!active)return update()
    commit(e,point,queue,attack,life,destination)
  }
  function noRoute(){
    return avoid?'No route outside enemy range':'No route here'
  }
  function commit(e,point,append,attackMove,life,destination){
    const reason=beforeRoute(e,true)
    if(!active||life!==g.player.life||waiting!==awaitingSpawn(g))return update()
    if(reason!==true)return fail(reason||'Cannot move yet')
    const current=orders.destination(point,append,attackMove)
    if(destination&&(current.key!==destination.key||current.version!==destination.version))return fail('Destination changed')
    const plan=planStops(g,current.points,append,attackMove,avoid)
    if(!plan)return fail(noRoute())
    warning=null
    g.mapOrder(plan.stops,append)
    if(!append)close()
    else update()
  }
  function rightClick(e,point){
    if(!contact&&(g.player.hp||waiting))commit(e,point,queue||e.shiftKey,attack||e.ctrlKey,g.player.life)
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(name,release)
  let badges
  // Synchronize the label and path in one paint. A fast drag can cross
  // several walls between updates of the slower scoreboard clock.
  function render(ctx){
    if(!active)return
    update()
    if(!active)return
    if((g.player.hp||waiting)&&(avoid||contact?.point))
      paint(ctx,contact?.plan,attack,avoid?enemyRanges(g):contact?.defenses||[],contact?.point)
    // Moving through a bend changes the line but not the destinations.
    const order=routeOrder(g),goal=order?.goal,tail=order?.queue?.at(-1)
    const count=order?.queue?.length,plan=contact?.plan
    if(!badges||badges.goal!==goal||badges.tail!==tail||badges.count!==count||badges.plan!==plan)
      badges={goal,tail,count,plan,marks:routeMarkers(order,plan,queue)}
    paintRouteMarkers(ctx,badges.marks)
  }
  return {mode,render,rightClick,checkLayout,get active(){return active}}
}
