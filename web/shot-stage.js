import {strafeOrigin,bursts} from './luban.js'
import {strafeLane,strafeFlash} from './shark-cannon.js'
import {launches,rightBolt,boltDelay,iceOrigin,icicles} from './ranged.js'
import {muzzles} from './assets/shot-origins.js'
import {strikes} from './assets/strike-origins.js'

const tripleShot=(id,index)=>id===152&&index===2||id===169&&index===1
const arcWidth={117:2.3,129:3.4,153:2.75,166:3.5,167:2.65}

// Tilt down for the two horizontal swings. Leave room overhead for the chop.
export function arcHeight(id,index){
  if(index>=3||!arcWidth[id])return
  return id===129&&index!==2?4.2:2.4
}

// Allow extra space when a rotated model shoots across the screen.
export function shotFraming(id,index,aspect,turn,scale,progress,base,extension=0){
  const strike=strikes[id]?.[index]
  if(strike){
    const [,x,,z]=strike
    const reach=Math.abs((z+extension)*Math.sin(turn)-x*Math.cos(turn))+.55
    const {zoom=1,rise=0}=base||{}
    // Gao's second sweep has a wider glow. The last attack stretches
    // forward, so it needs extra space only when seen from the side.
    let width=index<3&&arcWidth[id]
    if(id===153&&index===1)width=3.45
    if(id===153&&index===2)width=Math.max(width,5.6*Math.abs(Math.sin(turn)))
    const extent=Math.max(reach,(width||0)+extension*Math.abs(Math.sin(turn)))
    // Leave room above the overhead axe and below both hammer rings.
    let maxZoom=width?.8:1
    let lift=id===117&&index===2?.42:0
    if(id===129){
      maxZoom=index===2?.54:.62
      lift=index===2?.7:.51
      if(extension){
        const overhead=index===2&&aspect>1
        maxZoom=overhead?.4:.48
        lift=overhead?1.58:1.25
      }
    }
    const fit=Math.min(maxZoom,1.65*aspect/(scale*extent))
    if(fit>=zoom)return base
    const blend=Math.min(1,progress*9,(1-progress)*5)
    const extra=blend*(1/fit-1/zoom)
    return {zoom:1/(1/zoom+extra),rise:rise+extra*1.15-lift*blend}
  }
  if(id===537&&index%2===0){
    const {zoom=1,rise=0}=base||{}
    const span=Math.min(1,aspect)
    const reach=Math.abs(Math.sin(turn))*(1.4+span)+Math.abs(Math.cos(turn))*span+.53
    const fit=Math.min(zoom,1.65*aspect/(scale*reach))
    const pull=Math.min(1,progress*8,(1-progress)*5)
    const extra=pull*(1/fit-1/zoom)
    return {zoom:1/(1/zoom+extra),rise:rise+extra*1.15}
  }
  const origins=launches[id]
  if(!origins)return base
  const [,,forward,side]=origins[index]||strafeOrigin
  const reach=forward/1.25+1.95*Math.min(1,aspect)
  const spread=tripleShot(id,index)?.37:0
  const extent=scale*(Math.abs(Math.sin(turn))*reach+Math.abs(side)/1.25+spread+.46)
  const fit=1.65*aspect/extent
  const {zoom=1,rise=0}=base||{}
  const target=Math.min(zoom,id===112?.88:1,aspect,fit)
  const returnRate=id===184&&index===3?14:id===112&&index===2?9:6
  const blend=Math.min(1,progress*10,(1-progress)*returnRate)
  const extra=blend*(1/target-1/zoom)
  return {zoom:1/(1/zoom+extra),rise:rise+1.15*extra}
}

