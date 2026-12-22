import {avatarGold} from './hud-text.js'
import {estimate,ultimateEstimate,focusedEnemy} from './score-signals.js'
import {art} from './heroes.js'
import {learnRadius} from './touch-layout.js'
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
  const active=!!(left||ult||focus||gold)
  if(!active&&!slot.reports)return
  slot.reports=active
  if(left){
    const label='~'+left+'s'
    if(b.dataset.timer!==label)b.dataset.timer=label
  }else if(b.dataset.timer)delete b.dataset.timer
  const timer=ult?'~'+ult+'s':''
  if(b.lastElementChild.textContent!==timer)b.lastElementChild.textContent=timer
  const description=avatarGold(b,e,gold)
  if(description!==slot.description){
    slot.description=description
    if(description)b.setAttribute('aria-description',description)
    else b.removeAttribute('aria-description')
  }
  b.classList.toggle('focusCall',focus)
}

export function enemyPortraits(panel,g,activate){
  const enemies=g.heroes.filter(e=>e.team!==g.player.team)
  panel.style.setProperty('--learn-ratio',learnRadius)
  panel.style.setProperty('--enemy-scale',portraitAnchors.size/diameter)
  panel.style.setProperty('--gap-x',gapX)
  panel.style.setProperty('--gap-y',gapY)
  // Touch browsers can hit-test the compatibility click after pointerup.
  // Keep positions stable until then and reject a replacement hero or life.
  const presses=new Map()
  let primary
  panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=event=>presses.delete(event.pointerId)
  const slots=enemies.map(e=>{
    const b=document.createElement('button')
    b.hidden=true
    b.setAttribute('aria-label','Lock '+e.hero.name)
    b.innerHTML=`<i aria-hidden="true"><img alt="" src="${art(e.hero)}"></i><span aria-hidden="true"></span>`
    b.addEventListener('pointerdown',event=>{
      if(event.button)return
      const press={enemy:e,life:e.life,playerLife:g.player.life,inside:false}
      if(event.isPrimary)primary=press
      b.setPointerCapture(event.pointerId)
      presses.set(event.pointerId,press)
    })
    b.onpointerup=event=>{
      const press=presses.get(event.pointerId)
      if(press?.enemy!==e||press.life!==e.life||press.playerLife!==g.player.life)return
      press.inside=b.contains(document.elementFromPoint(event.clientX,event.clientY))
      // Only the primary contact produces a compatibility click.
      if(press.inside&&!event.isPrimary&&event.pointerType==='touch')activate(e,event)
    }
    b.onclick=event=>{
      if(event.detail&&primary&&(!primary.inside||primary.enemy!==e||
         primary.life!==e.life||primary.playerLife!==g.player.life))return
      activate(e,event)
    }
    panel.append(b)
    return {button:b,enemy:e,index:-1,visible:false}
  })
  const line=new Image()
  line.src='assets/portrait-link.png'
  let selected=null,life,count=0,linked,rotated

  // The field already measures HUD obstacles when buttons appear, disappear
  // or resize. Reuse the same rectangles as the origin of the target line.
  function measure(bounds){
    for(const slot of slots){
      if(!slot.visible)continue
      const box=slot.box=slot.button.getBoundingClientRect()
      if(box.width&&box.height)bounds.push(box)
    }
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
    for(const slot of slots){
      const {button:b,enemy:e}=slot
      if(!enabled||!g.portraitVisible(e,hidden)){
        if(slot.visible){
          slot.visible=false
          b.style.visibility='hidden'
          b.style.removeProperty('--hp')
          b.classList.remove('chosen')
          b.removeAttribute('aria-pressed')
          reports(slot,g,false)
        }
        if(!holding&&slot.index>=0){slot.index=-1;b.hidden=true}
        continue
      }
      const index=holding&&slot.index>=0?slot.index:next++
      if(index!==slot.index){
        slot.box=null
        slot.index=index
        b.style.order=index
        const [x,y]=positions[index]
        b.style.setProperty('--enemy-x',x)
        b.style.setProperty('--enemy-y',y)
      }
      if(!slot.visible){b.hidden=false;b.style.visibility=''}
      const hp=Math.ceil(100*e.hp/e.max),pressed=locked===e,chosen=selected===e&&e.life===life
      if(!slot.visible||hp!==slot.hp)b.style.setProperty('--hp',hp+'%')
      if(!slot.visible||pressed!==slot.pressed){
        b.setAttribute('aria-pressed',pressed)
        b.title=(pressed?'Unlock ':'Lock and attack ')+e.hero.name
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
    if(visible.length)g.lockHero(visible[(i+1)%visible.length])
  }
  function select(e){
    if(e!==selected){selected=e;life=e?.life}
    return selected
  }
  function at(x,y){
    if(!count&&!selected)return null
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
  return {update,cycle,at,hovered,select,measure,drawLink,
    get castTarget(){return linked?.chosen?linked.enemy:null},
    get target(){return selected},
    get expired(){return selected!=null&&selected.life!==life}
  }
}
