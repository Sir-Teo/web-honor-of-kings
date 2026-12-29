import {topSlot} from './target-info.js'
import {unitBars,unitParts} from './assets/unit-bars.js'
import {outsideLaneShare,outsideCampShare} from './farming.js'
import {guarded,repairing} from './structures.js'

export const towerLabelHeight=14
export const repairLabelHeight=18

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
  const launched=small&&u.stun>t&&u.launchedUntil>t
  if(!tower&&u.stun>t){
    if(u.buff&&!u.wild?.small)right=Math.max(right,half+27)
    // The airborne icon starts at 146% of 16 px, five pixels above HP.
    else above=Math.max(above,launched?29:23)
  }
  if(u.mark?.until>t&&u.mark.left)below=Math.max(below,h+16)
  const repair=tower&&repairing(u,t)&&!(u.stun>t||u.fortifiedUntil>t)
  if(repair){
    left=Math.max(left,38)
    right=Math.max(right,38)
    above+=repairLabelHeight
  }
  const priority=selection?0:tower||u.boss?1:small&&!u.vanguard?3:2
  return {u,x,y,width,h,scale,style,monster,selection,highlight,guard,threat,bonus,missed,repair,
    left,right,above,below,priority,launched}
}

// The two Punish lines in Battle_Atlas are 16 × 32. Keep the blade
// centered on the damage threshold, including when one hit covers
// the full bar. Its hilt is decorative and never enlarges the tap area.
export function markSmiteBar(b,hit){
  const width=Math.max(8,Math.ceil(b.h/2)+5)
  const edge=Math.min(b.width,b.width*hit.damage/b.u.max)
  // End at the fill edge so a narrow incoming-damage strip stays visible.
  const x=Math.round(edge-b.width/2),y=b.h-2*width
  b.sword={key:hit.lethal?'Battle_punishLine_line2':'Battle_punishLine_line',x,y,width}
  b.left=Math.max(b.left,width/2-x)
  b.right=Math.max(b.right,x+width/2)
  b.above=Math.max(b.above,-y)
  b.below=Math.max(b.below,y+2*width)
  b.priority=0
}

// Keep the strip close to its tower when the camera cuts through one
// side. The shield faces into the field. Its offset belongs to the
// instance, since the shared prefab is also used by the opposite team.
function sidePlate(b,plate,w,h,blocked,drift,lift=0){
  const flip=b.x>w/2&&plate.guard
  const left=flip?plate.right:plate.left,right=flip?plate.left:plate.right
  const {above,below}=plate
  const height=above+below
  const safe={left:Math.max(0,b.x-left-drift-3),right:Math.min(w,b.x+right+drift+3),
    top:Math.max(3,b.y-above),bottom:Math.min(h-3,b.baseY-6,b.y+below+height+8)}
  // A team report just below the tower can cover the bottom of the
  // frame. Try raising it one row if there is no room beneath.
  const fit=area=>topSlot(area,blocked,left+right,height,b.x-left,0,{depth:1})
  // With the obstacles reflected vertically, the first slot is
  // the closest clear row at or above the original anchor.
  const slot=lift?fit({...safe,top:Math.max(-h+3,-b.y-below),bottom:-Math.max(3,b.y-above-lift)}):
    fit(safe)||fit({...safe,top:Math.max(3,safe.top-height)})||
    // An effect badge can leave the compact frame a few pixels short
    // of the row beside the signal buttons. Stay above the tower base.
    (plate!==b&&safe.bottom<b.baseY-6&&fit({...safe,bottom:Math.min(h-3,b.baseY-6)}))
  if(!slot)return false
  const x=slot.left+left
  const guard=flip?[-plate.guard[0],plate.guard[1],plate.guard[2]]:plate.guard
  Object.assign(b,plate,{x,y:lift?-slot.top-below:slot.top+above,timerX:x,left,right,guard})
  return true
}

