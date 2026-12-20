import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {inSight} from './vision.js'

// Stable samples let the renderer replay a burst at any frame without
// advancing game RNG or maintaining a second simulation clock.
const fraction=x=>x-Math.floor(x)
const pick=([a,b],n)=>a+(b-a)*fraction(n)
const turn=Math.PI*2

function particle(layer,age,i){
  const life=pick(layer.lifetime,i*.357)
  const frame=particleFrame(layer,age/life)
  if(!frame)return
  const size=pick(layer.size,i*.7549)
  frame.width*=size
  if(!layer.length)frame.height=frame.width
  frame.angle=pick(layer.angle,i*.438)+(layer.spin?pick(layer.spin,i*.271)*age:0)
  if(layer.alternate){
    const other=particleFrame({...layer,...layer.alternate},age/life)
    const mix=fraction(i*.651)
    frame.rgb=frame.rgb.map((v,j)=>T.MathUtils.lerp(v,other.rgb[j],mix))
    frame.alpha=T.MathUtils.lerp(frame.alpha,other.alpha,mix)
  }
  return frame
}

function paint(pool,layer,frame,fade=1,tint=layer.tint){
  const item=pool.take(frame.alpha*fade)
  const m=item.material
  m.opacity=frame.alpha*fade*tint[3]
  const [r,g,b]=frame.rgb
  m.color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
  m.color.r*=tint[0]
  m.color.g*=tint[1]
  m.color.b*=tint[2]
  if(item.isSprite){
    item.scale.set(frame.width,frame.height,1)
    m.rotation=frame.angle
  }
  return item
}

function shard(sprite,i){
  const m=sprite.material
  if(m.map.repeat.x===1){
    m.map=m.map.clone()
    m.map.repeat.set(.5,.5)
  }
  const tile=Math.floor(4*fraction(i*.7549))
  m.map.offset.set((tile%2)*.5,Math.floor(tile/2)*.5)
}

function spray(pool,layer,age,f,tint){
  age-=layer.delay
  if(age<0)return
  for(let i=1;i<=layer.count;i++){
    const frame=particle(layer,age,i)
    if(!frame)continue
    const item=paint(pool,layer,frame,1,tint)
    const speed=pick(layer.speed,i*.816),limit=pick(layer.limit,i*.321)
    // Approximate Unity's damped velocity limit at a 60 Hz reference rate.
    const k=-60*Math.log(1-layer.dampen)
    const d=layer.radius*Math.sqrt(fraction(i*.247))+limit*age+(speed-limit)*(-Math.expm1(-k*age))/k
    const angle=i*2.39996+f.start
    item.position.set(f.p.x+d*Math.cos(angle),.42,f.p.y+d*Math.sin(angle))
    if(layer.tiles)shard(item,i)
    else item.material.rotation=-angle
  }
}

function scroll(map,keys,start){
  map.repeat.set(keys[start],keys[start+1])
  map.offset.set(keys[start+2],keys[start+3])
}

function frostscar(pool,wave,f,age,fade){
  const keys=sample(wave,age)
  const [enabled,x,y]=keys
  if(enabled>.5){
    const mesh=pool.take(keys[14]*fade),m=mesh.material
    mesh.position.set(f.p.x,.12,f.p.y)
    mesh.quaternion.fromArray(wave.rotation)
    mesh.scale.set(x*f.r/wave.radius,y*f.r/wave.radius,1)
    m.color.setRGB(keys[11],keys[12],keys[13],T.SRGBColorSpace)
    if(!mesh.userData.scroll){
      mesh.userData.scroll=true
      m.map=m.map.clone()
      m.alphaMap=m.alphaMap.clone()
    }
    scroll(m.map,keys,3)
    scroll(m.alphaMap,keys,7)
  }
  return keys.slice(15)
}

