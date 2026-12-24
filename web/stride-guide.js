// Draw each estimate on the floor, behind the running model and HP
// bar. An open coral diamond means the current aim would fall short.
export function drawStride(ctx,screen,s,v,p,inside){
  const [x,y]=screen(v),[a,b]=screen(p)
  if(Math.hypot(a-x,b-y)<8)return
  const r=Math.max(4,Math.min(8,s*.28))
  ctx.save()
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(a,b)
  ctx.setLineDash([1,5])
  ctx.strokeStyle='#07192dca'
  ctx.lineWidth=4
  ctx.stroke()
  ctx.strokeStyle=inside?'#9ffff7':'#ffab94'
  ctx.lineWidth=2
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(a,b-r)
  ctx.lineTo(a+r,b)
  ctx.lineTo(a,b+r)
  ctx.lineTo(a-r,b)
  ctx.closePath()
  ctx.fillStyle='#081e34'
  ctx.fill()
  ctx.stroke()
  if(inside){
    ctx.fillStyle=ctx.strokeStyle
    ctx.fillRect(a-1.5,b-1.5,3,3)
  }
  ctx.restore()
}
