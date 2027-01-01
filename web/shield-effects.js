import {firstlightDuration} from './firstlight.js'
import {rescueDuration} from './roaming.js'
import {rescueShell,needsRescue} from './rescue-effects.js'
import {beamGuard} from './beam.js'
import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {shieldTotal} from './kits.js'
import {soulActive} from './lu-bu.js'
import {canvasStage} from './canvas-stage.js'
import {groundAspect} from './terrain.js'

let data
export function shieldData(){
  return data??=fetch('assets/shields.json').then(r=>r.json()).catch(error=>{
    data=null
    throw error
  })
}

export async function shieldEffects(scene,game,elevation,point=u=>u){
  const loader=new T.TextureLoader()
  const [{models,hero,tower},band,streak]=await Promise.all([
    shieldData(),
    ...['healing-band','healing-streak'].map(key=>loader.loadAsync('assets/'+key+'.png'))
  ])
  const pools={},starts=new WeakMap()
  for(const [key,map] of Object.entries({hero:band,guard:streak,wall:band})){
    map.wrapS=map.wrapT=T.RepeatWrapping
    pools[key]=effectPool(scene,models[key].mesh,map,{blending:T.AdditiveBlending})
  }
  function place(key,u,size,height,color,opacity){
    const mesh=pools[key].take(opacity),node=models[key]
    const {x,y}=point(u)
    mesh.position.fromArray(node.position)
    mesh.position.x+=x
    mesh.position.y+=height
    mesh.position.z+=y
    mesh.quaternion.fromArray(node.rotation)
    mesh.scale.fromArray(node.scale).multiplyScalar(size)
    mesh.material.color.set(color)
    if(!mesh.userData.scroll)mesh.userData.scroll=mesh.material.map=mesh.material.map.clone()
    return mesh.material.map
  }
  let shell,loading=false,light,loadingLight=false
  return (hidden,visible,reduced)=>{
    const t=game.time
    if(!loading&&needsRescue(game)){
      loading=true
      rescueShell(scene,models.rescue).then(pool=>{
        shell=pool
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
    if(!loadingLight&&game.heroes.some(u=>u.defenseItems?.has(1353)||u.lightUntil>t&&u.lightShield)){
      loadingLight=true
      import('./firstlight-art.js').then(m=>m.firstlightEffects(scene,models.hero,band)).then(pool=>{
        light=pool
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
    for(const u of game.heroes){
      const amount=shieldTotal(u,t)
      if(!amount&&!u.veil){starts.delete(u);continue}
      if(!starts.has(u))starts.set(u,t)
      if(hidden.has(u)||!visible(u))continue
      const age=t-(u.replayShieldAt??starts.get(u)),height=elevation(u,t)
      const rescue=u.rescueUntil>t?u.rescue:0
      // Souleater, Overcharge and Golden Winged Blessing already have hero-specific meshes.
      const dedicated=beamGuard(u,t)||soulActive(u,t)||u.overcharge>t||u.hero?.id===110&&u.wingSpeed>0
      const dawn=light&&u.lightUntil>t?u.lightShield:0
      const general=amount>(shell?rescue:0)+(dedicated?u.shield:0)+(dawn||0)
      if(dawn&&u.hp)light.draw(point(u),height,Math.max(0,firstlightDuration-(u.lightUntil-t)),reduced)
      if(general||u.veil){
        const [alpha,offset]=sample(hero,reduced?1:age)
        const color=!general?0xcba4ff:u.team===game.player.team?0x73dfff:0xff8068
        const map=place('hero',u,1,height,color,.52*alpha)
        // Sweep up the dome on activation and settle around its lower edge.
        map.repeat.y=.9
        map.offset.y=.32+(offset-.65)*.37
      }
      if(rescue)shell?.draw(point(u),height,Math.max(0,rescueDuration-(u.rescueUntil-t)),reduced)
    }
    shell?.finish()
    light?.finish()
    for(const u of game.defenses){
      if(!u.shield||u.kind!=='tower'||hidden.has(u)||!visible(u))continue
      const [guard,wall]=sample(tower,reduced?0:t-(u.shieldAt??t))
      const color=u.team===game.player.team?0x6ddfff:0xff775d
      const strength=Math.min(1,4*u.shield/u.max)
      const rim=place('guard',u,4.8,0,color,.14+.2*strength)
      rim.repeat.x=6
      rim.offset.x=guard
      const shell=place('wall',u,3.6,0,color,.12+.18*strength)
      shell.repeat.y=2
      shell.offset.y=wall
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}

// Share WebGL's pool, color, opacity and UV animation. Only rasterize
// active shells and reuse the same small surface across all recipients.
export async function canvasShields(scene,game,elevation,point=u=>u){
  const layers=new T.Group()
  scene.add(layers)
  const update=await shieldEffects(layers,game,elevation,point)
  const camera=new T.OrthographicCamera(-3,3,3,-3,.1,24)
  const offset=new T.Vector3(0,10*groundAspect,10*Math.sqrt(1-groundAspect**2))
  camera.position.copy(offset)
  camera.lookAt(0,0,0)
  let stamp
  function draw(hidden,visible,reduced,ctx,screen,s){
    update(hidden,visible,reduced)
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    for(const mesh of layers.children){
      if(!mesh.visible||!mesh.material.opacity)continue
      if(!stamp){
        stamp=canvasStage(game.settings.quality)
        stamp.setSize(72,72)
      }
      // Center tall Rescue domes above the recipient's feet.
      camera.position.copy(mesh.position).add(offset)
      camera.position.y+=.85
      const {x,y,z}=mesh.position
      const [px,py]=screen({x,y:z},y+.85)
      stamp.render(mesh,camera)
      ctx.drawImage(stamp.domElement,px-3*s,py-3*s,6*s,6*s)
    }
    ctx.restore()
  }
  draw.dispose=()=>stamp?.dispose()
  return draw
}
