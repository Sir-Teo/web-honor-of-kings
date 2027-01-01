import {topSlot} from './target-info.js'
import {timerHalfWidth,timerHeight} from './charge-timer.js'
import {healthSegments,unitFillWidth} from './health.js'
import {fitWaveBar} from './unit-bars.js'

// Only a streaming hero in flight can move its portrait away from
// the ground marker. Keep the face close to the projected leap, even
// if a control banner leaves no room for a smaller version of it.
export function leapPortrait(x,y,r,blocks,w,h){
  const home={left:x-r,top:y-r,right:x+r,bottom:y+r,width:2*r}
  if(!blocks.some(b=>crosses(home,b)))return home
  for(const size of [2*r,1.5*r,1.1*r]){
    const reach=1.5*r+size/2+2
    const safe={left:Math.max(0,x-reach),right:Math.min(w,x+reach),
      top:Math.max(2,y-r-size/2),bottom:Math.min(h-2,y+r+size/2)}
    const slot=topSlot(safe,blocks,size,size,x-size/2,0,{gap:2,depth:1})
    if(slot)return slot
  }
  return home
}

// Keep the horizontal anchor. Try the closest complete row, stepping
// just above each obstruction. Never clamp a distant bar into the HUD.
function above(x,y,left,right,up,down,blocks,w,limit,own,ignoreNames=false,pad=1){
  const l=Math.floor(x-left)-1,r=Math.ceil(x+right)+1
  if(l<2||r>w-2)return
  for(let row=Math.round(y);y-row<=limit;){
    const top=Math.floor(row-up)-pad,bottom=Math.ceil(row+down)+pad
    if(top<2)return
    let next=row
    for(const b of blocks){
      const edge=ignoreNames?b.barTop??b.top:b.top
      if(b===own||b.right<=l||b.left>=r||b.bottom<=top||edge>=bottom)continue
      next=Math.min(next,pad?Math.floor(edge-down-2):Math.floor(edge)-Math.ceil(down))
    }
    if(next===row)return {left:l,right:r,top,bottom,y:row}
    row=next
  }
}

// A close fight can leave room for the bar, but no row for its HP
// number. Reserve a side caption even before the first tap. Measure
// the atlas selection frame from the same rounded origin as drawHealth.
function inlineLift(bar,blocks,w,edge,width=66){
  // Beside the player, a caption to the right would force this strip
  // onto the row reserved for the ally. Step down a size instead.
  const sides=edge==null?[true,false]:[true]
  for(const k of edge==null?[.32,.30,.25]:[.32,.30,.28,.25]){
    const left=Math.ceil(56*k),right=Math.ceil(203*k)
    const start=edge==null?Math.round(bar.x-93*k):Math.floor(edge)-right-2
    const center=edge==null?bar.x:start+93*k
    if(center>bar.x||bar.x-center>44)continue
    for(const before of sides){
      const caption={left:before?-left-width-2:right+2,width}
      const row=above(start,Math.round(bar.y),before?left+width+2:left,before?right:right+width+2,
        22*k,48*k,blocks,w,edge==null?48:10,bar.bounds,true,0)
      if(row)return {bar,row,center,k,caption}
    }
  }
}

function crosses(a,b,gap=0){
  return a.right>b.left+gap&&a.left<b.right-gap&&a.bottom>b.top+gap&&a.top<b.bottom-gap
}

// A close fight can hide the ends of two enemy strips behind the
// player. Fit their inset lock captions side by side, keeping both
// tap centers within one dial radius of their original anchors.
function pairedLifts(pair,blocks,w){
  const [a,b]=pair.sort((a,b)=>a.x-b.x)
  const gap=82 // 48 px before the center, 32 after, plus both margins
  if(b.x-a.x>=98)return
  const first=Math.round(Math.min(a.x,(a.x+b.x-gap)/2))
  const second=Math.max(first+gap,Math.round(b.x))
  if(a.x-first>10||second-b.x>10)return
  const fixed=blocks.filter(o=>o!==a.bounds&&o!==b.bounds)
  const y=Math.min(Math.round(a.y),Math.round(b.y))
  // Use the player and other obstacles to determine the row. A lock
  // changes the vacated box, so neither enemy can anchor the other.
  const row=above(first,y,48,second-first+32,26,48*.32,fixed,w,48,null,true)
  if(!row||row.y>=y||Math.max(a.y,b.y)-row.y>48)return
  return [a,b].map((bar,i)=>{
    const center=i?second:first
    return {bar,center,beside:true,row:{...row,left:center-49,right:center+33}}
  })
}

// The ground countdown normally hugs the near rim. When a hero
// stands there, slide the whole hourglass and label into a clear gap.
export function bombClockShift(box,heroes,occupied,controls,width,reach){
  if(!heroes.some(b=>b.body&&crosses(box,b.body)))return 0
  const blocks=occupied.concat(controls)
  for(const b of heroes){
    if(b.body)blocks.push(b.body)
    const k=Math.max(.32,b.width/186)
    blocks.push({left:b.x-149*k,right:b.x+97*k,top:b.y-17*k,bottom:b.y+43*k})
  }
  let best=0
  for(const b of blocks){
    if(box.bottom<=b.top||box.top>=b.bottom)continue
    for(const dx of [Math.ceil(b.right-box.left)+2,Math.floor(b.left-box.right)-2]){
      if(Math.abs(dx)>reach||best&&Math.abs(dx)>=Math.abs(best))continue
      const moved={...box,left:box.left+dx,right:box.right+dx}
      if(moved.left>=8&&moved.right<=width-8&&!blocks.some(o=>crosses(moved,o)))best=dx
    }
  }
  return best
}

// Measure the level dial and strip without optional names or lock captions.
// These must give the same answer before and after tapping any of the three.
function framesOverlap(a,b,min=0){
  return a.x+97*a.heroScale>b.x-149*b.heroScale+min&&b.x+97*b.heroScale>a.x-149*a.heroScale+min&&
    a.y+43*a.heroScale>b.y-17*b.heroScale+min&&b.y+43*b.heroScale>a.y-17*a.heroScale+min
}

// In a tight cluster, leave the lowest strip over its hero and split
// the two behind it across one higher row. Reserve all three captions
// together so locking a different target never changes the formation.
function threeLifts(group,blocks,w,h){
  const [a,b,c]=group.sort((a,b)=>a.y-b.y||a.x-b.x)
  if(!framesOverlap(a,b)||!framesOverlap(b,c))return
  const [l,r]=a.x<b.x?[a,b]:[b,a]
  const gap=84 // 49 px for the dial side, 35 for the selected edge
  const mid=Math.round((l.x+r.x-gap)/2)
  if(Math.abs(l.x-mid)>30)return
  const fixed=blocks.filter(o=>!group.some(b=>o===b.bounds))
  const center=Math.round(c.x)
  // The one-pixel margin in above also covers the fractional last
  // pixel of the selected frame (48 * .32).
  const bottom=above(center,c.y,48,34,26,15,fixed,w,52,null,true)
  if(!bottom||bottom.bottom>h-2)return
  fixed.push(bottom)
  // Allow a small nudge around a HUD edge, keeping each center
  // within half of its compact HP strip of the original anchor.
  for(const dx of [0,4,-4,8,-8]){
    const left=mid+dx
    if(Math.max(Math.abs(left-l.x),Math.abs(left+gap-r.x))>30)continue
    const top=above(left,a.y,48,gap+34,26,15,fixed,w,70,null,true)
    if(!top||b.y-top.y>70)continue
    return [[l,left,top],[r,left+gap,top],[c,center,bottom]].map(([bar,center,row])=>({
      bar,center,beside:true,row:{...row,left:center-49,right:center+35}
    }))
  }
}

// The settled icon is 16 px wide, with a 20 px timer directly under
// it. Keep both clear of other bars without extending the tap target.
function sideBadge(b,x,y,w,blocks){
  if(x-10<2||x+10>w-2)return false
  const slot={left:x-10,right:x+10,top:y-14,bottom:y+7}
  if(blocks.some(o=>o!==b.bounds&&crosses(slot,o)))return false
  b.sideStatus=x
  b.smallControl=true
  b.bounds.left=Math.min(slot.left,b.bounds.left)
  b.bounds.right=Math.max(slot.right,b.bounds.right)
  return true
}

function statusRow(bar,x,y,k,rise,box){
  bar.x=bar.bounds.x=x
  bar.compact={y,k,status:true,rise}
  bar.smallControl=bar.statusEnemy
  bar.hideName=true
  delete bar.bounds.barTop
  bar.controlShift=0
  bar.readout=null
  Object.assign(bar.bounds,box)
}

// A control badge on a second enemy can be completely covered by
// the first strip. Fit the two rows as a unit, keeping both tap areas
// fixed when selection changes. The badge sits over the level dial.
function fitStatusPair(pair,blocks,w,h){
  const [a,b]=pair.sort((a,b)=>a.y-b.y||a.x-b.x||a.u.hero?.id-b.u.hero?.id)
  const fixed=blocks.filter(o=>o!==a.bounds&&o!==b.bounds)
  // Include the level dial, the selection border and the five-pixel
  // Recall track. Size both states alike, including the hidden HP label.
  function fit(bar,y,k,rise,depth){
    const top=y-rise,bottom=y+depth
    if(top<2||bottom>h-2||bar.y-y>52)return
    const l=Math.ceil(149*k)+1,r=Math.ceil(102*k)
    let left=l+2,right=w-r-2
    const anchor=Math.round(bar.x)
    for(const obstacle of fixed){
      if(obstacle.bottom<=top||obstacle.top>=bottom)continue
      if(obstacle.left+obstacle.right<2*anchor)
        left=Math.max(left,Math.ceil(obstacle.right)+l)
      else right=Math.min(right,Math.floor(obstacle.left)-r)
    }
    const x=Math.max(left,Math.min(right,anchor))
    if(left>right||Math.abs(x-bar.x)>20)return
    return {bar,x,y,left:x-l,right:x+r,top,bottom}
  }
  // Keep a narrow pair attached to the higher anchor when a rider's
  // projected height changes as the full animation finishes loading.
  for(const k of [.32,.25]){
    const narrow=k===.25,rise=narrow?16:21
    const depth=narrow?(a.pairRecall?13:12):16
    // Stop at the higher hero’s original dial edge. A subpixel change
    // in the head joint as a stun ends must not shift the whole pair.
    const floor=Math.round(a.y)+Math.floor(43*a.heroScale)
    const start=Math.min(Math.round(b.y),floor-(narrow?13:16))
    for(let y=start;y>=b.y-24;y--){
      const lower=fit(b,y,k,rise,narrow?13:16)
      if(!lower)continue
      const upper=fit(a,y-rise-depth,k,rise,depth)
      if(!upper)continue
      for(const {bar,x,y,...box} of [upper,lower])statusRow(bar,x,y,k,rise,box)
      return
    }
  }
  // A tower and the HUD can leave less than two rows. If both HP
  // strips are already readable, move just the obscured badge.
  if(!b.statusEnemy)return
  const y=Math.round(b.y)
  if(y<16||y+7>h-2||y-22>a.y+43*a.heroScale||y<a.y+28*a.heroScale)return
  const right=Math.ceil(Math.max(a.bounds.right,b.bounds.right))
  const left=Math.floor(Math.min(a.bounds.left,b.bounds.left))
  for(const x of [right+10,left-10]){
    if(Math.abs(x-b.x)<=64&&sideBadge(b,x,y,w,fixed))return
  }
}

