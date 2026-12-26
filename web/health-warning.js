import {lowHealth} from './allies.js'
import {healthMotion as clip} from './assets/low-health.js'

// Shop and remote scouting report only actual HP damage, after shields.
export function livingHealth(g){
  const u=g.player,hit=g.incoming?.at(-1)
  const loss=hit&&hit.at+2>g.time+1e-8?Math.ceil(hit.amount):0
  return {ratio:Math.min(1,u.hp/u.max),percent:Math.min(100,Math.ceil(100*u.hp/u.max)),
    kind:loss?'hit':lowHealth(u)?'low':'alive',loss}
}

export function updateSelfHealth(node,g){
  const {percent,kind,loss}=livingHealth(g)
  const label='You '+percent+'%',amount=loss?'Hit −'+loss:Math.ceil(g.player.hp)+' HP'
  if(node.firstChild.textContent!==label){
    node.firstChild.textContent=label
    node.style.setProperty('--remaining',percent+'%')
  }
  if(node.lastChild.textContent!==amount)node.lastChild.textContent=amount
  if(node.dataset.life!==kind)node.dataset.life=kind
}

const enterEnd=clip.enter.length-1
const startLoop=enterEnd*clip.exitTime
const blendFrames=enterEnd*clip.blend
function sample(track,frame){
  if(frame>=track.length-1)return track.at(-1)
  const i=Math.floor(frame)
  return track[i]+(track[i+1]-track[i])*(frame-i)
}

function pulseAt(phase,age,from){
  if(!phase)return from*sample(clip.exit,age)/clip.exit[0]
  const elapsed=Math.max(0,age-(from?0:startLoop))
  const pulse=sample(phase,elapsed%(phase.length-1))
  if(elapsed>=blendFrames)return pulse
  const initial=from||sample(clip.enter,age)
  return initial+(pulse-initial)*elapsed/blendFrames
}

// Use the battle clock so the pulse freezes in pause and while a tab is hidden.
// The controller gives the blend to Rid_01. Reuse it for direct critical hits
// and smooth the handoff between looping states when HP crosses 10%.
export function warningAlpha(){
  let phase=null,start=0,from=0,alpha=0
  return (player,t,reduced=false,enabled=true)=>{
    const hidden=!enabled||!player.hp||player.sanctuary
    if(hidden||t<start){
      phase=null
      start=t
      alpha=from=0
      if(hidden)return 0
    }
    const next=lowHealth(player)?(player.hp<player.max/10?clip.critical:clip.low):null
    if(reduced){
      phase=next
      start=t
      from=null
      alpha=next===clip.low ? .4 : next===clip.critical ? .6 : 0
      return alpha
    }
    if(phase!==next||from===null){
      from=alpha
      start=t
      phase=next
    }
    if(!phase&&!alpha)return 0
    alpha=pulseAt(phase,(t-start)*clip.rate,from)
    return alpha
  }
}

export function bindHealthWarning(node,game){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const opacity=warningAlpha()
  let previous=0
  return remainder=>{
    const alpha=opacity(game.player,game.time+remainder,motion.matches,game.settings.healthWarning!==false)
    if(alpha===previous)return
    if(!alpha||!previous)node.hidden=!alpha
    node.style.opacity=alpha.toFixed(4)
    previous=alpha
  }
}
