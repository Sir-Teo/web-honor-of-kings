import {unitBars,unitParts} from './assets/unit-bars.js'
import {outsideLaneShare,outsideCampShare} from './farming.js'
import {guarded,repairing} from './structures.js'

export const towerLabelHeight=14

// Measure the complete group, including indicators drawn outside the
// clickable strip. The atlas and the layout use the same pixel scale.
export function unitBar(game,u,x,y,scale,width,selection,threat){
  const {time:t,player}=game
  const small=u.kind==='minion'
  const kind=small?u.vanguard?'vanguard':u.super?'super':'soldier':u.kind
  const style=unitBars[kind]
  const tower=!!style?.guard
  const monster=u.boss?'dragon':u.buff&&!u.wild?'bigmonster':'monster'
  if(style)width=scale*style.width
  const h=style?scale*style.height:u.boss?10:monster==='bigmonster'?8:6
  const highlight=selection&&style&&unitParts[kind+(selection==='Battle_bgHp_Select'?'-select':'-lock')]
  const missed=!threat&&!tower&&(small?outsideLaneShare(game,u):outsideCampShare(game,u))
  const bonus=small&&u.team!==player.team&&!missed&&game.settings.lastHitHints!==false&&u.reward?.bonus
  const guard=tower&&guarded(game,u)?style.guard:null
  const half=width/2
  let left=half+3,right=half+3,above=3,below=h+3
  if(style){
    left=right=Math.max(left,style.frame[0]*scale/2)
    above=Math.max(above,style.top*scale)
    below=Math.max(below,(style.frame[1]-style.top)*scale)
  }else{
    below=h+6
    if(selection){
      left=right=half+4
      above=4
    }
  }
  if(highlight){
    left=right=Math.max(left,highlight[2]*scale/2)
    above=Math.max(above,(highlight[3]*scale-h)/2)
    below=Math.max(below,(highlight[3]*scale+h)/2)
  }
  if(guard){
    const [dx,dy,diameter]=guard
    right=Math.max(right,(dx+diameter/2)*scale)
    above=Math.max(above,(diameter/2-dy)*scale)
    below=Math.max(below,(diameter/2+dy)*scale)
  }
  if(bonus)left=Math.max(left,half+24)
  if(threat||missed||bonus){
    if(threat||missed)right=Math.max(right,half+(missed?36:26))
    above=Math.max(above,11)
    below=Math.max(below,h+(missed?18:11))
  }
  if(!tower&&u.stun>t){
    if(u.buff&&!u.wild?.small)right=Math.max(right,half+27)
    else above=Math.max(above,23)
  }
  if(u.mark?.until>t&&u.mark.left)below=Math.max(below,h+16)
  const repair=tower&&repairing(u,t)&&!(u.stun>t||u.fortifiedUntil>t)
  if(repair){
    left=Math.max(left,38)
    right=Math.max(right,38)
    above+=18
  }
  const priority=selection?0:tower||u.boss?1:small&&!u.vanguard?3:2
  return {u,x,y,width,h,scale,style,monster,selection,highlight,guard,threat,bonus,missed,repair,
    left,right,above,below,priority}
}

// When a wave passes directly behind a hero, leave room for the wave
// below the hero's frame. Fade this space out as the wave moves away.
export function clearWave(heroes,units){
  if(units.length<2)return
  for(const hero of heroes){
    const k=Math.max(.32,hero.width/186),bottom=hero.y+43*k+2
    const row=8*k+7
    let overlap=0
    for(const b of units){
      if(b.u.kind!=='minion'||b.u.vanguard)continue
      const dx=Math.abs(b.x-hero.x)
      const dy=Math.abs(b.y-(bottom-row*1.5))
      overlap+=Math.max(0,Math.min(1,(149*k-dx)/b.width,2-dy/row))
    }
    hero.y-=Math.min(2.75,Math.max(0,overlap-1))*row
  }
}

// Prefer the previous offset when two openings are similarly close.
// Cap the penalty so a retreating wave cannot strand a bar far away.
function shiftCost(b,x,y){
  if(b.followX==null)return 0
  return Math.min(64,.85*(Math.abs(x-b.followX)+Math.abs(y-b.followY)))
}