// Keep a visible tower's strip, shield and Disrupt timers together.
// Leave the anchor alone if the group cannot fit near its tower.
export function fitTowerBar(game,b,w,h,controls,occupied,spare){
  const {x,y,baseY,labels,labelHalf=0,core}=b
  if(!(baseY>0&&baseY<=h))return
  const outside=x<0||x>w
  if(outside&&(!b.body||b.body.left>=w||b.body.right<=0))return
  const edge=x-b.left<2||x+b.right>w-2
  const covered=a=>a.left<x+b.right&&a.right>x-b.left&&a.top<y+b.below&&a.bottom>y-b.above
  // A live Disrupt timer must also clear nearby hero health bars.
  const overlap=controls.some(covered)||labels&&occupied.some(covered)
  if(!edge&&y-b.above>=2&&!overlap)return
  const blocked=controls.concat(occupied)
  const extra=labels?labels.length*towerLabelHeight+3:0
  function compact(){
    const small=unitBar(game,b.u,x,y,.32,b.width,b.selection,b.threat)
    small.above+=extra
    small.left=Math.max(small.left,labelHalf)
    small.right=Math.max(small.right,labelHalf)
    return small
  }
  // Touch controls can cover the fill even far below the score.
  // At a clipped edge allow up to one tower height of clearance,
  // only while the tower itself still projects into the viewport.
  if(y-b.above>h*.22){
    const row=labels?Math.max(40,b.above+b.below+3):40
    const lift=edge?Math.min(80,baseY-y):row
    if(overlap&&!b.timer&&lift>0){
      const reverse=blocked.map(a=>({left:a.left,right:a.right,top:-a.bottom,bottom:-a.top}))
      const fit=plate=>sidePlate(b,plate,w,h,reverse,edge?plate.left+plate.right:plate.width*.4,lift)
      if(!outside&&fit(b))return
      if((outside||b.scale>.32)&&fit(compact()))return
    }
    if(!edge&&!labels)return
  }
  if(edge&&!b.timer){
    const avoids=core?blocked.concat(core):blocked
    if(sidePlate(b,b,w,h,avoids,b.width*.4))return
    const small=compact()
    if(sidePlate(b,small,w,h,avoids,small.left+small.right))return
    if(outside||y-b.above>h*.22)return
  }
  function place(plate){
    const {left,right,above,below}=plate
    const drift=plate.width*.4
    const safe={left:Math.max(0,x-left-drift-3),right:Math.min(w,x+right+drift+3),
      top:Math.max(3,y-above,(core?.bottom??0)+3-extra),bottom:baseY-6}
    const slot=topSlot(safe,blocked,left+right,above+below,x-left,0,{depth:1})
    if(!slot)return false
    const center=slot.left+left
    let timerX=center
    // The emitter can sit beside the text even when the HP bar has
    // room below it. Slide just the text clear of its projected rim.
    if(labels&&core&&slot.top<core.bottom+3&&slot.top+extra>core.top-3){
      timerX=center<=(core.left+core.right)/2?Math.min(center,core.left-labelHalf-3):
        Math.max(center,core.right+labelHalf+3)
      if(Math.abs(timerX-center)>plate.width*.75||timerX-labelHalf<2||timerX+labelHalf>w-2||
        blocked.some(a=>a.top<slot.top+extra&&a.bottom>slot.top&&
          a.left<timerX+labelHalf&&a.right>timerX-labelHalf))return false
    }
    Object.assign(b,plate,{x:center,y:slot.top+above,timerX,
      left:Math.max(left,center-timerX+labelHalf),right:Math.max(right,timerX-center+labelHalf)})
    return true
  }
  if(place(b))return
  const small=compact()
  if(b.scale>.32&&place(small))return
  // The score and Cancel can leave less than one row below the
  // emitter. Fit the compact frame beside it, with the guard outside.
  if(!core||b.repair||b.timer||baseY<=core.top)return
  const avoids=blocked.filter(a=>a!==spare)
  avoids.push(core)
  const {above,below,width}=small
  const top=Math.max(3,core.top)
  function beside(left,right,guard,edge=w){
    const safe={left:Math.max(0,x-width-left),right:Math.min(edge,x+width+right),
      top,bottom:baseY-6}
    const slot=topSlot(safe,avoids,left+right,above+below,x-left,0,{depth:1})
    if(!slot)return false
    Object.assign(b,small,{x:slot.left+left,y:slot.top+above,left,right,guard})
    return true
  }
  const {left,right,guard}=small
  const flipped=guard&&[-guard[0],guard[1],guard[2]]
  // Leave half a shield of clearance by the emitter so starting a
  // drag doesn't flip the shield or move the strip across the tower.
  if(spare&&x>=spare.left&&x<=spare.right&&
     beside(right,left,flipped,core.left-(above+below)/2))return
  if(beside(left,right,guard)||guard&&beside(right,left,flipped))return
  // A live alert can fill the entire space above a short tower.
  // Try one row just below its feet, still centered over the tower.
  const height=above+below,drift=width/4
  function beneath(left,right,shield){
    const safe={left:Math.max(0,x-left-drift),right:Math.min(w,x+right+drift),
      top:baseY+6,bottom:Math.min(h-3,baseY+height*2)}
    const slot=topSlot(safe,blocked,left+right,height,x-left,0,{depth:1})
    if(!slot)return false
    Object.assign(b,small,{x:slot.left+left,y:slot.top+above,left,right,guard:shield})
    return true
  }
  // Timers can extend below the team signal column into the portrait
  // row. Keep the shield on the field side when that saves the group.
  if(labels&&flipped&&x>w/2&&beneath(right,left,flipped))return
  if(!beneath(left,right,guard)&&labels&&flipped&&x<=w/2)beneath(right,left,flipped)
}

