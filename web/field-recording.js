import {lastImpact} from './hurt.js'
import {recentLosses} from './health-loss.js'
import {spellRecorder} from './spell-recording.js'

// Record only the parts of a unit that the battlefield can display. Never
// retain a live hero, a queued callback, an input device or a target graph.
const shared=['life','max','stun','stunStart','frozen','launchedUntil','launchDuration','petrifiedUntil',
  'moving','action','busy','attackAt','swing','spawnedAt','deadUntil','interrupted','recoilAt','recoilPower',
  'charmAt','charmEnd','captivated']
const heroKeys=[...shared,'level','maxMana','shieldUntil','veil','silence','fearUntil','slow','recall',
  'recallAt','armorUntil','legacyUntil','moonUntil','rush','hiddenUntil','traceUntil','beam','beamStart',
  'beamEnd','chargingAt','dianStart','ramHits','yingMoving','yingAim','recoverUntil','charge','empowered',
  'halberdStart','spinEnd','valiantUntil','slam','lastFight','songEnd','tuneEnd','tunePulse','wardEnd',
  'meteorUntil','wingFinish']
const neutralKeys=[...shared,'next','dark','departedAt','spellAt']
const troopKeys=[...shared,'next','speed']
const structureKeys=['max','shield','shieldAt','shieldLostAt','destroyedAt','plates','attackAt','life',
  'stun','next','focusAt','chain']
const effects=new Set(['number','gold','contact','melee','defenseImpact','ring','line','arrow',
  'sector','seal','bolt','hammer','frost','flash','level','heartHit','soulFade','bowHit','yuHit','earworm',
  'strafeLane','featherRelease','formation','thunder','fist','strike','whirlwind','meteor'])
const properties=kind=>kind==='hero'?heroKeys:kind==='minion'?troopKeys:
  kind==='tower'||kind==='base'?structureKeys:neutralKeys

