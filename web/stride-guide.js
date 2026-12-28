// Keep the tip on the runner's projected line. Moving back from a
// covered endpoint can uncover another control, e.g. Cancel below
// the score. Check the new point until the complete tip fits.
export function strideLimit([x,y],[a,b],pad,{safe,controls,spare,structures}){
  const dx=a-x,dy=b-y
  if(x<safe.left||x>safe.right||y<safe.top||y>safe.bottom)return 1
  let t=Math.min(1,dx?((dx>0?safe.right-pad:safe.left+pad)-x)/dx:1,
    dy?((dy>0?safe.bottom-pad:safe.top+pad)-y)/dy:1)
  while(t>0){
    const u=x+t*dx,v=y+t*dy
    if(u<safe.left+pad-.01||u>safe.right-pad+.01||v<safe.top+pad-.01||v>safe.bottom-pad+.01)return 0
    const covers=c=>c!==spare&&u>c.left-pad&&u<c.right+pad&&v>c.top-pad&&v<c.bottom+pad
    const box=controls.find(covers)??structures?.find(covers)
    if(!box)return t
    const tx=dx?((dx>0?box.left-pad:box.right+pad)-x)/dx:-Infinity
    const ty=dy?((dy>0?box.top-pad:box.bottom+pad)-y)/dy:-Infinity
    t=Math.max(tx,ty)-1e-6
  }
  return 0
}

// Draw each estimate on the floor, behind the running model and HP
// bar. An open coral diamond means the current aim would fall short.
export function drawStride(ctx,screen,s,v,p,inside,view){
  const [x,y]=screen(v)
  let [a,b]=screen(p),arrow=false
  if(Math.hypot(a-x,b-y)<8)return
  const r=Math.max(4,Math.min(8,s*.28))
  if(view&&v.hero){
    const {hudPoint,projection}=view
    const from=hudPoint(v),to=hudPoint(p)
    const t=strideLimit(from,to,r*2+3,view)
    if(t<1){
      if(t<=0)return
      // The WebGL compositor tilts the ground layer. Convert the HUD
      // position back to that layer before drawing the shortened line.
      const delta=projection.offset(from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]))
      const tip=projection.plane(delta.x,delta.y)
      a=tip[0]
      b=tip[1]
      if(Math.hypot(a-x,b-y)<3*r)return
      arrow=true
    }
  }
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
  if(arrow){
    ctx.translate(a,b)
    ctx.rotate(Math.atan2(b-y,a-x))
    ctx.moveTo(1.3*r,0)
    ctx.lineTo(-r,-r)
    ctx.lineTo(-.45*r,0)
    ctx.lineTo(-r,r)
    ctx.closePath()
    ctx.fillStyle=ctx.strokeStyle
    ctx.strokeStyle='#081e34'
    ctx.lineJoin='round'
    ctx.stroke()
    ctx.fill()
    ctx.restore()
    return
  }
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
