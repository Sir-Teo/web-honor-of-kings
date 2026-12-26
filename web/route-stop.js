import {travelSeconds} from './map-route.js'
import {campWalkPlan,nextCamp} from './camp-route.js'
import {campName} from './jungle.js'
import {rallySite,objectiveTrip,sameSite} from './objective-walk.js'
import {startObjectiveWalk,objectiveFocus,useObjectiveFocus} from './objective-progress.js'
import {bossName} from './river.js'

const shortName=name=>name.replace(/ Golem$|^(Shadow |Dark |Tempest |Teleportation |Fire )/,'')

// The thumb and the stop control share the same contact. The stick owns
// capture so a drag can take over without a second press or a new origin.
export function routeStop(stick,g,beforeAction){
  const button=document.createElement('button')
  button.id='routeStop'
  button.hidden=true
  button.setAttribute('aria-label','Stop route and clear queued stops')
  button.setAttribute('aria-keyshortcuts','X')
  button.innerHTML='<strong>Stop</strong><time></time>'
  stick.insertBefore(button,stick.lastChild)
  const time=button.querySelector('time')
  let shown,goal,count,next
  function update(mouse){
    const order=g.input.order
    if(mouse||!g.player.hp||!order?.goal||g.winner!==null){
      if(shown)button.hidden=true
      shown=null
      return
    }
    if(order===shown&&goal===order.goal&&count===order.queue.length&&g.time<next)return
    shown=order
    goal=order.goal
    count=order.queue.length
    next=g.time+.25
    const seconds=travelSeconds(g,null,true)
    const text=Number.isFinite(seconds)?'~'+Math.ceil(seconds)+'s':''
    if(time.textContent!==text)time.textContent=text
    button.classList.toggle('attackMove',!!order.attackMove)
    button.hidden=false
  }
  function action(){
    // Advancing to the next leg preserves the order. A fresh destination,
    // attack target or respawn must never be canceled by an old finger.
    const order=shown
    const valid=()=>!!order&&order===g.input.order&&g.player.hp>0
    return {valid,activate(e){
      if(valid()&&beforeAction(e)&&valid()){
        g.stopAttacks()
        update(false)
      }
    }}
  }
  button.onclick=e=>{if(!e.detail)action().activate(e)}
  function tap(e){
    // The order may have changed since the last paint. Reserve the tap
    // even then, or a press off center starts steering the fixed stick.
    if(e.target===button)return action()
  }
  return {update,tap}
}

