import {Match} from './game.js'
import {waveTypes} from './waves.js'
import {spellPlayback} from './spell-recording.js'

const skins=new Set([...waveTypes.flatMap(type=>[type+0,type+1]),'vanguard','tempest'])
function troop(a){
  if(!skins.has(a.skin))throw Error('Unknown wave model')
  const vanguard=a.skin==='vanguard'||a.skin==='tempest'
  return {kind:'minion',team:a.team,lane:a.lane,skin:a.skin,face:{},hp:0,
    range:2,vanguard,tempest:a.skin==='tempest',shadowVanguard:a.shadow,
    siege:vanguard||/^(ballista|cannon|siege)/.test(a.skin),super:/^(super|siege)/.test(a.skin)}
}

// Last key at or before the playhead, including after backwards seeks.
function floor(keys,time,stride=1){
  let lo=-1,hi=keys.length/stride
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(keys[mid*stride]<=time)lo=mid
    else hi=mid
  }
  return lo*stride
}

function move(u,{times,points},time){
  const i=floor(times,time),p=i*4,q=p+4
  const x=points[p],y=points[p+1]
  const span=times[i+1]-times[i]
  let f=0
  if(span>0&&u.hp){
    const distance=Math.hypot(points[q]-x,points[q+1]-y)/256
    // Blink, portal and respawn are instantaneous.
    if(distance<=Math.min(3.5,span*23))f=(time-times[i])/span
  }
  const lerp=j=>f?points[p+j]+(points[q+j]-points[p+j])*f:points[p+j]
  u.x=lerp(0)/256;u.y=lerp(1)/256
  const yaw=(points[p+2]<<16>>16)*Math.PI/32767
  u.face.x=Math.sin(yaw);u.face.y=Math.cos(yaw)
  u.runYaw=u.moving?yaw:undefined
  u.runDistance=lerp(3)/128
}

// Playback owns its own units and never ticks bots, accepts commands or
// mutates the report. The same figure instances survive changes of camera.
export function fieldPlayback(report,track,settings={}){
  const {actors,events,version,shots}=track
  if(version!==1)throw Error('Unknown field recording')
  const heroes=report.heroes.map(h=>h.hero)
  const game=new Match(heroes[0],{...settings,edgeAlerts:false,visionRange:false,lastHitHints:false},
    null,heroes)
  if(game.heroes.length!==10||game.heroes.some((u,i)=>u.hero.id!==heroes[i].id))throw Error('Lineup mismatch')
  game.heroes.forEach((u,i)=>u.common=report.heroes[i].common)
  game.replay=true
  game.concealed=()=>false
  game.scouts.push({team:0,x:50,y:50,range:100,until:Infinity})
  const pits=game.bosses
  const units=actors.map(a=>{
    const u=a.kind==='minion'?troop(a):game.units[a.slot]
    if(u?.kind!==a.kind||u.team!==a.team||!a.times.length||a.points.length!==4*a.times.length)
      throw Error('Incompatible actor track')
    // Preserve constructor defaults before the first change, even if we
    // already visited the last frame and the match then restarted.
    const channels=Object.entries(a.changes).map(([key,rows])=>({key,rows,initial:u[key]}))
    return {a,u,channels}
  })
  const seekSpells=spellPlayback(game,units,track.spells,report.time,floor)
  function seek(t,index){
    game.time=t
    game.units=[]
    game.bosses=t>=1200?[game.storm]:pits
    for(const {a,u,channels} of units){
      if(t<a.times[0]||t>=a.end){
        u.hp=0
        u.defeat=null
        continue
      }
      for(const {key,rows,initial} of channels){
        const n=floor(rows,t,2)
        const value=n<0?initial:rows[n+1]
        u[key]=(key==='focus'||key==='recipient')&&value!=null?units[value].u:value
        if(key==='action')u.actionStart=n<0?0:rows[n]
      }
      move(u,a,t)
      game.units.push(u)
    }
    game.fx=[]
    for(let i=floor(eventTimes,t);i>=0&&events[i].at>=t-eventSpan;i--){
      const e=events[i]
      if(e.until>t)game.fx.push(e.kind==='meteor'?{...e,target:units[e.targetId].u}:e)
    }
    game.fx.reverse()
    seekSpells(t)
    game.shots=[]
    for(let i=floor(shotTimes,t);i>=0&&shots[i].at>=t-shotSpan;i--){
      const path=shots[i]
      if(t>=path.until)continue
      const p=path.points,j=Math.max(0,floor(p,t,5)),span=p[j+5]-p[j]
      const f=span>0?Math.max(0,(t-p[j])/span):0
      const at=k=>f?p[j+k]+(p[j+k+5]-p[j+k])*f:p[j+k]
      const shot={...path.props,u:units[path.from].u,v:units[path.to].u,
        x:at(1),y:at(2),height:at(3),travel:at(4)}
      if(shot.towerAt!=null){
        // The basic shot track already holds every homing turn. Rebuild
        // just the visible tail, even on the first frame after a seek.
        shot.towerPath=[]
        for(let k=Math.max(0,floor(p,t-.8,5));k<=j&&p[k]<t-1e-5;k+=5)
          shot.towerPath.push({t:p[k],x:p[k+1],y:p[k+3],z:p[k+2]})
      }
      game.shots.push(shot)
    }
    const follow=game.heroes[index]
    game.input.spectator=follow
    game.input.camera={x:follow.x,y:follow.y,origin:follow}
  }
  const eventTimes=events.map(e=>e.at)
  const eventSpan=events.reduce((span,e)=>Math.max(span,e.until-e.at),0)
  const shotTimes=shots.map(s=>s.at)
  const shotSpan=shots.reduce((span,s)=>Math.max(span,(s.until??report.time)-s.at),0)
  return {game,seek}
}
