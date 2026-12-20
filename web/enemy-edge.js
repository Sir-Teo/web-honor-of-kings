// Project from the camera center to an inset edge. Search along that edge
// first, then step inward when the HUD or another marker occupies it.
export function edgeSlots(points,w,h,r,blocked){
  const slots=[]
  for(const point of points){
    const dx=point.x-w/2,dy=point.y-h/2
    for(let row=0;row<4;row++){
      const inset=r+2+row*1.6*r
      const tx=(w/2-inset)/Math.abs(dx),ty=(h/2-inset)/Math.abs(dy)
      const scale=Math.min(tx,ty)
      if(scale<=0)break
      const vertical=tx<ty
      let placed=false
      for(let i=0;i<=16;i++){
        const offset=Math.ceil(i/2)*(i%2?-1:1)*r*.6
        const x=w/2+dx*scale+(vertical?0:offset)
        const y=h/2+dy*scale+(vertical?offset:0)
        if(x<r||x>w-r||y<r||y>h-r)continue
        if(blocked.some(b=>x+r>b.left&&x-r<b.right&&y+r>b.top&&y-r<b.bottom))continue
        if(slots.some(b=>Math.hypot(x-b.x,y-b.y)<2*r))continue
        slots.push({u:point.u,x,y,angle:Math.atan2(point.x-x,y-point.y)})
        placed=true
        break
      }
      if(placed)break
    }
  }
  return slots
}

export function edgeEnemies(game,hidden,screen,w,h){
  const {player,input}=game
  const points=[]
  if(!player.hp||input.camera||input.freeCamera||game.settings.edgeAlerts===false)return points
  for(const u of game.heroes){
    if(u.team===player.team||hidden.has(u))continue
    const distance=Math.hypot(u.x-player.x,u.y-player.y)
    if(distance>22)continue
    const [x,y]=screen(u,1)
    if(x>=0&&x<=w&&y>=0&&y<=h)continue
    points.push({u,x,y,distance})
  }
  return points.sort((a,b)=>a.distance-b.distance)
}

const controls='#mini,#expandMap,#cameraMode,#quickSignals,#directSignals,#shop,#quick,#quickAlt,#score,#pause,#stick,#portraits,#allies,#buffs,#vitals,#keys,#dock button,#moon,#roam,#summon,#portal,#cancelCast,#skillWheel,#announcement,#vote'

export function drawEdges(ctx,root,bar,portraits,points,w,h){
  if(!points.length)return
  const r=Math.max(19,Math.min(27,Math.min(w,h)*.055))
  const bounds=root.getBoundingClientRect()
  const blocked=[]
  for(const el of root.querySelectorAll(controls)){
    const b=el.getBoundingClientRect()
    if(b.width&&b.height)blocked.push({left:b.left-bounds.left,right:b.right-bounds.left,
      top:b.top-bounds.top,bottom:b.bottom-bounds.top})
  }
  for(const {u,x,y,angle} of edgeSlots(points,w,h,r,blocked)){
    const image=portraits[u.hero.id]
    if(!image.naturalWidth)continue
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r/25,r/25)
    ctx.save()
    ctx.rotate(angle)
    bar(ctx,'Enemy_Icon_Arrow',-30,-30,60,60)
    ctx.restore()
    bar(ctx,'Enemy_Icon_HeadBg',-18,-18,36,36)
    ctx.save()
    ctx.beginPath()
    ctx.arc(0,0,13,0,Math.PI*2)
    ctx.clip()
    ctx.drawImage(image,0,0,image.naturalWidth,image.naturalWidth,-13,-13,26,26)
    ctx.restore()
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.arc(0,0,16,-Math.PI/2,Math.PI*2*Math.min(1,u.hp/u.max)-Math.PI/2)
    ctx.clip()
    bar(ctx,'Enemy_Icon_Hp',-15,-15,30,30)
    ctx.restore()
  }
}
