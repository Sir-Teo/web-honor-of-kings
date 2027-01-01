import {hasVision,scoutsAt,visibleTo} from './vision-recording.js'
import {restoreDew} from './dew-recording.js'
import {restoreSpirits} from './spirit-recording.js'
import {shadowPathsAt} from './shadow-recording.js'
import {withCatchUp} from './experience.js'
import {recordedCoins} from './coin-recording.js'
import {recordedCharge} from './charge-path.js'
import {floor,move} from './replay-motion.js'
import {stormSpawn} from './river-clock.js'
import {Match} from './game.js'
import {waveTypes} from './waves.js'
import {spellPlayback} from './spell-recording.js'
import {signalsAt,gestureAt} from './signal-recording.js'
import {passiveXP} from './skill-order.js'
import {restorePortals} from './portal-recording.js'
import {rememberVault} from './vault-shot.js'

const skins=new Set([...waveTypes.flatMap(type=>[type+0,type+1]),'vanguard','tempest'])
function troop(a){
  if(!skins.has(a.skin))throw Error('Unknown wave model')
  const vanguard=a.skin==='vanguard'||a.skin==='tempest'
  return {kind:'minion',team:a.team,lane:a.lane,skin:a.skin,face:{},hp:0,
    range:2,vanguard,tempest:a.skin==='tempest',shadowVanguard:a.shadow,
    siege:vanguard||/^(ballista|cannon|siege)/.test(a.skin),super:/^(super|siege)/.test(a.skin)}
}

// Older field recordings stored sparse anchors against a continuous
// income curve. Retain that curve for seeks between those anchors.
function legacyXP(start,end){
  const span=at=>Math.max(0,end-Math.max(at,start))
  return span(30)*1.9+span(60)*1.1+span(240)*1.05+span(420)+span(600)*.53+span(780)*1.045
}

