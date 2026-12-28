import {directAttackRisks,fireWarning} from './attack-hints.js'
import {tapRangeRisk} from './attack-reach.js'
import {avatarGold} from './hud-text.js'
import {estimate,ultimateEstimate,focusedEnemy} from './score-signals.js'
import {art} from './heroes.js'
import {learnRadius} from './touch-layout.js'
import {cancelRadius} from './skill-wheel.js'
import {portraitAnchors} from './assets/portrait-anchors.js'
import {skillAnchors} from './assets/skill-anchors.js'

// Keep the same origin and responsive margins as the three skill sockets.
const {diameter,attack}=skillAnchors
// The third portrait sits just left of the second skill's upgrade button.
const second=skillAnchors.skills[1]
const gapX=(second.center[0]+second.learn[0]-portraitAnchors.centers[2][0])/diameter
const gapY=(portraitAnchors.centers[1][1]-second.center[1]-second.learn[1])/diameter
const positions=portraitAnchors.centers.map(([x,y])=>[(attack[0]-x)/diameter+.75,(y-attack[1])/diameter+.75])

function reports(slot,g,visible){
  const {button:b,enemy:e}=slot
  const left=visible&&estimate(g,e),ult=visible&&ultimateEstimate(g,e)
  const focus=visible&&focusedEnemy(g,e)
  const gold=visible&&g.settings.avatarGold&&!left
  const ready=visible&&slot.ready
  const active=!!(left||ult||focus||gold||ready)
  if(!active&&!slot.reports)return
  slot.reports=active
  if(left){
    const label='~'+left+'s'
    if(b.dataset.timer!==label)b.dataset.timer=label
  }else if(b.dataset.timer)delete b.dataset.timer
  const timer=ult?'~'+ult+'s':''
  if(b.lastElementChild.textContent!==timer)b.lastElementChild.textContent=timer
  const wealth=avatarGold(b,e,gold)
  const description=ready?(wealth?wealth+' · ':'')+'Tap to lock and attack'+(slot.risk?' · '+slot.risk:''):wealth
  if(description!==slot.description){
    slot.description=description
    if(description)b.setAttribute('aria-description',description)
    else b.removeAttribute('aria-description')
  }
  b.classList.toggle('focusCall',focus)
}

