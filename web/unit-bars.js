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
  const resisting=(u.tempest||u.campArrival)&&u.indomitable>t
  if(!tower&&(u.stun>t||resisting)){
    // Put entrance protection opposite the current-target warning.
    if(resisting&&u.campArrival){
      left=Math.max(left,half+28)
      above=Math.max(above,12)
      below=Math.max(below,h+10)
    }else if(u.buff&&!u.wild?.small)right=Math.max(right,half+27)
    // The airborne icon starts at 146% of 16 px, five pixels above HP.
    else above=Math.max(above,launched||resisting?29:23)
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
    left,right,above,below,priority,launched,resisting,stripRight:right}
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
  const crowded=occupied.some(covered)
  const overlap=controls.some(covered)||labels&&crowded
  const stack=!edge&&core&&crowded&&!b.timer&&!b.repair
  const clear=!edge&&y-b.above>=2&&!overlap
  if(clear&&!stack)return
  const blocked=controls.concat(occupied)
  const extra=labels?labels.length*towerLabelHeight+3:0
  function compact(scale=.32){
    const small=unitBar(game,b.u,x,y,scale,b.width,b.selection,b.threat)
    small.above+=extra
    small.left=Math.max(small.left,labelHalf)
    small.right=Math.max(small.right,labelHalf)
    return small
  }
  // Keep the same row over a hero as Disrupt counts down. Only
  // shrink the frame by the space missing under the score.
  if(stack){
    let bottom=y+b.below,top=3
    for(const a of occupied)if(covered(a))bottom=Math.min(bottom,a.top-1)
    for(const a of blocked)if(a.left<x+b.right&&a.right>x-b.left&&a.top<bottom)top=Math.max(top,a.bottom+1)
    const room=bottom-top-extra
    const scale=Math.min(b.scale,room/b.style.frame[1])
    if(scale>=.32){
      const plate=scale<b.scale?compact(scale):b
      const row=bottom-plate.below
      if(row>=top+plate.above-1e-6&&y-row<=Math.min(60,baseY-y)){
        Object.assign(b,plate,{y:row})
        return
      }
    }
  }
  if(clear)return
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

// A hero can stand directly over its attacker. Fit the strip and its
// warning together, then fit the caption above them. Keep the visible
// bar's x/y as the tap anchor and the existing bounds object live.
export function fitCampThreats(units,heroes,occupied,controls,w,h){
  for(const b of units){
    if(!b.u.buff||b.u.boss||!b.bounds||b.sword||b.timer||b.reset||b.smiteLabel)continue
    // The Falcon and Sprite have no basic attack icon. Their selectable
    // strips still need to clear the player's HP and level badge.
    if(!b.threat&&!b.u.sideObjective)continue
    const {x,y,bounds,campHalf:half,width}=b
    const top=bounds.top+(half?16:0)
    const plain=width/2+(b.resisting?28:4),marked=b.threat?width/2+26:Math.max(plain,b.stripRight)
    if(!heroes.some(({bounds:a})=>a&&a.left<x+marked&&a.right>x-plain&&
      a.top<bounds.bottom&&a.bottom>top))continue
    const blocks=occupied.filter(o=>o!==bounds).concat(controls)
    for(const a of heroes)if(a.campBody)blocks.push(a.campBody)
    const fixed=blocks.map(o=>({left:o.left,right:o.right,top:-o.bottom,bottom:-o.top}))
    let best
    for(const flip of b.threat?[false,true]:[false]){
      const left=flip?marked:plain,right=flip?plain:marked
      const drift=b.threat?width/2+50:width/2
      const safe={left:Math.max(0,x-drift-left-1),right:Math.min(w,x+drift+right+1),
        top:-Math.min(h-2,bounds.bottom),bottom:-Math.max(2+(half?16:0),top-44)}
      const slot=topSlot(safe,fixed,left+right,bounds.bottom-top,x-left,0,{gap:1,depth:1})
      if(!slot)continue
      const cx=slot.left+left,cy=-slot.top-b.below
      const cost=Math.abs(cx-x)+Math.abs(cy-y)
      if(best&&cost>=best.cost)continue
      let labelX
      if(half){
        const area={left:Math.max(0,cx-1.5*half-1),right:Math.min(w,cx+1.5*half+1),
          top:cy-b.above,bottom:cy-b.above+16}
        // The measured caption already includes three pixels of padding.
        const label=topSlot(area,blocks,2*half,16,cx-half,0,{gap:0})
        if(!label)continue
        labelX=label.left+half
      }
      best={cx,cy,flip,cost,labelX,left:half?Math.min(slot.left,labelX-half):slot.left,
        right:half?Math.max(slot.right,labelX+half):slot.right}
    }
    if(!best)continue
    const {cx,cy,flip,labelX,left,right}=best
    Object.assign(b,{x:cx,y:cy,threatLeft:flip,labelX})
    Object.assign(bounds,{left,right,top:cy-b.above,bottom:cy+b.below})
  }
}