// Match offsets include the 1.25 battlefield scale. Shorten the flight in
// the viewer so the shot remains visible when the model is turned sideways.
export function previewShots(id,index,t,span,place,facing,assets,reduced,contacts,extension=0,valiant=false){
  const strike=strikes[id]?.[index]
  if(strike){
    const [frame,x,y,z]=strike
    if(t>=frame/30)contacts?.draw(valiant?'valiant':id,t-frame/30,x,y,z+extension,index,reduced,.42*span)
    return
  }
  const origins=launches[id]
  if(!origins)return
  const triple=tripleShot(id,index)
  const barrage=id===112&&index===2
  function fire(origin,delay,offset,duration){
    const [frame,,forward,side,height]=origin
    const age=t-frame/30-delay
    if(age<0)return
    const p=Math.min(1,age/duration),k=Math.min(1,(1-p)*4)
    const spread=offset*(.12+.25*p)
    const x=-side/1.25+spread,y=height/1.25+spread*.44+(1.1-height/1.25)*p*.45
    const z=forward/1.25+p*1.95*span
    if(age>=duration){
      if(id===169&&!offset)assets.impacts?.preview('basic',x,y,z,age-duration,.44*span,reduced)
      if(!barrage)contacts?.draw(id,age-duration,x,y,z,index+offset+delay,reduced,.42*span)
      return
    }
    const shot=(key,size,yaw=0)=>place(key,x,y,z,size,k,0,yaw)
    if(id===169){
      shot('arrows',1.45)
      const glow=place('flares',x,y,z+.5,1,.75*k,-Math.PI/2,-Math.PI/2)
      glow.scale.set(1.78,.24/.1,1)
    }else if(id===152){
      shot('bolts',triple?1.12:.94,Math.PI/2)
    }else if(id===174){
      const distance=1.95*span
      assets.bolt(x,y,z,age,p*distance,facing,0,(1.1-height/1.25)*.45,distance,.8,k,reduced)
    }else if(id===142){
      shot('balls',1.95).rotateZ(age*11)
    }else if(id===110){
      assets.formation.previewDart(x,y,z,k)
    }else if(id===112){
      shot('basic',barrage?.082:.057,-Math.PI/2)
    }else if(id===106){
      for(const [key,size] of [['meteor',.91],['flower',.56]]){
        const m=shot(key,size)
        m.quaternion.copy(facing)
        m.rotateZ(age*9)
      }
    }else{
      const m=shot('basic',id===109?1.64:.68)
      m.quaternion.copy(facing)
      if(id===118){
        m.scale.set(25,2.2,1)
        m.rotateZ(.14)
      }else{
        m.rotateZ(id===109?.28*Math.sin(age*18):age*9)
        m.rotateX(id===109?-Math.PI/2:Math.PI/2)
      }
    }
  }
  if(barrage){
    const [,,forward,side]=strafeOrigin
    const rounds=reduced?bursts:muzzles
    const flight=.22,left=rounds.at(-1)[0]/30+flight-t
    if(t<0||left<=0)return
    const x=-side/1.25,z=forward/1.25
    strafeLane(place,x,0,0,z+1.95*span,.35,.7*Math.min(1,left*6))
    // The model recoils more often than the skill deals damage. Use
    // streaks for each recoil, with a flash only at the three hit poses.
    for(const round of rounds)fire(round,0,0,flight)
    if(!reduced)for(const [cue,,reach,lateral,height] of bursts){
      const elapsed=t-cue/30
      if(elapsed>=0&&elapsed<.12)strafeFlash(place,-lateral/1.25,height/1.25,reach/1.25,0,.75,1-elapsed/.12)
    }
  }else if(triple&&id===152){
    const remaining=(origins[index][1]-origins[index][0])/30
    for(const [i,at] of icicles.entries())fire(iceOrigin(at/1000/remaining),at/1000,i-1,.46)
  }else if(triple){
    for(let i=-1;i<=1;i++)fire(origins[index],0,i,.46)
  }else{
    fire(origins[index],0,0,id===184&&index===3?.38:.46)
    if(id===174&&index===3)fire(rightBolt((origins[index][1]-origins[index][0])/30),boltDelay,0,.46)
  }
}