// Fit the camp and the ally as a pair without changing either anchor
// until the caller has also placed any attached badge.
function campStack(bar,k,blocks,focus,box,base,w,h){
  if(!box||bar.bounds.left>=box.right||bar.bounds.right<=box.left)return
  const fixed=blocks.filter(o=>o!==box&&o!==bar.bounds)
  const ally=above(bar.x,bar.y,149*k,97*k,17*k,43*k,fixed,w,44)
  if(!ally||ally.bottom>h||!crosses(ally,box))return
  const {x,above:up,below:down}=focus
  const camp=above(x,base,x-box.left,box.right-x,up,down,[...fixed,ally],w,48)
  if(camp&&camp.bottom<=ally.top)return {ally,camp,fixed}
}

// Keep Ying's full-size allied plate when Spear Will is active. A
// camp can block the middle of the strip but leave room over the dial.
// Reserve the whole tile even during the first stack's delayed reveal.
function liftWill(bar,blocks,occupied,w,h,focus,focusBox,focusY){
  const {x,y,heroScale:k,bounds,will:{size}}=bar
  let fixed=blocks.filter(o=>o!==bounds)
  let row=above(x,y,149*k,97*k,17*k,43*k,fixed,w,44)
  const stack=!row&&campStack(bar,k,fixed,focus,focusBox,focusY,w,h)
  if(stack){
    row=stack.ally
    fixed=stack.fixed.concat(stack.camp)
  }
  if(!row||row.bottom>h-2||row.y>=y)return
  const top=row.top-size-2
  const safe={left:row.left,right:row.right,top,bottom:row.top}
  let badge=top>=2&&topSlot(safe,fixed,size,size,x-size/2,0,{depth:0,gap:1})
  // When the camp spans the whole row above, try beside the level
  // dial or HP strip. Neither position extends the touch target.
  if(!badge){
    const bottom=row.bottom-1,top=bottom-size
    if(top<2)return
    for(const left of [row.left-size-2,row.right+2]){
      const right=left+size
      if(left<2||right>w-2)continue
      const slot={left,right,top,bottom,width:size,height:size}
      if(fixed.some(o=>crosses(slot,o,-1)))continue
      badge=slot
      break
    }
  }
  if(!badge)return
  if(stack){
    focus.y=stack.camp.y
    Object.assign(focusBox,stack.camp)
  }
  bar.y=row.y
  bar.willX=badge.left+size/2
  bar.willTop=row.y-badge.top
  bar.hideName=true
  Object.assign(bounds,row)
  blocks.push(badge)
  occupied.push(badge)
}

// Reserve Resist and, during Starburn, the Spear Will tile too.
// Keep the caption clear of chat while lifting the marked camp.
// Commit only after the full group clears the player and HUD.
function fitResist(bar,camp,box,blocks,occupied,w,h){
  const size=bar.will?.size
  const fixed=blocks.filter(o=>o!==box&&o!==bar.bounds)
  const slot=(top,width,height,left,reach,avoid=fixed)=>topSlot({
    left:Math.max(1,left-reach-1),right:Math.min(w-1,left+width+reach+1),top,bottom:h-2
  },avoid,width,height,left,0,{gap:1,depth:0})
  // A reserved effect slot may leave room only for the settled label.
  // Allow two extra pixels for Spear Will under the landscape effects
  // row. The strip must still clear the projected body.
  // When both heroes meet directly under the monster, raise the
  // compact strip above the player and stack the camp above Resist.
  // Echo shows a cast timer below Resolve while Resist is active.
  // Leave space for both tracks when the ally is directly over the player.
  const cast=bar.resistingCast,depth=cast?32+timerHeight:43,right=cast?timerHalfWidth:97
  const rows=[[bar.heroScale,0],[.32,0],[.32,6]]
  if(size)rows.push([.32,8])
  rows.push([.32,cast?-22:-18])
  for(const [k,drop] of rows){
    const y=Math.round(bar.y)+drop,rise=drop?30:42
    const up=Math.ceil(17*k),down=Math.ceil(depth*k),dial=Math.ceil(149*k)
    // On the raised row the dial can sit just past a neighboring camp timer.
    const reach=cast&&drop<0?dial+6:26
    const strip=slot(y-up,dial+Math.ceil(right*k),up+down,Math.round(bar.x)-dial,reach)
    if(!strip)continue
    const x=Math.ceil(strip.left)+dial
    // Use the same rounded origin as drawHealth, including fractional HUD edges.
    const start=Math.round(x-93*k)
    strip.left=start-56*k
    strip.right=start+(93+right)*k
    if(strip.left<2||strip.right>w-2||fixed.some(o=>crosses(strip,o)))continue
    // The landscape effects row can block a full lift. Prefer the
    // closest clear camp row if Resist fits alongside its HP number.
    const near=above(camp.x,camp.y,camp.x-box.left,box.right-camp.x,camp.above,camp.below,
      fixed.concat(strip),w,48)
    // drawBadge is 72 px wide and starts 41 px left of the anchor.
    const caption=avoid=>slot(y-rise,74,rise,x-42,Math.floor(93*k),avoid)
    const status=near&&caption(fixed.concat(near))||caption(fixed)
    if(!status)continue
    const group={left:Math.min(strip.left,status.left),right:Math.max(strip.right,status.right),
      top:status.top,bottom:strip.bottom}
    // Beside chat the dial can extend under the button while the
    // caption sits to its left. Reserve only the two painted rows.
    if(size&&fixed.some(o=>crosses(group,o)))continue
    const taken=fixed.concat(group)
    if(near&&!crosses(near,status))taken.push(near)
    let tile=size&&(drop&&slot(status.top-size-2,size,size,bar.x-size/2,32,taken)||
      slot(y-up-size-2,size,size,bar.x-size/2,90,taken))
    const lift=()=>above(camp.x,camp.y,camp.x-box.left,box.right-camp.x,camp.above,camp.below,
      fixed.concat(strip,status,tile||[]),w,drop<0?cast?74:66:60)
    let row=(!size||tile)&&lift()
    // The tile above Resist may occupy the only clear row for the
    // golem. Try it beside the settled caption before giving up.
    if(!row&&size&&drop>0){
      tile=slot(status.top,size,size,bar.x-size/2,90,fixed.concat(group))
      if(tile)row=lift()
    }
    if(!row)continue
    bar.x=bar.bounds.x=x
    bar.compact={y,k,settled:!!drop}
    if(cast)bar.casting.top=32*k
    bar.hideName=true
    bar.smallControl=false
    bar.controlShift=status.left+42-start-93*k
    if(tile){
      bar.willX=tile.left+size/2
      bar.willTop=bar.y-tile.top
      blocks.push(tile)
      occupied.push(tile)
    }
    if(size)Object.assign(bar.bounds,group)
    else{
      Object.assign(bar.bounds,strip)
      blocks.push(status)
      occupied.push(status)
    }
    camp.y=row.y
    Object.assign(box,row)
    return
  }
}

// A controlled ally can hide a last-hit strip or sit underneath the
// player at a camp. Try a complete row with the control caption above
// the dial. Keep the opening animation and duration track on screen.
function liftControlled(bar,fixed,occupied,blocks,w,h){
  const k=.32
  // Mid-leap the body itself may block the row above the player.
  // Allow one half-track sideways so the strip can sit beside them.
  const shifts=bar.resistingAlly?[0,-6,6,-12,12,-18,18,-24,24,-30,30]:[0,-6,6,-12,12,-18,18]
  for(const dx of shifts){
    const x=Math.round(bar.x)+dx
    const row=above(x,bar.y,48,32,6,14,fixed,w,44,null,false,0)
    if(!row||row.bottom>h-2||row.y<44)continue
    const start=Math.round(x-93*k)+93*k
    // A new stack in the effects row can block the opening animation.
    // Preserve the full Resist caption at its settled size in that gap.
    const caption=rise=>topSlot({left:Math.max(1,start-73),right:Math.min(w-1,start+63),
      top:row.y-rise,bottom:row.y},fixed,74,rise,start-42,0,{gap:1,depth:0})
    const label=caption(42)||bar.resistingAlly&&caption(30)
    if(!label)continue
    bar.x=bar.bounds.x=x
    bar.compact={y:row.y,k,settled:label.height===30}
    bar.hideName=true
    bar.controlShift=label.left+42-start
    Object.assign(bar.bounds,row)
    occupied.push(label)
    blocks.push(label)
    return
  }
}

// Use the painted frame, including the shifted level dial and compact
// rows. Neither an optional name nor an empty tail should move a bar.
function coversFill(a,left,end,y,h){
  const k=a.rightLevel?.k??a.compact?.k??a.heroScale
  const top=Math.round(a.compact?.y??a.y)-17*k
  const start=a.rightLevel?a.rightLevel.left-4*k:Math.round(a.x-93*k)-56*k
  return end>start&&left<start+246*k&&y+h>top&&y<top+60*k
}

// The level dial under a raised ally can still graze the player's
// tap area. Check the newly occupied pixels above both rows.
function clearPlayerDial(row,old,foe,heroes,blocks){
  if(foe.compact||foe.sideStatus||foe.readout)return
  const front=heroes.find(a=>a.primary&&a.y>foe.y&&crosses(a.bounds,foe.bounds))
  if(!front)return
  const bottom=Math.round(foe.y)+43*foe.heroScale
  const top=Math.round(front.y)-17*front.heroScale
  const dy=Math.ceil(bottom-top)
  if(dy<=0||dy>3||row.top-dy<2)return
  for(const r of [row,foe.bounds]){
    const band={...r,top:r.top-dy,bottom:r.top}
    if(blocks.some(o=>o!==old&&o!==foe.bounds&&crosses(band,o)))return
  }
  row.y-=dy
  row.top-=dy
  row.bottom-=dy
  foe.y-=dy
  foe.bounds.top-=dy
  foe.bounds.bottom-=dy
}

// Run after anchoring and before recording touch targets. Names can
// be offset beside a team message, so account for both edges.
export function fitCombatBars(heroes,units,occupied,hud,strip,w,h,offsets,flightTime,time=flightTime){
  arrangeCombatBars(heroes,units,occupied,hud,strip,w,h,offsets,flightTime)
  if(!offsets)return
  // Keep the projection and tap column live. Only ease the extra lift
  // when a plain enemy crosses the player's strip. Do this after choosing
  // every destination, so other rows never chase an in-between position.
  for(const b of heroes){
    const {u,x,y,compact,bounds}=b
    if(!b.plainEnemy||b.underPortrait||b.readout||compact?.beside||
       x<0||x>w||y<0||y>=h){
      offsets.delete(u)
      continue
    }
    const target=y-(compact?.y??y),mirrored=!!b.rightLevel
    let lift=target,prev=offsets.get(u)
    // Match time stays fixed during a practice pause. Redraw the
    // same row on a repeat frame, but honor a new placement immediately.
    if(prev&&prev.life===u.life&&prev.w===w&&prev.h===h&&time-prev.time<.25&&
       (time>prev.time||time===prev.time&&prev.target===target)&&
       Math.abs(prev.x-x)<48&&Math.abs(prev.y-y)<36){
      // The tap area also expands sideways on the dial swap.
      const step=Math.min(mirrored===prev.mirrored?7:2,(time-prev.time)*210)
      lift=Math.max(prev.lift-step,Math.min(prev.lift+step,target))
    }
    if(!prev)offsets.set(u,prev={})
    Object.assign(prev,{life:u.life,w,h,x,y,time,lift,mirrored,target})
    if(lift===target)continue
    const shift=target-lift
    b.compact={...compact,k:compact?.k??b.heroScale,y:y-lift}
    bounds.top+=shift
    bounds.bottom+=shift
    if(bounds.y!=null)bounds.y+=shift
    if(bounds.barTop!=null)bounds.barTop+=shift
  }
}

