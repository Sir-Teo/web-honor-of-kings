import {travelSeconds} from './map-route.js'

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
    if(e.target===button&&shown&&shown===g.input.order)return action()
  }
  return {update,tap}
}

// Offer the same opening stops as End, without taking a tap away from
// scouting or steering. A stale press cannot replace a newer command.
export function openingWalk(button,g,orders,bind,beforeRoute,idle){
  const {player:u,input}=g,lane=u.hero.lane
  const destination=lane==='Jungle'?'Azure Golem':lane==='Roaming'?'Farm Lane':lane
  button.querySelector('strong').textContent=destination
  const time=button.querySelector('time')
  let offer,next=0
  const available=()=>!g.replay&&!g.botPlayer&&g.winner===null&&orders.available()&&idle()&&
    !u.recall&&!u.teleport&&g.portal.channel?.u!==u&&!(u.moonUntil>g.time||u.stun>g.time)&&
    !input.attack&&!input.bufferedAttack&&!input.bufferedSkill&&!input.precision&&!input.move.x&&!input.move.y
  function hide(){
    if(!button.hidden)button.hidden=true
    offer=null
  }
  function update(){
    if(!available())return hide()
    if(!offer||offer.from.x!==u.x||offer.from.y!==u.y){
      offer=orders.openingPlan()
      if(!offer)return hide()
      next=0
    }
    if(g.time<next)return
    next=g.time+.25
    const eta=travelSeconds(g,offer,false)
    if(!Number.isFinite(eta))return hide()
    const seconds=Math.ceil(eta),text='~'+seconds+'s'
    if(text!==time.textContent){
      time.textContent=text
      button.setAttribute('aria-label','Walk to '+destination+', about '+seconds+' seconds')
    }
    button.hidden=false
  }
  bind(button,(e,pressed)=>{
    if(!pressed||pressed!==offer||!available()||beforeRoute(e,true)!==true)return
    if(!available()||pressed.from.x!==u.x||pressed.from.y!==u.y)return
    g.orderStops(pressed.stops,false)
    hide()
  },()=>offer)
  return update
}
