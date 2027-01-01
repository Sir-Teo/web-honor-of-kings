import {impactCountdown,impactTime} from './match-clock.js'
import {takeoffTick} from './lu-bu.js'
import {recallTick} from './wukong.js'
import {defenseFlight,defenseName,shotCount,shotName} from './structures.js'
import {projectIncoming} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Keep the next HP-bar cost separate from later arrivals. One simulation
// spends shields, applies recovery and checks protection across all bolts.
export function defenseAlert(g,timed=true){
  const u=g.player,t=g.time
  const arrivals=timed&&g.shots.length&&!g.botPlayer&&!g.replay&&g.winner==null?[]:undefined
  const flight=defenseFlight(g.shots,u,timed?t:null,arrivals,g)
  if(!arrivals?.length)return flight
  arrivals.sort((a,b)=>a.at-b.at)
  // A defense bolt disappears as soon as Lu Bu leaves the ground.
  // Only the earlier shots can spend shields or stop the leap.
  const takeoff=takeoffTick(u,t)
  const split=u.halberd?arrivals.findIndex(hit=>hit.at>=takeoff):-1
  let dodge
  if(split>=0){
    const n=shotCount(arrivals,split)
    dodge={at:takeoff,label:'Takeoff dodges '+n+(n===1?' shot':' shots'),dodged:n}
    if(!split)return dodge
    arrivals.length=split
    const count=shotCount(arrivals)
    flight.label=count===1?flight.name+' shot incoming':count+' shots incoming'
  }
  // A hit can interrupt a stationary Recall before a later bolt.
  // Nimbus changes the path itself, so stop at its planned landing.
  const landing=u.nimbus?recallTick(u,t):Infinity
  const protectedNow=g.practice?.guard.has(u)||u.teleportGuards||u.untargetableUntil>impactTime(t,0)
  // Discard the entire uncertain tick, even when its first bolt is known.
  const unknown=arrivals.find(hit=>!Number.isFinite(hit.power))?.at??Infinity
  const hits=arrivals.filter(hit=>hit.at<=landing+1e-8&&hit.at<unknown)
  if(!hits.length)return flight
  for(const hit of hits)if(protectedNow||u.invulnerable>hit.at||!hit.magic&&u.immune>hit.at)hit.prevented=true
  const events=projectIncoming(g,u,hits)
  let remaining=u.hp,index=0
  for(let i=0;i<hits.length;){
    const {at,u:source}=hits[i]
    const start=i
    while(i<hits.length&&hits[i].at===at)i++
    let loss=0,damage=0,label,lethal=false,connected=false
    while(index<events.length&&events[index].hit.at===at){
      const e=events[index++]
      if(e.blocked==='Recall')return flight
      remaining=e.hp
      if(e.blocked)continue
      connected=true
      loss+=e.hpLoss
      damage+=e.damage
    }
    if(!remaining&&curtainReady(u,at)){
      remaining=1
      loss=Math.max(0,loss-1)
      label='Destiny'
    }else if(!remaining&&sanctuaryReady(u,at))label='Revive'
    else if(!remaining){lethal=true;label='Lethal'}
    else label=loss?'−'+Math.max(1,Math.round(loss))+' HP':damage?'Shielded':connected?'Blocked':'Immune'
    const impact={label,remaining,lethal,loss,count:shotCount(hits,start,i)}
    const stop=lethal||label==='Destiny'||label==='Revive'
    if(!start)flight.impact=impact
    else{
      const later={at,name:shotName(source),impact}
      flight.followUps??=[]
      flight.followUps.push(later)
      if(stop)flight.critical=later
    }
    if(stop)return flight
  }
  if(dodge&&hits.length===arrivals.length)flight.takeoff=dodge
  return flight
}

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

// Keep a committed bolt visible while panning. Otherwise show the
// earliest warning that applies to the hero's own position or path.
export function remoteThreat(flight,tower,t,pit){
  if(flight){
    const hit=flight.critical??flight
    if(hit.dodged)return {detail:'Takeoff in '+impactCountdown(hit.at,t),
      badge:'Dodge ×'+hit.dodged,color:'#7cedef',dodge:true}
    return {detail:hit.name+' shot'+(hit.at!=null?' ~'+impactCountdown(hit.at,t):' incoming'),
      badge:hit.impact?.label,color:hit.impact?.lethal?'#ff887e':'#fff'}
  }
  if((pit?.inside||pit?.entering)&&(!tower?.d||pit.at<tower.at)){
    const name=pit.name+(pit.count>1?' ×'+pit.count:'')
    return {detail:name+' · '+impactCountdown(pit.at,t),
      badge:pit.entering?'Entering':'In range',color:'#ffab94'}
  }
  if(tower?.d)return {detail:defenseName(tower.d.kind)+' fires in '+impactCountdown(tower.at,t),
    badge:tower.stormAt?'Storm':tower.cover?'Last minion':null,cover:tower.stormAt?true:tower.cover,color:'#ffd18e'}
}

export function drawRemoteFire(ctx,px,py,safe,controls,occupied,flight,tower,t,pit){
  if(!safe)return
  const threat=remoteThreat(flight,tower,t,pit)
  if(!threat)return
  const box=fireSlot(px,py,safe,controls,occupied)
  if(!box)return
  const {left,top}=box
  const {detail,badge,cover,dodge,color}=threat
  ctx.save()
  ctx.translate(left,top)
  ctx.fillStyle='#24121df2'
  ctx.strokeStyle=dodge?'#7cedef':cover?'#ffb450':'#ff8a69'
  if(cover)ctx.setLineDash([7,4])
  ctx.lineWidth=1.5
  ctx.beginPath()
  ctx.roundRect(0,0,144,44,9)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign='left'
  ctx.font='bold 12px HoK'
  ctx.fillStyle='#ffbd95'
  // Leave six pixels between the heading and the right-aligned status.
  ctx.fillText('Your hero',32,17,46)
  if(badge){
    ctx.textAlign='right'
    ctx.fillStyle=color
    ctx.fillText(badge,138,17,54)
    ctx.textAlign='left'
  }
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