function charged(pools,layers,hand,age,reduced){
  for(const key of ['aura','star']){
    const layer=layers[key]
    if(!layer)continue
    const last=reduced?0:Math.floor(age*layer.rate)
    for(let i=last;i>=0&&i>last-layer.count;i--){
      const t=reduced?.14:age-i/layer.rate
      const frame=particle(layer,t,i+1)
      if(!frame)continue
      const item=paint(pools[key],layer,frame)
      item.position.copy(hand)
      if(key==='star'){
        shard(item,i+1)
        if(!reduced){
          const a=i*turn*.618
          item.position.x+=layer.radius*Math.cos(a)
          item.position.z+=layer.radius*Math.sin(a)
          item.position.y+=t*(layer.speed[0]-4.905*layer.gravity*t)
        }
      }
    }
  }
}

export async function frostItemEffects(scene,game){
  const eco=game.settings.quality==='eco'
  const loader=new T.TextureLoader()
  const load=name=>loader.loadAsync('assets/'+name+'.png')
  const [layers,glow,ice,ring,line,aura,wave,mask]=await Promise.all([
    fetch(eco?'assets/frost-items-eco.json':'assets/frost-items.json').then(r=>r.json()),
    load('level-glow_shan'),load('frost-ice'),load('frost-ring'),
    ...(eco?[]:['line','aura','wave','mask'].map(key=>load('frost-'+key)))
  ])
  const sprite=(key,map)=>impactSprites(scene,'Frost_'+key,map,true)
  const blending=T.AdditiveBlending
  const pools={
    ring:effectPool(scene,layers.ring.part,ring,{blending}),
    flash:sprite('flash',glow),star:sprite('star',ice)
  }
  if(!eco){
    for(const tex of [wave,mask])tex.wrapS=tex.wrapT=T.RepeatWrapping
    pools.wave=effectPool(scene,layers.wave.part,wave,{blending,alphaMap:mask})
    pools.ice=sprite('ice',ice)
    pools.line=sprite('line',line)
    pools.glow=sprite('glow',glow)
    pools.aura=sprite('aura',aura)
  }
  const hand=new T.Vector3(),sockets=new WeakMap()
  const all=Object.values(pools)
  // Align the bright arc (93 px from the UV corner) with the hit radius
  // at peak opacity. The faint tail keeps expanding along the size curve.
  const crest=layers.ring.opacity.reduce((a,b)=>a[1]>b[1]?a:b)[0]*layers.ring.lifetime[0]
  const radius=particle(layers.ring,crest,1).width*93/128
  return (hidden,visible,models,reduced,time)=>{
    for(const u of game.heroes){
      if(!u.master?.scar||u.master.until<=game.time||!u.hp||hidden.has(u)||!visible(u))continue
      const body=models.get(u)
      if(!body?.visible)continue
      if(!sockets.has(body))sockets.set(body,body.getObjectByName('Bip001 Prop1')||body.getObjectByName('Bip001 R Hand'))
      const socket=sockets.get(body)
      if(!socket)continue
      socket.getWorldPosition(hand)
      charged(pools,layers,hand,Math.max(0,time-u.master.start),reduced)
    }
    for(const f of game.fx){
      if(!f.frostItem||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const shock=f.frostItem==='shock'
      const age=Math.max(0,time-f.start)
      if(age>=f.duration)continue
      const fade=reduced?.55*(1-age/f.duration):1
      const key=shock?'glow':'flash',light=layers[key]
      if(light){
        const flash=particle(light,reduced?.09:age,1)
        if(flash)paint(pools[key],light,flash,fade).position.set(f.p.x,.45,f.p.y)
      }
      if(shock){
        const layer=layers.ring
        const frame=particle(layer,reduced?crest:age-layer.delay,1)
        if(frame){
          const mesh=paint(pools.ring,layer,frame,fade)
          mesh.position.set(f.p.x,.11,f.p.y)
          mesh.quaternion.fromArray(layer.rotation)
          mesh.scale.setScalar(frame.width*f.r/radius)
        }
        if(!eco&&!reduced)spray(pools.line,layers.line,age,f)
      }else if(!eco){
        const tint=frostscar(pools.wave,layers.wave,f,reduced?.12:age,fade)
        if(!reduced)spray(pools.ice,layers.ice,age,f,tint)
      }
    }
    for(const pool of all)pool.finish()
  }
}
