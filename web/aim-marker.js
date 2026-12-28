// Stay close to the foot of the model, including when its portrait
// occupies that spot on a narrow screen. Use the existing HUD measurements.
export function markerPosition(x,y,half,w,h,taken,{above=false,height=18,safe}={}){
  // Check just beyond control edges. If the lower rows fill up, a
  // second pass can use the space above a crowded group.
  // Find the nearest free gap on each of those rows, including gaps
  // narrower than the usual spacing between portrait buttons.
  const pad=half+2,dy=height/2+2,limit=90
  const x0=(safe?.left??0)+pad,x1=Math.min(w,safe?.right??w)-pad
  const y0=(safe?.top??0)+dy,y1=Math.min(h,safe?.bottom??h)-dy
  const start=Math.max(y0,Math.round(y))
  const low=above?start-limit:start,high=above?start:start+limit
  const nearby=taken.filter(b=>b.bottom>low-dy&&b.top<high+dy).sort((a,b)=>a.left-b.left)
  let pos,best=limit
  const rows=above?[Math.min(y1,start),...nearby.map(b=>Math.floor(b.top-dy))]:
    [start,...nearby.map(b=>Math.ceil(b.bottom+dy))]
  for(const cy of rows){
    if(cy<y0||cy>y1||Math.abs(cy-start)>=best)continue
    let left=x0
    function gap(right){
      if(left>right)return
      const cx=Math.min(right,Math.max(left,Math.round(x)))
      const cost=Math.hypot(cx-x,cy-start)
      if(cost<best){best=cost;pos={cx,cy}}
    }
    for(const b of nearby){
      if(cy-dy>=b.bottom||cy+dy<=b.top)continue
      gap(Math.min(x1,Math.floor(b.left-pad)))
      left=Math.max(left,Math.ceil(b.right+pad))
    }
    gap(x1)
    if(!best)break
  }
  if(pos){
    const {cx,cy}=pos
    return {left:cx-half,right:cx+half,top:cy-height/2,bottom:cy+height/2}
  }
}

// Route all leaders underneath the badges in a crowded group.
export function aimMarkers(hud,labels,offset,w,h,taken){
  placeMarkers(hud,labels,offset,w,h,taken)
  paintMarkers(hud,labels)
}

export function placeMarkers(hud,labels,offset,w,h,taken){
  // Reserve space in screen order, then paint in impact order. A closer
  // victim must not take the last free row from one directly behind it.
  const order=labels.length>1?[...labels].sort((a,b)=>a.y-b.y):labels
  for(const label of order)
    label.place=leader(hud,label.x,label.y+offset,label.text,label.color,w,h,taken,true)
}

export function paintMarkers(hud,labels){
  for(const {place,text,color} of labels)if(place)badge(hud,place,text,color)
}

export function aimMarker(hud,x,top,text,color,w,h,taken){
  const place=leader(hud,x,top,text,color,w,h,taken)
  if(place)badge(hud,place,text,color)
}

function leader(hud,x,top,text,color,w,h,taken,alternate=false){
  const half=Math.max(9,Math.ceil(hud.measureText(text).width/2)+5)
  const pos=markerPosition(x,top,half,w,h,taken)||alternate&&markerPosition(x,top,half,w,h,taken,{above:true})
  if(!pos)return
  taken.push(pos)
  const cx=pos.left+half,cy=pos.top+9
  if(Math.hypot(cx-x,cy-top)>12){
    hud.beginPath()
    hud.moveTo(x,top-3)
    hud.lineTo(cx,cy)
    hud.strokeStyle=color
    hud.lineWidth=1.3
    hud.stroke()
  }
  return {cx,cy,half}
}

function badge(hud,{cx,cy,half},text,color){
  hud.beginPath()
  if(hud.roundRect)hud.roundRect(cx-half,cy-9,half*2,18,9)
  else hud.rect(cx-half,cy-9,half*2,18)
  hud.fillStyle='#061a2ef2'
  hud.fill()
  hud.strokeStyle=color
  hud.lineWidth=1.4
  hud.stroke()
  hud.fillStyle=color
  hud.fillText(text,cx,cy)
}
