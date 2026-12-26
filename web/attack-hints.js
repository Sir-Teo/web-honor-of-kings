import {attackHint as clip} from './assets/attack-hints.js'
import {attackButtons} from './assets/attack-buttons.js'
import {crystalFinish} from './structures.js'
import {lastHitHint} from './lane-impact.js'

const diameter=attackButtons.tower.size
const lightSize=clip.size.map(n=>100*n/diameter+'%').join(' ')
const scale=(w,h)=>'scale('+w/diameter+','+h/diameter+')'

// Only allocate the animated layers when a structure comes into reach.
// The steady light underneath them also works with reduced motion.
function structureLight(button){
  const parent=button.querySelector('.attackLight')
  const layer=()=>parent.appendChild(document.createElement('i'))
  const outer=layer(),fixed=layer(),spin=layer(),inner=layer()
  fixed.style.transform=scale(...clip.size)
  spin.className='spin'
  const spinScale=scale(...clip.spin)
  function draw(el,alpha,w,h){
    el.style.opacity=alpha
    if(alpha>0)el.style.transform=scale(w,h)
  }
  return index=>{
    const [a,w,h,b,angle,c,d,iw,ih]=clip.frames[index]
    draw(outer,a,w,h)
    fixed.style.opacity=b
    spin.style.opacity=c
    if(c>0)spin.style.transform=spinScale+' rotate('+angle+'deg)'
    draw(inner,d,iw,ih)
  }
}

export function bindAttackHints(g,{minion,tower},reduced){
  minion.style.setProperty('--light-size',lightSize)
  tower.style.setProperty('--light-size',lightSize)
  let tick,hover,shots,unitCount,enabled=false,lethal=false,structure=null
  let start,paint,index=-1,finishing=false
  const end=clip.frames.length-1
  return (steps,remainder,previews)=>{
    const {settings,player,input,time}=g
    const active=settings.advanced&&settings.lastHitHints&&player.hp>0
    // Input can switch targets between simulation ticks. Avoid repeating
    // the lane forecast and both scans for identical presentation frames.
    const changed=steps||tick!==time||hover!==input.hover||shots!==g.shots||unitCount!==g.units.length
    if(active!==enabled||active&&changed){
      tick=time
      hover=input.hover
      shots=g.shots
      unitCount=g.units.length
      enabled=active
      const reach=active&&g.attackReach()
      const unit=active&&g.auxiliaryTarget('minion',reach,1,previews)
      const hint=!!unit&&lastHitHint(g,unit,previews)
      if(hint!==lethal){
        lethal=hint
        minion.classList.toggle('empowered',hint)
      }
      const target=active&&g.auxiliaryTarget('tower',reach)
      const next=target&&!g.damageBlocked(target)?target:null
      const finish=next?.kind==='base'&&crystalFinish(g,player)===next
      if(finish!==finishing){
        finishing=finish
        tower.classList.toggle('finalHit',finish)
        if(finish)tower.setAttribute('aria-description','Final hit ready')
        else tower.removeAttribute('aria-description')
      }
      if(next!==structure){
        if(start!=null&&paint)paint(end)
        structure=next
        tower.classList.toggle('empowered',!!next)
        // A change to the system preference can precede the media event.
        start=next&&!matchMedia(reduced.media).matches?time:null
        index=-1
      }
    }
    if(start==null)return
    const frame=reduced.matches?end:Math.min(end,Math.floor((time-start+remainder)*clip.rate+1e-8))
    if(frame===index)return
    index=frame
    paint??=structureLight(tower)
    paint(index)
    if(index===end)start=null
  }
}
