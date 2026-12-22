// Give a short tap a chance to become a drag before firing at a default
// target. A stationary hold still repeats attacks, including while walking.
export function precisionControl(g,view,button,wheel){
  let press
  function clear(){
    if(!press)return
    if(press.dragging)wheel.hidden=true
    press=null
    g.input.precision=null
  }
  function start(e){
    if(press||!g.player.hp)return
    press={id:e.pointerId,x:e.clientX,y:e.clientY,radius:button.clientWidth*.68,
      life:g.player.life,deadline:performance.now()+140}
    g.input.precision={pending:true}
    button.setPointerCapture(e.pointerId)
  }
  function update(){
    if(!press)return false
    if(!g.player.hp||press.life!==g.player.life){clear();return false}
    if(!press.dragging){
      if(performance.now()<press.deadline)return false
      press.held=true
      g.input.precision=null
      return true
    }
    const aim=g.input.precision
    aim.target=aim.centered?null:g.preciseTarget(aim)
    aim.life=aim.target?.life
    wheel.classList.toggle('active',!aim.target)
    return false
  }
  button.onpointermove=e=>{
    if(e.pointerId!==press?.id)return
    const dx=e.clientX-press.x,dy=e.clientY-press.y,r=press.radius
    const d=Math.hypot(dx,dy)
    if(!press.dragging){
      if(d<7)return
      press.dragging=true
      wheel.className=''
      wheel.style.left=press.x+'px'
      wheel.style.top=press.y+'px'
      wheel.style.width=2*r+'px'
      wheel.hidden=false
    }
    const scale=r/Math.max(r,d)
    wheel.firstChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'
    const v=view.groundDelta(dx,dy)
    const length=16*Math.min(1,d/r)/(Math.hypot(v.x,v.y)||1)
    g.input.precision={x:v.x*length,y:v.y*length,centered:d<5}
    update()
  }
  function release(e){
    if(e.pointerId!==press?.id)return false
    const valid=g.player.hp&&press.life===g.player.life
    let fire=valid&&!press.held
    if(press.dragging){
      const {target,life}=g.input.precision
      // Commit exactly the highlighted unit, even in a moving wave.
      fire=valid&&target&&target.life===life&&g.lockTarget(target)
      if(!fire)g.lockTarget(null)
    }
    clear()
    return !!fire
  }
  // Transfer a stationary hold to normal repeat while a second finger
  // aims a spell. A drag in progress is canceled, never committed.
  function yieldToSkill(pointers){
    if(press&&!press.dragging&&press.life===g.player.life&&g.player.hp)pointers.set(press.id,'basic')
    clear()
  }
  function lost(e){if(e.pointerId===press?.id)clear()}
  return {start,update,release,lost,clear,yieldToSkill}
}
