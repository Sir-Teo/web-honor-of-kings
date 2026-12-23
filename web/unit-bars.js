import {unitBars,unitParts} from './assets/unit-bars.js'
import {outsideLaneShare,outsideCampShare} from './farming.js'
import {guarded,repairing} from './structures.js'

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

// Search vertically at the projected center first. A blocked candidate
// jumps directly to the edge of the obstruction, never pixel by pixel.
// Only try a sideways shift if that could keep the label nearer the unit.
function fit(b,blocks,near,w,h,extra=false){
  const {x,y,left,right,above,below}=b
  const home=Math.max(left,Math.min(w-right,x))
  const slide=extra?128:Math.min(82,Math.max(48,b.width*.76))
  const rise=b.priority===3&&!extra?44:Math.max(92,Math.min(144,b.width*2))
  const low=Math.max(above+1,y-rise)
  const high=Math.min(h-below-1,y+(extra?92:Math.min(72,Math.max(19,b.width*.65))))
  if(left+right>w||low>high||Math.abs(home-x)>slide)return false
  const start=Math.max(low,Math.min(high,y))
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
  function column(cx){
    const cost=Math.abs(cx-x)*1.35
    if(cx<left||cx>w-right||cost>=best||Math.abs(cx-x)>slide)return
    for(const direction of [-1,1]){
      let cy=start
      while(cy>=low&&cy<=high&&cost+Math.abs(cy-y)<best){
        let free=true
        for(const r of near){
          if(cx+right<=r.left||cx-left>=r.right||cy+below<=r.top||cy-above>=r.bottom)continue
          cy=direction<0?r.top-below-1:r.bottom+above+1
          free=false
        }
        if(free){
          best=cost+Math.abs(cy-y)
          b.x=cx
          b.y=cy
          break
        }
      }
    }
  }
  column(home)
  if(best>1)for(const r of near){
    column(r.left-right-1)
    column(r.right+left+1)
  }
  return best<Infinity
}

export function placeUnitBars(units,heroes,occupied,hud,w,h){
  if(!units.length)return
  const blocks=occupied.concat(hud),near=[]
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
    if(!fit(b,all,near,w,h)&&(all===blocks||!fit(b,blocks,near,w,h))){
      // Try the wider search for selected units, structures and bosses
      // even at full health. Their bars also serve as attack targets.
      if(!(b.priority<=1||b.labels||b.timer||b.u.hp<b.u.max)||!fit(b,blocks,near,w,h,true))continue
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
