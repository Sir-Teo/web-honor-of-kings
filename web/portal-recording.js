import {floor,move} from './replay-motion.js'

// Store destination actor indices. A minion can move while being targeted,
// and several heroes can channel to the same minion at the same time.
export function portalRecorder(g,units){
  const {x,y}=g.sprite.spawn
  const states=[],arrivals=[],previous=new Map()
  let open=false,ready=0
  function capture(){
    const p=g.portal
    let changed=open!==p.open||ready!==p.ready
    open=p.open
    ready=p.ready
    for(const u of g.heroes){
      const cast=(p.channel?.u===u?p.channel:u.teleport)??undefined
      if(cast===previous.get(u))continue
      if(cast)previous.set(u,cast)
      else previous.delete(u)
      changed=true
    }
    if(!changed)return
    const casts=[]
    for(const [u,c] of previous){
      const to=units.get(c.v)?.id
      if(to!=null)casts.push({caster:g.heroes.indexOf(u),from:units.get(u).id,to,end:c.end,duration:c.duration,lane:c===p.channel})
    }
    if(states.at(-2)===g.time)states.length-=2
    states.push(g.time,{open,ready,casts})
  }
  return {capture,arrivals,finish:()=>states.length||arrivals.length?{x,y,states,arrivals}:undefined}
}

export function portalEvents(portals,heroes){
  const events=[],seen=new Set()
  const states=portals?.states??[]
  for(let i=0;i<states.length;i+=2){
    for(const {caster,end,lane} of states[i+1].casts){
      // A second channel opening or closing also snapshots active casts.
      const key=caster+'/'+end
      if(seen.has(key)||!heroes[caster])continue
      seen.add(key)
      events.push({at:states[i],caster,name:(lane?'Clash Lane portal':'Teleport')+' · '+heroes[caster].hero.name})
    }
  }
  return events
}

export function portalAt(field,t,resolve){
  const track=field?.portals
  if(!track)return
  const {states,x,y}=track,i=floor(states,t,2)
  if(i<0)return
  const {open,ready,casts}=states[i+1]
  const channels=[]
  for(const cast of casts){
    const {caster,from,to,end,duration,lane}=cast
    const actor=field.actors[to]
    if(t>=actor.end)continue
    if(resolve){
      channels.push({u:resolve(from),v:resolve(to),end,duration,lane})
    }else{
      const v={hp:1}
      move(v,actor,t)
      channels.push({caster,u:{team:field.actors[from].team},v,end,duration,lane})
    }
  }
  return {x,y,open,ready,channels}
}

export function restorePortals(game,field,units,t){
  if(!field.portals)return
  const state=portalAt(field,t,i=>units[i].u)
  for(const hero of game.heroes)hero.teleport=null
  const portal=game.portal
  portal.open=state?.open??false
  portal.ready=state?.ready??0
  portal.channel=null
  if(!state)return
  for(const c of state.channels){
    if(c.lane)portal.channel=c
    else c.u.teleport=c
  }
}
