import {aimMarker,aimMarkers} from './aim-marker.js'

// A bounce can return along the same segment. Draw the connection once
// and put both visit numbers at the unit instead of stacking arrows.
export function noteGuide(path){
  const marks=new Map(),links=[]
  let last
  for(const [i,{target,blocked,step,hpLoss,protection,ko}] of path.entries()){
    if(!marks.has(target))marks.set(target,{target,first:i===0,steps:[],blocked:false})
    const mark=marks.get(target)
    mark.steps.push(step??i+1)
    if(hpLoss!=null)mark.loss=(mark.loss||0)+hpLoss
    if(protection)mark.protection=protection
    if(ko)mark.ko=true
    mark.blocked=blocked
    if(last&&!links.some(([a,b])=>a===target&&b===last||a===last&&b===target))
      links.push([last,target])
    last=target
  }
  return {marks:[...marks.values()],links}
}

export function drawBounceGuide(path,ctx,hud,screen,hudPoint,ring,s,w,h,taken){
  const moving=path[0]?.step!=null
  if(!moving&&path.length<2&&!path[0]?.blocked&&!path[0]?.ko&&!path[0]?.protection)return
  const {marks,links}=noteGuide(path)
  const positions=new Map()
  for(const {target,position} of path)if(position)positions.set(target,position)
  const point=e=>positions.get(e)??e
  ctx.save()
  ctx.beginPath()
  for(const [a,b] of links){
    ctx.moveTo(...screen(point(a)))
    ctx.lineTo(...screen(point(b)))
  }
  ctx.strokeStyle='#041d36b3'
  ctx.lineWidth=4
  ctx.stroke()
  ctx.setLineDash([5,4])
  ctx.strokeStyle='#a3fff3'
  ctx.lineWidth=2
  ctx.stroke()
  ctx.restore()

  hud.save()
  hud.font='bold 12px HoK'
  hud.textAlign='center'
  hud.textBaseline='middle'
  const labels=[]
  for(const {target,first,steps,blocked,loss,protection,ko} of marks){
    const color=blocked?'#ffac9d':first?'#ffda72':'#97ffea'
    const radius=target.hero?1.65:1.18
    if(!first||blocked)ring(...screen(point(target)),s*radius,color,blocked?3:2)
    const [x,y]=hudPoint(point(target))
    if(x<0||x>w||y<0||y>h)continue
    let text=blocked?blocked===true||blocked==='Shroud'?'Block':blocked:steps.join('·')
    if(positions.has(target)&&target.halberd)text+=' · Landing'
    if(!blocked&&ko)text+=' · KO'
    else if(!blocked&&protection)text+=' · '+protection
    else if(loss!=null)text+=loss?' · −'+Math.round(loss)+' HP':' · Shielded'
    if(moving)labels.push({x,y:y+s*radius*.78,text,color})
    else aimMarker(hud,x,y+s*radius*.78,text,color,w,h,taken)
  }
  if(labels.length)aimMarkers(hud,labels,0,w,h,taken)
  hud.restore()
}
