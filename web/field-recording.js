import {lastImpact} from './hurt.js'
import {recentLosses} from './health-loss.js'
import {spellRecorder} from './spell-recording.js'
import {skillTravel,watchSkills} from './skill-recording.js'
import {shadowThreat} from './shadow-warning.js'
import {watchBar} from './bar-recording.js'
import {coinRecorder} from './coin-recording.js'
import {portalRecorder} from './portal-recording.js'

// Record only the parts of a unit that the battlefield can display. Never
// retain a live hero, a queued callback, an input device or a target graph.
const shared=['life','max','stun','stunStart','frozen','launchedUntil','launchDuration','petrifiedUntil',
  'moving','action','busy','attackAt','swing','spawnedAt','deadUntil','interrupted','recoilAt','recoilPower',
  'charmAt','charmEnd','captivated']
const heroKeys=[...shared,'level','maxMana','resolve','shield','shieldUntil','veil','silence','silenceStart',
  'immune','indomitable','wounded','imperil','imperilItem','fearUntil','slow','recall',
  'lightUntil','lightShield','bloodUntil','furyShield','iceUntil','iceBarrier','manaShieldUntil','manaShield',
  'rescueUntil','rescue','stormUntil','stormShield',
  'recallAt','armorUntil','legacyUntil','moonUntil','rush','hiddenUntil','detected','traceUntil','beam','beamStart',
  'beamEnd','chargingAt','dianStart','ramHits','yingMoving','yingAim','willUntil','stacks','recoverUntil','charge','empowered',
  'halberdStart','enchant','spinEnd','valiantUntil','slam','lastFight','songEnd','tuneEnd','tunePulse','wardEnd',
  'meteorUntil','wingFinish','wingSpeed','monkeyCast','landedAt','returnedAt','shroud','whirlUntil',
  'winds','summoning','spirit','fullSpiritAt','heavyAt','overcharge','fury','rising','soulUntil',
  'invulnerable','dewUntil','sharedDewUntil','healPulse','levelAt','fade','burning','burningUntil',
  'sharedAura','sharedAuraAt']
const neutralKeys=[...shared,'next','dark','departedAt','pitIndex','spellAt']
const troopKeys=[...shared,'next','speed']
const structureKeys=['max','shield','shieldAt','shieldLostAt','destroyedAt','plates','attackAt','life',
  'stun','next','focusAt','chain']
const effects=new Set(['number','gold','contact','melee','defenseImpact','ring','line','arrow',
  'sector','seal','bolt','hammer','frost','flash','level','heartHit','soulFade','bowHit','yuHit','earworm',
  'strafeLane','featherRelease','barrageEnd','formation','thunder','fist','strike','whirlwind','meteor',
  'spear','vault','bladeSweep','prison','winter','healing','smite'])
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

function watchTravel(record,u,t,cache){
  const travel=skillTravel(u)
  const before=cache.before??={face:{}}
  const previous=before.t<t&&before.alive&&before.life===u.life
  // A standard Recall snaps home. Nimbus flies to the fountain instead.
  const blink=previous&&(u.returnedAt>before.t||u.teleportedAt>before.t||
    u.common==='flash'&&u.commonReady>t&&u.commonReady>before.ready)
  // Preserve both sides of teleports, including short ones near the caster.
  if(previous&&(travel&&!cache.travel||blink)){
    if(record.times.at(-1)<before.t)motion(record,before,before.t)
    if(blink){
      record.blinks??=[]
      record.blinks.push(t)
    }
  }
  const sample=travel||cache.travel||blink
  if(travel!==!!cache.travel)channel(record,'replayTravel',travel,travel&&previous?before.t:t)
  cache.travel=travel
  before.t=t;before.life=u.life;before.alive=!!u.hp;before.ready=u.commonReady||0
  before.x=u.x;before.y=u.y;before.runDistance=u.runDistance
  before.face.x=u.face.x;before.face.y=u.face.y
  before.moving=u.moving;before.runYaw=u.runYaw
  return sample
}

