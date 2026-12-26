import {travelSeconds} from './map-route.js'
import {campWalkPlan,nextCamp} from './camp-route.js'
import {campName} from './jungle.js'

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
  let offer,target,next=0
  function destination(){
    if(g.replay||g.botPlayer||g.winner!==null||!idle()||u.recall||u.teleport||g.portal.channel?.u===u||
       u.moonUntil>g.time||u.stun>g.time||input.attack||input.bufferedAttack||
       input.bufferedSkill||input.precision||input.move.x||input.move.y)return
    return orders.available()?orders:nextCamp(g)
  }
  function hide(){
    if(!button.hidden)button.hidden=true
    offer=target=orders.campPlan=null
  }
  function update(desktop=false){
    const key=destination()
    if(!key||desktop&&key===orders)return hide()
    const camp=key!==orders
    if(!offer||target!==key||offer.from.x!==u.x||offer.from.y!==u.y){
      target=key
      offer=camp?campWalkPlan(g,key):orders.openingPlan()
      if(!offer||offer.risk)return hide()
      orders.campPlan=camp?offer:null
      if(camp){
        const {path,goal}=offer.stops[0],first=path.at(-1)??goal
        const angle=Math.atan2(first.y-u.y,first.x-u.x)+Math.PI/4
        button.querySelector('svg').style.transform='rotate('+angle+'rad)'
      }
      next=0
    }
    if(g.time>=next){
      next=g.time+.25
      const eta=travelSeconds(g,offer,false)
      if(!Number.isFinite(eta))return hide()
      const seconds=Math.ceil(eta),text='~'+seconds+'s',name=camp?campName(key):opening
      if(text!==time.textContent||title.textContent!==name){
        title.textContent=name
        time.textContent=text
        button.setAttribute('aria-label','Walk to '+name+', about '+seconds+(seconds===1?' second':' seconds'))
      }
    }
    if(button.hidden!==desktop)button.hidden=desktop
  }
  function activate(e,pressed){
    if(!pressed||pressed!==offer||destination()!==target||beforeRoute(e,true)!==true)return
    if(pressed!==offer||destination()!==target||pressed.from.x!==u.x||pressed.from.y!==u.y)return
    g.orderStops(pressed.stops,false)
    if(orders.campPlan)g.openingClear=null
    hide()
    return true
  }
  bind(button,activate,()=>offer)
  update.followCamp=e=>!!orders.campPlan&&activate(e,offer)
  update.campLabel=()=>orders.campPlan?title.textContent+' · '+time.textContent:''
  return update
}