// A caption can cover a hero's head, status count or aim ring even
// when both HP strips are clear. Prefer a short slide above its bar.
export function fitCampCaptions(units,heroes,occupied,controls,w,pit,landing,h=Infinity){
  let blocks
  for(const b of units){
    if(!b.bounds||!b.campHalf)continue
    const {x,bounds,campHalf:half}=b
    const home=b.labelX??x,top=bounds.top,bottom=top+16
    const covers=box=>box&&box.left<home+half&&box.right>home-half&&box.top<bottom&&box.bottom>top
    const overHero=heroes.some(a=>covers(a.bounds))
    if(!overHero&&!covers(pit)&&!covers(landing)&&!heroes.some(a=>covers(a.campBody)))continue
    if(!blocks){
      blocks=occupied.concat(controls)
      for(const a of heroes)if(a.campBody)blocks.push(a.campBody)
      if(pit)blocks.push(pit)
      if(landing)blocks.push(landing)
    }
    const safe={top,bottom,left:Math.max(0,x-2*half-2),right:Math.min(w,x+2*half+2)}
    let slot=topSlot(safe,blocks.filter(box=>box!==bounds),2*half,16,home-half,0,{gap:2})
    // The entire row above the monster can be occupied by the player's
    // health and stacks. Try immediately beside the bar and warning.
    if(!slot&&overHero&&!b.timer&&b.h){
      const y=b.y+b.h/2-8
      const side={left:Math.max(0,bounds.left-2*half-4),right:Math.min(w,bounds.right+2*half+4),
        top:y,bottom:y+16}
      if(y>=0&&side.bottom<=h)slot=topSlot(side,blocks,2*half,16,home-half,0,{gap:2})
      if(slot)b.labelY=y+12
    }
    // At a corner the shop can block the only side slot. Lift a side
    // objective's whole strip so its caption and tap target stay together.
    if(!slot&&overHero&&b.u?.sideObjective&&!b.timer){
      const fixed=blocks.filter(o=>o!==bounds).map(o=>({left:o.left,right:o.right,top:-o.bottom,bottom:-o.top}))
      const drift=b.width/2+2
      const area={left:Math.max(0,bounds.left-drift),right:Math.min(w,bounds.right+drift),
        top:-bounds.bottom,bottom:-Math.max(2,top-60)}
      const raised=topSlot(area,fixed,bounds.right-bounds.left,bounds.bottom-top,bounds.left,0,{gap:2,depth:1})
      if(raised){
        const dx=raised.left-bounds.left
        b.x+=dx
        if(b.labelX!=null)b.labelX+=dx
        b.y-=bounds.bottom+raised.top
        bounds.left=raised.left
        bounds.right=raised.right
        bounds.top=-raised.bottom
        bounds.bottom=-raised.top
      }
    }
    if(!slot)continue
    b.labelX=slot.left+half
    blocks.push(slot)
    occupied.push(slot)
  }
}

