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