export function enemyPortraits(panel,g,activate,bindCommand){
  const enemies=g.heroes.filter(e=>e.team!==g.player.team)
  panel.style.setProperty('--learn-ratio',learnRadius)
  // Captions reserve the full arc even while some targets are hidden.
  const hud=panel.parentElement.style
  hud.setProperty('--arc-scale',portraitAnchors.size/diameter)
  hud.setProperty('--arc-offset',learnRadius-gapX)
  hud.setProperty('--arc-last',positions.at(-1)[0])
  hud.setProperty('--second-reach',(attack[0]-second.center[0])/diameter+1.25)
  panel.style.setProperty('--gap-y',gapY)
  // Hold the slots until release. The shared tap handler commits touch
  // commands on the lift and rejects drags and delayed native clicks.
  const presses=new Map()
  // A deliberate change supersedes every other pending tap, even if
  // the new lock is cleared before those fingers lift.
  function cancelPresses(){
    for(const press of presses.values())press.canceled=true
  }
  let aim,cancel,releasing,dx=0,dy=0,moved=false
  function anchor(button){
    const {x,y,width,height}=button.getBoundingClientRect()
    return {button,x:x+width/2,y:y+height/2}
  }
  // Preserve the selected center while still letting the row or arc fit
  // the new viewport. A translation alone won't fire ResizeObserver.
  function pin(cancelBox){
    cancel=cancelBox
    const held=aim||presses.values().next().value?.anchor
    if(!held)return
    const current=anchor(held.button)
    if(held.x===current.x&&held.y===current.y)return
    dx+=held.x-current.x
    dy+=held.y-current.y
    panel.style.translate=dx+'px '+dy+'px'
    moved=true
  }
  function unpin(){
    if(aim||presses.size||!panel.style.translate)return
    panel.style.removeProperty('translate')
    dx=dy=0
    moved=true
  }
  panel.onpointercancel=panel.onlostpointercapture=panel.onpointerup=event=>{
    const press=presses.get(event.pointerId)
    if(!press)return
    // Captured mouse releases still get a click outside the button.
    if(event.type==='pointerup'&&event.isPrimary&&!press.handled)
      press.inside=press.button.contains(document.elementFromPoint(event.clientX,event.clientY))
    presses.delete(event.pointerId)
    unpin()
  }
  const slots=enemies.map(e=>{
    const b=document.createElement('button')
    b.hidden=true
    b.setAttribute('aria-label','Lock '+e.hero.name)
    b.innerHTML=`<i aria-hidden="true"><img alt="" src="${art(e.hero)}"></i><span aria-hidden="true"></span>`
    bindCommand?.(b,(event,press)=>{
      // An old Unlock cannot become an attack or replace a newer lock.
      // Losing a different enemy still leaves this portrait tappable.
      const valid=()=>!press.canceled&&press.life===e.life&&press.playerLife===g.player.life&&
        (g.input.lock===press.lock||!g.input.lock&&press.lock?.target!==e)
      if(!valid())return
      if(event.type==='click'&&event.detail&&!press.inside)return
      press.handled=true
      // Mouse clicks arrive after pointerup removed the original press.
      // Keep it through any simulation steps run by the release itself.
      releasing=press
      const before=g.input.lock
      try{activate(e,event,valid)}finally{releasing=null}
      if(!press.canceled&&g.input.lock!==before)cancelPresses()
    },event=>{
      const press={button:b,enemy:e,life:e.life,playerLife:g.player.life,lock:g.input.lock}
      if(event){
        if(event.pointerType!=='mouse')press.anchor=anchor(b)
        b.setPointerCapture(event.pointerId)
        presses.set(event.pointerId,press)
      }
      return press
    })
    panel.append(b)
    return {button:b,enemy:e,index:-1,visible:false}
  })
  const targets=[]
  const line=new Image()
  line.src='assets/portrait-link.png'
  let selected=null,life,count=0,linked,rotated

  // A target may disappear and return between two rendered frames.
  // Check only the enemies under an active finger or skill drag.
  function checkPress(press){
    if(!press.canceled&&!g.portraitVisible(press.enemy))press.canceled=true
  }
  function afterStep(){
    if(selected&&life!=null&&!g.portraitVisible(selected))life=null
    if(releasing)checkPress(releasing)
    if(presses.size)for(const press of presses.values())if(press!==releasing)checkPress(press)
  }

  // A toolbar resize can switch between the arc and a row behind the
  // pinned Cancel circle. Include reserved slots so regaining vision
  // won't move a target. Work from the untranslated centers each time.
  function clearCancel(){
    let left=0,overlap=false
    for(const slot of slots){
      if(slot.index<0)continue
      const box=slot.box
      const gap=cancelRadius(cancel.width)+box.width/2+2
      const y=box.y+box.height/2-dy-cancel.y-cancel.height/2
      if(!box.width||Math.abs(y)>=gap)continue
      const x=box.x+box.width/2-dx-cancel.x-cancel.width/2
      const reach=Math.sqrt(gap*gap-y*y)
      if(Math.abs(x)<reach)overlap=true
      left=Math.min(left,Math.floor(-reach-x))
    }
    const shift=overlap?left:0
    if(dx===shift&&!dy)return
    // Translate the measured bounds with the panel, avoiding another
    // layout read for every target.
    for(const slot of slots)if(slot.index>=0){
      slot.box.x+=shift-dx
      slot.box.y-=dy
    }
    dx=shift;dy=0
    panel.style.translate=dx?dx+'px 0px':''
  }
  // The field already measures HUD obstacles when buttons appear, disappear
  // or resize. Reuse the same rectangles as the origin of the target line.
  function measure(bounds){
    moved=false
    const avoid=cancel&&!aim&&!presses.size
    for(const slot of slots){
      if(!slot.visible&&!(avoid&&slot.index>=0))continue
      const box=slot.box=slot.button.getBoundingClientRect()
      if(slot.visible&&box.width&&box.height){
        const {left,right,top,bottom,width,height}=box
        bounds.push({left,right,top,bottom,width,height,enemyPortrait:true})
      }
    }
    if(avoid)clearCancel()
  }
  function pointAt(slot,angle){
    if(rotated&&rotated!==slot){
      rotated.button.firstElementChild.style.removeProperty('--bearing')
      rotated.bearing=null
    }
    rotated=slot
    if(!slot)return
    const degrees=Math.round(angle*180/Math.PI)+90
    if(degrees===slot.bearing)return
    slot.bearing=degrees
    slot.button.firstElementChild.style.setProperty('--bearing',degrees+'deg')
  }
  function drawLink(ctx,project,target,hidden,w,h,unit){
    if(!linked||linked.enemy!==target||hidden.has(target)||!line.naturalWidth)return pointAt(null)
    const [x,y]=project(target,1)
    if(x<0||x>w||y<0||y>h)return pointAt(null)
    // A compacted row can swap two existing buttons without a resize.
    const box=linked.box??=linked.button.getBoundingClientRect()
    const cx=box.x+box.width/2,cy=box.y+box.height/2
    const angle=Math.atan2(y-cy,x-cx)
    const start=box.width*(linked.pressed ? .78 : .52)
    const length=Math.hypot(x-cx,y-cy)-start-Math.max(7,.6*unit)
    if(!box.width||length<=0)return pointAt(null)
    pointAt(linked.pressed?linked:null,angle)
    // Map the prefab's direction offset onto the tip of the gold arrow.
    const {width,direction}=portraitAnchors.link
    const thickness=Math.max(1.6,box.width*.78*width/direction)
    ctx.save()
    ctx.translate(cx,cy)
    ctx.rotate(angle)
    ctx.globalAlpha=.78
    ctx.drawImage(line,start,-thickness*.375,length,thickness)
    ctx.restore()
  }

  // During a hold, leave each vanished button in place and assign new
  // arrivals the next free slot. Compact into team order on release.
  function update(aiming,hidden,locked=g.lockedHero()){
    linked=null
    const enabled=g.settings.portraits!==false&&g.player.hp
    if(!enabled&&!count)return
    const input=g.input
    const casting=aiming&&selected&&input.preview&&!input.cancel&&!input.castError&&
      (input.castTarget===selected||input.preview.smiteUnit===selected)
    const holding=aiming||presses.size>0
    let next=holding?count:0
    targets.length=0
    for(const slot of slots){
      const e=slot.enemy
      slot.show=enabled&&g.portraitVisible(e,hidden)
      slot.targetIndex=slot.show&&!aiming&&locked!==e&&g.canTapAttack(e)?targets.push(e)-1:-1
    }
    const danger=directAttackRisks(g,targets,hidden)
    for(const slot of slots){
      const {button:b,enemy:e}=slot
      if(!slot.show){
        if(slot.visible){
          // A returning hero needs a fresh tap or drag onto the portrait.
          // Keep the expired selection so a stationary lift cancels the
          // cast instead of falling back to free aim.
          if(selected===e)life=null
          for(const press of presses.values())if(press.button===b)press.canceled=true
          moved=true
          slot.visible=false
          b.style.visibility='hidden'
          b.style.removeProperty('--hp')
          b.removeAttribute('data-attack-ready')
          b.removeAttribute('data-range-risk')
          b.removeAttribute('data-tower-risk')
          b.removeAttribute('title')
          b.classList.remove('chosen')
          b.removeAttribute('aria-pressed')
          reports(slot,g,false)
        }
        if(!holding&&slot.index>=0){slot.index=-1;b.hidden=true}
        continue
      }
      const index=holding&&slot.index>=0?slot.index:next++
      if(index!==slot.index){
        moved=true
        slot.box=null
        slot.index=index
        b.style.order=index
        const [x,y]=positions[index]
        b.style.setProperty('--enemy-x',x)
        b.style.setProperty('--enemy-y',y)
      }
      if(!slot.visible){
        // Refit bars on this frame, including reserved slots whose
        // visibility change will not trigger ResizeObserver.
        moved=true
        b.hidden=false
        b.style.visibility=''
      }
      const hp=Math.ceil(100*e.hp/e.max),pressed=locked===e,chosen=selected===e&&e.life===life
      if(!slot.visible||hp!==slot.hp)b.style.setProperty('--hp',hp+'%')
      const ready=slot.targetIndex>=0
      const badge=ready&&g.settings.attackTiming!==false
      const range=badge?tapRangeRisk(g,e):undefined
      const fire=fireWarning(g,danger?.[slot.targetIndex])
      const risk=range||fire
      if(!slot.visible||pressed!==slot.pressed||slot.ready!==ready||slot.badge!==badge||slot.risk!==risk){
        b.setAttribute('aria-pressed',pressed)
        b.title=(pressed?'Unlock ':ready?'Lock and attack ':'Lock ')+e.hero.name+(risk?' · '+risk:'')
        b.toggleAttribute('data-attack-ready',badge)
        b.toggleAttribute('data-range-risk',!!range)
        if(fire&&!range)b.dataset.towerRisk=fire
        else delete b.dataset.towerRisk
        slot.risk=risk
        slot.ready=ready
        slot.badge=badge
      }
      if(!slot.visible||chosen!==slot.chosen)b.classList.toggle('chosen',chosen)
      if(aiming?chosen&&casting:pressed&&!input.precision&&!input.movePreview)linked=slot
      slot.visible=true
      slot.hp=hp;slot.pressed=pressed;slot.chosen=chosen
      reports(slot,g,true)
    }
    if(rotated!==linked)pointAt(null)
    count=next
  }
  function cycle(){
    const visible=enemies.filter(e=>g.portraitVisible(e))
    const i=visible.indexOf(g.lockedHero())
    if(!visible.length||!g.lockHero(visible[(i+1)%visible.length]))return false
    cancelPresses()
    return true
  }
  function select(e,overCancel=false){
    // Crossing a gap preserves the last target's position. Entering
    // Cancel releases it so a resize can fit the whole row again.
    if(overCancel&&aim){
      aim=null
      if(cancel)moved=true
    }
    if(e!==selected){
      selected=e
      life=e?.life
      if(e)aim=anchor(slots[enemies.indexOf(e)].button)
    }
    return selected
  }
  function endAim(){
    select(null)
    aim=cancel=null
    unpin()
  }
  function at(x,y,touch=false){
    if(!count&&!selected)return null
    // Most drag samples are over open ground. Reject those from the
    // measured HUD bounds without flushing layout after wheel updates.
    // Keep browser hit testing for actual circles and unmeasured slots.
    if(touch&&!selected&&!moved&&!slots.some(({visible,box})=>visible&&
      (!box||x>=box.left-1&&x<=box.right+1&&y>=box.top-1&&y<=box.bottom+1)))return null
    const b=document.elementFromPoint(x,y)?.closest('#portraits button')
    if(b)return select(slots.find(slot=>slot.button===b)?.enemy??null)
    // A hidden button stops participating in hit tests. Preserve the old
    // choice inside its reserved circle so release cannot turn into a shot.
    if(selected){
      const old=slots[enemies.indexOf(selected)].button
      if(old.style.visibility==='hidden'){
        const r=old.getBoundingClientRect()
        if(Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2)<=r.width/2)return selected
      }
    }
    return select(null)
  }
  function hovered(){
    return slots.find(slot=>slot.visible&&slot.button.matches(':hover'))?.enemy??null
  }
  return {update,afterStep,cycle,cancelPresses,at,hovered,select,endAim,measure,drawLink,pin,
    get moved(){return moved},
    get castTarget(){return linked?.chosen?linked.enemy:null},
    get target(){return selected},
    get expired(){return selected!=null&&selected.life!==life}
  }
}
