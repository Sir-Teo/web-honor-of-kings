import {impactCountdown} from './match-clock.js'

// Keep the same width through the final quarter-second and changes of
// source. Start on the side nearest the hero, then try the adjacent gaps.
export function fireSlot(px,py,safe,controls,occupied){
  const width=144,height=44
  const x0=safe.left+width/2+6,x1=safe.right-width/2-6
  const y0=safe.top+height/2+6,y1=safe.bottom-height/2-6
  if(x0>x1||y0>y1)return
  const cx=(x0+x1)/2,cy=(y0+y1)/2,dx=px-cx,dy=py-cy
  const scale=Math.min((x1-cx)/Math.abs(dx||.001),(y1-cy)/Math.abs(dy||.001))
  const edgeX=cx+dx*scale,edgeY=cy+dy*scale
  let best,score=Infinity
  const xs=[edgeX,x0,x1,cx],ys=[edgeY,y0,y1,cy]
  // Clamp to the safe area. Include interior rows when the minimap or
  // the skill wheel fills the edge closest to the player's position.
  for(let y=y0+height;y<y1;y+=height)ys.push(y)
  for(const y of ys)for(const x of xs){
    const cost=(x-edgeX)**2+(y-edgeY)**2
    if(cost>=score)continue
    const left=x-width/2,right=x+width/2,top=y-height/2,bottom=y+height/2
    const overlaps=b=>left<b.right+2&&right>b.left-2&&top<b.bottom+2&&bottom>b.top-2
    if(controls.some(overlaps))continue
    const penalty=occupied.some(overlaps)?width*width:0
    if(cost+penalty>=score)continue
    best={left,right,top,bottom}
    score=cost+penalty
    if(!score)return best
  }
  return best
}

export function drawRemoteFire(ctx,px,py,safe,controls,occupied,flight,tower,t){
  if(!safe)return
  const box=fireSlot(px,py,safe,controls,occupied)
  if(!box)return
  const {left,top}=box
  const name=flight?.name||(tower.d.kind==='tower'?'Tower':'Crystal')
  const detail=flight?name+' shot'+(flight.at!=null?' ~'+impactCountdown(flight.at,t):' incoming'):
    name+' fires in '+impactCountdown(tower.at,t)
  ctx.save()
  ctx.translate(left,top)
  ctx.fillStyle='#24121df2'
  ctx.strokeStyle='#ff8a69'
  ctx.lineWidth=1.5
  ctx.beginPath()
  ctx.roundRect(0,0,144,44,9)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign='left'
  ctx.font='bold 12px HoK'
  ctx.fillStyle='#ffbd95'
  ctx.fillText('Your hero',32,17)
  ctx.fillStyle='#fff'
  ctx.fillText(detail,32,34,107)
  ctx.translate(16,22)
  ctx.rotate(Math.atan2(py-top-22,px-left-16))
  ctx.fillStyle='#ffb17f'
  ctx.beginPath()
  ctx.moveTo(10,0)
  ctx.lineTo(-7,-8)
  ctx.lineTo(-3,0)
  ctx.lineTo(-7,8)
  ctx.fill()
  ctx.restore()
  return box
}