// Tall bosses and crystals can project bars above the screen even with
// their feet near the center. Keep the full label below the top HUD,
// but never pull a bar back in from a pit beyond the camera.
export function fitBossBar(b,baseY,w,h,controls,strip){
  if(b.x<0||b.x>w||baseY<=0||baseY>h)return
  // On short phones the effects row can extend below the top HUD.
  // Use its measured edge only over the part of the bar it covers.
  const effects=b.u.boss&&strip&&strip.right>b.x-b.left&&strip.left<b.x+b.right
  let top=effects?strip.bottom:3
  if(b.y-b.above>Math.max(top,h*.22))return
  for(const box of controls){
    if(box.bottom>h*.22||box.right<=b.x-b.left||box.left>=b.x+b.right)continue
    top=Math.max(top,box.bottom+3)
  }
  const limit=baseY-b.below-16
  if(limit<b.above+3)return
  b.y=Math.max(b.y,Math.min(limit,top+b.above))
  if(b.u.kind!=='base')return
  // Allow a small sideways offset for the guard icon beside the signal
  // buttons. Keep the crystal underneath the central part of its bar.
  let left=b.left+2,right=w-b.right-2
  for(const box of controls){
    if(box.top>=b.y+b.below||box.bottom<=b.y-b.above)continue
    if(box.left>b.x)right=Math.min(right,box.left-b.right-2)
    if(box.right<b.x)left=Math.max(left,box.right+b.left+2)
  }
  const x=Math.max(left,Math.min(right,b.x))
  if(left<=right&&Math.abs(x-b.x)<=b.width*.4)b.x=x
}

// A screen edge or team message can cut off a camp name. Keep HP
// over its own bar, even when only the number fits beside the message.
export function campLabelX(b,half,w,controls){
  const bottom=b.y-b.above,top=bottom-16
  let left=Math.max(half,b.x-b.width/2+half),right=Math.min(w-half,b.x+b.width/2-half)
  let blocked=b.x-half<0||b.x+half>w
  for(const box of controls){
    if(box.top>=bottom||box.bottom<=top)continue
    if(box.right>b.x-half&&box.left<b.x+half)blocked=true
    if((box.left+box.right)/2<b.x)left=Math.max(left,box.right+half)
    else right=Math.min(right,box.left-half)
  }
  if(!blocked)return b.x
  if(left<=right)return Math.max(left,Math.min(right,b.x))
}

// A long monster name can run through a hero's head or the aim ring.
// Slide just the caption. Keep its center at most half a text width
// from the anchor so it still points to the same health strip.
export function fitCampCaptions(units,heroes,occupied,controls,w,pit,landing){
  let blocks
  for(const b of units){
    if(!b.bounds||!b.campHalf)continue
    const {x,bounds,campHalf:half}=b
    const home=b.labelX??x,top=bounds.top,bottom=top+16
    const covers=box=>box&&box.left<home+half&&box.right>home-half&&box.top<bottom&&box.bottom>top
    if(!covers(pit)&&!covers(landing)&&!heroes.some(a=>covers(a.campBody)))continue
    if(!blocks){
      blocks=occupied.concat(controls)
      for(const a of heroes)if(a.campBody)blocks.push(a.campBody)
      if(pit)blocks.push(pit)
      if(landing)blocks.push(landing)
    }
    const safe={top,bottom,left:Math.max(0,x-2*half-2),right:Math.min(w,x+2*half+2)}
    const slot=topSlot(safe,blocks.filter(box=>box!==bounds),2*half,16,home-half,0,{gap:2})
    if(!slot)continue
    b.labelX=slot.left+half
    blocks.push(slot)
    occupied.push(slot)
  }
}

// Minion, monster and tower bars stay above their own unit. Hero bars are
// painted later, so they cover these where they cross.
export function placeUnitBars(units,occupied,w,h){
  // If there is no spare row, paint the last-hit fill over another
  // ordinary strip. Keep locks and objectives on their usual layers.
  units.sort((a,b)=>b.priority-a.priority||(a.priority===3?Number(!!a.finish)-Number(!!b.finish):0))
  for(const b of units){
    b.bounds=null
    if(b.baseY!=null&&b.body&&(b.body.left>=w||b.body.right<=0))continue
    if(b.x+b.right<0||b.x-b.left>w||b.y+b.below<0||b.y-b.above>h)continue
    b.bounds={left:b.x-b.left,right:b.x+b.right,top:b.y-b.above,bottom:b.y+b.below}
    occupied.push(b.bounds)
  }
}