function watchUnit(record,u,t,due,cache){
  if(u.hero&&watchTravel(record,u,t,cache))due=true
  // A cancelled draw can end between position samples. Store just the
  // bow state so seeking never retains a live shot or its target graph.
  if(u.skin==='archer0'||u.skin==='archer1')channel(record,'drawingArrow',!!u.windup,t)
  const changed=cache.interrupted!==u.interrupted||cache.alive!==!!u.hp||cache.moving!==u.moving||cache.life!==u.life||
    cache.action!==u.action||cache.attackAt!==u.attackAt||cache.busy!==u.busy
  if(changed||due||u.chargingAt!=null){
    motion(record,u,t)
    cache.interrupted=u.interrupted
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
    }
  }
  const hit=lastImpact(u)
  if(hit!==cache.hit){
    cache.hit=hit
    channel(record,'replayHit',{...hit},t)
  }
  if(cache.bomb!==u.bomb){
    cache.bomb=u.bomb
    channel(record,'bomb',u.bomb?{until:u.bomb.until,color:u.bomb.color,radius:u.bomb.radius}:null,t)
  }
  const {keys,values}=cache
  if(!u.hero&&!u.boss&&keys!==structureKeys&&!changed&&!due)return
  // Most channels hold their value for hundreds of ticks. Compare against
  // the previous sample before looking up a variable-length history.
  for(let i=0;i<keys.length;i++){
    const key=keys[i],value=u[key]
    if(Object.is(values[i],value))continue
    values[i]=value
    channel(record,key,value,t)
  }
  if(cache.defeat!==u.defeat){
    cache.defeat=u.defeat
    channel(record,'defeat',u.defeat?{...snapshot(u.defeat),visible:true}:null,t)
  }
  if(u.hero){
    // The first draw after a seek can be partway through an idle loop.
    // Use the tick when control returned, even if the rig loads later.
    const free=u.hp&&!(u.stun>t||u.busy>t||u.swingMotion?.poseEnd>t&&u.action===u.swingMotion.action)
    const stride=free?(u.moving?'Run':'Idle'):null
    if(stride&&stride!==cache.stride)channel(record,'replayStrideAt',t,t)
    cache.stride=stride
    watchSkills(record,u,t,cache,channel)
    if(cache.holyMark!==u.holyMark){
      cache.holyMark=u.holyMark
      channel(record,'holyMark',u.holyMark?{until:u.holyMark.until}:null,t)
    }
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
    if(cache.cloudStep!==u.cloudStep){
      cache.cloudStep=u.cloudStep
      channel(record,'cloudStep',u.cloudStep?{...u.cloudStep}:null,t)
    }
    if(cache.yingCast!==u.yingCast){
      cache.yingCast=u.yingCast
      channel(record,'yingCast',u.yingCast?snapshot(u.yingCast):null,t)
    }
    const m=u.swingMotion
    if(cache.swing!==m||cache.step!==m?.step||cache.fired!==m?.fired||cache.landed!==m?.landed){
      cache.swing=m;cache.step=m?.step;cache.fired=m?.fired;cache.landed=m?.landed
      channel(record,'swingMotion',m?snapshot(m):null,t)
    }
    const cast=u.castMotion
    if(cache.cast!==cast||cache.castStep!==cast?.step||cache.castYaw!==cast?.yaw){
      cache.cast=cast;cache.castStep=cast?.step;cache.castYaw=cast?.yaw
      channel(record,'castMotion',cast?{...snapshot(cast),pair:cast.pair?.slice()}:null,t)
    }
  }
  if((u.boss||u.buff==='falcon')&&(cache.impact!==u.impact||cache.pulse!==u.impact?.index)){
    cache.impact=u.impact
    cache.pulse=u.impact?.index
    channel(record,'impact',u.impact?{...snapshot(u.impact),face:{...u.impact.face}}:null,t)
  }
}