function arrangeCombatBars(heroes,units,occupied,hud,strip,w,h,offsets,time){
  if(!heroes.length&&!units.some(b=>b.u.kind==='minion'))return
  const bounds=b=>{
    const x=b.labelX??b.x
    return {left:Math.min(b.x,x)-b.left,right:Math.max(b.x,x)+b.right,top:b.y-b.above,bottom:b.y+b.below}
  }
  const focus=units.find(b=>b.sword&&b.u.buff)
  const focusBox=focus&&bounds(focus),focusY=focus?.y
  let blocks,lanes
  function obstacles(){
    if(blocks)return blocks
    blocks=occupied.concat(hud)
    if(strip)blocks.push({...strip,top:0})
    for(const hero of heroes)if(hero.body)blocks.push(hero.body)
    for(const b of units){
      if(!b.u.buff&&!b.style?.guard&&!b.selection)continue
      const box=b===focus?focusBox:bounds(b)
      blocks.push(box)
      if(b.u.kind==='minion'){
        lanes??=new Map()
        lanes.set(b,box)
      }
    }
    return blocks
  }

  // During Recall or Nimbus keep both rows even if a control expires.
  // A single status on an ordinary stack keeps its full caption and
  // the existing hold-to-choose gesture.
  if(heroes.some(b=>b.statusEnemy||b.pairRecall)){
    const candidates=heroes.filter(b=>b.pairEnemy&&b.u.hp&&b.x>=0&&b.x<w&&b.y>=0&&b.y<h)
    const near=(a,b)=>Math.abs(a.x-b.x)<48&&Math.abs(a.y-b.y)<32
    for(let i=0;i<candidates.length-1;i++){
      const a=candidates[i],b=candidates.find((e,j)=>j>i&&near(a,e))
      if(!b||a.compact||b.compact||a.sideStatus||b.sideStatus)continue
      if(!a.pairRecall&&!b.pairRecall&&!(a.statusEnemy&&b.statusEnemy))continue
      if(candidates.some(e=>e!==a&&e!==b&&(near(a,e)||near(b,e))))continue
      const fixed=obstacles().slice()
      for(const bar of units)if(bar.u.kind==='tower'||bar.u.kind==='base')fixed.push(bounds(bar))
      fitStatusPair([a,b],fixed,w,h)
    }
  }

  // A timed enemy next to the player can lose the end of its cast
  // bar under the level dial. Keep the whole group together on the
  // same row, using the same anchor before and after a bar tap.
  for(const b of heroes){
    if(!b.resistingEnemyCast||b.compact||b.readout||b.controlShift||b.smallControl)continue
    const box=b.bounds
    const front=heroes.find(a=>a.primary&&a.u.team!==b.u.team&&crosses(box,a.bounds))
    if(!front)continue
    const dx=b.x<front.x?Math.floor(front.bounds.left-box.right)-2:Math.ceil(front.bounds.right-box.left)+2
    if(Math.abs(dx)>56*b.heroScale)continue
    const slot={...box,x:b.x+dx,left:box.left+dx,right:box.right+dx}
    if(slot.left<2||slot.right>w-2||slot.top<2||slot.bottom>h-2||
      obstacles().some(o=>o!==box&&o!==b.body&&crosses(slot,o))||
      units.some(m=>crosses(slot,bounds(m))||m.laneBody&&crosses(slot,m.laneBody)||m.core&&crosses(slot,m.core)))continue
    b.x=slot.x
    Object.assign(box,slot)
  }

  // Beside the player, a status can be readable while the entire
  // level dial and the low end of the HP fill are behind our resources.
  // Keep centered stacks together for the picker. Reserve the same row
  // for the icon, duration and selected HP before and after a tap.
  for(const b of heroes){
    if(!b.statusEnemy||b.compact||b.sideStatus||b.pairRecall||!b.u.hp||b.y<0||b.y>=h)continue
    // Keep centered stacks together for the picker. A lone Sling
    // target needs the extra row even directly above Gao, where
    // the level-up banner can hide both the stun and the timer.
    const front=heroes.find(a=>a.primary&&a.u.team!==b.u.team&&framesOverlap(a,b,3)&&
      (b.slingTimer||Math.abs(a.x-b.x)>=(a.y-a.bounds.top>=24?60:93)*Math.max(a.heroScale,b.heroScale)))
    if(!front||heroes.some(a=>a!==b&&a.pairEnemy&&framesOverlap(a,b)))continue
    const x=Math.round(b.x),y=Math.round(b.y)
    const fixed=obstacles().slice()
    for(const m of units)fixed.push(bounds(m))
    const scale=Math.min(.4,b.heroScale)
    const lift=b.slingTimer&&front.levelBanner?64:52
    for(const k of scale>.32?[scale,.32,.25]:[.32,.25]){
      const rise=k<.32?16:21
      const row=above(x,y,149*k,102*k,rise,48*k,fixed,w,lift,b.bounds)
      if(!row||row.bottom>h-2)continue
      statusRow(b,x,row.y,k,rise,row)
      break
    }
  }

  // Resolve candidates against the original frames, before a nearby
  // enemy swaps the level badge to the opposite edge. Changing the
  // draw order after a tap must not move the target under the finger.
  const scale=.32
  let lifts,pair,frontBar
  for(const b of heroes){
    if(b.compact||!b.plainEnemy&&!b.recallEnemy&&!b.underPortrait||b.y<0||b.y>=h||!b.u.hp)continue
    const x=b.x,y=Math.round(b.y),k=b.heroScale
    const left=Math.round(x-93*k),fill=186*k*b.u.hp/healthSegments(b.u,time,false).total
    let buried=false
    if(!b.underPortrait)for(const a of heroes){
      if(!a.primary||a.u.team===b.u.team)continue
      const row=Math.round(a.y),front=a.heroScale
      const overlap=Math.min(y+16*k,row+43*front)-Math.max(y,row-17*front)
      const covered=Math.min(left+fill,a.x+97*front)-Math.max(left,a.x-149*front)
      if(b.recallEnemy){
        // The APK casting bar sits 32 scaled pixels below HP and is
        // five CSS pixels high. Reserve the entire track as it fills.
        const meter=y+32*k
        const height=Math.min(meter+5,row+43*front)-Math.max(meter,row-17*front)
        const span=Math.min(left+186*k,a.x+97*front)-Math.max(left,a.x-149*front)
        if(height>=2&&span>=8||overlap>=8*k&&covered>=Math.min(8,fill/2)){buried=true;break}
        continue
      }
      // Prefer the right-side dial if the narrow strip can clear
      // the player with a shift of at most one dial radius.
      if(a.x<x&&x+93*k-(186-30)*scale>a.bounds.right){
        // A second enemy on the far side can already occupy the dial's
        // destination. Lift the middle strip and reserve its tap caption.
        // Different hero heights can project the same ground position
        // a fraction of a pixel apart. Keep those targets in the picker.
        if(overlap>=8*k&&covered>0&&heroes.some(e=>e.x>x+1&&e.pairEnemy&&!e.compact&&framesOverlap(b,e,2))){
          buried=true
          break
        }
        continue
      }
      if(overlap<8*k)continue
      // A pair can share a row even when the edge of one fill
      // falls just short of the normal half-strip threshold.
      if(covered*overlap<fill*6*k)continue
      if(!frontBar||frontBar===a){
        frontBar=a
        pair??=[]
        pair.push(b)
      }
      if(covered*overlap>=fill*8*k){buried=true;break}
    }
    if(!b.underPortrait&&!buried)continue
    // At the edge, leave space for the same locked caption before
    // and after selection. The portrait itself stays under the finger.
    let center=b.underPortrait?Math.max(51,Math.min(w-51,x)):x
    let row=above(center,y,48,48,26,48*scale,obstacles(),w,48,b.bounds,true)
    let beside=false
    if(!row&&b.underPortrait){
      // The chat and signal column can block every row above a
      // portrait. Fit the level dial and caption on its inner side.
      center=Math.min(x,Math.floor(b.underPortrait.left)-33)
      if(x-center>Math.max(40,93*k))continue
      row=above(center,y,48,32,26,48*scale,obstacles(),w,48,b.bounds,true)
      beside=true
    }
    if(!row&&buried&&b.plainEnemy){
      const lift=inlineLift(b,obstacles(),w)
      if(lift&&lift.row.y<y&&lift.row.bottom<=h-2){
        lifts??=[]
        lifts.push(lift)
      }
      continue
    }
    if(!row||row.bottom>h-2||!b.underPortrait&&row.y>=y)continue
    lifts??=[]
    lifts.push({bar:b,row,center,beside})
  }
  if(pair?.length===2&&(pair[0].x-frontBar.x)*(pair[1].x-frontBar.x)<0&&
    !lifts?.some(l=>!pair.includes(l.bar))){
    const sideBySide=pairedLifts(pair,obstacles(),w)
    if(sideBySide)lifts=sideBySide
  }
  if(heroes.length>=4){
    const main=heroes.find(a=>a.primary)
    if(main){
      const group=heroes.filter(b=>!b.compact&&b.plainEnemy&&!b.underPortrait&&b.u.hp>0&&b.y>0&&b.y<h&&
        b.u.team!==main.u.team&&Math.abs(b.x-main.x)<72&&Math.abs(b.y-main.y)<44)
      if(group.length===3&&!lifts?.some(l=>!group.includes(l.bar))&&
        group.filter(b=>framesOverlap(b,main)).length>=2){
        lifts=threeLifts(group,obstacles(),w,h)??lifts
      }
    }
  }
  if(lifts){
    // Give the tapped enemy the same row even if its selection now
    // prevents a neighboring bar from fitting. Optional names yield.
    lifts.sort(({bar:a},{bar:b})=>Number(!!b.barLock)-Number(!!a.barLock)||a.y-b.y||a.x-b.x)
    for(const {bar:b,row,center,beside,k=scale,caption} of lifts){
      if(heroes.some(a=>a.compact&&crosses(row,a.bounds)))continue
      for(const a of heroes)if(a.bounds.barTop!=null&&crosses(row,a.bounds)){
        a.bounds.top=a.bounds.barTop
        a.hideName=true
      }
      b.x=b.bounds.x=center
      b.readout=null
      b.compact={y:row.y,k}
      if(caption)b.compact.caption=caption
      if(beside)b.compact.beside=true
      b.hideName=true
      Object.assign(b.bounds,row)
      delete b.bounds.barTop
    }
  }

  // A status directly below the player can be half hidden by the
  // resource strip. Keep the icon and its duration together over a
  // free end of the owner's HP bar. Leave overlapped taps to the picker.
  for(const b of heroes){
    if(!b.statusEnemy||b.compact||b.sideStatus||b.smallControl||b.readout)continue
    const y=Math.round(b.y)
    const front=heroes.find(a=>a.primary&&a.u.team!==b.u.team&&
      y-17*b.heroScale>=a.bounds.bottom&&b.bounds.top<a.bounds.bottom&&
      b.x+42>a.bounds.left&&b.x-42<a.bounds.right)
    if(!front)continue
    const side=b.x>=front.x?1:-1
    if(y-29<front.bounds.bottom)for(const sign of [side,-side]){
      const shift=sign*(93*b.heroScale-8),x=b.x+shift
      const icon={left:x-12,right:x+12,top:y-30,bottom:y-2}
      if(icon.left<2||icon.right>w-2||icon.top<2||
         obstacles().some(o=>o!==b.bounds&&crosses(icon,o)))continue
      b.smallControl=true
      b.controlShift=shift
      b.bounds.left=Math.min(b.bounds.left,icon.left)
      b.bounds.right=Math.max(b.bounds.right,icon.right)
      break
    }
    // The opening animation can also block the other enemy's level
    // badge. Fit a settled icon beside the strip if neither end clears
    // the player. Its duration stays attached below the icon.
    if(b.smallControl||b.selection||b.pairRecall||y<16||y+7>h-2)continue
    if(y-29>=front.bounds.bottom&&!heroes.some(a=>a.plainEnemy&&!a.compact&&
      a.x>front.x&&a.x-149*a.heroScale<front.bounds.right&&crosses(a.bounds,b.bounds)))continue
    for(const sign of [side,-side]){
      const x=sign>0?Math.ceil(b.x+97*b.heroScale)+11:Math.floor(b.x-149*b.heroScale)-11
      if(!sideBadge(b,x,y,w,obstacles()))continue
      b.bounds.top=Math.min(y-14,Math.floor(y-17*b.heroScale)-2)
      break
    }
  }

  if(focus&&focus.y>0&&focus.y<h)for(const b of heroes){
    if((b.resistingAlly||b.resistingCast)&&b.y>=42&&b.y<h&&b.x>=0&&b.x<w&&crosses(focusBox,b.bounds))
      fitResist(b,focus,focusBox,obstacles(),occupied,w,h)
  }

  // A camp and an ally can fill both rows above a dashing enemy.
  // Fit all three together so the lock value can't displace the ally
  // or move the enemy's dial when the player taps it again.
  if(focus&&focus.y>0&&focus.y<h)for(const b of heroes){
    if(b.compact||!b.plainEnemy||!b.u.hp||b.y<=focus.y||b.y>=h)continue
    const front=heroes.find(a=>a.primary&&a.x>b.x&&a.u.team!==b.u.team&&framesOverlap(a,b,3))
    if(!front||b.x<front.bounds.left)continue
    const ally=heroes.find(a=>a.plainAlly&&!a.compact&&crosses(a.bounds,focusBox)&&framesOverlap(a,b))
    if(!ally)continue
    const fixed=obstacles().filter(o=>o!==ally.bounds&&o!==focusBox&&o!==b.bounds)
    const lift=inlineLift(b,fixed,w,front.bounds.left)
    if(!lift||lift.row.bottom>h-2)continue
    const {row,center,k,caption}=lift
    const stack=campStack(ally,scale,fixed.concat(row),focus,focusBox,focusY,w,h)
    if(!stack)continue
    focus.y=stack.camp.y
    Object.assign(focusBox,stack.camp)
    ally.compact={y:stack.ally.y,k:scale}
    ally.hideName=true
    Object.assign(ally.bounds,stack.ally)
    delete ally.bounds.barTop
    b.x=b.bounds.x=center
    b.compact={y:row.y,k,caption}
    b.hideName=true
    b.readout=null
    Object.assign(b.bounds,row)
    delete b.bounds.barTop
    break
  }

  // Keep a marked camp's sword, number and incoming damage strip
  // together. Its clickable area follows the paint.
  if(focus&&focus.y>0&&focus.y<h&&heroes.some(b=>crosses(focusBox,b.bounds))){
    const {x,y,above:up,below:down}=focus
    // A control banner above the enemy adds another 24 pixels.
    // Keep the sword centered over its monster if the whole row fits.
    const limit=heroes.some(b=>b.statusEnemy&&crosses(focusBox,b.bounds))?72:48
    const row=above(x,y,x-focusBox.left,focusBox.right-x,up,down,obstacles(),w,limit,focusBox)
    if(row){
      focus.y=row.y
      Object.assign(focusBox,row)
    }
  }

  // An airborne carrier may cross the end of a marked monster's
  // strip under the top HUD. Keep its status and dial in the gap
  // beside the sword without moving the tap target on the monster.
  if(focus&&focus.y>0&&focus.y<h)for(const foe of heroes){
    if(!foe.statusEnemy||foe.compact||foe.sideStatus||foe.pairRecall||
       !foe.u.halberd||!crosses(foe.bounds,focusBox))continue
    const x=foe.x<focus.x?Math.floor(focusBox.left)-28:Math.ceil(focusBox.right)+40
    if(Math.abs(x-foe.x)>30)continue
    const row=above(x,foe.y,38,26,16,12,obstacles(),w,24,foe.bounds,false,0)
    if(row&&row.bottom<h-2)statusRow(foe,x,row.y,.25,16,row)
  }

  // Keep the dial clear of a nearby enemy and its portrait while
  // loading. The original anchor must stay inside the painted HP strip.
  function clearCampDial(foe,fixed,lower,upper){
    const front=foe.body&&heroes.find(a=>a.primary&&a.u.team!==foe.u.team&&
      a.x>foe.x&&crosses(a.bounds,foe.body))
    if(!front)return
    const right=Math.max(foe.body.right+2,foe.x+foe.width*.3)
    const dx=Math.min(Math.round(93*front.heroScale),Math.ceil(right-front.bounds.left))
    const moved={...front.bounds,left:front.bounds.left+dx,right:front.bounds.right+dx}
    if(moved.left>foe.body.right&&moved.right<=w-2&&!crosses(moved,lower)&&!crosses(moved,upper)&&
      !fixed.some(o=>o!==front.bounds&&o!==front.body&&crosses(moved,o))){
      front.x+=dx
      Object.assign(front.bounds,moved,{x:front.x})
    }
  }

  // A bomb carrier and a channeling archer can share the narrow gap
  // between the shop and a camp. Reserve the channel and lock as two
  // rows, with the number beside the channel rather than over the name.
  if(focus&&focus.labelX===focus.x)for(const foe of heroes){
    if(foe.compact||!foe.bombEnemy&&!foe.plainEnemy||foe.x>=focus.x||foe.x<focusBox.left)continue
    const ally=heroes.find(a=>(a.castingAlly||a.plainAlly)&&!a.compact&&a.x<foe.x&&framesOverlap(a,foe))
    // Keep both taps at the same anchors while the throw is in flight.
    if(!ally||!foe.bombEnemy&&!foe.u.bomb&&!(ally.castingAlly&&ally.u.volley))continue
    const fixed=obstacles().filter(o=>o!==ally.bounds&&o!==foe.bounds&&o!==focusBox)
    const dx=Math.floor((focus.width-1)/2)
    const box={...focusBox,left:focusBox.left+dx,right:focusBox.right+dx,
      y:focusY,top:focusY-focus.above,bottom:focusY+focus.below}
    if(box.right>w-2||fixed.some(o=>crosses(box,o)))continue
    // Only the name extends beyond the HP strip at the left edge.
    fixed.push({...box,bottom:focusY-10},{...box,left:focus.x+dx-focus.width/2-3})
    const k=.25,size=20
    let x,row,slot,top,center=ally.x
    // A rising caster can place its head above the original anchor.
    // Use the higher channel row for this case too.
    if(ally.castingAlly||ally.body?.top<ally.y){
      x=Math.max(Math.round(foe.x),Math.ceil(ally.body?.right??0)+40)
      if(x-foe.x>22)continue
      row=above(x,foe.y+3,38,26,16,12,fixed,w,20,null,false,0)
      if(!row||row.bottom>h-2)continue
      const depth=(32+timerHeight)*k
      slot=above(center,Math.min(ally.y,row.top-depth),38,timerHalfWidth*k,5,depth,[...fixed,row],w,24,null,false,0)
      top=row.top-size-1
    }else{
      // The shorter allied strip fits below the lock. Leave space
      // on its right for the digit without touching the caster's head.
      x=Math.min(Math.round(foe.x),Math.floor(box.left)-27)
      center=Math.min(ally.x,x-39)
      if(foe.x-x>22||ally.x-center>22)continue
      const anchor=Math.min(ally.y,Math.floor(ally.body?.top??h)-12)
      slot=above(center,anchor,38,25,5,11,fixed,w,24,null,false,0)
      if(!slot||slot.bottom>h-2)continue
      row=above(x,Math.min(foe.y,slot.top-12),38,26,16,12,fixed,w,20,null,false,0)
      if(!row||foe.y-row.y>36)continue
      top=row.bottom+1
    }
    if(!slot||ally.y-slot.y>36||top+size>h-2)continue
    const digit={left:x-size/2,right:x+size/2,top,bottom:top+size}
    if(top<2||crosses(slot,digit)||fixed.some(o=>crosses(digit,o)))continue
    if(foe.timer){
      foe.timer={...foe.timer,height:size,size:(size-2)/1.52}
      foe.timerTop=foe.y-top
      obstacles().push(digit)
      occupied.push(digit)
    }
    clearCampDial(foe,fixed,slot,row)
    statusRow(foe,x,row.y,k,16,row)
    ally.x=ally.bounds.x=center
    focus.y=focusY
    ally.compact={y:slot.y,k}
    if(ally.castingAlly)ally.casting.top=32*k
    ally.hideName=true
    Object.assign(ally.bounds,slot)
    focus.x+=dx
    focus.labelX=focus.x
    Object.assign(focusBox,box)
    break
  }

  // A hero screening the monster can cover a teammate and the start
  // of the Smite strip. Fit both heroes next to it as a group. Only
  // slide the camp if the original tap still lands inside its HP.
  if(focus&&focus.y>0&&focus.y<h&&focus.labelX===focus.x)for(const foe of heroes){
    const status=foe.statusEnemy&&!foe.pairRecall&&!foe.sideStatus
    if(!foe.plainEnemy&&!foe.recallEnemy&&!status&&!foe.willEnemy||foe.compact||foe.x>=focus.x||foe.x<focusBox.left)continue
    const ally=heroes.find(a=>a.plainAlly&&!a.compact&&a.x<foe.x&&(status?crosses(a.bounds,foe.bounds):framesOverlap(a,foe)))
    if(!ally)continue
    const overlap=heroes.some(a=>a.primary&&framesOverlap(a,foe))
    if(overlap&&!status)continue
    const stack=foe.willEnemy||foe.recallEnemy||status&&!overlap
    const fixed=obstacles().filter(o=>o!==ally.bounds&&o!==foe.bounds&&o!==focusBox)
    // Lifting the camp alone can still leave Recall over an ally.
    // Try its original row beside the pair, including the lock height.
    const camp=foe.recallEnemy&&focus.y<focusY?
      {...focusBox,y:focusY,top:focusY-focus.above,bottom:focusY+focus.below}:focusBox
    const blocked=crosses(foe.bounds,camp)
    if(stack&&!blocked)continue
    const dx=blocked&&!overlap?Math.floor((focus.width-1)/2):0
    const box={...camp,left:camp.left+dx,right:camp.right+dx}
    if(box.right>w-2||fixed.some(o=>crosses(box,o)))continue
    fixed.push(box)
    // A nearby cub can occupy the far end of the lock caption.
    const edge=blocked?box.left:null
    let lift
    if(stack){
      // A dash cresting beside the camp can leave just two rows
      // below the shop. Keep the enemy lock above the allied dial.
      const center=Math.min(Math.round(foe.x),Math.floor(box.left)-27)
      if(foe.x-center>32)continue
      // Nimbus keeps the five-pixel Recall track below the mana strip.
      const floor=Math.round(ally.y)-6,depth=foe.recallEnemy?13:12
      const row=above(center,Math.min(foe.y,floor-depth),38,26,16,depth,fixed,w,20,null,false,0)
      if(!row||foe.y-row.y>32)continue
      lift={center,row,k:.25}
      // Keep space for Spear Will even through its delayed reveal.
      if(foe.willEnemy){
        const size=foe.will.size,right=row.left-1,bottom=row.bottom-1
        const badge={left:right-size,right,top:bottom-size,bottom}
        if(badge.left<2||badge.top<2||fixed.some(o=>crosses(badge,o)))continue
        lift.badge=badge
        fixed.push(badge)
      }
    }else if(status){
      // A low dash can tuck the dial under the player. Reserve the
      // status and lock above it, even when the ally's head is close.
      for(const shift of [0,10,20,30]){
        const center=Math.round(foe.x)+shift
        const row=above(center,foe.y,48,33,21,16,fixed,w,32,null,false,0)
        if(row&&(!lift||row.y>lift.row.y))lift={center,row,k:scale}
      }
    }else lift=inlineLift(foe,fixed,w,edge)??inlineLift(foe,fixed,w,edge,44)
    if(!lift||lift.row.bottom>h-2)continue
    const {center,row,k,caption}=lift
    fixed.push(row)
    // A taller blocker can push the allied dial up under the shop.
    // Try beside the purchase button, keeping the original anchor inside.
    let x=ally.x,slot=above(x,ally.y,48,32,6,14,fixed,w,44,null,false,0)
    if(!slot&&blocked){
      x=Math.floor(box.left)-33
      if(x>ally.x&&x-ally.x<=30)slot=above(x,ally.y,48,32,6,14,fixed,w,44,null,false,0)
    }
    if(!slot||slot.bottom>h-2)continue
    clearCampDial(foe,fixed,slot,row)
    ally.x=ally.bounds.x=x
    if(camp!==focusBox)focus.y=focusY
    focus.x+=dx
    focus.labelX=focus.x
    Object.assign(focusBox,box)
    ally.compact={y:slot.y,k:scale}
    ally.hideName=true
    Object.assign(ally.bounds,slot)
    if(lift.badge){
      foe.willX=lift.badge.left+foe.will.size/2
      foe.willTop=foe.y-lift.badge.top
      obstacles().push(lift.badge)
      occupied.push(lift.badge)
    }
    if(stack||status)statusRow(foe,center,row.y,k,stack?16:21,row)
    else{
      foe.x=foe.bounds.x=center
      foe.compact={y:row.y,k,caption}
      foe.hideName=true
      foe.readout=null
      Object.assign(foe.bounds,row)
    }
    break
  }

  // A bomb digit can finish loading after the carrier has leapt.
  // Reserve its full height above the lock, beside the roster, without
  // letting the timer push the HP strip down across the carrier.
  if(focus&&focus.y>0&&focus.y<h)for(const foe of heroes){
    if(!foe.bombEnemy||foe.compact||foe.x>=focusBox.left||!crosses(foe.bounds,focusBox))continue
    const x=Math.floor(focusBox.left)-27,rise=16+foe.timer.height
    if(Math.abs(x-foe.x)>23)continue
    const y=Math.max(foe.y,2+rise)
    if(y-foe.y>12)continue
    const row=above(x,y,38,26,rise,12,obstacles(),w,20,foe.bounds,false,0)
    if(!row||row.bottom>h-2)continue
    statusRow(foe,x,row.y,.25,16,row)
    foe.timerTop=foe.y-row.top
  }

  // A leap can put the enemy dial on a smaller monster beside the
  // marked one. Keep the lock below or beside the top roster and
  // the original tap inside the compact frame.
  if(focus&&focus.y>0&&focus.y<h)for(const foe of heroes){
    if(!foe.plainEnemy||foe.compact||foe.x>=focusBox.left||foe.y>=focus.y)continue
    const x=Math.floor(focusBox.left)-27
    if(x<=foe.x||foe.x<Math.round(x-93*.25)-56*.25)continue
    if(!units.some(m=>m!==focus&&m.u.buff&&crosses(foe.bounds,bounds(m))))continue
    const row=above(x,foe.y,38,26,16,12,obstacles(),w,16,foe.bounds,false,0)
    if(row&&row.bottom<h-2)statusRow(foe,x,row.y,.25,16,row)
  }

  // Work from back to front so an ally tightly wedged between two
  // heroes vacates its old spot before the next ally tries to fit.
  for(let i=0;i<heroes.length-1;i++){
    const b=heroes[i]
    if(!b.plainAlly&&!b.willAlly&&!b.castingAlly||b.y<0||b.y>=h)continue
    const box=b.bounds
    let covered=false
    for(let j=i+1;j<heroes.length;j++){
      if(crosses(box,heroes[j].bounds,3)){covered=true;break}
    }
    if(!covered){
      // At a marked camp a level dial can graze the player's HP. Keep
      // the full ally strip on its row and leave the Smite target fixed.
      if(focus&&b.plainAlly&&!box.barTop){
        const front=heroes.find(a=>a.primary&&a.x<b.x&&crosses(a.bounds,box))
        if(!front)continue
        const dx=Math.ceil(front.bounds.right-box.left)+2
        if(dx>5||box.right+dx>w-2)continue
        const shifted={...box,left:box.left+dx,right:box.right+dx}
        // A control can graze the two-pixel layout padding above the
        // dial. Check the rounded paint and tap bounds with a pixel spare.
        const k=b.heroScale,start=Math.round(b.x+dx-93*k),y=Math.round(b.y)
        const dial={left:start-56*k-1,right:start+190*k+1,top:y-17*k-1,bottom:y+43*k+1}
        if(obstacles().some(o=>o!==box&&crosses(dial,o)))continue
        b.x+=dx
        Object.assign(box,shifted,{x:b.x})
      }
      continue
    }
    // A soldier directly behind the ally can lose both its HP and
    // its tap center. Allow the extra height of a dial or cast track
    // when the player occupies the next row.
    const stacked=units.some(m=>m.laneBody&&crosses(m.laneBody,box))
    // A timed buff like Fury adds a full track below mana. Preserve
    // its atlas scale and move the whole group above the player's bar.
    if(b.castingAlly){
      const front=heroes.find(a=>a.primary&&crosses(a.bounds,box,3))
      if(!front)continue
      // A stat icon can raise the player's top edge after a kill.
      // Keep room for that extra height when the soldier disappears.
      const extra=front.attribute?Math.max(0,Math.ceil(-front.attribute.top)-Math.ceil(17*front.heroScale)-2):0
      const fixed=obstacles().slice()
      for(const m of units){
        if(m.u.kind==='minion')fixed.push(bounds(m))
        if(m.core)fixed.push(m.core)
      }
      // The wider landscape plate also has a taller cast track.
      // Keep the lift within half a plate when that exceeds the usual gap.
      const limit=Math.max(stacked?52:44+extra,Math.ceil((box.right-box.left)/2))
      const fit=x=>above(x,Math.round(b.y),b.x-box.left,box.right-b.x,b.y-(box.barTop??box.top),
        box.bottom-b.y,fixed,w,limit,box,false,0)
      let x=b.x,row=fit(x)
      if(!row&&stacked){
        // A raised enemy can occupy the whole row over the player.
        // Tuck the channel next to it, within half the padded frame.
        const foe=heroes.find(a=>a.plainEnemy&&a.compact&&a.x>x&&a.bounds.bottom<box.top)
        if(foe){
          x=Math.floor(foe.bounds.left)-1-Math.ceil(box.right-b.x)
          if(x<b.x&&b.x-x<=Math.ceil((box.right-box.left)/2)+1)row=fit(x)
        }
      }
      if(row&&row.bottom<=h-2){
        b.x=box.x=x
        b.compact={y:row.y,k:b.heroScale}
        b.hideName=true
        Object.assign(box,row)
        delete box.barTop
      }
      continue
    }
    if(b.willAlly){
      liftWill(b,obstacles(),occupied,w,h,focus,focusBox,focusY)
      continue
    }
    // Start with the normal compact frame, including the level dial.
    let k=.32
    let row=above(b.x,b.y,149*k,97*k,17*k,43*k,obstacles(),w,stacked?52:44,box)
    // The enemy's control banner can take the last row above a
    // landing ally. Allow one extra track only under that banner.
    if(!row&&b.plainAlly){
      const foe=heroes.find(a=>a.statusEnemy&&crosses(a.bounds,box))
      if(foe)row=above(b.x,b.y,149*k,97*k,17*k,43*k,obstacles(),w,60,box)
      if(row)clearPlayerDial(row,box,foe,heroes,obstacles())
    }
    // A marked camp directly above the player can occupy the only
    // available ally row. Move the camp up with its sword and HP
    // label only if both rows fit within their original limits.
    if(!row&&focus&&focus.y<focusY){
      const stack=campStack(b,k,obstacles(),focus,focusBox,focusY,w,h)
      if(stack){
        focus.y=stack.camp.y
        Object.assign(focusBox,stack.camp)
        row=stack.ally
      }
    }
    // At a marked camp the monster can fill the row above the
    // player's dial. Tuck the ally's HP beside it, within half a strip.
    if(!row&&focus&&b.plainAlly&&focus.y<b.y){
      const front=heroes.find(a=>a.primary&&a.x>b.x&&crosses(a.bounds,box))
      if(front){
        const x=Math.floor(front.bounds.left)-1-Math.ceil(97*k)
        if(x<b.x&&b.x-x<=93*k){
          row=above(x,b.y,149*k,97*k,17*k,43*k,obstacles(),w,44,box)
          if(row&&row.bottom<=h)b.x=box.x=x
        }
      }
    }
    // At the screen edge the shop and a small monster can leave
    // exactly two narrow rows. Reserve the lock above the enemy and
    // keep the allied dial beside the monster, clear of both bodies.
    if(!row&&focus&&b.plainAlly){
      const foe=heroes.find(a=>(a.plainEnemy||a.bombEnemy&&crosses(a.bounds,focusBox)||a.statusEnemy&&!a.sideStatus&&!a.pairRecall)&&
        !a.compact&&b.y>a.y&&b.x<a.x&&a.x<focusBox.left&&framesOverlap(a,b))
      if(foe){
        const fixed=obstacles().filter(o=>o!==box&&o!==foe.bounds)
        // A short retreat can start just beside the sword. Inset
        // the upper plate only while it still covers its tap center.
        const center=Math.min(Math.round(foe.x),Math.floor(focusBox.left)-27)
        // Excalibur raises the head into the ally row. Stop its
        // right edge beside the model instead of climbing into the HUD.
        const edge=foe.body?.top<Math.round(b.y)+11?Math.floor(foe.body.left)-26:center
        for(const x of [Math.round(b.x),Math.min(center,Math.floor(b.x+20),edge)]){
          if(x<b.x-20)continue
          if(foe.x>Math.round(center-93*.25)+190*.25)break
          const lower=above(x,b.y,38,25,5,11,fixed,w,22,null,false,0)
          if(!lower||lower.bottom>h-2)continue
          // Allow two pixels below the rising anchor for the lock
          // to clear the bottom of the purchase button.
          const upper=above(center,foe.y+2,38,26,16,12,[...fixed,lower],w,30,null,false,0)
          if(!upper||upper.bottom>lower.top)continue
          // The shop occupies the space above the lock. Keep a loaded
          // bomb digit just below the two strips and beside the carrier.
          if(foe.bombEnemy){
            const size=foe.timer.height
            const top=Math.max(lower.bottom+2,Math.ceil(foe.body?.bottom??0)+1)
            const tile={left:center-size/2,right:center+size/2,top,bottom:top+size}
            if(top>lower.bottom+16||tile.bottom>h-2||fixed.some(o=>crosses(tile,o)))continue
            foe.timerTop=foe.y-top
            obstacles().push(tile)
            occupied.push(tile)
          }
          clearCampDial(foe,fixed,lower,upper)
          statusRow(foe,center,upper.y,.25,16,upper)
          b.x=box.x=x
          row=lower
          k=.25
          break
        }
      }
    }
    // A fuse above the hostile strip keeps the carrier in place.
    // Use the space under a nearby cub and beside the enemy dial.
    if(!row&&focus&&b.plainAlly){
      const carrier=heroes.find(a=>a.timer?.bomb&&a.x>b.x&&a.x<focus.x&&
        a.u.team!==b.u.team&&framesOverlap(a,b))
      if(carrier){
        const x=Math.floor(carrier.bounds.left)-31
        if(x<b.x&&b.x-x<=93*b.heroScale){
          const slot=above(x,b.y,45,30,6,13,obstacles(),w,44,box,false,0)
          if(slot&&slot.bottom<=h-2){
            b.x=box.x=x
            row=slot
            k=.30
          }
        }
      }
    }
    // A tall control badge can block the last row above its owner.
    // Keep the ally beside it if the dial also clears chat and the body.
    if(!row&&b.plainAlly){
      const front=heroes.find(a=>a.primary&&a.x<b.x&&a.y-(a.bounds.barTop??a.bounds.top)>=28&&
        crosses(a.bounds,box,3))
      // As the ally approaches, the anchor can pass the dial center.
      // Keep it at least one pixel inside the painted edge so the HP
      // strip stays beside the control until there is room above it.
      if(front)for(const size of [k,.30]){
        const x=Math.ceil(front.bounds.right)+1+Math.ceil(149*size)
        if(x<=b.x||x-b.x>149*size-1)continue
        const slot=above(x,b.y,149*size,97*size,17*size,43*size,obstacles(),w,44,box)
        if(!slot||slot.bottom>h)continue
        b.x=box.x=x
        k=size
        row=slot
        break
      }
    }
    // The signal column can clip just the end of an ally's compact
    // strip when a new stat icon opens beside the player's HP.
    if(!row&&heroes.some(a=>a.primary&&a.attribute&&crosses(a.bounds,box,3))){
      for(const dx of [-2,2,-4,4,-6,6]){
        const x=b.x+dx
        const slot=above(x,b.y,149*k,97*k,17*k,43*k,obstacles(),w,44,box)
        if(!slot||slot.bottom>h)continue
        b.x=box.x=x
        row=slot
        break
      }
    }
    if(!row||row.bottom>h)continue
    b.compact={y:row.y,k}
    b.hideName=true
    Object.assign(box,row)
  }

  // When the player covers the left end of a nearby enemy strip,
  // keep its right HP edge fixed and put the dial on the free side.
  // Try this after a recall fails to fit above the player. Reserve
  // the full casting track even at the smallest dial size.
  for(let i=0;i<heroes.length-1;i++){
    const b=heroes[i]
    if(b.compact||!b.plainEnemy&&!b.recallEnemy)continue
    const box=b.bounds,y=Math.round(b.y),scale=b.heroScale
    const dial={left:box.left,right:b.x-93*scale,top:y-17*scale,bottom:y+43*scale}
    const front=heroes.find(a=>a.primary&&a.x<b.x&&crosses(dial,a.bounds,3))
    if(!front)continue
    // Use stable sizes while moving. Reserve the original touch height
    // wherever the new badge extends past the old right edge.
    for(let k of [.4,.32]){
      if(k>scale)continue
      // When the dial swaps sides, keep the HP endpoint anchored
      // if a slightly shorter strip fits without a lateral shove.
      const edge=b.x+93*scale
      if(k===.32&&scale>=.4&&Math.floor(Math.round(edge-186*k)-4*k)<front.bounds.right&&
         Math.round(edge-186*.3)-4*.3>front.bounds.right)k=.3
      const anchor=Math.round(edge-186*k)
      // On a narrow screen even the smallest frame can leave a few
      // pixels of low HP under the player. Allow up to one dial radius.
      let left=k===.32&&Math.floor(anchor-4*k)<front.bounds.right?Math.ceil(front.bounds.right+1+4*k):anchor
      // A portrait can clip the outer pixels of the new level badge.
      // Inset it just enough to keep the whole tap target on the field.
      if(k===.32)for(const p of hud){
        if(p.enemyPortrait&&p.left>b.x&&p.top<dial.bottom&&p.bottom>dial.top)
          left=Math.min(left,Math.floor(p.left)-Math.ceil(242*k))
      }
      if(Math.abs(left-anchor)>30*k)continue
      const slot={left:Math.floor(left-4*k),right:Math.ceil(left+242*k),
        top:Math.floor(y-17*k),bottom:Math.ceil(y+Math.max(43*k,b.recallEnemy?32*k+5:0))}
      if(slot.top<2||slot.bottom>h-2||slot.left<2||slot.right>w-2||slot.left>b.x)continue
      const extra={left:b.x+97*scale,right:slot.right,top:dial.top,bottom:dial.bottom}
      if(obstacles().some(a=>a!==box&&a!==b.body&&(crosses(slot,a)||crosses(extra,a))))continue
      b.rightLevel={left,k}
      b.hideName=true
      // A second tap on the same dial releases the lock. Reserve the
      // centered HP caption and the new badge while selected.
      if(b.selection){
        box.right=Math.max(box.right,slot.right)
        box.bottom=Math.max(box.bottom,slot.bottom)
      }else Object.assign(box,slot)
      break
    }
  }

  function placeBeside(b,start,y,k){
    const row=above(start,y,56*k,203*k,26,48*k,obstacles(),w,24,b.bounds)
    if(!row||row.bottom>h-2)return false
    // Keep the projected tap center when it already paints on this
    // pixel. Losing a nearby control badge can switch layouts mid-tap.
    if(Math.round(b.x-93*k)!==start)b.x=b.bounds.x=start+93*k
    b.readout=null
    b.compact={y:row.y,k,beside:true}
    b.hideName=true
    Object.assign(b.bounds,row)
    delete b.bounds.barTop
    return true
  }

  // Wukong rises through the strip during an empowered swing. Keep
  // the full dial above his head and reserve the same spot for a lock.
  for(const b of heroes){
    if(!b.plainEnemy||b.compact||b.rightLevel||!b.body||b.u.hero?.id!==167||
      !(b.u.staffDash||b.u.action?.startsWith('Atk4_')))continue
    const lock={left:b.x-149*b.heroScale,right:b.x+Math.max(43,97*b.heroScale),
      top:b.y-28,bottom:b.y+Math.ceil(43*b.heroScale)+2}
    if(!obstacles().some(o=>o!==b.bounds&&crosses(lock,o)))continue
    const tip=occupied.find(o=>o.pierceTip===b.u&&crosses(lock,o))
    const y=Math.min(Math.round(b.y),Math.floor(b.body.top)-17,tip?Math.floor(tip.top)-18:Infinity)
    if(b.y-y>44)continue
    // The original column can be a few pixels narrower than the
    // selection frame between the player's level and a hero portrait.
    for(const k of [.32,.30,.28]){
      const start=Math.round(b.x-93*k)
      for(const dx of [0,2,-2,4,-4,6,-6,8,-8,10,-10,12,-12]){
        if(placeBeside(b,start+dx,y,k))break
      }
      if(b.compact)break
    }
  }

  // A tall status above the player can block both rows for a hero
  // just to the left. Keep the right end of that HP fill visible and
  // leave space for the selected value even before the first tap.
  for(const b of heroes){
    if(b.compact||!b.plainEnemy||b.underPortrait||!b.u.hp||b.y<0||b.y>=h)continue
    const y=Math.round(b.y),k=b.heroScale
    const front=heroes.find(a=>a.primary&&a.u.team!==b.u.team&&a.x>b.x&&
      a.y-(a.bounds.barTop??a.bounds.top)>=28&&framesOverlap(a,b,3))
    if(!front)continue
    const left=Math.round(b.x-93*k)
    const end=left+186*k*b.u.hp/healthSegments(b.u,time,false).total
    if(end<front.bounds.left+16||b.x+93*k<front.bounds.left+186*k*.375)continue
    if(heroes.some(a=>a!==b&&a.pairEnemy&&framesOverlap(a,b)))continue
    for(const scale of [.32,.3,.28,.25]){
      const start=Math.floor(front.bounds.left-203*scale-2)
      const center=start+93*scale
      if(center>b.x||b.x-center>Math.max(36,93*k))continue
      if(placeBeside(b,start,y,scale))break
    }
  }

  // A portrait and the player's status badge can leave a gap narrower
  // than the normal compact row. Reserve the dial, selection frame and
  // HP number together, even before the first tap or skill lock.
  for(const b of heroes){
    if(b.compact||b.rightLevel||!b.pairEnemy||b.pairRecall||b.statusEnemy||
      !b.u.hp||b.x<0||b.x>w||b.y<0||b.y>=h)continue
    const y=Math.round(b.y),scale=b.heroScale
    // A portrait below the fill can still block the taller level dial.
    // A moving bar can clear the portrait while its tap area runs
    // under Cancel. Reserve the same gap through the 24px lift below.
    const overCancel=hud.some(p=>p.cancel&&p.top<y+43*scale&&p.bottom>y-17*scale&&
      p.left<b.x+97*scale&&p.right>b.x-149*scale)
    const portrait=hud.find(p=>p.enemyPortrait&&p.top<y+43*scale&&p.bottom>y-(overCancel?24:0))
    // In landscape a tall control badge can block the last row above
    // both heroes even when the portrait is just below the HP track.
    if(!portrait&&w<=h)continue
    const edge=portrait?.left??w-2
    // A portrait can also block the right-side dial while only the
    // left dial overlaps the player. A lunge can leave the dial a few
    // pixels below the player with both tap targets still overlapping.
    const front=heroes.find(a=>a.primary&&a.u.team!==b.u.team&&a.x<b.x&&
      a.bounds.right<edge&&(b.underPortrait||portrait&&overCancel||a.x+97*a.heroScale>b.x-135*scale&&framesOverlap(a,b,2)||
        a.bounds.right>b.x-93*scale&&a.bounds.bottom>y-26&&a.bounds.top<y+16*scale))
    if(!front)continue
    if(!portrait&&(front.y-(front.bounds.barTop??front.bounds.top)<28||
      b.x-front.x<60*scale||!framesOverlap(front,b,3)||
      heroes.some(a=>a!==b&&a.pairEnemy&&framesOverlap(a,b))))continue
    for(const k of [.30,.28,.25]){
      const min=Math.ceil(front.bounds.right)+1+Math.ceil(56*k)
      const max=Math.floor(edge)-1-Math.ceil(203*k)
      if(min>max)continue
      const start=Math.max(min,Math.min(max,Math.round(b.x-93*k)))
      // Only the smallest dial can reach past the edge of a tall
      // player status when every nearer row failed.
      const tight=k===.25&&start>b.x&&front.y-(front.bounds.barTop??front.bounds.top)>=28
      const limit=tight?48:40
      if(Math.abs(start+93*k-b.x)>Math.max(limit,93*scale))continue
      if(placeBeside(b,start,y,k))break
    }
  }

  // The end of a health bar can cross the retreat button before the
  // hero reaches the portrait below it. Keep the lock number and the
  // whole tap area beside the signals even when a buff blocks the top.
  const signals=hud.find(b=>b.signals)
  if(signals)for(const b of heroes){
    if(!b.plainEnemy||b.compact||b.rightLevel||b.underPortrait||!b.u.hp)continue
    const y=Math.round(b.y),scale=b.heroScale
    const left=Math.round(b.x-93*scale)
    if(y>=signals.bottom||y+16*scale<=signals.top||
      left>=signals.right||left+186*scale<=signals.left)continue
    function fit(edge){
      for(const k of [.32,.30,.28,.25]){
        const start=Math.floor(edge)-1-Math.ceil(203*k)
        const dx=b.x-(start+93*k)
        if(dx<0||dx>Math.max(40,93*scale))continue
        if(placeBeside(b,start,y,k)||placeBeside(b,start,y+4,k))return true
      }
    }
    // A lunging hero can reach the bottom corner of the new row
    // while the attack is queued. Keep the dial beside the body.
    if(!fit(signals.left)&&b.body?.left<signals.left)fit(b.body.left)
  }

  // A single badge can disappear behind a second enemy's resources
  // even when both HP fills are readable. Leave both taps in place.
  for(const b of heroes){
    if(!b.statusEnemy||b.pairRecall||b.compact||b.smallControl||b.readout||b.y<0||b.y>=h)continue
    const y=Math.round(b.y),k=b.heroScale,left=Math.round(b.x-93*k)
    const covered=heroes.some(a=>{
      if(a===b||!a.pairEnemy||a.compact||a.rightLevel)return false
      const row=Math.round(a.y),scale=a.heroScale
      return row+28*scale<=y&&row+32*scale>y-29&&
        a.x-93*scale<b.x+10&&a.x+93*scale>b.x-10
    })
    if(!covered)continue
    // Clear the selected frame too, so a tap cannot dislodge the icon.
    const right=Math.ceil(Math.max(left+203*k,b.x+43))+11
    const fixed=obstacles().slice()
    for(const m of units)fixed.push(bounds(m))
    if(y>=16&&y+7<=h-2&&sideBadge(b,right,y,w,fixed))continue
    // Portrait controls can leave no room beside the strip. Reserve
    // only the space under the dial, not the entire hero underneath.
    const x=Math.round(left-26*k),top=y+Math.ceil(48*k)+1
    const slot={left:x-10,right:x+10,top,bottom:top+21}
    if(x-10<2||x+10>w-2||top<2||slot.bottom>h-2||
       fixed.some(o=>o!==b.bounds&&crosses(slot,o)))continue
    b.sideStatus=x
    b.smallControl=true
    b.statusDrop=top+14-y
    occupied.push(slot)
    blocks.push(slot)
  }

  // An effect prompt can cover the badge above an airborne enemy
  // while leaving the HP fill clear. Fit the icon and its timer beside
  // the strip without moving the horizontal tap target.
  for(const b of heroes){
    if(!b.statusEnemy||b.pairRecall||b.compact||b.sideStatus||b.readout||b.y<0||b.y>=h)continue
    const x=b.x+b.controlShift,half=b.smallControl?12:42,k=b.heroScale
    const covers=o=>o.bottom>b.bounds.top&&o.left<x+half&&o.right>x-half
    const row=strip&&covers(strip)
    const y=Math.round(b.y),rise=(b.selection?22:17)*k
    // The landscape strip includes its own three-pixel gap. Allow the
    // level dial to clear that gap without shrinking the HP fill.
    const drop=row?Math.max(0,Math.ceil(strip.bottom+rise)-y):0
    const top=y+drop-rise
    if(drop>4||!row&&!hud.some(o=>o.bottom<=top&&covers(o)))continue
    const fixed=obstacles().slice()
    for(const m of units)fixed.push(bounds(m))
    const plate={...b.bounds,top,bottom:b.bounds.bottom+drop}
    if(drop&&(plate.bottom>h-2||fixed.some(o=>o!==b.bounds&&o!==b.body&&crosses(plate,o))))continue
    const left=Math.round(b.x-93*k)
    for(const center of [Math.floor(left-56*k)-11,Math.ceil(left+203*k)+11]){
      const edge=row&&center-10<strip.right&&center+10>strip.left?Math.ceil(strip.bottom):2
      const iconTop=Math.max(y+drop-14,edge)
      const slot={left:center-10,right:center+10,top:iconTop,bottom:iconTop+21}
      if(slot.left<2||slot.right>w-2||slot.top<2||slot.bottom>h-2||
         fixed.some(o=>o!==b.bounds&&crosses(slot,o)))continue
      b.sideStatus=center
      b.statusDrop=iconTop+14-y-drop
      b.smallControl=true
      b.y+=drop
      Object.assign(b.bounds,plate)
      occupied.push(slot)
      blocks.push(slot)
      break
    }
  }

  for(const b of heroes){
    if(b.compact||b.smallControl||b.sideStatus||b.y<0||b.y>=h)continue
    const resist=b.resistingAlly&&!b.will&&!focus
    if(!b.stunnedAlly&&!resist)continue
    const hidden=(resist||focus&&crosses(b.bounds,focusBox,-44))&&
      heroes.some(a=>a.primary&&framesOverlap(a,b,3))
    if(!hidden&&!units.some(m=>{
      if(m.u.kind!=='minion'||!m.finish)return false
      const left=m.x-m.width/2
      return coversFill(b,left,left+m.width*m.u.hp/m.u.max,m.y,m.h)
    }))continue
    const fixed=obstacles().filter(o=>o!==b.bounds)
    for(const m of units){
      if(m.u.kind==='minion'&&!m.selection)fixed.push(bounds(m))
      if(m.core)fixed.push(m.core)
    }
    // Reserve the soldier's row before lifting Resist. A raised fist can
    // close the gap beside the player's HP as the combat clip arrives.
    if(resist&&!(b.body?.bottom<b.y))for(const m of units){
      if(!m.laneBody||m.timer||m.above+m.below>16)continue
      const left=m.x-m.width/2,end=left+m.width*m.u.hp/m.u.max
      const front=heroes.find(a=>a.primary&&a.u.team!==m.u.team&&coversFill(a,left,end,m.y,m.h))
      if(!front)continue
      const bottom=Math.floor(front.bounds.top)
      fixed.push({left:m.x-m.left,right:m.x+m.right,top:bottom-Math.ceil(m.above+m.below)-3,bottom})
    }
    liftControlled(b,fixed,occupied,blocks,w,h)
  }

  // A soldier can be pinned between the player's bar and a launching
  // hero even before the knock-up. A side-by-side formation leaves
  // space below the ally instead of between the two hero bars.
  const beside=heroes.some(a=>a.resistingAlly&&a.compact&&heroes.some(p=>p.primary&&
    a.bounds.bottom>p.bounds.top&&a.bounds.top<p.bounds.bottom))
  for(const m of units){
    if(!m.launched&&!(beside&&m.laneBody&&m.above+m.below<=16))continue
    if(m.selection||m.timer||m.bonus||m.missed||m.threat||m.u.vanguard||
      m.y<0||m.y>=h||!(m.u.hp<m.u.max))continue
    const left=m.x-m.width/2,end=left+m.width*m.u.hp/m.u.max
    const front=heroes.find(a=>a.primary&&m.u.team!==a.u.team&&coversFill(a,left,end,m.y,m.h))
    if(!front)continue
    const x=m.x>front.x?Math.ceil(front.bounds.right)+Math.ceil(m.left)+1:Math.floor(front.bounds.left)-Math.ceil(m.right)-1
    if(Math.abs(x-m.x)>m.width/2)continue
    const ally=heroes.find(a=>a.plainAlly&&a.compact&&a.bounds.bottom<=m.y&&
      a.bounds.right>x-m.left&&a.bounds.left<x+m.right)
    const fixed=obstacles().filter(o=>o!==ally?.bounds&&o!==lanes?.get(m))
    for(const b of units){
      if(b!==m&&b.u.kind==='minion')fixed.push(bounds(b))
      if(b.core)fixed.push(b.core)
      if(b.laneBody)fixed.push(b.laneBody)
    }
    const row=above(x,m.y,m.left,m.right,m.above,m.below,fixed,w,24,null,false,0)
    if(!row||row.bottom>h-2)continue
    if(ally&&crosses(row,ally.bounds)){
      const k=ally.compact.k
      fixed.push(row)
      const slot=above(ally.x,ally.y,149*k,97*k,17*k,43*k,fixed,w,44,null,false,0)
      if(!slot)continue
      ally.compact.y=slot.y
      Object.assign(ally.bounds,slot)
    }
    m.x=x
    m.y=row.y
    offsets?.delete(m.u)
  }

  // A hero standing behind the soldier can cover the last-hit strip.
  // Check the painted frame without extending it to names or timers.
  // Prefer the original column and reserve room for attached icons.
  let measured=false,hasLaneBody=false
  function soldierLift(b){
    const {u,x,y,width}=b
    if(!(u.hp<u.max||b.finish)||y<=0||y>=h||b.timer)return 0
    const tall=b.above+b.below>16
    if(tall&&(!b.laneBody||!b.threat&&!b.bonus||b.above>11||b.below>b.h+11))return 0
    const left=x-width/2,end=left+unitFillWidth(u,width)
    const covered=heroes.find(a=>{
      if(!b.finish&&!b.laneBody&&(!a.primary||a.u.team===u.team))return false
      return coversFill(a,left,end,y,b.h)
    })
    // Separate neighbors only when one frame crosses the other fill.
    // Leave overlapping empty tails anchored.
    if(!covered&&(!b.finish&&!b.laneBody||tall))return 0
    if(!measured){
      const blocked=obstacles()
      lanes??=new Map()
      for(const m of units)if(m.u.kind==='minion'&&!lanes.has(m)){
        const box=bounds(m)
        // Two ordinary strips may fit beside each other when only
        // their layout padding overlaps. Reserve both one-pixel rims.
        if(!m.timer&&!m.highlight&&m.above+m.below<=16&&m.style){
          const half=Math.max(m.width/2+1,m.style.frame[0]*m.scale/2)
          box.left=m.x-half
          box.right=m.x+half
        }
        lanes.set(m,box)
        blocked.push(box)
      }
      for(const m of units)if(m.core)blocked.push(m.core)
      measured=true
    }
    if(!covered){
      let hidden=false
      for(const [m,box] of lanes){
        if(m===b||left>=m.x+m.width/2+1||end<=m.x-m.width/2-1)continue
        const top=box.top+m.above
        if(y+b.h>top-1&&y<top+m.h+1){hidden=true;break}
      }
      if(!hidden)return 0
    }
    const own=lanes.get(b)
    // above() already adds a one-pixel rim to the candidate.
    const tight=covered&&b.finish&&!tall&&!b.highlight&&b.style
    const half=tight?Math.max(width/2,b.style.frame[0]*b.scale/2-1):0
    const stacked=covered&&b.laneBody&&heroes.find(a=>(a.plainAlly||a.castingAlly)&&a.compact&&a.bounds.right>left&&a.bounds.left<end)
    // A raised enemy reserves a lock caption above the channel.
    const limit=stacked?.castingAlly?68:stacked?48:covered?40:20
    let row=above(x,y,half||b.left,half||b.right,b.above,b.below,blocks,w,limit,own)
    // A tower core can pin the last-hit strip under the space reserved
    // for a defender's selected HP. Try the existing inline readout
    // without moving the hero's dial or changing either tap center.
    const compact=covered?.compact
    if(!row&&tight&&compact?.beside&&!compact.caption){
      const {k,y:anchor}=compact,box=covered.bounds
      const start=Math.round(covered.x-93*k)
      const caption={left:Math.ceil(203*k)+2,width:66}
      const slot={...box,top:anchor-Math.ceil(22*k)-1,right:start+caption.left+caption.width+1}
      if(slot.right<=w-2&&!blocks.some(o=>o!==box&&o!==own&&crosses(slot,o))){
        const fixed=blocks.filter(o=>o!==box)
        fixed.push(slot)
        row=above(x,y,half,half,b.above,b.below,fixed,w,limit,own)
        if(row){
          compact.caption=caption
          Object.assign(box,slot)
        }
      }
    }
    if(!row&&b.laneBody)row=fitWaveBar(b,own,blocks,heroes,w,h,limit,covered)
    if(!row||row.bottom>h-2)return 0
    // Reserve the destination before easing. A second white strip must
    // not chase its neighbor while that neighbor moves into the free row.
    if(row.x!=null){
      own.left=row.left
      own.right=row.right
      b.x=row.x
      if(row.flip){
        b.threatLeft=true
        const left=b.left
        b.left=b.right
        b.right=left
      }
    }
    own.top=row.y-b.above
    own.bottom=row.y+b.below
    return y-row.y
  }
  for(const b of units){
    const {u}=b
    if(u.kind!=='minion')continue
    if(b.laneBody)hasLaneBody=true
    const anchor=b.x
    let lift=soldierLift(b)
    // Only smooth the offset. The camera and the marching soldier
    // still feed the anchor directly, even at a low frame rate.
    if(offsets){
      let prev=offsets.get(u)
      // During a Last Hit hold a wounded soldier may become the next
      // target on any tick. A sliding strip can cross another click
      // area even when both destination rows are clear.
      if(!b.farming&&!b.timer&&b.above<=11&&prev&&prev.life===u.life&&prev.w===w&&prev.h===h&&
         time>=prev.time&&time-prev.time<.25){
        const step=Math.min(5,(time-prev.time)*150)
        const dx=prev.dx||0
        const rise=lift-prev.lift,slide=b.x-anchor-dx
        const ratio=Math.min(1,step/(Math.hypot(rise,slide)||1))
        const eased=prev.lift+rise*ratio,column=anchor+dx+slide*ratio
        // Never spend the short last-hit window animating a white
        // strip behind a hero. The first visible tap must work.
        const left=column-b.width/2,end=left+unitFillWidth(u,b.width)
        if(!b.laneBody||!b.finish||!heroes.some(a=>coversFill(a,left,end,b.y-eased,b.h))){
          lift=eased
          b.x=column
        }
      }
      if(!prev)offsets.set(u,prev={})
      Object.assign(prev,{time,lift,dx:b.x-anchor,w,h,life:u.life})
    }
    if(lift)b.y-=lift
  }

  // The watched hero paints last. A lone badge can still hide HP on
  // a strip behind it. Wait for the final rows so neither strip nor
  // its tap target moves when the badge appears or disappears.
  for(const b of heroes){
    if(!b.primaryControl||b.compact||b.sideStatus!=null||b.smallControl||b.controlShift)continue
    const k=b.heroScale,x=Math.round(b.x-93*k)+93*k,y=Math.round(b.y)
    const label={left:x-42,right:x+42,top:y-29,bottom:y-2}
    if(!heroes.some(a=>a!==b&&crosses(label,a.bounds)))continue
    const fixed=obstacles().filter(o=>o!==b.bounds&&o!==b.body)
    for(const m of units)fixed.push(bounds(m))
    // Try sliding the full badge over the same bar before dropping
    // the text. Keep its duration strip and opening frame clear too.
    if(b.bounds.right-b.bounds.left>=84){
      for(const center of [b.bounds.left+42,b.bounds.right-42]){
        const shifted={left:center-42,right:center+42,top:b.bounds.top,bottom:y-2}
        if(shifted.left<2||shifted.right>w-2||fixed.some(o=>crosses(shifted,o)))continue
        b.controlShift=center-x
        break
      }
      if(b.controlShift)continue
    }
    // Stay inside the reserved horizontal space, including the level
    // dial on the left. A compact icon can grow to 146% on entry.
    for(const center of [x,b.bounds.left+13,b.bounds.right-13]){
      const icon={left:center-12,right:center+12,top:y-28,bottom:y-2}
      if(icon.left<2||icon.right>w-2||fixed.some(o=>crosses(icon,o)))continue
      b.smallControl=true
      b.controlShift=center-x
      break
    }
  }

  // The two versions of Dispel share an icon. Keep the 30% or 35%
  // reduction legible in a narrower slot when the full badge cannot fit.
  for(const b of heroes){
    if(!b.primaryDispel||!b.smallControl||b.compact||b.sideStatus!=null)continue
    const k=b.heroScale,x=Math.round(b.x-93*k)+93*k,y=Math.round(b.y)
    const fixed=obstacles().filter(o=>o!==b.bounds&&o!==b.body)
    for(const m of units)fixed.push(bounds(m))
    for(const center of [x+b.controlShift,b.bounds.left+26,b.bounds.right-26]){
      const slot={left:center-26,right:center+26,top:y-28,bottom:y-2}
      if(slot.left<2||slot.right>w-2||slot.left<b.bounds.left||slot.right>b.bounds.right||
         fixed.some(o=>crosses(slot,o)))continue
      b.controlShift=center-x
      b.dispelLabel=true
      break
    }
  }

  if(!hasLaneBody&&!heroes.some(b=>b.resistingAlly&&!b.compact))return
  // A dashing foe can cover a soldier with just its level dial.
  // Fit the compact row entirely inside the original bar, preserving
  // the hero's center and leaving the soldier's tap circle in place.
  for(const a of heroes){
    if(!a.plainEnemy||a.selection||a.compact||a.rightLevel||a.y<0||a.y>=h)continue
    const k=a.heroScale,left=Math.round(a.x-93*k),y=Math.round(a.y)
    const dial={left:left-56*k,right:left,top:y-17*k,bottom:y+43*k}
    const m=units.find(m=>m.laneBody&&crosses(m.laneBody,dial)&&m.laneBody.right<=left)
    if(!m)continue
    const x=Math.max(Math.round(a.x),Math.ceil(m.laneBody.right)+49),box=a.bounds
    if(x-48<box.left||x+32>box.right||y-6<box.top||y+14>box.bottom)continue
    // Use spare height inside the old frame to keep the compact dial
    // below the player's resource strip and outside the player's tap.
    const front=heroes.find(b=>b.primary&&b.y<y&&crosses(b.bounds,box))
    const floor=front&&Math.ceil(Math.round(front.y)+43*front.heroScale+17*.32)
    const row=floor>y&&floor+14<=box.bottom?floor:y
    a.x=box.x=x
    a.compact={y:row,k:.32}
    a.hideName=true
    Object.assign(box,{left:x-48,right:x+32,top:row-6,bottom:row+14})
  }

  // Keep Resist above the full HP track. When just the level dial
  // covers a soldier, slide the group by at most one dial diameter.
  for(const a of heroes){
    if(!a.resistingAlly||a.will||a.compact||a.controlShift||a.y<0||a.y>=h)continue
    const k=a.heroScale,left=Math.round(a.x-93*k),y=Math.round(a.y)
    const dial={left:left-56*k,right:left,top:y-17*k,bottom:y+43*k}
    const m=units.find(m=>m.laneBody&&crosses(m.laneBody,dial)&&m.laneBody.right<=left)
    if(!m)continue
    const dx=Math.ceil(m.laneBody.right+1-dial.left)
    if(dx>56*k)continue
    const box=a.bounds,slot={...box,x:a.x+dx,left:box.left+dx,right:box.right+dx}
    if(slot.right>w-2||slot.top<2||slot.bottom>h-2||
      obstacles().some(o=>o!==box&&o!==a.body&&crosses(slot,o))||
      units.some(b=>b.laneBody&&crosses(slot,b.laneBody)||b.core&&crosses(slot,b.core)||
        b.u.kind==='minion'&&crosses(slot,bounds(b))))continue
    a.x=slot.x
    Object.assign(box,slot)
  }

  // A wounded soldier can lose its entire silhouette behind an allied
  // strip even after the HP fill has found a free row. Leave the
  // soldier and its tap target in place. Move only a plain ally.
  for(const a of heroes){
    if(!a.plainAlly||a.compact||a.y<0||a.y>=h)continue
    // A teammate taking off behind this ally keeps Resist at its
    // anchor. Clear the overlapping dial regardless of paint order.
    if(!heroes.some(b=>b.resistingAlly&&!b.compact&&framesOverlap(a,b))&&
      !units.some(m=>m.laneBody&&coversFill(a,m.laneBody.x-1,m.laneBody.x+1,m.laneBody.y-1,2)))continue
    const fixed=obstacles().filter(o=>o!==a.bounds)
    for(const m of units){
      if(m.laneBody)fixed.push(m.laneBody)
      if(m.u.kind==='minion'&&(!lanes?.has(m)||offsets))fixed.push(bounds(m))
      if(m.core)fixed.push(m.core)
    }
    // Try the original column first. Stay within half the compact
    // HP track so a small shift cannot detach it from the ally.
    for(const dx of [0,-10,10,-20,20,-30,30]){
      const x=Math.round(a.x)+dx
      const row=above(x,a.y,48,32,6,14,fixed,w,44,null,false,0)
      if(!row||row.bottom>h-2)continue
      a.x=a.bounds.x=x
      a.compact={y:row.y,k:.32}
      a.hideName=true
      Object.assign(a.bounds,row)
      break
    }
  }
}

