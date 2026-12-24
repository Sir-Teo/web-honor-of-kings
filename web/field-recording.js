import {commonSkills} from './common.js'
import {slowKind} from './slow-trail.js'
import {dewRecorder} from './dew-recording.js'
import {spiritRecorder} from './spirit-recording.js'
import {shadowRecorder} from './shadow-recording.js'
import {lastImpact} from './hurt.js'
import {recentLosses} from './health-loss.js'
import {spellRecorder} from './spell-recording.js'
import {skillTravel,watchSkills} from './skill-recording.js'
import {shadowThreat} from './shadow-warning.js'
import {deathSight,visionRecorder} from './vision-recording.js'
import {frameSight} from './vision.js'
import {teamHealing} from './recovery.js'
import {watchBar} from './bar-recording.js'
import {coinRecorder} from './coin-recording.js'
import {portalRecorder} from './portal-recording.js'

// Record only the parts of a unit that the battlefield can display. Never
// retain a live hero, a queued callback, an input device or a target graph.
const shared=['life','max','stun','stunStart','frozen','prisonAt','prisonUntil','launchedUntil','launchDuration','petrifiedUntil',
  'moving','action','busy','attackAt','swing','spawnedAt','deadUntil','interrupted','recoilAt','recoilPower',
  'charmAt','charmEnd','captivated']
const buffTimers=Object.values(commonSkills).map(skill=>skill.timer).filter(Boolean)
const heroKeys=[...shared,...buffTimers,'summonAt','summonUntil','level','maxMana','resolve','shield','shieldUntil','veil','silence','silenceStart',
  'immune','indomitable','guardUntil','weakenedUntil','weakness','intimidatedUntil','wounded','imperil','imperilItem','fearUntil','slow','recall',
  'lightUntil','lightShield','bloodUntil','furyShield','phantom','iceUntil','iceBarrier','manaShieldUntil','manaShield',
  'rescueUntil','rescue','rescueCapacity','rescueItem','stormUntil','stormShield','stormBolt',
  'recallAt','armorUntil','legacyUntil','moonUntil','moonSeenAt','skyAt','skyUntil','skySeenAt','dome','counterUntil','counterSeenAt','curtainAt','curtainUntil',
  'daybreakUntil','sunpool','range','barrage','barrageUntil','hits','rush','hiddenUntil','detected','traceUntil','traceBreak','beam','beamStart',
  'beamEnd','chargingAt','dianStart','ramHits','yingMoving','yingAim','willUntil','stacks','recoverUntil','charge','empowered',
  'halberdStart','enchant','spinEnd','valiantUntil','slam','lastFight','hymn','hymnPulse','songEnd','tuneEnd','tunePulse','wardEnd',
  'meteorUntil','meteorCount','meteorEnd','wingFinish','wingSpeed','monkeyCast','landedAt','returnedAt','shroud','whirlUntil',
  'winds','summoning','spirit','fullSpiritAt','heavyAt','overcharge','fury','rising','soulUntil',
  'invulnerable','dewUntil','sharedDewUntil','healPulse','levelAt','fade','burning','burningUntil',
  'rallyFrom','rallyAt','rallyUntil','rallyPeak','rallySource',
  'sharedAura','sharedAuraAt','mirrorRevealedAt','mirrorRevealedUntil','mirrorSource','mirrorUntil','mirrorRate']
const neutralKeys=[...shared,'next','dark','departedAt','pitIndex','spellAt']
const troopKeys=[...shared,'next','speed']
const structureKeys=['max','shield','shieldAt','shieldLostAt','destroyedAt','plates','attackAt','life',
  'stun','next','focusAt','chain']
const effects=new Set(['number','gold','contact','melee','defenseImpact','ring','line','arrow',
  'sector','seal','bolt','hammer','frost','flash','level','heartHit','soulFade','bowHit','yuHit','earworm',
  'strafeLane','featherRelease','barrageEnd','formation','thunder','fist','strike','whirlwind','meteor',
  'spear','vault','bladeSweep','impact','impactBurst','phantomHit','counterHit','prison','winter','healing','smite'])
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

