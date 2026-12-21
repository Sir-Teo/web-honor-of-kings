import {beamDuration,beamDelay,beamClips} from './beam.js'
import * as T from './lib/three.module.min.js'
import {animate} from './models.js'
import {effectPool} from './effect-pool.js'
import {bowPools} from './bow-effects.js'
import {drawAfterglow} from './afterglow.js'
import {sunRelease} from './hou-yi.js'
import {sunOrigin,flameOrigins} from './assets/shot-origins.js'
import {flameRelease} from './angela.js'
import {firePath,cinderPath,fireDistance,maxFocus} from './angela-path.js'
import {flamePools} from './flame-models.js'
import {winterPools,fallPhase,dropShard,shieldBreak,winterBoundary,prisonSpiral} from './winter-effects.js'
import {freezeDuration,frostDuration} from './zhaojun.js'
import {iceRelease,iceContact,prisonWarning,winterDelay,winterDuration} from './zhaojun-timing.js'
import {afterglow} from './aim.js'

const ramp=x=>Math.max(0,Math.min(1,x))
const fade=(age,end)=>ramp(age*12)*ramp((end-age)*6)

async function frostPools(body,low){
  const loader=new T.TextureLoader()
  const [{pools,fall,frost,shatter,warning,layers},snow]=await Promise.all([
    winterPools(body,true,low),loader.loadAsync('assets/snow.png')
  ])
  // Use the same circular crop as the in-match overlay.
  const circle=new T.CircleGeometry(1,48)
  const disc={position:circle.attributes.position.array,uv:circle.attributes.uv.array,index:Array.from(circle.index.array)}
  pools.frost=effectPool(body,{...disc,name:'Frost'},frost)
  pools.snow=effectPool(body,{...disc,name:'Snow'},snow,{blending:T.AdditiveBlending})
  return {pools,fall,shatter,warning,layers}
}
export const rangedPools={142:flamePools,152:frostPools,169:bowPools}
export function icePreview(slot,t){
  return slot===0&&t<iceContact[0]+frostDuration||slot===1&&t<iceContact[1]+freezeDuration||
    slot===2&&t<iceRelease[2]+winterDuration
}

export function rangedFraming(id,slot,aspect,vertical){
  const width=id===142&&slot===2?1.28:1.06
  const max=id===152&&slot===2?.68:id===152?.88:id===142?.86:.96
  // Leave room above Wang's staff for loadouts and below the ice for skills.
  const narrow=vertical&&id===152&&slot!=null
  const zoom=Math.min(max,aspect/width)*(narrow?.8:1)
  const lift=narrow?.22:0
  return {zoom,rise:(1/zoom-1)*(id===142?.91:1.37)-lift}
}

function ice(place,slot,t,{fall,shatter,warning,layers},reduced){
  t-=iceRelease[slot]
  if(t<0)return
  if(slot===2){
    if(t>=winterDuration)return
    const k=fade(t,winterDuration)
    if(!reduced)shieldBreak(place,shatter,0,0,1,t,-1.29)
    layers.storm(place,0,0,1.5,t-winterDelay,reduced,-1.29)
    winterBoundary(place,warning,0,0,1.5,t,true,false,-1.29)
    place('snow',0,1,0,1.51,.87*k,-.3).rotateZ(reduced?0:t*.62)
    const phase=fallPhase(t-winterDelay,fall)
    if(!phase)return
    const angle=phase.pulse*2.4
    dropShard(place('ice',0,0,0,1,.93),fall,phase,Math.cos(angle),.61+Math.sin(angle)*.38,.41,.23)
    return
  }
  if(slot===1){
    const end=prisonWarning+freezeDuration
    if(t>=end)return
    const k=fade(t,end)
    if(t<prisonWarning){
      place('frost',0,.15,.42,1.22,(.21+.42*ramp(t/prisonWarning))*k,-1.3)
      return prisonSpiral(place,warning,0,.42,1.22,t,-1.3)
    }
    const height=.56*ramp((t-prisonWarning)*7)*k
    layers.prison(place,0,.42,1.22,t-prisonWarning,reduced,-1.3)
    for(let i=0;i<5;i++){
      const angle=i*2*Math.PI/5
      const shard=place('ice',.64*Math.sin(angle),height,.5+.64*Math.cos(angle),height,.76,.27,angle)
      if(i%2)shard.scale.y*=1.34
    }
    return
  }
  layers.impact(place,0,.5,1.32,t,reduced,-1.28)
}

// Opening, two sustain loops and recovery. The beam expires before recovery.
const channel=beamClips.slice().reverse()
export function beamSegment(hero,slot,remaining){
  return hero===142&&slot===2?channel[remaining]:null
}

