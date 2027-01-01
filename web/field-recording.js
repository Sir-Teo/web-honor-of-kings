import {commonSkills} from './common.js'
import {slowKind} from './slow-trail.js'
import {dewRecorder} from './dew-recording.js'
import {spiritRecorder} from './spirit-recording.js'
import {shadowRecorder} from './shadow-recording.js'
import {lastImpact} from './hurt.js'
import {recentLosses} from './health-loss.js'
import {spellRecorder} from './spell-recording.js'
import {skillTravel,watchSkills} from './skill-recording.js'
import {shadowWarning} from './shadow-warning.js'
import {deathSight,visionRecorder} from './vision-recording.js'
import {frameSight} from './vision.js'
import {teamHealing} from './recovery.js'
import {resetWarning,pursuitDisplay} from './jungle.js'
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
  'rescueUntil','rescue','rescueCapacity','rescueItem','reign','darkReign','boltReady','stormUntil','stormShield','stormBolt',
  'recallAt','armorUntil','legacyUntil','moonUntil','moonSeenAt','skyAt','skyUntil','skySeenAt','dome','counterUntil','counterSeenAt','curtainAt','curtainUntil',
  'daybreakUntil','sunpool','range','barrage','barrageUntil','hits','rush','hiddenUntil','detected','traceUntil','traceBreak','beam','beamStart',
  'beamEnd','chargingAt','dianStart','ramHits','yingMoving','yingAim','willUntil','stacks','recoverUntil','charge','empowered',
  'halberdStart','enchant','spinEnd','valiantUntil','slam','lastFight','hymn','hymnPulse','songEnd','tuneEnd','tunePulse','wardEnd',
  'meteorUntil','meteorCount','meteorEnd','wingFinish','wingSpeed','monkeyCast','landedAt','returnedAt','shroud','whirlUntil',
  'winds','summoning','spirit','fullSpiritAt','heavyAt','overcharge','fury','rising','soulUntil',
  'invulnerable','dewUntil','sharedDewUntil','healPulse','levelAt','fade','burning','burningUntil',
  'rallyFrom','rallyAt','rallyUntil','rallyPeak','rallySource',
  'sharedAura','sharedAuraAt','mirrorRevealedAt','mirrorRevealedUntil','mirrorSource','mirrorUntil','mirrorRate','fadeSpeed','phantomUntil','capeAt','capePulse','mirrorEnd','shadowSpent','shadowRefill','icicleUntil','comboUntil','thunderHit','hammer','rageEnd','thunderShieldSource','baseGuardUntil','azure','crimson','chill','chillStacks','vanguardSlow']
const neutralKeys=[...shared,'next','dark','departedAt','pitIndex','spellAt','returning','indomitable']
const troopKeys=[...shared,'next','speed','siegeSlow','siegeSpeed','indomitable']
const structureKeys=['max','shield','shieldAt','shieldLostAt','destroyedAt','plates','attackAt','life',
  'stun','next','focusAt','chain','repairAt']
const effects=new Set(['number','gold','contact','campSwipe','melee','defenseImpact','ring','line','arrow',
  'sector','seal','bolt','hammer','frost','flash','level','heartHit','soulFade','flameHit','bowHit','yuHit','earworm',
  'strafeLane','featherRelease','barrageEnd','formation','thunder','fist','strike','whirlwind','meteor',
  'spear','vault','bladeSweep','impact','impactBurst','frostFlight','reverberation','phantomHit','counterHit','prison','winter','healing','smite'])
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

function sync(record,v,i,key,val,t){
  const prev=v[i]
  if(val===prev||(val!==val&&prev!==prev))return
  v[i]=val
  channel(record,key,val,t)
}
const extraTimers=['reign','darkReign','boltReady','capeAt','capePulse','mirrorEnd','shadowSpent','shadowRefill','icicleUntil','comboUntil','thunderHit','hammer','rageEnd','thunderShieldSource','baseGuardUntil','azure','crimson','chill','chillStacks','vanguardSlow',...buffTimers.filter(k=>k!=='smiteSpeed'&&k!=='sprintUntil'&&k!=='rageUntil'&&k!=='purifyUntil')]

