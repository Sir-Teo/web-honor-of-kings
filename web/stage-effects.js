import {formationWarning} from './garuda-motion.js'
import {spinStart,spinTicks} from './mech-timing.js'
import {stormRelease,stormInterval,stormDuration,meteorHit,windHit} from './qiao-timing.js'
import {windsDuration} from './traits.js'
import {devaraActions} from './assets/devara-actions.js'
import {arc,lightningPools,legacyBatch} from './lightning.js'
import {thunderHands} from './devara.js'
import {thunderDuration} from './devara-motion.js'
import {previewShots} from './shot-stage.js'
import {contactPools} from './contact-effects.js'
import {contactLayers} from './contact.js'
import {previewProjectile} from './ranged-effects.js'
import {swordPose} from './swing-effects.js'
import {swordFrame} from './kaizer-motion.js'
import {punchPose} from './lian-po-effects.js'
import {contactFrame,tempestPreviewDuration} from './kaizer.js'
import {vaultPreviewDuration} from './wukong.js'
import {starburn} from './ying-timing.js'
import {weaponFraming,weaponPools,weaponStages} from './weapon-stage.js'
import {fighterPools,fighterFraming,fighterStage} from './fighter-stage.js'
import {rangedPools,rangedStage,rangedFraming} from './ranged-stage.js'
import {meleeFraming,meleeStage} from './melee-stage.js'
import {leapDuration,sweepContact} from './lu-bu.js'
import {halberdPools} from './halberd-effects.js'
import {dianPools} from './dian-effects.js'
import {wukongPools} from './wukong-effects.js'
import {songPools,songImpact,songTint,songTrail} from './song-effects.js'
import {songFrame,songRings,passiveLights} from './song-frame.js'
import {noteRelease,noteSpeed,noteBox,bounceSpeed,hymnDuration,tuneDuration} from './song-timing.js'
import {timePools,spellClock} from './time-effects.js'
import {bombDigit,fluxHand} from './sun-clock.js'
import {previewFan,qiaoPools} from './qiao-effects.js'
import {splitFan} from './fan.js'
import * as T from './lib/three.module.min.js'
import {dajiPools,soulWave,heartTurn} from './daji-effects.js'
import {soulProgress,dajiRelease,charmReach,heartRadius,heartSpeed,heartFront} from './daji-timing.js'
import {dajiOrigins,timeOrigins,noteOrigin} from './assets/shot-origins.js'
import {timeBomb,timeLapse} from './projectiles.js'
import {timeRelease} from './sun-bin.js'
import {mechPools} from './mech-effects.js'
import {slamContact,spinInterval} from './liu-shan.js'
import {yuPools} from './yu-effects.js'
import {oakDuration,oakPath,oakRelease,vaultLanding,vaultPreviewEnd} from './yu-timing.js'
import {oakBow} from './oak-bolt.js'

// The draft can show its roster while this preview code loads with the rig.
export {shotFraming,arcHeight} from './shot-stage.js'
export {airPreviewEnd,previewRecast,weaponDuration,hammerPose,garudaHeight} from './weapon-stage.js'
export {beamSegment,icePreview} from './ranged-stage.js'

const melee={123:halberdPools,129:dianPools,167:wukongPools}
const loaders={...weaponPools,...fighterPools,...melee,...rangedPools,106:(body,quality)=>qiaoPools(body,true,quality),118:timePools,184:songPools,109:dajiPools,114:mechPools,174:yuPools}
const ramp=x=>Math.max(0,Math.min(1,x))
const fade=(t,end)=>ramp(t*8)*ramp((end-t)*6)