function flame(place,slot,t,remaining,progress,assets,span,facing,reduced){
  if(slot===2){
    if(!remaining)return
    const segment=channel[remaining]
    const age=segment.start+progress*segment.duration
    const k=fade(age-beamDelay,beamDuration-beamDelay)
    assets.guard(0,0,age,0,1,reduced,fade(age,beamDuration))
    if(!k)return
    for(const core of [false,true]){
      const ray=place(core?'cores':'beams',0,1,.46,1,k,Math.PI/2+.09,.49)
      ray.rotateY(age*(core?-6:4))
      const width=(core?2.85:2.3)*(1+.06*Math.sin(age*38))
      ray.scale.set(width,2.96*k,width)
    }
    return
  }
  const path=slot?cinderPath:firePath,reach=path.distance
  const duration=slot?reach/path.speed:path.duration
  const impact=flameRelease(slot)+duration
  const end=1.2+.8*span
  if(slot===1&&t>=impact){
    assets.vortex(0,end+(t-impact)*end*cinderPath.drift/reach,t-impact,.31,reduced)
    return
  }
  const count=slot?0:2
  for(let j=-count;j<=count;j++){
    const age=t-flameRelease(slot),p=slot?age/duration:fireDistance(age)/reach
    if(p<0||p>=1)continue
    const [,,forward,side,height]=flameOrigins[slot][Math.abs(j)]
    const k=(1-p)/1.25
    const spread=j*.44*span*Math.min(1,p*5)*(1-p*reach/(maxFocus-firePath.forward))
    assets.orb(-side*k+spread,height*k+(slot?.42:1.18)*p+.28*Math.sin(p*Math.PI),
      forward*k+end*p,age,slot?.86:.46,facing,reduced,{x:-j*.1,y:1})
  }
}

export function rangedStage(body,id,assets,place){
  const facing=new T.Quaternion()
  const {bird,clip,tips}=assets,point=new T.Vector3()
  function trail(x,y,z,length,width,k){
    const flare=place('flares',x,y,z,1,k,-Math.PI/2,-Math.PI/2)
    flare.scale.set(length/.7,width/.1,1)
  }
  function bow(slot,t,remaining,aspect,reduced){
    const span=Math.min(1,aspect)
    if(!slot){
      if(remaining)return
      const p=(t-6/30)/.62
      if(p>=1){
        for(let i=-1;i<=1;i++)assets.impacts?.preview('volley',i*.58,1.58+i*.16,2.52,t-.82,.38*span,reduced)
        return
      }
      if(p<0)return
      for(let i=-1;i<=1;i++){
        const x=i*(.14+.44*p),y=1.58+i*.16,z=.62+p*1.9,k=fade(p,1)
        place('arrows',x,y,z,1.36,k,0,i*.26)
        trail(x,y,z,.87,.28,k)
      }
    }else if(slot===1){
      const age=t-afterglow.release
      const warn=age<afterglow.warning
      drawAfterglow(place,assets.layers,0,.57,1.25,warn?'aim':'strike',
        warn?age:age-afterglow.warning,false,reduced,true)
    }else{
      // Leave the last half second of Spell3 for the phoenix landing.
      const age=t-sunRelease,end=.74
      const k=fade(age,end)
      assets.impacts?.preview('sun',.12*end,1.52-.56*end-.38*span,.55+end*1.46,age-end,.3*span,reduced)
      if(!k)return
      bird.visible=true
      bird.scale.setScalar(Math.min(.4,aspect*.38)*k)
      bird.rotation.set(.24,.31,.23)
      const [,,forward,side,height]=sunOrigin
      const draw=ramp(1-age/.22)
      // The menu parent already reflects X and omits the battle scale.
      bird.position.set(.12*age-side*draw/1.25,1.52-.56*age+(height/1.25-1.52)*draw,.55+age*1.46+(forward/1.25-.55)*draw)
      animate(bird,clip,age)
      bird.updateWorldMatrix(true,true)
      for(const tip of tips){
        body.worldToLocal(point.setFromMatrixPosition(tip.matrixWorld))
        trail(point.x,point.y,point.z,1.34,.32,k)
      }
    }
  }
  return (slot,t,remaining,aspect,progress,reduced,camera)=>{
    if(bird)bird.visible=false
    if(slot==null||t<0)return
    if(id===169)bow(slot,t,remaining,aspect,reduced)
    if(id===142){
      body.getWorldQuaternion(facing).invert().multiply(camera.quaternion)
      flame(place,slot,t,remaining,progress,assets,Math.min(1,aspect),facing,reduced)
    }
    if(id===152)ice(place,slot,t,assets,reduced)
  }
}