// Search vertically at the projected center first. A blocked candidate
// jumps directly to the edge of the obstruction, never pixel by pixel.
// Only try a sideways shift if that could keep the label nearer the unit.
function fit(b,blocks,near,columnBlocks,w,h,extra=false){
  const {x,y,left,right,above,below}=b
  const home=Math.max(left,Math.min(w-right,x))
  const slide=extra?128:Math.min(82,Math.max(48,b.width*.76))
  const rise=b.priority===3&&!extra?44:Math.max(92,Math.min(144,b.width*2))
  const low=Math.max(above+1,y-rise)
  // In a packed portrait fight the only clear row may be below the
  // heroes. Apply the fallback distance to the top of the timer stack.
  const drop=extra?92+towerLabelHeight*(b.labels?.length??0):Math.min(72,Math.max(19,b.width*.65))
  const high=Math.min(h-below-1,y+drop)
  if(left+right>w||low>high||Math.abs(home-x)>slide)return false
  const start=Math.max(low,Math.min(high,y))
  // The footprint already includes padding. A moving stack can lose a
  // row if every refit needs another full pixel on both sides.
  const gap=b.previous ? .25 : 1
  near.length=0
  let clear=true
  const {tryX,tryY}=b
  let reuse=tryX>=left&&tryX<=w-right&&Math.abs(tryX-x)<=slide&&tryY>=low&&tryY<=high
  for(const r of blocks){
    if(r.left>=x+right+slide||r.right<=x-left-slide||r.bottom<=low-above||r.top>=high+below)continue
    if(home+right>r.left&&home-left<r.right&&start+below>r.top&&start-above<r.bottom)clear=false
    if(reuse&&tryX+right>r.left&&tryX-left<r.right&&tryY+below>r.top&&tryY-above<r.bottom)reuse=false
    near.push(r)
  }
  if(clear||reuse){
    b.x=clear?home:tryX
    b.y=clear?start:tryY
    return true
  }
  if(b.layout){
    b.layout.originX=x
    b.layout.originY=y
    b.layout.solved=b.layout.time
  }
  let best=Infinity
  const startCost=Math.abs(start-y)
  const {followX}=b
  function choose(cx,cy,cost){
    cost+=shiftCost(b,cx,cy)
    if(cost>=best)return
    best=cost
    b.x=cx
    b.y=cy
  }
  function column(cx){
    const cost=Math.abs(cx-x)*1.35
    if(cx<left||cx>w-right||cost+startCost>=best||Math.abs(cx-x)>slide)return
    // Both searches start at the same height. Test the horizontal
    // footprint once and take the first step in both directions.
    let count=0,up=start,down=start
    for(const r of near){
      if(cx+right<=r.left||cx-left>=r.right)continue
      columnBlocks[count++]=r
      if(up+below>r.top&&up-above<r.bottom)up=r.top-below-gap
      if(down+below>r.top&&down-above<r.bottom)down=r.bottom+above+gap
    }
    if(up===start){
      choose(cx,start,cost+startCost)
      return
    }
    // An earlier block can obstruct a later landing. Keep the original
    // order and prefer the upper position when the distances tie.
    for(const direction of [-1,1]){
      let cy=direction<0?up:down
      while(cy>=low&&cy<=high&&cost+Math.abs(cy-y)<best){
        const before=cy
        for(let i=0;i<count;i++){
          const r=columnBlocks[i]
          if(cy+below<=r.top||cy-above>=r.bottom)continue
          cy=direction<0?r.top-below-gap:r.bottom+above+gap
        }
        if(cy===before){
          choose(cx,cy,cost+Math.abs(cy-y))
          break
        }
      }
    }
  }
  column(home)
  if(followX!=null&&home!==followX)column(followX)
  if(best>1)for(const r of near){
    column(r.left-right-gap)
    column(r.right+left+gap)
  }
  return best<Infinity
}