// Keep the floor in frame as the jump rises or the mech extends its arms.
export function stageFraming(id,slot,t,aspect,pull,remaining,attacking,vertical){
  if(attacking&&id===193){
    const zoom=Math.min(.79,aspect/2.14)
    return {zoom,rise:1.14*(1/zoom-1)}
  }
  if(weaponPools[id])return weaponFraming(id,slot,t,aspect,remaining)
  if(fighterPools[id])return fighterFraming(id,slot,t,aspect)
  if(rangedPools[id])return rangedFraming(id,slot,aspect,vertical)
  if(melee[id])return meleeFraming(id,slot,t,aspect,remaining)
  if(id===184){
    const zoom=Math.min(.86,aspect*.79)
    return {zoom,rise:Math.max(.06,1.2*(1/zoom-1)-.06)}
  }
  if(id===118||id===106){
    const base=id===118?Math.min(.9,aspect*.81):Math.min(.92,aspect*.74)
    const floor=1.3*(1/base-1)
    if(slot==null||id===106&&slot===0)return {zoom:base,rise:floor}
    // Interpolate the frustum height to follow the launch and landing.
    const storm=id===106&&slot===2
    const peak=storm?.36:slot===2?.58:.68
    const pull=id===106?(storm?ramp(t*5+.15)*ramp((1.16-t)*2.2):ramp(t*6+.6)*ramp((windHit+.25-t)*4)):
      ramp(t*6)*ramp((slot===0?.93-t:.77-t)*4)
    return {zoom:1/((1-pull)/base+pull/Math.min(base,peak)),rise:(1-pull)*floor+pull*(storm?2.8:slot===2?1.06:.64)}
  }
  if(id===114){
    const base=Math.min(.91,aspect*.86)
    if(slot===0&&remaining===3)pull=ramp((.9-t)*4)
    if(slot===0&&pull){
      const zoom=base-(base-.46)*pull
      return {zoom,rise:1.14*(base/zoom-1)}
    }
    // Frame the complete sweep, including the outer wind trail.
    if(slot===1)return {zoom:Math.min(.84,aspect*.52),rise:0}
    if(slot===2)return {zoom:Math.min(.74,aspect*.47),rise:.23}
    return {zoom:base,rise:0}
  }
  if(id===109){
    const zoom=Math.min(1,aspect*1.17)
    if(slot!==0)return {zoom,rise:0}
    const widen=ramp(t*2.5)*ramp((1.45-t)*3)
    return {zoom:zoom*(1-.18*widen),rise:.06*widen}
  }
  if(id!==174)return
  const base=Math.min(1,aspect*1.14)
  if(slot==null)return {zoom:base,rise:0}
  if(slot===2){
    // Ease back in as she lands while leaving space for the last pair.
    const settle=ramp((t-vaultLanding)*2.5)
    const amount=ramp(t*8)*ramp((vaultPreviewEnd-t)*3)*(1-.42*settle*settle*(3-2*settle))
    return {zoom:base-(base-.53)*amount,rise:1.12*amount}
  }
  const amount=fade(t,slot===0?oakDuration:windsDuration)
  const zoom=Math.min(.9,aspect*(slot===0?.77:.87))
  return {zoom:base-(base-zoom)*amount,rise:0}
}

