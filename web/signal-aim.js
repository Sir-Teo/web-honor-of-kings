import {mapSignal,signalChoices} from './signals.js'

// A tap can span several simulation ticks. Keep the identity the player
// saw, including a particular life or scheduled spawn. Re-read visibility
// before showing a name or issuing an order. Tiny finger jitter is a hold.
export function signalAim(g,type,point,previous,width){
  if(!point)return
  const field=type==='field'
  if(!field&&type!=='auto'){
    const call={type,label:signalChoices.find(c=>c[0]===type)[1]}
    return {type,point,read:()=>call}
  }
  if(previous?.type===type&&Math.hypot(point.x-previous.point.x,point.y-previous.point.y)*width/100<2)
    return previous
  const first=mapSignal(g,point,field)
  const target=first.heroTarget||first.objective||first.waveTarget
  const life=target?.life
  let changed=false
  return {type,point,read(current=point){
    if(changed)return
    const call=mapSignal(g,current,field)
    if(call.type===first.type&&call.heroTarget===first.heroTarget&&call.waveTarget===first.waveTarget&&
      call.objective===first.objective&&target?.life===life&&call.pit?.at===first.pit?.at&&
      call.locked===first.locked&&call.brushWarning===first.brushWarning)return call
    changed=true
  }}
}

// Paint on the expanded copy only, never on the shared minimap or replay.
export function paintSignalAim(ctx,aim,call){
  const point=call?.heroTarget||call?.waveTarget||call?.site||(call?.objective?.hp&&call.objective)||aim.point
  const scale=ctx.canvas.width/100
  const color=!call||call.locked?'#ff9c8d':call.type==='attack'?'#ffb371':
    call.type==='caution'||call.type==='retreat'?'#ffe586':'#83ffed'
  ctx.save()
  ctx.translate(point.x*scale,point.y*scale)
  ctx.beginPath()
  ctx.arc(0,0,28,0,2*Math.PI)
  for(let i=0;i<4;i++){
    ctx.moveTo(0,23);ctx.lineTo(0,36)
    ctx.rotate(Math.PI/2)
  }
  if(!call||call.locked){
    ctx.moveTo(-8,-8);ctx.lineTo(8,8)
    ctx.moveTo(8,-8);ctx.lineTo(-8,8)
  }
  ctx.lineCap='round'
  ctx.strokeStyle='#021224';ctx.lineWidth=7;ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke()
  ctx.restore()
}
