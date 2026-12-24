import * as T from './lib/three.module.min.js'
import {groundEffects,effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {trailStrip} from './meteor-storm.js'
import {hymnDuration,tuneDuration,hymnRadius,tuneRadius,tuneInterval} from './song-timing.js'
import {notePoint,sampleNote} from './note-trail.js'
import {hymnPassiveDuration} from './cai-yan.js'
import {songFrame,songRings,trailPositions,passiveLights} from './song-frame.js'

export async function songPools(scene,quality){
  const loader=new T.TextureLoader(),low=quality==='eco'
  const [data,tracks,note,pulse,line,head,flash,trail]=await Promise.all([
    fetch('assets/cai-yan.json').then(r=>r.json()),
    fetch('assets/song-tracks.json').then(r=>r.json()),
    ...['earworm','heal-pulse','song-line','song-head',low?'song-dim':'song-flash',low?null:'song-trail']
      .map(k=>k&&loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={},blend={blending:T.AdditiveBlending}
  const ward=low?data.wardLow:data.ward
  const parts={...data,ward,beat:{...ward,name:'caiwenji_attack01_spell03'},
    passive:{...data.sound,name:'caiwenji_buff_01'},
    flash:{...data.sound,name:'caiwenji_hurt01_spell02'},head:{...data.sound,name:'caiwenji_attack01_spell02'}}
  for(const [key,map] of Object.entries({hymn:line,pulse:low?null:line,edge:line,tune:line,
    ward:pulse,beat:pulse,impact:low?null:line,sound:note,flash,head,passive:flash})){
    if(map)pools[key]=effectPool(scene,parts[key],map,blend)
  }
  if(trail){
    const strip=trailStrip(tracks.trail)
    strip.name='caiwenji_attack01_spell02 trail'
    // Opposing casts need independent mutable position buffers.
    const slots=[]
    let used=0
    pools.trail={
      take(opacity){
        if(used===slots.length)slots.push(effectPool(scene,strip,trail,blend))
        return slots[used++].take(opacity)
      },
      finish(){
        for(const pool of slots)pool.finish()
        used=0
      }
    }
  }
  return {pools,tracks,low}
}

export function songTint(mesh,rgb){
  mesh.material.color.setRGB(...rgb.map(v=>v/255))
  return mesh
}

export function songTrail(assets,points,t,scale,facing,stage=false){
  const {trail}=assets.tracks
  if(!assets.pools.trail||points.length<2||t-points.at(-1).t>=trail.life)return
  const mesh=assets.pools.trail.take(.95)
  mesh.frustumCulled=false
  if(stage)mesh.material.alphaMap=mesh.material.map
  const attr=mesh.geometry.attributes.position
  trailPositions(points,t,trail.life,trail.width[0][1]*scale,attr.array,facing)
  attr.needsUpdate=true
}

export function songImpact(assets,age,radius,phase,reduced,place){
  const flash=songFrame(assets,'flash',age)
  if(flash){
    if(reduced)place('flash',radius,0,flash.alpha*.4,[255,193,106])
    else place('flash',flash.width*.7*radius/2,0,flash.alpha,flash.rgb)
  }
  const ring=songFrame(assets,'impact',age,reduced)
  if(ring)place('impact',ring.width*1.43*radius/2,phase+ring.angle,ring.alpha,ring.rgb)
}

export async function songEffects(scene,game,camera){
  const assets=await songPools(scene,game.settings?.quality)
  const {pools,tracks,low}=assets
  const facing=new T.Vector3()
  const place=groundEffects(pools)
  function note(key,p,y,size,rotation,alpha){
    const mesh=place(key,p,y,0,size/1.38,alpha)
    // The APK sound plane is in XZ. Face the camera for each billboard.
    mesh.quaternion.copy(camera.quaternion)
    mesh.rotateZ(rotation)
    mesh.rotateX(Math.PI/2)
    return mesh
  }
  function draw(hidden,visible,displayPoint,reduced,flight){
    const t=flight.time,team=game.player.team
    for(const u of game.heroes){
      if(u.hero.id!==184||hidden.has(u))continue
      if(visible(u)){
        const center=displayPoint(u)
        if(u.hp&&u.hymn>t)passiveLights(t+hymnPassiveDuration-u.hymn,reduced,(x,y,z,size,alpha,color)=>{
          const dir=u.face
          // Match the field actor's 1.25 scale, including its mount height.
          const p={x:center.x+1.25*(dir.y*x+dir.x*z),y:center.y+1.25*(dir.y*z-dir.x*x)}
          songTint(note('passive',p,y*1.25,size*1.25,0,alpha),color)
        })
        const ring=(key,size,y,angle,alpha,rgb)=>
          songTint(place(key,center,y,-angle,size,alpha),rgb)
        if(u.songEnd>t)songRings(assets,0,t+hymnDuration-u.songEnd,0,hymnRadius,reduced,ring)
        if(u.tuneEnd>t)songRings(assets,2,t+tuneDuration-u.tuneEnd,t-u.tunePulse,tuneRadius,reduced,ring)
      }
      const a=u.recipient
      if(!(u.tuneEnd>t&&a?.wardEnd>t)||hidden.has(a))continue
      const elapsed=t-u.tunePulse,progress=Math.min(1,elapsed/tuneInterval)
      const ward=songFrame(assets,'ward',elapsed,reduced)
      const from=displayPoint(u),to=displayPoint(a)
      if(ward&&visible(a)){
        const size=ward.width*2.2/(low?5.9:24.8*.237)
        songTint(place('ward',to,.25,-ward.angle,size,ward.alpha),[255,203,96])
      }
      if(a!==u){
        const point={x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress}
        if(visible(point))note('sound',point,1.25+Math.sin(progress*Math.PI),2.2,reduced?0:progress*6,.72)
      }
    }
    if(!low&&!reduced)camera.getWorldDirection(facing)
    for(const n of flight.notes){
      const p=notePoint(n)
      const age=Math.max(0,t-n.start)
      const head=songFrame(assets,'note',reduced?.04:age%tracks.note.life)
      if(head)songTint(note('head',p,p.height,head.width*1.35,0,head.alpha),head.rgb)
      note('sound',p,p.height,2.65,reduced?0:age*7,.72)
      if(!low&&!reduced){
        // A projected head is only valid for this display frame.
        const path=n.trail.slice()
        sampleNote(path,t,n)
        songTrail(assets,path,t,1,facing)
      }
    }
    if(!low&&!reduced)for(const {trail} of game.noteTails)songTrail(assets,trail,t,1,facing)
    for(const f of game.fx){
      if(f.kind!=='earworm'||!visible(f.p)||!inSight(game,f.p,team))continue
      songImpact(assets,t-f.start,f.r,f.bounce*2.4,reduced,(key,size,yaw,alpha,rgb)=>{
        const mesh=key==='flash'?note(key,f.p,1.4,size,0,alpha):place(key,f.p,.6,-yaw,size,alpha)
        songTint(mesh,rgb)
      })
    }
    for(const pool of Object.values(pools))pool.finish()
  }
  draw.heal=age=>songFrame(assets,'heal',age)
  return draw
}
