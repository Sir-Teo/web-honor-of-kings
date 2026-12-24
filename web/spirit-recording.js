import {advanceSpirit,makeSpirits,spiritIcon,travelTime} from './vision-spirit.js'
import {floor} from './replay-motion.js'
import {laneNames} from './shadow.js'

// Route geometry belongs to the battlefield. Save only state changes and
// interruptions to a hold, without retaining any live hero, tower or scout.
export function spiritRecorder(){
  const tracks=[]
  function capture(g){
    for(let i=0;i<g.spirits.length;i++){
      const s=g.spirits[i]
      if(s.state==='sealed')continue
      const rows=tracks[i]??=[]
      const last=rows.at(-1)
      if(last?.state===s.state&&last.appeared===s.appeared&&last.holds.length===s.contacts.size&&
        last.holds.every(([id,start,life])=>{
          const c=s.contacts.get(g.heroes[id])
          return c?.start===start&&c.life===life
        }))continue
      const {state,appeared,start,until,readyAt,waker,arrived,ended,dispelled,dispeller,x,y,yaw}=s
      const holds=Array.from(s.contacts,([hero,c])=>[g.heroes.indexOf(hero),c.start,c.life])
      rows.push(g.time,{state,appeared,start,until,readyAt,waker,arrived,ended,dispelled,dispeller,x,y,yaw,holds})
    }
  }
  return {capture,tracks}
}

const sealed={state:'sealed',appeared:undefined,start:undefined,until:undefined,readyAt:undefined,
  waker:undefined,arrived:undefined,ended:undefined,dispelled:false,dispeller:undefined,yaw:undefined}

function restore(s,rows,t,heroes){
  const key=floor(rows,t+1e-8,2)
  s.contacts.clear()
  if(key<0)return Object.assign(s,sealed,s.spawn)
  const {holds,...state}=rows[key+1]
  Object.assign(s,state)
  if(s.state==='running')advanceSpirit(s,t)
  for(const [id,start,life] of holds)s.contacts.set(heroes[id],{start,life})
  return s
}

export function restoreSpirits(game,tracks,t){
  tracks?.forEach((rows,i)=>{
    if(rows&&game.spirits[i])restore(game.spirits[i],rows,t,game.heroes)
  })
}

export function spiritEvents(tracks,heroes){
  if(!tracks)return []
  const events=[],routes=makeSpirits()
  tracks.forEach((rows,i)=>{
    const s=routes[i]
    if(!s||!rows)return
    for(let j=1;j<rows.length;j+=2){
      const shot=rows[j],wake=shot.state==='running'
      if(!wake&&!shot.dispelled)continue
      const caster=wake?shot.waker:shot.dispeller
      if(!heroes[caster])continue
      const hold=rows[j-2]?.holds.find(([id])=>id===caster)
      const at=wake?shot.start:hold?.[1]??shot.ended
      const name=heroes[caster].hero.name+(wake?' woke ':' drove away ')+laneNames[s.lane]+' Vision Spirit'
      events.push({at,caster,name,icon:'assets/map-'+spiritIcon(s,0)+'.png',
        camera(t){
          const p=restore(s,rows,t,heroes)
          if(p.start!==shot.start||t<at||t>(wake?shot.start+travelTime+2:shot.ended+1)||
            p.state==='cooldown'&&t>p.ended+1)return
          return {x:p.x,y:p.y}
        }})
    }
  })
  return events
}