function syncShared(r,v,u,t){
  sync(r,v,0,'life',u.life,t);sync(r,v,1,'max',u.max,t);sync(r,v,2,'stun',u.stun,t)
  sync(r,v,3,'stunStart',u.stunStart,t);sync(r,v,4,'frozen',u.frozen,t);sync(r,v,5,'prisonAt',u.prisonAt,t)
  sync(r,v,6,'prisonUntil',u.prisonUntil,t);sync(r,v,7,'launchedUntil',u.launchedUntil,t);sync(r,v,8,'launchDuration',u.launchDuration,t)
  sync(r,v,9,'petrifiedUntil',u.petrifiedUntil,t);sync(r,v,10,'moving',u.moving,t);sync(r,v,11,'action',u.action,t)
  sync(r,v,12,'busy',u.busy,t);sync(r,v,13,'attackAt',u.attackAt,t);sync(r,v,14,'swing',u.swing,t)
  sync(r,v,15,'spawnedAt',u.spawnedAt,t);sync(r,v,16,'deadUntil',u.deadUntil,t);sync(r,v,17,'interrupted',u.interrupted,t)
  sync(r,v,18,'recoilAt',u.recoilAt,t);sync(r,v,19,'recoilPower',u.recoilPower,t);sync(r,v,20,'charmAt',u.charmAt,t)
  sync(r,v,21,'charmEnd',u.charmEnd,t);sync(r,v,22,'captivated',u.captivated,t)
}

