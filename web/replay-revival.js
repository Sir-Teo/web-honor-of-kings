import {floor} from './replay-motion.js'
import {reviveDelay} from './sanctuary.js'
import {respawnClock} from './respawn.js'

export function revivalEvents(field,heroes){
  const events=[]
  let caster=-1
  for(const a of field?.actors??[]){
    if(a.kind!=='hero')continue
    const hero=heroes[++caster]?.hero
    const rows=a.changes?.sanctuary,sight=a.changes?.replaySight
    if(!hero||!rows)continue
    for(let i=0;i<rows.length;i+=2){
      const at=rows[i]
      if(!rows[i+1]||!Number.isFinite(at))continue
      const index=sight?floor(sight,at,2):-1
      events.push({at,caster,name:hero.name+' · Sage’s Sanctuary',revival:true,
        sight:index<0?1<<a.team:sight[index+1]})
    }
  }
  return events
}

export function revivalStatus(hero,time){
  if(!hero.sanctuary&&!hero.deadUntil&&hero.level)return 'Lv. '+hero.level+' · Defeated'
  const state=hero.sanctuary?'Reviving':'Defeated'
  return state+(hero.deadUntil>time?' · '+respawnClock(hero,time):'')
}

// Dead heroes remain absent from the ordinary target markers. Anchor the
// countdown to the validated landing point, even after an airborne defeat.
export function revivalMarkers(ctx,icon,frame,time,size,selected){
  if(!icon?.naturalWidth)return
  for(const [i,u] of frame.heroes.entries()){
    const p=u.sanctuary
    if(!p||u.hp||u.missing||!(u.deadUntil>time))continue
    const r=i===selected?14:10
    const bound=n=>Math.max(r+2,Math.min(size-r-2,n*size/100))
    const x=bound(p.x),y=bound(p.y)
    const arc=(Math.min(1,(u.deadUntil-time)/reviveDelay)*2-.5)*Math.PI
    ctx.save()
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fillStyle='#10233f'
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.drawImage(icon,x-r,y-r,r*2,r*2)
    ctx.restore()
    ctx.strokeStyle='#091629'
    ctx.lineWidth=4
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x,y,r,-Math.PI/2,arc)
    ctx.strokeStyle='#ffdf83'
    ctx.lineWidth=2.5
    ctx.stroke()
    ctx.restore()
  }
}
