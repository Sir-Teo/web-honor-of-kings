import {floor,move} from './replay-motion.js'
import {frameSight} from './vision.js'

// Capture the visibility decision before packing positions. A hero can enter
// a bush, be exposed and disappear between two ordinary movement samples.
export function visionRecorder(match,channel,blue){
  const red=frameSight(match),scouts=[]
  let previous=[]
  function capture(g){
    blue.refresh(0)
    red.refresh(1)
    if(!g.scouts.length&&!previous.length)return
    if(previous.length===g.scouts.length&&g.scouts.every((s,i)=>{
      const p=previous[i]
      return s.team===p.team&&s.x===p.x&&s.y===p.y&&s.range===p.range&&s.until===p.until
    }))return
    previous=g.scouts.map(({team,x,y,range,until})=>({team,x,y,range,until}))
    if(scouts.at(-2)===g.time)scouts.length-=2
    scouts.push(g.time,previous)
  }
  function actor(g,u,cache){
    const {record}=cache
    let mask
    if(!u.hp)mask=deathSight(u.defeat)
    else if(u.kind==='tower'||u.kind==='base')mask=3
    else if(u.team===0)mask=1+(g.concealed(u,1,red)?0:2)
    else if(u.team===1)mask=(g.concealed(u,0,blue)?0:1)+2
    else mask=(g.concealed(u,0,blue)?0:1)+(g.concealed(u,1,red)?0:2)
    const changed=mask!==cache.sight
    if(changed){
      cache.sight=mask
      channel(record,'replaySight',mask,g.time)
    }
    if(u.hero){
      // The opposing team is the only one that needs a last known point.
      // Keep one mutable scratch point until the hero actually disappears.
      const seen=mask&(1<<(1-u.team))
      if(seen&&u.hp){
        const p=cache.spotted??={}
        p.x=u.x;p.y=u.y;p.at=g.time
      }else if(seen&&u.defeat&&cache.defeat!==u.defeat){
        const {x,y,at}=u.defeat
        channel(record,'replayLastSeen',{x,y,at},g.time)
        cache.spotted=null
      }else if(!seen&&cache.spotted){
        channel(record,'replayLastSeen',cache.spotted,g.time)
        cache.spotted=null
      }
    }
    return changed
  }
  return {capture,actor,track:{version:1,scouts}}
}

export function deathSight(d){
  return (d?.visible?1:0)|(d?.redVisible?2:0)
}

export function hasVision(field){
  return field?.vision?.version===1&&Array.isArray(field.vision.scouts)&&Array.isArray(field.actors)&&
    field.actors.filter(a=>a?.kind==='hero'&&a.changes?.replaySight?.length).length===10
}

function at(rows,t){
  if(!rows)return
  const i=floor(rows,t,2)
  if(i>=0)return rows[i+1]
}

export function scoutsAt(field,t){
  return at(field.vision.scouts,t)??[]
}

export function visibleTo(mask,team){
  return team==null||!!(mask&(1<<team))
}

// The overhead view uses the same actor identifiers as the field. Anonymous
// map dots are sampled less often and have no stable identity during a wave.
export function mapVision(field,heroes){
  const units=field.actors.map(a=>({team:a.team,kind:a.kind,range:a.range}))
  const members=units.filter(u=>u.kind==='hero')
  members.forEach((u,i)=>u.hero=heroes[i].hero)
  const game={units,heroes:members,scouts:[],time:0}
  const sight=frameSight(game)
  function seek(t,team){
    game.time=t
    game.scouts=scoutsAt(field,t)
    const markers=[]
    for(const [i,a] of field.actors.entries()){
      const u=units[i]
      if(t<a.times[0]||t>=a.end){u.hp=0;continue}
      u.hp=at(a.changes.hp,t)
      u.missing=!visibleTo(at(a.changes.replaySight,t),team)
      if(u.hero)u.lastSeen=u.missing?at(a.changes.replayLastSeen,t):null
      if(!u.hp||u.missing)continue
      move(u,a,t,at(a.changes.replayTravel,t))
      if(a.mapKind){
        const kind=a.mapKind+((a.mapKind==='overlord'||a.mapKind==='tyrant')&&at(a.changes.dark,t)?'-dark':'')
        markers.push({kind,team:u.team,x:u.x,y:u.y})
      }
    }
    sight.refresh(team)
    return {heroes:members,scouts:game.scouts,units,markers,sight}
  }
  return seek
}