// Keep a physical press bound to the route the player saw, even when
// the release advances the simulation past a camp clear or expiry.
export function openingWalk(button,g,orders,bind,beforeRoute,idle){
  const {player:u,input}=g,lane=u.hero.lane
  const opening=lane==='Jungle'?'Azure Golem':lane==='Roaming'?'Farm Lane':lane
  const title=button.querySelector('strong'),time=button.querySelector('time')
  const verb=time.previousElementSibling
  let offer,target,next=0,site,trip,accepted,focus,retry
  function destination(){
    site=focus=null
    if(g.replay||g.botPlayer||g.winner!==null||!idle()||u.recall||u.teleport||g.portal.channel?.u===u||
       u.moonUntil>g.time||u.stun>g.time||input.attack||
       input.bufferedSkill||input.precision||input.move.x||input.move.y)return
    focus=objectiveFocus(g)
    if(focus)return focus
    if(input.bufferedAttack)return
    site=rallySite(g)
    if(site&&site.signal!==accepted)return site.signal
    site=null
    return orders.available()?orders:nextCamp(g)
  }
  function hide(){
    if(!button.hidden)button.hidden=true
    if(offer?.focus)button.classList?.remove('objectiveFocus')
    if(target)button.classList?.remove('assistWalk')
    offer=target=focus=trip=orders.campPlan=orders.rallyPlan=null
  }
  function focusButton(desktop){
    if(offer?.focus!==focus){
      // Reappearing after a loss of vision creates a fresh button, even
      // when the same monster and arrival are still within the window.
      offer={focus}
      target=focus
      trip=orders.campPlan=orders.rallyPlan=null
      const unlock=focus===input.lock,b=unlock?focus.target:focus.site.target
      const name=b.boss?bossName(b):campName(b)
      title.textContent=shortName(name)
      time.textContent=unlock?'Unlock':'Lock & hit'
      button.classList?.remove('rallyWalk')
      button.classList?.remove('assistWalk')
      button.classList?.add('objectiveFocus')
      button.title=(unlock?'Unlock ':'Lock and attack ')+name
      button.setAttribute('aria-label',button.title)
    }
    if(button.hidden!==desktop)button.hidden=desktop
  }
  function update(desktop=false){
    const key=destination()
    if(!key||desktop&&key===orders)return hide()
    if(focus)return focusButton(desktop)
    // An unreachable teammate may remain marked for seven seconds.
    // Throttle failed path searches just like the visible route preview.
    if(retry&&g.time<retry.at&&sameSite(retry.site,site)&&retry.x===u.x&&retry.y===u.y)return hide()
    retry=null
    const camp=!site&&key!==orders
    if(!offer||target!==key||offer.from.x!==u.x||offer.from.y!==u.y||
       site&&(!sameSite(trip?.site,site)||g.time>=next)){
      target=key
      button.classList?.remove('objectiveFocus')
      // Keep the same contact through route refreshes for a moving ally.
      // Changing the signal, life or player origin invalidates the press.
      const refresh=site?.assist&&sameSite(trip?.site,site)&&offer.from.x===u.x&&offer.from.y===u.y
      trip=site?objectiveTrip(g,site,trip):null
      if(site?.assist&&!trip)retry={site,x:u.x,y:u.y,at:g.time+.25}
      if(refresh&&trip){
        offer.stops=trip.plan.stops
        trip.plan=offer
      }
      offer=site?trip?.plan:camp?campWalkPlan(g,key):orders.openingPlan()
      if(!offer||offer.risk)return hide()
      orders.campPlan=camp?offer:null
      orders.rallyPlan=site?offer:null
      button.classList?.toggle('rallyWalk',!!site)
      button.classList?.toggle('assistWalk',!!site?.assist)
      if(verb)verb.textContent=site?.assist?'Help · ':'Walk · '
      if(camp||site){
        const {path,goal}=offer.stops[0],first=path.at(-1)??goal
        const angle=Math.atan2(first.y-u.y,first.x-u.x)+Math.PI/4
        button.querySelector('svg').style.transform='rotate('+angle+'rad)'
      }else if(button.classList)button.querySelector('svg').style.transform=''
      next=0
    }
    if(g.time>=next){
      next=g.time+.25
      const eta=trip?.seconds??travelSeconds(g,offer,false)
      if(!Number.isFinite(eta))return hide()
      const seconds=Math.ceil(eta),text='~'+seconds+'s',name=site?.name??(camp?campName(key):opening)
      const short=site&&!site.assist?shortName(name):name
      if(text!==time.textContent||title.textContent!==short||button.title!==name){
        title.textContent=short
        button.title=name
        time.textContent=text
        button.setAttribute('aria-label',(site?.assist?'Walk to protect ':'Walk to ')+name+', about '+seconds+(seconds===1?' second':' seconds'))
      }
    }
    if(button.hidden!==desktop)button.hidden=desktop
  }
  function activate(e,pressed){
    if(!pressed||pressed!==offer||destination()!==target||beforeRoute(e,!pressed.focus)!==true)return
    if(pressed!==offer||destination()!==target)return
    if(pressed.focus){
      if(!useObjectiveFocus(g,pressed.focus))return
      hide()
      return true
    }
    if(pressed.from.x!==u.x||pressed.from.y!==u.y)return
    if(trip){
      if(!sameSite(trip.site,site))return
      const live=objectiveTrip(g,site,trip)
      if(!live)return
      accepted=site.signal
      startObjectiveWalk(g,live)
    }else g.orderStops(pressed.stops,false)
    if(orders.campPlan)g.openingClear=null
    hide()
    return true
  }
  bind(button,activate,()=>offer)
  update.useFocus=e=>!!focus&&activate(e,offer)
  update.focusLabel=()=>offer?.focus?(offer.focus.source==='objective'?'Unlock ':'Hit ')+title.textContent:''
  update.followCamp=e=>!!orders.campPlan&&activate(e,offer)
  update.campLabel=()=>orders.campPlan?title.textContent+' · '+time.textContent:''
  update.followRally=e=>!!orders.rallyPlan&&activate(e,offer)
  update.rallyLabel=()=>orders.rallyPlan?(trip.site.assist?'Help ':'Join ')+title.textContent+' · '+time.textContent:''
  return update
}
