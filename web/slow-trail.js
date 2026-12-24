import {slowed} from './traits.js'
import {slowLayers} from './assets/slow-trail.js'
import {winterParticles} from './assets/winter-particles.js'
import {curveValue,linearValue} from './particle-frame.js'
import {origin} from './trail-origin.js'

// One emitter per hero. Ice takes priority over ordinary slows, including
// Crimson's "chill" stacks. A refresh of the same kind keeps its phase.
export function slowKind(u,t){
  if(!u.hp||u.moonUntil>t||u.rising>t)return
  if(u.frostEnd>t||u.coldUntil>t||u.shockUntil>t||u.freezeSlow>t||u.impactSlow>t)return 'snow'
  if(slowed(u,t))return 'regular'
}

const flakes=winterParticles.flakes
const flakeLimit=Math.min(flakes.limit,Math.ceil(flakes.life[1]*flakes.rate))

// Each particle has its own deterministic seed. Seeking the recording or
// culling an unrelated hero must not change this particle's trajectory.
function snowflake(p,seed,age,draw){
  const pick=([a,b])=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return a+(b-a)*seed/4294967296
  }
  const life=pick(flakes.life),t=age/life
  if(t<=0||t>=1)return
  const size=pick(flakes.size)*curveValue(flakes.width,t)
  const angle=pick(flakes.rotation)
  const limit=pick(flakes.speedLimit),speed=pick(flakes.speed)
  // Integrate a damped launch velocity above the APK speed limit. A
  // smooth gust approximates the single octave of the Unity noise field.
  const decay=-60*Math.log1p(-flakes.dampen)
  const lift=limit*age+(speed-limit)*(-Math.expm1(-decay*age))/decay
  const drift=flakes.strength*Math.sin(Math.PI*flakes.frequency*age)
  const yaw=pick(flakes.rotation)+age*flakes.frequency*Math.PI
  const tile=Math.floor(4*((flakes.tile+flakes.cycles*pick(flakes.frame))%1))
  const rgb=[1,2,3].map(i=>Math.min(255,255*flakes.gain*linearValue(flakes.color,t,i)))
  draw(p.x+drift*Math.cos(yaw),flakes.lift+lift,p.y+drift*Math.sin(yaw),size,angle,
    rgb,linearValue(flakes.opacity,t),tile)
}

// Rebuild past positions from the existing motion track when seeking.
// Live play retains only visible samples and never reads a recording.
export function slowTrails(){
  const tracks=new WeakMap()
  return (heroes,time,hidden,visible,point,low,reduced,draw,flake)=>{
    for(const u of heroes){
      const replay=u.replaySlow
      const kind=u.hp&&!hidden.has(u)&&visible(u)&&(replay?.kind??slowKind(u,time))
      if(!kind){tracks.delete(u);continue}
      const p=point(u),layer=slowLayers[kind],limit=low?layer.lowLimit:layer.limit
      if(reduced||limit===1){
        tracks.delete(u)
        draw(kind,p,layer.width.at(-1)[1],0,layer.opacity[1][1])
        continue
      }
      let track=tracks.get(u)
      if(track?.kind!==kind||track.life!==u.life||!replay&&(time<track.time||time-track.time>=layer.life)){
        track={kind,life:u.life,start:time,marks:[],snow:[]}
        tracks.set(u,track)
      }
      const start=replay?.at??track.start
      const last=Math.floor((time-start)*layer.rate+1e-8)
      const dt=track.time==null?0:time-track.time
      // Interpolate continuous walking only. Never put a mark midway
      // between a blink's departure and landing.
      const walk=!replay&&dt>0&&Math.hypot(p.x-track.x,p.y-track.y)<=p.runDistance-track.stride+1e-5
      for(let i=Math.max(0,last-limit+1);i<=last;i++){
        const at=start+i/layer.rate
        const mark=origin(track.marks,i%limit,at,replay?.path,track,p,time,walk?dt:0)
        const age=(time-at)/layer.life
        if(age<=0||age>=1)continue
        // Distribute successive rotations by the golden angle without
        // consuming gameplay randomness or depending on render rate.
        const angle=((i*.618034+start)%1)*layer.rotation
        draw(kind,mark,curveValue(layer.width,age),angle,linearValue(layer.opacity,age))
      }
      if(kind==='snow'&&!low&&flake){
        const end=Math.floor((time-start)*flakes.rate+1e-8)
        for(let i=Math.max(0,end-flakeLimit+1);i<=end;i++){
          const at=start+i/flakes.rate
          const birth=origin(track.snow,i%flakeLimit,at,replay?.path,track,p,time,walk?dt:0)
          snowflake(birth,Math.round(start*1000)+i*1297+u.hero.id*31,time-at,flake)
        }
      }
      track.time=time;track.x=p.x;track.y=p.y;track.stride=p.runDistance
    }
  }
}