function syncHero(r,v,u,t){
  syncShared(r,v,u,t)
  sync(r,v,23,'smiteSpeed',u.smiteSpeed,t);sync(r,v,24,'sprintUntil',u.sprintUntil,t)
  sync(r,v,25,'rageUntil',u.rageUntil,t);sync(r,v,26,'purifyUntil',u.purifyUntil,t)
  sync(r,v,27,'summonAt',u.summonAt,t);sync(r,v,28,'summonUntil',u.summonUntil,t);sync(r,v,29,'level',u.level,t)
  sync(r,v,30,'maxMana',u.maxMana,t);sync(r,v,31,'resolve',u.resolve,t);sync(r,v,32,'shield',u.shield,t)
  sync(r,v,33,'shieldUntil',u.shieldUntil,t);sync(r,v,34,'veil',u.veil,t);sync(r,v,35,'silence',u.silence,t)
  sync(r,v,36,'silenceStart',u.silenceStart,t);sync(r,v,37,'immune',u.immune,t);sync(r,v,38,'indomitable',u.indomitable,t)
  sync(r,v,39,'guardUntil',u.guardUntil,t);sync(r,v,40,'weakenedUntil',u.weakenedUntil,t);sync(r,v,41,'weakness',u.weakness,t)
  sync(r,v,42,'intimidatedUntil',u.intimidatedUntil,t);sync(r,v,43,'wounded',u.wounded,t);sync(r,v,44,'imperil',u.imperil,t)
  sync(r,v,45,'imperilItem',u.imperilItem,t);sync(r,v,46,'fearUntil',u.fearUntil,t);sync(r,v,47,'slow',u.slow,t)
  sync(r,v,48,'recall',u.recall,t);sync(r,v,49,'lightUntil',u.lightUntil,t);sync(r,v,50,'lightShield',u.lightShield,t)
  sync(r,v,51,'bloodUntil',u.bloodUntil,t);sync(r,v,52,'furyShield',u.furyShield,t);sync(r,v,53,'phantom',u.phantom,t)
  sync(r,v,54,'iceUntil',u.iceUntil,t);sync(r,v,55,'iceBarrier',u.iceBarrier,t);sync(r,v,56,'manaShieldUntil',u.manaShieldUntil,t)
  sync(r,v,57,'manaShield',u.manaShield,t);sync(r,v,58,'rescueUntil',u.rescueUntil,t);sync(r,v,59,'rescue',u.rescue,t)
  sync(r,v,60,'rescueCapacity',u.rescueCapacity,t);sync(r,v,61,'rescueItem',u.rescueItem,t);sync(r,v,62,'stormUntil',u.stormUntil,t)
  sync(r,v,63,'stormShield',u.stormShield,t);sync(r,v,64,'stormBolt',u.stormBolt,t);sync(r,v,65,'recallAt',u.recallAt,t)
  sync(r,v,66,'armorUntil',u.armorUntil,t);sync(r,v,67,'legacyUntil',u.legacyUntil,t);sync(r,v,68,'moonUntil',u.moonUntil,t)
  sync(r,v,69,'moonSeenAt',u.moonSeenAt,t);sync(r,v,70,'skyAt',u.skyAt,t);sync(r,v,71,'skyUntil',u.skyUntil,t)
  sync(r,v,72,'skySeenAt',u.skySeenAt,t);sync(r,v,73,'dome',u.dome,t);sync(r,v,74,'counterUntil',u.counterUntil,t)
  sync(r,v,75,'counterSeenAt',u.counterSeenAt,t);sync(r,v,76,'curtainAt',u.curtainAt,t);sync(r,v,77,'curtainUntil',u.curtainUntil,t)
  sync(r,v,78,'daybreakUntil',u.daybreakUntil,t);sync(r,v,79,'sunpool',u.sunpool,t);sync(r,v,80,'range',u.range,t)
  sync(r,v,81,'barrage',u.barrage,t);sync(r,v,82,'barrageUntil',u.barrageUntil,t);sync(r,v,83,'hits',u.hits,t)
  sync(r,v,84,'rush',u.rush,t);sync(r,v,85,'hiddenUntil',u.hiddenUntil,t);sync(r,v,86,'detected',u.detected,t)
  sync(r,v,87,'traceUntil',u.traceUntil,t);sync(r,v,88,'traceBreak',u.traceBreak,t);sync(r,v,89,'beam',u.beam,t)
  sync(r,v,90,'beamStart',u.beamStart,t);sync(r,v,91,'beamEnd',u.beamEnd,t);sync(r,v,92,'chargingAt',u.chargingAt,t)
  sync(r,v,93,'dianStart',u.dianStart,t);sync(r,v,94,'ramHits',u.ramHits,t);sync(r,v,95,'yingMoving',u.yingMoving,t)
  sync(r,v,96,'yingAim',u.yingAim,t);sync(r,v,97,'willUntil',u.willUntil,t);sync(r,v,98,'stacks',u.stacks,t)
  sync(r,v,99,'recoverUntil',u.recoverUntil,t);sync(r,v,100,'charge',u.charge,t);sync(r,v,101,'empowered',u.empowered,t)
  sync(r,v,102,'halberdStart',u.halberdStart,t);sync(r,v,103,'enchant',u.enchant,t);sync(r,v,104,'spinEnd',u.spinEnd,t)
  sync(r,v,105,'valiantUntil',u.valiantUntil,t);sync(r,v,106,'slam',u.slam,t);sync(r,v,107,'lastFight',u.lastFight,t)
  sync(r,v,108,'hymn',u.hymn,t);sync(r,v,109,'hymnPulse',u.hymnPulse,t);sync(r,v,110,'songEnd',u.songEnd,t)
  sync(r,v,111,'tuneEnd',u.tuneEnd,t);sync(r,v,112,'tunePulse',u.tunePulse,t);sync(r,v,113,'wardEnd',u.wardEnd,t)
  sync(r,v,114,'meteorUntil',u.meteorUntil,t);sync(r,v,115,'meteorCount',u.meteorCount,t);sync(r,v,116,'meteorEnd',u.meteorEnd,t)
  sync(r,v,117,'wingFinish',u.wingFinish,t);sync(r,v,118,'wingSpeed',u.wingSpeed,t);sync(r,v,119,'monkeyCast',u.monkeyCast,t)
  sync(r,v,120,'landedAt',u.landedAt,t);sync(r,v,121,'returnedAt',u.returnedAt,t);sync(r,v,122,'shroud',u.shroud,t)
  sync(r,v,123,'whirlUntil',u.whirlUntil,t);sync(r,v,124,'winds',u.winds,t);sync(r,v,125,'summoning',u.summoning,t)
  sync(r,v,126,'spirit',u.spirit,t);sync(r,v,127,'fullSpiritAt',u.fullSpiritAt,t);sync(r,v,128,'heavyAt',u.heavyAt,t)
  sync(r,v,129,'overcharge',u.overcharge,t);sync(r,v,130,'fury',u.fury,t);sync(r,v,131,'rising',u.rising,t)
  sync(r,v,132,'soulUntil',u.soulUntil,t);sync(r,v,133,'invulnerable',u.invulnerable,t);sync(r,v,134,'dewUntil',u.dewUntil,t)
  sync(r,v,135,'sharedDewUntil',u.sharedDewUntil,t);sync(r,v,136,'healPulse',u.healPulse,t);sync(r,v,137,'levelAt',u.levelAt,t)
  sync(r,v,138,'fade',u.fade,t);sync(r,v,139,'burning',u.burning,t);sync(r,v,140,'burningUntil',u.burningUntil,t)
  sync(r,v,141,'rallyFrom',u.rallyFrom,t);sync(r,v,142,'rallyAt',u.rallyAt,t);sync(r,v,143,'rallyUntil',u.rallyUntil,t)
  sync(r,v,144,'rallyPeak',u.rallyPeak,t);sync(r,v,145,'rallySource',u.rallySource,t);sync(r,v,146,'sharedAura',u.sharedAura,t)
  sync(r,v,147,'sharedAuraAt',u.sharedAuraAt,t);sync(r,v,148,'mirrorRevealedAt',u.mirrorRevealedAt,t)
  sync(r,v,149,'mirrorRevealedUntil',u.mirrorRevealedUntil,t);sync(r,v,150,'mirrorSource',u.mirrorSource,t)
  sync(r,v,151,'mirrorUntil',u.mirrorUntil,t);sync(r,v,152,'mirrorRate',u.mirrorRate,t)
  sync(r,v,153,'fadeSpeed',u.fadeSpeed,t)
  sync(r,v,154,'phantomUntil',u.phantomUntil,t)
  for(let i=0;i<extraTimers.length;i++)sync(r,v,155+i,extraTimers[i],u[extraTimers[i]],t)
}