function watchUnit(record,u,t,due,cache,heroes){
  if(u.shadowVanguard){
    const flying=!!u.flight
    if(flying||cache.flying)due=true
    channel(record,'flight',flying,t)
    cache.flying=flying
  }
  if(u.hero){
    if(watchTravel(record,u,t,cache))due=true
    const kind=slowKind(u,t)
    if(kind!==cache.slowKind||kind&&u.life!==cache.life){
      cache.slowKind=kind
      channel(record,'replaySlow',kind?{kind,at:t}:null,t)
      due=true
    }
  }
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
  // Fractional regeneration can cross an integer on the same tick that
  // a shield blocks a hit. Record the displayed HP whenever it changes.
  const hp=Math.ceil(u.hp)
  if(hp!==cache.displayHP){
    channel(record,'hp',hp,t)
    cache.displayHP=hp
  }
  if(u.hero&&(due||changed||u.hp<cache.hp||u.hp-cache.hp>=1)){
    cache.hp=u.hp
    channel(record,'mana',Math.ceil(u.mana),t)
  }
  const hit=lastImpact(u)
  if(hit!==cache.hit){
    cache.hit=hit
    channel(record,'replayHit',{...hit},t)
  }
  if(cache.bomb!==u.bomb){
    cache.bomb=u.bomb
    channel(record,'bomb',u.bomb?{until:u.bomb.until,color:u.bomb.color,radius:u.bomb.radius,team:u.bomb.owner?.team}:null,t)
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
    channel(record,'defeat',u.defeat?{...snapshot(u.defeat),sight:deathSight(u.defeat),visible:true}:null,t)
  }
  if(u.hero){
    // The first draw after a seek can be partway through an idle loop.
    // Use the tick when control returned, even if the rig loads later.
    const free=u.hp&&!(u.stun>t||u.busy>t||u.swingMotion?.poseEnd>t&&u.action===u.swingMotion.action)
    const stride=free?(u.moving?'Run':'Idle'):null
    if(stride&&stride!==cache.stride)channel(record,'replayStrideAt',t,t)
    cache.stride=stride
    watchSkills(record,u,t,cache,channel)
    if(u.rescuer!==cache.rescuer){
      cache.rescuer=u.rescuer
      channel(record,'rescuer',u.rescuer?heroes.indexOf(u.rescuer):null,t)
    }
    // Only the first combat tick during this boost changes the trail.
    if(u.rallyUntil>t&&u.heroCombat>=u.rallyAt&&cache.rallyHit!==u.rallyAt){
      cache.rallyHit=u.rallyAt
      channel(record,'heroCombat',u.heroCombat,t)
    }
    if(u.starPulse!==cache.starPulse){
      cache.starPulse=u.starPulse
      channel(record,'starPulse',u.starPulse,t)
    }
    // Store only a roster slot and pulse clock. The live link mutates
    // in place and holds a reference back into the entire team.
    const link=u.link
    if(link!==cache.link||link?.left!==cache.linkLeft){
      cache.link=link
      cache.linkLeft=link?.left
      channel(record,'link',link?{ally:heroes.indexOf(link.ally),life:link.life,item:link.item,next:link.next,left:link.left}:null,t)
    }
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
  const sight=frameSight(match),vision=visionRecorder(match,channel,sight)
  const spells=spellRecorder(units)
  const pickups=coinRecorder(),dew=dewRecorder(match)
  const portals=portalRecorder(match,units)
  const shadows=shadowRecorder(),spirits=spiritRecorder()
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
    vision.capture(g)
    const blue=teamHealing(g,0),red=teamHealing(g,1)
    for(let i=0;i<g.units.length;i++){
      const u=g.units[i]
      let cache=units.get(u)
      if(!cache){
        const record={kind:u.kind,team:u.team,changes:{},times:[],points:[]}
        if(u.kind==='minion'){
          record.skin=u.skin
          record.lane=u.lane
          record.shadow=!!u.shadowVanguard
          record.mapKind=u.shadowVanguard?'shadow':u.vanguard?(u.tempest?'tempest':'vanguard'):
            u.siege?(u.super?'siege':'cannon'):u.super?'super':'troop'
        }else{
          record.slot=i
          if(u.kind==='base')record.range=u.range
          if(u.boss)record.mapKind=u.buff
          else if(u.kind==='golem'||u.kind==='wild')record.mapKind=u.kind
        }
        const id=actors.push(record)-1
        cache={record,id,keys:properties(u.kind),values:[]}
        active.add(cache)
        units.set(u,cache)
      }
      if(u.kind!=='minion'||u.hp)cache.frame=frame
      const changedSight=vision.actor(g,u,cache)
      // Jumping to the last sighting must land on the final visible pose.
      if(changedSight&&cache.before?.alive&&cache.record.times.at(-1)<cache.before.t)
        motion(cache.record,cache.before,cache.before.t)
      watchUnit(cache.record,u,t,due||changedSight,cache,g.heroes)
      watchBar(g,u,cache,channel,sight,(u.team?red:blue)?.get(u))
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
    dew.capture(g)
    portals.capture()
    shadows.capture(g)
    spirits.capture(g)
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
        last.pulse===f.pulse&&last.scan===f.scan&&(f.kind==='impact'||last.p.x===f.p.x&&last.p.y===f.p.y)&&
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
        event.impacts=(f.impacts||[]).map(({unit,x,y,scan,blocked})=>({id:units.get(unit)?.id,x,y,scan,blocked}))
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
    const track={version:1,actors,events,shots,spells:spells.finish(),portals:portals.finish(),pickups:pickups.finish()}
    track.vision=vision.track
    track.dew=dew.tracks
    if(spirits.tracks.length)track.spirits=spirits.tracks
    if(shadows.runs.length)track.shadowPaths=shadows.runs
    return track
  }
  return {capture,finish}
}