// Playback owns its own units and never ticks bots, accepts commands or
// mutates the report. The same figure instances survive changes of camera.
export function fieldPlayback(report,track,settings={}){
  const {actors,events,version,shots}=track
  const incomeXP=track.incomeTicks?passiveXP:legacyXP
  if(version!==1)throw Error('Unknown field recording')
  const heroes=report.heroes.map(h=>h.hero)
  const game=new Match(heroes[0],{...settings,edgeAlerts:false,visionRange:false,lastHitHints:false},
    null,heroes)
  if(game.heroes.length!==10||game.heroes.some((u,i)=>u.hero.id!==heroes[i].id))throw Error('Lineup mismatch')
  game.heroes.forEach((u,i)=>u.common=report.heroes[i].common)
  game.replay=true
  game.replayWaveSkins=[...new Set(actors.filter(a=>a.kind==='minion').map(a=>a.skin))]
  const recordedVision=hasVision(track),all=[{team:0,x:50,y:50,range:100,until:Infinity}]
  game.concealed=u=>!visibleTo(u.replaySight,game.visionTeam)
  game.scouts=all
  const pits=game.bosses
  const units=actors.map(a=>{
    const u=a.kind==='minion'?troop(a):game.units[a.slot]
    if(u?.kind!==a.kind||u.team!==a.team||!a.times.length||a.points.length!==4*a.times.length)
      throw Error('Incompatible actor track')
    // Preserve constructor defaults before the first change, even if we
    // already visited the last frame and the match then restarted.
    if(u.hero)u.replaySteps=a
    // Older recordings used a larger crystal ring. Preserve the same
    // range already used by the overhead replay's sight circles.
    if(a.kind==='base'&&a.range>0)u.range=a.range
    const channels=Object.entries(a.changes).map(([key,rows])=>({key,rows,initial:u[key]}))
    return {a,u,channels,from:Infinity,until:-Infinity}
  })
  const seekSpells=spellPlayback(game,units,track.spells,report.time,floor)
  function seek(t,index,team=null){
    game.time=t
    game.visionTeam=recordedVision?team:null
    game.scouts=game.visionTeam==null?all:scoutsAt(track,t)
    game.replaySignals=game.visionTeam===1?[]:signalsAt(track.signals,t,game.heroes)
    game.replayGesture=game.visionTeam===1?null:gestureAt(track.signals,t)
    game.units=[]
    game.bosses=t+1e-8>=stormSpawn?[game.storm]:pits
    for(const actor of units){
      const {a,u,channels}=actor
      if(t<a.times[0]||t>=a.end){
        u.hp=0
        u.defeat=null
        actor.from=Infinity
        continue
      }
      // Discrete properties hold between events, including during a reverse
      // seek. Check position, stride and the XP clock on every draw.
      if(t<actor.from||t>=actor.until){
        let from=-Infinity,until=Infinity
        for(const {key,rows,initial} of channels){
          const n=floor(rows,t,2)
          if(n>=0)from=Math.max(from,rows[n])
          if(n+2<rows.length)until=Math.min(until,rows[n+2])
          const value=n<0?initial:rows[n+1]
          if(key==='replaySlow')u.replaySlow=value?{...value,path:a}:null
          else if(key==='rescuer')u.rescuer=game.heroes[value]
          else if(key==='link'&&value)u.link={...value,ally:game.heroes[value.ally]}
          else if(key==='dagger'&&value)u.dagger={...value,owner:game.heroes[value.owner]}
          else u[key]=(key==='focus'||key==='recipient')&&value!=null?units[value].u:value
          if(key==='action')u.actionStart=n<0?0:rows[n]
        }
        if(u.hero){
          u.replayRallyPath=u.rallyAt!=null?a:null
          u.replayGuardPath=u.guardUntil?a:null
        }
        actor.from=from
        actor.until=until
      }
      move(u,a,t)
      if(u.hero?.id===538)u.cloudPath=u.chargingAt!=null?recordedCharge(a,u.chargingAt,t):null
      if(u.replayXP)u.xp=u.replayXP.xp+withCatchUp(incomeXP(u.replayXP.at,t),u.replayXP.xpBonus)
      game.units.push(u)
    }
    restorePortals(game,track,units,t)
    restoreSpirits(game,track.spirits,t)
    restoreDew(game,track.dew,t)
    if(track.shadowPaths)game.paths=shadowPathsAt(track.shadowPaths,t)
    game.fx=[]
    let reordered=false
    for(let i=floor(eventTimes,t);i>=0&&events[i].at>=t-eventSpan;i--){
      const e=events[i]
      if(e.until<=t)continue
      const f={...e,order:e.order??i}
      if(e.order!=null)reordered=true
      if(e.targetId!=null)f.target=units[e.targetId].u
      if(e.kind==='healing')f.until=e.channelUntil
      if(e.casterId!=null){
        f.caster=units[e.casterId].u
        f.impacts=e.impacts.map(({id,x,y,scan,blocked})=>({unit:units[id].u,x,y,scan,blocked}))
      }
      if(e.ownerId!=null){
        f.owner=units[e.ownerId].u
        if(e.kind==='impact')f.p=f.owner
      }
      if(e.dasherId!=null){
        f.dasher=units[e.dasherId].u
        if(e.follows)f.end={x:f.dasher.x,y:f.dasher.y}
      }
      game.fx.push(f)
    }
    if(reordered)game.fx.sort((a,b)=>a.order-b.order)
    else game.fx.reverse()
    game.shots=[]
    game.campHeals=[]
    seekSpells(t)
    // Packed shot times use float32. Round the query on the same grid
    // so an exact tick cannot fall on the wrong side of the trail cutoff.
    const sampleTime=Math.fround(t)
    for(let i=floor(shotTimes,t);i>=0&&shots[i].at>=t-shotSpan;i--){
      const path=shots[i]
      if(t>=path.until)continue
      const p=path.points,j=Math.max(0,floor(p,sampleTime,5)),span=p[j+5]-p[j]
      const f=span>0&&sampleTime!==p[j]?(t-p[j])/span:0
      const at=k=>f?p[j+k]+(p[j+k+5]-p[j+k])*f:p[j+k]
      const source=path.spring==null?units[path.from].u:game.springs[path.spring]
      const shot={...path.props,u:source,v:units[path.to].u,
        x:at(1),y:at(2),height:at(3),travel:at(4)}
      if(shot.bowHeight!=null){
        const history={...shot}
        for(let k=Math.max(0,floor(p,Math.fround(t-.4),5));k<=j&&p[k]<sampleTime;k+=5){
          history.x=p[k+1];history.y=p[k+2];history.height=p[k+3]
          rememberVault(history,p[k])
        }
        shot.vaultTrail=history.vaultTrail
      }
      if(shot.towerAt!=null||shot.stationBolt){
        // The basic shot track already holds every homing turn. Rebuild
        // just the visible tail, even on the first frame after a seek.
        shot.towerPath=[]
        for(let k=Math.max(0,floor(p,t-.8,5));k<=j&&p[k]<t-1e-5;k+=5){
          // Float32 samples near the end of a match can round below release.
          if(p[k]<shot.flyAt-1e-4)continue
          shot.towerPath.push({t:p[k],x:p[k+1],y:p[k+3],z:p[k+2]})
        }
      }
      if(shot.campHeal){
        shot.sampledAt=t
        shot.trail=[]
        for(let k=Math.max(0,floor(p,sampleTime-1,5));k<=j&&p[k]<sampleTime;k+=5)
          shot.trail.push({t:p[k],x:p[k+1],y:p[k+2]})
        game.campHeals.push(shot)
      }else game.shots.push(shot)
    }
    const follow=game.heroes[index]
    const lost=game.concealed(follow)
    game.replayCoins=lost?[]:recordedCoins(track.pickups,t,index)
    game.input.spectator=lost?null:follow
    const origin=lost?follow.replayLastSeen??game.bases[game.visionTeam]:follow
    game.input.camera={x:origin.x,y:origin.y,origin}
  }
  const eventTimes=events.map(e=>e.at)
  const eventSpan=events.reduce((span,e)=>Math.max(span,e.until-e.at),0)
  const shotTimes=shots.map(s=>s.at)
  const shotSpan=shots.reduce((span,s)=>Math.max(span,(s.until??report.time)-s.at),0)
  return {game,seek}
}