export function fieldRecorder(match){
  const actors=[],units=new WeakMap(),events=[],order=new WeakMap(),seen=new Map(),shots=[],flying=new Map()
  const spells=spellRecorder(units)
  const pickups=coinRecorder()
  const portals=portalRecorder(match,units)
  const warnings=match.heroes.some(u=>u.hero.id===153&&u.team!==match.player.team)
    ?match.heroes.filter(u=>u.team===match.player.team):[]
  const active=new Set(),effectsPresent=new Set()
  let next=0,frame=0
  function capture(g,force){
    const t=g.time,due=force||t+1e-7>=next
    if(due)next=t+(t<2400?.1:.2)
    // A forced final sample can share a timestamp with the last tick.
    // Stamp existing records instead of rebuilding a set of every unit.
    frame++
    for(let i=0;i<g.units.length;i++){
      const u=g.units[i]
      let cache=units.get(u)
      if(!cache){
        const record={kind:u.kind,team:u.team,changes:{},times:[],points:[]}
        if(u.kind==='minion'){
          record.skin=u.skin
          record.lane=u.lane
          record.shadow=!!u.shadowVanguard
        }else record.slot=i
        const id=actors.push(record)-1
        cache={record,id,keys:properties(u.kind),values:[]}
        active.add(cache)
        units.set(u,cache)
      }
      if(u.kind!=='minion'||u.hp)cache.frame=frame
      watchUnit(cache.record,u,t,due,cache)
      watchBar(g,u,cache,channel)
    }
    // The replay camera sees both teams. Preserve the warning each ally
    // actually received, including brief reveals between motion samples.
    for(const u of warnings){
      const cache=units.get(u),level=shadowThreat(g,u)
      if(level===(cache.warning?.level??0))continue
      cache.warning=level?{level,at:t}:null
      channel(cache.record,'replayShadowWarning',cache.warning,t)
    }
    // A newly spawned minion may appear after its attacker in the unit list.
    for(const d of g.defenses)channel(units.get(d).record,'focus',units.get(d.focus)?.id??null,t)
    for(const u of g.heroes)if(u.hero.id===184)
      channel(units.get(u).record,'recipient',units.get(u.recipient)?.id??null,t)
    spells.capture(g)
    pickups.capture(g)
    portals.capture()
    // Minions can die and leave the unit list within one tick.
    for(const cache of active)if(cache.frame!==frame){
      cache.record.end=t
      active.delete(cache)
    }
    effectsPresent.clear()
    for(const f of g.fx){
      if(!effects.has(f.kind))continue
      effectsPresent.add(f)
      const last=seen.get(f)
      // A moving wave follows its source only until first contact,
      // interruption or landing. Freeze the detached tail at that point.
      const u=f.dasher
      const follows=u&&(u.sweepDash?.wave===f||u.star?.wave===f||u.chargeDash?.wave===f)
      // Xiao Qiao turns the existing warning into a longer vortex on hit.
      if(last&&last.start===f.start&&last.duration===f.duration&&last.active===f.active&&
        last.pulse===f.pulse&&last.p.x===f.p.x&&last.p.y===f.p.y&&
        last.text===f.text&&last.follows===follows&&(follows||last.end.x===f.end.x&&last.end.y===f.end.y))continue
      if(last)last.until=t
      const event={...snapshot(f),p:{x:f.p.x,y:f.p.y},end:{x:f.end.x,y:f.end.y},
        at:t,until:f.start+f.duration}
      // Preserve the original drawing order when a moving trail detaches
      // after a second effect has already appeared on top of it.
      if(last)event.order=order.get(f)
      else order.set(f,events.length)
      if(f.strafe)event.strafe=snapshot(f.strafe)
      if(f.vaultTrail)event.vaultTrail=f.vaultTrail.map(snapshot)
      if(f.mapHit)event.mapHit=snapshot(f.mapHit)
      if(f.sweep)event.sweep=snapshot(f.sweep)
      if(f.shape)event.shape=snapshot(f.shape)
      if(u){
        event.dasherId=units.get(u)?.id
        event.follows=follows
      }
      if(f.owner)event.ownerId=units.get(f.owner)?.id
      if(f.kind==='winter'){
        event.casterId=units.get(f.caster)?.id
        if(event.casterId==null)continue
        event.impacts=(f.impacts||[]).map(({unit,x,y})=>({id:units.get(unit)?.id,x,y}))
          .filter(p=>p.id!=null)
      }
      if(f.kind==='meteor'||f.kind==='healing'){
        event.targetId=units.get(f.target)?.id
        if(event.targetId==null)continue
        if(f.kind==='healing')event.channelUntil=f.until
      }
      events.push(event)
      if(event.portalArrival)portals.arrivals.push(event)
      seen.set(f,event)
    }
    for(const [f,event] of seen)if(!effectsPresent.has(f)){
      event.until=Math.min(event.until,t)
      seen.delete(f)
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
  function finish(){
    for(const a of actors){
      a.times=Float64Array.from(a.times)
      a.points=Int32Array.from(a.points)
    }
    for(const s of shots)s.points=Float32Array.from(s.points)
    return {version:1,actors,events,shots,spells:spells.finish(),portals:portals.finish(),pickups:pickups.finish()}
  }
  return {capture,finish}
}
