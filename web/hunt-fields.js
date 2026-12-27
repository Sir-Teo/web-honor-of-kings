import {impactTime} from './match-clock.js'
import {activeField,groundPulse,nextScan} from './pulse-fields.js'
import {enemyDistance} from './targeting.js'
import {bombRadius} from './luban.js'
import {dist} from './kits.js'

// No extrapolation through a chase, a reset or a Falcon dodge.
export function stationaryCamp(g,u,v){
  if(v.moving||v===g.falcon)return false
  const a=v.aggro
  return !a||v.boss||v===g.sprite||!!a.hp&&!g.concealed(a,u.team)&&dist(v,a)<=v.range
}

// Match.tick runs registered fields in queue order, then marked Luban
// ordnance, then homing shots. Stable sorting keeps ties in that order.
// Read only committed sites. A future Air Support roll has no site yet.
export function huntFields(g,u,v,horizon){
  const hits=[]
  if(!stationaryCamp(g,u,v))return hits
  const allied=a=>a.team===u.team&&!a.retired
  for(const {fn,at:due} of g.queue){
    if(due>horizon+1e-8)continue
    const {zone,pulseField:field,scan}=fn
    if(field){
      if(!groundPulse(field)||!allied(field.u)||!activeField(field))continue
      const at=field.times[scan]
      if(enemyDistance(field.u,v,field,field.radius,at)<0)continue
      const first=nextScan(v,field)
      if(scan<first||(scan-first)%field.stride)continue
      hits.push({u:field.u,at,power:field.power,magic:true,name:field.slot?'Storm':'Arrows'})
    }else if(zone?.strike&&(zone.kind==='afterglow'||zone.kind==='prison')){
      const {u:a,power,life}=zone.strike
      if(!allied(a)||life!=null&&life!==a.life)continue
      const at=impactTime(g.time,due-g.time)
      if(enemyDistance(a,v,zone,zone.radius,at)<0)continue
      const prison=zone.kind==='prison'
      hits.push({u:a,at,power:power(v),magic:true,prison,name:prison?'Prison':'Afterglow'})
    }
  }
  for(const b of g.bombs){
    if(b.at>horizon+1e-8||!allied(b.u)||b.kind!=='grenade'&&b.kind!=='air')continue
    const at=impactTime(g.time,b.at-g.time)
    if(enemyDistance(b.u,v,b.center,bombRadius(b.kind),at)<0)continue
    hits.push({u:b.u,at,power:b.damage,magic:false,name:b.kind==='air'?'Air Support':'Grenade'})
  }
  return hits.sort((a,b)=>a.at-b.at)
}