function syncNeutral(r,v,u,t){
  syncShared(r,v,u,t)
  sync(r,v,23,'next',u.next,t);sync(r,v,24,'dark',u.dark,t);sync(r,v,25,'departedAt',u.departedAt,t)
  sync(r,v,26,'pitIndex',u.pitIndex,t);sync(r,v,27,'spellAt',u.spellAt,t);sync(r,v,28,'returning',u.returning,t)
  if(u.campArrival)sync(r,v,29,'indomitable',u.indomitable,t)
}

function syncTroop(r,v,u,t){
  syncShared(r,v,u,t)
  sync(r,v,23,'next',u.next,t);sync(r,v,24,'speed',u.speed,t)
  sync(r,v,25,'siegeSlow',u.siegeSlow,t);sync(r,v,26,'siegeSpeed',u.siegeSpeed,t)
  if(u.tempest)sync(r,v,27,'indomitable',u.indomitable,t)
}

function syncStructure(r,v,u,t){
  sync(r,v,0,'max',u.max,t);sync(r,v,1,'shield',u.shield,t);sync(r,v,2,'shieldAt',u.shieldAt,t)
  sync(r,v,3,'shieldLostAt',u.shieldLostAt,t);sync(r,v,4,'destroyedAt',u.destroyedAt,t);sync(r,v,5,'plates',u.plates,t)
  sync(r,v,6,'attackAt',u.attackAt,t);sync(r,v,7,'life',u.life,t);sync(r,v,8,'stun',u.stun,t)
  sync(r,v,9,'next',u.next,t);sync(r,v,10,'focusAt',u.focusAt,t);sync(r,v,11,'chain',u.chain,t)
  if(u.kind==='base')sync(r,v,12,'repairAt',u.repairAt,t)
}