export async function stageEffects(body,id,quality){
  if(!loaders[id])return
  const option=[169,142,152].includes(id)?quality==='eco':[105,106,109,110,114,117,118,123,129,153,166,167,174,184,193].includes(id)?quality:undefined
  const [assets,basic,bolts,contacts,link]=await Promise.all([
    loaders[id](body,option),previewProjectile(body,id),
    id===537&&lightningPools(body,true).catch(console.warn),
    contactLayers(quality)[id]&&contactPools(body,id===166?[id,'valiant']:[id],quality),
    id===537&&new T.TextureLoader().loadAsync('assets/devara-link.png').then(map=>legacyBatch(body,null,map)).catch(console.warn)
  ])
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const hands=bolts&&[body.base,body.transformed].map(form=>
    ['L','R'].map(side=>form.getObjectByName('Bip001 '+side+' Hand')))
  const pools=assets.pools||assets
  if(basic)pools.basic=basic
  const fan=id===106&&previewFan(body,splitFan(body),pools)
  const point=new T.Vector3(),rotation=new T.Quaternion()
  const bone=name=>body.getObjectByName('Bip001 '+name)
  function joint(b){
    return body.worldToLocal(b.getWorldPosition(point))
  }
  function place(name,x,y,z,size,opacity=1,pitch=-Math.PI/2,yaw=0){
    const m=pools[name].take(opacity)
    // On the transparent menu canvas the dark background of additive
    // textures would otherwise cover the lobby behind the hero.
    if(m.material?.blending===T.AdditiveBlending)m.material.alphaMap=m.material.map
    m.position.set(x,y,z)
    m.scale.setScalar(size)
    m.rotation.set(pitch,yaw,0,'YXZ')
    return m
  }
  function daji(slot,t,span,camera){
    if(slot===0){
      const age=t-dajiRelease(slot)
      if(age<0||age>.7)return
      const p=soulProgress(age)
      const [,,forward,side,height]=dajiOrigins[slot][0],k=(1-p)/1.25
      soulWave((key,size,alpha,pitch,yaw)=>pools[key]&&
        place(key,-side*k,height*k+1.3*p,forward*k+(.6+2.1*span)*p,size,alpha,pitch,yaw),
        age,.46*span,-Math.PI/2,reduced?.matches)
      return
    }
    const charm=slot===1,length=((charm?charmReach:heartRadius)-heartFront(slot))/heartSpeed(slot)
    body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
    for(let i=0;i<dajiOrigins[slot].length;i++){
      const age=t-dajiRelease(slot,i)
      if(age<0||age>=length)continue
      // Keep the launch pose fixed while the hands swing away.
      const [,,forward,side,height]=dajiOrigins[slot][i]
      const p=age/length,k=fade(age,length),weight=(1-p)/1.25
      const x=-side*weight+(charm?0:(i-2)*.44*span)*Math.sin(p*Math.PI)
      const y=height*weight+1.5*p+Math.sin(Math.PI*p)*(charm?.25:.5+(i%3)*.19)
      const z=forward*weight+2.67*p
      const size=(charm?1.9:1.15)*k
      const heart=place(charm?'charm':'heart',x,y,z,size)
      heart.quaternion.copy(rotation)
      const turn=heartTurn(charm,age,reduced?.matches)
      heart.rotateZ(turn)
      heart.rotateX(-Math.PI/2)
      const halo=place('halo',x,y,z,7*size,.8*k)
      halo.quaternion.copy(rotation)
      halo.rotateZ(turn)
    }
  }
  function yu(slot,t,span,camera){
    if(slot===0){
      const {forward,side,height}=oakBow(t)
      const age=t-oakRelease
      const hand={x:-side/1.25,y:forward/1.25,height:height/1.25}
      body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
      if(age<0){
        pools.draw.charge(t,hand,0,rotation,.64,reduced?.matches)
        return
      }
      pools.draw.release(age,hand,{x:0,y:0},0,rotation,.64,reduced?.matches)
      if(age+1e-8<oakPath.delay)return
      const travel=Math.max(0,age-oakPath.delay)
      const duration=oakPath.distance/oakPath.speed,p=Math.min(1,travel/duration)
      // Freeze the release point while the firing hand recoils. Fit the
      // complete sweep to the menu camera without stretching its timing.
      const room=.84*camera.right/(camera.zoom*body.scale.y)-forward/1.25
      const k=(1-p)/1.25,distance=Math.min(.8+1.86*span,Math.max(.9,room))*p
      const head={x:-side*k,y:forward/1.25+distance,height:height*k+1.24*p}
      if(p===1){
        pools.vault.impact(travel-duration,head.x,head.y,rotation,reduced?.matches,.64)
        return
      }
      point.set(0,0,1).applyQuaternion(rotation)
      assets.oak(head,0,travel,distance,.49,reduced?.matches,true,Math.atan2(point.x,point.y))
      return
    }
    if(slot===1){
      pools.protection.draw(t,0,0,.8,reduced?.matches)
      return
    }
    body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
    pools.vault.preview(t,span,rotation,reduced?.matches)
  }
  function mech(slot,t,leftClips,camera,elapsed){
    if(!slot){
      if(leftClips>0)pools.skills.charge(elapsed,null,camera,reduced?.matches)
      else if(t<slamContact)pools.skills.warning(t,null,reduced?.matches)
      else pools.ground.draw(t-slamContact,null,reduced?.matches)
    }else if(slot===1){
      pools.skills.smash(t,null,null,reduced?.matches)
    }else{
      const age=t-spinStart
      if(age<0)return
      pools.rotor.draw(age,null,0,reduced?.matches)
      const tick=Math.floor((age+1e-8)/spinInterval)
      if(tick<spinTicks)pools.pulse.draw(age-tick*spinInterval,null,camera,reduced?.matches)
    }
  }
  function clock(slot,t,span,camera){
    function billboard(key,size,alpha){
      const mesh=place(key,0,2.46,0,10*size*span,alpha,0)
      mesh.quaternion.copy(body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion))
      // The hero root already mirrors the plane's horizontal UV axis.
      return mesh
    }
    if(slot===1){
      if(t>=2)return
      const k=fade(t,2)
      place('flux',0,.1,0,1.55*span,k,-1.3,4*t)
      place('helix',0,.17,0,span,.8*k,-Math.PI/2,-5*t)
      const hand=fluxHand(assets.clocks,t,false,assets.low)
      if(hand){
        billboard('back',.6,hand.alpha).renderOrder=1
        const face=billboard('face',.48,hand.alpha)
        face.renderOrder=2
        face.material.color.setRGB(...hand.rgb.map(c=>c/255))
        const needle=billboard('needle',.48,hand.alpha)
        needle.renderOrder=3
        needle.rotateZ(hand.angle)
      }
      return
    }
    const field=slot===2,start=timeRelease(slot)
    if(t<start)return
    const path=field?timeLapse:timeBomb,flight=path.distance/path.speed
    const age=t-start-flight,duration=field?5:3
    if(age<0){
      const [,,forward,side,height]=timeOrigins[+field],p=1+age/flight,k=(1-p)/1.25
      const x=-side*k,y=height*k+.22*p,z=forward*k+p
      place(field?'orb':'bomb',x,y,z,field?.51:2.7,ramp(p*5),0,t*9)
      place('wave',x,y,z,.67,ramp(p*5),-.35,-t*7)
    }else if(age<duration){
      const r=span*(field?1.32:.9)
      spellClock(assets,(key,scale,y,yaw,alpha)=>
        place(key,0,.1+y,.28,r*scale,alpha,-1.29).rotateZ(yaw),age,field,reduced?.matches)
      if(!field){
        const digit=bombDigit(assets.clocks.digits,age,reduced?.matches)
        if(digit){
          const map=billboard('digits',.48*digit.scale,digit.alpha).material.map
          map.repeat.set(.5,.5)
          map.offset.set(.5*digit.u,.5*(1-digit.v))
        }
      }
    }else if(age<duration+.4){
      const p=(age-duration)/.4
      place(field?'wave':'pop',0,.3,.28,span*(1+p),1-p,-1.29,t*4)
    }
  }
  function song(slot,t,span){
    const steady=reduced?.matches
    if(slot===1){
      // Preview a seven-unit shot followed by short hops through a cluster.
      const age=t-noteRelease,first=(7-noteBox.front)/noteSpeed,bounceTime=1.5/bounceSpeed,last=first+5*bounceTime
      if(age<0||age>=last+.88)return
      const [,,forward,side,height]=noteOrigin
      const hand={x:-side/1.25,y:height/1.25,z:forward/1.25}
      // Alternate between three locations, twice each as in a full chain.
      const target=i=>({x:[.97,-.93,.15][i%3]*span,y:.87,z:[.65,.84,1.34][i%3]})
      function at(time){
        const leg=time<first?0:Math.min(5,1+Math.floor((time-first)/bounceTime))
        const f=leg?(time-first)/bounceTime-leg+1:time/first
        const a=leg?target(leg-1):hand,b=target(leg)
        return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f+.55*Math.sin(Math.PI*f),z:a.z+(b.z-a.z)*f}
      }
      if(!assets.low&&!steady&&age>0&&age<last+assets.tracks.trail.life){
        const history=[]
        for(let i=16;i>=0;i--){
          const time=Math.max(0,Math.min(last,age-i*assets.tracks.trail.life/16))
          if(time!==history.at(-1)?.t)history.push({t:time,...at(time)})
        }
        songTrail(assets,history,age,.3,{x:0,y:0,z:1},true)
      }
      if(age<last){
        const {x,y,z}=at(age)
        const f=songFrame(assets,'note',steady?.04:age%assets.tracks.note.life)
        songTint(place('head',x,y,z,.25*f.width,f.alpha,1.35),f.rgb)
        place('sound',x,y,z,.56,.85,1.35,steady?0:t*3)
      }
      for(let i=0;i<6;i++){
        const {x,y,z}=target(i)
        songImpact(assets,age-first-i*bounceTime,i<3?.62:.42,i*2.4,steady,(key,size,yaw,alpha,rgb)=>{
          const flash=key==='flash'
          songTint(place(key,x,flash?y:.35,z,size,alpha,flash?1.35:-1).rotateZ(yaw),rgb)
        })
      }
      return
    }
    if(t>=(slot?tuneDuration:hymnDuration))return
    const beat=t%.5
    songRings(assets,slot,t,beat,1.56*span,steady,(key,size,y,angle,alpha,rgb)=>{
      // The transparent menu pass also samples the mask for alpha. Keep
      // the thin area boundary visible on small landscape screens.
      const strength=key==='edge'||key==='tune'?Math.min(1,alpha*1.8):alpha
      songTint(place(key,0,y+.05,0,size,strength,-1.32).rotateZ(angle),rgb)
    })
    if(slot){
      const ward=songFrame(assets,'ward',beat,steady)
      if(ward)songTint(place('ward',0,.25,0,ward.width*.16*span,ward.alpha,-1.32).rotateZ(ward.angle),[255,203,96])
    }
    if(!steady)place('sound',span*Math.cos(4*t),.9+2*beat,.7,.62,Math.sin(2*Math.PI*beat),1.35,t)
  }
  function storm(slot,t,span,camera){
    if(slot===1)return pools.wind.draw(t,0,.65,.41*span,false,reduced?.matches)
    t-=stormRelease
    if(slot!==2||t<0||t>=stormDuration)return
    place('flower',0,.17,0,2.65*span,.7*fade(t,stormDuration),-1.3).rotateZ(reduced?.matches?0:t*.4)
    const n=Math.floor(t/stormInterval),p=(t-n*stormInterval)/meteorHit,x=span*Math.cos(n*2.4)
    if(pools.meteor.strike){
      body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
      point.set(0,0,1).applyQuaternion(rotation)
      const yaw=Math.atan2(point.x,point.z)
      pools.meteor.cast(t,0,0,.34*span,0,reduced?.matches)
      const {bloom}=pools.meteor.track
      if(!reduced?.matches)for(let i=0;i<bloom.duration*bloom.rate;i++){
        const age=t-bloom.delay-i/bloom.rate
        if(age<0)break
        if(age<bloom.life)pools.meteor.bloom(age,0,0,.5*span,2.4*i)
      }
      // The impact outlasts a half-second firing interval.
      for(let i=n;i>=Math.max(0,n-1);i--)
        pools.meteor.strike(t-i*stormInterval,span*Math.cos(i*2.4),.7,.225,yaw,reduced?.matches)
    }else if(p<1)place('meteor',x,.28+2.4*(1-p),.7,.58,1,0)
    else place('flower',x,.22,.7,p,fade(t-n*stormInterval,stormInterval),-1.12,t*3)
  }
  const ranged=rangedPools[id]&&rangedStage(body,id,assets,place)
  const fighter=fighterPools[id]&&await fighterStage(body,id,place,pools)
  const strike=melee[id]&&await meleeStage(body,id,place,pools.staff?.impact,pools.vault)
  const polearm=id===123&&bone('Prop1')
  return (slot,t,aspect,leftClips,camera,progress,elapsed=t,recast,attackIndex,attackSuit=body.suit?.visible,powered=false,heavyAge=null,axeExtension=0)=>{
    if(id===105&&(heavyAge!=null||attackIndex>=3))
      pools.spirit?.draw(body,camera,true,true,heavyAge??t,reduced?.matches)
    if(bolts){
      // The range selector pairs Atk1–4 with Atk5–8.
      if(attackIndex>=4){
        const form=+body.transformed.visible
        const [frame]=thunderHands[form][attackIndex]
        const leftHand=attackIndex===4
        const start=joint(hands[form][leftHand?0:1])
        const end={x:(leftHand?1:-1)*Math.min(1,aspect),y:.86,z:1.4+Math.min(1,aspect)}
        const age=t-frame/30
        if(form&&attackIndex!==7&&link){
          // The controller speeds up the pose, but the line uses elapsed seconds.
          const elapsed=thunderDuration(age,true,attackIndex)
          link.draw(start,end,elapsed,devaraActions.echo.directLink.duration/1000,reduced?.matches,camera)
        }
        else arc(bolts,start,end,age/(attackIndex===7?.22:.32),'#9ffaff',attackIndex,reduced?.matches)
        if(attackIndex===7&&pools.wish){
          body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
          pools.wish.draw(form,age,0,0,0,1,pools.weapon,rotation,reduced?.matches,null,.25*Math.min(1,aspect))
        }
      }
      link?.finish()
      for(const pool of bolts)pool.finish()
    }
    if(attackIndex!=null){
      const valiant=id===166&&powered
      if(!reduced?.matches){
        if(valiant&&pools.valiant)pools.valiant.draw(t)
        else pools.swings?.draw(attackIndex,t,undefined,0,1,axeExtension)
      }
      if(id===123&&!reduced?.matches)pools.attacks.draw(attackIndex+1,t)
      if(id===105)punchPose(pools,attackIndex,t)
      if(id===193){
        swordPose(pools,attackIndex,attackSuit,t-swordFrame(attackIndex,attackSuit)/30)
      }
      else{
        body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
        previewShots(id,attackIndex,t,Math.min(1,aspect),place,rotation,assets,reduced?.matches,contacts,axeExtension,valiant)
      }
    }
    if(fan)fan(slot===0?t:-1,aspect,reduced?.matches)
    if(ranged)ranged(slot,t,leftClips,aspect,progress,reduced?.matches,camera)
    assets.impacts?.finish()
    contacts?.finish()
    if(id===193&&slot===1){
      // The slash cues use match seconds. The follow-up uses the sword's
      // contact frame, with the armored aura continuing across both clips.
      const suit=body.suit.visible
      const age=progress*tempestPreviewDuration(leftClips)
      fighter(leftClips?slot:null,leftClips?age:age+tempestPreviewDuration(1),leftClips,aspect)
      if(!leftClips)swordPose(pools,0,suit,t-contactFrame(suit)/30)
    }else if(fighter)fighter(slot,t,leftClips,aspect,reduced?.matches)
    if(id===184&&body.hymnAge!=null)passiveLights(body.hymnAge,reduced?.matches,(x,y,z,size,alpha,rgb)=>{
      const mesh=place('passive',x,y,z,size/1.38,alpha)
      mesh.quaternion.copy(body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion))
      mesh.rotateX(Math.PI/2)
      songTint(mesh,rgb)
    })
    if(polearm)pools.enchant.draw(polearm,body.enchantAge,reduced?.matches)
    if(id===123&&slot===0)pools.trails.draw(t,null,null,reduced?.matches)
    if(id===123&&slot===1)pools.shield.draw(t,null,null,reduced?.matches)
    if(id===123&&slot===2&&leftClips===0)pools.sweep.draw(t+leapDuration-sweepContact,null,0,reduced?.matches)
    if(strike){
      const age=id===167&&slot===1?progress*vaultPreviewDuration(leftClips):t
      strike(slot,age,leftClips,reduced?.matches,camera)
    }
    if(id===167&&powered)pools.power.attach(bone('Prop1'),reduced?.matches?0:elapsed)
    if(slot!=null&&t>=0){
      if(id===538&&slot===2&&leftClips===1)pools.flurry.draw(t+starburn.windup-starburn.flurry,0,0,0,.65)
      if(id===117&&slot===0&&leftClips)pools.dash.draw(progress,0,.7,.15,0,.34)
      if(id===117&&slot===1)pools.hammerCharge.attach(bone('Prop1'),t,reduced?.matches)
      if(id===105&&slot===1)pools.magma.draw(t,null,reduced?.matches)
      else if(id===105&&slot===2)pools.tremor.preview(t,reduced?.matches)
      else if(id===537&&slot===1){
        body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
        pools.judgment.preview(elapsed,rotation,reduced?.matches,body.transformed.visible)
      }else weaponStages[id]?.(place,slot,id===110?elapsed:t,leftClips,recast,body.transformed?.visible,reduced?.matches)
      const span=Math.min(1,aspect)
      if(id===110){
        if(slot===0)pools.formation.draw(0,.73,elapsed-formationWarning,1.62,false,reduced?.matches)
        if(slot===1){
          pools.formation.burst(0,0,elapsed,1.9)
          pools.formation.shield(0,0,elapsed)
        }
        if(slot===2)pools.barrage.preview(elapsed,recast,reduced?.matches)
      }
      if(id===118)clock(slot,t,span,camera)
      if(id===184)song(slot,t,span)
      if(id===106)storm(slot,t,span,camera)
      if(id===109)daji(slot,t,span,camera)
      if(id===174)yu(slot,t,span,camera)
      if(id===114)mech(slot,t,leftClips,camera,elapsed)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