// The regular row is blocked. Keep the soldier under the HP strip
// while looking to either side, taking the full badge with it.
export function fitWaveBar(b,own,blocks,heroes,w,h,limit,covered){
  const {x,y,width,above,below,laneBody}=b
  if(x<0||x>w||y>=h)return
  const drift=width/2
  const bottom=Math.min(h-2,Math.max(y+below,Math.min(y+below+8,laneBody.top)))
  // Reflect the obstacles vertically so topSlot searches upwards.
  const fixed=[],reachX=drift+Math.max(b.left,b.right)+1
  for(const o of blocks){
    if(o===own||o.top>bottom+1||o.right<x-reachX||o.left>x+reachX)continue
    fixed.push({left:o.left,right:o.right,top:-o.bottom,bottom:-o.top})
  }
  function find(lift,flip=false){
    const left=flip?own.right-x:x-own.left,right=own.right-own.left-left
    const safe={left:Math.max(1,x-left-drift-1),right:Math.min(w-1,x+right+drift+1),
      top:-bottom,bottom:Math.min(-2,lift-y+above)}
    const slot=topSlot(safe,fixed,left+right,above+below,x-left,0,{gap:1,depth:1})
    if(slot)return {x:slot.left+left,y:-slot.top-below,left:slot.left,right:slot.right,bottom:-slot.top,flip}
  }
  const fit=lift=>find(lift)||(b.threat&&!b.bonus&&find(lift,true))
  const row=fit(limit)
  if(row||!covered)return row

  // The front rank can be just under a hero's resource strip. Fit
  // the exact tap box in the gap above the soldier's head before
  // trying a second row higher up. Leave room for the full highlight.
  if(!b.highlight&&(above+below<=16||b.threat&&!b.bonus)){
    const half=drift+1
    const safe={left:Math.max(2,x-half*2),right:Math.min(w-2,x+half*2),
      top:y-2,bottom:Math.min(laneBody.y-4,h-2)}
    const near=blocks.filter(o=>o!==own&&o.top<safe.bottom&&o.bottom>safe.top&&!heroes.some(a=>o===a.body))
    // The level banner overhangs the end of the mana bar. Below
    // the banner only the actual hero tap area blocks this strip.
    if(covered.levelBanner&&!covered.compact&&!covered.rightLevel&&!covered.casting&&
       !(covered.attribute?.right>0)&&safe.top>=Math.round(covered.y)-2){
      const i=near.indexOf(covered.bounds)
      const edge=Math.round(covered.x-93*covered.heroScale)+190*covered.heroScale
      if(i>=0)near[i]={...covered.bounds,right:Math.ceil(edge)+1}
    }
    const preferred=b.threat?(x>covered.x?safe.right:safe.left):x-half
    const slot=topSlot(safe,near,half*2,b.h+4,preferred,0,{gap:0,depth:1})
    if(slot){
      const center=slot.left+half,rowY=slot.top+2
      if(!b.threat)return {...slot,x:center,y:rowY}
      // The 13px arrow may fit beside a neighboring bar even when the
      // whole badge rectangle would be too tall for the gap.
      const top=rowY+b.h/2-7,bottom=top+14
      for(const flip of [false,true]){
        const left=flip?slot.left-17:slot.right+4,right=left+13
        if(left<2||right>w-2||top<2||bottom>h-2||blocks.some(o=>o!==own&&
          left<o.right&&right>o.left&&top<o.bottom&&bottom>o.top))continue
        b.above=Math.max(2,rowY-top)
        b.below=Math.max(b.h+2,bottom-rowY)
        return {x:center,y:rowY,left:Math.min(left,slot.left),right:Math.max(right,slot.right),bottom,flip}
      }
    }
  }
  const reach=Math.min(76,width*2+12)
  if(reach>limit)return fit(reach)
}

// Hero bars paint last. Keep the final placement and tap area together.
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