// A shield can make the tower wider than the lane beside the hero
// stack. Shrink only the artwork if that keeps the text near the tower.
function fitTower(b,blocks,near,columns,w,h){
  const {x,y}=b
  const full=fit(b,blocks,near,columns,w,h,true)
  if(!b.labelHalf||b.scale<=.3||b.timer)return full
  const distance=p=>Math.abs(p.x-x)+Math.abs(p.y-y)+shiftCost(b,p.x,p.y)
  if(full&&distance(b)<4*towerLabelHeight)return true
  const ratio=.3/b.scale,rows=towerLabelHeight*b.labels.length+3
  const width=b.width*ratio,half=Math.max(b.labelHalf,width/2+3)
  const compact={...b,x,y,scale:.3,width,h:b.h*ratio,
    left:Math.max(half,b.left*ratio),right:Math.max(half,b.right*ratio),
    above:rows+(b.above-rows)*ratio,below:b.below*ratio}
  if(!fit(compact,blocks,near,columns,w,h,true))return full
  if(!full||distance(compact)+towerLabelHeight<distance(b))Object.assign(b,compact)
  return true
}

// When a timer expires, the full-width tower can fit above a hero
// again. Follow the camera immediately, but ease the extra correction
// only through clear space. The whole frame and timers move together.
function slideTower(b,blocks,w,h){
  const {followX,followY,slide}=b
  if(followX==null)return
  const dx=b.x-followX,dy=b.y-followY
  const distance=Math.hypot(dx,dy)
  if(distance<=slide)return
  function move(x,y){
    const l=x-b.left,r=x+b.right,t=y-b.above,d=y+b.below
    if(l<0||r>w||t<0||d>h)return false
    for(const box of blocks)if(l<box.right&&r>box.left&&t<box.bottom&&d>box.top)return false
    b.x=x
    b.y=y
    // A partial step isn't a completed placement. Refit next frame
    // instead of reusing it for the next few stationary ticks.
    b.layout.solved=-Infinity
    return true
  }
  const x=followX+dx*slide/distance,y=followY+dy*slide/distance
  if(move(x,y))return
  // A wider frame can already cross the corner of a neighboring bar.
  const stride=slide*1.5
  if(Math.abs(dy)<=stride&&move(x,b.y))return
  if(Math.abs(dx)<=stride)move(b.x,y)
}

export function placeUnitBars(units,heroes,occupied,hud,w,h){
  if(!units.length)return
  const blocks=occupied.concat(hud),near=[],columnBlocks=[]
  const bodies=[]
  for(const hero of heroes)if(hero.body)bodies.push(hero.body)
  for(const b of units)if(b.core)bodies.push(b.core)
  const all=bodies.length?blocks.concat(bodies):blocks
  units.sort((a,b)=>a.priority-b.priority)
  for(const b of units){
    b.bounds=null
    if(b.layout)b.layout.x=null
    // Keep bars that leave the camera from being pulled back over the HUD.
    if(b.x+b.right<0||b.x-b.left>w||b.y+b.below<0||b.y-b.above>h)continue
    // Search the full area around a tower before letting the bar
    // cross a hero. Alternating between narrow and wide searches can
    // otherwise flip it across the fight as the camera moves.
    if(b.style?.guard){
      if(!fitTower(b,all,near,columnBlocks,w,h)&&
         (all===blocks||!fitTower(b,blocks,near,columnBlocks,w,h)))continue
      if(b.layout)slideTower(b,all,w,h)
    }else if(!fit(b,all,near,columnBlocks,w,h)&&(all===blocks||!fit(b,blocks,near,columnBlocks,w,h))){
      // Give selected units and bosses a wider search even at full
      // health. Their bars also serve as attack targets.
      if(!(b.priority<=1||b.timer||b.u.hp<b.u.max)||!fit(b,blocks,near,columnBlocks,w,h,true))continue
    }
    b.bounds={left:b.x-b.left,right:b.x+b.right,top:b.y-b.above,bottom:b.y+b.below}
    if(b.layout){
      b.layout.x=b.x
      b.layout.y=b.y
    }
    occupied.push(b.bounds)
    blocks.push(b.bounds)
    if(all!==blocks)all.push(b.bounds)
  }
}