// A short touch caption can obscure the rider even when its HP bar
// is well clear. Keep the same row and use discrete shifts so the
// label doesn't follow every small change in a shoulder animation.
export function captionShift(slot,heroes,occupied,hud,safe){
  const {home,width,top,bottom,offset,preview}=slot
  const box={left:home,right:home+width,top,bottom}
  // Require a little more clearance before returning to center.
  const gap=offset?-10:0
  if(!(preview&&crosses(box,preview,gap))&&!heroes.some(b=>b.body&&crosses(box,b.body,gap))&&
    !occupied.some(b=>b.strideTip&&crosses(box,b,gap)))return 0
  const step=Math.round((safe.right-safe.left)*.06)
  const blocks=a=>a!==slot&&crosses(box,a,-5)
  function fits(dx){
    box.left=home+dx
    box.right=box.left+width
    return box.left>=safe.left+6&&box.right<=safe.right-6&&
      !(preview&&blocks(preview))&&!heroes.some(b=>b.body&&blocks(b.body))&&!hud.some(blocks)&&!occupied.some(blocks)
  }
  if(offset&&fits(offset))return offset
  // In short landscape the lane prompt can nearly fill the space
  // between the rank card and the skill wheel. Try the exact edge.
  if(preview&&fits(Math.ceil(preview.right+6-home)))return box.left-home
  for(let i=1;i<=3;i++){
    if(fits(i*step))return i*step
    if(fits(-i*step))return -i*step
  }
  return 0
}
