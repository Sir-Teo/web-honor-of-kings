import {canUseRoam,linkTarget,mirrorRange,mirrorTarget,mirrorSlow,rescueDuration,rescueShield,roamAllies,roamRange,rallyPeak,rallyRamp,rallyDuration} from './roaming.js'
import {linkEnd,linkInterval,linkWarning,startLink} from './starburst.js'
import {teamHealing,pulseEstimate} from './recovery.js'
import {dist} from './kits.js'
import {rescueForecast} from './team-aid.js'
import {horizon} from './skill-threats.js'

// The item still activates on the ordinary tap. This read-only pass
// follows heroes moving into or out of range while the pointer is down.
export function roamAim(g){
  const u=g.player
  if(!canUseRoam(g,u))return
  const name=u.roam.skill.name
  if(name==='Mirror Domain'){
    // The real wave may uncover brush. Its preview never scouts.
    const targets=[]
    for(const h of g.heroes)if(!g.concealed(h,u.team)&&mirrorTarget(u,h,g.time)){
      const caption=h.indomitable>g.time?'Reveal':'Slow '+Math.round(100*mirrorSlow(u))+'%'
      targets.push({target:h,caption})
    }
    return {name,targets,reach:mirrorRange,color:'#9eeaff'}
  }
  const allies=roamAllies(g,u)
  if(name==='Starburst'){
    const ally=linkTarget(u,allies),color='#97ffea'
    if(!ally)return {name,targets:[],reach:roamRange,color,hint:'No ally in range'}
    const link=startLink(u,ally,g.time)
    const plan=teamHealing(g,u.team,null,{u,link})
    const targets=[u,ally].map(target=>{
      const row=plan?.get(target)?.rows.find(r=>r.key==='starburst')
      const amount=Math.round(row?.hp||0),mana=Math.round(row?.mana||0)
      const caption=!row?'Link may break':amount||mana?'+'+pulseEstimate(row):''
      const duration=row?' over '+row.left+(row.left===1?' pulse':' pulses'):''
      const gain=!amount&&mana?'+'+mana+' MP':undefined
      return {target,amount,mana,gain,caption,detail:caption&&caption+duration}
    })
    return {name,targets,reach:roamRange,color,ally}
  }
  if(name==='Rescue'){
    const capacity=rescueShield(u),amount=Math.ceil(capacity),color='#78eaff'
    const label='+'+amount+' shield',base=label+' for '+rescueDuration+'s'
    const targets=allies.map(target=>{
      const forecast=rescueForecast(g,target,capacity)
      if(!forecast)return {target,amount,caption:target===u?label:'',detail:base}
      const {absorbed,saves,lethal}=forecast
      const block='Blocks '+Math.ceil(absorbed)
      const caption=lethal?'Still lethal':saves?'Prevents KO':block
      const detail=base+' · '+block+' damage expected in '+horizon+'s'+(caption===block?'':' · '+caption)
      return {target,amount,caption,detail,color:lethal?'#ffac90':saves?'#99ffbd':color}
    })
    return {name,reach:roamRange,color,targets}
  }
  if(name==='Rally'){
    const peak=Math.round(100*rallyPeak(u)),caption='Up to +'+peak+'%'
    const detail=caption+' movement speed after '+rallyRamp+'s · '+rallyDuration+'s total · 20% in hero combat'
    // Everyone gets the same peak. Keep a single label when heroes stack.
    const summary=caption+(allies.length===1?' speed':' · '+allies.length+' heroes')
    return {name,reach:roamRange,color:'#e0b4ff',targets:allies.map(target=>({
      target,caption:target===u?summary:'',detail,gain:'+'+peak+'%'
    }))}
  }
}

// Send light to both endpoints on the same half-second beat as the
// heal. Derive the phase from the deadline so reverse seeks work too.
export function drawLink(ctx,screen,u,t,reduced,preview){
  const a=preview??u.link.ally
  const [x,y]=screen(u,1),[ex,ey]=screen(a,1)
  const dx=ex-x,dy=ey-y
  const color=dist(u,a)>=linkWarning?'#ffd36c':'#85ffdc'
  ctx.save()
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(ex,ey)
  ctx.strokeStyle='#08253caa'
  ctx.lineWidth=4
  ctx.stroke()
  if(preview)ctx.setLineDash([5,4])
  ctx.strokeStyle=color
  ctx.lineWidth=1.6
  ctx.stroke()
  if(!preview&&!reduced){
    const phase=1-((linkEnd(u.link)-t)/linkInterval%1)
    for(const sign of [-1,1]){
      const k=.5+.5*sign*phase
      const px=x+k*dx,py=y+k*dy
      ctx.beginPath()
      ctx.arc(px,py,4,0,Math.PI*2)
      ctx.fillStyle=color+'70'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(px,py,2,0,Math.PI*2)
      ctx.fillStyle='#f4fffd'
      ctx.fill()
    }
  }
  ctx.restore()
}