// Make seekable snapshots of the changing attack and cast clocks. Nested
// pointers (in particular a projectile's owner) never enter the recording.
function snapshot(value){
  const fields={}
  for(const key in value){
    const v=value[key]
    if(v==null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')fields[key]=v
  }
  return fields
}

function channel(record,key,value,time){
  const rows=record.changes[key]
  if(!rows){
    if(value!=null)record.changes[key]=[time,value]
  }else if(!Object.is(value,rows.at(-1))){
    if(rows.at(-2)===time)rows[rows.length-1]=value
    else rows.push(time,value)
  }
}

function motion(record,u,t){
  const last=record.times.length-1
  if(last>=0&&record.times[last]===t){
    record.times.pop()
    record.points.length-=4
  }
  const x=Math.round(u.x*256),y=Math.round(u.y*256)
  const angle=u.moving&&u.runYaw!=null?u.runYaw:Math.atan2(u.face.x,u.face.y)
  const turn=Math.round(angle*32767/Math.PI)&65535
  const stride=Math.round((u.runDistance||0)*128)
  const p=record.points
  // A pair of identical samples is sufficient for a stationary interval.
  if(p.length>=8&&p.at(-4)===x&&p.at(-3)===y&&p.at(-2)===turn&&p.at(-1)===stride&&
      p.at(-8)===x&&p.at(-7)===y&&p.at(-6)===turn&&p.at(-5)===stride){
    record.times[record.times.length-1]=t
    return
  }
  record.times.push(t)
  p.push(x,y,turn,stride)
}

function watchUnit(record,u,t,due,cache){
  const changed=cache.alive!==!!u.hp||cache.moving!==u.moving||cache.life!==u.life||
    cache.action!==u.action||cache.attackAt!==u.attackAt||cache.busy!==u.busy
  if(changed||due){
    motion(record,u,t)
    cache.alive=!!u.hp
    cache.moving=u.moving
    cache.life=u.life
    cache.action=u.action
    cache.attackAt=u.attackAt
    cache.busy=u.busy
  }
  // Sample health drops immediately. Fractional regeneration can wait for
  // the next position sample. Keep living units above zero when rounding.
  if(due||changed||u.hp<cache.hp||u.hp-cache.hp>=1){
    channel(record,'hp',Math.ceil(u.hp),t)
    cache.hp=u.hp
    if(u.hero){
      channel(record,'mana',Math.ceil(u.mana),t)
      channel(record,'shield',Math.ceil(u.shield),t)
    }
  }
  const hit=lastImpact(u)
  if(hit!==cache.hit){
    cache.hit=hit
    channel(record,'replayHit',{...hit},t)
  }
  const keys=properties(u.kind)
  if(cache.bomb!==u.bomb){
    cache.bomb=u.bomb
    channel(record,'bomb',u.bomb?{until:u.bomb.until,color:u.bomb.color}:null,t)
  }
  if(cache.flux!==u.flux){
    cache.flux=u.flux
    channel(record,'flux',u.flux?{until:u.flux.until}:null,t)
  }
  if(!u.hero&&!u.boss&&keys!==structureKeys&&!changed&&!due)return
  for(const key of keys)channel(record,key,u[key],t)
  if(cache.defeat!==u.defeat){
    cache.defeat=u.defeat
    channel(record,'defeat',u.defeat?{...snapshot(u.defeat),visible:true}:null,t)
  }
  if(u.hero){
    if(cache.volley!==u.volley){
      cache.volley=u.volley
      const v=u.volley
      channel(record,'volley',v?{start:v.start,end:v.end,direction:{...v.direction}}:null,t)
    }
    const losses=recentLosses(u)
    if(losses?.at(-1)!==cache.loss){
      cache.loss=losses.at(-1)
      channel(record,'replayLosses',losses.slice(),t)
    }
    if(cache.defenseItems!==u.defenseItems){
      cache.defenseItems=u.defenseItems
      channel(record,'defenseItems',u.defenseItems?new Set(u.defenseItems):null,t)
    }
    if(cache.master!==u.master){
      cache.master=u.master
      channel(record,'master',u.master?snapshot(u.master):null,t)
    }
    if(cache.yingCast!==u.yingCast){
      cache.yingCast=u.yingCast
      channel(record,'yingCast',u.yingCast?snapshot(u.yingCast):null,t)
    }
    const m=u.swingMotion
    if(cache.swing!==m||cache.step!==m?.step||cache.fired!==m?.fired){
      cache.swing=m;cache.step=m?.step;cache.fired=m?.fired
      channel(record,'swingMotion',m?snapshot(m):null,t)
    }
    const cast=u.castMotion
    if(cache.cast!==cast||cache.castStep!==cast?.step){
      cache.cast=cast;cache.castStep=cast?.step
      channel(record,'castMotion',cast?{...snapshot(cast),pair:cast.pair?.slice()}:null,t)
    }
  }
  if(u.boss&&(cache.impact!==u.impact||cache.pulse!==u.impact?.index)){
    cache.impact=u.impact
    cache.pulse=u.impact?.index
    channel(record,'impact',u.impact?{...snapshot(u.impact),face:{...u.impact.face}}:null,t)
  }
}

export function fieldRecorder(){
  const actors=[],units=new WeakMap(),events=[],seen=new WeakMap(),shots=[],flying=new Map()
  const spells=spellRecorder(units)
  let next=0
  function capture(g,force){
    const t=g.time,due=force||t+1e-7>=next
    if(due)next=t+(t<2400?.1:.2)
    present.clear()
    for(let i=0;i<g.units.length;i++){
      const u=g.units[i]
      present.add(u)
      let cache=units.get(u)
      if(!cache){
        const record={kind:u.kind,team:u.team,changes:{},times:[],points:[]}
        if(u.kind==='minion'){
          record.skin=u.skin
          record.lane=u.lane
          record.shadow=!!u.shadowVanguard
        }else record.slot=i
        const id=actors.push(record)-1
        active.add(u)
        cache={record,id}
        units.set(u,cache)
      }
      watchUnit(cache.record,u,t,due,cache)
    }
    // A newly spawned minion may appear after its attacker in the unit list.
    for(const d of g.defenses)channel(units.get(d).record,'focus',units.get(d.focus)?.id??null,t)
    for(const u of g.heroes)if(u.hero.id===184)
      channel(units.get(u).record,'recipient',units.get(u.recipient)?.id??null,t)
    spells.capture(g)
    // Minions can die and leave the unit list within one tick.
    for(const u of active){
      if(!present.has(u)||u.kind==='minion'&&!u.hp){
        units.get(u).record.end=t
        active.delete(u)
      }
    }
    for(const f of g.fx){
      if(!effects.has(f.kind))continue
      const last=seen.get(f)
      // Xiao Qiao turns the existing warning into a longer vortex on hit.
      if(last&&last.start===f.start&&last.duration===f.duration&&last.active===f.active&&
        last.text===f.text&&last.end.x===f.end.x&&last.end.y===f.end.y)continue
      if(last)last.until=t
      const event={...snapshot(f),p:{x:f.p.x,y:f.p.y},end:{x:f.end.x,y:f.end.y},
        at:t,until:f.start+f.duration}
      if(f.strafe)event.strafe=snapshot(f.strafe)
      if(f.kind==='meteor'){
        event.targetId=units.get(f.target)?.id
        if(event.targetId==null)continue
      }
      events.push(event)
      seen.set(f,event)
    }
    // Save released projectiles at combat tick frequency. An attack that
    // was interrupted before its release must never appear in playback.
    for(const s of g.shots){
      if(s.done||s.launch||s.meleeAt!=null||s.u.windup===s)continue
      let path=flying.get(s)
      if(!path){
        const from=units.get(s.u)?.id,to=units.get(s.v)?.id
        if(from==null||to==null)continue
        path={from,to,at:t,props:snapshot(s),points:[]}
        shots.push(path)
        flying.set(s,path)
      }
      const p=path.points
      if(p.at(-5)===t)p.length-=5
      p.push(t,s.x,s.y,s.height??1.4,s.travel??0)
    }
    for(const [s,path] of flying)if(path.points.at(-5)!==t){
      path.until=t
      flying.delete(s)
    }
  }
  const active=new Set(),present=new Set()
  function finish(){
    for(const a of actors){
      a.times=Float64Array.from(a.times)
      a.points=Int32Array.from(a.points)
    }
    for(const s of shots)s.points=Float32Array.from(s.points)
    return {version:1,actors,events,shots,spells:spells.finish()}
  }
  return {capture,finish}
}