function watchUnit(record,u,t,due,cache,heroes){
  // A tower can fall between the regular 10 Hz movement samples. Stamp
  // the soldier's exact position on the tick its march slows.
  if(u.kind==='minion'&&u.siegeSlow!==cache.values[25])due=true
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
  if(u.skin==='archer0'||u.skin==='archer1'){
    const drawing=!!u.windup
    if(drawing!==cache.drawingArrow){
      cache.drawingArrow=drawing
      channel(record,'drawingArrow',drawing,t)
    }
  }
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
    const mana=Math.ceil(u.mana)
    if(mana!==cache.displayMana){
      cache.displayMana=mana
      channel(record,'mana',mana,t)
    }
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
  const {syncKeys,values}=cache
  if(!u.hero&&!u.boss&&syncKeys!==syncStructure&&!changed&&!due)return
  syncKeys(record,values,u,t)
  if(cache.defeat!==u.defeat){
    cache.defeat=u.defeat
    channel(record,'defeat',u.defeat?{...snapshot(u.defeat),sight:deathSight(u.defeat),visible:true}:null,t)
  }
  if(u.hero){
    // Sanctuary suspends the current hero in place. Its two-second
    // interval and return flash are distinct from a fountain respawn.
    if(cache.sanctuary!==u.sanctuary){
      cache.sanctuary=u.sanctuary
      channel(record,'sanctuary',u.sanctuary?{...u.sanctuary}:null,t)
    }
    if(cache.revivedAt!==u.revivedAt){
      cache.revivedAt=u.revivedAt
      channel(record,'revivedAt',u.revivedAt?{...u.revivedAt}:null,t)
    }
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
  if(u.boss&&(cache.retaliation!==u.retaliation||cache.counterHit!==u.retaliation?.hit)){
    cache.retaliation=u.retaliation
    cache.counterHit=u.retaliation?.hit
    channel(record,'retaliation',u.retaliation?{...u.retaliation}:null,t)
  }
  if((u.boss||u.buff==='falcon')&&(cache.impact!==u.impact||cache.pulse!==u.impact?.index)){
    cache.impact=u.impact
    cache.pulse=u.impact?.index
    channel(record,'impact',u.impact?{...snapshot(u.impact),face:{...u.impact.face}}:null,t)
  }
}

const syncer=kind=>kind==='hero'?syncHero:kind==='minion'?syncTroop:
  kind==='tower'||kind==='base'?syncStructure:syncNeutral

export function fieldRecorder(match){
  const actors=[],units=new Map(),events=[],order=new Map(),seen=new Map(),shots=[],flying=new Map()
  const sight=frameSight(match),vision=visionRecorder(match,channel,sight)
  const spells=spellRecorder(units)
  const pickups=coinRecorder(),dew=dewRecorder(match)
  const portals=portalRecorder(match,units)
  const shadows=shadowRecorder(),spirits=spiritRecorder()
  const warnings=match.heroes.some(u=>u.hero.id===153&&u.team!==match.player.team)
    ?match.heroes.filter(u=>u.team===match.player.team):[]
  const singers=match.heroes.filter(u=>u.hero.id===184)
  const active=[],effectsPresent=new Set()
  let next=0,frame=0
  function capture(g,force){
    const t=g.time,due=force||t+1e-7>=next
    if(due)next=t+(t<2400?.1:.2)
    // A forced final sample can share a timestamp with the last tick.
    // Stamp existing records instead of rebuilding a set of every unit.
    frame++
    vision.capture(g)
    const reset=resetWarning(g,null,sight)
    let hasBlue=false,hasRed=false
    for(const orb of g.campHeals){
      if(orb.v.team)hasRed=true;else hasBlue=true
    }
    const heroes=g.heroes
    for(let i=0;i<heroes.length;i++){
      const h=heroes[i]
      if(h.hp&&(h.link||h.hero.id===184&&(h.songEnd>t||h.tuneEnd>t))){
        if(h.team)hasRed=true;else hasBlue=true
      }
    }
    const blue=hasBlue?teamHealing(g,0):undefined,red=hasRed?teamHealing(g,1):undefined
    const list=g.units
    let kept=0
    for(let i=0;i<list.length;i++){
      const u=list[i]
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
          record.slot=u.replaySlot??i
          if(u.kind==='base')record.range=u.range
          if(u.boss)record.mapKind=u.buff
          else if(u.kind==='golem'||u.kind==='wild')record.mapKind=u.kind
        }
        const id=actors.push(record)-1
        cache={
          record,id,syncKeys:syncer(u.kind),values:[],frame:0,
          sight:undefined,spotted:null,before:null,travel:false,flying:false,
          slowKind:undefined,drawingArrow:undefined,interrupted:undefined,
          alive:undefined,moving:undefined,life:undefined,action:undefined,
          attackAt:undefined,busy:undefined,displayHP:undefined,hp:undefined,
          displayMana:undefined,hit:undefined,bomb:undefined,defeat:undefined,
          stride:undefined,rescuer:undefined,rallyHit:undefined,starPulse:undefined,
          link:undefined,linkLeft:undefined,holyMark:undefined,volley:undefined,
          loss:undefined,defenseItems:undefined,master:undefined,cloudStep:undefined,
          yingCast:undefined,swing:undefined,step:undefined,fired:undefined,
          landed:undefined,cast:undefined,castStep:undefined,castYaw:undefined,
          impact:undefined,pulse:undefined,dagger:undefined,triggered:undefined,
          mark:undefined,marks:undefined,flux:undefined,fluxDamage:undefined,
          smite:undefined,threat:undefined,attribute:undefined,attributeLife:undefined,
          cover:undefined,bloodline:undefined,pending:undefined,shielded:undefined,
          protection:undefined,badge:undefined,experience:undefined,warning:undefined,
          focus:undefined,recipient:undefined,vaultHit:undefined
        }
        active.push(cache)
        units.set(u,cache)
      }
      if(u.kind!=='minion'||u.hp){
        if(cache.frame!==frame){cache.frame=frame;kept++}
      }
      const changedSight=vision.actor(g,u,cache)
      // Jumping to the last sighting must land on the final visible pose.
      if(changedSight&&cache.before?.alive&&cache.record.times.at(-1)<cache.before.t)
        motion(cache.record,cache.before,cache.before.t)
      watchUnit(cache.record,u,t,due||changedSight,cache,heroes)
      if(u.buff){
        const display=pursuitDisplay(g,u)&&!g.concealed(u,g.player.team,sight)
        if(display!==!!cache.pursuit){
          cache.pursuit=display
          channel(cache.record,'replayPursuit',display,t)
        }
        const edge=u===reset?.unit?reset.boundary:undefined
        // A circle and a sector may alternate without a movement sample.
        // Save only the shape and coordinates, never the aggro target.
        const source=edge&&(edge.cos==null?u.spawn:edge)
        if(source!==cache.resetSource){
          cache.resetSource=source
          channel(cache.record,'replayBoundary',edge?{...edge}:null,t)
        }
      }
      watchBar(g,u,cache,channel,sight,(u.team?red:blue)?.get(u))
    }
    // The replay camera sees both teams. Preserve the warning each ally
    // actually received, including brief reveals between motion samples.
    for(let i=0;i<warnings.length;i++){
      const u=warnings[i],cache=units.get(u),warning=shadowWarning(g,u)
      const same=warning?.level===cache.warning?.level
      if(same&&warning?.row===cache.warning?.row)continue
      cache.warning=warning?{...warning,at:same?cache.warning.at:t}:null
      channel(cache.record,'replayShadowWarning',cache.warning,t)
    }
    // A newly spawned minion may appear after its attacker in the unit list.
    const defenses=g.defenses
    for(let i=0;i<defenses.length;i++){
      const d=defenses[i],dc=units.get(d),focus=d.focus||null
      if(dc.focus!==focus){
        dc.focus=focus
        channel(dc.record,'focus',focus?units.get(focus)?.id??null:null,t)
      }
    }
    for(let i=0;i<singers.length;i++){
      const u=singers[i],uc=units.get(u),rec=u.recipient||null
      if(uc.recipient!==rec){
        uc.recipient=rec
        channel(uc.record,'recipient',rec?units.get(rec)?.id??null:null,t)
      }
    }
    spells.capture(g)
    pickups.capture(g)
    dew.capture(g)
    portals.capture()
    shadows.capture(g)
    spirits.capture(g)
    // Minions can die and leave the unit list within one tick.
    if(kept<active.length){
      let n=0
      for(let i=0;i<active.length;i++){
        const cache=active[i]
        if(cache.frame!==frame)cache.record.end=t
        else active[n++]=cache
      }
      active.length=n
    }
    if(g.fx.length||seen.size){
      effectsPresent.clear()
      for(let i=0;i<g.fx.length;i++){
        const f=g.fx[i]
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
        if(f.reign||f.awakening||f.legacyLink||f.kind==='campSwipe')event.targetId=units.get(f.target)?.id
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
      if(seen.size)for(const [f,event] of seen)if(!effectsPresent.has(f)){
        event.until=Math.min(event.until,t)
        seen.delete(f)
        order.delete(f)
      }
    }
    // Save released projectiles at combat tick frequency. An attack that
    // was interrupted before its release must never appear in playback.
    if(g.shots.length||g.campHeals.length||flying.size){
      for(let i=0;i<g.shots.length+g.campHeals.length;i++){
        const s=i<g.shots.length?g.shots[i]:g.campHeals[i-g.shots.length]
        if(s.done||s.launch||s.meleeAt!=null||s.u.windup===s)continue
        let path=flying.get(s)
        if(!path){
          const from=units.get(s.u)?.id,to=units.get(s.v)?.id
          // Spring guards have fixed spawn points and no actor track.
          const spring=s.u.kind==='fountain'?s.u.team:undefined
          if(from==null&&spring==null||to==null)continue
          path={from,to,at:t,props:snapshot(s),points:[]}
          if(spring!=null)path.spring=spring
          shots.push(path)
          flying.set(s,path)
        }
        const p=path.points
        if(p.at(-5)===t)p.length-=5
        p.push(t,s.x,s.y,s.height??1.4,s.travel??0)
      }
      if(flying.size)for(const [s,path] of flying)if(path.points.at(-5)!==t){
        path.until=t
        flying.delete(s)
      }
    }
  }
  function finish(){
    units.clear()
    order.clear()
    seen.clear()
    flying.clear()
    active.length=0
    for(const a of actors){
      a.times=Float64Array.from(a.times)
      a.points=Int32Array.from(a.points)
    }
    for(const s of shots)s.points=Float32Array.from(s.points)
    const track={version:1,incomeTicks:true,actors,events,shots,spells:spells.finish(),portals:portals.finish(),pickups:pickups.finish()}
    track.vision=vision.track
    track.dew=dew.tracks
    if(spirits.tracks.length)track.spirits=spirits.tracks
    if(shadows.runs.length)track.shadowPaths=shadows.runs
    return track
  }
  return {capture,finish}
}
